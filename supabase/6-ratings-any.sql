-- PaperSoul, part 6: readers can rate any book and any author.
-- Run this once, after 5-top3-authors.sql: Supabase → SQL Editor → New query → paste → Run.
-- Nothing is deleted.

-- ---------- book ratings accept books found through Open Library or Google Books ----------
do $$
declare r record;
begin
  for r in
    select conname from pg_constraint
    where contype = 'c' and conrelid = 'public.ratings'::regclass and pg_get_constraintdef(oid) like '%book_slug%'
  loop
    execute format('alter table public.ratings drop constraint %I', r.conname);
  end loop;
end $$;
alter table public.ratings add constraint ratings_book_slug_check check (book_slug ~ '^([a-z0-9-]{1,80}|gb-[A-Za-z0-9_-]{4,40}|ol-OL[0-9]{1,12}W)$');

-- ---------- author ratings: stars only, one per reader per author ----------
-- author_id is a PaperSoul author's slug, or "ol-…" for one found through search.
create table public.author_ratings (
  user_id uuid not null references public.profiles (id) on delete cascade,
  author_id text not null check (author_id ~ '^([a-z0-9-]{1,80}|ol-OL[0-9]{1,12}A)$'),
  stars smallint not null check (stars between 1 and 5),
  updated_at timestamptz not null default now(),
  primary key (user_id, author_id)
);
create index author_ratings_author on public.author_ratings (author_id);
create trigger author_ratings_touch before update on public.author_ratings
  for each row execute function public.touch_updated_at();

alter table public.author_ratings enable row level security;
create policy "Author ratings are public unless the reader is private" on public.author_ratings for select
  using ((select auth.uid()) = user_id or not exists (select 1 from public.profiles p where p.id = user_id and p.is_private));
create policy "Add your own author rating" on public.author_ratings for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Edit your own author rating" on public.author_ratings for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Remove your own author rating" on public.author_ratings for delete to authenticated using ((select auth.uid()) = user_id);
grant select on public.author_ratings to anon, authenticated;
grant insert, update, delete on public.author_ratings to authenticated;

-- ---------- public average per author, private readers included: never who ----------
create view public.author_stats as
  select author_id, count(*)::int as ratings, round(avg(stars)::numeric, 1) as avg_stars
  from public.author_ratings group by author_id;
grant select on public.author_stats to anon, authenticated;
