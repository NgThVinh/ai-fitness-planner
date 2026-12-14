import { Clock, MapPin } from 'iconoir-react';
import type { Exercise, Workout } from '../mockData';
import { Link } from 'react-router-dom';
import { GlassCard, StatusPill } from './Layout';

export function ExerciseRows({ exercises, compact = false }: { exercises: Exercise[]; compact?: boolean }) {
  return (
    <div className={`exercise-list ${compact ? 'compact' : ''}`}>
      {exercises.map((exercise, index) => (
        <div className="exercise-row" key={`${exercise.id}-${index}`}>
          <div className="exercise-index">{index + 1}</div>
          <div className="exercise-copy">
            <strong>{exercise.name}</strong>
            {exercise.note && !compact ? <span>{exercise.note}</span> : null}
          </div>
          <span className="exercise-dose">{exercise.dose}</span>
        </div>
      ))}
    </div>
  );
}

export function WorkoutSummaryCard({ workout, featured = false }: { workout: Workout; featured?: boolean }) {
  const content = (
    <>
      <div className="workout-card-top">
        <div>
          <div className="eyebrow">{workout.weekday} · {workout.date}</div>
          <h2>{workout.title}</h2>
        </div>
        {workout.status ? <StatusPill tone="warning">{workout.status}</StatusPill> : null}
      </div>
      <div className="workout-meta-row">
        <span><Clock width={15} height={15} />{workout.time} · {workout.duration} phút</span>
        <span><MapPin width={15} height={15} />{workout.location}</span>
      </div>
      {workout.summary ? <p className="workout-summary">{workout.summary}</p> : null}
      <ExerciseRows exercises={workout.exercises} compact />
    </>
  );

  if (featured) return <div className="highlight-card workout-highlight">{content}</div>;
  return <GlassCard className="workout-card">{content}</GlassCard>;
}

export function WorkoutLinkCard({ workout }: { workout: Workout }) {
  return (
    <Link className="workout-link-card" to="/session">
      <div className="workout-link-day">{workout.weekday}</div>
      <div className="workout-link-copy"><strong>{workout.title}</strong><span>{workout.meta}</span></div>
      <span className="arrow-mark">›</span>
    </Link>
  );
}
