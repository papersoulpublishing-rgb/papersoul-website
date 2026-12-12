-- PaperSoul, part 4: reading progress, finish dates, a yearly reading goal, and private profiles.
-- Run this once, after 3-any-book.sql: Supabase → SQL Editor → New query → paste → Run.
-- It only adds columns and rules; nothing is removed.

-- ---------- shelves: how far along, and when a book was finished ----------
alter table public.shelves
  add column progress smallint not null default 0 check (progress between 0 and 100),
  add column finished_at timestamptz;
update public.shelves set finished_at = updated_at, progress = 100 where status = 'finished';

-- Finishing a book stamps the date and fills the progress; going back to "Reading now" clears the date.
create function public.shelf_dates() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'finished' and (tg_op = 'INSERT' or old.status is distinct from 'finished') then
    new.finished_at = now();
    new.progress = 100;
  elsif new.status = 'reading' then
    new.finished_at = null;
  end if;
  return new;
end $$;
create trigger shelves_dates before insert or update on public.shelves
  for each row execute function public.shelf_dates();

-- ---------- profiles: a reading goal for the year, and a private switch ----------
alter table public.profiles
  add column reading_goal smallint check (reading_goal between 1 and 365),
  add column is_private boolean not null default false;
grant update (reading_goal, is_private) on public.profiles to authenticated;

-- A private reader's Top 5 is seen only by them. Reviews stay on book pages either way.
drop policy "Top 5 lists are public" on public.top_five;
create policy "Top 5 lists are public unless the reader is private" on public.top_five for select
  using ((select auth.uid()) = user_id or not exists (select 1 from public.profiles p where p.id = user_id and p.is_private));
