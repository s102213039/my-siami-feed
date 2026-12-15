-- 外部排程寫入的 X 貼文與留言。可重複執行。
-- anon / authenticated 只能讀取；寫入只授予 service_role（該角色在 Supabase 也會略過 RLS）。

create table if not exists public.x_posts (
  id text primary key,
  kind text not null check (kind in ('post', 'reply')),
  parent_id text,
  author_username text,
  author_name text,
  author_avatar_url text,
  text text not null,
  url text,
  created_at timestamptz,
  like_count integer not null default 0,
  repost_count integer not null default 0,
  reply_count integer not null default 0,
  quote_count integer not null default 0,
  view_count bigint,
  topic text,
  hot_score numeric,
  fetched_at timestamptz not null default now()
);

comment on table public.x_posts is
  '外部排程寫入的 X 貼文與留言。anon 與 authenticated 只能 select。';

create index if not exists x_posts_created_at_idx
  on public.x_posts (created_at desc);

create index if not exists x_posts_hot_score_idx
  on public.x_posts (hot_score desc nulls last);

create index if not exists x_posts_parent_id_idx
  on public.x_posts (parent_id);

alter table public.x_posts enable row level security;

drop policy if exists "x_posts_public_read" on public.x_posts;
create policy "x_posts_public_read"
  on public.x_posts
  for select
  to anon, authenticated
  using (true);

revoke all on table public.x_posts from public, anon, authenticated;
grant select on table public.x_posts to anon, authenticated;
grant select, insert, update, delete on table public.x_posts to service_role;

alter table public.x_posts replica identity full;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'x_posts'
  ) then
    alter publication supabase_realtime add table public.x_posts;
  end if;
end $$;
