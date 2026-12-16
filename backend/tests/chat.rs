use axum::{Json, Router, routing::post};
use kinetiq_api::{
    MIGRATOR, account,
    ai::Provider,
    auth::Identity,
    chat::{self, Message},
};
use serde_json::{Value, json};
use uuid::Uuid;

async fn mock() -> (Provider, tokio::task::JoinHandle<()>) {
    let app = Router::new().route(
        "/chat",
        post(|Json(body): Json<Value>| async move {
            assert_eq!(body["store"], false);
            assert!(
                body["messages"][0]["content"]
                    .as_str()
                    .unwrap()
                    .contains("Reply in en")
            );
            Json(json!({"choices":[{"message":{"content":"A test reply"},"finish_reason":"stop"}]}))
        }),
    );
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let url = format!("http://{}/chat", listener.local_addr().unwrap());
    let task = tokio::spawn(async move { axum::serve(listener, app).await.unwrap() });
    (
        Provider::new(&url, "test-model".into(), "synthetic-test-key".into()).unwrap(),
        task,
    )
}

#[tokio::test]
async fn provider_configuration_and_response_contract() {
    assert!(Provider::from_environment(|_| None).unwrap().is_none());
    assert!(Provider::new("http://remote.example/chat", "m".into(), "k".into()).is_err());
    let (provider, task) = mock().await;
    assert_eq!(
        provider
            .complete(vec![json!({"role":"system","content":"Reply in en"})])
            .await
            .unwrap(),
        "A test reply"
    );
    task.abort();
}

#[tokio::test]
async fn incomplete_or_failed_provider_output_is_never_reported_as_success() {
    let app = Router::new()
        .route(
            "/incomplete",
            post(|| async {
                Json(
                    json!({"choices":[{"message":{"content":"partial"},"finish_reason":"length"}]}),
                )
            }),
        )
        .route(
            "/error",
            post(|| async {
                (
                    axum::http::StatusCode::INTERNAL_SERVER_ERROR,
                    "provider-private-diagnostics",
                )
            }),
        );
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let host = listener.local_addr().unwrap();
    let task = tokio::spawn(async move { axum::serve(listener, app).await.unwrap() });
    let incomplete = Provider::new(
        &format!("http://{host}/incomplete"),
        "test".into(),
        "synthetic".into(),
    )
    .unwrap();
    assert_eq!(
        incomplete.complete(vec![]).await.unwrap_err(),
        "AI_INCOMPLETE_RESPONSE"
    );
    let failed = Provider::new(
        &format!("http://{host}/error"),
        "test".into(),
        "synthetic".into(),
    )
    .unwrap();
    assert_eq!(failed.complete(vec![]).await.unwrap_err(), "AI_UNAVAILABLE");
    task.abort();
}

#[tokio::test]
#[ignore = "requires PostgreSQL; included in CI"]
async fn conversation_retries_and_deletion_preserve_other_modules() {
    let pool =
        sqlx::PgPool::connect(&std::env::var("DATABASE_URL").expect("dedicated test database"))
            .await
            .unwrap();
    MIGRATOR.run(&pool).await.unwrap();
    let user = account::resolve(
        &pool,
        &Identity {
            iss: "https://chat-test.example".into(),
            sub: Uuid::new_v4().to_string(),
        },
    )
    .await
    .unwrap()
    .id;
    sqlx::query("UPDATE user_context SET preferred_language='en' WHERE user_id=$1")
        .bind(user)
        .execute(&pool)
        .await
        .unwrap();
    let (provider, task) = mock().await;
    let conversation = Uuid::new_v4();
    let message = Message {
        id: Uuid::new_v4(),
        text: "How can I warm up?".into(),
    };
    let result = chat::send_for(&pool, &provider, user, conversation, &message)
        .await
        .unwrap();
    assert_eq!(result["contentLanguage"], "en");
    sqlx::query("UPDATE user_context SET preferred_language='vi' WHERE user_id=$1")
        .bind(user)
        .execute(&pool)
        .await
        .unwrap();
    assert_eq!(
        result,
        chat::send_for(&pool, &provider, user, conversation, &message)
            .await
            .unwrap()
    );
    let changed = Message {
        id: message.id,
        text: "Different text".into(),
    };
    assert_eq!(
        chat::send_for(&pool, &provider, user, conversation, &changed)
            .await
            .unwrap_err()
            .1,
        "MESSAGE_REUSED"
    );
    sqlx::query("DELETE FROM conversation WHERE user_id=$1 AND id=$2")
        .bind(user)
        .bind(conversation)
        .execute(&pool)
        .await
        .unwrap();
    let count: i64 = sqlx::query_scalar("SELECT count(*) FROM chat_turn WHERE user_id=$1")
        .bind(user)
        .fetch_one(&pool)
        .await
        .unwrap();
    assert_eq!(count, 0);
    let language: String =
        sqlx::query_scalar("SELECT preferred_language FROM user_context WHERE user_id=$1")
            .bind(user)
            .fetch_one(&pool)
            .await
            .unwrap();
    assert_eq!(language, "vi");
    sqlx::query("DELETE FROM app_user WHERE id=$1")
        .bind(user)
        .execute(&pool)
        .await
        .unwrap();
    task.abort();
}
