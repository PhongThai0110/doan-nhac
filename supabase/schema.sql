-- Đoán Nhạc – bảng xếp hạng online + báo lỗi (Supabase / PostgreSQL)
-- Cách dùng: Supabase → SQL Editor → New query → dán toàn bộ file này → Run.
-- Chạy lại nhiều lần cũng không sao (dùng "if not exists" / "or replace").

-- Điểm tương ứng mốc đoán đúng 1s/2s/4s/7s/11s/16s (giống src/lib/constants.js)
create or replace function public.points_of(r text) returns int
language sql immutable as $$
  select coalesce(sum(case c
    when '0' then 100 when '1' then 80 when '2' then 60
    when '3' then 40 when '4' then 25 when '5' then 15 else 0 end), 0)::int
  from regexp_split_to_table(r, '') as c
$$;
-- ràng buộc score_matches gọi hàm này khi khách gửi điểm
grant execute on function public.points_of(text) to anon, authenticated;

create table if not exists public.scores (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  day         date not null default (now() at time zone 'Asia/Ho_Chi_Minh')::date,
  name        text not null check (char_length(btrim(name)) between 1 and 24),
  kind        text not null check (kind in ('song', 'film')),
  mode        text not null check (mode in ('daily', 'solo')),
  pool        text not null check (pool ~ '^[A-Z+-]{2,60}$'),
  rounds      smallint not null check (rounds in (1, 5, 8, 10)),
  results     text not null check (results ~ '^[0-5x]+$' and char_length(results) = rounds),
  score       smallint not null,
  difficulty  text not null default 'normal' check (difficulty in ('easy', 'normal', 'hard')),
  -- điểm phải khớp với kết quả từng lượt; ván "hôm nay" chỉ có 1 lượt
  constraint score_matches check (score = public.points_of(results)),
  constraint daily_one_round check (mode <> 'daily' or rounds = 1)
);

create index if not exists scores_daily_idx on public.scores (kind, mode, day, pool, score desc);
create index if not exists scores_week_idx on public.scores (kind, mode, rounds, created_at desc, score desc);

alter table public.scores enable row level security;

drop policy if exists "ai cũng xem được bảng xếp hạng" on public.scores;
create policy "ai cũng xem được bảng xếp hạng" on public.scores
  for select to anon, authenticated using (true);

drop policy if exists "gửi điểm của hôm nay" on public.scores;
create policy "gửi điểm của hôm nay" on public.scores
  for insert to anon, authenticated
  with check (
    day = (now() at time zone 'Asia/Ho_Chi_Minh')::date
    -- không cho tự đặt created_at (vd. năm 2099 để nằm mãi trên bảng "7 ngày qua")
    and created_at between now() - interval '5 minutes' and now() + interval '5 minutes'
  );

-- Quyền: chỉ cấp đúng thứ cần (không phụ thuộc tuỳ chọn "Grant API access to new tables automatically")
revoke all on public.scores from anon, authenticated;
grant select, insert on public.scores to anon, authenticated;
grant select, delete on public.scores to service_role; -- quản lý bảng điểm bằng khoá service_role

-- Báo lỗi bài / phim: ai cũng gửi được nhưng KHÔNG ai đọc được bằng khoá anon
-- (xem trong Supabase → Table Editor → reports, hoặc qua báo cáo hằng tuần trên GitHub).
create table if not exists public.reports (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  kind        text not null check (kind in ('song', 'film')),
  item_id     text not null check (char_length(item_id) <= 40),
  youtube_id  text check (char_length(youtube_id) <= 20),
  title       text check (char_length(title) <= 200),
  reason      text not null check (reason in ('no_play', 'wrong_clip', 'wrong_info', 'other')),
  note        text check (char_length(note) <= 500),
  status      text not null default 'open' check (status in ('open', 'done', 'ignored'))
);

alter table public.reports enable row level security;

drop policy if exists "gửi báo lỗi" on public.reports;
create policy "gửi báo lỗi" on public.reports
  for insert to anon, authenticated with check (status = 'open');

revoke all on public.reports from anon, authenticated;
grant insert on public.reports to anon, authenticated;
-- GitHub Actions (scripts/check_videos.mjs, khoá service_role) đọc báo lỗi và đổi trạng thái
grant select, update on public.reports to service_role;
