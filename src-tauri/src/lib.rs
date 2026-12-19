//! KINETIQ backend: SQLite storage plus typed commands exported to `src/bindings.ts`.

mod commands;
mod auth;
mod db;
mod models;
mod repo;
mod seed;
pub mod offline;

use std::sync::{Arc, Mutex};

use tauri::Manager;
use tauri_specta::{collect_commands, Builder};

/// The single place the command list is declared, so the runtime handler and the exported
/// bindings can never drift apart.
fn builder() -> Builder<tauri::Wry> {
    Builder::<tauri::Wry>::new().commands(collect_commands![
        auth::auth_status,
        auth::begin_sign_in,
        auth::sign_out,
        commands::get_journey_data,
        commands::get_plan_data,
        commands::get_context_items,
        commands::get_plan_versions,
        commands::save_context_item,
        commands::set_preferred_language,
        commands::clear_context_items,
    ])
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = builder();

    // Mobile apps have no writable project tree. Host tests also export these bindings.
    #[cfg(all(debug_assertions, desktop))]
    builder
        .export(specta_typescript::Typescript::default(), "../src/bindings.ts")
        .expect("failed to export TypeScript bindings");

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_deep_link::init())
        .invoke_handler(builder.invoke_handler())
        .setup(|app| {
            let connection = db::open(app.handle())?;
            app.manage(db::Db(Arc::new(Mutex::new(connection))));
            app.manage(auth::Auth::new());
            auth::install_callbacks(app.handle());
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    use rusqlite::Connection;

    use crate::models::{Applicability, ContextItemInput, ContextOrigin, Priority};
    use crate::{db, repo, seed};

    fn seeded() -> Connection {
        let mut connection = Connection::open_in_memory().expect("open in-memory database");
        db::migrate(&mut connection).expect("migrate");
        seed::seed_if_empty(&connection).expect("seed");
        connection
    }

    #[test]
    fn exports_typescript_bindings() {
        super::builder()
            .export(specta_typescript::Typescript::default(), "../src/bindings.ts")
            .expect("export bindings");
    }

    #[test]
    fn seeded_rows_round_trip_the_shared_fixture() {
        // The same `shared/seed.json` feeds `src/mockData.ts`, so a value-level mismatch
        // here would mean the artboard data and the database disagree.
        let seed = seed::seed_file_for_test().expect("seed file");
        let data = repo::journey_data(&seeded()).expect("journey data");

        assert_eq!(data.goal, seed.goal);
        assert_eq!(data.active_version, seed.active_version);
        assert_eq!(data.weeks.len(), seed.weeks.len());
        assert_eq!(data.guides.len(), seed.guides.len());

        for (stored, expected) in data.weeks.iter().zip(seed.weeks.iter()) {
            assert_eq!(stored.week, expected.week);
            assert_eq!(stored.phase, expected.phase);
            assert_eq!(stored.days.len(), expected.days.len());
            for (day, expected_day) in stored.days.iter().zip(expected.days.iter()) {
                assert_eq!(day.date, expected_day.date);
                assert_eq!(day.workout.is_some(), expected_day.workout.is_some());
                if let (Some(actual), Some(expected)) = (&day.workout, &expected_day.workout) {
                    assert_eq!(actual.id, expected.id);
                    assert_eq!(actual.title, expected.title);
                    assert_eq!(actual.duration, expected.duration);
                    assert_eq!(actual.status, expected.status);
                    assert_eq!(actual.exercises.len(), expected.exercises.len());
                    for (exercise, expected_exercise) in
                        actual.exercises.iter().zip(expected.exercises.iter())
                    {
                        assert_eq!(exercise.name, expected_exercise.name);
                        assert_eq!(exercise.dose, expected_exercise.dose);
                        assert_eq!(exercise.note, expected_exercise.note);
                    }
                }
            }
        }

        for (stored, expected) in data.guides.iter().zip(seed.guides.iter()) {
            assert_eq!(stored.id, expected.id);
            assert_eq!(stored.priority, expected.priority);
            assert_eq!(stored.applicability, expected.applicability);
            assert_eq!(stored.phase_sequences, expected.phase_sequences);
            assert_eq!(stored.day_offset, expected.day_offset);
            assert_eq!(stored.source.as_ref().map(|source| &source.name), expected.source.as_ref().map(|source| &source.name));
        }
    }

    #[test]
    fn seeds_the_four_week_plan() {
        let data = repo::journey_data(&seeded()).expect("journey data");
        assert_eq!(data.weeks.len(), 4);
        assert!(data.weeks.iter().all(|week| week.days.len() == 7));
        assert_eq!(data.guides.len(), 7);
        assert_eq!(data.active_version, "v4");
        assert_eq!(data.goal, "Xây thói quen tập luyện");
    }

    #[test]
    fn keeps_workout_details_and_guidance_scope() {
        let data = repo::journey_data(&seeded()).expect("journey data");
        let today = &data.weeks[1].days[0];
        let session = today.workout.as_ref().expect("Monday session");
        assert_eq!(session.id, "upper-body-2026-12-14");
        assert_eq!(session.duration, 15);
        assert_eq!(session.status.as_deref(), Some("shortened"));
        assert_eq!(session.exercises.len(), 3);
        assert_eq!(session.exercises[0].name, "Bodyweight Squat");

        let stretch = data.guides.iter().find(|item| item.id == "stretch").expect("stretch guide");
        assert_eq!(stretch.priority, Priority::Important);
        assert_eq!(stretch.applicability, Applicability::AfterSession);
        assert_eq!(stretch.phase_sequences.as_deref(), Some(&[2, 3, 4][..]));
        assert_eq!(stretch.source.as_ref().map(|source| source.name.as_str()), Some("[Tên nguồn]"));

        let longday = data.guides.iter().find(|item| item.id == "longday").expect("longday guide");
        assert_eq!(longday.day_offset, Some(-1));
    }

    #[test]
    fn seeds_context_and_versions() {
        let connection = seeded();
        let training = repo::context_items(&connection, Some("training")).expect("training context");
        assert_eq!(training.len(), 4);
        assert_eq!(training[2].origin, ContextOrigin::AiConfirmed);

        let habits = repo::context_items(&connection, Some("habits")).expect("habit context");
        assert_eq!(habits[0].updated_at.as_deref(), Some("Xác nhận hôm nay"));

        let versions = repo::plan_versions(&connection).expect("versions");
        assert_eq!(versions.len(), 4);
        assert_eq!(versions[0].id, "v4");
        assert_eq!(versions[0].active, Some(true));
    }

    #[test]
    fn opens_a_file_database_and_reuses_it() {
        let dir = std::env::temp_dir().join(format!("kinetiq-test-{}", std::process::id()));
        std::fs::create_dir_all(&dir).expect("temp dir");
        let path = dir.join("kinetiq.db");
        let _ = std::fs::remove_file(&path);

        {
            let connection = db::open_at(&path).expect("open file database");
            assert!(repo::journey_data(&connection).unwrap().weeks.is_empty());
            seed::seed_if_empty(&connection).unwrap();
            let data = repo::journey_data(&connection).expect("journey data");
            assert_eq!(data.weeks.len(), 4);
        }

        // Reopening keeps the seeded rows instead of duplicating them.
        let connection = db::open_at(&path).expect("reopen file database");
        let data = repo::journey_data(&connection).expect("journey data");
        assert_eq!(data.weeks.len(), 4);
        assert_eq!(data.guides.len(), 7);

        drop(connection);
        std::fs::remove_dir_all(&dir).expect("clean temp dir");
    }

    #[test]
    fn does_not_reseed_an_existing_database() {
        let connection = seeded();
        seed::seed_if_empty(&connection).expect("second seed is a no-op");
        let data = repo::journey_data(&connection).expect("journey data");
        assert_eq!(data.weeks.len(), 4);
    }

    #[test]
    fn language_follows_context_and_does_not_rewrite_content() {
        use crate::models::Language;
        let db = seeded();
        assert_eq!(repo::generation_language(&db).unwrap(), Language::Vi);
        repo::set_preferred_language(&db, Language::En).unwrap();
        let plan = repo::plan_data(&db).unwrap();
        assert_eq!(plan.context.preferred_language, Language::En);
        assert_eq!(plan.guides[0].content_language, "vi");
        repo::clear_context_items(&db).unwrap();
        assert_eq!(repo::generation_language(&db).unwrap(), Language::Vi);
        assert!(serde_json::from_str::<Language>(r#""invalid""#).is_err());
    }

    #[test]
    fn upserts_and_clears_context_items() {
        let connection = seeded();
        let saved = repo::save_context_item(
            &connection,
            &ContextItemInput {
                id: "dinner_time".into(),
                group: "habits".into(),
                label: "Giờ ăn tối".into(),
                value: "Thường khoảng 21:00".into(),
                origin: ContextOrigin::Declared,
                updated_at: Some("Hôm nay".into()),
            },
        )
        .expect("save context item");
        assert_eq!(saved.value, "Thường khoảng 21:00");

        let habits = repo::context_items(&connection, Some("habits")).expect("habit context");
        assert_eq!(habits.len(), 2, "the upsert updates in place instead of appending");
        assert_eq!(habits[0].value, "Thường khoảng 21:00");

        assert_eq!(repo::clear_context_items(&connection).expect("clear"), 6);
        assert!(repo::context_items(&connection, None).expect("context").is_empty());
    }
}
