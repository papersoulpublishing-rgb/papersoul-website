-- PaperSoul, part 3: readers can put any book in their Top 5 and on their shelves.
-- Run this once, after 2-shelves-top5-votes.sql: Supabase → SQL Editor → New query → paste → Run.
-- Ratings, reviews and the votes stay on PaperSoul's own list.

-- ---------- books found through Open Library or Google Books, saved so they keep showing ----------
-- id is "ol-" and the Open Library work id, or "gb-" and the Google Books volume id. No reader is recorded here.
create table public.ext_books (
  id text primary key check (id ~ '^(gb-[A-Za-z0-9_-]{4,40}|ol-OL[0-9]{1,12}W)$'),
  title text not null check (char_length(title) between 1 and 300),
  author text not null default '' check (char_length(author) <= 200),
  cover text not null default '' check (cover = '' or cover ~ '^https://(books\.google(usercontent)?\.com|covers\.openlibrary\.org)/'),
  added_at timestamptz not null default now()
);
alter table public.ext_books enable row level security;
create policy "Books are public" on public.ext_books for select using (true);
create policy "Readers can add books" on public.ext_books for insert to authenticated with check (true);
grant select on public.ext_books to anon, authenticated;
grant insert on public.ext_books to authenticated;

-- ---------- hearts, shelves and Top 5 accept those ids too ----------
do $$
declare r record;
begin
  for r in
    select conrelid::regclass as tbl, conname from pg_constraint
    where contype = 'c'
      and conrelid in ('public.hearts'::regclass, 'public.shelves'::regclass, 'public.top_five'::regclass)
      and pg_get_constraintdef(oid) like '%book_slug%'
  loop
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
  end loop;
end $$;

alter table public.hearts add constraint hearts_book_slug_check check (book_slug ~ '^([a-z0-9-]{1,80}|gb-[A-Za-z0-9_-]{4,40}|ol-OL[0-9]{1,12}W)$');
alter table public.shelves add constraint shelves_book_slug_check check (book_slug ~ '^([a-z0-9-]{1,80}|gb-[A-Za-z0-9_-]{4,40}|ol-OL[0-9]{1,12}W)$');
alter table public.top_five add constraint top_five_book_slug_check check (book_slug ~ '^([a-z0-9-]{1,80}|gb-[A-Za-z0-9_-]{4,40}|ol-OL[0-9]{1,12}W)$');
