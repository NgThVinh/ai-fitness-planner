use axum::{
    body::{Body, to_bytes},
    http::{Request, StatusCode},
};
use jsonwebtoken::{Algorithm, EncodingKey, Header, encode, get_current_timestamp};
use kinetiq_api::{MIGRATOR, auth::Verifier, router_with_auth};
use serde_json::{Value, json};
use std::sync::Arc;
use tower::ServiceExt;
use uuid::Uuid;

#[tokio::test]
#[ignore = "requires PostgreSQL; included in CI"]
async fn authenticated_http_account_and_planning_boundaries() {
    let pool =
        sqlx::PgPool::connect(&std::env::var("DATABASE_URL").expect("dedicated test database"))
            .await
            .unwrap();
    MIGRATOR.run(&pool).await.unwrap();
    let public = include_bytes!("fixtures/test-only-public.pem");
    let verifier =
        Verifier::new("https://http-test.example", "kinetiq-api", "test", public).unwrap();
    let subject = Uuid::new_v4().to_string();
    let mut header = Header::new(Algorithm::RS256);
    header.kid = Some("test".into());
    let token=encode(&header,&json!({"iss":"https://http-test.example","sub":subject,"aud":"kinetiq-api","exp":get_current_timestamp()+300}),
        &EncodingKey::from_rsa_pem(include_bytes!("fixtures/test-only-private.pem")).unwrap()).unwrap();
    let app = router_with_auth(pool.clone(), Some(Arc::new(verifier)));
    let req = |path: &str| {
        Request::builder()
            .uri(path)
            .header("Authorization", format!("Bearer {token}"))
            .body(Body::empty())
            .unwrap()
    };
    let response = app.clone().oneshot(req("/v1/me")).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(response.headers()["cache-control"], "no-store");
    let me: Value =
        serde_json::from_slice(&to_bytes(response.into_body(), 65536).await.unwrap()).unwrap();
    assert_eq!(me["preferredLanguage"], "vi");
    assert_eq!(
        app.clone()
            .oneshot(req("/v1/journeys"))
            .await
            .unwrap()
            .status(),
        StatusCode::OK
    );
    assert_eq!(
        app.clone()
            .oneshot(req(&format!("/v1/journeys/{}/versions", Uuid::new_v4())))
            .await
            .unwrap()
            .status(),
        StatusCode::NOT_FOUND
    );
    let unauthorized = Request::builder()
        .uri("/v1/context")
        .body(Body::empty())
        .unwrap();
    assert_eq!(
        app.oneshot(unauthorized).await.unwrap().status(),
        StatusCode::UNAUTHORIZED
    );
    let user: Uuid = serde_json::from_value(me["id"].clone()).unwrap();
    sqlx::query("DELETE FROM app_user WHERE id=$1")
        .bind(user)
        .execute(&pool)
        .await
        .unwrap();
}
