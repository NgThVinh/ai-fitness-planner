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
    key: DecodingKey,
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
        if !issuer.starts_with("https://") || audience.trim().is_empty() || kid.trim().is_empty() {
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
            key,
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
        let identity = decode::<Identity>(token, &self.key, &self.validation)
            .map_err(|_| "Invalid token")?
            .claims;
        if identity.sub.trim().is_empty() {
            return Err("Invalid token");
        }
        Ok(identity)
    }

    pub fn from_environment(
        get: impl Fn(&str) -> Option<String>,
    ) -> Result<Option<Self>, &'static str> {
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
    match token.and_then(|token| verifier.verify(token).ok()) {
        Some(identity) => {
            request.extensions_mut().insert(identity);
            let mut response = next.run(request).await;
            response.headers_mut().insert(
                header::CACHE_CONTROL,
                axum::http::HeaderValue::from_static("no-store"),
            );
            response
        }
        None => unauthorized(),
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
