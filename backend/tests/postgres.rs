use kinetiq_api::MIGRATOR;
use tower::ServiceExt;

async fn pool() -> sqlx::PgPool {
    let url = std::env::var("DATABASE_URL").expect("Set DATABASE_URL to a dedicated test database");
    let pool = sqlx::PgPool::connect(&url).await.unwrap();
    MIGRATOR.run(&pool).await.unwrap();
    // Re-running a migration must be safe and preserve its recorded checksum.
    MIGRATOR.run(&pool).await.unwrap();
    pool
}

#[tokio::test]
#[ignore = "requires dedicated PostgreSQL DATABASE_URL; CI runs this test"]
async fn identity_is_unique_by_verified_issuer_and_subject() {
    let pool = pool().await;
    let mut tx = pool.begin().await.unwrap();
    sqlx::query("INSERT INTO app_user (id, issuer, subject) VALUES ('00000000-0000-4000-8000-000000000001', 'https://issuer.example', 'subject')")
        .execute(&mut *tx).await.unwrap();
    let error = sqlx::query("INSERT INTO app_user (id, issuer, subject) VALUES ('00000000-0000-4000-8000-000000000002', 'https://issuer.example', 'subject')")
        .execute(&mut *tx).await.unwrap_err();
    assert_eq!(
        error.as_database_error().unwrap().code().as_deref(),
        Some("23505")
    );
    tx.rollback().await.unwrap();
}

#[tokio::test]
#[ignore = "requires dedicated PostgreSQL DATABASE_URL; CI runs this test"]
async fn context_defaults_and_deletion_preserve_account_boundaries() {
    let pool = pool().await;
    let mut tx = pool.begin().await.unwrap();
    sqlx::query(
        "INSERT INTO app_user (id, issuer, subject) VALUES
        ('00000000-0000-4000-8000-000000000003', 'https://issuer.example', 'a'),
        ('00000000-0000-4000-8000-000000000004', 'https://issuer.example', 'b')",
    )
    .execute(&mut *tx)
    .await
    .unwrap();
    sqlx::query(
        "INSERT INTO user_context (user_id) SELECT id FROM app_user WHERE subject IN ('a', 'b')",
    )
    .execute(&mut *tx)
    .await
    .unwrap();
    let language: String = sqlx::query_scalar("SELECT preferred_language FROM user_context WHERE user_id = '00000000-0000-4000-8000-000000000003'")
        .fetch_one(&mut *tx).await.unwrap();
    assert_eq!(language, "vi");
    sqlx::query("DELETE FROM app_user WHERE id = '00000000-0000-4000-8000-000000000003'")
        .execute(&mut *tx)
        .await
        .unwrap();
    let count: i64 = sqlx::query_scalar(
        "SELECT count(*) FROM user_context WHERE user_id = '00000000-0000-4000-8000-000000000004'",
    )
    .fetch_one(&mut *tx)
    .await
    .unwrap();
    assert_eq!(count, 1);
    tx.rollback().await.unwrap();
}

#[tokio::test]
#[ignore = "requires dedicated PostgreSQL DATABASE_URL; CI runs this test"]
async fn migrated_database_is_ready() {
    let response = kinetiq_api::router(pool().await)
        .oneshot(
            axum::http::Request::builder()
                .uri("/health/ready")
                .body(axum::body::Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(response.status(), axum::http::StatusCode::OK);
}

#[tokio::test]
#[ignore = "requires dedicated PostgreSQL DATABASE_URL; CI runs this test"]
async fn verified_accounts_are_stable_and_issuer_scoped() {
    let pool = pool().await;
    let subject = uuid::Uuid::new_v4().to_string();
    let identity = kinetiq_api::auth::Identity {
        iss: "https://identity.example".into(),
        sub: subject.clone(),
    };
    let a = kinetiq_api::account::resolve(&pool, &identity)
        .await
        .unwrap();
    let again = kinetiq_api::account::resolve(&pool, &identity)
        .await
        .unwrap();
    assert_eq!(a.id, again.id);
    assert_eq!(a.preferred_language, "vi");
    let other = kinetiq_api::account::resolve(
        &pool,
        &kinetiq_api::auth::Identity {
            iss: "https://other.example".into(),
            sub: subject,
        },
    )
    .await
    .unwrap();
    assert_ne!(a.id, other.id);
    sqlx::query("DELETE FROM app_user WHERE id IN ($1, $2)")
        .bind(a.id)
        .bind(other.id)
        .execute(&pool)
        .await
        .unwrap();
}
