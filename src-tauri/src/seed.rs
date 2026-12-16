//! First-run fixtures, ported from the artboard data in `src/mockData.ts`.
//!
//! Seeding only happens when the database has no journey weeks, so a user's edits are
//! never overwritten. Normal builds never seed, so the fixture code is gated behind the
//! `demo` feature and tests; only the enum key helpers are always compiled.

use crate::models::ContextOrigin;

#[cfg(any(feature = "demo", test))]
use rusqlite::{params, Connection};

#[cfg(any(feature = "demo", test))]
use crate::models::{
    Applicability, AppError, ContextItemInput, GuidanceItem, JourneyVersion, JourneyWeek, Priority,
};

/// The fixtures live in `shared/seed.json`, which `src/mockData.ts` also reads, so the
/// artboard data and the seeded database can never drift apart.
#[cfg(any(feature = "demo", test))]
const SEED_JSON: &str = include_str!("../../shared/seed.json");

#[cfg(any(feature = "demo", test))]
#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SeedFile {
    pub goal: String,
    pub active_version: String,
    pub weeks: Vec<JourneyWeek>,
    pub guides: Vec<GuidanceItem>,
    pub versions: Vec<JourneyVersion>,
    pub context: SeedContext,
}

#[cfg(any(feature = "demo", test))]
#[derive(serde::Deserialize)]
pub struct SeedContext {
    training: Vec<ContextItemInput>,
    habits: Vec<ContextItemInput>,
}

/// Exposed for the round-trip test: the same fixture the seeder writes.
#[cfg(test)]
pub fn seed_file_for_test() -> Result<SeedFile, AppError> {
    seed_file()
}

#[cfg(any(feature = "demo", test))]
fn seed_file() -> Result<SeedFile, AppError> {
    serde_json::from_str(SEED_JSON)
        .map_err(|error| AppError::Storage(format!("Không đọc được shared/seed.json: {error}")))
}

/// Insert the fixtures when the database has no journey weeks yet.
#[cfg(any(feature = "demo", test))]
pub fn seed_if_empty(connection: &Connection) -> Result<(), AppError> {
    let count: i64 = connection
        .query_row("SELECT COUNT(*) FROM journey_week", [], |row| row.get(0))
        .map_err(|error| AppError::Storage(format!("Không đếm được journey_week: {error}")))?;
    if count > 0 {
        return Ok(());
    }

    connection
        .execute_batch("BEGIN;")
        .map_err(|error| AppError::Storage(format!("Không bắt đầu được transaction: {error}")))?;

    let result = insert_all(connection);
    match result {
        Ok(()) => connection
            .execute_batch("COMMIT;")
            .map_err(|error| AppError::Storage(format!("Không commit được seed: {error}"))),
        Err(error) => {
            let _ = connection.execute_batch("ROLLBACK;");
            Err(error)
        }
    }
}

#[cfg(any(feature = "demo", test))]
fn insert_all(connection: &Connection) -> Result<(), AppError> {
    let map = |error: rusqlite::Error| AppError::Storage(format!("Không ghi được seed: {error}"));
    let seed = seed_file()?;
    let active_version = seed.active_version.as_str();

    for (position, version) in seed.versions.iter().enumerate() {
        connection
            .execute(
                "INSERT INTO plan_version (id, period, status, title, by, active, position, content_language, demo)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
                params![
                    version.id,
                    version.period,
                    version.status,
                    version.title,
                    version.by,
                    version.active.unwrap_or(false),
                    position as i64,
                    version.content_language, version.demo
                ],
            )
            .map_err(map)?;
    }

    for (week_position, week) in seed.weeks.iter().enumerate() {
        let week_id = format!("{active_version}-w{}", week.week);
        connection
            .execute(
                "INSERT INTO journey_week (id, version_id, week, range, phase, phase_sequence, position, content_language, demo)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
                params![
                    week_id,
                    active_version,
                    week.week,
                    "",
                    week.phase,
                    week.phase_sequence,
                    week_position as i64,
                    week.content_language, week.demo
                ],
            )
            .map_err(map)?;

        for (day_position, entry) in week.days.iter().enumerate() {
            if let Some(session) = &entry.workout {
                connection
                    .execute(
                        "INSERT INTO workout (id, version_id, weekday, date, title, time, duration, location, meta, status, summary, content_language, demo)
                         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)",
                        params![
                            session.id,
                            active_version,
                            session.weekday,
                            session.date,
                            session.title,
                            session.time,
                            session.duration,
                            session.location,
                            "",
                            session.status,
                            session.summary,
                            session.content_language, session.demo
                        ],
                    )
                    .map_err(map)?;

                for (exercise_position, exercise) in session.exercises.iter().enumerate() {
                    connection
                        .execute(
                            "INSERT INTO exercise (id, workout_id, position, slug, name, dose, note, description, sets, repetitions, duration_seconds, per_side)
                             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)",
                            params![
                                format!("{}-{}", session.id, exercise.id),
                                session.id,
                                exercise_position as i64,
                                exercise.id,
                                exercise.name,
                                exercise.dose.as_deref().unwrap_or_default(),
                                exercise.note,
                                exercise.description,
                                exercise.sets, exercise.repetitions, exercise.duration_seconds, exercise.per_side
                            ],
                        )
                        .map_err(map)?;
                }
            }

            connection
                .execute(
                    "INSERT INTO journey_day (id, week_id, position, weekday, weekday_long, date, day_number, workout_id)
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
                    params![
                        format!("{week_id}-d{day_position}"),
                        week_id,
                        day_position as i64,
                        entry.weekday,
                        "",
                        entry.date,
                        entry.day_number,
                        entry.workout.as_ref().map(|session| session.id.clone())
                    ],
                )
                .map_err(map)?;
        }
    }

    for (position, guide) in seed.guides.iter().enumerate() {
        let phase_sequences = guide
            .phase_sequences
            .as_ref()
            .map(|sequences| serde_json::to_string(sequences).unwrap_or_default());
        connection
            .execute(
                "INSERT INTO guidance_item (
                    id, version_id, position, category, title, scope, timing, priority, applicability,
                    phase_sequences, day_offset, description, phase,
                    source_name, source_url, source_retrieved_at, source_review_status, content_language, demo) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19)",
                params![
                    guide.id,
                    active_version,
                    position as i64,
                    guide.category,
                    guide.title,
                    guide.scope,
                    guide.timing,
                    priority_key(guide.priority),
                    applicability_key(guide.applicability),
                    phase_sequences,
                    guide.day_offset,
                    guide.description,
                    guide.phase,
                    guide.source.as_ref().map(|source| source.name.clone()),
                    guide.source.as_ref().map(|source| source.url.clone()),
                    guide.source.as_ref().map(|source| source.retrieved_at.clone()),
                    guide.source.as_ref().map(|source| source.review_status.clone()),
                    guide.content_language, guide.demo
                ],
            )
            .map_err(map)?;
    }

    for (position, item) in seed.context.training.iter().chain(seed.context.habits.iter()).enumerate() {
        connection
            .execute(
                "INSERT INTO context_item (id, group_name, position, label, value, origin, updated_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
                params![
                    item.id,
                    item.group,
                    position as i64,
                    item.label,
                    item.value,
                    origin_key(item.origin),
                    item.updated_at
                ],
            )
            .map_err(map)?;
    }

    for (key, value) in [("goal", seed.goal.as_str()), ("active_version", active_version)] {
        connection
            .execute(
                "INSERT INTO app_setting (key, value) VALUES (?1, ?2)",
                params![key, value],
            )
            .map_err(map)?;
    }

    Ok(())
}

/// Stable storage keys for the enums. They match the serde wire names so a row can be read
/// back into the same variant.
#[cfg(any(feature = "demo", test))]
pub fn priority_key(value: Priority) -> &'static str {
    match value {
        Priority::Important => "important",
        Priority::Recommended => "recommended",
        Priority::Optional => "optional",
    }
}

#[cfg(any(feature = "demo", test))]
pub fn applicability_key(value: Applicability) -> &'static str {
    match value {
        Applicability::Daily => "daily",
        Applicability::BeforeSession => "before_session",
        Applicability::AfterSession => "after_session",
        Applicability::RestDay => "rest_day",
        Applicability::Conditional => "conditional",
    }
}

pub fn origin_key(value: ContextOrigin) -> &'static str {
    match value {
        ContextOrigin::Declared => "declared",
        ContextOrigin::AiConfirmed => "ai_confirmed",
        ContextOrigin::Inferred => "inferred",
    }
}
