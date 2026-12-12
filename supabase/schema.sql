-- PaperSoul: accounts, ratings, reviews and "Want to read" hearts.
-- Run this once in Supabase → SQL Editor → New query → paste → Run.
-- Safe to read: it only creates PaperSoul's own tables and rules.

-- ---------- profiles: one per account, public name only (never the email) ----------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null default 'Reader' check (char_length(display_name) between 1 and 40),
  bio text not null default '' check (char_length(bio) <= 280),
  terms_accepted_at timestamptz,
  created_at timestamptz not null default now()
);

-- A new account gets a profile. Google gives a name; email sign-ups start as "Reader".
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name, terms_accepted_at)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), nullif(trim(new.raw_user_meta_data->>'name'), ''), 'Reader'), 40),
    case when new.raw_user_meta_data->>'consent' is not null then now() end
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- ratings and reviews: one per reader per book ----------
create table public.ratings (
  user_id uuid not null references public.profiles (id) on delete cascade,
  book_slug text not null check (book_slug ~ '^[a-z0-9-]{1,80}$'),
  stars smallint not null check (stars between 1 and 5),
  review text not null default '' check (char_length(review) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, book_slug)
);
create index ratings_book on public.ratings (book_slug, updated_at desc);

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

create trigger ratings_touch before update on public.ratings
  for each row execute function public.touch_updated_at();

-- ---------- hearts: "Want to read", private per reader ----------
create table public.hearts (
  user_id uuid not null references public.profiles (id) on delete cascade,
  book_slug text not null check (book_slug ~ '^[a-z0-9-]{1,80}$'),
  created_at timestamptz not null default now(),
  primary key (user_id, book_slug)
);
create index hearts_book on public.hearts (book_slug);

-- ---------- who may do what (row level security) ----------
alter table public.profiles enable row level security;
alter table public.ratings enable row level security;
alter table public.hearts enable row level security;

create policy "Profiles are public" on public.profiles for select using (true);
create policy "Edit your own profile" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "Ratings are public" on public.ratings for select using (true);
create policy "Add your own rating" on public.ratings for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Edit your own rating" on public.ratings for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Remove your own rating" on public.ratings for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "See your own hearts" on public.hearts for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Add your own hearts" on public.hearts for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Remove your own hearts" on public.hearts for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select on public.profiles, public.ratings to anon, authenticated;
grant update (display_name, bio, terms_accepted_at) on public.profiles to authenticated;
grant insert, update, delete on public.ratings to authenticated;
grant select, insert, delete on public.hearts to authenticated;

-- ---------- public totals per book: counts only, never who ----------
create view public.book_stats as
select s.book_slug,
  (select count(*) from public.hearts h where h.book_slug = s.book_slug)::int as hearts,
  (select count(*) from public.ratings r where r.book_slug = s.book_slug)::int as ratings,
  (select round(avg(r.stars)::numeric, 1) from public.ratings r where r.book_slug = s.book_slug) as avg_stars
from (select book_slug from public.hearts union select book_slug from public.ratings) s;
grant select on public.book_stats to anon, authenticated;

-- ---------- delete my account: removes the login and, through cascades, everything else ----------
create function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
