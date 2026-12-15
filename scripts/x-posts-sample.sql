-- 範例資料，只供本機手動測試。不要放進 migration，也不要自動執行。
-- 每一則內文都標成範例，不是真實的 X 貼文。
-- 套用方式（自行決定，本檔不會被應用程式執行）：
--   psql "$DATABASE_URL" -f scripts/x-posts-sample.sql

begin;

insert into public.x_posts (
  id,
  kind,
  parent_id,
  author_username,
  author_name,
  author_avatar_url,
  text,
  url,
  created_at,
  like_count,
  repost_count,
  reply_count,
  quote_count,
  view_count,
  topic,
  hot_score,
  fetched_at
) values
  (
    'sample-x-post-latest',
    'post',
    null,
    'sample_ai_desk',
    '範例觀察員',
    null,
    '【範例，非正式貼文】這是較新、互動較少的假貼文，用來確認「AI 最新」會排在前面。',
    'https://example.com/sample-x-post-latest',
    timestamptz '2026-12-15 15:40:00+08',
    3,
    1,
    1,
    0,
    120,
    'ai-latest',
    4,
    timestamptz '2026-12-15 15:45:00+08'
  ),
  (
    'sample-x-post-hot',
    'post',
    null,
    'sample_ai_hot',
    '範例熱門帳',
    null,
    '【範例，非正式貼文】這是較早、熱度較高的假貼文，用來確認「AI 熱門」會排在前面。',
    'https://example.com/sample-x-post-hot',
    timestamptz '2026-12-15 09:05:00+08',
    80,
    20,
    2,
    5,
    9000,
    'ai-trending',
    180,
    timestamptz '2026-12-15 15:45:00+08'
  ),
  (
    'sample-x-reply-hot-1',
    'reply',
    'sample-x-post-hot',
    'sample_reader',
    '範例讀者',
    null,
    '【範例，非正式留言】展開後應該看得到這則留言，而且它掛在熱門那則貼文下面。',
    'https://example.com/sample-x-reply-hot-1',
    timestamptz '2026-12-15 09:20:00+08',
    2,
    0,
    0,
    0,
    40,
    'ai-trending',
    null,
    timestamptz '2026-12-15 15:45:00+08'
  ),
  (
    'sample-x-reply-hot-2',
    'reply',
    'sample-x-post-hot',
    'sample_reader_two',
    '範例讀者二',
    null,
    '【範例，非正式留言】第二則留言，時間應排在上一則之後。',
    'https://example.com/sample-x-reply-hot-2',
    timestamptz '2026-12-15 10:00:00+08',
    1,
    0,
    0,
    0,
    15,
    'ai-trending',
    null,
    timestamptz '2026-12-15 15:45:00+08'
  ),
  (
    'sample-x-reply-latest-1',
    'reply',
    'sample-x-post-latest',
    'sample_reader',
    '範例讀者',
    null,
    '【範例，非正式留言】這則留言屬於較新的那篇貼文。',
    'https://example.com/sample-x-reply-latest-1',
    timestamptz '2026-12-15 15:50:00+08',
    0,
    0,
    0,
    0,
    8,
    'ai-latest',
    null,
    timestamptz '2026-12-15 15:55:00+08'
  )
on conflict (id) do nothing;

commit;
