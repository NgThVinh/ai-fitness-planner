/**
 * Mock data extracted and consolidated from the exported *.dc.html artboards.
 * UI components consume these typed objects instead of embedding sample content.
 */
import { createHomeViewModel } from './models/home';
import type { HomeSource } from './models/home';
import { getScheduleDays } from './models/journey';

export type Priority = 'Quan trọng' | 'Khuyến nghị' | 'Tùy chọn';
export type ContextOrigin = 'Bạn khai báo' | 'AI · đã xác nhận' | 'Hệ thống suy luận';

export interface Exercise {
  id: string;
  name: string;
  dose: string;
  note?: string;
  description?: string;
}

export interface Workout {
  id: string;
  weekday: string;
  date: string;
  title: string;
  time: string;
  duration: number;
  location: string;
  meta: string;
  status?: string;
  summary?: string;
  exercises: Exercise[];
}

export interface GuidanceItem {
  id: string;
  category: string;
  title: string;
  scope: string;
  timing: string;
  priority: Priority;
  applicability: 'daily' | 'before_session' | 'after_session' | 'rest_day' | 'conditional';
  phaseSequences?: number[];
  dayOffset?: -1;
  description?: string;
  phase?: string;
  source?: {
    name: string;
    url: string;
    retrievedAt: string;
    reviewStatus: string;
  };
}

export interface JourneyDay {
  weekday: string;
  weekdayLong: string;
  date: string;
  dayNumber: number;
  workout?: Workout;
}

export interface JourneyWeek {
  week: number;
  range: string;
  phase: string;
  phaseSequence: number;
  days: JourneyDay[];
}

export interface ContextItem {
  label: string;
  value: string;
  origin: ContextOrigin;
  updatedAt?: string;
}

export interface JourneyVersion {
  id: string;
  period: string;
  status: string;
  title: string;
  by: string;
  active?: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  time: string;
  variant?: 'normal' | 'system';
}

const upperBody: Exercise[] = [
  { id: 'squat', name: 'Bodyweight Squat', dose: '2 × 12', note: 'Giữ lưng trung lập, gối hướng theo mũi chân.' },
  { id: 'incline-push-up', name: 'Incline Push-up', dose: '2 × 10', note: 'Dùng bàn hoặc ghế chắc chắn.' },
  { id: 'plank', name: 'Plank', dose: '2 × 30 giây', note: 'Có thể chống gối nếu cần.' },
];

const lowerBody: Exercise[] = [
  { id: 'squat', name: 'Bodyweight Squat', dose: '3 × 12' },
  { id: 'glute-bridge', name: 'Glute Bridge', dose: '3 × 12' },
  { id: 'reverse-lunge', name: 'Reverse Lunge', dose: '2 × 10/bên' },
  { id: 'dead-bug', name: 'Dead Bug', dose: '3 × 8/bên' },
];

const lightFullBody: Exercise[] = [
  { id: 'squat', name: 'Bodyweight Squat', dose: '3 × 12' },
  { id: 'incline-push-up', name: 'Incline Push-up', dose: '3 × 10' },
  { id: 'glute-bridge', name: 'Glute Bridge', dose: '3 × 12' },
  { id: 'plank', name: 'Plank', dose: '3 × 30 giây' },
];

export const appCopy = {
  appName: 'KINETIQ',
  goal: 'Xây thói quen tập luyện',
  goalSummary: 'Tập 3 buổi mỗi tuần trong 4 tuần, mới tập, ở nhà, mỗi buổi 20–30 phút.',
  currentDate: 'Thứ Hai, 14/12 · Ngày tập',
  activePhase: 'Giai đoạn 2 · Ổn định nhịp tập',
  phaseRange: '14–20/12',
  workoutDays: '3 buổi/tuần',
  workoutDuration: '20–30 phút/buổi',
  planLength: '4 tuần',
  dinnerTime: '20:30',
  sleepTime: '00:00–06:30',
};

export const todayWorkout: Workout = {
  id: 'upper-body-2026-12-14',
  weekday: 'T2',
  date: '14/12',
  title: 'Upper Body',
  time: '18:00',
  duration: 15,
  location: 'Tại nhà',
  meta: '18:00 · 15 phút · Tại nhà',
  status: 'Đã rút ngắn',
  summary: 'Làm quen các chuyển động cơ bản thân trên và core, ưu tiên giữ đúng tư thế hơn số lần.',
  exercises: upperBody,
};

export const workoutCatalog: Workout[] = [
  todayWorkout,
  {
    id: 'lower-body-2026-12-16', weekday: 'T4', date: '16/12', title: 'Lower Body & Core',
    time: '18:00', duration: 25, location: 'Tại nhà', meta: '18:00 · 25 phút · Tại nhà',
    summary: 'Tập trung vào squat, hông và core.', exercises: lowerBody,
  },
  {
    id: 'light-full-body-2026-12-18', weekday: 'T6', date: '18/12', title: 'Toàn thân nhẹ',
    time: '18:00', duration: 30, location: 'Tại nhà', meta: '18:00 · 30 phút · Tại nhà',
    exercises: lightFullBody,
  },
];

export const guidanceItems: GuidanceItem[] = [
  {
    id: 'snack', category: 'Dinh dưỡng', title: 'Bữa phụ nhẹ 1–2 giờ trước buổi tập',
    scope: 'Ngày tập · trước buổi', timing: 'Trước buổi', priority: 'Khuyến nghị',
    applicability: 'before_session',
    description: 'Chọn bữa phụ nhẹ, dễ tiêu hóa và phù hợp với khẩu vị của bạn.',
  },
  {
    id: 'stretch', category: 'Phục hồi', title: 'Giãn cơ 5 phút sau buổi tập',
    scope: 'Ngày tập · sau buổi · giai đoạn 2–4', timing: 'Sau buổi', priority: 'Quan trọng',
    applicability: 'after_session', phaseSequences: [2, 3, 4],
    description: 'Sau mỗi buổi tập, dành khoảng 5 phút giãn nhẹ các nhóm cơ vừa dùng: vai, ngực, đùi trước và đùi sau. Giữ mỗi động tác 20–30 giây, thở đều, không ép đến mức đau.',
    phase: 'Giai đoạn 2–4 · 14/12 – 3/1',
    source: { name: '[Tên nguồn]', url: 'https://example.com', retrievedAt: '6/12/2026', reviewStatus: 'Từ tìm kiếm web, chưa được review nội bộ.' },
  },
  {
    id: 'water', category: 'Nước', title: 'Uống nước rải đều trong ngày',
    scope: 'Mỗi ngày · cả lộ trình', timing: 'Cả ngày', priority: 'Khuyến nghị',
    applicability: 'daily',
    description: 'Uống nước rải đều trong ngày, điều chỉnh theo nhu cầu và điều kiện vận động.',
  },
  {
    id: 'sleep', category: 'Ngủ', title: 'Giữ giờ ngủ ổn định, khoảng 00:00–06:30',
    scope: 'Mỗi ngày · cả lộ trình', timing: 'Buổi tối', priority: 'Khuyến nghị',
    applicability: 'daily',
    description: 'Duy trì giờ ngủ ổn định để hỗ trợ việc hình thành thói quen tập luyện.',
  },
  {
    id: 'walk', category: 'Vận động nhẹ', title: 'Đi bộ nhẹ 10–15 phút',
    scope: 'Ngày nghỉ · cả lộ trình', timing: 'Ngày nghỉ', priority: 'Tùy chọn',
    applicability: 'rest_day',
    description: 'Đi bộ nhẹ nếu thấy phù hợp; đây là gợi ý, không phải yêu cầu bắt buộc.',
  },
  {
    id: 'longday', category: 'Ngủ', title: 'Ngủ đủ trước các buổi tập dài hơn',
    scope: 'Giai đoạn 3 · 21–27/12', timing: 'Tối hôm trước', priority: 'Khuyến nghị',
    applicability: 'before_session', phaseSequences: [3], dayOffset: -1,
    description: 'Lưu ý này áp dụng vào tối trước các buổi tập dài hơn trong giai đoạn 3.',
  },
  {
    id: 'tired', category: 'Phục hồi', title: 'Khi mệt hoặc khó chịu: giảm cường độ và hỏi Concierge',
    scope: 'Khi cần · cả lộ trình', timing: 'Khi cần', priority: 'Quan trọng',
    applicability: 'conditional',
    description: 'Concierge không chẩn đoán; hãy gặp chuyên gia nếu đau kéo dài.',
  },
];

const makeDay = (_week: number, weekday: string, weekdayLong: string, date: string, dayNumber: number, workout?: Workout): JourneyDay => ({
  weekday, weekdayLong, date, dayNumber, workout,
});

export const journeyWeeks: JourneyWeek[] = [
  {
    week: 1, range: '7–13/12', phase: 'Giai đoạn 1 · Làm quen chuyển động', phaseSequence: 1,
    days: [
      makeDay(1, 'T2', 'Thứ Hai', '7/12', 7, { ...workoutCatalog[0], id: 'week1-upper', date: '7/12', duration: 25, status: undefined, meta: '18:00 · 25 phút · Tại nhà', exercises: upperBody }),
      makeDay(1, 'T3', 'Thứ Ba', '8/12', 8),
      makeDay(1, 'T4', 'Thứ Tư', '9/12', 9, { ...workoutCatalog[1], id: 'week1-lower', date: '9/12', duration: 20, meta: '18:00 · 20 phút · Tại nhà' }),
      makeDay(1, 'T5', 'Thứ Năm', '10/12', 10),
      makeDay(1, 'T6', 'Thứ Sáu', '11/12', 11),
      makeDay(1, 'T7', 'Thứ Bảy', '12/12', 12, { ...workoutCatalog[2], id: 'week1-full', date: '12/12', weekday: 'T7', time: '09:00', duration: 25, meta: '09:00 · 25 phút · dời từ T6' }),
      makeDay(1, 'CN', 'Chủ nhật', '13/12', 13),
    ],
  },
  {
    week: 2, range: '14–20/12', phase: 'Giai đoạn 2 · Ổn định nhịp tập', phaseSequence: 2,
    days: [
      makeDay(2, 'T2', 'Thứ Hai', '14/12', 14, todayWorkout),
      makeDay(2, 'T3', 'Thứ Ba', '15/12', 15),
      makeDay(2, 'T4', 'Thứ Tư', '16/12', 16, workoutCatalog[1]),
      makeDay(2, 'T5', 'Thứ Năm', '17/12', 17),
      makeDay(2, 'T6', 'Thứ Sáu', '18/12', 18, workoutCatalog[2]),
      makeDay(2, 'T7', 'Thứ Bảy', '19/12', 19),
      makeDay(2, 'CN', 'Chủ nhật', '20/12', 20),
    ],
  },
  {
    week: 3, range: '21–27/12', phase: 'Giai đoạn 3 · Tăng nhẹ thời lượng', phaseSequence: 3,
    days: [
      makeDay(3, 'T2', 'Thứ Hai', '21/12', 21, { ...todayWorkout, id: 'week3-upper', date: '21/12', duration: 30, status: undefined, meta: '18:00 · 30 phút · Tại nhà' }),
      makeDay(3, 'T3', 'Thứ Ba', '22/12', 22),
      makeDay(3, 'T4', 'Thứ Tư', '23/12', 23, { ...workoutCatalog[1], id: 'week3-lower', date: '23/12', duration: 30, meta: '18:00 · 30 phút · Tại nhà' }),
      makeDay(3, 'T5', 'Thứ Năm', '24/12', 24),
      makeDay(3, 'T6', 'Thứ Sáu', '25/12', 25, { ...workoutCatalog[2], id: 'week3-full', date: '25/12', duration: 35, meta: '18:00 · 35 phút · Tại nhà' }),
      makeDay(3, 'T7', 'Thứ Bảy', '26/12', 26),
      makeDay(3, 'CN', 'Chủ nhật', '27/12', 27),
    ],
  },
  {
    week: 4, range: '28/12 – 3/1', phase: 'Giai đoạn 4 · Củng cố thói quen', phaseSequence: 4,
    days: [
      makeDay(4, 'T2', 'Thứ Hai', '28/12', 28, { ...todayWorkout, id: 'week4-upper', date: '28/12', duration: 30, status: undefined, meta: '18:00 · 30 phút · Tại nhà' }),
      makeDay(4, 'T3', 'Thứ Ba', '29/12', 29),
      makeDay(4, 'T4', 'Thứ Tư', '30/12', 30, { ...workoutCatalog[1], id: 'week4-lower', date: '30/12', duration: 30, meta: '18:00 · 30 phút · Tại nhà' }),
      makeDay(4, 'T5', 'Thứ Năm', '31/12', 31),
      makeDay(4, 'T6', 'Thứ Sáu', '1/1', 1, { ...workoutCatalog[2], id: 'week4-full', date: '1/1', duration: 35, meta: '18:00 · 35 phút · Tại nhà' }),
      makeDay(4, 'T7', 'Thứ Bảy', '2/1', 2),
      makeDay(4, 'CN', 'Chủ nhật', '3/1', 3),
    ],
  },
];

export const todayGuidance = [
  guidanceItems[0], guidanceItems[1], guidanceItems[2], guidanceItems[3],
];

export const guidanceGroupsByTime = [
  { name: 'Mỗi ngày', itemIds: ['water', 'sleep'], note: 'Áp dụng cả ngày tập và ngày nghỉ.' },
  { name: 'Ngày tập', itemIds: ['snack', 'stretch'], note: 'Đi kèm buổi tập trong chế độ Theo ngày; phạm vi áp dụng được ghi ở mỗi hướng dẫn.' },
  { name: 'Ngày nghỉ', itemIds: ['walk'], note: 'Chỉ là gợi ý, không bắt buộc.' },
  { name: 'Theo giai đoạn', itemIds: ['longday'], note: 'Bắt đầu áp dụng khi lộ trình sang giai đoạn 3.' },
  { name: 'Khi cần', itemIds: ['tired'], note: 'Concierge không chẩn đoán; hãy gặp chuyên gia nếu đau kéo dài.' },
];

export const guidanceGroupsByTopic = [
  { name: 'Dinh dưỡng', itemIds: ['snack'], note: 'Thông tin giáo dục tổng quát, không phải thực đơn.' },
  { name: 'Nước', itemIds: ['water'], note: '' },
  { name: 'Ngủ', itemIds: ['sleep', 'longday'], note: '' },
  { name: 'Phục hồi', itemIds: ['stretch', 'tired'], note: '' },
  { name: 'Vận động nhẹ', itemIds: ['walk'], note: '' },
];

export const phases = [
  { title: '1 · Làm quen chuyển động', meta: '7–13/12 · Đã qua theo lịch, không sửa được' },
  { title: '2 · Ổn định nhịp tập', meta: '14–20/12 · Đang diễn ra' },
  { title: '3 · Tăng nhẹ thời lượng', meta: '21–27/12 · Sắp tới' },
  { title: '4 · Củng cố thói quen', meta: '28/12–3/1 · Sắp tới' },
];

export const editableSessions = [
  { id: 'edit-mon', day: 'T2', time: '18:00', title: 'Upper Body', meta: '18:00 · 15 phút · 3 bài', changed: false, change: '' },
  { id: 'edit-wed', day: 'T4', time: '19:00', title: 'Lower Body & Core', meta: '19:00 · 25 phút · 4 bài', changed: true, change: 'Đã sửa: 18:00 → 19:00, mọi T4 từ 16/12' },
  { id: 'edit-fri', day: 'T6', time: '18:00', title: 'Toàn thân nhẹ', meta: '18:00 · 35 phút · 5 bài', changed: true, change: 'Đã sửa: thêm Glute Bridge, 30 → 35 phút' },
];

export const editableGuidance = guidanceItems.map(({ id, category, title, scope }) => ({ id, category, title, scope }));

export const profileTraining: ContextItem[] = [
  { label: 'Kinh nghiệm', value: 'Người mới bắt đầu', origin: 'Bạn khai báo' },
  { label: 'Thiết bị', value: 'Dây kháng lực · thảm tập', origin: 'Bạn khai báo' },
  { label: 'Thời gian rảnh', value: 'Tối T2–T6, sau 18:00', origin: 'AI · đã xác nhận' },
  { label: 'Không thích', value: 'Bài có động tác nhảy', origin: 'Bạn khai báo' },
];

export const profileHabits: ContextItem[] = [
  { label: 'Giờ ăn tối', value: 'Thường khoảng 20:30', origin: 'AI · đã xác nhận', updatedAt: 'Xác nhận hôm nay' },
  { label: 'Giờ ngủ', value: 'Khoảng 00:00 – 06:30', origin: 'Bạn khai báo', updatedAt: 'Cập nhật 23/11' },
];

export const profileTemporaryContext = {
  title: 'Đi công tác 16–18/12',
  description: 'Hiệu lực đến hết 18/12 · Liên quan tới 2 buổi tập',
};

export const profileInsight = {
  title: 'Bạn thường chọn khung giờ tối cho buổi tập',
  basedOn: '4 lần chọn hoặc đổi lịch',
  period: '7/12 – 14/12',
  confidence: 'Thấp — dữ liệu còn ít, chưa đủ để kết luận',
};

export const privacyPreferences = [
  'Dùng thói quen sinh hoạt để xếp lịch tập',
  'Dùng sở thích ăn uống cho gợi ý dinh dưỡng',
];

export const chatMessages: ChatMessage[] = [
  { id: 'm1', sender: 'user', text: 'Hôm nay tôi chỉ có 15 phút.', time: '09:10' },
  { id: 'm2', sender: 'assistant', text: 'Mình đã rút gọn buổi Upper Body còn 15 phút, giữ các bài trọng tâm và giảm số hiệp.', time: '09:10' },
  { id: 'm3', sender: 'assistant', text: 'Đã áp dụng · Chỉ buổi T2 14/12. Goal và các buổi khác không đổi.', time: '09:10', variant: 'system' },
  { id: 'm4', sender: 'user', text: 'À, tôi thường ăn tối lúc 20:30.', time: '09:11' },
  { id: 'm5', sender: 'assistant', text: 'Mình có thể ghi nhớ giờ ăn tối thường ngày để tránh xếp lịch quá sát bữa ăn. Bạn có muốn lưu không?', time: '09:11' },
];

export const chatHistory = [
  { id: 'today', period: 'Hôm nay', title: 'Rút ngắn buổi hôm nay', meta: '09:10 · Tạo v4: buổi T2 còn 15 phút · Hỏi lưu giờ ăn tối', status: 'Đang mở' },
  { id: 'travel', period: 'Hôm qua', title: 'Sắp xếp lại tuần đi công tác', meta: '21:40 · 2 phương án cho buổi T4 và T6', status: 'Chờ xác nhận' },
  { id: 'push-up', period: 'Hôm qua', title: 'Incline Push-up thực hiện thế nào?', meta: '19:05 · Tóm tắt từ web, kèm 2 nguồn' },
  { id: 'equipment', period: 'Tuần trước', title: 'Thay bài vì không có dumbbell', meta: 'T4 9/12 · Đã thay 2 bài bằng bodyweight' },
  { id: 'plan', period: 'Tuần trước', title: 'Tạo lộ trình 4 tuần tập tại nhà', meta: 'CN 6/12 · Đã duyệt phiên bản v1' },
];

export const versions: JourneyVersion[] = [
  { id: 'v4', period: 'Từ 14/12 09:12', status: 'Đang áp dụng', title: 'Rút ngắn buổi T2 14/12 còn 15 phút', by: 'Concierge · tự áp dụng sau kiểm tra', active: true },
  { id: 'v3', period: '10/12 – 14/12', status: 'Đã thay thế', title: 'Dời buổi T6 11/12 sang T7 12/12', by: 'Concierge đề xuất · bạn duyệt' },
  { id: 'v2', period: '9/12 – 10/12', status: 'Đã thay thế', title: 'Thay 2 bài cần dumbbell bằng bài bodyweight', by: 'Concierge · tự áp dụng sau kiểm tra' },
  { id: 'v1', period: '6/12 – 9/12', status: 'Đã thay thế', title: 'Tạo lộ trình 4 tuần tập tại nhà', by: 'Concierge tạo · bạn duyệt' },
];

export const planPreview = {
  version: 'Bản nháp v1 · chưa kích hoạt',
  title: 'Lộ trình 4 tuần tập tại nhà',
  request: '“Tôi muốn bắt đầu tập 3 buổi mỗi tuần trong 4 tuần, mới tập, ở nhà, mỗi buổi 20–30 phút.”',
  assumptions: [
    'Tập buổi tối, khoảng 18:00 các ngày trong tuần',
    'Không cần thiết bị; có bàn/ghế chắc chắn',
    'Tránh bài có động tác nhảy theo sở thích của bạn',
  ],
  phases: [
    { week: 'Tuần 1', title: 'Làm quen chuyển động' },
    { week: 'Tuần 2', title: 'Ổn định nhịp tập' },
    { week: 'Tuần 3', title: 'Tăng nhẹ thời lượng' },
    { week: 'Tuần 4', title: 'Củng cố thói quen' },
  ],
  checkIn: 'Sau tuần 2, Concierge sẽ hỏi lịch có còn phù hợp không. Bạn có thể bỏ qua.',
  disclaimer: 'Thông tin giáo dục tổng quát, có dẫn nguồn — không phải thực đơn hay lời khuyên y tế.',
};

export const scheduleProposal = {
  prompt: '“Thứ Tư đến Thứ Sáu tuần này tôi đi công tác, ở khách sạn không có phòng gym.”',
  options: [
    {
      id: 'a', title: 'Dời buổi sang trước và sau chuyến đi',
      description: 'Giữ nguyên nội dung và thời lượng. Hai buổi gần nhau hơn bình thường.',
      changes: [
        { title: 'Lower Body & Core', before: 'T4 16/12 · 18:00 · 25 phút', after: 'T3 15/12 · 19:00 · 25 phút' },
        { title: 'Toàn thân nhẹ', before: 'T6 18/12 · 18:00 · 30 phút', after: 'T7 19/12 · 09:00 · 30 phút' },
      ],
      reason: 'Bạn rảnh tối T3 và sáng T7 theo hồ sơ; vẫn giữ 3 buổi trong tuần.',
    },
    {
      id: 'b', title: 'Tập ngắn tại khách sạn',
      description: 'Giữ ngày tập, đổi thành buổi 15 phút bodyweight.',
      changes: [
        { title: 'Lower Body & Core → Bodyweight ngắn', before: 'T4 16/12 · 18:00 · 25 phút · Tại nhà', after: 'T4 16/12 · 06:45 · 15 phút · Khách sạn' },
        { title: 'Toàn thân nhẹ → Bodyweight ngắn', before: 'T6 18/12 · 18:00 · 30 phút · Tại nhà', after: 'T6 18/12 · 06:45 · 15 phút · Khách sạn' },
      ],
      reason: 'Bạn thức dậy khoảng 06:30; buổi sáng tránh trùng lịch làm việc và bữa tối 20:30.',
    },
  ],
  unchanged: 'Goal v1, các giai đoạn, hướng dẫn sinh hoạt, buổi T2 14/12 và toàn bộ tuần 3–4. Phiên bản v4 được giữ trong lịch sử.',
};

export const draftReview = {
  fromVersion: 'v4 · đang áp dụng',
  toVersion: 'v5 · mới',
  effective: 'Hiệu lực ngay khi áp dụng · do bạn chỉnh sửa',
  changes: [
    {
      title: 'Lower Body & Core', subtitle: '3 buổi · từ T4 16/12',
      before: '18:00 · 25 phút', after: '19:00 · 25 phút',
    },
    {
      title: 'Toàn thân nhẹ', subtitle: 'chỉ T6 18/12',
      before: '30 phút · 4 bài', after: '35 phút · 5 bài (+ Glute Bridge 3 × 12)',
    },
  ],
  checks: [
    'Không trùng giờ với buổi khác',
    'Vẫn có ngày nghỉ giữa các buổi',
    'Trong khung giờ rảnh: tối T2–T6, sau 18:00',
  ],
  warning: 'Buổi T6 dài hơn mức 20–30 phút trong Goal v1. Goal không đổi; bạn vẫn có thể áp dụng.',
  unchanged: 'Goal v1, các giai đoạn, hướng dẫn sinh hoạt, buổi T2 và các buổi đã qua. Phiên bản v4 được giữ trong lịch sử ở chế độ chỉ đọc.',
};

export const exerciseDetail = {
  workout: 'Upper Body',
  name: 'Incline Push-up',
  dose: '2 × 10 · trong buổi Upper Body',
  intro: 'Concierge tóm tắt từ tìm kiếm web',
  description: 'Hít đất với tay đặt trên bề mặt cao như bàn hoặc ghế chắc chắn, giúp giảm tải so với hít đất thường. Giữ thân thẳng từ đầu đến gót khi hạ xuống và đẩy lên. Dừng lại nếu thấy đau vai hoặc cổ tay.',
  videoLabel: 'Xem video hướng dẫn tại đây.',
  sources: ['[Tên nguồn 1]', '[Tên nguồn 2]'],
  retrievedAt: '14/12 09:12',
  status: 'Từ tìm kiếm web, chưa được review nội bộ.',
};

export const guidanceDetail = {
  category: 'Phục hồi',
  priority: 'Quan trọng',
  title: 'Giãn cơ 5 phút sau buổi tập',
  description: 'Sau mỗi buổi tập, dành khoảng 5 phút giãn nhẹ các nhóm cơ vừa dùng: vai, ngực, đùi trước và đùi sau. Giữ mỗi động tác 20–30 giây, thở đều, không ép đến mức đau.',
  timing: 'Ngày tập, ngay sau buổi',
  effect: 'Giai đoạn 2–4 · 14/12 – 3/1',
  planVersion: 'Lộ trình phiên bản v4',
  why: 'Các buổi tuần này tập trung vào squat và bài thân trên. Giãn cơ nhẹ giúp cơ thể thả lỏng sau buổi tập. Đây là gợi ý chung, không phải điều trị.',
  source: { name: '[Tên nguồn]', retrievedAt: '6/12/2026', reviewStatus: 'Từ tìm kiếm web, chưa được review nội bộ.' },
  schedule: [
    { weekday: 'T2', title: 'Upper Body', description: 'Buổi đã rút ngắn · thả lỏng còn 2 phút' },
    { weekday: 'T4', title: 'Lower Body & Core', description: 'Ưu tiên đùi trước, đùi sau, hông' },
    { weekday: 'T6', title: 'Toàn thân nhẹ', description: 'Giãn toàn thân' },
  ],
};

export const sessionDetails = {
  phase: 'Giai đoạn 2 · Ổn định nhịp tập',
  title: 'Upper Body',
  meta: [
    { label: 'Thời gian', value: 'T2 · 18:00' },
    { label: 'Thời lượng', value: '15 phút' },
    { label: 'Địa điểm', value: 'Tại nhà' },
  ],
  why: 'Bạn rảnh buổi tối các ngày trong tuần; các buổi được xếp cách nhau một ngày nghỉ.',
  warmup: [
    { id: 'arm-circles', name: 'Arm Circles', dose: '60 giây' },
    { id: 'march', name: 'March in Place', dose: '60 giây' },
  ],
  mainExercises: upperBody,
  cooldown: 'Giãn vai, ngực và đùi sau',
  safety: 'Dừng bài nếu thấy đau nhói hoặc chóng mặt. Concierge không thay thế tư vấn của bác sĩ hay chuyên gia vật lý trị liệu.',
  notePlaceholder: 'Ghi chú cho Concierge (tùy chọn)',
  warmupDurationMinutes: 2,
  cooldownDurationMinutes: 2,
};

export function getSessionDetails(workoutId?: string | null) {
  const schedule = getScheduleDays(journeyWeeks);
  const entry = schedule.find((item) => item.day.workout?.id === workoutId)
    ?? schedule.find((item) => item.day.workout?.id === todayWorkout.id);
  const workout = entry?.day.workout ?? todayWorkout;
  return {
    ...sessionDetails,
    title: workout.title,
    phase: entry?.week.phase ?? sessionDetails.phase,
    dateLabel: entry ? `${entry.day.weekdayLong}, ${entry.day.date}` : workout.date,
    status: workout.status,
    meta: [
      { label: 'Thời gian', value: `${workout.weekday} · ${workout.time}` },
      { label: 'Thời lượng', value: `${workout.duration} phút` },
      { label: 'Địa điểm', value: workout.location },
    ],
    why: workout.summary ?? 'Buổi tập giúp duy trì nhịp vận động trong kế hoạch bạn đã chọn.',
    mainExercises: workout.exercises,
    mainDurationMinutes: Math.max(0, workout.duration - sessionDetails.warmupDurationMinutes - sessionDetails.cooldownDurationMinutes),
  };
}

export const sessionEditData = {
  title: 'Sửa buổi tập',
  workoutName: 'Lower Body & Core',
  initialDay: 'T4',
  duration: 25,
  availableDays: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
  busyDays: ['T2', 'T6'],
  startTime: '18:00',
  locationOptions: ['Tại nhà', 'Phòng gym', 'Ngoài trời'],
  exercises: lowerBody,
  appliesTo: ['Chỉ buổi T4 16/12', 'Mọi buổi T4 từ 16/12 (3 buổi)'],
};

export const versionTwo = {
  status: 'Chỉ đọc.',
  superseded: 'Đã được thay thế bởi v3 ngày 10/12.',
  title: 'Phiên bản v2',
  effective: 'Hiệu lực 9/12 – 10/12 · theo Goal v1',
  author: 'Concierge · tự áp dụng sau kiểm tra',
  changes: [
    { from: 'Dumbbell Row', to: 'Superman (T2, T6)' },
    { from: 'Goblet Squat', to: 'Bodyweight Squat (T4)' },
  ],
  reason: 'Bạn cho biết không có dumbbell.',
};

export const themeTokens = {
  colors: [
    { name: 'Primary', label: 'Primary', value: '#2E4FD6' },
    { name: 'Text primary', label: 'Chữ chính', value: '#0F172A' },
    { name: 'Text secondary', label: 'Chữ phụ', value: '#334155' },
    { name: 'Muted', label: 'Chữ mờ', value: '#475569' },
    { name: 'Warning', label: 'Chờ · nháp · lưu ý', value: '#92400E' },
    { name: 'Info', label: 'Thông tin · AI', value: '#0E7490' },
    { name: 'Active', label: 'Đang áp dụng', value: '#2E4FD6' },
    { name: 'Danger', label: 'Xóa · nguy hiểm', value: '#B91C1C' },
  ],
  typography: [
    { sample: 'Hôm nay', label: 'Tiêu đề tab', spec: '30/700' },
    { sample: 'Upper Body', label: 'Tiêu đề màn con', spec: '26/700' },
    { sample: 'Tiêu đề thẻ', label: 'Tiêu đề thẻ', spec: '21/700' },
    { sample: 'Sửa buổi tập', label: 'Tiêu đề modal', spec: '17/700' },
    { sample: 'Tiêu đề mục', label: 'Tiêu đề mục', spec: '15/600' },
    { sample: 'Nội dung chính', label: 'Nội dung chính', spec: '14/400 · dòng 1.5' },
    { sample: 'Chú thích, meta', label: 'Chú thích, meta', spec: '12–13/400' },
    { sample: 'NHÃN NHÓM', label: 'Nhãn nhóm', spec: '11/600 viết hoa' },
  ],
  radii: ['8px', '12px', '16px', '20px', '999px'],
  surfaces: [
    { title: 'Thẻ', description: 'Trắng 36–58% · gradient giả kính · viền sáng trên/trái · bo 16–20' },
    { title: 'Vùng phụ', description: 'Trắng 24–42% · gradient giả kính · ghi chú, track tab' },
    { title: 'Thanh cố định', description: 'Trắng 54–74% · blur 14 · tab bar, thanh dưới' },
    { title: 'Thẻ nổi bật', description: 'Kính xanh đậm · chỉ cho buổi tập hôm nay' },
  ],
};

// The artboard demo uses an explicit preview clock. A future data source can supply
// the user's local date/time without changing the Home component or its selector.
export const homeSource: HomeSource = {
  context: { date: todayWorkout.date, localTime: '16:30' },
  weeks: journeyWeeks,
  guides: guidanceItems,
  goal: appCopy.goal,
  version: versions.find((version) => version.active)?.id ?? '',
  actions: [
    { id: 'less-time', label: 'Ít thời gian', icon: 'clock', prompt: 'Hôm nay tôi có ít thời gian. Giúp tôi điều chỉnh thời lượng buổi tập cho phù hợp.' },
    { id: 'low-energy', label: 'Thấy mệt', icon: 'rest', prompt: 'Hôm nay tôi thấy mệt. Hãy cùng tôi xem lại kế hoạch và chọn phương án phù hợp.' },
    { id: 'new-location', label: 'Đổi địa điểm', icon: 'location', prompt: 'Tôi muốn đổi địa điểm tập. Giúp tôi xem lại bài tập và thiết bị cần có.' },
  ],
  reschedule: { id: 'reschedule', label: 'Đổi giờ', icon: 'clock', prompt: 'Tôi muốn đổi giờ buổi tập này. Giúp tôi chọn một khung giờ phù hợp.' },
  guidancePreferences: {
    limit: 2,
    beforeSessionMinutes: 120,
    afterSessionMinutes: 120,
    windows: {
      sleep: { from: '18:00' },
      longday: { from: '18:00' },
      walk: { from: '06:00', until: '20:00' },
    },
  },
  copy: {
    title: 'Hôm nay',
    intro: {
      workout: 'Một chút vận động, theo nhịp của bạn.',
      rest: 'Một khoảng nghỉ cho nhịp tập của bạn.',
      empty: 'Cùng tìm một nhịp tập phù hợp với bạn.',
    },
    restTitle: 'Hôm nay là ngày nghỉ',
    restDescription: 'Dành thời gian nghỉ ngơi và hồi phục.',
    emptyTitle: 'Chưa có buổi tập sắp tới',
    emptyDescription: 'Xem lại lộ trình hoặc trao đổi với Concierge để sắp xếp kế hoạch.',
    postSessionContext: 'Nếu bạn đã tập hôm nay',
  },
};

export const homeData = createHomeViewModel(homeSource);
