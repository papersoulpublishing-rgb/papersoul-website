/* PaperSoul accounts: sign-in, profile, ratings and reviews, "Want to read" hearts kept on every device,
   reading shelves, My Top 5 and public reader profiles, and the community's monthly vote and This or That.
   site.js loads this only when supabaseUrl and supabaseKey are set in config.js. */
(async () => {
  const C = window.PS_CONFIG || {}, P = window.PS;
  const { D, esc, lang, track, cover, coverLink, reveal } = P;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const page = document.body.dataset.page;
  const HOME = location.origin + location.pathname.replace(/[^/]*$/, "");
  const RETURN = "ps-return", CONSENT = "ps-consent";
  const SAFE = /^[a-z0-9-]+\.html(#[a-z0-9-]*)?$/i; // only send people back to our own pages
  const on = sel => $$(sel).forEach(el => { el.hidden = false; });

  /* ---------- connect ---------- */
  await new Promise(ok => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js";
    s.onload = s.onerror = ok;
    document.head.append(s);
  });
  if (!window.supabase) { on("[data-acct-down]"); return; }
  const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey, {
    auth: { flowType: "implicit", detectSessionInUrl: true, persistSession: true, autoRefreshToken: true }
  });

  let user = null, profile = null, synced = null;
  let shelf = {}, shelfOK = false; // "reading" or "finished" per book; "Want to read" is the heart list
  const stats = {};
  const name = () => profile?.display_name || "Reader";
  const when = d => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const starRow = n => `<span class="rv-stars" role="img" aria-label="${n} out of 5">${"★".repeat(n)}<span>${"★".repeat(5 - n)}</span></span>`;
  const bookOf = slug => D.books.find(b => b.slug === slug);
  const authorName = b => P.authorOf(b)?.name || "";
  const titleLink = slug => { const b = bookOf(slug); return `<a href="book.html#${esc(slug)}"${lang(b?.title)}>${esc(b?.title || slug)}</a>`; };
  const reads = D.books.filter(b => !b.ours);
  const SHELVES = [["want", "Want to read"], ["reading", "Reading now"], ["finished", "Finished"]];

  // "2026-12" for the month on the Books page; the monthly vote belongs to it
  const monthKey = () => {
    const L = D.lineup || {}, d = new Date(`${L.month} 1, ${L.year}`);
    const t = isNaN(d) ? new Date() : d;
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}`;
  };
  // "2026-w50": This or That changes every Monday
  const weekKey = (d = new Date()) => {
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
    const y = t.getUTCFullYear(), w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7);
    return `${y}-w${String(w).padStart(2, "0")}`;
  };
  // The same five pairs for everyone this week, from a shuffle seeded by the week
  const weekPairs = wk => {
    let h = 1779033703 ^ wk.length;
    for (const c of wk) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = h << 13 | h >>> 19; }
    const rnd = () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
    const bs = [...reads];
    for (let i = bs.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [bs[i], bs[j]] = [bs[j], bs[i]]; }
    const out = [];
    for (let i = 0; i + 1 < bs.length && out.length < 5; i += 2) out.push({ key: `${wk}:${[bs[i].slug, bs[i + 1].slug].sort().join("~")}`, a: bs[i], b: bs[i + 1] });
    return out;
  };
  const pct = (n, all) => all ? Math.round(n / all * 100) : 0;

  /* ---------- any book: PaperSoul's own list first, then Open Library or Google Books ---------- */
  const isExt = s => /^(gb|ol)-/.test(s);
  const ext = {}; // "ol-…" or "gb-…" → { title, author, cover }, from the ext_books table or a search
  const loadExt = async slugs => {
    const need = [...new Set(slugs)].filter(s => isExt(s) && !ext[s]);
    if (!need.length) return;
    const { data } = await sb.from("ext_books").select("id, title, author, cover").in("id", need);
    (data || []).forEach(r => { ext[r.id] = r; });
  };
  const info = slug => {
    const b = bookOf(slug);
    if (b) return { slug, title: b.title, author: authorName(b), site: b };
    const e = ext[slug];
    return e ? { slug, title: e.title, author: e.author, cover: e.cover } : null;
  };
  const toneOf = s => [...s].reduce((h, c) => h + c.charCodeAt(0), 0) % 6;
  const anyCover = i => i.site ? cover(i.site) : i.cover
    ? `<div class="cover has-img"><img src="${esc(i.cover)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"></div>`
    : `<div class="cover tone-${toneOf(i.slug)}"><span class="cv-t"${lang(i.title)}>${esc(i.title)}</span><span class="cv-a"${lang(i.author)}>${esc(i.author)}</span></div>`;
  // PaperSoul's books link to their page; other books have no page here, so their title is plain text
  const anyTitle = i => i.site ? titleLink(i.slug) : `<span class="ext-t"${lang(i.title)}>${esc(i.title)}</span>`;
  const card = (i, sub, n) => `<article data-reveal style="--i:${n % 4}">${i.site ? coverLink(i.site) : `<div class="cv-link">${anyCover(i)}</div>`}
      <div class="cap"><div>${i.site ? `<a href="book.html#${esc(i.slug)}"${lang(i.title)}>${esc(i.title)}</a>` : `<b class="cap-t"${lang(i.title)}>${esc(i.title)}</b>`}<span>${sub}</span></div></div></article>`;
  // Open Library needs no key. Google Books is used first only once a key is set in config.js (googleBooksKey).
  const EXT_ID = /^(gb-[A-Za-z0-9_-]{4,40}|ol-OL[0-9]{1,12}W)$/, EXT_COVER = /^https:\/\/(books\.google(usercontent)?\.com|covers\.openlibrary\.org)\//;
  const fromOpenLibrary = async q => {
    const r = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=20&fields=key,title,author_name,cover_i`);
    if (!r.ok) throw new Error(r.status);
    return ((await r.json()).docs || []).map(d => ({
      slug: `ol-${(d.key || "").split("/").pop()}`, title: d.title || "", author: (d.author_name || []).slice(0, 3).join(", "),
      cover: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : ""
    }));
  };
  const fromGoogle = async q => {
    const r = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=20&printType=books&key=${encodeURIComponent(C.googleBooksKey)}&fields=items(id,volumeInfo(title,authors,imageLinks/thumbnail))`);
    if (!r.ok) throw new Error(r.status);
    return ((await r.json()).items || []).map(v => ({
      slug: `gb-${v.id}`, title: v.volumeInfo?.title || "", author: (v.volumeInfo?.authors || []).slice(0, 3).join(", "),
      cover: (v.volumeInfo?.imageLinks?.thumbnail || "").replace(/^http:/, "https:").replace("&edge=curl", "")
    }));
  };
  let searchedWith = "";
  const searchBooks = async q => {
    const t = q.toLowerCase();
    const ours = D.books.filter(b => [b.title, b.coverWord, authorName(b)].some(s => (s || "").toLowerCase().includes(t))).map(b => info(b.slug));
    let raw;
    if (C.googleBooksKey) { try { raw = await fromGoogle(q); searchedWith = "Google Books"; } catch {} }
    if (!raw) { raw = await fromOpenLibrary(q); searchedWith = "Open Library"; }
    const seen = new Set(ours.map(i => `${i.title}|${i.author}`.toLowerCase()));
    const found = [];
    for (const x of raw) {
      x.title = x.title.trim().slice(0, 300); x.author = x.author.slice(0, 200);
      if (!EXT_COVER.test(x.cover)) x.cover = "";
      const key = `${x.title}|${x.author}`.toLowerCase();
      if (!x.title || !EXT_ID.test(x.slug) || seen.has(key)) continue; // one result per book, not one per edition
      seen.add(key);
      found.push(x);
    }
    return [...ours, ...found.slice(0, 10)];
  };
  // a searched book is saved to ext_books first, so it shows for everyone, on every device
  const keepExt = async i => {
    if (!isExt(i.slug)) return true;
    ext[i.slug] = { title: i.title, author: i.author, cover: i.cover };
    const { error } = await sb.from("ext_books").upsert({ id: i.slug, title: i.title, author: i.author, cover: i.cover }, { onConflict: "id", ignoreDuplicates: true });
    return !error;
  };

  /* ---------- header: "Sign in", or your initial and name ---------- */
  const navUl = $("#nav ul");
  const chip = document.createElement("li");
  chip.className = "nav-acct";
  const drawChip = () => {
    if (!navUl) return;
    if (!chip.isConnected) navUl.append(chip);
    const cur = ["account", "signin"].includes(page) ? ' aria-current="page"' : "";
    chip.innerHTML = user
      ? `<a class="acct" href="account.html"${cur}><span class="av" aria-hidden="true">${esc(name().trim().charAt(0).toUpperCase() || "R")}</span><span${lang(name())}>${esc(name())}</span></a>`
      : `<a href="signin.html" data-signin${cur}>Sign in</a>`;
  };
  document.addEventListener("click", e => {
    if (!e.target.closest("[data-signin]") || ["signin", "account"].includes(page)) return;
    const here = (location.pathname.split("/").pop() || "index.html") + location.hash;
    try { localStorage.setItem(RETURN, SAFE.test(here) ? here : "index.html"); } catch {}
  });

  /* ---------- who is signed in ---------- */
  const loadProfile = async () => {
    const { data } = await sb.from("profiles").select("display_name, bio, terms_accepted_at, created_at").eq("id", user.id).maybeSingle();
    profile = data;
    if (profile && !profile.terms_accepted_at && localStorage.getItem(CONSENT)) {
      const at = new Date().toISOString();
      await sb.from("profiles").update({ terms_accepted_at: at }).eq("id", user.id);
      profile.terms_accepted_at = at;
    }
  };

  // Hearts saved in this browser before signing in join the account, and the account's hearts show here.
  const syncHearts = async () => {
    if (synced === user.id) return;
    synced = user.id;
    const { data, error } = await sb.from("hearts").select("book_slug").eq("user_id", user.id);
    if (error) return;
    const remote = data.map(r => r.book_slug), local = P.getList();
    const add = local.filter(s => !remote.includes(s) && bookOf(s));
    if (add.length) await sb.from("hearts").upsert(add.map(book_slug => ({ user_id: user.id, book_slug })), { onConflict: "user_id,book_slug", ignoreDuplicates: true });
    const all = [...new Set([...local, ...remote.filter(bookOf)])]; // this browser's list holds PaperSoul's books only
    try { localStorage.setItem(P.LIST, JSON.stringify(all)); } catch {}
    $$("[data-want]").forEach(x => {
      const o = all.includes(x.dataset.want);
      x.setAttribute("aria-pressed", o);
      const t = $(".want-t", x); if (t) t.textContent = o ? "On your list" : "Want to read";
    });
    dispatchEvent(new Event("ps-list"));
  };

  addEventListener("ps-list", async e => {
    const d = e.detail;
    if (!d || !user) return;
    drawShelf(d.slug);
    if (stats[d.slug]) { stats[d.slug].hearts = Math.max(0, stats[d.slug].hearts + (d.on ? 1 : -1)); drawStats(d.slug); }
    if (d.on) await sb.from("hearts").upsert({ user_id: user.id, book_slug: d.slug }, { onConflict: "user_id,book_slug", ignoreDuplicates: true });
    else await sb.from("hearts").delete().eq("user_id", user.id).eq("book_slug", d.slug);
    // a book sits on one shelf: hearting it again takes it off "Reading now" or "Finished"
    if (d.on && shelf[d.slug]) {
      delete shelf[d.slug];
      drawShelf(d.slug);
      await sb.from("shelves").delete().eq("user_id", user.id).eq("book_slug", d.slug);
    }
  });

  const loadShelves = async () => {
    const { data, error } = await sb.from("shelves").select("book_slug, status").eq("user_id", user.id);
    shelfOK = !error;
    shelf = Object.fromEntries((data || []).map(r => [r.book_slug, r.status]));
  };

  const setUser = async u => {
    user = u; profile = null; shelf = {};
    if (user) { await Promise.all([loadProfile(), loadShelves()]); await syncHearts(); }
    drawChip();
  };

  /* ---------- book page: Want to read, Reading now, Finished ---------- */
  const shelfOf = slug => shelf[slug] || (P.getList().includes(slug) ? "want" : "");
  const drawShelf = slug => {
    const el = $(`[data-shelf="${CSS.escape(slug)}"]`);
    if (!el) return;
    const big = $(`#book .actions [data-want="${CSS.escape(slug)}"]`);
    const ok = !!user && shelfOK;
    el.hidden = !ok;
    if (big) big.hidden = ok; // signed in, the three shelves replace the single heart
    if (!ok) return;
    const cur = shelfOf(slug);
    el.innerHTML = `<div class="tabs shelf-tabs" role="group" aria-label="Your shelf">${SHELVES.map(([k, t]) => `<button type="button" data-shelf-set="${k}" aria-pressed="${cur === k}">${t}</button>`).join("")}</div>
      ${cur === "finished" ? `<button class="link-btn" type="button" data-goto-rate>Rate it</button>` : ""}`;
  };
  // the heart button does the work, so the list, the counts and GoatCounter stay in step
  const setHeart = (slug, on) => {
    if (P.getList().includes(slug) !== on) $(`[data-want="${CSS.escape(slug)}"]`)?.click();
  };
  const setShelf = async (slug, k) => {
    const next = shelfOf(slug) === k ? "" : k, was = shelf[slug];
    if (next === "reading" || next === "finished") {
      shelf[slug] = next;
      setHeart(slug, false);
      drawShelf(slug);
      const { error } = await sb.from("shelves").upsert({ user_id: user.id, book_slug: slug, status: next }, { onConflict: "user_id,book_slug" });
      if (error) { if (was) shelf[slug] = was; else delete shelf[slug]; drawShelf(slug); return; }
      track(`shelf-${next}/${slug}`);
      return;
    }
    if (was) {
      delete shelf[slug];
      sb.from("shelves").delete().eq("user_id", user.id).eq("book_slug", slug);
    }
    setHeart(slug, next === "want");
    drawShelf(slug);
  };
  document.addEventListener("click", e => {
    const s = e.target.closest("[data-shelf-set]");
    if (s && user) return setShelf(s.closest("[data-shelf]").dataset.shelf, s.dataset.shelfSet);
    if (e.target.closest("[data-goto-rate]")) $("#ratings")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  /* ---------- book page: totals, your rating, everyone's reviews ---------- */
  const drawStats = slug => {
    const el = $(`[data-stats="${CSS.escape(slug)}"]`);
    if (!el) return;
    const s = stats[slug] || {};
    const bits = [];
    if (s.ratings) bits.push(`<span><b>★ ${esc(s.avg_stars)}</b> · ${s.ratings} ${s.ratings === 1 ? "rating" : "ratings"}</span>`);
    if (s.hearts) bits.push(`<span>♡ ${s.hearts} want to read</span>`);
    el.innerHTML = bits.join("");
    el.hidden = !bits.length;
  };

  const rateForm = mine => `<form class="rate-form" novalidate>
      <fieldset class="stars-in"><legend>Your rating</legend>
        <div class="stars-row">${[5, 4, 3, 2, 1].map(n => `<input type="radio" id="st${n}" name="stars" value="${n}"${mine?.stars === n ? " checked" : ""}><label for="st${n}" title="${n} of 5"><span class="sr">${n} ${n === 1 ? "star" : "stars"}</span><span aria-hidden="true">★</span></label>`).join("")}</div>
      </fieldset>
      <div class="field"><label for="rv-text">A few words, if you like</label><textarea id="rv-text" name="review" maxlength="2000" placeholder="What stayed with you?">${esc(mine?.review || "")}</textarea></div>
      <div class="actions"><button class="btn" type="submit">${mine ? "Update" : "Post"}</button>${mine ? `<button class="btn ghost" type="button" data-unrate>Remove mine</button>` : ""}</div>
      <p class="status" role="status"></p>
    </form>`;

  const reviewItem = r => {
    const who = r.profiles?.display_name || "Reader", me = user && r.user_id === user.id;
    return `<article class="review${me ? " mine" : ""}">
        <header><b><a class="rv-who" href="reader.html#${esc(r.user_id)}"${lang(who)}>${esc(who)}</a>${me ? " <em>(you)</em>" : ""}</b>${starRow(r.stars)}<time class="small" datetime="${esc(r.updated_at)}">${when(r.updated_at)}</time></header>
        <p${lang(r.review)}>${esc(r.review)}</p>
        ${me || !C.email ? "" : `<a class="small rv-report" href="mailto:${esc(C.email)}?subject=${encodeURIComponent(`Report a review on ${r.book_slug}`)}&body=${encodeURIComponent(`Review by ${who}, ${when(r.updated_at)}.\n\nWhat's wrong with it:\n`)}">Report</a>`}
      </article>`;
  };

  const renderBook = async () => {
    const sec = $("#ratings");
    if (!sec) return;
    const slug = sec.dataset.book;
    drawShelf(slug);
    const [st, rv, my] = await Promise.all([
      sb.from("book_stats").select("hearts, ratings, avg_stars").eq("book_slug", slug).maybeSingle(),
      sb.from("ratings").select("user_id, book_slug, stars, review, updated_at, profiles(display_name)").eq("book_slug", slug).neq("review", "").order("updated_at", { ascending: false }).limit(50),
      user ? sb.from("ratings").select("stars, review").eq("book_slug", slug).eq("user_id", user.id).maybeSingle() : Promise.resolve({ data: null })
    ]);
    if ($("#ratings") !== sec) return; // the reader moved to another book meanwhile
    stats[slug] = st.data || { hearts: 0, ratings: 0, avg_stars: null };
    drawStats(slug);
    const s = stats[slug], list = rv.data || [], mine = my.data;
    sec.innerHTML = `<div class="more-h"><h2>Ratings.</h2><span class="small">${s.ratings ? `★ ${esc(s.avg_stars)} from ${s.ratings} ${s.ratings === 1 ? "reader" : "readers"}` : "No ratings yet."}</span></div>
      <div class="rate-grid">
        <div class="rate-me">${user ? rateForm(mine) : `<div class="mail-card"><p class="small">Read it?</p><h3 class="card-h">Tell other readers what you thought.</h3><div class="actions"><a class="btn" href="signin.html" data-signin>Sign in to rate it</a></div></div>`}</div>
        <div class="reviews">${list.length ? list.map(reviewItem).join("") : `<p class="rv-empty">No reviews yet. ${user ? "Be the first." : ""}</p>`}</div>
      </div>`;
    sec.hidden = false;
    const f = $(".rate-form", sec);
    if (!f) return;
    const status = $("[role=status]", f);
    f.addEventListener("submit", async e => {
      e.preventDefault();
      const stars = +(new FormData(f).get("stars") || 0), review = f.review.value.trim();
      if (!stars) { status.textContent = "Pick from one to five stars."; return; }
      $("button[type=submit]", f).disabled = true;
      status.textContent = "Saving…";
      const { error } = await sb.from("ratings").upsert({ user_id: user.id, book_slug: slug, stars, review }, { onConflict: "user_id,book_slug" });
      if (error) { status.textContent = "That didn't save. Please try again."; $("button[type=submit]", f).disabled = false; return; }
      track(`rated/${slug}`);
      renderBook();
    });
    $("[data-unrate]", f)?.addEventListener("click", async () => {
      await sb.from("ratings").delete().eq("user_id", user.id).eq("book_slug", slug);
      renderBook();
    });
  };

  /* ---------- sign-in page ---------- */
  const goBack = () => {
    let next = "account.html";
    try { const r = localStorage.getItem(RETURN); if (r && SAFE.test(r)) next = r; localStorage.removeItem(RETURN); } catch {}
    location.replace(next);
  };

  const signinPage = () => {
    if (user) return goBack();
    on("[data-acct-on]");
    const status = $("#si-status"), consent = $("#si-consent"), cErr = $("#si-consent-err");
    // a link that failed or expired comes back with the reason in the address
    const h = new URLSearchParams(location.hash.slice(1));
    if (h.get("error_description")) status.textContent = `${h.get("error_description").replace(/\+/g, " ")}. Please try again.`;
    const agreed = () => {
      const ok = consent.checked;
      cErr.textContent = ok ? "" : "Please tick the box to continue.";
      consent.setAttribute("aria-invalid", ok ? "false" : "true");
      if (!ok) consent.focus();
      else try { localStorage.setItem(CONSENT, "v1"); } catch {}
      return ok;
    };
    consent.addEventListener("change", () => { if (consent.checked) { cErr.textContent = ""; consent.setAttribute("aria-invalid", "false"); } });
    $("#si-google").addEventListener("click", async () => {
      if (!agreed()) return;
      status.textContent = "Opening Google…";
      const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: HOME + "signin.html" } });
      if (error) status.textContent = "Google sign-in isn't working right now. Try email instead.";
    });
    const form = $("#si-form"), email = $("#si-email"), eErr = $("#si-email-err");
    form.addEventListener("submit", async e => {
      e.preventDefault();
      const v = email.value.trim();
      const bad = !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
      eErr.textContent = bad ? "Please enter a valid email." : "";
      email.setAttribute("aria-invalid", bad ? "true" : "false");
      if (bad) return email.focus();
      if (!agreed()) return;
      const btn = $("button[type=submit]", form);
      btn.disabled = true;
      status.textContent = "Sending your link…";
      const { error } = await sb.auth.signInWithOtp({ email: v, options: { emailRedirectTo: HOME + "signin.html", data: { consent: "v1" } } });
      btn.disabled = false;
      if (error) { status.textContent = /rate|many|seconds/i.test(error.message) ? "Too many tries. Please wait a minute and try again." : "That didn't go through. Please try again."; return; }
      form.hidden = true;
      status.innerHTML = `Check your inbox. We sent a sign-in link to <b>${esc(v)}</b>. It works once, for one hour.`;
      track("signin-email-sent");
    });
  };

  /* ---------- account page ---------- */
  const accountPage = async () => {
    const root = $("#account");
    if (!user) { try { localStorage.setItem(RETURN, SAFE.test("account.html" + location.hash) ? "account.html" + location.hash : "account.html"); } catch {} return location.replace("signin.html"); }
    const [rt, ht, sh, tf] = await Promise.all([
      sb.from("ratings").select("book_slug, stars, review, updated_at").eq("user_id", user.id).order("updated_at", { ascending: false }),
      sb.from("hearts").select("book_slug, created_at").eq("user_id", user.id),
      sb.from("shelves").select("book_slug, status, updated_at").eq("user_id", user.id),
      sb.from("top_five").select("place, book_slug").eq("user_id", user.id).order("place")
    ]);
    const mine = rt.data || [], hearts = ht.data || [];
    const extras = !sh.error && !tf.error; // false until the part 2 tables exist
    // every book on a shelf, newest first: "want" comes from hearts, the other two from shelves
    let rows = [...hearts.map(r => ({ slug: r.book_slug, k: "want", at: r.created_at })), ...(sh.data || []).map(r => ({ slug: r.book_slug, k: r.status, at: r.updated_at }))].sort((x, y) => (y.at > x.at ? 1 : -1));
    let top = (tf.data || []).map(r => r.book_slug), results = [];
    await loadExt([...rows.map(r => r.slug), ...top]);
    const posOf = slug => rows.find(r => r.slug === slug)?.k || "";
    const count = k => rows.filter(r => r.k === k && info(r.slug)).length;
    const shelfK = k => k === "reading" || k === "finished";
    const orRaw = s => info(s) || { slug: s, title: s, author: "" };

    root.innerHTML = `
      <div class="acct-head">
        <p class="small">Signed in as ${esc(user.email || "you")}</p>
        <h1>Hello, <em${lang(name())}>${esc(name())}</em>.</h1>
      </div>
      <div class="split top acct-split">
        <form class="form acct-form" id="pf" novalidate>
          <h2>Your profile.</h2>
          <p class="hint">Your name shows next to your reviews. Your email never does.</p>
          <div class="field"><label for="pf-name">Name</label><input id="pf-name" name="display_name" maxlength="40" autocomplete="nickname" value="${esc(name())}" required><span class="err" id="pf-name-err"></span></div>
          <div class="field"><label for="pf-bio">About you <span class="small">(optional)</span></label><textarea id="pf-bio" name="bio" maxlength="280" placeholder="Reader, poet, Premchand fan…">${esc(profile?.bio || "")}</textarea></div>
          <div class="actions"><button class="btn" type="submit">Save</button></div>
          <p class="status" role="status"></p>
        </form>
        <aside class="mail-card acct-card" id="acct-card"></aside>
      </div>
      ${extras ? `<section class="sec" id="find">
        <div class="more-h"><h2>Add any book.</h2><span class="small">Search by title or author, in Hindi or English.</span></div>
        <form class="find-form" id="find-form" role="search" novalidate>
          <label class="sr" for="find-q">Search for a book</label>
          <div class="si-row"><input id="find-q" type="search" maxlength="120" placeholder="Ruskin Bond, गुनाहों का देवता, The Alchemist…" autocomplete="off"><button class="btn" type="submit">Search</button></div>
        </form>
        <p class="status" role="status" id="find-status"></p>
        <ul class="find-list" id="find-list"></ul>
      </section>
      <section class="sec">
        <div class="more-h"><h2>Your shelves.</h2><span class="small">Only you can see these.</span></div>
        <div class="shelves" id="shelves"></div>
      </section>
      <section class="sec" id="top5">
        <div class="more-h"><h2>Your Top 5.</h2><a class="link" href="reader.html#${esc(user.id)}">See it on your profile</a></div>
        <div id="t5"></div>
        <p class="status" role="status" id="t5-status"></p>
      </section>` : ""}
      <section class="sec">
        <div class="more-h"><h2>Your ratings.</h2></div>
        ${mine.length ? `<ul class="my-ratings">${mine.map(r => { const b = bookOf(r.book_slug); return `<li><a href="book.html#${esc(r.book_slug)}"${lang(b?.title)}>${esc(b?.title || r.book_slug)}</a>${starRow(r.stars)}<time class="small">${when(r.updated_at)}</time></li>`; }).join("")}</ul>` : `<p class="rv-empty">Nothing rated yet. Open any book and give it stars.</p>`}
      </section>
      <section class="sec acct-data">
        <h2>Your data.</h2>
        <p class="lede">It's yours. Take a copy, or delete it all.</p>
        <div class="actions">
          <button class="btn ghost" type="button" data-act="download">Download my data</button>
          <button class="btn ghost" type="button" data-act="signout">Sign out</button>
          <button class="btn ghost danger" type="button" data-act="delete">Delete my account</button>
        </div>
        <p class="status" role="status" id="acct-status"></p>
        <p class="small acct-legal">Read the <a href="privacy.html">Privacy Policy</a> and <a href="terms.html">Terms</a>.</p>
      </section>`;

    const drawCard = () => {
      $("#acct-card").innerHTML = `<p class="small">Your shelf</p>
        ${extras ? `<p class="acct-num"><b>${count("reading")}</b> reading now</p>` : ""}
        <p class="acct-num"><b>${extras ? count("want") : hearts.length}</b> want to read</p>
        ${extras ? `<p class="acct-num"><b>${count("finished")}</b> finished</p>` : ""}
        <p class="acct-num"><b>${mine.length}</b> rated</p>
        <div class="actions"><a class="btn" href="reader.html#${esc(user.id)}">See your profile</a>${extras ? `<button class="btn ghost" type="button" data-act="find">Add a book</button>` : `<a class="btn ghost" href="books.html">Find a book</a>`}</div>`;
    };
    const moveSel = (slug, k) => `<label class="sr" for="mv-${esc(slug)}">Move to</label><select class="shelf-move" id="mv-${esc(slug)}" data-move="${esc(slug)}">${SHELVES.map(([v, t]) => `<option value="${v}"${v === k ? " selected" : ""}>${t}</option>`).join("")}<option value="">Remove</option></select>`;
    const drawShelves = () => {
      $("#shelves").innerHTML = [SHELVES[1], SHELVES[0], SHELVES[2]].map(([k, t]) => {
        const list = rows.filter(r => r.k === k).map(r => info(r.slug)).filter(Boolean);
        return `<div><h3>${t} <span class="small">${list.length}</span></h3>${list.length
          ? `<ul class="shelf-list">${list.map(i => `<li><div>${anyTitle(i)}<span class="small"${lang(i.author)}>${esc(i.author)}</span></div>${moveSel(i.slug, k)}</li>`).join("")}</ul>`
          : `<p class="rv-empty">Nothing here yet.</p>`}</div>`;
      }).join("");
    };
    const drawTop = () => {
      const ctl = (a, n, label, ok, sym) => `<button class="icon-btn" type="button" data-t5="${a}" data-n="${n}" aria-label="${label}"${ok ? "" : " disabled"}>${sym}</button>`;
      $("#t5").innerHTML = (top.length ? `<ol class="t5">${top.map((s, n) => { const i = orRaw(s); return `<li><div class="t5-b">${anyTitle(i)}<span class="small"${lang(i.author)}>${esc(i.author)}</span></div>
          <span class="t5-ctl">${ctl("up", n, `Move ${esc(i.title)} up`, n > 0, "↑")}${ctl("down", n, `Move ${esc(i.title)} down`, n < top.length - 1, "↓")}${ctl("x", n, `Remove ${esc(i.title)}`, true, "×")}</span></li>`; }).join("")}</ol>` : "")
        + (top.length < 5 ? `<p class="hint t5-hint">${top.length ? `Room for ${5 - top.length} more.` : "Your five favourite books, best first."} Search above, then tap <b>Top 5</b>.</p>` : "");
    };
    const chip = (i, k, t) => `<button class="btn ghost sm" type="button" data-add="${k}" data-slug="${esc(i.slug)}" aria-pressed="${k === "top" ? top.includes(i.slug) : posOf(i.slug) === k}">${t}</button>`;
    const drawFind = () => {
      $("#find-list").innerHTML = results.map(i => `<li>
          <div class="find-cv">${anyCover(i)}</div>
          <div class="find-b">
            <p class="find-t">${anyTitle(i)}</p>
            <p class="small"${lang(i.author)}>${esc(i.author)}${i.site ? `${i.author ? " · " : ""}on PaperSoul's list` : ""}</p>
            <div class="find-acts">${chip(i, "top", "Top 5")}${SHELVES.map(([k, t]) => chip(i, k, t)).join("")}</div>
          </div>
        </li>`).join("");
    };

    // Top 5 saves itself after every change, one save at a time
    let saving = Promise.resolve();
    const saveTop = () => {
      const picks = [...top], st = $("#t5-status");
      st.textContent = "Saving…";
      saving = saving.then(async () => {
        const del = await sb.from("top_five").delete().eq("user_id", user.id);
        const ins = !del.error && picks.length ? await sb.from("top_five").insert(picks.map((book_slug, i) => ({ user_id: user.id, place: i + 1, book_slug }))) : {};
        st.textContent = del.error || ins.error ? "That didn't save. Please refresh the page and try again." : "Saved.";
      });
      track("top-five-saved");
    };
    const moveTo = async (slug, k) => {
      const cur = posOf(slug);
      if (cur === k) return;
      rows = rows.filter(r => r.slug !== slug);
      if (k) rows.unshift({ slug, k, at: new Date().toISOString() });
      if (shelfK(k)) shelf[slug] = k; else delete shelf[slug];
      if (bookOf(slug)) { // keep this browser's heart list in step for PaperSoul's books
        const l = P.getList().filter(s => s !== slug);
        if (k === "want") l.push(slug);
        try { localStorage.setItem(P.LIST, JSON.stringify(l)); } catch {}
      }
      drawShelves(); drawFind(); drawCard();
      const ops = [];
      if (cur === "want") ops.push(sb.from("hearts").delete().eq("user_id", user.id).eq("book_slug", slug));
      if (shelfK(cur) && !shelfK(k)) ops.push(sb.from("shelves").delete().eq("user_id", user.id).eq("book_slug", slug));
      if (k === "want") ops.push(sb.from("hearts").upsert({ user_id: user.id, book_slug: slug }, { onConflict: "user_id,book_slug", ignoreDuplicates: true }));
      if (shelfK(k)) ops.push(sb.from("shelves").upsert({ user_id: user.id, book_slug: slug, status: k }, { onConflict: "user_id,book_slug" }));
      const res = await Promise.all(ops);
      if (res.some(r => r.error)) $("#find-status").textContent = "Something didn't save. Please refresh the page and try again.";
      else if (k) track(`shelf-${k}`);
    };

    drawCard();
    if (extras) {
      drawShelves(); drawTop();
      let seq = 0;
      $("#find-form").addEventListener("submit", async e => {
        e.preventDefault();
        const q = $("#find-q").value.trim(), st = $("#find-status"), my = ++seq;
        if (q.length < 2) { st.textContent = "Type at least two letters."; return; }
        st.textContent = "Searching…";
        try {
          const r = await searchBooks(q);
          if (my !== seq) return; // a newer search is on its way
          results = r;
          drawFind();
          st.innerHTML = r.length ? `${r.length} found. <span class="find-credit">Book search by ${searchedWith}.</span>` : "Nothing found. Try the author's name, or fewer words.";
        } catch { if (my === seq) st.textContent = "Search isn't working right now. Please try again in a minute."; }
      });
      $("#find-list").addEventListener("click", async e => {
        const b = e.target.closest("[data-add]");
        if (!b) return;
        const i = results.find(r => r.slug === b.dataset.slug), k = b.dataset.add, st = $("#find-status");
        if (!i) return;
        if (!(await keepExt(i))) { st.textContent = "That didn't save. Please try again."; return; }
        if (k === "top") {
          if (top.includes(i.slug)) { top = top.filter(s => s !== i.slug); st.textContent = "Taken out of your Top 5."; }
          else if (top.length >= 5) { st.textContent = "Your Top 5 is full. Remove one below first."; return; }
          else { top.push(i.slug); st.textContent = `Added to your Top 5 at number ${top.length}.`; }
          drawTop(); drawFind(); saveTop();
          return;
        }
        const next = posOf(i.slug) === k ? "" : k; // tapping the shelf it's on takes it off
        await moveTo(i.slug, next);
        st.textContent = next ? `Added to ${SHELVES.find(s => s[0] === next)[1]}.` : "Taken off your shelves.";
      });
      $("#shelves").addEventListener("change", e => { const s = e.target.closest("[data-move]"); if (s) moveTo(s.dataset.move, s.value); });
      $("#t5").addEventListener("click", e => {
        const b = e.target.closest("[data-t5]");
        if (!b) return;
        const n = +b.dataset.n;
        if (b.dataset.t5 === "x") top.splice(n, 1);
        else { const m = b.dataset.t5 === "up" ? n - 1 : n + 1; [top[n], top[m]] = [top[m], top[n]]; }
        drawTop(); drawFind(); saveTop();
        $(`[data-t5="${b.dataset.t5}"][data-n="${b.dataset.t5 === "up" ? n - 1 : b.dataset.t5 === "down" ? n + 1 : n}"]`, $("#t5"))?.focus(); // keep the keyboard where it was
      });
    }

    const pf = $("#pf"), pst = $("[role=status]", pf);
    pf.addEventListener("submit", async e => {
      e.preventDefault();
      const dn = pf.display_name.value.trim(), bio = pf.bio.value.trim();
      $("#pf-name-err").textContent = dn ? "" : "Please add a name.";
      pf.display_name.setAttribute("aria-invalid", dn ? "false" : "true");
      if (!dn) return pf.display_name.focus();
      pst.textContent = "Saving…";
      const { error } = await sb.from("profiles").update({ display_name: dn, bio }).eq("id", user.id);
      if (error) { pst.textContent = "That didn't save. Please try again."; return; }
      profile = { ...profile, display_name: dn, bio };
      drawChip();
      $(".acct-head em").textContent = dn;
      pst.textContent = "Saved.";
    });
    if (location.hash === "#top5") $("#top5")?.scrollIntoView({ block: "start" });

    const ast = $("#acct-status");
    root.onclick = async e => {
      const act = e.target.closest("[data-act]")?.dataset.act;
      if (act === "find") { $("#find")?.scrollIntoView({ behavior: "smooth", block: "start" }); $("#find-q")?.focus({ preventScroll: true }); }
      if (act === "download") {
        const [tv, mv] = await Promise.all([
          sb.from("tot_votes").select("pair_key, pick, created_at").eq("user_id", user.id),
          sb.from("month_votes").select("month, book_slug, updated_at").eq("user_id", user.id)
        ]);
        const data = { email: user.email, joined: user.created_at, profile, ratings: mine, shelves: rows.map(r => ({ book: r.slug, title: orRaw(r.slug).title, shelf: r.k, since: r.at })), top_five: top.map((s, n) => ({ place: n + 1, book: s, title: orRaw(s).title })), this_or_that: tv.data || [], monthly_votes: mv.data || [], exported: new Date().toISOString() };
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
        a.download = "papersoul-my-data.json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      }
      if (act === "signout") { await sb.auth.signOut(); location.href = "index.html"; }
      if (act === "delete") {
        if (!confirm("Delete your PaperSoul account?\n\nYour profile, ratings, reviews, shelves, Top 5 and votes will be removed for good. This can't be undone.")) return;
        ast.textContent = "Deleting…";
        const { error } = await sb.rpc("delete_my_account");
        if (error) { ast.textContent = `That didn't work. Please write to ${C.email || "us"} and we'll delete it by hand.`; return; }
        await sb.auth.signOut();
        try { localStorage.removeItem(P.LIST); localStorage.removeItem(CONSENT); } catch {}
        location.replace("index.html");
      }
    };
  };

  /* ---------- community: the monthly vote ---------- */
  const renderVote = async () => {
    const sec = $("#vote");
    if (!sec) return;
    const mk = monthKey();
    const [st, my] = await Promise.all([
      sb.from("month_vote_stats").select("book_slug, votes").eq("month", mk),
      user ? sb.from("month_votes").select("book_slug").eq("user_id", user.id).eq("month", mk).maybeSingle() : Promise.resolve({ data: null })
    ]);
    if (st.error) { sec.hidden = true; return; }
    const votes = Object.fromEntries(st.data.map(r => [r.book_slug, r.votes]));
    let mine = my.data?.book_slug || "", busy = false;
    // most votes first; the order then stays put while people vote
    const order = [...reads].sort((x, y) => (votes[y.slug] || 0) - (votes[x.slug] || 0));
    const draw = () => {
      const all = Object.values(votes).reduce((s, n) => s + n, 0), top = Math.max(1, ...Object.values(votes));
      sec.innerHTML = `<div class="more-h"><h2>Book of the month.</h2><span class="small">${all} ${all === 1 ? "vote" : "votes"} so far</span></div>
        <p class="lede vote-lede">Vote for the read we'll all talk about in ${esc(P.lineupMonth)}. ${user ? "You can change your vote." : ""}</p>
        <ol class="vote-list">${order.map(b => {
          const n = votes[b.slug] || 0, me = mine === b.slug;
          return `<li${me ? ' class="mine"' : ""}>
            <span class="vote-t">${titleLink(b.slug)} <span class="small"${lang(authorName(b))}>${esc(authorName(b))}</span></span>
            <span class="vote-bar" aria-hidden="true"><i style="width:${n / top * 100}%"></i></span>
            <span class="vote-n">${n}</span>
            ${user ? `<button class="btn ghost sm" type="button" data-vote="${esc(b.slug)}" aria-pressed="${me}">${me ? "Your vote" : "Vote"}</button>` : ""}
          </li>`;
        }).join("")}</ol>
        ${user ? "" : `<div class="actions"><a class="btn" href="signin.html" data-signin>Sign in to vote</a></div>`}`;
      sec.hidden = false;
    };
    sec.onclick = async e => {
      const v = e.target.closest("[data-vote]");
      if (!v || !user || busy) return;
      busy = true;
      const slug = v.dataset.vote, was = mine;
      if (was) votes[was] = Math.max(0, (votes[was] || 1) - 1);
      mine = was === slug ? "" : slug; // tapping your vote again takes it back
      if (mine) votes[mine] = (votes[mine] || 0) + 1;
      draw();
      const { error } = mine
        ? await sb.from("month_votes").upsert({ user_id: user.id, month: mk, book_slug: mine }, { onConflict: "user_id,month" })
        : await sb.from("month_votes").delete().eq("user_id", user.id).eq("month", mk);
      if (error) { if (mine) votes[mine]--; if (was) votes[was] = (votes[was] || 0) + 1; mine = was; draw(); }
      else if (mine) track(`month-vote/${mine}`);
      busy = false;
    };
    draw();
  };

  /* ---------- community: This or That ---------- */
  const renderTot = async () => {
    const sec = $("#tot");
    if (!sec) return;
    const pairs = weekPairs(weekKey()), keys = pairs.map(p => p.key);
    const [st, my] = await Promise.all([
      sb.from("tot_stats").select("pair_key, pick, votes").in("pair_key", keys),
      user ? sb.from("tot_votes").select("pair_key, pick").eq("user_id", user.id).in("pair_key", keys) : Promise.resolve({ data: [] })
    ]);
    if (st.error || !pairs.length) { sec.hidden = true; return; }
    const tally = {}, picks = Object.fromEntries((my.data || []).map(r => [r.pair_key, r.pick]));
    st.data.forEach(r => { (tally[r.pair_key] ||= {})[r.pick] = r.votes; });
    const count = (p, b) => (tally[p.key] || {})[b.slug] || 0;
    let at = pairs.findIndex(p => !picks[p.key]);
    if (at < 0) at = pairs.length;
    const side = (p, b) => {
      const pick = picks[p.key], all = count(p, p.a) + count(p, p.b);
      const inner = `${cover(b)}<span class="tot-t"${lang(b.title)}>${esc(b.title)}</span>`;
      if (pick) return `<div class="tot-side${pick === b.slug ? " picked" : ""}">${inner}<span class="tot-pct">${pct(count(p, b), all)}%</span></div>`;
      if (user) return `<button class="tot-side" type="button" data-tot="${esc(b.slug)}" aria-label="Pick ${esc(b.title)}">${inner}</button>`;
      return `<a class="tot-side" href="signin.html" data-signin aria-label="Sign in to pick ${esc(b.title)}">${inner}</a>`;
    };
    const draw = () => {
      const head = `<div class="more-h"><h2>This or that.</h2><span class="small">${at < pairs.length ? `Pair ${at + 1} of ${pairs.length} · ` : ""}New pairs every Monday</span></div>`;
      if (at >= pairs.length) {
        sec.innerHTML = `${head}<p class="lede vote-lede">That's all five for this week. Here's how everyone picked.</p>
          <ul class="tot-sum">${pairs.map(p => {
            const all = count(p, p.a) + count(p, p.b), mineA = picks[p.key] === p.a.slug;
            return `<li><span${mineA ? ' class="me"' : ""}>${titleLink(p.a.slug)} <b>${pct(count(p, p.a), all)}%</b></span><span class="tot-or">or</span><span${!mineA ? ' class="me"' : ""}><b>${pct(count(p, p.b), all)}%</b> ${titleLink(p.b.slug)}</span></li>`;
          }).join("")}</ul>`;
        sec.hidden = false;
        return;
      }
      const p = pairs[at], done = !!picks[p.key];
      sec.innerHTML = `${head}
        <div class="tot">${side(p, p.a)}<span class="tot-or">or</span>${side(p, p.b)}</div>
        <div class="tot-foot">${done
          ? `<button class="btn" type="button" data-tot-next>${at < pairs.length - 1 ? "Next pair" : "See all results"}</button>`
          : user ? `<p class="small">Pick the one you'd rather read.</p>` : `<p class="small">Sign in to pick, and see what everyone chose.</p>`}</div>`;
      sec.hidden = false;
    };
    sec.onclick = async e => {
      if (e.target.closest("[data-tot-next]")) { at++; draw(); return; }
      const t = e.target.closest("[data-tot]");
      if (!t || !user) return;
      const p = pairs[at];
      if (picks[p.key]) return;
      picks[p.key] = t.dataset.tot;
      (tally[p.key] ||= {})[t.dataset.tot] = (tally[p.key][t.dataset.tot] || 0) + 1;
      draw();
      const { error } = await sb.from("tot_votes").insert({ user_id: user.id, pair_key: p.key, pick: t.dataset.tot });
      if (error && error.code !== "23505") { delete picks[p.key]; tally[p.key][t.dataset.tot]--; draw(); return; } // 23505: already picked in another tab
      track("this-or-that");
    };
    draw();
  };

  /* ---------- community: the books in most readers' Top 5 ---------- */
  const renderFavs = async () => {
    const sec = $("#favs");
    if (!sec) return;
    const { data, error } = await sb.from("top_five_stats").select("book_slug, picks").order("picks", { ascending: false }).limit(12);
    if (error) { sec.hidden = true; return; }
    await loadExt(data.map(r => r.book_slug));
    const list = data.filter(r => info(r.book_slug)).slice(0, 5);
    sec.innerHTML = `<div class="more-h"><h2>Readers' favourites.</h2><a class="link" href="account.html#top5">${user ? "Make your Top 5" : "Sign in to make your Top 5"}</a></div>
      ${list.length ? `<div class="grid">${list.map((r, i) => card(info(r.book_slug), `In ${r.picks} ${r.picks === 1 ? "reader's" : "readers'"} Top 5`, i)).join("")}</div>`
        : `<p class="rv-empty">No Top 5 lists yet. Yours could be the first.</p>`}`;
    sec.hidden = false;
    reveal(sec);
  };

  /* ---------- a reader's public profile ---------- */
  const readerPage = async () => {
    const root = $("#reader");
    const id = decodeURIComponent(location.hash.slice(1));
    const missing = () => { root.innerHTML = `<h1>Reader not found.</h1><div class="actions"><a class="btn" href="books.html">See the books</a></div>`; document.title = "Not found | PaperSoul"; };
    if (!/^[0-9a-f-]{36}$/i.test(id)) return missing();
    const [pf, tf, rt] = await Promise.all([
      sb.from("profiles").select("display_name, bio, created_at").eq("id", id).maybeSingle(),
      sb.from("top_five").select("place, book_slug").eq("user_id", id).order("place"),
      sb.from("ratings").select("book_slug, stars, review, updated_at").eq("user_id", id).order("updated_at", { ascending: false }).limit(100)
    ]);
    if (decodeURIComponent(location.hash.slice(1)) !== id) return; // moved on meanwhile
    if (!pf.data) return missing();
    const who = pf.data.display_name || "Reader", me = user?.id === id;
    await loadExt((tf.data || []).map(r => r.book_slug));
    const top = (tf.data || []).filter(r => info(r.book_slug)), rated = (rt.data || []).filter(r => bookOf(r.book_slug));
    document.title = `${who} | PaperSoul`;
    root.innerHTML = `
      <p class="crumbs">Reader${me ? " · this is how others see you" : ""}</p>
      <h1${lang(who)}>${esc(who)}</h1>
      ${pf.data.bio ? `<p class="lede"${lang(pf.data.bio)}>${esc(pf.data.bio)}</p>` : ""}
      <p class="small reader-since">Reading with PaperSoul since ${new Date(pf.data.created_at).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</p>
      ${me ? `<div class="actions"><a class="btn ghost" href="account.html">Edit your profile</a></div>` : ""}
      <section class="sec">
        <div class="more-h"><h2>Top 5.</h2>${me ? `<a class="link" href="account.html#top5">Change it</a>` : ""}</div>
        ${top.length ? `<div class="grid">${top.map((r, i) => { const b = info(r.book_slug); return card(b, `No. ${i + 1}${b.author ? ` · <span${lang(b.author)}>${esc(b.author)}</span>` : ""}`, i); }).join("")}</div>`
          : `<p class="rv-empty">${me ? "You haven't picked your Top 5 yet." : "No Top 5 yet."}</p>`}
      </section>
      <section class="sec">
        <div class="more-h"><h2>Ratings.</h2><span class="small">${rated.length} ${rated.length === 1 ? "book" : "books"}</span></div>
        ${rated.length ? rated.map(r => `<article class="review">
            <header><b>${titleLink(r.book_slug)}</b>${starRow(r.stars)}<time class="small" datetime="${esc(r.updated_at)}">${when(r.updated_at)}</time></header>
            ${r.review ? `<p${lang(r.review)}>${esc(r.review)}</p>` : ""}
          </article>`).join("") : `<p class="rv-empty">No ratings yet.</p>`}
      </section>`;
    reveal(root);
    scrollTo({ top: 0, behavior: "instant" });
  };

  /* ---------- start ---------- */
  const route = () => {
    if (page === "signin") signinPage();
    else if (page === "account") accountPage();
    else if (page === "book") renderBook();
    else if (page === "reader") readerPage();
    else if (page === "community") { renderVote(); renderTot(); renderFavs(); }
  };
  const { data: { session } } = await sb.auth.getSession();
  await setUser(session?.user || null);
  route();
  // signing in or out in another tab, or a link landing here, changes who is signed in
  sb.auth.onAuthStateChange((_, s) => {
    const u = s?.user || null;
    if ((u?.id || null) !== (user?.id || null)) setTimeout(() => setUser(u).then(route));
  });
  if (page === "book") addEventListener("hashchange", () => setTimeout(renderBook));
  if (page === "reader") addEventListener("hashchange", readerPage);
})();
