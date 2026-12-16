//! Local persistence boundary for offline schedule candidates. Callers authorize
//! the account before invoking this service. Network acknowledgement is separate.

use kinetiq_domain::{PendingOperation, ScheduleSnapshot, reschedule};
use rusqlite::{Connection, OptionalExtension, params};

#[derive(Debug)]
pub enum SaveError {
    InvalidAccount,
    OperationReused,
    InvalidAcknowledgement,
    Validation(kinetiq_domain::ValidationError),
    Storage(rusqlite::Error),
    Serialization(serde_json::Error),
}

/// Pending operations are account-scoped and ordered by their durable insertion.
pub fn pending(connection: &Connection, account: &str) -> Result<Vec<PendingOperation>, SaveError> {
    if account.trim().is_empty() {
        return Err(SaveError::InvalidAccount);
    }
    let mut statement = connection.prepare("SELECT operation_json FROM offline_operation WHERE account_id=?1 AND state='pending' ORDER BY rowid LIMIT 50")?;
    let rows = statement.query_map([account], |row| row.get::<_, String>(0))?;
    let mut result = vec![];
    for row in rows {
        result.push(serde_json::from_str(&row?)?);
    }
    Ok(result)
}

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Acknowledgement {
    pub journey_id: kinetiq_domain::JourneyId,
    pub version_id: kinetiq_domain::VersionId,
    pub revision: u64,
    pub status: String,
}

/// Call only after receiving the authenticated server result. Publishing the
/// accepted projection and marking its outbox entry happen in one transaction.
pub fn acknowledge(
    connection: &mut Connection,
    account: &str,
    operation: kinetiq_domain::OperationId,
    ack: &Acknowledgement,
) -> Result<(), SaveError> {
    let tx = connection.transaction()?;
    let stored: Option<String> = tx
        .query_row(
            "SELECT candidate_json FROM offline_operation WHERE account_id=?1 AND operation_id=?2",
            params![account, serde_json::to_string(&operation)?],
            |row| row.get(0),
        )
        .optional()?;
    let mut candidate: ScheduleSnapshot =
        serde_json::from_str(&stored.ok_or(SaveError::InvalidAcknowledgement)?)?;
    if ack.status != "active"
        || ack.version_id != candidate.version_id
        || ack.journey_id != candidate.journey_id
        || ack.revision <= candidate.server_revision
        || ack.revision > i64::MAX as u64
    {
        return Err(SaveError::InvalidAcknowledgement);
    }
    candidate.server_revision = ack.revision;
    tx.execute("INSERT INTO account_schedule(account_id,journey_id,revision,snapshot_json) VALUES(?1,?2,?3,?4)
        ON CONFLICT(account_id,journey_id) DO UPDATE SET revision=excluded.revision,snapshot_json=excluded.snapshot_json WHERE excluded.revision>account_schedule.revision",
        params![account,serde_json::to_string(&ack.journey_id)?,ack.revision as i64,serde_json::to_string(&candidate)?])?;
    tx.execute(
        "UPDATE offline_operation SET state='accepted' WHERE account_id=?1 AND operation_id=?2",
        params![account, serde_json::to_string(&operation)?],
    )?;
    tx.commit()?;
    Ok(())
}

pub fn mark_conflict(
    connection: &Connection,
    account: &str,
    operation: kinetiq_domain::OperationId,
) -> Result<(), SaveError> {
    connection.execute("UPDATE offline_operation SET state='conflict' WHERE account_id=?1 AND operation_id=?2 AND state='pending'",params![account,serde_json::to_string(&operation)?])?;
    Ok(())
}

impl From<rusqlite::Error> for SaveError {
    fn from(value: rusqlite::Error) -> Self {
        Self::Storage(value)
    }
}
impl From<serde_json::Error> for SaveError {
    fn from(value: serde_json::Error) -> Self {
        Self::Serialization(value)
    }
}

/// Atomically save the candidate and its pending operation. Exact retries return
/// the saved candidate. Reusing an operation ID for different content is rejected.
pub fn save_reschedule(
    connection: &mut Connection,
    account: &str,
    base: &ScheduleSnapshot,
    request: &PendingOperation,
) -> Result<ScheduleSnapshot, SaveError> {
    if account.trim().is_empty() {
        return Err(SaveError::InvalidAccount);
    }
    let operation_json = serde_json::to_string(request)?;
    let operation_id = serde_json::to_string(&request.operation_id)?;
    let candidate_id = serde_json::to_string(&request.candidate_version_id)?;
    let transaction = connection.transaction()?;
    let existing: Option<(String, String)> = transaction
        .query_row(
            "SELECT operation_json, candidate_json FROM offline_operation
         WHERE account_id = ?1 AND operation_id = ?2",
            params![account, operation_id],
            |row| Ok((row.get(0)?, row.get(1)?)),
        )
        .optional()?;
    if let Some((stored_request, stored_candidate)) = existing {
        if stored_request != operation_json {
            return Err(SaveError::OperationReused);
        }
        return Ok(serde_json::from_str(&stored_candidate)?);
    }
    let candidate = reschedule(base, request).map_err(SaveError::Validation)?;
    transaction.execute(
        "INSERT INTO offline_operation
         (account_id, operation_id, candidate_id, operation_json, candidate_json, state)
         VALUES (?1, ?2, ?3, ?4, ?5, 'pending')",
        params![
            account,
            operation_id,
            candidate_id,
            operation_json,
            serde_json::to_string(&candidate)?
        ],
    )?;
    transaction.commit()?;
    Ok(candidate)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn fixture() -> (ScheduleSnapshot, PendingOperation) {
        let id = |n| format!("00000000-0000-4000-8000-{n:012}");
        let base = ScheduleSnapshot {
            journey_id: kinetiq_domain::JourneyId::parse(&id(1)).unwrap(),
            version_id: kinetiq_domain::VersionId::parse(&id(2)).unwrap(),
            server_revision: 1,
            sessions: vec![kinetiq_domain::ScheduledSession {
                id: kinetiq_domain::SessionId::parse(&id(3)).unwrap(),
                start: kinetiq_domain::Instant(1000),
                duration_minutes: 20,
            }],
        };
        let request = PendingOperation {
            contract_version: 1,
            operation_id: kinetiq_domain::OperationId::parse(&id(4)).unwrap(),
            device_id: kinetiq_domain::DeviceId::parse(&id(5)).unwrap(),
            aggregate_id: base.journey_id,
            expected_server_revision: 1,
            base_version_id: base.version_id,
            candidate_version_id: kinetiq_domain::VersionId::parse(&id(6)).unwrap(),
            dependency_operation_ids: vec![],
            created_at: kinetiq_domain::Instant(500),
            operation: kinetiq_domain::Operation::Reschedule(kinetiq_domain::Reschedule {
                session_id: base.sessions[0].id,
                start: kinetiq_domain::Instant(2000),
            }),
        };
        (base, request)
    }

    #[test]
    fn retries_are_idempotent_and_changed_payloads_are_rejected() {
        let mut db = Connection::open_in_memory().unwrap();
        crate::db::migrate(&mut db).unwrap();
        let (base, mut request) = fixture();
        let candidate = save_reschedule(&mut db, "account-a", &base, &request).unwrap();
        assert_eq!(
            candidate,
            save_reschedule(&mut db, "account-a", &base, &request).unwrap()
        );
        request.created_at = kinetiq_domain::Instant(501);
        assert!(matches!(
            save_reschedule(&mut db, "account-a", &base, &request),
            Err(SaveError::OperationReused)
        ));
        let count: i64 = db
            .query_row("SELECT count(*) FROM offline_operation", [], |r| r.get(0))
            .unwrap();
        assert_eq!(count, 1);
    }

    #[test]
    fn pending_change_survives_database_reopen() {
        let nonce = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let path =
            std::env::temp_dir().join(format!("kinetiq-offline-{}-{nonce}.db", std::process::id()));
        let (base, request) = fixture();
        let candidate = {
            let mut db = crate::db::open_at(&path).unwrap();
            save_reschedule(&mut db, "account-a", &base, &request).unwrap()
        };
        {
            let mut db = crate::db::open_at(&path).unwrap();
            assert_eq!(
                save_reschedule(&mut db, "account-a", &base, &request).unwrap(),
                candidate
            );
            let state: String = db
                .query_row("SELECT state FROM offline_operation", [], |r| r.get(0))
                .unwrap();
            assert_eq!(state, "pending");
        }
        std::fs::remove_file(path).unwrap();
    }

    #[test]
    fn acknowledgement_is_account_scoped_and_atomically_updates_queue() {
        let mut db = Connection::open_in_memory().unwrap();
        crate::db::migrate(&mut db).unwrap();
        let (base, request) = fixture();
        save_reschedule(&mut db, "account-a", &base, &request).unwrap();
        assert_eq!(pending(&db, "account-a").unwrap().len(), 1);
        assert!(pending(&db, "account-b").unwrap().is_empty());
        let ack = Acknowledgement {
            journey_id: base.journey_id,
            version_id: request.candidate_version_id,
            revision: 2,
            status: "active".into(),
        };
        assert!(acknowledge(&mut db, "account-b", request.operation_id, &ack).is_err());
        acknowledge(&mut db, "account-a", request.operation_id, &ack).unwrap();
        acknowledge(&mut db, "account-a", request.operation_id, &ack).unwrap();
        assert!(pending(&db, "account-a").unwrap().is_empty());
        let revision: i64 = db
            .query_row(
                "SELECT revision FROM account_schedule WHERE account_id='account-a'",
                [],
                |row| row.get(0),
            )
            .unwrap();
        assert_eq!(revision, 2);
    }

    #[test]
    fn invalid_requests_never_enqueue_and_accounts_are_separate() {
        let mut db = Connection::open_in_memory().unwrap();
        crate::db::migrate(&mut db).unwrap();
        let (base, mut request) = fixture();
        request.expected_server_revision = 2;
        assert!(matches!(
            save_reschedule(&mut db, "account-a", &base, &request),
            Err(SaveError::Validation(_))
        ));
        let count: i64 = db
            .query_row("SELECT count(*) FROM offline_operation", [], |r| r.get(0))
            .unwrap();
        assert_eq!(count, 0);
        request.expected_server_revision = 1;
        save_reschedule(&mut db, "account-a", &base, &request).unwrap();
        save_reschedule(&mut db, "account-b", &base, &request).unwrap();
        assert!(matches!(
            save_reschedule(&mut db, " ", &base, &request),
            Err(SaveError::InvalidAccount)
        ));
    }
}
