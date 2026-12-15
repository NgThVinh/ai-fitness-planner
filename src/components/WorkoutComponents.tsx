import { useLocale } from '../i18n';
import { formatFor } from '../i18n/formatters';
import { Clock, MapPin } from 'iconoir-react';
import type { Exercise, Workout } from '../types';
import { Link } from 'react-router-dom';
import { GlassCard, StatusPill } from './Layout';

export function ExerciseRows({ exercises, contentLanguage, compact = false }: { exercises: Exercise[]; contentLanguage?: string; compact?: boolean }) {
  const { language } = useLocale();
  const fmt = formatFor(language);
  return (
    <div className={`exercise-list ${compact ? 'compact' : ''}`}>
      {exercises.map((exercise, index) => (
        <div className="exercise-row" key={`${exercise.id}-${index}`}>
          <div className="exercise-index">{index + 1}</div>
          <div className="exercise-copy">
            <strong>{exercise.name}</strong>
            {exercise.note && !compact ? <span lang={contentLanguage}>{exercise.note}</span> : null}
          </div>
          <span className="exercise-dose">{fmt.dose(exercise)}</span>
        </div>
      ))}
    </div>
  );
}

export function WorkoutSummaryCard({ workout, featured = false }: { workout: Workout; featured?: boolean }) {
  const { language } = useLocale();
  const fmt = formatFor(language);
  const content = (
    <>
      <div className="workout-card-top">
        <div>
          <div className="eyebrow">{fmt.weekday(workout.weekday)} · {fmt.date(workout.date)}</div>
          <h2>{workout.title}</h2>
        </div>
        {workout.status ? <StatusPill tone="warning">{fmt.label(workout.status)}</StatusPill> : null}
      </div>
      <div className="workout-meta-row">
        <span><Clock width={15} height={15} />{workout.time} · {fmt.minutes(workout.duration)}</span>
        <span><MapPin width={15} height={15} />{fmt.label(workout.location)}</span>
      </div>
      {workout.summary ? <p className="workout-summary" lang={workout.contentLanguage}>{workout.summary}</p> : null}
      <ExerciseRows exercises={workout.exercises} compact />
    </>
  );

  if (featured) return <div className="highlight-card workout-highlight">{content}</div>;
  return <GlassCard className="workout-card">{content}</GlassCard>;
}

export function WorkoutLinkCard({ workout }: { workout: Workout }) {
  const { language } = useLocale();
  const fmt = formatFor(language);
  return (
    <Link className="workout-link-card" to="/session">
      <div className="workout-link-day">{fmt.weekday(workout.weekday)}</div>
      <div className="workout-link-copy"><strong>{workout.title}</strong><span>{fmt.meta(workout)}</span></div>
      <span className="arrow-mark">›</span>
    </Link>
  );
}
