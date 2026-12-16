use kinetiq_domain::*;

fn uuid(n: u8) -> String {
    format!("00000000-0000-4000-8000-{n:012}")
}

fn fixture() -> (ScheduleSnapshot, PendingOperation) {
    let base = ScheduleSnapshot {
        journey_id: JourneyId::parse(&uuid(1)).unwrap(),
        version_id: VersionId::parse(&uuid(2)).unwrap(),
        server_revision: 4,
        sessions: vec![
            ScheduledSession {
                id: SessionId::parse(&uuid(3)).unwrap(),
                start: Instant(1000),
                duration_minutes: 30,
            },
            ScheduledSession {
                id: SessionId::parse(&uuid(4)).unwrap(),
                start: Instant(5000),
                duration_minutes: 30,
            },
        ],
    };
    let request = PendingOperation {
        contract_version: 1,
        operation_id: OperationId::parse(&uuid(5)).unwrap(),
        device_id: DeviceId::parse(&uuid(6)).unwrap(),
        aggregate_id: base.journey_id,
        expected_server_revision: base.server_revision,
        base_version_id: base.version_id,
        candidate_version_id: VersionId::parse(&uuid(7)).unwrap(),
        dependency_operation_ids: vec![],
        created_at: Instant(500),
        operation: Operation::Reschedule(Reschedule {
            session_id: base.sessions[0].id,
            start: Instant(3000),
        }),
    };
    (base, request)
}

#[test]
fn preserves_source_and_unrelated_session() {
    let (base, request) = fixture();
    let original = base.clone();
    let candidate = reschedule(&base, &request).unwrap();
    assert_eq!(base, original);
    assert_eq!(candidate.sessions[1], original.sessions[1]);
    assert_eq!(candidate.sessions[0].start, Instant(3000));
    assert_ne!(candidate.version_id, base.version_id);
    // A candidate never invents the next acknowledged server revision.
    assert_eq!(candidate.server_revision, base.server_revision);
}

#[test]
fn rejects_stale_versions_and_wrong_journey() {
    let (base, mut request) = fixture();
    request.expected_server_revision += 1;
    assert_eq!(
        reschedule(&base, &request),
        Err(ValidationError::StaleVersion)
    );
    request.expected_server_revision = base.server_revision;
    request.base_version_id = request.candidate_version_id;
    assert_eq!(
        reschedule(&base, &request),
        Err(ValidationError::StaleVersion)
    );
    request.aggregate_id = JourneyId::parse(&uuid(8)).unwrap();
    assert_eq!(
        reschedule(&base, &request),
        Err(ValidationError::WrongJourney)
    );
}

#[test]
fn rejects_overlap_but_allows_adjacent_sessions() {
    let (base, mut request) = fixture();
    let Operation::Reschedule(change) = &mut request.operation;
    change.start = Instant(5001);
    assert_eq!(
        reschedule(&base, &request),
        Err(ValidationError::ScheduleConflict)
    );
    let Operation::Reschedule(change) = &mut request.operation;
    change.start = Instant(3200);
    assert!(reschedule(&base, &request).is_ok());
}

#[test]
fn validates_envelope_and_dependencies() {
    let (base, mut request) = fixture();
    request.contract_version = 2;
    assert_eq!(
        reschedule(&base, &request),
        Err(ValidationError::UnsupportedContract)
    );
    request.contract_version = 1;
    request.dependency_operation_ids.push(request.operation_id);
    assert_eq!(
        reschedule(&base, &request),
        Err(ValidationError::InvalidDependency)
    );
    request.dependency_operation_ids.clear();
    request.candidate_version_id = base.version_id;
    assert_eq!(
        reschedule(&base, &request),
        Err(ValidationError::ReusedVersionId)
    );
}

#[test]
fn rejects_missing_session_and_unchanged_request() {
    let (base, mut request) = fixture();
    let Operation::Reschedule(change) = &mut request.operation;
    change.start = base.sessions[0].start;
    assert_eq!(reschedule(&base, &request), Err(ValidationError::NoChange));
    let Operation::Reschedule(change) = &mut request.operation;
    change.session_id = SessionId::parse(&uuid(9)).unwrap();
    assert_eq!(
        reschedule(&base, &request),
        Err(ValidationError::SessionNotFound)
    );
}

#[test]
fn rejects_corrupt_snapshots_and_timestamp_overflow() {
    let (mut base, _) = fixture();
    base.sessions[0].duration_minutes = 0;
    assert_eq!(base.validate(), Err(ValidationError::InvalidDuration));
    base.sessions[0].duration_minutes = 30;
    base.sessions[0].start = Instant(i64::MAX);
    assert_eq!(base.validate(), Err(ValidationError::InvalidTimestamp));
    base.sessions[0].start = Instant(1000);
    base.sessions[1].id = base.sessions[0].id;
    assert_eq!(base.validate(), Err(ValidationError::DuplicateSession));
}

#[test]
fn wire_contract_round_trips_and_rejects_unknown_payloads() {
    let (_, request) = fixture();
    let mut json = serde_json::to_value(&request).unwrap();
    assert_eq!(json["operation"]["type"], "reschedule");
    assert_eq!(
        serde_json::from_value::<PendingOperation>(json.clone()).unwrap(),
        request
    );
    json["operation"]["payload"]["sql"] = "DELETE FROM workout".into();
    assert!(serde_json::from_value::<PendingOperation>(json).is_err());
    assert!(SessionId::parse("Upper Body").is_err());
}
