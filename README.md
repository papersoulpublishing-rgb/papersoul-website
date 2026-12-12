# PaperSoul website

Live at https://papersoul.biz, hosted on GitHub Pages. This is a plain HTML, CSS and JavaScript site, so there is no build step.

## Updating the live site
Commit and push to the `main` branch on GitHub. GitHub Pages publishes the change within a minute or two.

- `CNAME` holds the custom domain. Don't delete it.
- `.nojekyll` makes GitHub serve the files exactly as they are.

## Where things are
- **Books, authors, and the monthly twenty reads:** `assets/js/data.js`.
- **Email and social links** (Reddit, Discord, Telegram): `assets/js/config.js`.
- **Page text:** each `.html` file. The header and footer for every page are in `assets/js/site.js`.
- **Colours and type:** the variables at the top of `assets/css/main.css`.
  - `--leaf` is the logo olive, #757F4C. `--accent` is the darker olive used for text, #5F683B.
- **Logo:** `assets/img/logo.png` is the browser-tab icon. `assets/img/logo-mark.png` is the trimmed logo used in the header and hero. `assets/img/share.png` is the 1200×630 link-preview image.
- **Search engines:** `sitemap.xml` and `robots.txt`. Add new pages to the sitemap.

## Rules for the twenty reads
They are real books from other publishers, chosen by PaperSoul. Never present them as published by PaperSoul, and never add a buy button to them.

## Accounts, ratings and reviews
Built with Supabase. They stay hidden until `supabaseUrl` and `supabaseKey` are set in `assets/js/config.js`. To turn them on, follow `SETUP-ACCOUNTS.md`.
- `assets/js/account.js`: sign-in, the profile page, ratings and reviews, and "Want to read" hearts kept on every device.
- `supabase/schema.sql`: the tables and access rules.
- `signin.html`, `account.html`, `privacy.html` and `terms.html`: the account and legal pages.

## Planned next
"My Top 5", this-or-that polls, community threads, gamification, and events.
