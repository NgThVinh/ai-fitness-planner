use crate::{account, auth::Identity, journey::Error};
use axum::{Extension, Json, extract::State, http::StatusCode};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use sqlx::PgPool;
use uuid::Uuid;

#[derive(Clone, Copy, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Purpose {
    Planning,
    ExerciseAdaptation,
    NutritionGuidance,
}
impl Purpose {
    fn key(self) -> &'static str {
        match self {
            Self::Planning => "planning",
            Self::ExerciseAdaptation => "exercise_adaptation",
            Self::NutritionGuidance => "nutrition_guidance",
        }
    }
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(
    tag = "type",
    content = "payload",
    rename_all = "snake_case",
    rename_all_fields = "camelCase",
    deny_unknown_fields
)]
pub enum Change {
    Save {
        id: Uuid,
        kind: String,
        key: String,
        value: String,
        purposes: Vec<Purpose>,
        valid_until: Option<i64>,
    },
    Remove {
        id: Uuid,
    },
    Clear,
    Permission {
        purpose: Purpose,
        granted: bool,
    },
    Preferences {
        preferred_language: String,
        timezone: String,
    },
}
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Mutation {
    pub operation_id: Uuid,
    pub change: Change,
}

pub async fn mutate(pool: &PgPool, user: Uuid, request: &Mutation) -> Result<Value, Error> {
    if request.operation_id.is_nil() {
        return Err(Error(
            StatusCode::UNPROCESSABLE_ENTITY,
            "INVALID_OPERATION_ID",
        ));
    }
    let payload = serde_json::to_value(request)
        .map_err(|_| Error(StatusCode::UNPROCESSABLE_ENTITY, "INVALID_REQUEST"))?;
    // Retain deduplication proof without retaining a deleted personal value.
    let envelope = json!({"contextDigest":format!("{:x}",Sha256::digest(serde_json::to_vec(&payload).map_err(|_|Error(StatusCode::UNPROCESSABLE_ENTITY,"INVALID_REQUEST"))?))});
    let mut tx = pool.begin().await?;
    let owner: Option<Uuid> = sqlx::query_scalar("SELECT id FROM app_user WHERE id=$1 FOR UPDATE")
        .bind(user)
        .fetch_optional(&mut *tx)
        .await?;
    if owner.is_none() {
        return Err(Error(StatusCode::NOT_FOUND, "ACCOUNT_NOT_FOUND"));
    }
    let previous:Option<(Value,Value)>=sqlx::query_as("SELECT request,acknowledgement FROM processed_operation WHERE user_id=$1 AND operation_id=$2")
        .bind(user).bind(request.operation_id).fetch_optional(&mut *tx).await?;
    if let Some((original, result)) = previous {
        if original != envelope {
            return Err(Error(StatusCode::CONFLICT, "OPERATION_REUSED"));
        }
        return Ok(result);
    }
    let result = match &request.change {
        Change::Save {
            id,
            kind,
            key,
            value,
            purposes,
            valid_until,
        } => {
            if id.is_nil()
                || !["fact", "habit", "observation"].contains(&kind.as_str())
                || ![
                    "experience",
                    "equipment",
                    "availability",
                    "avoid",
                    "dinner_time",
                    "sleep_time",
                    "temporary",
                ]
                .contains(&key.as_str())
                || value.trim().is_empty()
                || value.len() > 2000
                || purposes.is_empty()
                || purposes.len() > 3
                || valid_until.is_some_and(|v| !(0..=253402300799).contains(&v))
            {
                return Err(Error(StatusCode::UNPROCESSABLE_ENTITY, "INVALID_CONTEXT"));
            }
            let deleted: bool = sqlx::query_scalar(
                "SELECT EXISTS(SELECT 1 FROM context_tombstone WHERE user_id=$1 AND id=$2)",
            )
            .bind(user)
            .bind(id)
            .fetch_one(&mut *tx)
            .await?;
            if deleted {
                return Err(Error(StatusCode::CONFLICT, "CONTEXT_DELETED"));
            }
            // Durable context requires explicitly granted purposes. Saving a fact
            // does not grant additional permission to use it.
            for purpose in purposes {
                let granted:bool=sqlx::query_scalar("SELECT COALESCE((SELECT granted FROM context_permission WHERE user_id=$1 AND purpose=$2),false)")
                    .bind(user).bind(purpose.key()).fetch_one(&mut *tx).await?;
                if !granted {
                    return Err(Error(StatusCode::FORBIDDEN, "PURPOSE_NOT_GRANTED"));
                }
            }
            sqlx::query("INSERT INTO context_record(user_id,id,kind,key,value,purposes,valid_until) VALUES($1,$2,$3,$4,$5,$6,to_timestamp($7))
                ON CONFLICT(user_id,id) DO UPDATE SET kind=EXCLUDED.kind,key=EXCLUDED.key,value=EXCLUDED.value,purposes=EXCLUDED.purposes,valid_until=EXCLUDED.valid_until,updated_at=now()")
                .bind(user).bind(id).bind(kind).bind(key).bind(value).bind(json!(purposes)).bind(valid_until.map(|v|v as f64)).execute(&mut *tx).await?;
            json!({"id":id,"status":"saved"})
        }
        Change::Remove { id } => {
            sqlx::query(
                "INSERT INTO context_tombstone(user_id,id) VALUES($1,$2) ON CONFLICT DO NOTHING",
            )
            .bind(user)
            .bind(id)
            .execute(&mut *tx)
            .await?;
            sqlx::query("DELETE FROM context_record WHERE user_id=$1 AND id=$2")
                .bind(user)
                .bind(id)
                .execute(&mut *tx)
                .await?;
            json!({"id":id,"status":"deleted"})
        }
        Change::Clear => {
            sqlx::query("INSERT INTO context_tombstone(user_id,id) SELECT user_id,id FROM context_record WHERE user_id=$1 ON CONFLICT DO NOTHING")
                .bind(user).execute(&mut *tx).await?;
            sqlx::query("DELETE FROM context_record WHERE user_id=$1")
                .bind(user)
                .execute(&mut *tx)
                .await?;
            sqlx::query("DELETE FROM context_permission WHERE user_id=$1")
                .bind(user)
                .execute(&mut *tx)
                .await?;
            // The AI language is a preference, independent from context deletion.
            json!({"status":"context_cleared"})
        }
        Change::Permission { purpose, granted } => {
            sqlx::query("INSERT INTO context_permission(user_id,purpose,granted) VALUES($1,$2,$3) ON CONFLICT(user_id,purpose) DO UPDATE SET granted=EXCLUDED.granted,updated_at=now()")
                .bind(user).bind(purpose.key()).bind(granted).execute(&mut *tx).await?;
            json!({"purpose":purpose,"granted":granted})
        }
        Change::Preferences {
            preferred_language,
            timezone,
        } => {
            let valid_zone: bool =
                sqlx::query_scalar("SELECT EXISTS(SELECT 1 FROM pg_timezone_names WHERE name=$1)")
                    .bind(timezone)
                    .fetch_one(&mut *tx)
                    .await?;
            if !["vi", "en"].contains(&preferred_language.as_str()) || !valid_zone {
                return Err(Error(
                    StatusCode::UNPROCESSABLE_ENTITY,
                    "INVALID_PREFERENCES",
                ));
            }
            sqlx::query("UPDATE user_context SET preferred_language=$1,timezone=$2,updated_at=now() WHERE user_id=$3")
                .bind(preferred_language).bind(timezone).bind(user).execute(&mut *tx).await?;
            json!({"preferredLanguage":preferred_language,"timezone":timezone})
        }
    };
    sqlx::query("INSERT INTO processed_operation(user_id,operation_id,request,acknowledgement) VALUES($1,$2,$3,$4)")
        .bind(user).bind(request.operation_id).bind(envelope).bind(&result).execute(&mut *tx).await?;
    // Feed carries no deleted context content. Clients refresh authorized context.
    sqlx::query("INSERT INTO account_change(user_id,operation_id,data) VALUES($1,$2,$3)")
        .bind(user)
        .bind(request.operation_id)
        .bind(json!({"entity":"context","result":result}))
        .execute(&mut *tx)
        .await?;
    tx.commit().await?;
    Ok(result)
}

pub async fn retrieve(pool: &PgPool, user: Uuid, purpose: Purpose) -> Result<Vec<Value>, Error> {
    sqlx::query_scalar("SELECT jsonb_build_object('id',r.id,'kind',r.kind,'key',r.key,'value',r.value,'updatedAt',r.updated_at,'source','user_input')
        FROM context_record r JOIN context_permission p ON p.user_id=r.user_id AND p.purpose=$2 AND p.granted
        WHERE r.user_id=$1 AND r.purposes ? $2 AND (r.valid_until IS NULL OR r.valid_until>now()) ORDER BY r.updated_at DESC LIMIT 100")
        .bind(user).bind(purpose.key()).fetch_all(pool).await.map_err(Into::into)
}

pub async fn list(
    State(pool): State<PgPool>,
    Extension(identity): Extension<Identity>,
) -> Result<Json<Value>, Error> {
    let user = account::resolve(&pool, &identity).await?.id;
    let records:Vec<Value>=sqlx::query_scalar("SELECT jsonb_build_object('id',id,'kind',kind,'key',key,'value',value,'purposes',purposes,'validUntil',valid_until,'updatedAt',updated_at,'source','user_input') FROM context_record WHERE user_id=$1 ORDER BY updated_at DESC LIMIT 500")
        .bind(user).fetch_all(&pool).await?;
    let permissions:Vec<Value>=sqlx::query_scalar("SELECT jsonb_build_object('purpose',purpose,'granted',granted) FROM context_permission WHERE user_id=$1 ORDER BY purpose")
        .bind(user).fetch_all(&pool).await?;
    Ok(Json(json!({"records":records,"permissions":permissions})))
}
pub async fn submit(
    State(pool): State<PgPool>,
    Extension(identity): Extension<Identity>,
    Json(request): Json<Mutation>,
) -> Result<Json<Value>, Error> {
    let user = account::resolve(&pool, &identity).await?.id;
    mutate(&pool, user, &request).await.map(Json)
}
