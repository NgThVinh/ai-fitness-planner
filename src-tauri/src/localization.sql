-- V1 shipped a single Vietnamese preview (December 2026 through January 2027).
-- Only convert known representations. Keep the old free-form columns for legacy rows.
CREATE TABLE context_preference (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    preferred_language TEXT NOT NULL
);

ALTER TABLE journey_week ADD COLUMN content_language TEXT NOT NULL DEFAULT 'vi';
ALTER TABLE journey_week ADD COLUMN demo INTEGER NOT NULL DEFAULT 0;
UPDATE journey_week SET demo = 1 WHERE id IN ('v4-w1', 'v4-w2', 'v4-w3', 'v4-w4');
ALTER TABLE plan_version ADD COLUMN content_language TEXT NOT NULL DEFAULT 'vi';
ALTER TABLE plan_version ADD COLUMN demo INTEGER NOT NULL DEFAULT 0;
UPDATE plan_version SET demo = 1 WHERE id IN ('v4', 'v3', 'v2', 'v1');
ALTER TABLE workout ADD COLUMN content_language TEXT NOT NULL DEFAULT 'vi';
ALTER TABLE workout ADD COLUMN demo INTEGER NOT NULL DEFAULT 0;
UPDATE workout SET demo = 1 WHERE id IN ('week1-upper', 'week1-lower', 'week1-full', 'upper-body-2026-12-14', 'lower-body-2026-12-16', 'light-full-body-2026-12-18', 'week3-upper', 'week3-lower', 'week3-full', 'week4-upper', 'week4-lower', 'week4-full');
ALTER TABLE guidance_item ADD COLUMN content_language TEXT NOT NULL DEFAULT 'vi';
ALTER TABLE guidance_item ADD COLUMN demo INTEGER NOT NULL DEFAULT 0;
UPDATE guidance_item SET demo = 1 WHERE id IN ('snack', 'stretch', 'water', 'sleep', 'walk', 'longday', 'tired');

UPDATE context_item SET id = CASE id
    WHEN 'training-Kinh nghiệm' THEN 'experience'
    WHEN 'training-Thiết bị' THEN 'equipment'
    WHEN 'training-Thời gian rảnh' THEN 'availability'
    WHEN 'training-Không thích' THEN 'avoid'
    WHEN 'habits-Giờ ăn tối' THEN 'dinner_time'
    WHEN 'habits-Giờ ngủ' THEN 'sleep_time'
    ELSE id END;
UPDATE context_item SET origin = CASE origin
    WHEN 'Bạn khai báo' THEN 'declared'
    WHEN 'AI · đã xác nhận' THEN 'ai_confirmed'
    WHEN 'Hệ thống suy luận' THEN 'inferred'
    ELSE origin END;
UPDATE guidance_item SET priority = CASE priority
    WHEN 'Quan trọng' THEN 'important'
    WHEN 'Khuyến nghị' THEN 'recommended'
    WHEN 'Tùy chọn' THEN 'optional'
    ELSE priority END;
UPDATE guidance_item SET category = CASE category
    WHEN 'Dinh dưỡng' THEN 'nutrition'
    WHEN 'Phục hồi' THEN 'recovery'
    WHEN 'Nước' THEN 'water'
    WHEN 'Ngủ' THEN 'sleep'
    WHEN 'Vận động nhẹ' THEN 'light_activity'
    ELSE category END;
UPDATE guidance_item SET source_retrieved_at = '2026-12-06' WHERE source_retrieved_at = '6/12/2026';
UPDATE journey_week SET phase = CASE phase
    WHEN 'Giai đoạn 1 · Làm quen chuyển động' THEN 'Làm quen chuyển động'
    WHEN 'Giai đoạn 2 · Ổn định nhịp tập' THEN 'Ổn định nhịp tập'
    WHEN 'Giai đoạn 3 · Tăng nhẹ thời lượng' THEN 'Tăng nhẹ thời lượng'
    WHEN 'Giai đoạn 4 · Củng cố thói quen' THEN 'Củng cố thói quen'
    ELSE phase END;
UPDATE plan_version SET status = CASE status
    WHEN 'Đang áp dụng' THEN 'active'
    WHEN 'Đã thay thế' THEN 'superseded'
    ELSE status END;
UPDATE plan_version SET by = CASE by
    WHEN 'Concierge · tự áp dụng sau kiểm tra' THEN 'automatic'
    WHEN 'Concierge đề xuất · bạn duyệt' THEN 'approved'
    WHEN 'Concierge tạo · bạn duyệt' THEN 'created'
    ELSE by END;
UPDATE plan_version SET period = CASE period
    WHEN 'Từ 14/12 09:12' THEN '2026-12-14T09:12'
    WHEN '10/12 – 14/12' THEN '2026-12-10/2026-12-14'
    WHEN '9/12 – 10/12' THEN '2026-12-09/2026-12-10'
    WHEN '6/12 – 9/12' THEN '2026-12-06/2026-12-09'
    ELSE period END;
UPDATE workout SET status = CASE status
    WHEN 'Đã rút ngắn' THEN 'shortened'
    ELSE status END;
UPDATE workout SET location = CASE location
    WHEN 'Tại nhà' THEN 'home'
    WHEN 'Phòng gym' THEN 'gym'
    WHEN 'Ngoài trời' THEN 'outdoors'
    ELSE location END;
UPDATE journey_day SET weekday = CASE weekday
    WHEN 'T2' THEN '1'
    WHEN 'T3' THEN '2'
    WHEN 'T4' THEN '3'
    WHEN 'T5' THEN '4'
    WHEN 'T6' THEN '5'
    WHEN 'T7' THEN '6'
    WHEN 'CN' THEN '7'
    ELSE weekday END;
UPDATE workout SET weekday = CASE weekday
    WHEN 'T2' THEN '1'
    WHEN 'T3' THEN '2'
    WHEN 'T4' THEN '3'
    WHEN 'T5' THEN '4'
    WHEN 'T6' THEN '5'
    WHEN 'T7' THEN '6'
    WHEN 'CN' THEN '7'
    ELSE weekday END;

-- Partial dates only have a known year within the preview's calendar.
UPDATE journey_day SET date = printf('%04d-%02d-%02d',
    CASE WHEN date LIKE '%/1' THEN 2027 ELSE 2026 END,
    CAST(substr(date, instr(date, '/') + 1) AS INTEGER), CAST(date AS INTEGER))
WHERE week_id IN (SELECT id FROM journey_week WHERE demo = 1)
AND date IN ('7/12', '8/12', '9/12', '10/12', '11/12', '12/12', '13/12', '14/12', '15/12', '16/12', '17/12', '18/12', '19/12', '20/12', '21/12', '22/12', '23/12', '24/12', '25/12', '26/12', '27/12', '28/12', '29/12', '30/12', '31/12', '1/1', '2/1', '3/1');
UPDATE workout SET date = printf('%04d-%02d-%02d',
    CASE WHEN date LIKE '%/1' THEN 2027 ELSE 2026 END,
    CAST(substr(date, instr(date, '/') + 1) AS INTEGER), CAST(date AS INTEGER))
WHERE demo = 1
AND date IN ('7/12', '8/12', '9/12', '10/12', '11/12', '12/12', '13/12', '14/12', '15/12', '16/12', '17/12', '18/12', '19/12', '20/12', '21/12', '22/12', '23/12', '24/12', '25/12', '26/12', '27/12', '28/12', '29/12', '30/12', '31/12', '1/1', '2/1', '3/1');

ALTER TABLE exercise ADD COLUMN sets INTEGER;
ALTER TABLE exercise ADD COLUMN repetitions INTEGER;
ALTER TABLE exercise ADD COLUMN duration_seconds INTEGER;
ALTER TABLE exercise ADD COLUMN per_side INTEGER;
UPDATE exercise SET sets = 2, repetitions = 12, dose = '' WHERE dose = '2 × 12';
UPDATE exercise SET sets = 2, repetitions = 10, dose = '' WHERE dose = '2 × 10';
UPDATE exercise SET sets = 2, duration_seconds = 30, dose = '' WHERE dose = '2 × 30 giây';
UPDATE exercise SET sets = 3, repetitions = 12, dose = '' WHERE dose = '3 × 12';
UPDATE exercise SET sets = 2, repetitions = 10, per_side = 1, dose = '' WHERE dose = '2 × 10/bên';
UPDATE exercise SET sets = 3, repetitions = 8, per_side = 1, dose = '' WHERE dose = '3 × 8/bên';
UPDATE exercise SET sets = 3, repetitions = 10, dose = '' WHERE dose = '3 × 10';
UPDATE exercise SET sets = 3, duration_seconds = 30, dose = '' WHERE dose = '3 × 30 giây';
