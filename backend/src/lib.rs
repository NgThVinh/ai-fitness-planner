use axum::{Json, Router, extract::State, http::StatusCode, routing::get};
use serde::Serialize;
use sqlx::PgPool;
use std::{net::SocketAddr, time::Duration};
pub mod account;
pub mod ai;
pub mod auth;
pub mod chat;
pub mod context;
pub mod journey;
mod jwks;
pub mod reschedule;
pub mod sync;

pub static MIGRATOR: sqlx::migrate::Migrator = sqlx::migrate!("./migrations");

pub struct Config {
    pub database_url: String,
    pub bind: SocketAddr,
}

impl Config {
    /// Read through an injectable lookup so tests never modify process variables.
    pub fn read(get: impl Fn(&str) -> Option<String>) -> Result<Self, &'static str> {
        let database_url = get("DATABASE_URL")
            .filter(|s| !s.trim().is_empty())
            .ok_or("DATABASE_URL is required")?;
        if !(database_url.starts_with("postgres://") || database_url.starts_with("postgresql://")) {
            return Err("DATABASE_URL must use PostgreSQL");
        }
        let bind = get("KINETIQ_BIND")
            .unwrap_or_else(|| "127.0.0.1:8080".into())
            .parse()
            .map_err(|_| "KINETIQ_BIND must be an IP address and port")?;
        Ok(Self { database_url, bind })
    }
}

pub async fn connect(config: &Config) -> Result<PgPool, sqlx::Error> {
    sqlx::postgres::PgPoolOptions::new()
        .max_connections(5)
        .acquire_timeout(Duration::from_secs(3))
        .connect(&config.database_url)
        .await
}

#[derive(Serialize)]
struct Health {
    status: &'static str,
}

/// Operational endpoints are public. All business routes require explicitly
/// configured token verification and resolve their account from verified identity.
pub fn router(pool: PgPool) -> Router {
    router_with_auth(pool, None)
}

pub fn router_with_auth(pool: PgPool, verifier: Option<std::sync::Arc<auth::Verifier>>) -> Router {
    router_with_services(pool, verifier, None)
}

pub fn router_with_services(
    pool: PgPool,
    verifier: Option<std::sync::Arc<auth::Verifier>>,
    provider: Option<std::sync::Arc<ai::Provider>>,
) -> Router {
    let protected = Router::new()
        .route("/v1/me", get(account::me))
        .route("/v1/journeys", get(journey::list))
        .route("/v1/journeys/{id}/versions", get(journey::versions))
        .route(
            "/v1/planning/operations",
            axum::routing::post(journey::submit),
        )
        .route("/v1/sync/pull", get(sync::pull))
        .route("/v1/sync/push", axum::routing::post(sync::push))
        .route(
            "/v1/sync/reschedule",
            axum::routing::post(reschedule::submit),
        )
        .route("/v1/context", get(context::list))
        .route(
            "/v1/conversations/{id}/messages",
            get(chat::history).post(chat::send),
        )
        .route(
            "/v1/conversations/{id}",
            axum::routing::delete(chat::remove),
        )
        .layer(axum::Extension(provider))
        .route(
            "/v1/context/operations",
            axum::routing::post(context::submit),
        )
        .route_layer(axum::middleware::from_fn_with_state(
            verifier,
            auth::authenticate,
        ));
    Router::new()
        .route(
            "/health/live",
            get(|| async { Json(Health { status: "ok" }) }),
        )
        .route("/health/ready", get(ready))
        .merge(protected)
        .with_state(pool)
}

async fn ready(State(pool): State<PgPool>) -> (StatusCode, Json<Health>) {
    match tokio::time::timeout(
        Duration::from_secs(3),
        sqlx::query("SELECT 1").execute(&pool),
    )
    .await
    {
        Ok(Ok(_)) => (StatusCode::OK, Json(Health { status: "ready" })),
        _ => (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(Health {
                status: "unavailable",
            }),
        ),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::{body::Body, http::Request};
    use tower::ServiceExt;

    #[test]
    fn configuration_requires_database_and_valid_bind_without_exposing_secrets() {
        assert!(Config::read(|_| None).is_err());
        assert!(Config::read(|key| (key == "DATABASE_URL").then(|| "sqlite:test".into())).is_err());
        let config =
            Config::read(|key| (key == "DATABASE_URL").then(|| "postgres://localhost/test".into()))
                .unwrap();
        assert_eq!(config.bind.to_string(), "127.0.0.1:8080");
        assert!(
            Config::read(|key| Some(
                if key == "DATABASE_URL" {
                    "postgres://localhost/test"
                } else {
                    "invalid"
                }
                .into()
            ))
            .is_err()
        );
    }

    #[tokio::test]
    async fn liveness_is_independent_of_database_and_business_routes_are_closed() {
        let pool = sqlx::postgres::PgPoolOptions::new()
            .connect_lazy("postgres://localhost/test")
            .unwrap();
        let app = router(pool.clone());
        let response = app
            .clone()
            .oneshot(
                Request::builder()
                    .uri("/health/live")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(response.status(), StatusCode::OK);
        let response = app
            .oneshot(
                Request::builder()
                    .uri("/v1/journeys/current")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(response.status(), StatusCode::NOT_FOUND);
        pool.close().await;
        let response = router(pool)
            .oneshot(
                Request::builder()
                    .uri("/health/ready")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(response.status(), StatusCode::SERVICE_UNAVAILABLE);
    }
}
