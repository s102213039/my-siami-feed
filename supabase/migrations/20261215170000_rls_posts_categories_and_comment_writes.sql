-- Public reads stay open. Writes to posts and categories, and all comment
-- inserts, go through the service role so a browser anon key cannot forge
-- ai_reply or edit the feed. Do not apply this file from an unattended agent
-- against production; follow the steps in docs/REVIEW-20261215.md.

alter table public.posts enable row level security;
alter table public.categories enable row level security;

drop policy if exists "Anyone can read posts" on public.posts;
create policy "Anyone can read posts"
  on public.posts
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Anyone can read categories" on public.categories;
create policy "Anyone can read categories"
  on public.categories
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Anyone can create comments" on public.comments;

revoke insert, update, delete on table public.posts from anon, authenticated;
revoke insert, update, delete on table public.categories from anon, authenticated;
revoke insert, update, delete on table public.comments from anon, authenticated;

grant select on table public.posts to anon, authenticated;
grant select on table public.categories to anon, authenticated;
grant select on table public.comments to anon, authenticated;
