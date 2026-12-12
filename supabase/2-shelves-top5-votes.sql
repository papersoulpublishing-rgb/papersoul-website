-- PaperSoul, part 2: reading shelves, My Top 5, This or That, and the monthly vote.
-- Run this once, after schema.sql: Supabase → SQL Editor → New query → paste → Run.
-- It only adds new tables; nothing that exists is changed or removed.

-- ---------- shelves: "Reading now" and "Finished", private per reader ----------
-- ("Want to read" stays in hearts, so it keeps working without an account.)
create table public.shelves (
  user_id uuid not null references public.profiles (id) on delete cascade,
  book_slug text not null check (book_slug ~ '^[a-z0-9-]{1,80}$'),
  status text not null check (status in ('reading', 'finished')),
  updated_at timestamptz not null default now(),
  primary key (user_id, book_slug)
);
create trigger shelves_touch before update on public.shelves
  for each row execute function public.touch_updated_at();

-- ---------- My Top 5: public, shown on each reader's profile ----------
create table public.top_five (
  user_id uuid not null references public.profiles (id) on delete cascade,
  place smallint not null check (place between 1 and 5),
  book_slug text not null check (book_slug ~ '^[a-z0-9-]{1,80}$'),
  primary key (user_id, place),
  unique (user_id, book_slug)
);

-- ---------- This or That: one pick per reader per pair; pairs change every week ----------
-- pair_key looks like 2026-w50:godaan~the-guide (the week, then the two books in a-z order).
create table public.tot_votes (
  user_id uuid not null references public.profiles (id) on delete cascade,
  pair_key text not null check (pair_key ~ '^[0-9]{4}-w[0-9]{2}:[a-z0-9-]{1,80}~[a-z0-9-]{1,80}$'),
  pick text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, pair_key),
  check (pick in (split_part(split_part(pair_key, ':', 2), '~', 1), split_part(split_part(pair_key, ':', 2), '~', 2)))
);

-- ---------- Monthly vote: one vote per reader per month, which they can change ----------
create table public.month_votes (
  user_id uuid not null references public.profiles (id) on delete cascade,
  month text not null check (month ~ '^[0-9]{4}-[0-9]{2}$'),
  book_slug text not null check (book_slug ~ '^[a-z0-9-]{1,80}$'),
  updated_at timestamptz not null default now(),
  primary key (user_id, month)
);
create trigger month_votes_touch before update on public.month_votes
  for each row execute function public.touch_updated_at();

-- ---------- who may do what ----------
alter table public.shelves enable row level security;
alter table public.top_five enable row level security;
alter table public.tot_votes enable row level security;
alter table public.month_votes enable row level security;

create policy "See your own shelves" on public.shelves for select to authenticated using ((select auth.uid()) = user_id);
create policy "Add to your own shelves" on public.shelves for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Move your own books" on public.shelves for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Take off your own shelves" on public.shelves for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Top 5 lists are public" on public.top_five for select using (true);
create policy "Add to your own Top 5" on public.top_five for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Remove from your own Top 5" on public.top_five for delete to authenticated using ((select auth.uid()) = user_id);

create policy "See your own picks" on public.tot_votes for select to authenticated using ((select auth.uid()) = user_id);
create policy "Make your own pick" on public.tot_votes for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "See your own vote" on public.month_votes for select to authenticated using ((select auth.uid()) = user_id);
create policy "Cast your own vote" on public.month_votes for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Change your own vote" on public.month_votes for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Take back your own vote" on public.month_votes for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.shelves to authenticated;
grant select on public.top_five to anon, authenticated;
grant insert, delete on public.top_five to authenticated;
grant select, insert on public.tot_votes to authenticated;
grant select, insert, update, delete on public.month_votes to authenticated;

-- ---------- public totals: counts only, never who ----------
create view public.top_five_stats as
  select book_slug, count(*)::int as picks from public.top_five group by book_slug;
create view public.tot_stats as
  select pair_key, pick, count(*)::int as votes from public.tot_votes group by pair_key, pick;
create view public.month_vote_stats as
  select month, book_slug, count(*)::int as votes from public.month_votes group by month, book_slug;
grant select on public.top_five_stats, public.tot_stats, public.month_vote_stats to anon, authenticated;
