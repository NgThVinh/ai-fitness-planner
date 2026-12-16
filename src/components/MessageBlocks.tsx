import { useLocale } from '../i18n';
import { formatFor } from '../i18n/formatters';
import { Link } from 'react-router-dom';
import { Check, Clock, MapPin, Spark } from 'iconoir-react';
import type {
  CalendarItemBlock, ContextConfirmationBlock, ExerciseBlock, GuidanceBlock, InsightBlock,
  MessageBlock, PlanRevisionBlock, ProposalStatus, WorkoutSessionBlock,
} from '../types';
import { GlassCard, PrimaryButton, SecondaryButton, StatusPill } from './Layout';
import { ExerciseRows } from './WorkoutComponents';

/**
 * Renders the AI's structured blocks. PRD section 11.1 allows only these kinds, so the switch is
 * exhaustive and unknown kinds render nothing rather than raw markup.
 */
export function MessageBlocks({ blocks, onDecide }: {
  blocks: MessageBlock[];
  onDecide?: (proposalId: string, status: Exclude<ProposalStatus, 'pending'>) => void;
}) {
  return <div className="message-blocks">{blocks.map((block, index) => (
    <BlockView key={`${block.kind}-${index}`} block={block} onDecide={onDecide} />
  ))}</div>;
}

function BlockView({ block, onDecide }: {
  block: MessageBlock;
  onDecide?: (proposalId: string, status: Exclude<ProposalStatus, 'pending'>) => void;
}) {
  switch (block.kind) {
    case 'workout_session': return <WorkoutSessionCard block={block} />;
    case 'exercise': return <ExerciseCard block={block} />;
    case 'guidance': return <GuidanceCard block={block} />;
    case 'calendar_item': return <CalendarItemCard block={block} />;
    case 'plan_revision': return <PlanRevisionCard block={block} onDecide={onDecide} />;
    case 'context_confirmation': return <ContextConfirmationCard block={block} onDecide={onDecide} />;
    case 'insight': return <InsightCard block={block} />;
    default: return null;
  }
}

function WorkoutSessionCard({ block }: { block: WorkoutSessionBlock }) {
  const { t, language } = useLocale();
  const fmt = formatFor(language);
  const { workout } = block;
  return (
    <GlassCard className="message-block workout-card">
      <div className="workout-card-top">
        <div>
          <div className="eyebrow">{fmt.weekday(workout.weekday)} · {fmt.date(workout.date)}</div>
          <h2 lang={workout.contentLanguage}>{workout.title}</h2>
        </div>
        {workout.status ? <StatusPill tone="warning">{fmt.label(workout.status)}</StatusPill> : null}
      </div>
      <div className="workout-meta-row">
        <span><Clock width={15} height={15} aria-hidden="true" />{workout.time} · {fmt.minutes(workout.duration)}</span>
        <span><MapPin width={15} height={15} aria-hidden="true" />{fmt.label(workout.location)}</span>
      </div>
      {workout.summary ? <p className="workout-summary" lang={workout.contentLanguage}>{workout.summary}</p> : null}
      <ExerciseRows exercises={workout.exercises} compact />
      <Link className="inline-link" to={`/session?workout=${encodeURIComponent(workout.id)}`}>{t('view')}</Link>
    </GlassCard>
  );
}

function ExerciseCard({ block }: { block: ExerciseBlock }) {
  const { language } = useLocale();
  const fmt = formatFor(language);
  return (
    <GlassCard className="message-block exercise-info-card">
      {block.workoutTitle ? <p className="eyebrow">{block.workoutTitle}</p> : null}
      <strong>{block.exercise.name}</strong>
      <span className="exercise-dose">{fmt.dose(block.exercise)}</span>
      {block.exercise.note ? <p className="body-copy">{block.exercise.note}</p> : null}
    </GlassCard>
  );
}

function GuidanceCard({ block }: { block: GuidanceBlock }) {
  const { language } = useLocale();
  const fmt = formatFor(language);
  const { item } = block;
  return (
    <Link to={`/guidance?item=${encodeURIComponent(item.id)}`} className="glass-card pad-md message-block guidance-card">
      <span className="eyebrow">{fmt.label(item.category)} · {item.timing}</span>
      <strong lang={item.contentLanguage}>{item.title}</strong>
      <span className="muted small">{item.scope}</span>
    </Link>
  );
}

function CalendarItemCard({ block }: { block: CalendarItemBlock }) {
  const { t, language } = useLocale();
  const fmt = formatFor(language);
  const { day } = block;
  return (
    <Link to={`/journey?week=${block.week}&day=0`} className="glass-card pad-md message-block calendar-item-card">
      <span className="day-bubble">{fmt.weekday(day.weekday)}</span>
      <span className="guidance-copy">
        <strong>{day.workout?.title ?? t('rest')}</strong>
        <span>{day.workout ? `${day.workout.time} · ${fmt.minutes(day.workout.duration)}` : fmt.day(day)}</span>
      </span>
    </Link>
  );
}

function PlanRevisionCard({ block, onDecide }: {
  block: PlanRevisionBlock;
  onDecide?: (proposalId: string, status: Exclude<ProposalStatus, 'pending'>) => void;
}) {
  const { t } = useLocale();
  return (
    <GlassCard className="message-block proposal-changes-card">
      <div className="section-heading">
        <h2>{block.title}</h2>
        <StatusPill tone={block.status === 'pending' ? 'warning' : block.status === 'approved' ? 'primary' : 'neutral'}>
          {t(`concierge:${block.status}`)}
        </StatusPill>
      </div>
      {block.changes.map((change) => (
        <div className="change-block" key={change.title}>
          <strong>{change.title}</strong>
          <div className="before-after">
            <div><span>{t('before')}</span><p>{change.before}</p></div>
            <div><span>{t('after')}</span><p>{change.after}</p></div>
          </div>
        </div>
      ))}
      {block.reason ? <p className="muted small">{t('reason')} {block.reason}</p> : null}
      {block.status === 'pending' && onDecide ? (
        <div className="inline-actions">
          <SecondaryButton onClick={() => onDecide(block.proposalId, 'declined')}>{t('concierge:decline')}</SecondaryButton>
          <PrimaryButton onClick={() => onDecide(block.proposalId, 'approved')}>{t('concierge:approve')}</PrimaryButton>
        </div>
      ) : null}
    </GlassCard>
  );
}

function ContextConfirmationCard({ block, onDecide }: {
  block: ContextConfirmationBlock;
  onDecide?: (proposalId: string, status: Exclude<ProposalStatus, 'pending'>) => void;
}) {
  const { t } = useLocale();
  return (
    <GlassCard className="message-block memory-prompt-card">
      <div className="memory-title"><Spark width={17} height={17} aria-hidden="true" /><strong>{block.label}</strong></div>
      <p>{block.value}</p>
      <div className="memory-meta">
        <span>{t('concierge:purpose')}</span><strong>{block.purpose}</strong>
        <span>{t('concierge:source')}</span><strong>{block.source}</strong>
      </div>
      {block.status === 'pending' && onDecide ? (
        <div className="memory-actions">
          <SecondaryButton onClick={() => onDecide(block.proposalId, 'declined')}>{t('concierge:decline')}</SecondaryButton>
          <PrimaryButton onClick={() => onDecide(block.proposalId, 'approved')}>{t('save')}</PrimaryButton>
        </div>
      ) : (
        <div className="saved-note"><Check width={15} height={15} aria-hidden="true" />{t(`concierge:${block.status}`)}</div>
      )}
    </GlassCard>
  );
}

function InsightCard({ block }: { block: InsightBlock }) {
  const { t } = useLocale();
  return (
    <GlassCard className="message-block insight-card">
      <StatusPill>{t('inferred')}</StatusPill>
      <h3>{block.title}</h3>
      <div className="data-row"><div className="data-row-copy"><span>{t('profile:basis')}</span><strong>{block.basedOn}</strong></div></div>
      <div className="data-row"><div className="data-row-copy"><span>{t('profile:period')}</span><strong>{block.period}</strong></div></div>
      <div className="data-row"><div className="data-row-copy"><span>{t('profile:confidence')}</span><strong>{block.confidence}</strong></div></div>
    </GlassCard>
  );
}
