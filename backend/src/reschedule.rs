use crate::{
    account,
    auth::Identity,
    journey::{self, Change, Error, Mutation},
};
use axum::{Extension, Json, extract::State, http::StatusCode};
use kinetiq_domain::{Operation, PendingOperation};
use serde_json::Value;
use sqlx::PgPool;

/// Adapter for the exact durable operation persisted by the Tauri offline service.
pub async fn submit(
    State(pool): State<PgPool>,
    Extension(identity): Extension<Identity>,
    Json(operation): Json<PendingOperation>,
) -> Result<Json<Value>, Error> {
    if operation.contract_version != 1 {
        return Err(Error(
            StatusCode::UNPROCESSABLE_ENTITY,
            "UNSUPPORTED_CONTRACT",
        ));
    }
    let revision = i64::try_from(operation.expected_server_revision)
        .map_err(|_| Error(StatusCode::UNPROCESSABLE_ENTITY, "INVALID_REVISION"))?;
    let user = account::resolve(&pool, &identity).await?.id;
    let Operation::Reschedule(change) = operation.operation;
    let request = Mutation {
        operation_id: operation.operation_id.as_uuid(),
        change: Change::Reschedule {
            journey_id: operation.aggregate_id.as_uuid(),
            version_id: operation.candidate_version_id.as_uuid(),
            base_version_id: operation.base_version_id.as_uuid(),
            expected_revision: revision,
            session_id: change.session_id.as_uuid(),
            start: change.start.0,
            dependencies: operation
                .dependency_operation_ids
                .into_iter()
                .map(|id| id.as_uuid())
                .collect(),
        },
    };
    journey::mutate(&pool, user, &request).await.map(Json)
}
