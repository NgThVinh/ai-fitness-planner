use kinetiq_api::{
    MIGRATOR, account,
    auth::Identity,
    context::{self, Change, Mutation, Purpose},
};
use uuid::Uuid;

#[tokio::test]
#[ignore = "requires PostgreSQL; included in CI"]
async fn consent_revocation_deletion_and_preferences_are_enforced() {
    let pool =
        sqlx::PgPool::connect(&std::env::var("DATABASE_URL").expect("dedicated test database"))
            .await
            .unwrap();
    MIGRATOR.run(&pool).await.unwrap();
    let user = account::resolve(
        &pool,
        &Identity {
            iss: "https://context-test.example".into(),
            sub: Uuid::new_v4().to_string(),
        },
    )
    .await
    .unwrap()
    .id;
    let other = account::resolve(
        &pool,
        &Identity {
            iss: "https://context-test.example".into(),
            sub: Uuid::new_v4().to_string(),
        },
    )
    .await
    .unwrap()
    .id;
    let id = Uuid::new_v4();
    let save = Mutation {
        operation_id: Uuid::new_v4(),
        change: Change::Save {
            id,
            kind: "habit".into(),
            key: "dinner_time".into(),
            value: "19:30 user-entered".into(),
            purposes: vec![Purpose::Planning],
            valid_until: None,
        },
    };
    assert_eq!(
        context::mutate(&pool, user, &save).await.unwrap_err().1,
        "PURPOSE_NOT_GRANTED"
    );
    let permission = |granted| Mutation {
        operation_id: Uuid::new_v4(),
        change: Change::Permission {
            purpose: Purpose::Planning,
            granted,
        },
    };
    context::mutate(&pool, user, &permission(true))
        .await
        .unwrap();
    let saved = context::mutate(&pool, user, &save).await.unwrap();
    assert_eq!(saved, context::mutate(&pool, user, &save).await.unwrap());
    assert_eq!(
        context::retrieve(&pool, user, Purpose::Planning)
            .await
            .unwrap()
            .len(),
        1
    );
    assert!(
        context::retrieve(&pool, user, Purpose::NutritionGuidance)
            .await
            .unwrap()
            .is_empty()
    );
    assert!(
        context::retrieve(&pool, other, Purpose::Planning)
            .await
            .unwrap()
            .is_empty()
    );
    context::mutate(&pool, user, &permission(false))
        .await
        .unwrap();
    assert!(
        context::retrieve(&pool, user, Purpose::Planning)
            .await
            .unwrap()
            .is_empty()
    );
    context::mutate(&pool, user, &permission(true))
        .await
        .unwrap();
    context::mutate(
        &pool,
        user,
        &Mutation {
            operation_id: Uuid::new_v4(),
            change: Change::Preferences {
                preferred_language: "en".into(),
                timezone: "Asia/Ho_Chi_Minh".into(),
            },
        },
    )
    .await
    .unwrap();
    let clear = Mutation {
        operation_id: Uuid::new_v4(),
        change: Change::Clear,
    };
    context::mutate(&pool, user, &clear).await.unwrap();
    let language: String =
        sqlx::query_scalar("SELECT preferred_language FROM user_context WHERE user_id=$1")
            .bind(user)
            .fetch_one(&pool)
            .await
            .unwrap();
    assert_eq!(language, "en");
    assert!(
        context::retrieve(&pool, user, Purpose::Planning)
            .await
            .unwrap()
            .is_empty()
    );
    let stored: serde_json::Value = sqlx::query_scalar(
        "SELECT request FROM processed_operation WHERE user_id=$1 AND operation_id=$2",
    )
    .bind(user)
    .bind(save.operation_id)
    .fetch_one(&pool)
    .await
    .unwrap();
    assert!(!stored.to_string().contains("19:30"));
    // Old acknowledged retries must not resurrect a record after deletion.
    context::mutate(&pool, user, &save).await.unwrap();
    context::mutate(&pool, user, &permission(true))
        .await
        .unwrap();
    let mut stale = save.clone();
    stale.operation_id = Uuid::new_v4();
    assert_eq!(
        context::mutate(&pool, user, &stale).await.unwrap_err().1,
        "CONTEXT_DELETED"
    );
    assert!(
        context::retrieve(&pool, user, Purpose::Planning)
            .await
            .unwrap()
            .is_empty()
    );
    sqlx::query("DELETE FROM app_user WHERE id IN ($1,$2)")
        .bind(user)
        .bind(other)
        .execute(&pool)
        .await
        .unwrap();
}
