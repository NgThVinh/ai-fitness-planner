use axum::{
    body::Body,
    http::{Request, StatusCode},
};
use jsonwebtoken::{Algorithm, EncodingKey, Header, encode, get_current_timestamp};
use kinetiq_api::{auth::Verifier, router_with_auth};
use serde_json::{Value, json};
use std::sync::Arc;
use tower::ServiceExt;

// These fixtures are public test material. Never configure them in a deployment.
const PRIVATE: &[u8] = include_bytes!("fixtures/test-only-private.pem");
const PUBLIC: &[u8] = include_bytes!("fixtures/test-only-public.pem");

fn verifier() -> Verifier {
    Verifier::new(
        "https://identity.example",
        "kinetiq-api",
        "test-key",
        PUBLIC,
    )
    .unwrap()
}
fn claims() -> Value {
    json!({"iss":"https://identity.example", "aud":"kinetiq-api", "sub":"user-a", "exp":get_current_timestamp() + 300})
}
fn token(claims: &Value) -> String {
    let mut header = Header::new(Algorithm::RS256);
    header.kid = Some("test-key".into());
    encode(
        &header,
        claims,
        &EncodingKey::from_rsa_pem(PRIVATE).unwrap(),
    )
    .unwrap()
}

#[test]
fn verifies_signed_identity_and_rejects_invalid_claims() {
    let verifier = verifier();
    assert_eq!(verifier.verify(&token(&claims())).unwrap().sub, "user-a");
    for (key, value) in [
        ("iss", json!("https://attacker.example")),
        ("aud", json!("mobile-client-id")),
        ("sub", json!(" ")),
        ("exp", json!(1)),
        ("nbf", json!(get_current_timestamp() + 300)),
    ] {
        let mut altered = claims();
        altered[key] = value;
        assert!(
            verifier.verify(&token(&altered)).is_err(),
            "accepted invalid {key}"
        );
    }
    let mut missing = claims();
    missing.as_object_mut().unwrap().remove("exp");
    assert!(verifier.verify(&token(&missing)).is_err());
}

#[test]
fn rejects_algorithm_confusion_unknown_keys_and_signature_tampering() {
    let verifier = verifier();
    let hs = encode(
        &Header::new(Algorithm::HS256),
        &claims(),
        &EncodingKey::from_secret(PUBLIC),
    )
    .unwrap();
    assert!(verifier.verify(&hs).is_err());
    let mut header = Header::new(Algorithm::RS256);
    header.kid = Some("unknown".into());
    let unknown = encode(
        &header,
        &claims(),
        &EncodingKey::from_rsa_pem(PRIVATE).unwrap(),
    )
    .unwrap();
    assert!(verifier.verify(&unknown).is_err());
    let mut parts: Vec<String> = token(&claims()).split('.').map(str::to_owned).collect();
    parts[1] = "eyJzdWIiOiJhdHRhY2tlciJ9".into();
    assert!(verifier.verify(&parts.join(".")).is_err());
}

#[test]
fn configuration_is_disabled_or_complete_without_implicit_defaults() {
    assert!(Verifier::from_environment(|_| None).unwrap().is_none());
    assert!(
        Verifier::from_environment(
            |key| (key == "KINETIQ_AUTH_ISSUER").then(|| "https://identity.example".into())
        )
        .is_err()
    );
    assert!(Verifier::new("http://identity.example", "api", "kid", PUBLIC).is_err());
    assert!(Verifier::new("https://identity.example", "", "kid", PUBLIC).is_err());
}

#[tokio::test]
async fn account_endpoint_enforces_auth_before_database_access() {
    let pool = sqlx::postgres::PgPoolOptions::new()
        .connect_lazy("postgres://localhost/test")
        .unwrap();
    pool.close().await;
    let request = || {
        Request::builder()
            .uri("/v1/me")
            .body(Body::empty())
            .unwrap()
    };
    assert_eq!(
        router_with_auth(pool.clone(), None)
            .oneshot(request())
            .await
            .unwrap()
            .status(),
        StatusCode::SERVICE_UNAVAILABLE
    );
    let app = router_with_auth(pool, Some(Arc::new(verifier())));
    let response = app.clone().oneshot(request()).await.unwrap();
    assert_eq!(response.status(), StatusCode::UNAUTHORIZED);
    assert_eq!(response.headers()["www-authenticate"], "Bearer");
    let bad = Request::builder()
        .uri("/v1/me")
        .header("Authorization", "Bearer invalid")
        .body(Body::empty())
        .unwrap();
    assert_eq!(
        app.clone().oneshot(bad).await.unwrap().status(),
        StatusCode::UNAUTHORIZED
    );
    let valid = Request::builder()
        .uri("/v1/me")
        .header("Authorization", format!("Bearer {}", token(&claims())))
        .body(Body::empty())
        .unwrap();
    // Valid identity reaches the closed database and receives a sanitized storage error.
    assert_eq!(
        app.oneshot(valid).await.unwrap().status(),
        StatusCode::SERVICE_UNAVAILABLE
    );
}
