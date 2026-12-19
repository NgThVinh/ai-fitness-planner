//! Native-only token transport. UI receives account information, never tokens.
use crate::Exchange;
use reqwest::{Client, Response};
use serde::Deserialize;
use std::time::{Duration, Instant};
use url::Url;
use uuid::Uuid;
use zeroize::{Zeroize, Zeroizing};

#[derive(Debug, PartialEq, Eq)]
pub enum Error {
    Configuration,
    Network,
    ProviderRejected,
    InvalidResponse,
    ApiRejected,
    WrongAccount,
    NoRefreshToken,
    Expired,
}

pub struct Transport {
    client: Client,
    token_endpoint: Url,
    account_endpoint: Url,
}
#[derive(Clone, Debug, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct Account {
    pub id: Uuid,
    pub preferred_language: String,
    pub timezone: String,
}

pub struct Session {
    account: Account,
    access_token: Zeroizing<String>,
    refresh_token: Option<Zeroizing<String>>,
    expires: Instant,
    client_id: String,
    token_endpoint: Url,
    account_endpoint: Url,
}
impl Session {
    pub fn account(&self) -> &Account {
        &self.account
    }
    /// For authenticated native HTTP only; never serialize this into IPC.
    pub fn access_token(&self) -> Result<&str, Error> {
        if Instant::now() >= self.expires {
            Err(Error::Expired)
        } else {
            Ok(&self.access_token)
        }
    }
    pub fn needs_refresh(&self) -> bool {
        self.expires.saturating_duration_since(Instant::now()) <= Duration::from_secs(30)
    }
    /// Consumes the previous session so failed rotation cannot silently reuse it.
    /// A caller must also invalidate persisted old credentials on refresh failure.
    pub async fn refresh(mut self, transport: &Transport) -> Result<Self, Error> {
        if transport.token_endpoint != self.token_endpoint
            || transport.account_endpoint != self.account_endpoint
        {
            return Err(Error::Configuration);
        }
        let refresh = self.refresh_token.as_ref().ok_or(Error::NoRefreshToken)?;
        let form = [
            ("grant_type", "refresh_token"),
            ("client_id", self.client_id.as_str()),
            ("refresh_token", refresh.as_str()),
        ];
        let wire = transport.tokens(&form).await?;
        let mut updated = transport.verify(wire, self.client_id.clone()).await?;
        if updated.account.id != self.account.id {
            return Err(Error::WrongAccount);
        }
        if updated.refresh_token.is_none() {
            updated.refresh_token = self.refresh_token.take();
        }
        Ok(updated)
    }
}

#[derive(Deserialize)]
struct TokenResponse {
    access_token: String,
    token_type: String,
    expires_in: u64,
    refresh_token: Option<String>,
}
impl Drop for TokenResponse {
    fn drop(&mut self) {
        self.access_token.zeroize();
        if let Some(token) = &mut self.refresh_token {
            token.zeroize();
        }
    }
}

impl Transport {
    pub fn new(token_endpoint: &str, account_endpoint: &str) -> Result<Self, Error> {
        let token_endpoint = trusted_url(token_endpoint)?;
        let account_endpoint = trusted_url(account_endpoint)?;
        Self::with_urls(token_endpoint, account_endpoint)
    }
    fn with_urls(token_endpoint: Url, account_endpoint: Url) -> Result<Self, Error> {
        let client = Client::builder()
            .redirect(reqwest::redirect::Policy::none())
            .timeout(Duration::from_secs(30))
            .connect_timeout(Duration::from_secs(5))
            .build()
            .map_err(|_| Error::Configuration)?;
        Ok(Self {
            client,
            token_endpoint,
            account_endpoint,
        })
    }
    pub async fn exchange(&self, exchange: Exchange) -> Result<Session, Error> {
        let wire = self.tokens(&exchange.form()).await?;
        self.verify(wire, exchange.client_id.clone()).await
    }
    async fn tokens(&self, form: &[(&str, &str)]) -> Result<TokenResponse, Error> {
        let response = self
            .client
            .post(self.token_endpoint.clone())
            .form(form)
            .send()
            .await
            .map_err(|_| Error::Network)?;
        if response.status() != reqwest::StatusCode::OK {
            return Err(Error::ProviderRejected);
        }
        let bytes = bounded(response).await?;
        let result: TokenResponse =
            serde_json::from_slice(&bytes).map_err(|_| Error::InvalidResponse)?;
        if !result.token_type.eq_ignore_ascii_case("Bearer")
            || !valid_token(&result.access_token)
            || result
                .refresh_token
                .as_deref()
                .is_some_and(|token| !valid_token(token))
            || result.expires_in == 0
        {
            return Err(Error::InvalidResponse);
        }
        Ok(result)
    }
    async fn verify(&self, mut wire: TokenResponse, client_id: String) -> Result<Session, Error> {
        // ID tokens are deliberately ignored. The configured API verifies the
        // access token's signature, issuer and API audience before returning /me.
        let expires = Instant::now()
            .checked_add(Duration::from_secs(wire.expires_in))
            .ok_or(Error::InvalidResponse)?;
        let response = self
            .client
            .get(self.account_endpoint.clone())
            .bearer_auth(&wire.access_token)
            .send()
            .await
            .map_err(|_| Error::Network)?;
        if response.status() != reqwest::StatusCode::OK {
            return Err(Error::ApiRejected);
        }
        let account: Account = serde_json::from_slice(&bounded(response).await?)
            .map_err(|_| Error::InvalidResponse)?;
        if account.id.is_nil()
            || !["vi", "en"].contains(&account.preferred_language.as_str())
            || account.timezone.trim().is_empty()
        {
            return Err(Error::InvalidResponse);
        }
        if Instant::now() >= expires {
            return Err(Error::Expired);
        }
        Ok(Session {
            account,
            access_token: Zeroizing::new(std::mem::take(&mut wire.access_token)),
            refresh_token: wire.refresh_token.take().map(Zeroizing::new),
            expires,
            client_id,
            token_endpoint: self.token_endpoint.clone(),
            account_endpoint: self.account_endpoint.clone(),
        })
    }
}
fn trusted_url(value: &str) -> Result<Url, Error> {
    let url = Url::parse(value).map_err(|_| Error::Configuration)?;
    if url.scheme() != "https"
        || url.host_str().is_none()
        || !url.username().is_empty()
        || url.password().is_some()
        || url.query().is_some()
        || url.fragment().is_some()
    {
        return Err(Error::Configuration);
    }
    Ok(url)
}
fn valid_token(value: &str) -> bool {
    !value.is_empty()
        && value.len() <= 32768
        && !value.chars().any(char::is_whitespace)
        && !value.chars().any(char::is_control)
}
async fn bounded(mut response: Response) -> Result<Zeroizing<Vec<u8>>, Error> {
    let mut bytes = Zeroizing::new(vec![]);
    while let Some(chunk) = response.chunk().await.map_err(|_| Error::Network)? {
        if bytes.len() + chunk.len() > 131072 {
            return Err(Error::InvalidResponse);
        }
        bytes.extend_from_slice(&chunk);
    }
    Ok(bytes)
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::{
        Form, Json, Router,
        http::{HeaderMap, StatusCode},
        routing::{get, post},
    };
    use serde_json::json;
    use std::{
        collections::HashMap,
        sync::{
            Arc,
            atomic::{AtomicBool, Ordering},
        },
    };

    fn exchange() -> Exchange {
        Exchange {
            code: Zeroizing::new("synthetic-code".into()),
            verifier: Zeroizing::new("synthetic-verifier".into()),
            redirect: Url::parse("com.ngthvinh.kinetiq://auth/callback").unwrap(),
            client_id: "mobile".into(),
        }
    }

    async fn server(
        omit_rotation: bool,
    ) -> (Transport, Arc<AtomicBool>, tokio::task::JoinHandle<()>) {
        let switched = Arc::new(AtomicBool::new(false));
        let changed = switched.clone();
        let app=Router::new().route("/token",post(move|Form(form):Form<HashMap<String,String>>|async move{
            assert_eq!(form["client_id"],"mobile");
            let refresh=form["grant_type"]=="refresh_token";
            if refresh{assert_eq!(form["refresh_token"],"refresh-one");}else{
                assert_eq!(form["code"],"synthetic-code");assert_eq!(form["code_verifier"],"synthetic-verifier");
            }
            Json(json!({"access_token":if refresh{"access-two"}else{"access-one"},"token_type":"Bearer","expires_in":300,
                "refresh_token":if refresh && omit_rotation{None}else{Some(if refresh{"refresh-two"}else{"refresh-one"})},"id_token":"ignored-unverified-id-token"}))
        })).route("/me",get(move|headers:HeaderMap|{let changed=changed.clone();async move{
            assert!(matches!(headers["authorization"].to_str().unwrap(),"Bearer access-one"|"Bearer access-two"));
            Json(json!({"id":if changed.load(Ordering::SeqCst){"00000000-0000-4000-8000-000000000002"}else{"00000000-0000-4000-8000-000000000001"},"preferredLanguage":"en","timezone":"Asia/Ho_Chi_Minh"}))
        }})).route("/reject",post(||async{(StatusCode::UNAUTHORIZED,"private-provider-diagnostics")}))
            .route("/redirect",post(||async{(StatusCode::FOUND,[("location","/token")])}));
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let address = listener.local_addr().unwrap();
        let transport = Transport::with_urls(
            format!("http://{address}/token").parse().unwrap(),
            format!("http://{address}/me").parse().unwrap(),
        )
        .unwrap();
        let task = tokio::spawn(async move { axum::serve(listener, app).await.unwrap() });
        (transport, switched, task)
    }

    #[test]
    fn deployment_endpoints_require_https_and_no_embedded_credentials() {
        assert!(
            Transport::new("http://identity.example/token", "https://api.example/v1/me").is_err()
        );
        assert!(
            Transport::new(
                "https://name:secret@identity.example/token",
                "https://api.example/v1/me"
            )
            .is_err()
        );
        assert!(
            Transport::new(
                "https://identity.example/token",
                "https://api.example/v1/me?access_token=secret"
            )
            .is_err()
        );
    }

    #[tokio::test]
    async fn exchanges_pkce_validates_api_and_rotates_refresh_token() {
        let (transport, _, task) = server(false).await;
        let session = transport.exchange(exchange()).await.unwrap();
        assert_eq!(session.account().preferred_language, "en");
        assert_eq!(session.access_token().unwrap(), "access-one");
        let session = session.refresh(&transport).await.unwrap();
        assert_eq!(session.access_token().unwrap(), "access-two");
        assert_eq!(
            session.refresh_token.as_deref().map(|s| s.as_str()),
            Some("refresh-two")
        );
        task.abort();
    }

    #[tokio::test]
    async fn refresh_retains_original_token_when_provider_omits_rotation() {
        let (transport, _, task) = server(true).await;
        let session = transport
            .exchange(exchange())
            .await
            .unwrap()
            .refresh(&transport)
            .await
            .unwrap();
        assert_eq!(
            session.refresh_token.as_deref().map(|s| s.as_str()),
            Some("refresh-one")
        );
        task.abort();
    }

    #[tokio::test]
    async fn rejects_identity_switch_during_refresh() {
        let (transport, switched, task) = server(false).await;
        let session = transport.exchange(exchange()).await.unwrap();
        switched.store(true, Ordering::SeqCst);
        assert!(matches!(
            session.refresh(&transport).await,
            Err(Error::WrongAccount)
        ));
        task.abort();
    }

    #[tokio::test]
    async fn refuses_to_send_refresh_credentials_to_a_different_configuration() {
        let (mut transport, _, task) = server(false).await;
        let session = transport.exchange(exchange()).await.unwrap();
        transport.token_endpoint.set_path("/different-provider");
        assert!(matches!(
            session.refresh(&transport).await,
            Err(Error::Configuration)
        ));
        task.abort();
    }

    #[tokio::test]
    async fn rejects_redirects_and_sanitizes_provider_errors() {
        let (mut transport, _, task) = server(false).await;
        transport.token_endpoint.set_path("/reject");
        assert!(matches!(
            transport.exchange(exchange()).await,
            Err(Error::ProviderRejected)
        ));
        transport.token_endpoint.set_path("/redirect");
        assert!(matches!(
            transport.exchange(exchange()).await,
            Err(Error::ProviderRejected)
        ));
        task.abort();
    }

    #[tokio::test]
    async fn refuses_invalid_token_contracts_before_contacting_api() {
        let data = Arc::new(tokio::sync::Mutex::new(json!({})));
        let supplied = data.clone();
        let app = Router::new().route(
            "/token",
            post(move || {
                let supplied = supplied.clone();
                async move { Json(supplied.lock().await.clone()) }
            }),
        );
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let address = listener.local_addr().unwrap();
        let transport = Transport::with_urls(
            format!("http://{address}/token").parse().unwrap(),
            format!("http://{address}/unreachable-api").parse().unwrap(),
        )
        .unwrap();
        let task = tokio::spawn(async move { axum::serve(listener, app).await.unwrap() });
        for value in [
            json!({"access_token":"valid","token_type":"MAC","expires_in":300}),
            json!({"access_token":"valid","token_type":"Bearer","expires_in":0}),
            json!({"access_token":"contains whitespace","token_type":"Bearer","expires_in":300}),
            json!({"access_token":"valid","token_type":"Bearer"}),
        ] {
            *data.lock().await = value;
            assert!(matches!(
                transport.exchange(exchange()).await,
                Err(Error::InvalidResponse)
            ));
        }
        task.abort();
    }
}
