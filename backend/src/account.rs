use crate::auth::Identity;
use axum::{Extension, Json, extract::State, http::StatusCode};
use serde::Serialize;
use sqlx::PgPool;
use uuid::Uuid;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Account {
    pub id: Uuid,
    pub preferred_language: String,
    pub timezone: String,
}

/// Resolve solely from verified identity. Never accept account IDs from the client.
pub async fn resolve(pool: &PgPool, identity: &Identity) -> Result<Account, sqlx::Error> {
    let mut tx = pool.begin().await?;
    let id: Uuid = sqlx::query_scalar(
        "INSERT INTO app_user (id, issuer, subject) VALUES ($1, $2, $3)
         ON CONFLICT (issuer, subject) DO UPDATE SET subject = EXCLUDED.subject RETURNING id",
    )
    .bind(Uuid::new_v4())
    .bind(&identity.iss)
    .bind(&identity.sub)
    .fetch_one(&mut *tx)
    .await?;
    sqlx::query("INSERT INTO user_context (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING")
        .bind(id)
        .execute(&mut *tx)
        .await?;
    let (preferred_language, timezone): (String, String) =
        sqlx::query_as("SELECT preferred_language, timezone FROM user_context WHERE user_id = $1")
            .bind(id)
            .fetch_one(&mut *tx)
            .await?;
    tx.commit().await?;
    Ok(Account {
        id,
        preferred_language,
        timezone,
    })
}

pub async fn me(
    State(pool): State<PgPool>,
    Extension(identity): Extension<Identity>,
) -> Result<Json<Account>, (StatusCode, Json<serde_json::Value>)> {
    resolve(&pool, &identity).await.map(Json).map_err(|_| {
        (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(serde_json::json!({"code":"STORAGE_UNAVAILABLE"})),
        )
    })
}
