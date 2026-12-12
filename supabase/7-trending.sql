-- PaperSoul, part 7: Trending, the books readers added most.
-- Run this once, after 6-ratings-any.sql: Supabase → SQL Editor → New query → paste → Run.
-- A book counts once per reader, however they added it: Want to read, Reading now, Finished, Top 3 or a rating.
-- "recent" counts readers who added it in the last 30 days (Top 3 has no date, so it counts only in "readers").
-- Counts only, never who.

create view public.trending_books as
with adds as (
  select user_id, book_slug, created_at as at from public.hearts
  union all select user_id, book_slug, updated_at from public.shelves
  union all select user_id, book_slug, null::timestamptz from public.top_five where place <= 3
  union all select user_id, book_slug, updated_at from public.ratings
)
select book_slug,
  (count(distinct user_id) filter (where at > now() - interval '30 days'))::int as recent,
  count(distinct user_id)::int as readers
from adds
group by book_slug;
grant select on public.trending_books to anon, authenticated;
