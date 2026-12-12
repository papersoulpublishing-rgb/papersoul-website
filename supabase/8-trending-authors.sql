-- PaperSoul, part 8: Trending authors, the authors readers added most.
-- Run this once, after 7-trending.sql: Supabase → SQL Editor → New query → paste → Run.
-- An author counts once per reader: in their Top 3 authors, or rated with stars.
-- "recent" counts readers who rated them in the last 30 days (Top 3 has no date, so it counts only in "readers").
-- Counts only, never who.

create view public.trending_authors as
with adds as (
  select user_id, author_id, null::timestamptz as at from public.top_authors
  union all select user_id, author_id, updated_at from public.author_ratings
)
select author_id,
  (count(distinct user_id) filter (where at > now() - interval '30 days'))::int as recent,
  count(distinct user_id)::int as readers
from adds
group by author_id;
grant select on public.trending_authors to anon, authenticated;
