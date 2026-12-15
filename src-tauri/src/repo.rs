//! Read/write queries that turn SQLite rows back into the domain models.

use rusqlite::{params, Connection, OptionalExtension, Row};

use crate::models::{
    Applicability, AppError, ContextGroups, ContextItem, ContextItemInput, ContextOrigin, Exercise,
    GuidanceItem, GuidanceSource, JourneyData, JourneyDay, JourneyVersion, JourneyWeek, PlanData,
    Priority, Workout,
};
use crate::seed::origin_key;

fn parse_priority(value: &str) -> Priority {
    match value {
        "Quan trọng" => Priority::Important,
        "Tùy chọn" => Priority::Optional,
        _ => Priority::Recommended,
    }
}

fn parse_applicability(value: &str) -> Applicability {
    match value {
        "before_session" => Applicability::BeforeSession,
        "after_session" => Applicability::AfterSession,
        "rest_day" => Applicability::RestDay,
        "conditional" => Applicability::Conditional,
        _ => Applicability::Daily,
    }
}

fn parse_origin(value: &str) -> ContextOrigin {
    match value {
        "AI · đã xác nhận" => ContextOrigin::AiConfirmed,
        "Hệ thống suy luận" => ContextOrigin::Inferred,
        _ => ContextOrigin::Declared,
    }
}

fn setting(connection: &Connection, key: &str) -> Result<String, AppError> {
    connection
        .query_row("SELECT value FROM app_setting WHERE key = ?1", params![key], |row| {
            row.get(0)
        })
        .optional()
        .map_err(|error| AppError::Query(format!("Không đọc được app_setting \'{key}\': {error}")))
        .map(|value| value.unwrap_or_default())
}

fn exercises(connection: &Connection, workout_id: &str) -> Result<Vec<Exercise>, AppError> {
    let mut statement = connection
        .prepare(
            "SELECT slug, name, dose, note, description FROM exercise
             WHERE workout_id = ?1 ORDER BY position",
        )
        .map_err(|error| AppError::Query(format!("Không chuẩn bị được truy vấn exercise: {error}")))?;
    let rows = statement
        .query_map(params![workout_id], |row| {
            Ok(Exercise {
                id: row.get(0)?,
                name: row.get(1)?,
                dose: row.get(2)?,
                note: row.get(3)?,
                description: row.get(4)?,
            })
        })
        .map_err(|error| AppError::Query(format!("Không đọc được exercise: {error}")))?;
    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|error| AppError::Query(format!("Không đọc được exercise: {error}")))
}

fn workout_row(row: &Row<'_>) -> rusqlite::Result<Workout> {
    Ok(Workout {
        id: row.get("id")?,
        weekday: row.get("weekday")?,
        date: row.get("date")?,
        title: row.get("title")?,
        time: row.get("time")?,
        duration: row.get("duration")?,
        location: row.get("location")?,
        meta: row.get("meta")?,
        status: row.get("status")?,
        summary: row.get("summary")?,
        exercises: Vec::new(),
    })
}

fn workout(connection: &Connection, id: &str) -> Result<Option<Workout>, AppError> {
    let found = connection
        .query_row(
            "SELECT id, weekday, date, title, time, duration, location, meta, status, summary
             FROM workout WHERE id = ?1",
            params![id],
            workout_row,
        )
        .optional()
        .map_err(|error| AppError::Query(format!("Không đọc được workout: {error}")))?;

    match found {
        Some(mut session) => {
            session.exercises = exercises(connection, &session.id)?;
            Ok(Some(session))
        }
        None => Ok(None),
    }
}

fn weeks(connection: &Connection, version_id: &str) -> Result<Vec<JourneyWeek>, AppError> {
    let mut statement = connection
        .prepare(
            "SELECT id, week, range, phase, phase_sequence FROM journey_week
             WHERE version_id = ?1 ORDER BY position",
        )
        .map_err(|error| AppError::Query(format!("Không chuẩn bị được truy vấn journey_week: {error}")))?;
    let rows = statement
        .query_map(params![version_id], |row| {
            Ok((
                row.get::<_, String>(0)?,
                JourneyWeek {
                    week: row.get(1)?,
                    range: row.get(2)?,
                    phase: row.get(3)?,
                    phase_sequence: row.get(4)?,
                    days: Vec::new(),
                },
            ))
        })
        .map_err(|error| AppError::Query(format!("Không đọc được journey_week: {error}")))?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|error| AppError::Query(format!("Không đọc được journey_week: {error}")))?;

    let mut result = Vec::with_capacity(rows.len());
    for (week_id, mut week) in rows {
        week.days = days(connection, &week_id)?;
        result.push(week);
    }
    Ok(result)
}

fn days(connection: &Connection, week_id: &str) -> Result<Vec<JourneyDay>, AppError> {
    let mut statement = connection
        .prepare(
            "SELECT weekday, weekday_long, date, day_number, workout_id FROM journey_day
             WHERE week_id = ?1 ORDER BY position",
        )
        .map_err(|error| AppError::Query(format!("Không chuẩn bị được truy vấn journey_day: {error}")))?;
    let rows = statement
        .query_map(params![week_id], |row| {
            Ok((
                JourneyDay {
                    weekday: row.get(0)?,
                    weekday_long: row.get(1)?,
                    date: row.get(2)?,
                    day_number: row.get(3)?,
                    workout: None,
                },
                row.get::<_, Option<String>>(4)?,
            ))
        })
        .map_err(|error| AppError::Query(format!("Không đọc được journey_day: {error}")))?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|error| AppError::Query(format!("Không đọc được journey_day: {error}")))?;

    let mut result = Vec::with_capacity(rows.len());
    for (mut entry, workout_id) in rows {
        if let Some(id) = workout_id {
            entry.workout = workout(connection, &id)?;
        }
        result.push(entry);
    }
    Ok(result)
}

fn guides(connection: &Connection, version_id: &str) -> Result<Vec<GuidanceItem>, AppError> {
    let mut statement = connection
        .prepare(
            "SELECT id, category, title, scope, timing, priority, applicability, phase_sequences,
                    day_offset, description, phase, source_name, source_url, source_retrieved_at,
                    source_review_status
             FROM guidance_item WHERE version_id = ?1 ORDER BY position",
        )
        .map_err(|error| AppError::Query(format!("Không chuẩn bị được truy vấn guidance_item: {error}")))?;
    let rows = statement
        .query_map(params![version_id], |row| {
            let phase_sequences: Option<String> = row.get(7)?;
            let source_name: Option<String> = row.get(11)?;
            Ok(GuidanceItem {
                id: row.get(0)?,
                category: row.get(1)?,
                title: row.get(2)?,
                scope: row.get(3)?,
                timing: row.get(4)?,
                priority: parse_priority(&row.get::<_, String>(5)?),
                applicability: parse_applicability(&row.get::<_, String>(6)?),
                phase_sequences: phase_sequences
                    .and_then(|raw| serde_json::from_str::<Vec<u32>>(&raw).ok()),
                day_offset: row.get(8)?,
                description: row.get(9)?,
                phase: row.get(10)?,
                source: source_name.map(|name| GuidanceSource {
                    name,
                    url: row.get::<_, Option<String>>(12).unwrap_or_default().unwrap_or_default(),
                    retrieved_at: row.get::<_, Option<String>>(13).unwrap_or_default().unwrap_or_default(),
                    review_status: row.get::<_, Option<String>>(14).unwrap_or_default().unwrap_or_default(),
                }),
            })
        })
        .map_err(|error| AppError::Query(format!("Không đọc được guidance_item: {error}")))?;
    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|error| AppError::Query(format!("Không đọc được guidance_item: {error}")))
}

/// Everything Home needs from storage: the active plan's weeks and guidance, the goal and
/// the active version id.
pub fn journey_data(connection: &Connection) -> Result<JourneyData, AppError> {
    let active_version = setting(connection, "active_version")?;
    Ok(JourneyData {
        weeks: weeks(connection, &active_version)?,
        guides: guides(connection, &active_version)?,
        goal: setting(connection, "goal")?,
        active_version,
    })
}

/// Everything the UI needs from storage, in one query round trip.
pub fn plan_data(connection: &Connection) -> Result<PlanData, AppError> {
    let journey = journey_data(connection)?;
    Ok(PlanData {
        weeks: journey.weeks,
        guides: journey.guides,
        goal: journey.goal,
        active_version: journey.active_version,
        versions: plan_versions(connection)?,
        context: ContextGroups {
            training: context_items(connection, Some("training"))?,
            habits: context_items(connection, Some("habits"))?,
        },
    })
}

pub fn context_items(connection: &Connection, group: Option<&str>) -> Result<Vec<ContextItem>, AppError> {
    let mut statement = connection
        .prepare(
            "SELECT label, value, origin, updated_at FROM context_item
             WHERE (?1 IS NULL OR group_name = ?1) ORDER BY group_name, position",
        )
        .map_err(|error| AppError::Query(format!("Không chuẩn bị được truy vấn context_item: {error}")))?;
    let rows = statement
        .query_map(params![group], |row| {
            Ok(ContextItem {
                label: row.get(0)?,
                value: row.get(1)?,
                origin: parse_origin(&row.get::<_, String>(2)?),
                updated_at: row.get(3)?,
            })
        })
        .map_err(|error| AppError::Query(format!("Không đọc được context_item: {error}")))?;
    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|error| AppError::Query(format!("Không đọc được context_item: {error}")))
}

pub fn plan_versions(connection: &Connection) -> Result<Vec<JourneyVersion>, AppError> {
    let mut statement = connection
        .prepare(
            "SELECT id, period, status, title, by, active FROM plan_version ORDER BY position",
        )
        .map_err(|error| AppError::Query(format!("Không chuẩn bị được truy vấn plan_version: {error}")))?;
    let rows = statement
        .query_map([], |row| {
            Ok(JourneyVersion {
                id: row.get(0)?,
                period: row.get(1)?,
                status: row.get(2)?,
                title: row.get(3)?,
                by: row.get(4)?,
                active: row.get(5)?,
            })
        })
        .map_err(|error| AppError::Query(format!("Không đọc được plan_version: {error}")))?;
    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|error| AppError::Query(format!("Không đọc được plan_version: {error}")))
}

/// Upsert a context item, keyed by group + label so re-confirming a habit updates it in place.
pub fn save_context_item(connection: &Connection, input: &ContextItemInput) -> Result<ContextItem, AppError> {
    let id = format!("{}-{}", input.group, input.label);
    let position: i64 = connection
        .query_row(
            "SELECT COALESCE(MAX(position), -1) + 1 FROM context_item WHERE group_name = ?1",
            params![input.group],
            |row| row.get(0),
        )
        .map_err(|error| AppError::Query(format!("Không tính được position: {error}")))?;

    connection
        .execute(
            "INSERT INTO context_item (id, group_name, position, label, value, origin, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
             ON CONFLICT(id) DO UPDATE SET value = excluded.value, origin = excluded.origin,
                                           updated_at = excluded.updated_at",
            params![
                id,
                input.group,
                position,
                input.label,
                input.value,
                origin_key(input.origin),
                input.updated_at
            ],
        )
        .map_err(|error| AppError::Query(format!("Không lưu được context_item: {error}")))?;

    Ok(ContextItem {
        label: input.label.clone(),
        value: input.value.clone(),
        origin: input.origin,
        updated_at: input.updated_at.clone(),
    })
}

/// Delete every stored context item. Returns how many rows were removed.
pub fn clear_context_items(connection: &Connection) -> Result<u32, AppError> {
    let removed = connection
        .execute("DELETE FROM context_item", [])
        .map_err(|error| AppError::Query(format!("Không xóa được context_item: {error}")))?;
    Ok(removed as u32)
}
