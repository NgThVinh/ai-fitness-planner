//! Thin Tauri commands. All SQL lives in `repo`; these only lock the shared connection.
//!
//! The commands are `async` so Tauri runs them on its async runtime rather than the main
//! thread, and the blocking SQLite work is handed to `spawn_blocking` so it never stalls
//! the runtime's worker threads either.

use std::sync::MutexGuard;

use rusqlite::Connection;
use tauri::State;

use crate::db::Db;
use crate::models::{AppError, ContextItem, ContextItemInput, JourneyData, JourneyVersion, Language, PlanData};
use crate::repo;

fn lock(connection: &std::sync::Mutex<Connection>) -> Result<MutexGuard<'_, Connection>, AppError> {
    connection
        .lock()
        .map_err(|_| AppError::Locked("Cơ sở dữ liệu đang bị khóa.".to_string()))
}

/// Run a blocking database closure on the blocking thread pool.
async fn blocking<T, F>(db: State<'_, Db>, work: F) -> Result<T, AppError>
where
    T: Send + 'static,
    F: FnOnce(&Connection) -> Result<T, AppError> + Send + 'static,
{
    let connection = db.0.clone();
    tauri::async_runtime::spawn_blocking(move || {
        let guard = lock(&connection)?;
        work(&guard)
    })
    .await
    .map_err(|error| AppError::Locked(format!("Tác vụ nền thất bại: {error}")))?
}

#[tauri::command]
pub async fn get_journey_data(state: State<'_, Db>) -> Result<JourneyData, AppError> {
    blocking(state, repo::journey_data).await
}

#[tauri::command]
pub async fn get_plan_data(state: State<'_, Db>) -> Result<PlanData, AppError> {
    blocking(state, repo::plan_data).await
}

#[tauri::command]
pub async fn get_context_items(
    state: State<'_, Db>,
    group: Option<String>,
) -> Result<Vec<ContextItem>, AppError> {
    blocking(state, move |connection| {
        repo::context_items(connection, group.as_deref())
    })
    .await
}

#[tauri::command]
pub async fn get_plan_versions(state: State<'_, Db>) -> Result<Vec<JourneyVersion>, AppError> {
    blocking(state, repo::plan_versions).await
}

#[tauri::command]
pub async fn save_context_item(
    state: State<'_, Db>,
    input: ContextItemInput,
) -> Result<ContextItem, AppError> {
    blocking(state, move |connection| {
        repo::save_context_item(connection, &input)
    })
    .await
}

#[tauri::command]
pub async fn clear_context_items(state: State<'_, Db>) -> Result<u32, AppError> {
    blocking(state, repo::clear_context_items).await
}

#[tauri::command]
pub async fn set_preferred_language(state: State<'_, Db>, language: Language) -> Result<Language, AppError> {
    blocking(state, move |connection| repo::set_preferred_language(connection, language)).await
}
