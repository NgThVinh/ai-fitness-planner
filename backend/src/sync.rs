use crate::{
    account,
    auth::Identity,
    journey::{Error, Mutation, mutate},
};
use axum::{
    Extension, Json,
    extract::{Query, State},
    http::StatusCode,
};
use serde::Deserialize;
use serde_json::{Value, json};
use sqlx::PgPool;
use uuid::Uuid;

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Pull {
    pub cursor: Option<Uuid>,
}

pub async fn pull_for(pool: &PgPool, user: Uuid, cursor: Option<Uuid>) -> Result<Value, Error> {
    let after = if let Some(cursor) = cursor {
        sqlx::query_scalar::<_, i64>("SELECT sequence FROM sync_cursor WHERE id=$1 AND user_id=$2 AND created_at > now() - interval '30 days'")
            .bind(cursor).bind(user).fetch_optional(pool).await?
            .ok_or(Error(StatusCode::CONFLICT,"SYNC_RESET_REQUIRED"))?
    } else {
        0
    };
    let mut rows: Vec<(i64,Uuid,Value)> = sqlx::query_as("SELECT sequence,operation_id,data FROM account_change WHERE user_id=$1 AND sequence>$2 ORDER BY sequence LIMIT 101")
        .bind(user).bind(after).fetch_all(pool).await?;
    let more = rows.len() > 100;
    rows.truncate(100);
    let sequence = rows.last().map(|r| r.0).unwrap_or(after);
    let next: Uuid = sqlx::query_scalar(
        "INSERT INTO sync_cursor(id,user_id,sequence) VALUES($1,$2,$3)
        ON CONFLICT(user_id,sequence) DO UPDATE SET created_at=now() RETURNING id",
    )
    .bind(Uuid::new_v4())
    .bind(user)
    .bind(sequence)
    .fetch_one(pool)
    .await?;
    Ok(
        json!({"cursor":next,"hasMore":more,"changes":rows.into_iter().map(|(_,operation,data)|json!({"operationId":operation,"data":data})).collect::<Vec<_>>() }),
    )
}

pub async fn pull(
    State(pool): State<PgPool>,
    Extension(identity): Extension<Identity>,
    Query(query): Query<Pull>,
) -> Result<Json<Value>, Error> {
    let user = account::resolve(&pool, &identity).await?.id;
    pull_for(&pool, user, query.cursor).await.map(Json)
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Batch {
    pub operations: Vec<Mutation>,
}

pub async fn push(
    State(pool): State<PgPool>,
    Extension(identity): Extension<Identity>,
    Json(batch): Json<Batch>,
) -> Result<Json<Value>, Error> {
    if batch.operations.is_empty() || batch.operations.len() > 50 {
        return Err(Error(
            StatusCode::UNPROCESSABLE_ENTITY,
            "INVALID_BATCH_SIZE",
        ));
    }
    let user = account::resolve(&pool, &identity).await?.id;
    let mut results = vec![];
    for operation in batch.operations {
        let (outcome, stop) = match mutate(&pool, user, &operation).await {
            Ok(result) => (
                json!({"operationId":operation.operation_id,"status":"accepted","result":result}),
                false,
            ),
            Err(error) => (
                json!({"operationId":operation.operation_id,"status":if error.0==StatusCode::CONFLICT {"conflict"} else {"rejected"},"code":error.1,"retryable":error.0.is_server_error()}),
                true,
            ),
        };
        results.push(outcome);
        // Later operations may depend on the failed one. Leave them queued.
        if stop {
            break;
        }
    }
    Ok(Json(json!({"results":results})))
}
