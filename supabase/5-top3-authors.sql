-- PaperSoul, part 5: favourites become Top 3 books and Top 3 authors.
-- Run this once, after 4-progress-goal-private.sql: Supabase → SQL Editor → New query → paste → Run.
-- Nothing is deleted: anyone's 4th and 5th book simply stop counting.

-- ---------- authors found through Open Library, saved so they keep showing ----------
-- id is "ol-" and the Open Library author id. No reader is recorded here.
create table public.ext_authors (
  id text primary key check (id ~ '^ol-OL[0-9]{1,12}A$'),
  name text not null check (char_length(name) between 1 and 200),
  years text not null default '' check (char_length(years) <= 40),
  added_at timestamptz not null default now()
);
alter table public.ext_authors enable row level security;
create policy "Authors are public" on public.ext_authors for select using (true);
create policy "Readers can add authors" on public.ext_authors for insert to authenticated with check (true);
grant select on public.ext_authors to anon, authenticated;
grant insert on public.ext_authors to authenticated;

-- ---------- Top 3 authors: public on the profile, unless the reader is private ----------
-- author_id is a PaperSoul author's slug, or "ol-…" for one found through search.
create table public.top_authors (
  user_id uuid not null references public.profiles (id) on delete cascade,
  place smallint not null check (place between 1 and 3),
  author_id text not null check (author_id ~ '^([a-z0-9-]{1,80}|ol-OL[0-9]{1,12}A)$'),
  primary key (user_id, place),
  unique (user_id, author_id)
);
alter table public.top_authors enable row level security;
create policy "Top authors are public unless the reader is private" on public.top_authors for select
  using ((select auth.uid()) = user_id or not exists (select 1 from public.profiles p where p.id = user_id and p.is_private));
create policy "Add to your own top authors" on public.top_authors for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Remove from your own top authors" on public.top_authors for delete to authenticated using ((select auth.uid()) = user_id);
grant select on public.top_authors to anon, authenticated;
grant insert, delete on public.top_authors to authenticated;

-- ---------- public totals: counts only, never who ----------
create view public.top_author_stats as
  select author_id, count(*)::int as picks from public.top_authors group by author_id;
grant select on public.top_author_stats to anon, authenticated;

-- Books: only the first three of each list count now.
create or replace view public.top_five_stats as
  select book_slug, count(*)::int as picks from public.top_five where place <= 3 group by book_slug;
