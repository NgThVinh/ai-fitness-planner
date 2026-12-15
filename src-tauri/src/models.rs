//! Domain types shared with the frontend.
//!
//! These mirror the TypeScript interfaces in `src/mockData.ts` one-to-one so that
//! `tauri-specta` can export them to `src/bindings.ts`. Field names are camelCase on the
//! wire because the UI reads them directly.
//!
//! Optional fields carry `#[specta(optional)]` plus `skip_serializing_if`, so the JSON
//! omits them instead of sending `null`. That matches the `field?: T` shape the UI already
//! uses and keeps the frontend free of null-normalizing.

use serde::{Deserialize, Serialize};
use specta::Type;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
pub enum Priority {
    #[serde(rename = "important")]
    Important,
    #[serde(rename = "recommended")]
    Recommended,
    #[serde(rename = "optional")]
    Optional,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "snake_case")]
pub enum Applicability {
    Daily,
    BeforeSession,
    AfterSession,
    RestDay,
    Conditional,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
pub enum ContextOrigin {
    #[serde(rename = "declared")]
    Declared,
    #[serde(rename = "ai_confirmed")]
    AiConfirmed,
    #[serde(rename = "inferred")]
    Inferred,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct Exercise {
    pub id: String,
    pub name: String,
    #[specta(optional)]
    #[serde(skip_serializing_if = "Option::is_none")]
    pub dose: Option<String>,
    #[specta(optional)]
    #[serde(skip_serializing_if = "Option::is_none")]
    pub sets: Option<u32>,
    #[specta(optional)]
    #[serde(skip_serializing_if = "Option::is_none")]
    pub repetitions: Option<u32>,
    #[specta(optional)]
    #[serde(skip_serializing_if = "Option::is_none")]
    pub duration_seconds: Option<u32>,
    #[specta(optional)]
    #[serde(skip_serializing_if = "Option::is_none")]
    pub per_side: Option<bool>,
    #[specta(optional)]
    #[serde(skip_serializing_if = "Option::is_none")]
    pub note: Option<String>,
    #[specta(optional)]
    #[serde(skip_serializing_if = "Option::is_none")]
    pub description: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct Workout {
    pub content_language: String,
    pub demo: bool,
    pub id: String,
    pub weekday: u8,
    pub date: String,
    pub title: String,
    pub time: String,
    pub duration: u32,
    pub location: String,
    #[specta(optional)]
    #[serde(skip_serializing_if = "Option::is_none")]
    pub status: Option<String>,
    #[specta(optional)]
    #[serde(skip_serializing_if = "Option::is_none")]
    pub summary: Option<String>,
    pub exercises: Vec<Exercise>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct GuidanceSource {
    pub name: String,
    pub url: String,
    pub retrieved_at: String,
    pub review_status: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct GuidanceItem {
    pub content_language: String,
    pub demo: bool,
    pub id: String,
    pub category: String,
    pub title: String,
    pub scope: String,
    pub timing: String,
    pub priority: Priority,
    pub applicability: Applicability,
    #[specta(optional)]
    #[serde(skip_serializing_if = "Option::is_none")]
    pub phase_sequences: Option<Vec<u32>>,
    #[specta(optional)]
    #[serde(skip_serializing_if = "Option::is_none")]
    pub day_offset: Option<i32>,
    #[specta(optional)]
    #[serde(skip_serializing_if = "Option::is_none")]
    pub description: Option<String>,
    #[specta(optional)]
    #[serde(skip_serializing_if = "Option::is_none")]
    pub phase: Option<String>,
    #[specta(optional)]
    #[serde(skip_serializing_if = "Option::is_none")]
    pub source: Option<GuidanceSource>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct JourneyDay {
    pub weekday: u8,
    pub date: String,
    pub day_number: u32,
    #[specta(optional)]
    #[serde(skip_serializing_if = "Option::is_none")]
    pub workout: Option<Workout>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct JourneyWeek {
    pub content_language: String,
    pub demo: bool,
    pub week: u32,
    pub phase: String,
    pub phase_sequence: u32,
    pub days: Vec<JourneyDay>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct ContextItem {
    pub id: String,
    pub label: String,
    pub value: String,
    pub origin: ContextOrigin,
    #[specta(optional)]
    #[serde(skip_serializing_if = "Option::is_none")]
    pub updated_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct JourneyVersion {
    pub content_language: String,
    pub demo: bool,
    pub id: String,
    pub period: String,
    pub status: String,
    pub title: String,
    pub by: String,
    #[specta(optional)]
    #[serde(skip_serializing_if = "Option::is_none")]
    pub active: Option<bool>,
}

/// Everything the Home view model needs from storage. Presentation copy, quick actions and
/// guidance time windows stay in the frontend: they are UI policy, not domain data.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct JourneyData {
    pub weeks: Vec<JourneyWeek>,
    pub guides: Vec<GuidanceItem>,
    pub goal: String,
    pub active_version: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct ContextItemInput {
    pub id: String,
    pub group: String,
    pub label: String,
    pub value: String,
    pub origin: ContextOrigin,
    #[specta(optional)]
    #[serde(skip_serializing_if = "Option::is_none")]
    pub updated_at: Option<String>,
}

/// BCP 47 tags currently supported by the generation provider (bundled fixtures).
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "lowercase")]
pub enum Language {
    #[default]
    Vi,
    En,
}

/// Stored context split into the two groups the Profile screen renders.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct ContextGroups {
    pub preferred_language: Language,
    pub training: Vec<ContextItem>,
    pub habits: Vec<ContextItem>,
}

/// Everything the UI reads from storage in one round trip: the active plan, its guidance,
/// the version history and the user's context.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct PlanData {
    pub weeks: Vec<JourneyWeek>,
    pub guides: Vec<GuidanceItem>,
    pub goal: String,
    pub active_version: String,
    pub versions: Vec<JourneyVersion>,
    pub context: ContextGroups,
}

/// Errors a command can return. Serialized as a tagged object so the frontend can branch on
/// `kind` instead of matching message strings.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(tag = "kind", content = "message", rename_all = "camelCase")]
pub enum AppError {
    /// The database file could not be opened, migrated or seeded.
    Storage(String),
    /// A query failed while reading or writing rows.
    Query(String),
    /// The shared connection mutex was poisoned by a panicking command.
    Locked(String),
}

impl std::fmt::Display for AppError {
    fn fmt(&self, formatter: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            AppError::Storage(message) | AppError::Query(message) | AppError::Locked(message) => {
                formatter.write_str(message)
            }
        }
    }
}

impl std::error::Error for AppError {}
