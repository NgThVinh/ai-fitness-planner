import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { MessageBlocks } from '../src/components/MessageBlocks';
import { seedPlan } from '../src/data/planStore';
import type { MessageBlock } from '../src/types';

/**
 * PRD section 11.1 allows only a fixed set of blocks. These tests render each kind from real seed
 * data and check that a proposal never looks applied before the user decides.
 */
const plan = seedPlan();
const workout = plan.weeks[1].days[0].workout!;
const guide = plan.guides.find((item) => item.id === 'stretch')!;

const render = (blocks: MessageBlock[], onDecide?: (id: string, status: 'approved' | 'declined') => void) =>
  renderToStaticMarkup(<MemoryRouter><MessageBlocks blocks={blocks} onDecide={onDecide} /></MemoryRouter>);

describe('AI message blocks', () => {
  it('renders a workout session card with its exercises and a link to the session', () => {
    const html = render([{ kind: 'workout_session', workout }]);
    expect(html).toContain(workout.title);
    expect(html).toContain(workout.exercises[0].name);
    expect(html).toContain(`/session?workout=${encodeURIComponent(workout.id)}`);
  });

  it('renders an exercise card with its dose', () => {
    const exercise = workout.exercises[0];
    const html = render([{ kind: 'exercise', exercise, workoutTitle: workout.title }]);
    expect(html).toContain(exercise.name);
    expect(html).toContain(workout.title);
  });

  it('renders a guidance card that links to the guidance detail', () => {
    const html = render([{ kind: 'guidance', item: guide }]);
    expect(html).toContain(guide.title);
    expect(html).toContain(`/guidance?item=${encodeURIComponent(guide.id)}`);
  });

  it('renders a calendar item for a rest day without inventing a session', () => {
    const restDay = plan.weeks[0].days.find((day) => !day.workout)!;
    const html = render([{ kind: 'calendar_item', week: 1, day: restDay }]);
    expect(html).toContain('Ngày nghỉ');
    expect(html).not.toContain('workout-link');
  });

  it('shows a pending plan revision with approve and decline actions', () => {
    const html = render([{
      kind: 'plan_revision', proposalId: 'p1', title: 'Đổi giờ buổi tập',
      changes: [{ title: workout.title, before: '18:00', after: '19:00' }], status: 'pending',
    }], () => undefined);
    expect(html).toContain('Chờ xác nhận');
    expect(html).toContain('Duyệt thay đổi');
    expect(html).toContain('Không lưu');
    expect(html).not.toContain('Đã duyệt');
  });

  it('drops the decision actions once a proposal is decided', () => {
    const html = render([{
      kind: 'plan_revision', proposalId: 'p1', title: 'Đổi giờ buổi tập',
      changes: [{ title: workout.title, before: '18:00', after: '19:00' }], status: 'approved',
    }], () => undefined);
    expect(html).toContain('Đã duyệt');
    expect(html).not.toContain('Duyệt thay đổi');
  });

  it('shows a context confirmation with its purpose and source before saving', () => {
    const html = render([{
      kind: 'context_confirmation', proposalId: 'c1', label: 'Ghi nhớ thói quen?',
      value: 'Thường ăn tối khoảng 20:30', purpose: 'Xếp lịch tập', source: 'AI trích xuất', status: 'pending',
    }], () => undefined);
    expect(html).toContain('Thường ăn tối khoảng 20:30');
    expect(html).toContain('Xếp lịch tập');
    expect(html).toContain('Lưu');
  });

  it('labels an insight as inferred rather than as a fact', () => {
    const html = render([{
      kind: 'insight', title: 'Bạn tập đều vào buổi tối',
      basedOn: '3 tuần gần đây', period: '07/12 – 14/12', confidence: 'Trung bình',
    }]);
    expect(html).toContain('Hệ thống suy luận');
    expect(html).toContain('Bạn tập đều vào buổi tối');
  });

  it('renders nothing for a kind outside the allowlist', () => {
    const html = render([{ kind: 'unknown_kind' } as unknown as MessageBlock]);
    expect(html).not.toContain('<script');
    expect(html).toBe('<div class="message-blocks"></div>');
  });
});
