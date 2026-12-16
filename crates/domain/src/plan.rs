//! Typed, version-owned planning content. No completion tracking is inferred.
use chrono::{DateTime, NaiveDate};
use serde::{Deserialize, Serialize};
use std::collections::HashSet;
use uuid::Uuid;

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Phase {
    pub id: Uuid,
    pub title: String,
    pub start_date: NaiveDate,
    pub end_date: NaiveDate,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case", deny_unknown_fields)]
pub enum Dose {
    Repetitions {
        sets: u16,
        repetitions: u16,
        per_side: bool,
    },
    Duration {
        sets: u16,
        seconds: u32,
    },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Exercise {
    pub id: Uuid,
    pub name: String,
    pub dose: Dose,
    pub instructions: String,
    #[serde(default)]
    pub sources: Vec<SourceReference>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ReviewStatus {
    WebUnreviewed,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct SourceReference {
    pub name: String,
    pub url: String,
    pub retrieved_at: i64,
    pub published_at: Option<NaiveDate>,
    pub review_status: ReviewStatus,
}

fn validate_sources(sources: &[SourceReference]) -> Result<(), &'static str> {
    if sources.len() > 10 {
        return Err("TOO_MANY_SOURCES");
    }
    for source in sources {
        let url = url::Url::parse(&source.url).map_err(|_| "INVALID_SOURCE_URL")?;
        if url.scheme() != "https"
            || url.host_str().is_none()
            || !url.username().is_empty()
            || url.password().is_some()
            || source.name.trim().is_empty()
            || DateTime::from_timestamp(source.retrieved_at, 0).is_none()
        {
            return Err("INVALID_SOURCE");
        }
    }
    Ok(())
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Session {
    pub id: Uuid,
    pub phase_id: Uuid,
    pub title: String,
    pub start: i64,
    pub duration_minutes: u32,
    pub location: String,
    pub rationale: String,
    pub safety_notes: String,
    pub exercises: Vec<Exercise>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Applicability {
    Daily,
    WorkoutDay,
    RestDay,
    BeforeSession,
    AfterSession,
    Conditional,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Guidance {
    pub id: Uuid,
    pub phase_id: Option<Uuid>,
    pub title: String,
    pub content: String,
    pub rationale: String,
    pub applicability: Applicability,
    pub effective_from: NaiveDate,
    pub effective_until: NaiveDate,
    #[serde(default)]
    pub sources: Vec<SourceReference>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct PlanContent {
    pub goal_version_id: Uuid,
    pub content_language: String,
    pub timezone: String,
    pub phases: Vec<Phase>,
    pub sessions: Vec<Session>,
    pub guidance: Vec<Guidance>,
}

impl PlanContent {
    pub fn validate(&self) -> Result<(), &'static str> {
        if self.goal_version_id.is_nil() {
            return Err("INVALID_GOAL_VERSION");
        }
        if !["vi", "en"].contains(&self.content_language.as_str()) {
            return Err("INVALID_LANGUAGE");
        }
        let timezone: chrono_tz::Tz = self.timezone.parse().map_err(|_| "INVALID_TIMEZONE")?;
        if self.phases.is_empty()
            || self.phases.len() > 104
            || self.sessions.len() > 1000
            || self.guidance.len() > 500
        {
            return Err("INVALID_PLAN_SIZE");
        }
        let mut ids = HashSet::new();
        let mut insert = |id: Uuid| {
            if id.is_nil() || !ids.insert(id) {
                Err("DUPLICATE_OR_INVALID_ID")
            } else {
                Ok(())
            }
        };
        for phase in &self.phases {
            insert(phase.id)?;
            if phase.title.trim().is_empty() || phase.start_date > phase.end_date {
                return Err("INVALID_PHASE");
            }
        }
        let mut intervals = vec![];
        for session in &self.sessions {
            insert(session.id)?;
            let phase = self
                .phases
                .iter()
                .find(|p| p.id == session.phase_id)
                .ok_or("CROSS_VERSION_PHASE")?;
            let date = DateTime::from_timestamp(session.start, 0)
                .ok_or("INVALID_START")?
                .with_timezone(&timezone)
                .date_naive();
            if date < phase.start_date || date > phase.end_date {
                return Err("SESSION_OUTSIDE_PHASE");
            }
            if session.duration_minutes == 0
                || session.duration_minutes > 1440
                || session.title.trim().is_empty()
                || session.exercises.is_empty()
                || session.exercises.len() > 100
            {
                return Err("INVALID_SESSION");
            }
            let end = session
                .start
                .checked_add(i64::from(session.duration_minutes) * 60)
                .ok_or("INVALID_END")?;
            intervals.push((session.start, end));
            for exercise in &session.exercises {
                validate_sources(&exercise.sources)?;
                insert(exercise.id)?;
                if exercise.name.trim().is_empty() {
                    return Err("INVALID_EXERCISE");
                }
                match exercise.dose {
                    Dose::Repetitions {
                        sets, repetitions, ..
                    } if sets == 0 || repetitions == 0 => return Err("INVALID_DOSE"),
                    Dose::Duration { sets, seconds } if sets == 0 || seconds == 0 => {
                        return Err("INVALID_DOSE");
                    }
                    _ => {}
                }
            }
        }
        intervals.sort_unstable();
        if intervals.windows(2).any(|pair| pair[0].1 > pair[1].0) {
            return Err("SCHEDULE_CONFLICT");
        }
        for guidance in &self.guidance {
            validate_sources(&guidance.sources)?;
            insert(guidance.id)?;
            if guidance
                .phase_id
                .is_some_and(|id| !self.phases.iter().any(|p| p.id == id))
            {
                return Err("CROSS_VERSION_PHASE");
            }
            if guidance.title.trim().is_empty()
                || guidance.content.trim().is_empty()
                || guidance.effective_from > guidance.effective_until
            {
                return Err("INVALID_GUIDANCE");
            }
        }
        Ok(())
    }
}
