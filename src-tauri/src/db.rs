//! SQLite storage: connection setup, schema migration and first-run seeding.

use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};

use rusqlite::Connection;
use rusqlite_migration::{Migrations, M};
use tauri::{AppHandle, Manager};

use crate::models::AppError;


/// Schema history. Append a new `M::up(...)` entry for every schema change; never edit an
/// entry that has shipped, because `user_version` records how far a database has come.
static MIGRATION_LIST: &[M<'static>] = &[M::up(
    r#"
    CREATE TABLE plan_version (
        id       TEXT PRIMARY KEY,
        period   TEXT NOT NULL,
        status   TEXT NOT NULL,
        title    TEXT NOT NULL,
        by       TEXT NOT NULL,
        active   INTEGER NOT NULL DEFAULT 0,
        position INTEGER NOT NULL
    );

    CREATE TABLE journey_week (
        id             TEXT PRIMARY KEY,
        version_id     TEXT NOT NULL REFERENCES plan_version(id) ON DELETE CASCADE,
        week           INTEGER NOT NULL,
        range          TEXT NOT NULL,
        phase          TEXT NOT NULL,
        phase_sequence INTEGER NOT NULL,
        position       INTEGER NOT NULL
    );

    CREATE TABLE workout (
        id         TEXT PRIMARY KEY,
        version_id TEXT NOT NULL REFERENCES plan_version(id) ON DELETE CASCADE,
        weekday    TEXT NOT NULL,
        date       TEXT NOT NULL,
        title      TEXT NOT NULL,
        time       TEXT NOT NULL,
        duration   INTEGER NOT NULL,
        location   TEXT NOT NULL,
        meta       TEXT NOT NULL,
        status     TEXT,
        summary    TEXT
    );

    CREATE TABLE journey_day (
        id           TEXT PRIMARY KEY,
        week_id      TEXT NOT NULL REFERENCES journey_week(id) ON DELETE CASCADE,
        position     INTEGER NOT NULL,
        weekday      TEXT NOT NULL,
        weekday_long TEXT NOT NULL,
        date         TEXT NOT NULL,
        day_number   INTEGER NOT NULL,
        workout_id   TEXT REFERENCES workout(id) ON DELETE SET NULL
    );

    CREATE TABLE exercise (
        id          TEXT PRIMARY KEY,
        workout_id  TEXT NOT NULL REFERENCES workout(id) ON DELETE CASCADE,
        position    INTEGER NOT NULL,
        slug        TEXT NOT NULL,
        name        TEXT NOT NULL,
        dose        TEXT NOT NULL,
        note        TEXT,
        description TEXT
    );

    CREATE TABLE guidance_item (
        id                   TEXT PRIMARY KEY,
        version_id           TEXT NOT NULL REFERENCES plan_version(id) ON DELETE CASCADE,
        position             INTEGER NOT NULL,
        category             TEXT NOT NULL,
        title                TEXT NOT NULL,
        scope                TEXT NOT NULL,
        timing               TEXT NOT NULL,
        priority             TEXT NOT NULL,
        applicability        TEXT NOT NULL,
        phase_sequences      TEXT,
        day_offset           INTEGER,
        description          TEXT,
        phase                TEXT,
        source_name          TEXT,
        source_url           TEXT,
        source_retrieved_at  TEXT,
        source_review_status TEXT
    );

    CREATE TABLE context_item (
        id         TEXT PRIMARY KEY,
        group_name TEXT NOT NULL,
        position   INTEGER NOT NULL,
        label      TEXT NOT NULL,
        value      TEXT NOT NULL,
        origin     TEXT NOT NULL,
        updated_at TEXT
    );

    CREATE TABLE app_setting (
        key   TEXT PRIMARY KEY,
        value TEXT NOT NULL
    );
    "#,
), M::up(include_str!("localization.sql")), M::up(include_str!("offline.sql")), M::up(include_str!("sync.sql"))];

const MIGRATIONS: Migrations<'static> = Migrations::from_slice(MIGRATION_LIST);

/// Shared handle stored in Tauri state. `rusqlite::Connection` is not `Sync`, so it is
/// wrapped in a `Mutex`; the `Arc` lets a command clone the handle into a blocking task.
pub struct Db(pub Arc<Mutex<Connection>>);

fn database_path(app: &AppHandle) -> Result<PathBuf, AppError> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|error| AppError::Storage(format!("Không xác định được thư mục dữ liệu: {error}")))?;
    fs::create_dir_all(&dir)
        .map_err(|error| AppError::Storage(format!("Không tạo được thư mục dữ liệu: {error}")))?;
    Ok(dir.join(if cfg!(feature = "demo") { "kinetiq.db" } else { "kinetiq-app.db" }))
}

/// Open (or create) the database file, migrate it and seed it when empty.
pub fn open(app: &AppHandle) -> Result<Connection, AppError> {
    let connection = open_at(&database_path(app)?)?;
    #[cfg(feature = "demo")]
    crate::seed::seed_if_empty(&connection)?;
    Ok(connection)
}

/// The file-based half of [`open`], split out so it can be tested without an `AppHandle`.
pub fn open_at(path: &Path) -> Result<Connection, AppError> {
    let mut connection = Connection::open(path)
        .map_err(|error| AppError::Storage(format!("Không mở được cơ sở dữ liệu: {error}")))?;

    // WAL lets readers and the writer coexist, and the busy timeout makes a concurrent
    // writer wait instead of failing immediately. Both are the usual desktop defaults.
    connection
        .pragma_update(None, "journal_mode", "WAL")
        .map_err(|error| AppError::Storage(format!("Không bật được WAL: {error}")))?;
    connection
        .pragma_update(None, "busy_timeout", 5_000)
        .map_err(|error| AppError::Storage(format!("Không đặt được busy_timeout: {error}")))?;
    connection
        .pragma_update(None, "foreign_keys", "ON")
        .map_err(|error| AppError::Storage(format!("Không bật được foreign_keys: {error}")))?;

    migrate(&mut connection)?;
    Ok(connection)
}

/// Bring the schema up to the latest migration. `rusqlite_migration` tracks progress in
/// `PRAGMA user_version`, so this is a no-op for an up-to-date database.
pub fn migrate(connection: &mut Connection) -> Result<(), AppError> {
    MIGRATIONS
        .to_latest(connection)
        .map_err(|error| AppError::Storage(format!("Không chạy được migration: {error}")))
}

#[cfg(test)]
mod tests {
    use super::MIGRATIONS;

    #[test]
    fn upgrades_preview_without_reseeding_or_overwriting_edits() {
        let mut db = rusqlite::Connection::open_in_memory().unwrap();
        MIGRATIONS.to_version(&mut db, 1).unwrap();
        db.execute_batch("
            INSERT INTO app_setting VALUES ('active_version', 'v4'), ('goal', 'My goal');
            INSERT INTO plan_version VALUES ('v4','custom','Đang áp dụng','edited','me',1,0);
            INSERT INTO journey_week VALUES ('v4-w4','v4',4,'','custom phase',4,0);
            INSERT INTO workout VALUES ('week4-full','v4','T6','1/1','edited','08:00',42,'Park','',NULL,NULL);
            INSERT INTO journey_day VALUES ('day','v4-w4',4,'T6','Thứ Sáu','1/1',1,'week4-full');
            INSERT INTO exercise VALUES ('plank','week4-full',0,'plank','Plank','2 × 30 giây',NULL,NULL),
                ('custom','week4-full',1,'custom','Custom','until ready',NULL,NULL);
            INSERT INTO context_item VALUES ('habits-Giờ ăn tối','habits',0,'Giờ ăn tối','19:15','Bạn khai báo',NULL);
        ").unwrap();
        super::migrate(&mut db).unwrap();
        let plan = crate::repo::plan_data(&db).unwrap();
        assert_eq!(plan.goal, "My goal");
        assert_eq!(plan.context.habits[0].id, "dinner_time");
        assert_eq!(plan.context.habits[0].value, "19:15");
        assert_eq!(plan.versions[0].status, "active");
        let session = plan.weeks[0].days[0].workout.as_ref().unwrap();
        assert_eq!(session.date, "2027-01-01");
        assert_eq!(session.weekday, 5);
        assert_eq!(session.title, "edited");
        assert_eq!(session.exercises[0].duration_seconds, Some(30));
        assert_eq!(session.exercises[1].dose.as_deref(), Some("until ready"));
    }

    #[test]
    fn migrations_are_valid() {
        MIGRATIONS.validate().expect("migration set is valid");
    }
}
