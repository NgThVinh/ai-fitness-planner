use kinetiq_domain::plan::PlanContent;
use serde_json::{Value, json};

fn fixture() -> Value {
    json!({"goalVersionId":"00000000-0000-4000-8000-000000000001","contentLanguage":"vi","timezone":"Asia/Ho_Chi_Minh",
        "phases":[{"id":"00000000-0000-4000-8000-000000000002","title":"Foundation","startDate":"2026-12-14","endDate":"2026-12-20"}],
        "sessions":[{"id":"00000000-0000-4000-8000-000000000003","phaseId":"00000000-0000-4000-8000-000000000002","title":"Workout",
            "start":1797242400i64,"durationMinutes":20,"location":"home","rationale":"Availability","safetyNotes":"",
            "exercises":[{"id":"00000000-0000-4000-8000-000000000004","name":"Squat","instructions":"Controlled movement",
                "dose":{"kind":"repetitions","sets":2,"repetitions":10,"per_side":false}}]}],"guidance":[]})
}
fn validate(value: Value) -> Result<(), &'static str> {
    serde_json::from_value::<PlanContent>(value)
        .unwrap()
        .validate()
}

#[test]
fn validates_calendar_and_exercise_constraints() {
    assert!(validate(fixture()).is_ok());
    let mut v = fixture();
    v["timezone"] = json!("Unknown/Place");
    assert_eq!(validate(v), Err("INVALID_TIMEZONE"));
    let mut v = fixture();
    v["sessions"][0]["phaseId"] = json!("00000000-0000-4000-8000-000000000099");
    assert_eq!(validate(v), Err("CROSS_VERSION_PHASE"));
    let mut v = fixture();
    v["sessions"][0]["exercises"][0]["dose"]["repetitions"] = json!(0);
    assert_eq!(validate(v), Err("INVALID_DOSE"));
    let mut v = fixture();
    v["sessions"][0]["start"] = json!(0);
    assert_eq!(validate(v), Err("SESSION_OUTSIDE_PHASE"));
}

#[test]
fn rejects_overlap_and_duplicate_instance_ids() {
    let mut v = fixture();
    let mut other = v["sessions"][0].clone();
    other["id"] = json!("00000000-0000-4000-8000-000000000005");
    other["exercises"][0]["id"] = json!("00000000-0000-4000-8000-000000000006");
    v["sessions"].as_array_mut().unwrap().push(other);
    assert_eq!(validate(v), Err("SCHEDULE_CONFLICT"));
    let mut v = fixture();
    v["sessions"][0]["exercises"][0]["id"] = v["sessions"][0]["id"].clone();
    assert_eq!(validate(v), Err("DUPLICATE_OR_INVALID_ID"));
}

#[test]
fn uses_schedule_timezone_at_midnight_and_accepts_rest_only_plans() {
    let mut v = fixture();
    // UTC previous day 18:00 is 01:00 on Dec 14 in Vietnam.
    v["sessions"][0]["start"] = json!(1797184800i64);
    assert!(validate(v.clone()).is_ok());
    v["timezone"] = json!("UTC");
    assert_eq!(validate(v), Err("SESSION_OUTSIDE_PHASE"));
    let mut v = fixture();
    v["sessions"] = json!([]);
    assert!(validate(v).is_ok());
}

#[test]
fn rejects_unsafe_source_links_and_unearned_review_status() {
    let mut v = fixture();
    v["sessions"][0]["exercises"][0]["sources"] = json!([{"name":"Reference","url":"javascript:alert(1)","retrievedAt":1797242400i64,"publishedAt":null,"reviewStatus":"web_unreviewed"}]);
    assert_eq!(validate(v.clone()), Err("INVALID_SOURCE"));
    v["sessions"][0]["exercises"][0]["sources"][0]["url"] = json!("https://example.org/reference");
    assert!(validate(v.clone()).is_ok());
    v["sessions"][0]["exercises"][0]["sources"][0]["reviewStatus"] = json!("reviewed");
    assert!(serde_json::from_value::<PlanContent>(v).is_err());
}
