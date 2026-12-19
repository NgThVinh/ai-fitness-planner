//! Native sign-in protocol core. Browser/native adapters own navigation and
//! protected persistence. This crate never logs codes, state or verifier material.
use base64::{Engine, engine::general_purpose::URL_SAFE_NO_PAD};
use rand::{RngCore, rngs::OsRng};
use sha2::{Digest, Sha256};
use std::time::{Duration, Instant};
use url::Url;
use zeroize::Zeroizing;
pub mod transport;

#[derive(Debug, PartialEq, Eq)]
pub enum Error {
    Configuration,
    InvalidCallback,
    StateMismatch,
    Expired,
    AlreadyConsumed,
    Denied,
}

pub struct Config {
    authorization: Url,
    client_id: String,
    redirect: Url,
    scopes: String,
}
impl Config {
    pub fn new(
        authorization: &str,
        client_id: &str,
        redirect: &str,
        scopes: &str,
    ) -> Result<Self, Error> {
        let authorization = Url::parse(authorization).map_err(|_| Error::Configuration)?;
        let redirect = Url::parse(redirect).map_err(|_| Error::Configuration)?;
        if authorization.scheme() != "https"
            || authorization.host_str().is_none()
            || !authorization.username().is_empty()
            || authorization.password().is_some()
            || authorization.query().is_some()
            || authorization.fragment().is_some()
            || client_id.trim().is_empty()
        {
            return Err(Error::Configuration);
        }
        // Reverse-domain private scheme for native OAuth redirects. HTTP/HTTPS
        // redirects require a separate verified app-link or loopback adapter.
        if redirect.scheme() != "com.ngthvinh.kinetiq"
            || redirect.host_str() != Some("auth")
            || redirect.path() != "/callback"
            || redirect.query().is_some()
            || redirect.fragment().is_some()
            || !redirect.username().is_empty()
            || redirect.password().is_some()
            || redirect.port().is_some()
        {
            return Err(Error::Configuration);
        }
        if scopes.trim().is_empty() || scopes.chars().any(char::is_control) {
            return Err(Error::Configuration);
        }
        Ok(Self {
            authorization,
            client_id: client_id.into(),
            redirect,
            scopes: scopes.into(),
        })
    }
    pub fn start(&self) -> (Url, Flow) {
        let mut verifier = Zeroizing::new([0u8; 32]);
        let mut state = [0u8; 32];
        OsRng.fill_bytes(&mut *verifier);
        OsRng.fill_bytes(&mut state);
        let verifier = Zeroizing::new(URL_SAFE_NO_PAD.encode(*verifier));
        let state = URL_SAFE_NO_PAD.encode(state);
        let mut authorization = self.authorization.clone();
        authorization.query_pairs_mut().extend_pairs([
            ("response_type", "code"),
            ("client_id", self.client_id.as_str()),
            ("redirect_uri", self.redirect.as_str()),
            ("scope", self.scopes.as_str()),
            ("state", state.as_str()),
            ("code_challenge", challenge(&verifier).as_str()),
            ("code_challenge_method", "S256"),
        ]);
        (
            authorization,
            Flow {
                redirect: self.redirect.clone(),
                client_id: self.client_id.clone(),
                state,
                verifier: Some(verifier),
                created: Instant::now(),
            },
        )
    }
}

pub struct Flow {
    redirect: Url,
    client_id: String,
    state: String,
    verifier: Option<Zeroizing<String>>,
    created: Instant,
}
pub struct Exchange {
    code: Zeroizing<String>,
    verifier: Zeroizing<String>,
    redirect: Url,
    client_id: String,
}
impl Exchange {
    /// Submit these fields only to a separately configured trusted HTTPS token
    /// endpoint from the native HTTP client. Never return them to UI components.
    pub fn form(&self) -> [(&str, &str); 5] {
        [
            ("grant_type", "authorization_code"),
            ("client_id", &self.client_id),
            ("redirect_uri", self.redirect.as_str()),
            ("code", self.code.as_str()),
            ("code_verifier", self.verifier.as_str()),
        ]
    }
}
impl Flow {
    pub fn accept(&mut self, callback: &str) -> Result<Exchange, Error> {
        if self.verifier.is_none() {
            return Err(Error::AlreadyConsumed);
        }
        if self.created.elapsed() > Duration::from_secs(600) {
            self.verifier.take();
            return Err(Error::Expired);
        }
        if callback.len() > 16384 {
            return Err(Error::InvalidCallback);
        }
        let url = Url::parse(callback).map_err(|_| Error::InvalidCallback)?;
        let mut endpoint = url.clone();
        endpoint.set_query(None);
        if endpoint != self.redirect || url.fragment().is_some() {
            return Err(Error::InvalidCallback);
        }
        let mut pairs = std::collections::HashMap::new();
        for (key, value) in url.query_pairs() {
            if pairs.insert(key.into_owned(), value.into_owned()).is_some() {
                return Err(Error::InvalidCallback);
            }
        }
        if pairs.get("state") != Some(&self.state) {
            return Err(Error::StateMismatch);
        }
        if pairs.contains_key("error") {
            self.verifier.take();
            return Err(Error::Denied);
        }
        let code = pairs
            .remove("code")
            .filter(|s| !s.is_empty() && s.len() <= 4096 && !s.chars().any(char::is_control))
            .ok_or(Error::InvalidCallback)?;
        Ok(Exchange {
            code: Zeroizing::new(code),
            verifier: self.verifier.take().ok_or(Error::AlreadyConsumed)?,
            redirect: self.redirect.clone(),
            client_id: self.client_id.clone(),
        })
    }
}
fn challenge(verifier: &str) -> String {
    URL_SAFE_NO_PAD.encode(Sha256::digest(verifier.as_bytes()))
}

#[cfg(test)]
mod tests {
    use super::*;
    fn config() -> Config {
        Config::new(
            "https://identity.example/authorize",
            "mobile",
            "com.ngthvinh.kinetiq://auth/callback",
            "openid offline_access",
        )
        .unwrap()
    }
    fn callback(flow: &Flow) -> String {
        format!(
            "com.ngthvinh.kinetiq://auth/callback?code=synthetic&state={}",
            flow.state
        )
    }
    #[test]
    fn uses_standard_s256_and_fresh_secrets() {
        assert_eq!(
            challenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"),
            "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM"
        );
        let (a, flow) = config().start();
        let (b, other) = config().start();
        assert_ne!(a, b);
        assert_ne!(flow.state, other.state);
        assert!(
            a.query_pairs()
                .any(|(k, v)| k == "code_challenge_method" && v == "S256")
        );
        assert!(
            !a.as_str()
                .contains(flow.verifier.as_ref().unwrap().as_str())
        );
    }
    #[test]
    fn callback_is_exact_bound_and_single_use() {
        let (_, mut flow) = config().start();
        assert!(matches!(
            flow.accept("com.ngthvinh.kinetiq://auth/callback?code=a&state=wrong"),
            Err(Error::StateMismatch)
        ));
        assert!(matches!(
            flow.accept(&callback(&flow).replace("/callback?", "/another?")),
            Err(Error::InvalidCallback)
        ));
        let callback = callback(&flow);
        let exchange = flow.accept(&callback).unwrap();
        assert_eq!(exchange.form()[3], ("code", "synthetic"));
        assert!(matches!(
            flow.accept(&callback),
            Err(Error::AlreadyConsumed)
        ));
    }
    #[test]
    fn rejects_duplicates_expiry_and_denial() {
        let (_, mut flow) = config().start();
        let url = callback(&flow);
        assert!(matches!(
            flow.accept(&(url + "&code=second")),
            Err(Error::InvalidCallback)
        ));
        flow.created = Instant::now() - Duration::from_secs(601);
        assert!(matches!(flow.accept(&callback(&flow)), Err(Error::Expired)));
        let (_, mut flow) = config().start();
        let url = format!(
            "com.ngthvinh.kinetiq://auth/callback?error=access_denied&state={}",
            flow.state
        );
        assert!(matches!(flow.accept(&url), Err(Error::Denied)));
        assert!(matches!(flow.accept(&url), Err(Error::AlreadyConsumed)));
    }
}
