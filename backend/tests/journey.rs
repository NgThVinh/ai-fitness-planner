use kinetiq_api::{
    MIGRATOR, account,
    auth::Identity,
    journey::{Change, Mutation, mutate},
};
use kinetiq_domain::plan::PlanContent;
use serde_json::json;
use uuid::Uuid;

async fn setup() -> (sqlx::PgPool, Uuid) {
    let pool =
        sqlx::PgPool::connect(&std::env::var("DATABASE_URL").expect("dedicated test DATABASE_URL"))
            .await
            .unwrap();
    MIGRATOR.run(&pool).await.unwrap();
    let user = account::resolve(
        &pool,
        &Identity {
            iss: "https://journey-test.example".into(),
            sub: Uuid::new_v4().to_string(),
        },
    )
    .await
    .unwrap()
    .id;
    (pool, user)
}

fn create() -> Mutation {
    let goal_version = Uuid::new_v4();
    let phase = Uuid::new_v4();
    let content: PlanContent = serde_json::from_value(json!({
        "goalVersionId":goal_version,"contentLanguage":"vi","timezone":"Asia/Ho_Chi_Minh",
        "phases":[{"id":phase,"title":"Foundation","startDate":"2026-12-01","endDate":"2026-12-31"}],
        "sessions":[{"id":Uuid::new_v4(),"phaseId":phase,"title":"Strength","start":1797242400i64,"durationMinutes":30,
            "location":"home","rationale":"User availability","safetyNotes":"",
            "exercises":[{"id":Uuid::new_v4(),"name":"Squat","instructions":"Controlled motion","dose":{"kind":"repetitions","sets":2,"repetitions":10,"per_side":false}}]}],
        "guidance":[]
    })).unwrap();
    Mutation {
        operation_id: Uuid::new_v4(),
        change: Change::Create {
            journey_id: Uuid::new_v4(),
            goal_id: Uuid::new_v4(),
            goal_version_id: goal_version,
            version_id: Uuid::new_v4(),
            intent: "Build a routine".into(),
            content,
        },
    }
}

fn ids(request: &Mutation) -> (Uuid, Uuid, PlanContent) {
    let Change::Create {
        journey_id,
        version_id,
        content,
        ..
    } = &request.change
    else {
        panic!()
    };
    (*journey_id, *version_id, content.clone())
}

fn approve(journey: Uuid, version: Uuid, revision: i64) -> Mutation {
    Mutation {
        operation_id: Uuid::new_v4(),
        change: Change::Approve {
            journey_id: journey,
            version_id: version,
            expected_revision: revision,
            rationale: "Confirmed by user".into(),
        },
    }
}

#[tokio::test]
#[ignore = "requires PostgreSQL; included in CI"]
async fn offline_reschedule_preserves_content_and_deduplicates_retries() {
    let (pool, user) = setup().await;
    let request = create();
    let (journey, version, content) = ids(&request);
    mutate(&pool, user, &request).await.unwrap();
    mutate(&pool, user, &approve(journey, version, 0))
        .await
        .unwrap();
    let next = Uuid::new_v4();
    let operation = Mutation {
        operation_id: Uuid::new_v4(),
        change: Change::Reschedule {
            journey_id: journey,
            version_id: next,
            base_version_id: version,
            expected_revision: 1,
            session_id: content.sessions[0].id,
            start: content.sessions[0].start + 3600,
            dependencies: vec![],
        },
    };
    let result = mutate(&pool, user, &operation).await.unwrap();
    assert_eq!(result, mutate(&pool, user, &operation).await.unwrap());
    let mut expected = content.clone();
    expected.sessions[0].start += 3600;
    assert_eq!(
        serde_json::from_value::<PlanContent>(result["content"].clone()).unwrap(),
        expected
    );
    let revisions: i64 =
        sqlx::query_scalar("SELECT count(*) FROM plan_revision WHERE journey_id=$1")
            .bind(journey)
            .fetch_one(&pool)
            .await
            .unwrap();
    assert_eq!(revisions, 1);
    let mut stale = operation.clone();
    stale.operation_id = Uuid::new_v4();
    assert_eq!(
        mutate(&pool, user, &stale).await.unwrap_err().1,
        "STALE_VERSION"
    );
    sqlx::query("DELETE FROM app_user WHERE id=$1")
        .bind(user)
        .execute(&pool)
        .await
        .unwrap();
}

#[tokio::test]
#[ignore = "requires PostgreSQL; included in CI"]
async fn lifecycle_is_idempotent_and_history_stays_immutable() {
    let (pool, user) = setup().await;
    let request = create();
    let (journey, version, mut content) = ids(&request);
    let created = mutate(&pool, user, &request).await.unwrap();
    assert_eq!(created, mutate(&pool, user, &request).await.unwrap());
    let pulled = kinetiq_api::sync::pull_for(&pool, user, None)
        .await
        .unwrap();
    assert_eq!(pulled["changes"].as_array().unwrap().len(), 1);
    let cursor: Uuid = serde_json::from_value(pulled["cursor"].clone()).unwrap();
    let empty = kinetiq_api::sync::pull_for(&pool, user, Some(cursor))
        .await
        .unwrap();
    assert!(empty["changes"].as_array().unwrap().is_empty());
    let first = approve(journey, version, 0);
    let active = mutate(&pool, user, &first).await.unwrap();
    assert_eq!(active, mutate(&pool, user, &first).await.unwrap());
    let original: serde_json::Value =
        sqlx::query_scalar("SELECT content FROM journey_version WHERE id=$1")
            .bind(version)
            .fetch_one(&pool)
            .await
            .unwrap();
    content.sessions[0].start += 3600;
    let next = Uuid::new_v4();
    let draft = Mutation {
        operation_id: Uuid::new_v4(),
        change: Change::Draft {
            journey_id: journey,
            version_id: next,
            expected_revision: 1,
            content,
        },
    };
    mutate(&pool, user, &draft).await.unwrap();
    mutate(&pool, user, &approve(journey, next, 1))
        .await
        .unwrap();
    let stored: serde_json::Value =
        sqlx::query_scalar("SELECT content FROM journey_version WHERE id=$1")
            .bind(version)
            .fetch_one(&pool)
            .await
            .unwrap();
    assert_eq!(stored, original);
    let revisions: i64 =
        sqlx::query_scalar("SELECT count(*) FROM plan_revision WHERE journey_id=$1")
            .bind(journey)
            .fetch_one(&pool)
            .await
            .unwrap();
    assert_eq!(revisions, 1);
    let invalid = sqlx::query("UPDATE journey_version SET content='{}' WHERE id=$1")
        .bind(version)
        .execute(&pool)
        .await;
    assert!(invalid.is_err());
    sqlx::query("DELETE FROM app_user WHERE id=$1")
        .bind(user)
        .execute(&pool)
        .await
        .unwrap();
}

#[tokio::test]
#[ignore = "requires PostgreSQL; included in CI"]
async fn concurrent_approval_has_one_winner_and_rejects_stale_candidate() {
    let (pool, user) = setup().await;
    let request = create();
    let (journey, first, content) = ids(&request);
    mutate(&pool, user, &request).await.unwrap();
    mutate(&pool, user, &approve(journey, first, 0))
        .await
        .unwrap();
    let a = Uuid::new_v4();
    let b = Uuid::new_v4();
    for version in [a, b] {
        mutate(
            &pool,
            user,
            &Mutation {
                operation_id: Uuid::new_v4(),
                change: Change::Draft {
                    journey_id: journey,
                    version_id: version,
                    expected_revision: 1,
                    content: content.clone(),
                },
            },
        )
        .await
        .unwrap();
    }
    let op_a = approve(journey, a, 1);
    let op_b = approve(journey, b, 1);
    let (a_result, b_result) = tokio::join!(mutate(&pool, user, &op_a), mutate(&pool, user, &op_b));
    assert_ne!(a_result.is_ok(), b_result.is_ok());
    let count: i64 = sqlx::query_scalar(
        "SELECT count(*) FROM journey_version WHERE journey_id=$1 AND status='active'",
    )
    .bind(journey)
    .fetch_one(&pool)
    .await
    .unwrap();
    assert_eq!(count, 1);
    let loser = if a_result.is_err() { a } else { b };
    assert!(
        mutate(&pool, user, &approve(journey, loser, 2))
            .await
            .is_err()
    );
    sqlx::query("DELETE FROM app_user WHERE id=$1")
        .bind(user)
        .execute(&pool)
        .await
        .unwrap();
}

#[tokio::test]
#[ignore = "requires PostgreSQL; included in CI"]
async fn cross_account_mutations_and_operation_reuse_are_rejected() {
    let (pool, user) = setup().await;
    let other = account::resolve(
        &pool,
        &Identity {
            iss: "https://journey-test.example".into(),
            sub: Uuid::new_v4().to_string(),
        },
    )
    .await
    .unwrap()
    .id;
    let mut request = create();
    let (journey, version, _) = ids(&request);
    mutate(&pool, user, &request).await.unwrap();
    let pulled = kinetiq_api::sync::pull_for(&pool, user, None)
        .await
        .unwrap();
    let cursor: Uuid = serde_json::from_value(pulled["cursor"].clone()).unwrap();
    assert_eq!(
        kinetiq_api::sync::pull_for(&pool, other, Some(cursor))
            .await
            .unwrap_err()
            .1,
        "SYNC_RESET_REQUIRED"
    );
    assert_eq!(
        mutate(&pool, other, &approve(journey, version, 0))
            .await
            .unwrap_err()
            .0,
        axum::http::StatusCode::NOT_FOUND
    );
    if let Change::Create { intent, .. } = &mut request.change {
        *intent = "Changed payload".into();
    }
    assert_eq!(
        mutate(&pool, user, &request).await.unwrap_err().1,
        "OPERATION_REUSED"
    );
    let cancel = Mutation {
        operation_id: Uuid::new_v4(),
        change: Change::Cancel {
            journey_id: journey,
            version_id: version,
        },
    };
    mutate(&pool, user, &cancel).await.unwrap();
    assert!(
        mutate(&pool, user, &approve(journey, version, 0))
            .await
            .is_err()
    );
    sqlx::query("DELETE FROM app_user WHERE id IN ($1,$2)")
        .bind(user)
        .bind(other)
        .execute(&pool)
        .await
        .unwrap();
}
