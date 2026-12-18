//! Trusted configuration supplies verification keys. Token headers cannot select
//! URLs or algorithms. No unverified claims cross the authentication boundary.
use axum::{
    Json,
    extract::{Request, State},
    http::{StatusCode, header},
    middleware::Next,
    response::{IntoResponse, Response},
};
use jsonwebtoken::{Algorithm, DecodingKey, Validation, decode, decode_header};
use serde::Deserialize;
use std::sync::Arc;

pub struct Verifier {
    key: Option<DecodingKey>,
    remote: Option<crate::jwks::Remote>,
    kid: String,
    validation: Validation,
}

#[derive(Clone, Debug, Deserialize)]
pub struct Identity {
    pub iss: String,
    pub sub: String,
}

impl Verifier {
    pub fn new(
        issuer: &str,
        audience: &str,
        kid: &str,
        public_pem: &[u8],
    ) -> Result<Self, &'static str> {
        if !valid_issuer(issuer) || audience.trim().is_empty() || kid.trim().is_empty() {
            return Err("Authentication requires HTTPS issuer, API audience and key ID");
        }
        let key = DecodingKey::from_rsa_pem(public_pem).map_err(|_| "Invalid RSA public key")?;
        let mut validation = Validation::new(Algorithm::RS256);
        validation.set_issuer(&[issuer]);
        validation.set_audience(&[audience]);
        validation.set_required_spec_claims(&["exp", "iss", "aud", "sub"]);
        validation.validate_nbf = true;
        validation.leeway = 30;
        Ok(Self {
            key: Some(key),
            remote: None,
            kid: kid.into(),
            validation,
        })
    }

    pub fn verify(&self, token: &str) -> Result<Identity, &'static str> {
        if token.len() > 16384 {
            return Err("Invalid token");
        }
        let header = decode_header(token).map_err(|_| "Invalid token")?;
        if header.alg != Algorithm::RS256 || header.kid.as_deref() != Some(&self.kid) {
            return Err("Invalid token");
        }
        self.decode(token, self.key.as_ref().ok_or("Invalid token")?)
    }

    fn decode(&self, token: &str, key: &DecodingKey) -> Result<Identity, &'static str> {
        let identity = decode::<Identity>(token, key, &self.validation)
            .map_err(|_| "Invalid token")?
            .claims;
        if identity.sub.trim().is_empty() {
            return Err("Invalid token");
        }
        Ok(identity)
    }

    pub fn new_jwks(issuer: &str, audience: &str, url: &str) -> Result<Self, &'static str> {
        let endpoint = reqwest::Url::parse(url).map_err(|_| "Invalid JWKS URL")?;
        let issuer_url = reqwest::Url::parse(issuer).map_err(|_| "Invalid issuer")?;
        if !valid_issuer(issuer)
            || issuer_url.host_str().is_none()
            || endpoint.scheme() != "https"
            || endpoint.host_str().is_none()
            || !endpoint.username().is_empty()
            || endpoint.password().is_some()
            || endpoint.fragment().is_some()
            || audience.trim().is_empty()
        {
            return Err("Invalid JWKS configuration");
        }
        let mut validation = Validation::new(Algorithm::RS256);
        validation.set_issuer(&[issuer]);
        validation.set_audience(&[audience]);
        validation.set_required_spec_claims(&["exp", "iss", "aud", "sub"]);
        validation.validate_nbf = true;
        validation.leeway = 30;
        Ok(Self {
            key: None,
            remote: Some(crate::jwks::Remote::new(endpoint)?),
            kid: String::new(),
            validation,
        })
    }

    pub async fn verify_async(&self, token: &str) -> Result<Identity, &'static str> {
        let Some(remote) = &self.remote else {
            return self.verify(token);
        };
        if token.len() > 16384 {
            return Err("Invalid token");
        }
        let header = decode_header(token).map_err(|_| "Invalid token")?;
        if header.alg != Algorithm::RS256 {
            return Err("Invalid token");
        }
        let kid = header.kid.as_deref().ok_or("Invalid token")?;
        let key = remote.key(kid).await?;
        self.decode(token, &key)
    }

    pub fn from_environment(
        get: impl Fn(&str) -> Option<String>,
    ) -> Result<Option<Self>, &'static str> {
        if let Some(url) = get("KINETIQ_AUTH_JWKS_URL") {
            if get("KINETIQ_AUTH_KEY_ID").is_some() || get("KINETIQ_AUTH_PUBLIC_KEY_PATH").is_some()
            {
                return Err("Select static key or JWKS configuration");
            }
            let issuer = get("KINETIQ_AUTH_ISSUER").ok_or("Missing issuer")?;
            let audience = get("KINETIQ_AUTH_AUDIENCE").ok_or("Missing audience")?;
            return Self::new_jwks(&issuer, &audience, &url).map(Some);
        }
        let values = [
            "KINETIQ_AUTH_ISSUER",
            "KINETIQ_AUTH_AUDIENCE",
            "KINETIQ_AUTH_KEY_ID",
            "KINETIQ_AUTH_PUBLIC_KEY_PATH",
        ]
        .map(get);
        if values.iter().all(Option::is_none) {
            return Ok(None);
        }
        let [Some(issuer), Some(audience), Some(kid), Some(path)] = values else {
            return Err("Incomplete authentication configuration");
        };
        let key = std::fs::read(path).map_err(|_| "Unable to read authentication public key")?;
        Self::new(&issuer, &audience, &kid, &key).map(Some)
    }
}

fn valid_issuer(issuer: &str) -> bool {
    reqwest::Url::parse(issuer).is_ok_and(|url| {
        url.scheme() == "https"
            && url.host_str().is_some()
            && url.username().is_empty()
            && url.password().is_none()
            && url.query().is_none()
            && url.fragment().is_none()
    })
}

#[cfg(test)]
mod remote_tests {
    use super::*;
    use axum::{Json, Router, routing::get};
    use jsonwebtoken::{EncodingKey, Header, encode, get_current_timestamp};
    use serde_json::{Value, json};

    #[tokio::test]
    async fn signed_tokens_require_trusted_issuer_audience_and_remote_key() {
        let fixture: Value =
            serde_json::from_str(include_str!("../tests/fixtures/test-only-jwks.json")).unwrap();
        let app = Router::new().route(
            "/keys",
            get(move || {
                let fixture = fixture.clone();
                async move { Json(fixture) }
            }),
        );
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let url = format!("http://{}/keys", listener.local_addr().unwrap());
        let task = tokio::spawn(async move { axum::serve(listener, app).await.unwrap() });
        let mut verifier = Verifier::new_jwks(
            "https://identity.example",
            "api",
            "https://identity.example/keys",
        )
        .unwrap();
        // Test transport substitution only. Deployment constructors require HTTPS.
        verifier.remote = Some(crate::jwks::Remote::new(url.parse().unwrap()).unwrap());
        let mut header = Header::new(Algorithm::RS256);
        header.kid = Some("first".into());
        let key =
            EncodingKey::from_rsa_pem(include_bytes!("../tests/fixtures/test-only-private.pem"))
                .unwrap();
        let mut claims = json!({"iss":"https://identity.example","aud":"api","sub":"user","exp":get_current_timestamp()+300});
        let token = encode(&header, &claims, &key).unwrap();
        assert_eq!(verifier.verify_async(&token).await.unwrap().sub, "user");
        claims["aud"] = json!("mobile-client-id");
        assert!(
            verifier
                .verify_async(&encode(&header, &claims, &key).unwrap())
                .await
                .is_err()
        );
        assert!(
            Verifier::new_jwks(
                "https://identity.example",
                "api",
                "http://identity.example/keys"
            )
            .is_err()
        );
        assert!(!valid_issuer("https://user:password@identity.example"));
        task.abort();
    }
}

pub async fn authenticate(
    State(verifier): State<Option<Arc<Verifier>>>,
    mut request: Request,
    next: Next,
) -> Response {
    let Some(verifier) = verifier else {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(serde_json::json!({"code":"AUTH_UNAVAILABLE"})),
        )
            .into_response();
    };
    let headers = request.headers().get_all(header::AUTHORIZATION);
    let mut values = headers.iter();
    let token = values
        .next()
        .and_then(|value| value.to_str().ok())
        .and_then(|value| {
            let (scheme, token) = value.split_once(' ')?;
            (scheme.eq_ignore_ascii_case("Bearer")
                && !token.is_empty()
                && !token.contains(char::is_whitespace))
            .then_some(token)
        });
    if values.next().is_some() {
        return unauthorized();
    }
    let result = match token {
        Some(token) => verifier.verify_async(token).await,
        None => Err("Invalid token"),
    };
    match result {
        Ok(identity) => {
            request.extensions_mut().insert(identity);
            let mut response = next.run(request).await;
            response.headers_mut().insert(
                header::CACHE_CONTROL,
                axum::http::HeaderValue::from_static("no-store"),
            );
            response
        }
        Err("AUTH_UNAVAILABLE") => (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(serde_json::json!({"code":"AUTH_UNAVAILABLE"})),
        )
            .into_response(),
        Err(_) => unauthorized(),
    }
}

fn unauthorized() -> Response {
    (
        StatusCode::UNAUTHORIZED,
        [(header::WWW_AUTHENTICATE, "Bearer")],
        Json(serde_json::json!({"code":"UNAUTHORIZED"})),
    )
        .into_response()
}
