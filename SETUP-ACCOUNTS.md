# Turning on sign-in, ratings and reviews

The code is already on the site and stays hidden until steps 1–5 are done. It takes about 20 minutes. Everything here is free.

## 1. Create the Supabase project
1. Go to https://supabase.com and sign up with the PaperSoul Google account (papersoulpublishing@gmail.com).
2. Click **New project**.
   - Name: `papersoul`
   - Region: **South Asia (Mumbai)**. The Privacy Policy says the data is stored in India.
   - Database password: click **Generate**, then save the password somewhere safe. You won't need it day to day.
3. Wait about 2 minutes while the project starts.

## 2. Create the tables
1. In the left menu, open **SQL Editor**, then click **New query**.
2. Open `supabase/schema.sql` from this folder, copy all of it, paste it in, and click **Run**.
3. It should say "Success. No rows returned."

4. Click **New query** again, paste all of `supabase/2-shelves-top5-votes.sql`, and click **Run**. It adds shelves, favourites and the votes. Until it has run, those features stay hidden.
5. Do the same once more with `supabase/3-any-book.sql`. It lets readers add any book, found through Open Library, to their favourites and shelves.
6. And once more with `supabase/4-progress-goal-private.sql`, for reading progress, the yearly goal and private profiles.
7. Then `supabase/5-top3-authors.sql`, which turns favourites into Top 3 books and Top 3 authors.
8. Then `supabase/6-ratings-any.sql`, which lets readers rate any book, and rate authors with stars.
9. Then `supabase/7-trending.sql`, which picks the three Trending books from what readers add.
10. And `supabase/8-trending-authors.sql`, which does the same for Trending authors.

## 3. Tell Supabase where the site lives
Open **Authentication → URL Configuration**.
- **Site URL:** `https://papersoul.biz`
- **Redirect URLs:** add each of these:
  - `https://papersoul.biz/signin.html`
  - `https://www.papersoul.biz/signin.html`
  - `http://papersoul.biz/signin.html` (only needed until HTTPS is switched on)

Email sign-in, which sends a link with no password, works straight away.

## 4. Turn on "Continue with Google"
1. In Supabase, open **Authentication → Sign In / Providers → Google**. Copy the **Callback URL** it shows, which looks like `https://xxxx.supabase.co/auth/v1/callback`.
2. Go to https://console.cloud.google.com, signed in as the PaperSoul account, and create a project called `PaperSoul`.
3. Open **Google Auth Platform**, then click **Get started**.
   - App name: `PaperSoul`. Support email: the PaperSoul Gmail.
   - Audience: **External**.
4. Under **Branding**, then **Authorised domains**, add `papersoul.biz` and `xxxx.supabase.co`, using your project's own address.
5. Under **Clients**, click **Create client**, then choose **Web application**.
   - Authorised JavaScript origins: `https://papersoul.biz`
   - Authorised redirect URIs: the Callback URL from step 4.1
6. Copy the **Client ID** and **Client secret**. Back in Supabase, open the Google provider, switch it on, paste both values in, and save.
7. In Google, open **Audience** and click **Publish app**, so that anyone can sign in, not only test users.

## 5. Connect the site
In Supabase, open **Project Settings → API Keys** and copy:
- the **Project URL** (`https://xxxx.supabase.co`)
- the **publishable** key (it may be called the **anon** key)

Both are safe to make public. Send them to Claude, or paste them into `assets/js/config.js` as `supabaseUrl` and `supabaseKey`. Then push. The **Sign in** button appears on every page.

**Never** paste the **secret** or **service_role** key anywhere on the site.

## Good to know
- **Emails:** Supabase's built-in email sends only a few sign-in links an hour. That's fine for testing. Before inviting lots of readers, connect a free sender such as Resend under **Authentication → Emails → SMTP Settings**.
- **Sleeping:** a free project pauses after a week with no visitors. Open the Supabase dashboard to wake it.
- **Removing a bad review:** in Supabase, open **Table Editor → ratings**, find the row, and delete it.
