/* PaperSoul accounts: sign-in, profile, ratings and reviews, "Want to read" hearts kept on every device,
   reading shelves, Top 3 books and authors, public reader profiles, and the community's monthly vote and This or That.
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
  let wantExt = new Set();          // "Want to read" for books from Open Library, which have no heart button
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
  // the book-of-the-month vote: five of PaperSoul's picks, Hindi and English mixed, the same for everyone that month
  const monthFive = mk => {
    let h = 2166136261;
    for (const c of mk) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    const rnd = () => { h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
    const mix = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const hi = mix(reads.filter(b => b.lang === "Hindi")), en = mix(reads.filter(b => b.lang !== "Hindi"));
    const nh = +mk.slice(-2) % 2 ? 3 : 2; // 3 Hindi and 2 English one month, the other way round the next
    return [...hi.slice(0, nh), ...en.slice(0, 5 - nh)];
  };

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
  // PaperSoul's books and Open Library's have a page here; a Google Books title is plain text
  const hasPage = s => !/^gb-/.test(s);
  const anyTitle = i => i.site ? titleLink(i.slug) : hasPage(i.slug) ? `<a href="book.html#${esc(i.slug)}"${lang(i.title)}>${esc(i.title)}</a>` : `<span class="ext-t"${lang(i.title)}>${esc(i.title)}</span>`;
  const r2card = (k, id) => `<span class="r2 card" data-r2="${k}:${esc(id)}" hidden></span>`;
  const card = (i, sub, n, tag = "") => `<article data-reveal style="--i:${n % 4}">${i.site ? coverLink(i.site) : hasPage(i.slug) ? `<a class="cv-link" href="book.html#${esc(i.slug)}" aria-label="${esc(i.title)}">${anyCover(i)}</a>` : `<div class="cv-link">${anyCover(i)}</div>`}
      <div class="cap"><div>${tag ? `<em class="ours-tag">${tag}</em>` : ""}${i.site || hasPage(i.slug) ? `<a href="book.html#${esc(i.slug)}"${lang(i.title)}>${esc(i.title)}</a>` : `<b class="cap-t"${lang(i.title)}>${esc(i.title)}</b>`}<span>${sub}</span>${r2card("b", i.slug)}</div></div></article>`;
  // Open Library needs no key. Google Books is used first only once a key is set in config.js (googleBooksKey).
  const EXT_ID = /^(gb-[A-Za-z0-9_-]{4,40}|ol-OL[0-9]{1,12}W)$/, EXT_COVER = /^https:\/\/(books\.google(usercontent)?\.com|covers\.openlibrary\.org)\//;
  const fromOpenLibrary = async (q, by = "q") => {
    const r = await fetch(`https://openlibrary.org/search.json?${by}=${encodeURIComponent(q)}&limit=20&fields=key,title,author_name,cover_i${by === "q" ? "" : "&sort=editions"}`);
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
  // One result per book: spellings differ a lot ("Madhuśālā", "Madhushala (Hindi Edition)"; "Bachchan, Harivansh Rai",
  // "Harivanshrai Bachchan"), so books are matched on a rough title plus the author's surname.
  const fold = s => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[ha]/g, "").replace(/[^a-z0-9\u0900-\u097f]+/g, "").replace(/(.)\1+/g, "$1"); // "Premacanda" ≈ "Premchand"
  const titleKey = t => fold((t || "").replace(/\([^)]*\)?/g, " ").replace(/^[^\p{L}\p{N}]+/u, "").split(/\s[-–=:;]\s?|[:=;]/)[0]);
  const surnameKey = a => {
    let x = (a || "").split(/,\s*(?=\S+\s+\S)|;|\s&\s/)[0].trim(); // first author only
    if (/,/.test(x)) x = x.split(",")[0];                              // "Bachchan, Harivansh Rai" → "Bachchan"
    else x = x.split(/\s+/).pop();                                     // "Harivansh Rai Bachchan" → "Bachchan"
    return fold(x);
  };
  const bookKey = (title, author) => `${titleKey(title)}|${surnameKey(author)}`;
  const siteKey = b => `${fold(b.slug.replace(/-/g, " "))}|${fold((b.author || "").split("-").pop())}`;
  // PaperSoul's own copy wins: its key is built from the slug, so "madhushala" by "…-bachchan" matches Latin spellings
  const mergeBooks = (ours, raw) => {
    const seen = new Map(ours.flatMap(i => [[siteKey(i.site), i], [bookKey(i.title, i.author), i]]));
    const found = [];
    for (const x of raw) {
      const tidy = v => v.replace(/\s*\((hindi|english|urdu) edition\)/gi, "").replace(/^[(\s]+|[)\s=:]+$/g, "").replace(/\s+/g, " ").trim();
      x.title = tidy(x.title).slice(0, 300); x.author = tidy(x.author).slice(0, 200);
      if (!EXT_COVER.test(x.cover)) x.cover = "";
      if (!x.title || !EXT_ID.test(x.slug)) continue;
      const key = bookKey(x.title, x.author), had = seen.get(key);
      if (had) { if (!had.site && !had.cover && x.cover) Object.assign(had, x); continue; } // keep the copy with a cover
      seen.set(key, x);
      found.push(x);
    }
    return [...ours, ...found.slice(0, 10)];
  };
  const searchBooks = async q => {
    const t = q.toLowerCase(), tf = fold(q);
    const ours = D.books.filter(b => [b.title, b.coverWord, authorName(b)].some(s => (s || "").toLowerCase().includes(t)) || (tf.length > 2 && fold(b.slug.replace(/-/g, " ")).includes(tf))).map(b => info(b.slug));
    let raw;
    if (C.googleBooksKey) { try { raw = await fromGoogle(q); searchedWith = "Google Books"; } catch {} }
    if (!raw) { raw = await fromOpenLibrary(q); searchedWith = "Open Library"; }
    return mergeBooks(ours, raw);
  };

  /* ---------- authors: PaperSoul's own first, then Open Library ---------- */
  const TOP_N = 3;
  const extA = {}; // "ol-OL…A" → { name, years }
  const loadExtAuthors = async ids => {
    const need = [...new Set(ids)].filter(s => /^ol-/.test(s) && !extA[s]);
    if (!need.length) return;
    const { data } = await sb.from("ext_authors").select("id, name, years").in("id", need);
    (data || []).forEach(r => { extA[r.id] = r; });
  };
  const authorById = id => {
    const a = D.authors.find(x => x.slug === id);
    if (a) return { id, name: a.name, years: a.place || "", site: a, known: D.books.find(b => b.author === id)?.title || "" };
    const e = extA[id];
    return e ? { id, name: e.name, years: e.years || "" } : null;
  };
  const initials = n => (n || "").replace(/[^\p{L}\p{M}\s]/gu, "").trim().split(/\s+/).map(w => [...w][0] || "").slice(0, 2).join("").toUpperCase() || "?";
  const avatar = a => `<span class="au-av" aria-hidden="true"${lang(a.name)}>${esc(initials(a.name))}</span>`;
  const authorLink = a => `<a href="author.html#${esc(a.id)}"${lang(a.name)}>${esc(a.name)}</a>`;
  // "Munshi Premchand", "Premchand." and "Bachchan, Harivansh Rai" style names fold to one key
  const nameKey = n => fold((n || "").replace(/^(munshi|shri|sri|dr|prof)\.?\s+/i, "").replace(/^([^,]+),\s*(.+)$/, "$2 $1"));
  const yearsOf = (b, d) => { const y = v => ((v || "").match(/\d{4}/) || [])[0]; const by = y(b), dy = y(d); return by && dy ? `${by}–${dy}` : by ? `Born ${by}` : ""; };
  const searchAuthors = async q => {
    const t = q.toLowerCase(), tf = fold(q);
    const ours = D.authors.filter(a => (a.name || "").toLowerCase().includes(t) || (tf.length > 2 && fold(a.slug.replace(/-/g, " ")).includes(tf))).map(a => authorById(a.slug));
    const r = await fetch(`https://openlibrary.org/search/authors.json?q=${encodeURIComponent(q)}&limit=20&fields=key,name,birth_date,death_date,top_work,work_count`);
    if (!r.ok) throw new Error(r.status);
    const seen = new Map(ours.flatMap(a => [[fold(a.id.replace(/-/g, " ")), a], [nameKey(a.name), a]]));
    const found = [];
    for (const d of (await r.json()).docs || []) {
      const id = `ol-${d.key}`, name = (d.name || "").replace(/\s+/g, " ").replace(/[.\s]+$/, "").trim().slice(0, 200);
      if (!name || !/^ol-OL[0-9]{1,12}A$/.test(id) || !(d.work_count > 0) || /,.*,|\bet al\b/i.test(name)) continue; // skip "A, B, et al" records
      const x = { id, name, years: yearsOf(d.birth_date, d.death_date), works: d.work_count, known: (d.top_work || "").slice(0, 120) };
      const k = nameKey(name), had = seen.get(k);
      if (had) {
        if (had.site) { if (x.works > (had.olWorks || 0)) { had.olKey = id; had.olWorks = x.works; } } // remember Open Library's record of our author
        else if (x.works > (had.works || 0)) Object.assign(had, x); // keep the record with the most books
        continue;
      }
      seen.set(k, x);
      found.push(x);
    }
    return [...ours, ...found].slice(0, 4);
  };
  const booksByAuthor = async a => {
    const ours = D.books.filter(b => b.author === a.id).map(b => info(b.slug));
    const key = a.site ? a.olKey : a.id;
    const raw = key ? await fromOpenLibrary(key.slice(3), "author_key") : await fromOpenLibrary(a.id.replace(/-/g, " "), "author");
    return mergeBooks(ours, raw);
  };
  const kept = new Set(); // saved once per visit is enough
  const keepExtAuthor = async a => {
    if (!/^ol-/.test(a.id) || kept.has(a.id)) return true;
    extA[a.id] = { name: a.name, years: a.years };
    const { error } = await sb.from("ext_authors").upsert({ id: a.id, name: a.name, years: a.years || "" }, { onConflict: "id", ignoreDuplicates: true });
    if (!error) kept.add(a.id);
    return !error;
  };
  // a searched book is saved to ext_books first, so it shows for everyone, on every device
  const keepExt = async i => {
    if (!isExt(i.slug) || kept.has(i.slug)) return true;
    ext[i.slug] = { title: i.title, author: i.author, cover: i.cover };
    const { error } = await sb.from("ext_books").upsert({ id: i.slug, title: i.title, author: i.author, cover: i.cover || "" }, { onConflict: "id", ignoreDuplicates: true });
    if (!error) kept.add(i.slug);
    return !error;
  };
  // books and authors met in a search or on an Open Library page: saved when first rated or shelved
  const pend = { b: {}, a: {} };
  const ensure = async (k, id) => {
    if (k === "b") { const i = pend.b[id] || (ext[id] && { slug: id, ...ext[id] }); return !isExt(id) || (!!i?.title && keepExt(i)); }
    const a = pend.a[id] || (extA[id] && { id, ...extA[id] });
    return !/^ol-/.test(id) || (!!a?.name && keepExtAuthor(a));
  };

  /* ---------- two ratings wherever a book or author shows: yours, and PaperSoul readers' average ----------
     No count of raters while PaperSoul is young. Slots are <… class="r2 full|row|card" data-r2="b:slug|a:id">. */
  const myB = {}, myA = {};              // id → { stars, at, review }
  const avg = { b: {}, a: {} };          // id → average, or null when no one has rated it
  let aRateOK = null;                    // false until part 6 (author ratings) is set up
  const loadMine = async () => {
    [myB, myA].forEach(m => Object.keys(m).forEach(k => delete m[k]));
    if (!user) return;
    const [r, a] = await Promise.all([
      sb.from("ratings").select("book_slug, stars, review, updated_at").eq("user_id", user.id),
      sb.from("author_ratings").select("author_id, stars, updated_at").eq("user_id", user.id)
    ]);
    (r.data || []).forEach(x => { myB[x.book_slug] = { stars: x.stars, at: x.updated_at, review: x.review }; });
    (a.data || []).forEach(x => { myA[x.author_id] = { stars: x.stars, at: x.updated_at }; });
    aRateOK = !a.error;
  };
  const loadAvg = async (k, ids) => {
    if (k === "a" && aRateOK === false) return;
    const need = [...new Set(ids)].filter(i => !(i in avg[k]));
    for (let n = 0; n < need.length; n += 60) {
      const part = need.slice(n, n + 60);
      part.forEach(i => { avg[k][i] = null; });
      const { data, error } = k === "b"
        ? await sb.from("book_stats").select("book_slug, avg_stars").in("book_slug", part)
        : await sb.from("author_stats").select("author_id, avg_stars").in("author_id", part);
      if (error) { if (k === "a") aRateOK = false; return; }
      data.forEach(r => { avg[k][r.book_slug || r.author_id] = r.avg_stars == null ? null : +r.avg_stars; });
    }
  };
  const fmt = n => Number(n).toFixed(1);
  const r2msg = {};
  const r2Html = el => {
    const key = el.dataset.r2, k = key[0], id = key.slice(2);
    if (k === "a" && aRateOK === false) return "";
    const me = (k === "b" ? myB : myA)[id]?.stars || 0, av = avg[k][id];
    if (el.classList.contains("card")) // a quiet line under a cover
      return [av != null ? `<span title="PaperSoul readers' rating"><b>★ ${fmt(av)}</b> readers</span>` : "", me ? `<span title="Your rating"><b>★ ${me}</b> you</span>` : ""].filter(Boolean).join(" · ");
    const full = el.classList.contains("full"), L = full ? ["Your rating", "PaperSoul readers"] : ["You", "Readers"];
    const stars = `<span class="r2-stars" role="group" aria-label="${L[0]}">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-rate="${n}"${n <= me ? ' class="on"' : ""} aria-pressed="${n === me}" aria-label="${n} of 5" title="${n === me ? "Tap again to clear" : `${n} of 5`}">★</button>`).join("")}</span>`;
    const mine = user ? `<span class="r2-k">${L[0]}</span>${stars}` : `<span class="r2-k">${L[0]}</span><a class="r2-in" href="signin.html" data-signin>Sign in to rate</a>`;
    const all = av != null ? `<span class="r2-k">${L[1]}</span><b class="r2-avg">★ ${fmt(av)}</b>` : full ? `<span class="r2-k">${L[1]}</span><span class="r2-none">Not rated yet</span>` : "";
    return `<span class="r2-part">${mine}</span>${all ? `<span class="r2-part">${all}</span>` : ""}${r2msg[key] ? `<span class="r2-msg" role="status">${r2msg[key]}</span>` : ""}`;
  };
  const drawR2 = el => { const h = r2Html(el); el.innerHTML = h; el.hidden = !h; };
  const drawKey = key => $$(`[data-r2="${CSS.escape(key)}"]`).forEach(drawR2);
  // new slots draw at once from what's known, then again once the averages arrive
  let r2Busy = false;
  const scanR2 = async () => {
    if (r2Busy) return;
    r2Busy = true;
    await Promise.resolve();
    const els = $$("[data-r2]:not([data-r2-on])");
    r2Busy = false;
    if (!els.length) return;
    els.forEach(el => { el.setAttribute("data-r2-on", ""); drawR2(el); });
    const ids = { b: [], a: [] };
    els.forEach(el => ids[el.dataset.r2[0]]?.push(el.dataset.r2.slice(2)));
    await Promise.all([loadAvg("b", ids.b), loadAvg("a", ids.a)]);
    els.forEach(el => { if (el.isConnected) drawR2(el); });
  };
  const redrawR2 = () => $$("[data-r2]").forEach(drawR2);
  const rate = async (k, id, n) => {
    const mine = k === "b" ? myB : myA, was = mine[id], key = `${k}:${id}`;
    const clear = was?.stars === n;
    if (clear && was.review) { r2msg[key] = "Remove your review below to clear this."; drawKey(key); setTimeout(() => { delete r2msg[key]; drawKey(key); }, 3500); return; }
    if (clear) delete mine[id]; else mine[id] = { ...was, stars: n, at: new Date().toISOString() };
    delete r2msg[key];
    drawKey(key);
    const tbl = k === "b" ? "ratings" : "author_ratings", col = k === "b" ? "book_slug" : "author_id";
    const ok = clear || await ensure(k, id);
    const { error } = !ok ? { error: 1 } : clear
      ? await sb.from(tbl).delete().eq("user_id", user.id).eq(col, id)
      : await sb.from(tbl).upsert({ user_id: user.id, [col]: id, stars: n }, { onConflict: `user_id,${col}` });
    if (error) {
      if (was) mine[id] = was; else delete mine[id];
      r2msg[key] = "That didn't save. Please try again.";
      drawKey(key);
      setTimeout(() => { delete r2msg[key]; drawKey(key); }, 4000);
      return;
    }
    if (!clear) track(`rated/${k === "a" ? "author/" : ""}${id}`);
    delete avg[k][id];
    await loadAvg(k, [id]);
    drawKey(key);
    dispatchEvent(new CustomEvent("ps-rated", { detail: { k, id } }));
  };
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-rate]"), el = b?.closest("[data-r2]");
    if (!el || !user) return;
    e.preventDefault();
    rate(el.dataset.r2[0], el.dataset.r2.slice(2), +b.dataset.rate);
  });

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
    const { data } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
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
    wantExt = new Set(remote.filter(isExt));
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
    if (user) { await Promise.all([loadProfile(), loadShelves(), loadMine()]); await syncHearts(); }
    else await loadMine();
    drawChip();
    redrawR2();
    // the reading quiz skips books you've finished or rated, and leans towards ones like those you loved
    P.habits = user ? { seen: new Set([...Object.keys(shelf).filter(k => shelf[k] === "finished"), ...Object.keys(myB)]), liked: Object.keys(myB).filter(k => myB[k].stars >= 4) } : null;
  };

  /* ---------- book page: Want to read, Reading now, Finished ---------- */
  const shelfOf = slug => shelf[slug] || ((isExt(slug) ? wantExt.has(slug) : P.getList().includes(slug)) ? "want" : "");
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
    if (isExt(slug)) {
      if (wantExt.has(slug) === on) return;
      if (on) { wantExt.add(slug); sb.from("hearts").upsert({ user_id: user.id, book_slug: slug }, { onConflict: "user_id,book_slug", ignoreDuplicates: true }).then(() => {}); }
      else { wantExt.delete(slug); sb.from("hearts").delete().eq("user_id", user.id).eq("book_slug", slug).then(() => {}); }
      return;
    }
    if (P.getList().includes(slug) !== on) $(`[data-want="${CSS.escape(slug)}"]`)?.click();
  };
  const setShelf = async (slug, k) => {
    if (!(await ensure("b", slug))) return;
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
  const rateForm = mine => `<form class="rate-form" novalidate>
      <fieldset class="stars-in"><legend>Rate and review</legend>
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
    const [rv, my] = await Promise.all([
      sb.from("ratings").select("user_id, book_slug, stars, review, updated_at, profiles(display_name)").eq("book_slug", slug).neq("review", "").order("updated_at", { ascending: false }).limit(50),
      user ? sb.from("ratings").select("stars, review").eq("book_slug", slug).eq("user_id", user.id).maybeSingle() : Promise.resolve({ data: null })
    ]);
    if ($("#ratings") !== sec) return; // the reader moved to another book meanwhile
    const list = rv.data || [], mine = my.data;
    sec.innerHTML = `<div class="more-h"><h2>Reviews.</h2></div>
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
      const ok = await ensure("b", slug);
      const { error } = ok ? await sb.from("ratings").upsert({ user_id: user.id, book_slug: slug, stars, review }, { onConflict: "user_id,book_slug" }) : { error: 1 };
      if (error) { status.textContent = "That didn't save. Please try again."; $("button[type=submit]", f).disabled = false; return; }
      track(`rated/${slug}`);
      myB[slug] = { stars, review, at: new Date().toISOString() };
      afterRate(slug);
    });
    $("[data-unrate]", f)?.addEventListener("click", async () => {
      const { error } = await sb.from("ratings").delete().eq("user_id", user.id).eq("book_slug", slug);
      if (error) { status.textContent = "That didn't go through. Please try again."; return; }
      delete myB[slug];
      afterRate(slug);
    });
  };
  const afterRate = async slug => {
    delete avg.b[slug];
    await loadAvg("b", [slug]);
    drawKey(`b:${slug}`);
    renderBook();
  };

  addEventListener("ps-rated", e => { if (page === "book" && e.detail.k === "b" && $("#ratings")?.dataset.book === e.detail.id) renderBook(); });
  // site.js has drawn a book or author from Open Library
  addEventListener("ps-page", () => {
    const b = P.extBook, a = P.extAuthor;
    if (b) pend.b[b.slug] = b;
    if (a) pend.a[a.id] = a;
    if (page === "book") renderBook();
  });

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
  let onRated = () => {};
  addEventListener("ps-rated", () => { if (page === "account") onRated(); });
  const accountPage = async () => {
    const root = $("#account");
    if (!user) { try { localStorage.setItem(RETURN, SAFE.test("account.html" + location.hash) ? "account.html" + location.hash : "account.html"); } catch {} return location.replace("signin.html"); }
    const [ht, sh, tf, ta] = await Promise.all([
      sb.from("hearts").select("book_slug, created_at").eq("user_id", user.id),
      sb.from("shelves").select("*").eq("user_id", user.id),
      sb.from("top_five").select("place, book_slug").eq("user_id", user.id).order("place"),
      sb.from("top_authors").select("place, author_id").eq("user_id", user.id).order("place")
    ]);
    const hearts = ht.data || [];
    const extras = !sh.error && !tf.error;           // part 2 tables exist
    const v5 = !ta.error;                             // part 5: Top 3 authors
    const v4 = !!profile && "reading_goal" in profile; // part 4 columns exist
    // every book on a shelf, newest first: "want" comes from hearts, the other two from shelves
    let rows = [
      ...hearts.map(r => ({ slug: r.book_slug, k: "want", at: r.created_at })),
      ...(sh.data || []).map(r => ({ slug: r.book_slug, k: r.status, at: r.updated_at, progress: r.progress ?? 0, done: r.finished_at || (r.status === "finished" ? r.updated_at : null) }))
    ].sort((x, y) => (y.at > x.at ? 1 : -1));
    let top = (tf.data || []).map(r => r.book_slug).slice(0, TOP_N), results = [];
    let topA = (ta.data || []).map(r => r.author_id).slice(0, TOP_N), aResults = [], booksOf = "";
    await Promise.all([loadExt([...rows.map(r => r.slug), ...top, ...Object.keys(myB)]), loadExtAuthors([...topA, ...Object.keys(myA)])]);

    const yr = new Date().getFullYear();
    const posOf = slug => rows.find(r => r.slug === slug)?.k || "";
    const rowOf = slug => rows.find(r => r.slug === slug);
    const count = k => rows.filter(r => r.k === k && info(r.slug)).length;
    const doneThisYear = () => rows.filter(r => r.k === "finished" && r.done && new Date(r.done).getFullYear() === yr).length;
    const reading = () => rows.filter(r => r.k === "reading" && info(r.slug));
    const shelfK = k => k === "reading" || k === "finished";
    const orRaw = s => info(s) || { slug: s, title: s, author: "" };
    const profileUrl = `${location.origin}${location.pathname.replace(/[^/]*$/, "")}reader.html#${user.id}`;
    const TABS = [...(extras ? [["shelves", "Shelves"], ["tbooks", "Top 3 books"]] : []), ...(extras && v5 ? [["tauthors", "Top 3 authors"]] : []), ["ratings", "Ratings"], ["settings", "Settings"]];
    const asked = { top5: "tbooks", favs: "tbooks" }[location.hash.slice(1)] || location.hash.slice(1); // older links said #top5 or #favs
    let tab = TABS.some(t => t[0] === asked) ? asked : TABS[0][0];
    let shelfTab = count("reading") ? "reading" : "want", nowAt = 0, editing = false, goalEdit = false, nowMsg = "";

    root.innerHTML = `
      <div class="acct-head">
        <div><p class="small">Signed in as ${esc(user.email || "you")}</p><h1>Hello, <em${lang(name())}>${esc(name())}</em>.</h1></div>
        <button class="btn ghost sm" type="button" data-act="share">Share profile</button>
      </div>
      <p class="status share-status" role="status" id="share-status"></p>
      ${extras ? `<div class="acct-top">
        <section class="now-card" id="now" aria-label="Now reading"></section>
        <aside class="acct-side">${v4 ? `<div class="goal" id="goal"></div>` : ""}<dl class="acct-stats" id="stats"></dl></aside>
      </div>` : ""}
      <div class="tabs acct-tabs" role="tablist" aria-label="Your account">${TABS.map(([k, t]) => `<button type="button" role="tab" id="tab-${k}" aria-controls="panel" data-tab="${k}">${t}</button>`).join("")}</div>
      <div class="acct-panel" id="panel" role="tabpanel">
        ${extras ? `<div class="find" id="find-wrap">
          <form class="find-form" id="find-form" role="search" novalidate>
            <label class="sr" for="find-q">Search books &amp; authors</label>
            <div class="si-row"><input id="find-q" type="search" maxlength="120" placeholder="Search books &amp; authors" autocomplete="off"><button class="btn" type="submit">Search</button></div>
          </form>
          <p class="status" role="status" id="find-status"></p>
          <ul class="find-list" id="find-list"></ul>
        </div>
        <div data-pane="shelves"><div id="shelves"></div></div>
        <div data-pane="tbooks" class="fav-pane">
          <div id="t5"></div>
          <p class="status" role="status" id="t5-status"></p>
          <p class="small favs-note">Shown on <a href="reader.html#${esc(user.id)}">your profile</a>${v4 && profile.is_private ? ", which is private" : ""}.</p>
        </div>
        ${v5 ? `<div data-pane="tauthors" class="fav-pane">
          <div id="ta"></div>
          <p class="status" role="status" id="ta-status"></p>
          <p class="small favs-note">Shown on <a href="reader.html#${esc(user.id)}">your profile</a>${v4 && profile.is_private ? ", which is private" : ""}.</p>
        </div>` : ""}` : ""}
        <div data-pane="ratings"><div id="my-r"></div></div>
        <div data-pane="settings" class="settings">
          <form class="acct-form" id="pf" novalidate>
            <h2 class="pane-t">Profile</h2>
            <p class="hint">Your name shows next to your reviews. Your email never does.</p>
            <div class="field"><label for="pf-name">Name</label><input id="pf-name" name="display_name" maxlength="40" autocomplete="nickname" value="${esc(name())}" required><span class="err" id="pf-name-err"></span></div>
            <div class="field"><label for="pf-bio">About you <span class="small">(optional)</span></label><textarea id="pf-bio" name="bio" maxlength="280" placeholder="Reader, poet, Premchand fan…">${esc(profile?.bio || "")}</textarea></div>
            <div class="actions"><button class="btn" type="submit">Save</button></div>
            <p class="status" role="status"></p>
          </form>
          <div class="set-list">
            ${v4 ? `<div class="set-row">
              <div><h3><label for="priv">Private profile</label></h3><p class="small">Only you see your profile page and favourites. Reviews still show on book pages.</p></div>
              <span class="switch"><input type="checkbox" role="switch" id="priv"${profile.is_private ? " checked" : ""}><span aria-hidden="true"></span></span>
            </div>` : ""}
            <div class="set-row">
              <div><h3>Your profile link</h3><p class="small"><a href="reader.html#${esc(user.id)}">See your profile</a></p></div>
              <button class="btn ghost sm" type="button" data-act="share">Copy link</button>
            </div>
            <div class="set-row col">
              <div><h3>Your data</h3><p class="small">It's yours. Take a copy, or delete it all.</p></div>
              <div class="set-acts">
                <button class="btn ghost sm" type="button" data-act="download">Download my data</button>
                <button class="btn ghost sm" type="button" data-act="signout">Sign out</button>
                <button class="btn ghost sm danger" type="button" data-act="delete">Delete my account</button>
              </div>
            </div>
            <p class="status" role="status" id="acct-status"></p>
            <p class="small acct-legal">Read the <a href="privacy.html">Privacy Policy</a> and <a href="terms.html">Terms</a>.</p>
          </div>
        </div>
      </div>`;

    /* ----- now reading ----- */
    const drawNow = () => {
      const el = $("#now");
      if (!el) return;
      const list = reading();
      if (nowAt >= list.length) nowAt = 0;
      if (!list.length) {
        el.classList.add("empty");
        el.innerHTML = `<div class="now-b"><p class="small">Now reading</p><h2 class="now-t">Nothing on the go.</h2>
          <p class="small now-help">Mark a book as Reading now and it shows here, with your progress.</p>
          ${nowMsg ? `<p class="now-msg">${nowMsg}</p>` : ""}
          <div class="now-acts"><button class="btn sm" type="button" data-act="find">Find a book</button></div></div>`;
        return;
      }
      el.classList.remove("empty");
      const r = list[nowAt], i = info(r.slug), p = r.progress || 0;
      el.innerHTML = `<div class="now-cv">${i.site ? coverLink(i.site) : anyCover(i)}</div>
        <div class="now-b">
          <p class="small">Now reading${list.length > 1 ? ` · ${nowAt + 1} of ${list.length}` : ""}</p>
          <h2 class="now-t">${anyTitle(i)}</h2>
          ${i.author ? `<p class="small"${lang(i.author)}>${esc(i.author)}</p>` : ""}
          ${v4 ? (editing
            ? `<div class="now-edit"><label class="sr" for="now-range">How far you've read</label><input id="now-range" type="range" min="0" max="100" step="5" value="${p}"><output for="now-range" id="now-out">${p}%</output></div>`
            : `<div class="now-prog"><span class="now-bar" aria-hidden="true"><i style="width:${p}%"></i></span><span class="small">${p}%</span></div>`) : ""}
          ${nowMsg ? `<p class="now-msg">${nowMsg}</p>` : ""}
          <div class="now-acts">
            ${v4 ? (editing ? `<button class="btn sm" type="button" data-now="save">Save</button><button class="btn ghost sm" type="button" data-now="cancel">Cancel</button>`
                            : `<button class="btn ghost sm" type="button" data-now="edit">Update progress</button>`) : ""}
            ${editing ? "" : `<button class="btn sm" type="button" data-now="done">Finished</button>`}
            ${list.length > 1 && !editing ? `<button class="icon-btn" type="button" data-now="next" aria-label="Show the next book you're reading">→</button>` : ""}
          </div>
        </div>`;
      $("#now-range")?.addEventListener("input", e => { $("#now-out").textContent = `${e.target.value}%`; });
    };

    /* ----- yearly goal and the numbers beside it ----- */
    const drawGoal = () => {
      const el = $("#goal");
      if (!el) return;
      const g = profile.reading_goal, n = doneThisYear();
      if (!g || goalEdit) {
        el.innerHTML = `<form class="goal-form" id="goal-form" novalidate>
          <label class="small" for="goal-n">Your ${yr} reading goal</label>
          <div class="goal-row"><input id="goal-n" type="number" min="1" max="365" inputmode="numeric" value="${g || 12}"><span class="small">books</span>
          <button class="btn sm" type="submit">Set</button>${g ? `<button class="link-btn" type="button" data-goal="cancel">Cancel</button>` : ""}</div>
        </form>`;
        return;
      }
      const C = 2 * Math.PI * 44, frac = Math.min(1, n / g);
      el.innerHTML = `<div class="goal-ring" role="img" aria-label="${n} of ${g} books read in ${yr}">
          <svg viewBox="0 0 100 100" aria-hidden="true"><circle class="rg-bg" cx="50" cy="50" r="44"/><circle class="rg-fg" cx="50" cy="50" r="44" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - frac)).toFixed(1)}"/></svg>
          <span aria-hidden="true"><b>${n}</b>/${g}</span>
        </div>
        <div><p class="small">${yr} goal</p><p class="goal-t">${n >= g ? "Done. Well read." : `${g - n} to go`}</p><button class="link-btn" type="button" data-goal="edit">Change</button></div>`;
    };
    const drawStats = () => {
      const el = $("#stats");
      if (!el) return;
      el.innerHTML = [[doneThisYear(), `finished in ${yr}`], [count("want"), "want to read"], [Object.keys(myB).length + Object.keys(myA).length, "rated"]]
        .map(([n, t]) => `<div><dt>${t}</dt><dd>${n}</dd></div>`).join("");
    };

    /* ----- shelves, search, Top 3 books and authors ----- */
    const moveSel = (slug, k) => `<label class="sr" for="mv-${esc(slug)}">Move to</label><select class="shelf-move" id="mv-${esc(slug)}" data-move="${esc(slug)}">${SHELVES.map(([v, t]) => `<option value="${v}"${v === k ? " selected" : ""}>${t}</option>`).join("")}<option value="">Remove</option></select>`;
    const drawShelves = () => {
      const el = $("#shelves");
      if (!el) return;
      const list = rows.filter(r => r.k === shelfTab).map(r => info(r.slug)).filter(Boolean);
      el.innerHTML = `<div class="tabs sub shelf-sub" role="group" aria-label="Which shelf">${[SHELVES[1], SHELVES[0], SHELVES[2]].map(([k, t]) => `<button type="button" data-shelf-tab="${k}" aria-pressed="${k === shelfTab}">${t} <span class="n">${count(k)}</span></button>`).join("")}</div>
        ${list.length
          ? `<ul class="shelf-list">${list.map(i => `<li><div>${anyTitle(i)}<span class="small"${lang(i.author)}>${esc(i.author)}</span>${r2row("b", i.slug)}</div>${moveSel(i.slug, shelfTab)}</li>`).join("")}</ul>`
          : `<p class="rv-empty">Nothing here yet. Search above to add a book.</p>`}`;
    };
    const r2row = (k, id) => `<div class="r2 row" data-r2="${k}:${esc(id)}"></div>`;
    const ctl = (g, a, n, label, ok, sym) => `<button class="icon-btn" type="button" data-${g}="${a}" data-n="${n}" aria-label="${label}"${ok ? "" : " disabled"}>${sym}</button>`;
    const ctls = (g, n, len, label) => `<span class="t5-ctl">${ctl(g, "up", n, `Move ${label} up`, n > 0, "↑")}${ctl(g, "down", n, `Move ${label} down`, n < len - 1, "↓")}${ctl(g, "x", n, `Remove ${label}`, true, "×")}</span>`;
    const roomHint = (len, what) => len >= TOP_N ? "" : `<p class="hint t5-hint">${len ? `Room for ${TOP_N - len} more.` : `Your three favourite ${what}, best first.`} Search above, then tap <b>Top 3</b>.</p>`;
    const drawTop = () => {
      const el = $("#t5");
      if (!el) return;
      el.innerHTML = (top.length ? `<ol class="t5">${top.map((s, n) => { const i = orRaw(s); return `<li><div class="t5-b">${anyTitle(i)}<span class="small"${lang(i.author)}>${esc(i.author)}</span>${r2row("b", s)}</div>${ctls("t5", n, top.length, esc(i.title))}</li>`; }).join("")}</ol>` : "") + roomHint(top.length, "books");
    };
    const drawTopA = () => {
      const el = $("#ta");
      if (!el) return;
      el.innerHTML = (topA.length ? `<ol class="t5">${topA.map((id, n) => { const a = authorById(id) || { id, name: id, years: "" }; return `<li><div class="t5-b">${authorLink(a)}<span class="small">${esc(a.years)}</span>${r2row("a", id)}</div>${ctls("ta", n, topA.length, esc(a.name))}</li>`; }).join("")}</ol>` : "") + roomHint(topA.length, "authors");
    };
    const chip = (i, k, t) => `<button class="btn ghost sm" type="button" data-add="${k}" data-slug="${esc(i.slug)}" aria-pressed="${k === "top" ? top.includes(i.slug) : posOf(i.slug) === k}">${t}</button>`;
    const authorRow = a => `<li>
        <div class="find-cv">${avatar(a)}</div>
        <div class="find-b">
          <p class="find-t">${authorLink(a)}</p>
          <p class="small">${[a.years, a.works ? `${a.works} books` : "", a.known ? `known for ${a.known}` : ""].filter(Boolean).map(esc).join(" · ")}${a.site ? " · on PaperSoul" : ""}</p>
          ${r2row("a", a.id)}
          <div class="find-acts"><button class="btn ghost sm" type="button" data-add-a="${esc(a.id)}" aria-pressed="${topA.includes(a.id)}">Top 3 authors</button><button class="btn ghost sm" type="button" data-books-of="${esc(a.id)}">Their books</button></div>
        </div>
      </li>`;
    const drawFind = () => {
      const el = $("#find-list");
      if (!el) return;
      results.forEach(i => { if (isExt(i.slug)) pend.b[i.slug] = i; });
      aResults.forEach(a => { if (!a.site) pend.a[a.id] = a; });
      el.innerHTML = (aResults.length ? `<li class="find-h">Authors</li>${aResults.map(authorRow).join("")}` : "")
        + (results.length && (aResults.length || booksOf) ? `<li class="find-h"${lang(booksOf)}>${booksOf ? `Books by ${esc(booksOf)}` : "Books"}</li>` : "")
        + results.map(i => `<li>
          <div class="find-cv">${anyCover(i)}</div>
          <div class="find-b">
            <p class="find-t">${anyTitle(i)}</p>
            <p class="small"${lang(i.author)}>${esc(i.author)}${i.site ? `${i.author ? " · " : ""}on PaperSoul's list` : ""}</p>
            ${r2row("b", i.slug)}
            <div class="find-acts">${chip(i, "top", "Top 3")}${SHELVES.map(([k, t]) => chip(i, k, t)).join("")}</div>
          </div>
        </li>`).join("");
    };
    // everything you've rated, newest first; the stars here change it too
    const drawRatings = () => {
      const el = $("#my-r");
      if (!el) return;
      const by = m => Object.keys(m).sort((x, y) => (m[y].at > m[x].at ? 1 : -1));
      const bs = by(myB).filter(info), as = by(myA).map(authorById).filter(Boolean);
      const row = (t, sub, k, id) => `<li><div>${t}<span class="small"${lang(sub)}>${esc(sub)}</span></div>${r2row(k, id)}</li>`;
      el.innerHTML = bs.length || as.length
        ? `${as.length && bs.length ? `<p class="small fav-h">Books</p>` : ""}${bs.length ? `<ul class="shelf-list rate-list">${bs.map(s => { const i = info(s); return row(anyTitle(i), i.author, "b", s); }).join("")}</ul>` : ""}
           ${as.length ? `<p class="small fav-h">Authors</p><ul class="shelf-list rate-list">${as.map(a => row(authorLink(a), a.years, "a", a.id)).join("")}</ul>` : ""}`
        : `<p class="rv-empty">Nothing rated yet. Search above for any book or author, and tap the stars.</p>`;
    };
    onRated = () => { drawRatings(); drawStats(); };
    const drawAll = () => { drawNow(); drawGoal(); drawStats(); drawShelves(); drawTop(); drawTopA(); drawFind(); drawRatings(); };

    /* ----- tabs ----- */
    const showTab = (k, focus) => {
      tab = k;
      $$("[data-tab]", root).forEach(b => { const on = b.dataset.tab === k; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
      $("#panel").setAttribute("aria-labelledby", `tab-${k}`);
      $$("[data-pane]", root).forEach(p => { p.hidden = p.dataset.pane !== k; });
      const fw = $("#find-wrap");
      if (fw) fw.hidden = !["shelves", "tbooks", "tauthors", "ratings"].includes(k);
      const fq = $("#find-q");
      if (fq) {
        const ph = { tbooks: "Search books", tauthors: "Search authors" }[k] || "Search books & authors";
        fq.placeholder = ph; $("label[for=find-q]").textContent = ph;
      }
      const tb = $(`[data-tab="${k}"]`, root), bar = $(".acct-tabs", root);
      if (tb && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: tb.offsetLeft - (bar.clientWidth - tb.offsetWidth) / 2, behavior: "smooth" });
      onTab();
      try { history.replaceState(null, "", `#${k}`); } catch {}
    };
    let onTab = () => {}; // the search sets this, to redo a search when the tab changes what it looks for
    const tabBar = $(".acct-tabs", root);
    const edge = () => tabBar.classList.toggle("more", tabBar.scrollLeft + tabBar.clientWidth < tabBar.scrollWidth - 2);
    tabBar.addEventListener("scroll", edge, { passive: true });
    addEventListener("resize", edge);
    requestAnimationFrame(edge);
    $(".acct-tabs", root).addEventListener("click", e => { const b = e.target.closest("[data-tab]"); if (b) showTab(b.dataset.tab); });
    $(".acct-tabs", root).addEventListener("keydown", e => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      const ks = TABS.map(t => t[0]), i = ks.indexOf(tab);
      const n = e.key === "Home" ? 0 : e.key === "End" ? ks.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + ks.length) % ks.length;
      showTab(ks[n], true);
    });

    /* ----- saving ----- */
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
    const saveTopA = () => {
      const picks = [...topA], st = $("#ta-status");
      st.textContent = "Saving…";
      saving = saving.then(async () => {
        const del = await sb.from("top_authors").delete().eq("user_id", user.id);
        const ins = !del.error && picks.length ? await sb.from("top_authors").insert(picks.map((author_id, i) => ({ user_id: user.id, place: i + 1, author_id }))) : {};
        st.textContent = del.error || ins.error ? "That didn't save. Please refresh the page and try again." : "Saved.";
      });
      track("top-authors-saved");
    };
    const moveTo = async (slug, k) => {
      const cur = posOf(slug);
      if (cur === k) return true;
      const now = new Date().toISOString();
      rows = rows.filter(r => r.slug !== slug);
      if (k) rows.unshift({ slug, k, at: now, progress: k === "finished" ? 100 : 0, done: k === "finished" ? now : null });
      if (shelfK(k)) shelf[slug] = k; else delete shelf[slug];
      if (bookOf(slug)) { // keep this browser's heart list in step for PaperSoul's books
        const l = P.getList().filter(s => s !== slug);
        if (k === "want") l.push(slug);
        try { localStorage.setItem(P.LIST, JSON.stringify(l)); } catch {}
      }
      drawAll();
      const ops = [];
      if (cur === "want") ops.push(sb.from("hearts").delete().eq("user_id", user.id).eq("book_slug", slug));
      if (shelfK(cur) && !shelfK(k)) ops.push(sb.from("shelves").delete().eq("user_id", user.id).eq("book_slug", slug));
      if (k === "want") ops.push(sb.from("hearts").upsert({ user_id: user.id, book_slug: slug }, { onConflict: "user_id,book_slug", ignoreDuplicates: true }));
      if (shelfK(k)) ops.push(sb.from("shelves").upsert({ user_id: user.id, book_slug: slug, status: k }, { onConflict: "user_id,book_slug" }));
      const res = await Promise.all(ops);
      if (res.some(r => r.error)) { const st = $("#find-status") || $("#share-status"); st.textContent = "Something didn't save. Please refresh the page and try again."; return false; }
      if (k) track(`shelf-${k}`);
      return true;
    };

    drawAll();
    showTab(tab);

    /* ----- clicks anywhere on the page ----- */
    const shareStatus = $("#share-status");
    root.onclick = async e => {
      const t = e.target;
      const nowBtn = t.closest("[data-now]");
      if (nowBtn) {
        const list = reading(), r = list[nowAt], a = nowBtn.dataset.now;
        nowMsg = "";
        if (a === "next") { nowAt = (nowAt + 1) % list.length; editing = false; }
        if (a === "edit") editing = true;
        if (a === "cancel") editing = false;
        if (a === "save" && r) {
          const v = +$("#now-range").value, was = r.progress;
          r.progress = v; editing = false; drawNow();
          const { error } = await sb.from("shelves").update({ progress: v }).eq("user_id", user.id).eq("book_slug", r.slug);
          if (error) { r.progress = was; nowMsg = "That didn't save. Please try again."; }
          else track("progress-updated");
        }
        if (a === "done" && r) {
          const i = info(r.slug);
          if (await moveTo(r.slug, "finished")) {
            nowMsg = `Finished <b${lang(i.title)}>${esc(i.title)}</b>. ${hasPage(i.slug) ? `<a href="book.html#${esc(i.slug)}">Rate it</a>` : "Well read."}`;
            track("book-finished");
          }
        }
        drawNow();
        return;
      }
      const g = t.closest("[data-goal]");
      if (g) { goalEdit = g.dataset.goal === "edit"; drawGoal(); if (goalEdit) $("#goal-n")?.focus(); return; }
      const st = t.closest("[data-shelf-tab]");
      if (st) { shelfTab = st.dataset.shelfTab; drawShelves(); return; }
      if (t.closest("[data-clear]")) { results = []; aResults = []; booksOf = ""; drawFind(); $("#find-status").textContent = ""; $("#find-q").value = ""; return; }

      const act = t.closest("[data-act]")?.dataset.act;
      if (act === "find") { showTab("shelves"); $("#find-q")?.focus(); $(".acct-tabs", root).scrollIntoView({ behavior: "smooth", block: "start" }); }
      if (act === "share") {
        if (navigator.share && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ title: `${name()} on PaperSoul`, url: profileUrl }); } catch {} return; }
        try { await navigator.clipboard.writeText(profileUrl); shareStatus.textContent = "Link to your profile copied."; }
        catch { shareStatus.innerHTML = `Your profile link: <a href="reader.html#${esc(user.id)}">${esc(profileUrl)}</a>`; }
        setTimeout(() => { shareStatus.textContent = ""; }, 4000);
      }
      if (act === "download") {
        const [tv, mv] = await Promise.all([
          sb.from("tot_votes").select("pair_key, pick, created_at").eq("user_id", user.id),
          sb.from("month_votes").select("month, book_slug, updated_at").eq("user_id", user.id)
        ]);
        const data = { email: user.email, joined: user.created_at, profile, ratings: Object.entries(myB).map(([s, r]) => ({ book: s, title: orRaw(s).title, stars: r.stars, review: r.review || "", updated: r.at })), author_ratings: Object.entries(myA).map(([id, r]) => ({ author: id, name: authorById(id)?.name || id, stars: r.stars, updated: r.at })), shelves: rows.map(r => ({ book: r.slug, title: orRaw(r.slug).title, shelf: r.k, since: r.at, progress: r.progress, finished: r.done })), top_books: top.map((s, n) => ({ place: n + 1, book: s, title: orRaw(s).title })), top_authors: topA.map((id, n) => ({ place: n + 1, author: id, name: authorById(id)?.name || id })), this_or_that: tv.data || [], monthly_votes: mv.data || [], exported: new Date().toISOString() };
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
        a.download = "papersoul-my-data.json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      }
      if (act === "signout") { await sb.auth.signOut(); location.href = "index.html"; }
      if (act === "delete") {
        const ast = $("#acct-status");
        if (!confirm("Delete your PaperSoul account?\n\nYour profile, ratings, reviews, shelves, favourites and votes will be removed for good. This can't be undone.")) return;
        ast.textContent = "Deleting…";
        const { error } = await sb.rpc("delete_my_account");
        if (error) { ast.textContent = `That didn't work. Please write to ${C.email || "us"} and we'll delete it by hand.`; return; }
        await sb.auth.signOut();
        try { localStorage.removeItem(P.LIST); localStorage.removeItem(CONSENT); } catch {}
        location.replace("index.html");
      }
    };

    /* ----- forms ----- */
    $("#goal")?.addEventListener("submit", async e => {
      e.preventDefault();
      const n = Math.round(+$("#goal-n").value);
      if (!(n >= 1 && n <= 365)) { $("#goal-n").setAttribute("aria-invalid", "true"); $("#goal-n").focus(); return; }
      const { error } = await sb.from("profiles").update({ reading_goal: n }).eq("id", user.id);
      if (error) { shareStatus.textContent = "That didn't save. Please try again."; return; }
      profile.reading_goal = n; goalEdit = false;
      drawGoal();
      track("goal-set");
    });
    $("#priv")?.addEventListener("change", async e => {
      const on = e.target.checked, ast = $("#acct-status");
      const { error } = await sb.from("profiles").update({ is_private: on }).eq("id", user.id);
      if (error) { e.target.checked = !on; ast.textContent = "That didn't save. Please try again."; return; }
      profile.is_private = on;
      ast.textContent = on ? "Your profile is private now." : "Your profile is public again.";
    });
    if (extras) {
      // results appear while typing; a short pause after the last key avoids a search per letter
      let seq = 0, timer = 0, undo = null;
      const st = $("#find-status"), fq = $("#find-q");
      const runSearch = async () => {
        const q = fq.value.trim(), my = ++seq;
        clearTimeout(timer);
        if (q.length < 2) { results = []; aResults = []; booksOf = ""; drawFind(); st.textContent = ""; return; }
        st.textContent = "Searching…";
        // each tab looks for its own kind: books, authors, or both on Shelves
        const [ra, rb] = await Promise.allSettled([v5 && tab !== "tbooks" ? searchAuthors(q) : Promise.resolve([]), tab !== "tauthors" ? searchBooks(q) : Promise.resolve([])]);
        if (my !== seq) return; // a newer search is on its way
        if (ra.status === "rejected" && rb.status === "rejected") { st.textContent = "Search isn't working right now. Please try again in a minute."; return; }
        aResults = ra.value || []; results = rb.value || []; booksOf = "";
        drawFind();
        const n = aResults.length + results.length;
        st.innerHTML = n ? `${n} found <span class="find-credit">· search by ${searchedWith || "Open Library"}</span> · <button class="link-btn" type="button" data-clear>Clear</button>` : "Nothing found. Try fewer words, or check the spelling.";
      };
      let lastMode = tab;
      onTab = () => {
        if (tab === lastMode || !["shelves", "tbooks", "tauthors", "ratings"].includes(tab)) return;
        lastMode = tab;
        if (fq.value.trim().length >= 2) runSearch();
        else { results = []; aResults = []; booksOf = ""; drawFind(); }
      };
      fq.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(runSearch, fq.value.trim().length < 2 ? 0 : 350); });
      $("#find-form").addEventListener("submit", e => { e.preventDefault(); runSearch(); });

      // choosing a shelf or a Top 3 closes the search, so one search adds one book; Undo puts it back
      const done = (label, where) => {
        seq++; clearTimeout(timer); results = []; aResults = []; booksOf = ""; fq.value = ""; drawFind();
        st.innerHTML = `✓ <b${lang(label)}>${esc(label)}</b> ${where}. <button class="link-btn" type="button" data-undo>Undo</button>`;
      };
      $("#find-list").addEventListener("click", async e => {
        const ab = e.target.closest("[data-add-a], [data-books-of]");
        if (ab) {
          e.stopPropagation();
          const a = aResults.find(x => x.id === (ab.dataset.addA || ab.dataset.booksOf));
          if (!a) return;
          if (ab.dataset.booksOf) { // swap the results for this author's books
            const my = ++seq;
            st.textContent = "Finding their books…";
            try {
              const r = await booksByAuthor(a);
              if (my !== seq) return;
              results = r; aResults = []; booksOf = a.name;
              drawFind();
              st.innerHTML = `${r.length} found · <button class="link-btn" type="button" data-clear>Clear</button>`;
            } catch { if (my === seq) st.textContent = "That didn't load. Please try again in a minute."; }
            return;
          }
          if (topA.includes(a.id)) { st.textContent = "They're already in your Top 3 authors."; return; }
          if (topA.length >= TOP_N) { st.textContent = "Your Top 3 authors is full. Remove one first, then add this."; return; }
          if (!(await keepExtAuthor(a))) { st.textContent = "That didn't save. Please try again."; return; }
          undo = { topA: [...topA] };
          topA.push(a.id);
          drawTopA(); saveTopA();
          showTab("tauthors");
          done(a.name, `added to your Top 3 authors at number ${topA.length}`);
          return;
        }
        const b = e.target.closest("[data-add]");
        if (!b) return;
        e.stopPropagation();
        const i = results.find(r => r.slug === b.dataset.slug), k = b.dataset.add;
        if (!i) return;
        if (k === "top" ? top.includes(i.slug) : posOf(i.slug) === k) { st.textContent = `It's already ${k === "top" ? "in your Top 3 books" : `on ${SHELVES.find(x => x[0] === k)[1]}`}.`; return; }
        if (k === "top" && top.length >= TOP_N) { st.textContent = "Your Top 3 books is full. Remove one first, then add this."; return; }
        if (!(await keepExt(i))) { st.textContent = "That didn't save. Please try again."; return; }
        if (k === "top") {
          undo = { top: [...top] };
          top.push(i.slug);
          drawTop(); saveTop();
          showTab("tbooks");
          done(i.title, `added to your Top 3 books at number ${top.length}`);
          return;
        }
        undo = { slug: i.slug, k: posOf(i.slug) };
        shelfTab = k;
        showTab("shelves");
        if (!(await moveTo(i.slug, k))) return; // moveTo has already said it didn't save
        done(i.title, `added to ${SHELVES.find(x => x[0] === k)[1]}`);
      });
      st.addEventListener("click", async e => {
        if (!e.target.closest("[data-undo]") || !undo) return;
        e.stopPropagation();
        const u = undo; undo = null;
        if (u.top) { top = u.top; drawTop(); saveTop(); }
        else if (u.topA) { topA = u.topA; drawTopA(); saveTopA(); }
        else { if (u.k) shelfTab = u.k; await moveTo(u.slug, u.k); }
        st.textContent = "Undone.";
      });
      $("#shelves").addEventListener("change", e => { const s = e.target.closest("[data-move]"); if (s) moveTo(s.dataset.move, s.value); });
      const favClick = e => {
        const b = e.target.closest("[data-t5], [data-ta]");
        if (!b) return;
        const g = b.dataset.t5 ? "t5" : "ta", list = g === "t5" ? top : topA, n = +b.dataset.n, a = b.dataset[g];
        if (a === "x") list.splice(n, 1);
        else { const m = a === "up" ? n - 1 : n + 1; [list[n], list[m]] = [list[m], list[n]]; }
        if (g === "t5") { drawTop(); saveTop(); } else { drawTopA(); saveTopA(); }
        drawFind();
        $(`[data-${g}="${a}"][data-n="${a === "up" ? n - 1 : a === "down" ? n + 1 : n}"]`, $(`#${g}`))?.focus(); // keep the keyboard where it was
      };
      root.querySelectorAll(".fav-pane").forEach(p => p.addEventListener("click", favClick));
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
    const five = monthFive(mk), inFive = new Set(five.map(b => b.slug));
    Object.keys(votes).forEach(s => { if (!inFive.has(s)) delete votes[s]; }); // only this month's five count
    if (mine && !inFive.has(mine)) mine = "";
    const order = [...five].sort((x, y) => (votes[y.slug] || 0) - (votes[x.slug] || 0));
    const draw = () => {
      const all = Object.values(votes).reduce((s, n) => s + n, 0), top = Math.max(1, ...Object.values(votes));
      sec.innerHTML = `<div class="more-h"><h2>Book of the month.</h2><span class="small vote-total">Total votes: <b>${all}</b></span></div>
        <p class="lede vote-lede">Vote for the read we'll all talk about in ${esc(P.lineupMonth)}. ${user ? "You can change your vote." : ""}</p>
        <ol class="vote-list">${order.map(b => {
          const n = votes[b.slug] || 0, me = mine === b.slug;
          return `<li${me ? ' class="mine"' : ""}>
            <span class="vote-t">${titleLink(b.slug)} <span class="small"${lang(authorName(b))}>${esc(authorName(b))}</span></span>
            <span class="vote-bar" aria-hidden="true"><i style="width:${n / top * 100}%"></i></span>
            <span class="vote-n"><b>${all ? Math.round(n / all * 100) : 0}%</b> · ${n} ${n === 1 ? "vote" : "votes"}</span>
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

  // a short list of authors: initials, name, and a quiet line under it
  const authorList = (list, sub) => `<ol class="au-list">${list.map((a, n) => `<li>${avatar(a)}<div>${authorLink(a)}<span class="small">${sub(a, n)}</span>${r2card("a", a.id)}</div></li>`).join("")}</ol>`;

  /* ---------- community: the books and authors in most readers' Top 3 ---------- */
  const renderFavs = async () => {
    const sec = $("#favs");
    if (!sec) return;
    const [bs, as] = await Promise.all([
      sb.from("top_five_stats").select("book_slug, picks").order("picks", { ascending: false }).limit(12),
      sb.from("top_author_stats").select("author_id, picks").order("picks", { ascending: false }).limit(12)
    ]);
    if (bs.error) { sec.hidden = true; return; }
    await Promise.all([loadExt(bs.data.map(r => r.book_slug)), loadExtAuthors((as.data || []).map(r => r.author_id))]);
    const books = bs.data.filter(r => info(r.book_slug)).slice(0, 3);
    const authors = (as.data || []).map(r => ({ ...authorById(r.author_id), picks: r.picks })).filter(a => a.name).slice(0, 3);
    const readers = n => `In ${n} ${n === 1 ? "reader's" : "readers'"} Top 3`;
    sec.innerHTML = `<div class="more-h"><h2>Readers' favourites.</h2><a class="link" href="account.html#tbooks">${user ? "Pick your favourites" : "Sign in to pick yours"}</a></div>
      ${books.length || authors.length ? `<div class="fav-split${authors.length ? "" : " solo"}">
        ${books.length ? `<div><p class="small fav-h">Most-loved books</p><div class="grid fav-books">${books.map((r, i) => card(info(r.book_slug), readers(r.picks), i)).join("")}</div></div>` : ""}
        ${authors.length ? `<div><p class="small fav-h">Most-loved authors</p>${authorList(authors, a => readers(a.picks))}</div>` : ""}
      </div>` : `<p class="rv-empty">No favourites picked yet. Yours could be the first.</p>`}`;
    sec.hidden = false;
    reveal(sec);
  };

  /* ---------- Books & Authors page: search any book or author, and rate it ---------- */
  const booksSearch = () => {
    const wrap = $("#bfind"), form = $("#bfind-form");
    if (!wrap || !form || form.dataset.on) return;
    form.dataset.on = "1";
    form.hidden = false; // results show under the heading only while there's a search
    const fq = $("#bfind-q"), st = $("#bfind-status"), list = $("#bfind-list");
    let seq = 0, timer = 0;
    const row = (cv, title, sub, key) => `<li><div class="find-cv">${cv}</div><div class="find-b"><p class="find-t">${title}</p><p class="small">${sub}</p><div class="r2 row" data-r2="${key}"></div></div></li>`;
    const clear = () => { seq++; clearTimeout(timer); list.innerHTML = ""; st.textContent = ""; wrap.hidden = true; };
    const run = async () => {
      const q = fq.value.trim(), my = ++seq;
      clearTimeout(timer);
      if (q.length < 2) return clear();
      wrap.hidden = false;
      st.textContent = "Searching…";
      const [ra, rb] = await Promise.allSettled([searchAuthors(q), searchBooks(q)]);
      if (my !== seq) return; // a newer search is on its way
      if (ra.status === "rejected" && rb.status === "rejected") { st.textContent = "Search isn't working right now. Please try again in a minute."; return; }
      const as = ra.value || [], bs = rb.value || [];
      bs.forEach(i => { if (isExt(i.slug)) pend.b[i.slug] = i; });
      as.forEach(a => { if (!a.site) pend.a[a.id] = a; });
      list.innerHTML = (as.length ? `<li class="find-h">Authors</li>${as.map(a => row(avatar(a), authorLink(a), [a.years, a.known ? `known for ${esc(a.known)}` : "", a.site ? "on PaperSoul" : ""].filter(Boolean).join(" · "), `a:${esc(a.id)}`)).join("")}` : "")
        + (bs.length ? `${as.length ? `<li class="find-h">Books</li>` : ""}${bs.map(i => row(anyCover(i), anyTitle(i), `<span${lang(i.author)}>${esc(i.author)}</span>${i.site ? `${i.author ? " · " : ""}on PaperSoul's list` : ""}`, `b:${esc(i.slug)}`)).join("")}` : "");
      const n = as.length + bs.length;
      st.innerHTML = n ? `${n} found <span class="find-credit">· search by ${searchedWith || "Open Library"}</span> · <button class="link-btn" type="button" data-bclear>Clear</button>` : "Nothing found. Try fewer words, or check the spelling.";
    };
    fq.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(run, fq.value.trim().length < 2 ? 0 : 350); });
    $("#bfind-form").addEventListener("submit", e => { e.preventDefault(); run(); });
    st.addEventListener("click", e => { if (e.target.closest("[data-bclear]")) { fq.value = ""; clear(); fq.focus(); } });
  };

  /* ---------- Books & Authors page: Trending, the three books readers added most ---------- */
  const renderTrending = async () => {
    if (!$("#catalogue") || !P.setTrending) return;
    renderTrendingAuthors();
    const { data, error } = await sb.from("trending_books").select("book_slug, recent, readers")
      .order("recent", { ascending: false }).order("readers", { ascending: false }).limit(15);
    if (error) return; // keep PaperSoul's picks
    const rows = data.filter(r => !bookOf(r.book_slug)?.ours && hasPage(r.book_slug));
    await loadExt(rows.map(r => r.book_slug));
    const picks = rows.map(r => r.book_slug).filter(info).slice(0, 3);
    for (const b of P.pickOrder) { if (picks.length >= 3) break; if (!picks.includes(b.slug)) picks.push(b.slug); } // too few adds yet: picks fill in
    P.setTrending(picks.map((s, n) => { const b = bookOf(s), i = info(s); return b ? P.item(b, n, true) : card(i, `<span${lang(i.author)}>${esc(i.author)}</span>`, n, "Trending"); }).join(""));
  };

  const renderTrendingAuthors = async () => {
    const { data, error } = await sb.from("trending_authors").select("author_id, recent, readers")
      .order("recent", { ascending: false }).order("readers", { ascending: false }).limit(15);
    if (error || !P.setTrendingAuthors) return; // keep the authors of PaperSoul's picks
    await loadExtAuthors(data.map(r => r.author_id));
    const ids = data.map(r => r.author_id).filter(authorById).slice(0, 3);
    for (const a of P.authorPicks) { if (ids.length >= 3) break; if (!ids.includes(a.slug)) ids.push(a.slug); } // too few picks yet: fill in
    P.setTrendingAuthors(ids.map(authorById).map(a => ({ id: a.id, name: a.name, sub: a.years })));
  };

  /* ---------- a reader's public profile ---------- */
  const readerPage = async () => {
    const root = $("#reader");
    const id = decodeURIComponent(location.hash.slice(1));
    const missing = () => { root.innerHTML = `<h1>Reader not found.</h1><div class="actions"><a class="btn" href="books.html">See the books</a></div>`; document.title = "Not found | PaperSoul"; };
    if (!/^[0-9a-f-]{36}$/i.test(id)) return missing();
    const [pf, tf, ta, rt, ar] = await Promise.all([
      sb.from("profiles").select("*").eq("id", id).maybeSingle(),
      sb.from("top_five").select("place, book_slug").eq("user_id", id).order("place"),
      sb.from("top_authors").select("place, author_id").eq("user_id", id).order("place"),
      sb.from("ratings").select("book_slug, stars, review, updated_at").eq("user_id", id).order("updated_at", { ascending: false }).limit(100),
      sb.from("author_ratings").select("author_id, stars, updated_at").eq("user_id", id).order("updated_at", { ascending: false }).limit(50)
    ]);
    if (decodeURIComponent(location.hash.slice(1)) !== id) return; // moved on meanwhile
    if (!pf.data) return missing();
    const who = pf.data.display_name || "Reader", me = user?.id === id;
    if (pf.data.is_private && !me) {
      document.title = `${who} | PaperSoul`;
      root.innerHTML = `<p class="crumbs">Reader</p><h1${lang(who)}>${esc(who)}</h1><p class="lede">This reader keeps their profile private.</p><div class="actions"><a class="btn ghost" href="books.html">See the books</a></div>`;
      return;
    }
    const aRated = ar.error ? [] : ar.data || [];
    await Promise.all([loadExt([...(tf.data || []), ...(rt.data || [])].map(r => r.book_slug)), loadExtAuthors([...(ta.data || []), ...aRated].map(r => r.author_id))]);
    const topA = (ta.data || []).map(r => authorById(r.author_id)).filter(Boolean).slice(0, TOP_N);
    const top = (tf.data || []).filter(r => info(r.book_slug)).slice(0, TOP_N), rated = (rt.data || []).filter(r => info(r.book_slug));
    const ratedA = aRated.map(r => ({ ...authorById(r.author_id), stars: r.stars })).filter(a => a.name);
    document.title = `${who} | PaperSoul`;
    root.innerHTML = `
      <p class="crumbs">Reader${me ? (pf.data.is_private ? " · your profile is private, so only you see this" : " · this is how others see you") : ""}</p>
      <h1${lang(who)}>${esc(who)}</h1>
      ${pf.data.bio ? `<p class="lede"${lang(pf.data.bio)}>${esc(pf.data.bio)}</p>` : ""}
      <p class="small reader-since">Reading with PaperSoul since ${new Date(pf.data.created_at).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</p>
      ${me ? `<div class="actions"><a class="btn ghost" href="account.html">Edit your profile</a></div>` : ""}
      <section class="sec">
        <div class="more-h"><h2>Favourites.</h2>${me ? `<a class="link" href="account.html#tbooks">Change them</a>` : ""}</div>
        ${top.length || topA.length ? `<div class="fav-split${topA.length ? "" : " solo"}">
          ${top.length ? `<div><p class="small fav-h">Top 3 books</p><div class="grid fav-books">${top.map((r, i) => { const b = info(r.book_slug); return card(b, `No. ${i + 1}${b.author ? ` · <span${lang(b.author)}>${esc(b.author)}</span>` : ""}`, i); }).join("")}</div></div>` : ""}
          ${topA.length ? `<div><p class="small fav-h">Top 3 authors</p>${authorList(topA, (a, n) => `No. ${n + 1}${a.years ? ` · ${esc(a.years)}` : ""}`)}</div>` : ""}
        </div>` : `<p class="rv-empty">${me ? "You haven't picked your favourites yet." : "No favourites yet."}</p>`}
      </section>
      <section class="sec">
        <div class="more-h"><h2>Ratings.</h2></div>
        ${rated.length && ratedA.length ? `<p class="small fav-h">Books</p>` : ""}
        ${rated.map(r => `<article class="review">
            <header><b>${anyTitle(info(r.book_slug))}</b>${starRow(r.stars)}<time class="small" datetime="${esc(r.updated_at)}">${when(r.updated_at)}</time></header>
            ${r.review ? `<p${lang(r.review)}>${esc(r.review)}</p>` : ""}
          </article>`).join("")}
        ${ratedA.length ? `<p class="small fav-h">Authors</p><ol class="au-list">${ratedA.map(a => `<li>${avatar(a)}<div>${authorLink(a)}<span class="small">${starRow(a.stars)}</span></div></li>`).join("")}</ol>` : ""}
        ${rated.length || ratedA.length ? "" : `<p class="rv-empty">No ratings yet.</p>`}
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
    else if (page === "books") { booksSearch(); renderTrending(); }
    else if (page === "community") { renderVote(); renderFavs(); } // This or That is paused for now
  };
  const { data: { session } } = await sb.auth.getSession();
  await setUser(session?.user || null);
  route();
  scanR2();
  new MutationObserver(scanR2).observe(document.body, { childList: true, subtree: true });
  // signing in or out in another tab, or a link landing here, changes who is signed in
  sb.auth.onAuthStateChange((_, s) => {
    const u = s?.user || null;
    if ((u?.id || null) !== (user?.id || null)) setTimeout(() => setUser(u).then(route));
  });
  if (page === "book") addEventListener("hashchange", () => setTimeout(renderBook));
  if (page === "reader") addEventListener("hashchange", readerPage);
})();
