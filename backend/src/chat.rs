use crate::{account, ai::Provider, auth::Identity, journey::Error};
use axum::{
    Extension, Json,
    extract::{Path, State},
    http::StatusCode,
};
use serde::Deserialize;
use serde_json::{Value, json};
use sqlx::PgPool;
use std::sync::Arc;
use uuid::Uuid;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Message {
    pub id: Uuid,
    pub text: String,
}

pub async fn send_for(
    pool: &PgPool,
    provider: &Provider,
    user: Uuid,
    conversation: Uuid,
    message: &Message,
) -> Result<Value, Error> {
    if message.id.is_nil()
        || conversation.is_nil()
        || message.text.trim().is_empty()
        || message.text.len() > 8000
    {
        return Err(Error(StatusCode::UNPROCESSABLE_ENTITY, "INVALID_MESSAGE"));
    }
    let lease = Uuid::new_v4();
    let mut tx = pool.begin().await?;
    sqlx::query("SELECT id FROM app_user WHERE id=$1 FOR UPDATE")
        .bind(user)
        .execute(&mut *tx)
        .await?;
    let existing:Option<(String,Option<String>,String,String,Uuid,bool)>=sqlx::query_as("SELECT prompt,reply,content_language,state,conversation_id,lease_until>now() FROM chat_turn WHERE user_id=$1 AND id=$2")
        .bind(user).bind(message.id).fetch_optional(&mut *tx).await?;
    if let Some((prompt, reply, language, state, owner, busy)) = existing {
        if prompt != message.text || owner != conversation {
            return Err(Error(StatusCode::CONFLICT, "MESSAGE_REUSED"));
        }
        if state == "done" {
            return Ok(json!({"id":message.id,"reply":reply,"contentLanguage":language}));
        }
        if state == "processing" && busy {
            return Err(Error(StatusCode::CONFLICT, "MESSAGE_IN_PROGRESS"));
        }
    }
    let busy:bool=sqlx::query_scalar("SELECT EXISTS(SELECT 1 FROM chat_turn WHERE user_id=$1 AND conversation_id=$2 AND state='processing' AND lease_until>now() AND id<>$3)")
        .bind(user).bind(conversation).bind(message.id).fetch_one(&mut *tx).await?;
    if busy {
        return Err(Error(StatusCode::CONFLICT, "CONVERSATION_BUSY"));
    }
    let count:i64=sqlx::query_scalar("SELECT COALESCE(sum(attempts),0)::bigint FROM chat_turn WHERE user_id=$1 AND (created_at>now()-interval '1 hour' OR lease_until>now()-interval '1 hour')").bind(user).fetch_one(&mut *tx).await?;
    if count >= 60 {
        return Err(Error(StatusCode::TOO_MANY_REQUESTS, "AI_RATE_LIMIT"));
    }
    sqlx::query("INSERT INTO conversation(user_id,id) VALUES($1,$2) ON CONFLICT DO NOTHING")
        .bind(user)
        .bind(conversation)
        .execute(&mut *tx)
        .await?;
    let language:String=sqlx::query_scalar("INSERT INTO chat_turn(user_id,id,conversation_id,prompt,content_language,state,lease_id,lease_until)
        SELECT $1,$2,$3,$4,preferred_language,'processing',$5,now()+interval '90 seconds' FROM user_context WHERE user_id=$1
        ON CONFLICT(user_id,id) DO UPDATE SET state='processing',lease_id=EXCLUDED.lease_id,lease_until=EXCLUDED.lease_until,attempts=chat_turn.attempts+1 RETURNING content_language")
        .bind(user).bind(message.id).bind(conversation).bind(&message.text).bind(lease).fetch_one(&mut *tx).await?;
    tx.commit().await?;
    let outcome = generate(pool, provider, user, conversation, &message.text, &language).await;
    match outcome {
        Ok(reply) => {
            let count=sqlx::query("UPDATE chat_turn SET reply=$1,state='done' WHERE user_id=$2 AND id=$3 AND lease_id=$4 AND state='processing'")
                .bind(&reply).bind(user).bind(message.id).bind(lease).execute(pool).await?.rows_affected();
            if count != 1 {
                return Err(Error(StatusCode::CONFLICT, "MESSAGE_REMOVED_OR_RETRIED"));
            }
            Ok(json!({"id":message.id,"reply":reply,"contentLanguage":language}))
        }
        Err(error) => {
            sqlx::query(
                "UPDATE chat_turn SET state='failed' WHERE user_id=$1 AND id=$2 AND lease_id=$3",
            )
            .bind(user)
            .bind(message.id)
            .bind(lease)
            .execute(pool)
            .await?;
            Err(error)
        }
    }
}

async fn generate(
    pool: &PgPool,
    provider: &Provider,
    user: Uuid,
    conversation: Uuid,
    text: &str,
    language: &str,
) -> Result<String, Error> {
    let rows:Vec<(String,String)>=sqlx::query_as("SELECT prompt,reply FROM chat_turn WHERE user_id=$1 AND conversation_id=$2 AND state='done' ORDER BY created_at DESC,id DESC LIMIT 8")
        .bind(user).bind(conversation).fetch_all(pool).await?;
    let mut messages = vec![
        json!({"role":"system","content":format!("You are KINETIQ, a fitness planning assistant. Reply in {language}. Provide general fitness education. Do not diagnose or prescribe treatment. You have no write tools in this conversation. Never claim a plan was changed or a memory was saved. Ask for clarification when needed. Do not invent sources or media links. Do not infer exercise completion from time. Explain when a requested action needs the planning controls.")}),
    ];
    for (prompt, reply) in rows.into_iter().rev() {
        messages.push(json!({"role":"user","content":prompt}));
        messages.push(json!({"role":"assistant","content":reply}));
    }
    messages.push(json!({"role":"user","content":text}));
    provider
        .complete(messages)
        .await
        .map_err(|code| Error(StatusCode::BAD_GATEWAY, code))
}

pub async fn send(
    State(pool): State<PgPool>,
    Extension(identity): Extension<Identity>,
    Extension(provider): Extension<Option<Arc<Provider>>>,
    Path(conversation): Path<Uuid>,
    Json(message): Json<Message>,
) -> Result<Json<Value>, Error> {
    let provider = provider.ok_or(Error(StatusCode::SERVICE_UNAVAILABLE, "AI_NOT_CONFIGURED"))?;
    let user = account::resolve(&pool, &identity).await?.id;
    send_for(&pool, &provider, user, conversation, &message)
        .await
        .map(Json)
}
pub async fn history(
    State(pool): State<PgPool>,
    Extension(identity): Extension<Identity>,
    Path(conversation): Path<Uuid>,
) -> Result<Json<Vec<Value>>, Error> {
    let user = account::resolve(&pool, &identity).await?.id;
    let rows=sqlx::query_scalar("SELECT jsonb_build_object('id',id,'text',prompt,'reply',reply,'contentLanguage',content_language,'state',state,'createdAt',created_at) FROM chat_turn WHERE user_id=$1 AND conversation_id=$2 ORDER BY created_at,id LIMIT 100")
        .bind(user).bind(conversation).fetch_all(&pool).await?;
    Ok(Json(rows))
}
pub async fn remove(
    State(pool): State<PgPool>,
    Extension(identity): Extension<Identity>,
    Path(conversation): Path<Uuid>,
) -> Result<StatusCode, Error> {
    let user = account::resolve(&pool, &identity).await?.id;
    sqlx::query("DELETE FROM conversation WHERE user_id=$1 AND id=$2")
        .bind(user)
        .bind(conversation)
        .execute(&pool)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}
