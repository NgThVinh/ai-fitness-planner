use crate::{account, auth::Identity};
use axum::{
    Extension, Json,
    extract::{Path, State},
    http::StatusCode,
    response::{IntoResponse, Response},
};
use kinetiq_domain::plan::PlanContent;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use sqlx::{PgPool, Postgres, Transaction};
use uuid::Uuid;

#[derive(Debug)]
pub struct Error(pub StatusCode, pub &'static str);
impl From<sqlx::Error> for Error {
    fn from(error: sqlx::Error) -> Self {
        if error
            .as_database_error()
            .is_some_and(|e| e.is_unique_violation())
        {
            Self(StatusCode::CONFLICT, "IDENTIFIER_CONFLICT")
        } else {
            Self(StatusCode::SERVICE_UNAVAILABLE, "STORAGE_UNAVAILABLE")
        }
    }
}
impl IntoResponse for Error {
    fn into_response(self) -> Response {
        (self.0, Json(json!({"code":self.1}))).into_response()
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(
    tag = "type",
    content = "payload",
    rename_all = "snake_case",
    rename_all_fields = "camelCase",
    deny_unknown_fields
)]
pub enum Change {
    Reschedule {
        journey_id: Uuid,
        version_id: Uuid,
        base_version_id: Uuid,
        expected_revision: i64,
        session_id: Uuid,
        start: i64,
        dependencies: Vec<Uuid>,
    },
    Create {
        journey_id: Uuid,
        goal_id: Uuid,
        goal_version_id: Uuid,
        version_id: Uuid,
        intent: String,
        content: PlanContent,
    },
    Draft {
        journey_id: Uuid,
        version_id: Uuid,
        expected_revision: i64,
        content: PlanContent,
    },
    Approve {
        journey_id: Uuid,
        version_id: Uuid,
        expected_revision: i64,
        rationale: String,
    },
    Cancel {
        journey_id: Uuid,
        version_id: Uuid,
    },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Mutation {
    pub operation_id: Uuid,
    pub change: Change,
}

fn invalid(code: &'static str) -> Error {
    Error(StatusCode::UNPROCESSABLE_ENTITY, code)
}
fn conflict() -> Error {
    Error(StatusCode::CONFLICT, "STALE_VERSION")
}

/// All authenticated writes serialize on the account row. This also makes
/// operation deduplication race-free. No network/model work runs inside this lock.
pub async fn mutate(pool: &PgPool, user: Uuid, request: &Mutation) -> Result<Value, Error> {
    if request.operation_id.is_nil() {
        return Err(invalid("INVALID_OPERATION_ID"));
    }
    let payload = serde_json::to_value(request).map_err(|_| invalid("INVALID_REQUEST"))?;
    let mut tx = pool.begin().await?;
    let owner: Option<Uuid> = sqlx::query_scalar("SELECT id FROM app_user WHERE id=$1 FOR UPDATE")
        .bind(user)
        .fetch_optional(&mut *tx)
        .await?;
    if owner.is_none() {
        return Err(Error(StatusCode::NOT_FOUND, "ACCOUNT_NOT_FOUND"));
    }
    let previous: Option<(Value, Value)> = sqlx::query_as("SELECT request, acknowledgement FROM processed_operation WHERE user_id=$1 AND operation_id=$2")
        .bind(user).bind(request.operation_id).fetch_optional(&mut *tx).await?;
    if let Some((original, response)) = previous {
        if original != payload {
            return Err(Error(StatusCode::CONFLICT, "OPERATION_REUSED"));
        }
        return Ok(response);
    }
    let result = match &request.change {
        Change::Reschedule {
            journey_id,
            version_id,
            base_version_id,
            expected_revision,
            session_id,
            start,
            dependencies,
        } => {
            let (goal, active, revision) = owned(&mut tx, user, *journey_id).await?;
            if active != Some(*base_version_id) || revision != *expected_revision {
                return Err(conflict());
            }
            if version_id.is_nil() || version_id == base_version_id || dependencies.len() > 50 {
                return Err(invalid("INVALID_OPERATION"));
            }
            for dependency in dependencies {
                let accepted:bool = sqlx::query_scalar("SELECT EXISTS(SELECT 1 FROM processed_operation WHERE user_id=$1 AND operation_id=$2)")
                    .bind(user).bind(dependency).fetch_one(&mut *tx).await?;
                if !accepted || *dependency == request.operation_id {
                    return Err(Error(StatusCode::CONFLICT, "DEPENDENCY_PENDING"));
                }
            }
            let raw: Value = sqlx::query_scalar(
                "SELECT content FROM journey_version WHERE journey_id=$1 AND id=$2",
            )
            .bind(journey_id)
            .bind(base_version_id)
            .fetch_one(&mut *tx)
            .await?;
            let mut content: PlanContent =
                serde_json::from_value(raw).map_err(|_| invalid("INVALID_CONTENT"))?;
            let session = content
                .sessions
                .iter_mut()
                .find(|s| s.id == *session_id)
                .ok_or(Error(StatusCode::NOT_FOUND, "SESSION_NOT_FOUND"))?;
            if session.start == *start {
                return Err(invalid("NO_CHANGE"));
            }
            session.start = *start;
            content.validate().map_err(invalid)?;
            let next: i64 = sqlx::query_scalar(
                "SELECT COALESCE(MAX(version),0)+1 FROM journey_version WHERE journey_id=$1",
            )
            .bind(journey_id)
            .fetch_one(&mut *tx)
            .await?;
            insert_version(
                &mut tx,
                *journey_id,
                goal,
                *version_id,
                next,
                active,
                &content,
            )
            .await?;
            sqlx::query("UPDATE journey_version SET status='superseded' WHERE id=$1")
                .bind(base_version_id)
                .execute(&mut *tx)
                .await?;
            sqlx::query("UPDATE journey_version SET status='active' WHERE id=$1")
                .bind(version_id)
                .execute(&mut *tx)
                .await?;
            sqlx::query("INSERT INTO plan_revision(id,journey_id,from_version_id,to_version_id,rationale,actor_id) VALUES($1,$2,$3,$4,$5,$6)")
                .bind(Uuid::new_v4()).bind(journey_id).bind(base_version_id).bind(version_id).bind("Explicit single-session reschedule").bind(user).execute(&mut *tx).await?;
            sqlx::query("UPDATE journey SET active_version_id=$1,revision=revision+1 WHERE id=$2")
                .bind(version_id)
                .bind(journey_id)
                .execute(&mut *tx)
                .await?;
            json!({"journeyId":journey_id,"versionId":version_id,"revision":revision+1,"status":"active","content":content})
        }
        Change::Create {
            journey_id,
            goal_id,
            goal_version_id,
            version_id,
            intent,
            content,
        } => {
            content.validate().map_err(invalid)?;
            if [*journey_id, *goal_id, *goal_version_id, *version_id]
                .iter()
                .any(Uuid::is_nil)
                || intent.trim().is_empty()
                || intent.len() > 4000
                || content.goal_version_id != *goal_version_id
            {
                return Err(invalid("INVALID_GOAL"));
            }
            sqlx::query("INSERT INTO goal(id,user_id) VALUES($1,$2)")
                .bind(goal_id)
                .bind(user)
                .execute(&mut *tx)
                .await?;
            sqlx::query("INSERT INTO goal_version(id,goal_id,version,intent) VALUES($1,$2,1,$3)")
                .bind(goal_version_id)
                .bind(goal_id)
                .bind(intent)
                .execute(&mut *tx)
                .await?;
            sqlx::query("INSERT INTO journey(id,user_id,goal_id) VALUES($1,$2,$3)")
                .bind(journey_id)
                .bind(user)
                .bind(goal_id)
                .execute(&mut *tx)
                .await?;
            insert_version(
                &mut tx,
                *journey_id,
                *goal_id,
                *version_id,
                1,
                None,
                content,
            )
            .await?;
            json!({"journeyId":journey_id,"versionId":version_id,"revision":0,"status":"draft"})
        }
        Change::Draft {
            journey_id,
            version_id,
            expected_revision,
            content,
        } => {
            content.validate().map_err(invalid)?;
            let (goal, active, revision) = owned(&mut tx, user, *journey_id).await?;
            if revision != *expected_revision {
                return Err(conflict());
            }
            if version_id.is_nil() {
                return Err(invalid("INVALID_VERSION_ID"));
            }
            let valid: bool = sqlx::query_scalar(
                "SELECT EXISTS(SELECT 1 FROM goal_version WHERE id=$1 AND goal_id=$2)",
            )
            .bind(content.goal_version_id)
            .bind(goal)
            .fetch_one(&mut *tx)
            .await?;
            if !valid {
                return Err(invalid("WRONG_GOAL_VERSION"));
            }
            let next: i64 = sqlx::query_scalar(
                "SELECT COALESCE(MAX(version),0)+1 FROM journey_version WHERE journey_id=$1",
            )
            .bind(journey_id)
            .fetch_one(&mut *tx)
            .await?;
            insert_version(
                &mut tx,
                *journey_id,
                goal,
                *version_id,
                next,
                active,
                content,
            )
            .await?;
            json!({"journeyId":journey_id,"versionId":version_id,"revision":revision,"status":"draft"})
        }
        Change::Approve {
            journey_id,
            version_id,
            expected_revision,
            rationale,
        } => {
            let (_, active, revision) = owned(&mut tx, user, *journey_id).await?;
            if revision != *expected_revision {
                return Err(conflict());
            }
            let candidate: Option<(String, Option<Uuid>, Value)> = sqlx::query_as("SELECT status,based_on_version_id,content FROM journey_version WHERE journey_id=$1 AND id=$2")
                .bind(journey_id).bind(version_id).fetch_optional(&mut *tx).await?;
            let Some((status, base, content)) = candidate else {
                return Err(Error(StatusCode::NOT_FOUND, "VERSION_NOT_FOUND"));
            };
            if status != "draft" || base != active {
                return Err(conflict());
            }
            serde_json::from_value::<PlanContent>(content)
                .map_err(|_| invalid("INVALID_CONTENT"))?
                .validate()
                .map_err(invalid)?;
            if rationale.trim().is_empty() || rationale.len() > 4000 {
                return Err(invalid("RATIONALE_REQUIRED"));
            }
            if let Some(old) = active {
                sqlx::query(
                    "UPDATE journey_version SET status='superseded' WHERE id=$1 AND journey_id=$2",
                )
                .bind(old)
                .bind(journey_id)
                .execute(&mut *tx)
                .await?;
                sqlx::query("INSERT INTO plan_revision(id,journey_id,from_version_id,to_version_id,rationale,actor_id) VALUES($1,$2,$3,$4,$5,$6)")
                    .bind(Uuid::new_v4()).bind(journey_id).bind(old).bind(version_id).bind(rationale).bind(user).execute(&mut *tx).await?;
            }
            sqlx::query("UPDATE journey_version SET status='active' WHERE id=$1 AND journey_id=$2")
                .bind(version_id)
                .bind(journey_id)
                .execute(&mut *tx)
                .await?;
            sqlx::query("UPDATE journey SET active_version_id=$1,revision=revision+1 WHERE id=$2")
                .bind(version_id)
                .bind(journey_id)
                .execute(&mut *tx)
                .await?;
            json!({"journeyId":journey_id,"versionId":version_id,"revision":revision+1,"status":"active"})
        }
        Change::Cancel {
            journey_id,
            version_id,
        } => {
            owned(&mut tx, user, *journey_id).await?;
            let count = sqlx::query("UPDATE journey_version SET status='cancelled' WHERE journey_id=$1 AND id=$2 AND status='draft'")
                .bind(journey_id).bind(version_id).execute(&mut *tx).await?.rows_affected();
            if count != 1 {
                return Err(conflict());
            }
            json!({"journeyId":journey_id,"versionId":version_id,"status":"cancelled"})
        }
    };
    sqlx::query("INSERT INTO processed_operation(user_id,operation_id,request,acknowledgement) VALUES($1,$2,$3,$4)")
        .bind(user).bind(request.operation_id).bind(payload).bind(&result).execute(&mut *tx).await?;
    let content = match &request.change {
        Change::Create { content, .. } | Change::Draft { content, .. } => Some(content),
        _ => None,
    };
    sqlx::query("INSERT INTO account_change(user_id,operation_id,data) VALUES($1,$2,$3)")
        .bind(user)
        .bind(request.operation_id)
        .bind(json!({"result":result,"content":content}))
        .execute(&mut *tx)
        .await?;
    tx.commit().await?;
    Ok(result)
}

async fn owned(
    tx: &mut Transaction<'_, Postgres>,
    user: Uuid,
    journey: Uuid,
) -> Result<(Uuid, Option<Uuid>, i64), Error> {
    sqlx::query_as("SELECT goal_id,active_version_id,revision FROM journey WHERE id=$1 AND user_id=$2 FOR UPDATE")
        .bind(journey).bind(user).fetch_optional(&mut **tx).await?
        .ok_or(Error(StatusCode::NOT_FOUND,"JOURNEY_NOT_FOUND"))
}

async fn insert_version(
    tx: &mut Transaction<'_, Postgres>,
    journey: Uuid,
    goal: Uuid,
    version: Uuid,
    number: i64,
    base: Option<Uuid>,
    content: &PlanContent,
) -> Result<(), Error> {
    sqlx::query("INSERT INTO journey_version(id,journey_id,goal_id,goal_version_id,version,based_on_version_id,status,content) VALUES($1,$2,$3,$4,$5,$6,'draft',$7)")
        .bind(version).bind(journey).bind(goal).bind(content.goal_version_id).bind(number).bind(base)
        .bind(serde_json::to_value(content).map_err(|_| invalid("INVALID_CONTENT"))?).execute(&mut **tx).await?;
    Ok(())
}

pub async fn submit(
    State(pool): State<PgPool>,
    Extension(identity): Extension<Identity>,
    Json(request): Json<Mutation>,
) -> Result<Json<Value>, Error> {
    let user = account::resolve(&pool, &identity).await?.id;
    mutate(&pool, user, &request).await.map(Json)
}

pub async fn list(
    State(pool): State<PgPool>,
    Extension(identity): Extension<Identity>,
) -> Result<Json<Vec<Value>>, Error> {
    let user = account::resolve(&pool, &identity).await?.id;
    let rows: Vec<(Uuid, Option<Uuid>, i64)> = sqlx::query_as("SELECT id,active_version_id,revision FROM journey WHERE user_id=$1 ORDER BY created_at DESC,id LIMIT 100")
        .bind(user).fetch_all(&pool).await?;
    Ok(Json(rows.into_iter().map(|(id,active,revision)|json!({"id":id,"activeVersionId":active,"revision":revision})).collect()))
}

pub async fn versions(
    State(pool): State<PgPool>,
    Extension(identity): Extension<Identity>,
    Path(journey): Path<Uuid>,
) -> Result<Json<Vec<Value>>, Error> {
    let user = account::resolve(&pool, &identity).await?.id;
    let exists: bool =
        sqlx::query_scalar("SELECT EXISTS(SELECT 1 FROM journey WHERE id=$1 AND user_id=$2)")
            .bind(journey)
            .bind(user)
            .fetch_one(&pool)
            .await?;
    if !exists {
        return Err(Error(StatusCode::NOT_FOUND, "JOURNEY_NOT_FOUND"));
    }
    let rows: Vec<(Uuid,i64,String,Value)> = sqlx::query_as("SELECT id,version,status,content FROM journey_version WHERE journey_id=$1 ORDER BY version DESC LIMIT 100")
        .bind(journey).fetch_all(&pool).await?;
    Ok(Json(rows.into_iter().map(|(id,version,status,content)|json!({"id":id,"version":version,"status":status,"content":content})).collect()))
}
