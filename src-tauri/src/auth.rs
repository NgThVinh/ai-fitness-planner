//! Android browser sign-in. Secrets remain in native memory; no persistent vault yet.
use kinetiq_auth::{
    Config, Flow,
    transport::{Session, Transport},
};
use serde::Serialize;
use std::time::{Duration, Instant};
use tauri::{Manager, State};
use tauri_plugin_opener::OpenerExt;
use tokio::sync::Mutex;

struct Settings {
    protocol: Config,
    transport: Transport,
}
pub struct Auth {
    settings: Option<Settings>,
    inner: Mutex<Inner>,
}
#[derive(Default)]
struct Inner {
    pending: Option<(Flow, Instant)>,
    session: Option<Session>,
    failed: bool,
}
#[derive(Clone, Serialize, specta::Type)]
#[serde(tag = "state", rename_all = "snake_case")]
pub enum AuthStatus {
    Unavailable,
    SignedOut,
    Pending,
    Failed,
    SignedIn { account_id: String },
}
impl Auth {
    pub fn new() -> Self {
        // Configuration is embedded by the native build, never accepted over IPC.
        let settings = (|| {
            if !cfg!(target_os = "android") {
                return None;
            }
            Some(Settings {
                protocol: Config::new(
                    option_env!("KINETIQ_AUTH_AUTHORIZATION_URL")?,
                    option_env!("KINETIQ_AUTH_CLIENT_ID")?,
                    "com.ngthvinh.kinetiq://auth/callback",
                    option_env!("KINETIQ_AUTH_SCOPES")?,
                )
                .ok()?,
                transport: Transport::new(
                    option_env!("KINETIQ_AUTH_TOKEN_URL")?,
                    option_env!("KINETIQ_AUTH_ACCOUNT_URL")?,
                )
                .ok()?,
            })
        })();
        Self {
            settings,
            inner: Mutex::new(Inner::default()),
        }
    }

    pub async fn callback(&self, callback: &str) {
        let Some(settings) = &self.settings else {
            return;
        };
        // Serialize exchange, refresh and logout. Logout wins over an in-flight exchange.
        let mut inner = self.inner.lock().await;
        let Some((flow, _)) = inner.pending.as_mut() else {
            return;
        };
        let exchange = match flow.accept(callback) {
            Ok(exchange) => exchange,
            Err(
                kinetiq_auth::Error::Denied
                | kinetiq_auth::Error::Expired
                | kinetiq_auth::Error::AlreadyConsumed,
            ) => {
                inner.pending = None;
                inner.failed = true;
                return;
            }
            // Unrelated or substituted callbacks cannot cancel a valid pending login.
            Err(_) => return,
        };
        inner.pending = None;
        match settings.transport.exchange(exchange).await {
            Ok(session) => {
                inner.session = Some(session);
                inner.failed = false;
            }
            Err(_) => {
                inner.session = None;
                inner.failed = true;
            }
        }
    }
}

#[tauri::command]
pub async fn auth_status(auth: State<'_, Auth>) -> Result<AuthStatus, String> {
    let Some(settings) = &auth.settings else {
        return Ok(AuthStatus::Unavailable);
    };
    let mut inner = auth.inner.lock().await;
    if inner
        .pending
        .as_ref()
        .is_some_and(|(_, started)| started.elapsed() >= Duration::from_secs(600))
    {
        inner.pending = None;
        inner.failed = true;
    }
    if inner.session.as_ref().is_some_and(Session::needs_refresh) {
        let old = inner.session.take().expect("session checked");
        match old.refresh(&settings.transport).await {
            Ok(session) => inner.session = Some(session),
            Err(_) => inner.failed = true,
        }
    }
    Ok(if let Some(session) = &inner.session {
        AuthStatus::SignedIn {
            account_id: session.account().id.to_string(),
        }
    } else if inner.pending.is_some() {
        AuthStatus::Pending
    } else if inner.failed {
        AuthStatus::Failed
    } else {
        AuthStatus::SignedOut
    })
}

#[tauri::command]
pub async fn begin_sign_in(app: tauri::AppHandle, auth: State<'_, Auth>) -> Result<(), String> {
    let settings = auth.settings.as_ref().ok_or("AUTH_UNAVAILABLE")?;
    let mut inner = auth.inner.lock().await;
    if inner.session.is_some() {
        return Err("ALREADY_SIGNED_IN".into());
    }
    let (url, flow) = settings.protocol.start();
    inner.pending = Some((flow, Instant::now()));
    inner.failed = false;
    if app.opener().open_url(url.as_str(), None::<&str>).is_err() {
        inner.pending = None;
        inner.failed = true;
        return Err("BROWSER_UNAVAILABLE".into());
    }
    Ok(())
}

#[tauri::command]
pub async fn sign_out(auth: State<'_, Auth>) -> Result<(), String> {
    // Local logout also cancels pending login; a late callback cannot restore it.
    *auth.inner.lock().await = Inner::default();
    Ok(())
}

pub fn install_callbacks(app: &tauri::AppHandle) {
    use tauri_plugin_deep_link::DeepLinkExt;
    let handle = app.clone();
    app.deep_link().on_open_url(move |event| {
        let app = handle.clone();
        tauri::async_runtime::spawn(async move {
            for url in event.urls() {
                app.state::<Auth>().callback(url.as_str()).await;
            }
        });
    });
    // A cold callback has no in-memory verifier and is intentionally ignored.
}

#[cfg(test)]
mod tests {
    use super::*;

    fn configured() -> Auth {
        Auth {
            settings: Some(Settings {
                protocol: Config::new(
                    "https://identity.example/authorize",
                    "native-client",
                    "com.ngthvinh.kinetiq://auth/callback",
                    "openid offline_access",
                )
                .unwrap(),
                transport: Transport::new(
                    "https://identity.example/token",
                    "https://api.example/v1/me",
                )
                .unwrap(),
            }),
            inner: Mutex::new(Inner::default()),
        }
    }

    #[test]
    fn substituted_callbacks_preserve_pending_flow_and_denial_consumes_it() {
        tauri::async_runtime::block_on(async {
            let auth = configured();
            let (url, flow) = auth.settings.as_ref().unwrap().protocol.start();
            let state = url
                .query_pairs()
                .find(|(key, _)| key == "state")
                .unwrap()
                .1
                .into_owned();
            auth.inner.lock().await.pending = Some((flow, Instant::now()));
            auth.callback("com.ngthvinh.kinetiq://auth/callback?state=wrong&code=synthetic")
                .await;
            assert!(auth.inner.lock().await.pending.is_some());
            auth.callback(&format!(
                "com.ngthvinh.kinetiq://auth/callback?state={state}&error=access_denied"
            ))
            .await;
            let inner = auth.inner.lock().await;
            assert!(inner.pending.is_none());
            assert!(inner.session.is_none());
            assert!(inner.failed);
        });
    }

    #[test]
    fn logout_and_cold_start_ignore_late_callback() {
        tauri::async_runtime::block_on(async {
            let auth = configured();
            let (url, flow) = auth.settings.as_ref().unwrap().protocol.start();
            let state = url
                .query_pairs()
                .find(|(key, _)| key == "state")
                .unwrap()
                .1
                .into_owned();
            auth.inner.lock().await.pending = Some((flow, Instant::now()));
            *auth.inner.lock().await = Inner::default();
            auth.callback(&format!(
                "com.ngthvinh.kinetiq://auth/callback?state={state}&code=synthetic"
            ))
            .await;
            let inner = auth.inner.lock().await;
            assert!(inner.pending.is_none());
            assert!(inner.session.is_none());
            assert!(!inner.failed);
        });
    }
}
