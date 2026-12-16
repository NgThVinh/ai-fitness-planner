//! Portable domain contracts. No database, network, UI or authentication dependencies.
//! Callers must authorize ownership and persist candidates and operations atomically.

use serde::{Deserialize, Serialize};
use uuid::Uuid;
pub mod plan;

macro_rules! id {
    ($name:ident) => {
        #[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
        #[serde(transparent)]
        pub struct $name(Uuid);
        impl $name {
            pub fn as_uuid(self) -> Uuid {
                self.0
            }
            pub fn parse(value: &str) -> Result<Self, uuid::Error> {
                Uuid::parse_str(value).map(Self)
            }
        }
    };
}
id!(JourneyId);
id!(VersionId);
id!(SessionId);
id!(OperationId);
id!(DeviceId);

/// UTC Unix seconds. Timezone belongs to the schedule, not the UI language.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(transparent)]
pub struct Instant(pub i64);

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct ScheduledSession {
    pub id: SessionId,
    pub start: Instant,
    pub duration_minutes: u32,
}

/// Schedule projection of an immutable JourneyVersion. Other snapshot content
/// remains owned by the caller and must be copied unchanged when rescheduling.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct ScheduleSnapshot {
    pub journey_id: JourneyId,
    pub version_id: VersionId,
    pub server_revision: u64,
    pub sessions: Vec<ScheduledSession>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Reschedule {
    pub session_id: SessionId,
    pub start: Instant,
}

/// The first enabled operation family. Add typed variants as their services land.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "type", content = "payload", rename_all = "snake_case")]
pub enum Operation {
    Reschedule(Reschedule),
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct PendingOperation {
    pub contract_version: u16,
    pub operation_id: OperationId,
    pub device_id: DeviceId,
    pub aggregate_id: JourneyId,
    pub expected_server_revision: u64,
    pub base_version_id: VersionId,
    pub candidate_version_id: VersionId,
    pub dependency_operation_ids: Vec<OperationId>,
    pub created_at: Instant,
    pub operation: Operation,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "code", rename_all = "snake_case")]
pub enum ValidationError {
    UnsupportedContract,
    WrongJourney,
    StaleVersion,
    ReusedVersionId,
    InvalidDependency,
    DuplicateSession,
    InvalidDuration,
    InvalidTimestamp,
    SessionNotFound,
    ScheduleConflict,
    NoChange,
}

impl ScheduleSnapshot {
    pub fn validate(&self) -> Result<(), ValidationError> {
        let mut ids = std::collections::HashSet::new();
        for session in &self.sessions {
            if !ids.insert(session.id) {
                return Err(ValidationError::DuplicateSession);
            }
            end(session)?;
        }
        for (index, session) in self.sessions.iter().enumerate() {
            for other in &self.sessions[index + 1..] {
                if overlaps(session, other)? {
                    return Err(ValidationError::ScheduleConflict);
                }
            }
        }
        Ok(())
    }
}

fn end(session: &ScheduledSession) -> Result<i64, ValidationError> {
    if session.duration_minutes == 0 {
        return Err(ValidationError::InvalidDuration);
    }
    session
        .start
        .0
        .checked_add(i64::from(session.duration_minutes) * 60)
        .ok_or(ValidationError::InvalidTimestamp)
}

fn overlaps(a: &ScheduledSession, b: &ScheduledSession) -> Result<bool, ValidationError> {
    Ok(a.start.0 < end(b)? && b.start.0 < end(a)?)
}

/// Produces a candidate without modifying the source. Does not approve or persist
/// anything. The server must compare-and-swap the revision inside its transaction.
pub fn reschedule(
    base: &ScheduleSnapshot,
    request: &PendingOperation,
) -> Result<ScheduleSnapshot, ValidationError> {
    if request.contract_version != 1 {
        return Err(ValidationError::UnsupportedContract);
    }
    if request.aggregate_id != base.journey_id {
        return Err(ValidationError::WrongJourney);
    }
    if request.base_version_id != base.version_id
        || request.expected_server_revision != base.server_revision
    {
        return Err(ValidationError::StaleVersion);
    }
    if request.candidate_version_id == base.version_id {
        return Err(ValidationError::ReusedVersionId);
    }
    let mut dependencies = std::collections::HashSet::new();
    for id in &request.dependency_operation_ids {
        if *id == request.operation_id || !dependencies.insert(*id) {
            return Err(ValidationError::InvalidDependency);
        }
    }
    base.validate()?;
    let Operation::Reschedule(change) = &request.operation;
    let mut candidate = base.clone();
    let session = candidate
        .sessions
        .iter_mut()
        .find(|session| session.id == change.session_id)
        .ok_or(ValidationError::SessionNotFound)?;
    if session.start == change.start {
        return Err(ValidationError::NoChange);
    }
    session.start = change.start;
    candidate.version_id = request.candidate_version_id;
    candidate.validate()?;
    Ok(candidate)
}
