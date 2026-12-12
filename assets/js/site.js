/* PaperSoul: header, footer, covers, the opening-book reader, and each page's small logic.
   No framework, no build step. */
(() => {
  const C = window.PS_CONFIG || {};
  const D = window.PS_DATA || { books: [], authors: [] };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const isHindi = s => /[ऀ-ॿ]/.test(s || "");
  const lang = s => isHindi(s) ? ' lang="hi"' : "";
  const page = document.body.dataset.page;
  const motionOK = !matchMedia("(prefers-reduced-motion: reduce)").matches;

  const authorOf = b => D.authors.find(a => a.slug === b.author);
  const booksBy = a => D.books.filter(b => b.author === a.slug);
  const year = b => (b.details || {})["First published"] || "";
  const PICK = "Chosen by PaperSoul. Published by others.";
  const OURS = "Published by PaperSoul.";
  const note = b => b.ours ? OURS : PICK;
  const badge = b => b.ours ? `<span class="cv-badge">By PaperSoul</span>` : "";

  /* ---------- header and footer ---------- */
  const NAV = [["home", "Home", "index.html"], ["books", "Books & Authors", "books.html"], ["publish", "Publish yours", "publish.html"], ["community", "Community", "community.html"]];
  const here = ["book", "author"].includes(page) ? "books" : page;
  const head = $("[data-component=header]");
  if (head) {
    head.outerHTML = `<a class="skip" href="#main">Skip to content</a>
      <header class="site-head"><div class="wrap head-in">
        <a class="brand" href="index.html" aria-label="PaperSoul, home"><img class="logo" src="assets/img/logo-mark.png" alt="" width="300" height="320"><span>Paper<em>Soul</em></span></a>
        <button class="toggle" aria-expanded="false" aria-controls="nav">Menu</button>
        <nav id="nav" class="nav" aria-label="Main"><ul>${NAV.map(([k, t, h]) => `<li><a href="${h}"${k === here ? ' aria-current="page"' : ""}>${t}</a></li>`).join("")}</ul></nav>
      </div></header>`;
    const t = $(".toggle"), n = $("#nav"), sh = $(".site-head");
    t.addEventListener("click", () => { const o = t.getAttribute("aria-expanded") !== "true"; t.setAttribute("aria-expanded", o); n.classList.toggle("open", o); });
    const onScroll = () => sh.classList.toggle("scrolled", scrollY > 8);
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }
  const foot = $("[data-component=footer]");
  if (foot) {
    const soc = Object.entries(C.social || {}).filter(([, u]) => u);
    const names = { reddit: "Reddit", discord: "Discord", telegram: "Telegram", instagram: "Instagram", x: "X", linkedin: "LinkedIn", youtube: "YouTube" };
    const news = C.newsletter ? `<section class="news wrap" aria-label="Newsletter">
      <div><h2>Once a month.</h2><p>New reads, writing prompts and PaperSoul events, in your inbox.</p></div>
      <form class="news-form" data-form="newsletter" novalidate>
        <label class="sr" for="nl-email">Email</label>
        <input id="nl-email" name="email" type="email" autocomplete="email" placeholder="your@email.com" required>
        <button class="btn" type="submit">Subscribe</button>
        <span class="err" id="nl-email-err"></span>
        <p class="status" role="status"></p>
      </form>
    </section>` : "";
    foot.outerHTML = news + `<footer class="site-foot"><div class="wrap foot">
      <span>PaperSoul · Hindi and English literature © ${new Date().getFullYear()}</span>
      <ul>${C.email ? `<li><a href="mailto:${esc(C.email)}">${esc(C.email)}</a></li>` : ""}<li><a href="about.html">About</a></li><li><a href="publish.html#write">Contact</a></li><li><a href="privacy.html">Privacy</a></li><li><a href="terms.html">Terms</a></li>${soc.map(([k, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${names[k] || k}</a></li>`).join("")}</ul>
    </div></footer>`;
  }

  $$("[data-social]").forEach(el => { const u = (C.social || {})[el.dataset.social]; if (u) el.href = u; else el.remove(); });
  $$("[data-email]").forEach(el => { if (C.email) { el.textContent = C.email; el.href = "mailto:" + C.email; } else el.closest("[data-email-wrap]")?.remove(); });

  /* ---------- the month ---------- */
  const L = D.lineup || {};
  const fill = { month: L.month || "this month", when: [L.month, L.year].filter(Boolean).join(" ") || "This month" };
  $$("[data-lineup]").forEach(el => { const v = fill[el.dataset.lineup]; if (v) el.textContent = v; });

  /* ---------- covers ---------- */
  const tone = b => Number(b.tone) % 7 || 0;
  const cover = b => {
    if (b.cover) return `<div class="cover has-img"><img src="${esc(b.cover)}" alt="" loading="lazy" decoding="async"></div>`;
    const a = authorOf(b), t = b.coverWord || b.title;
    return `<div class="cover tone-${tone(b)}">${badge(b)}<span class="cv-t"${lang(t)}>${esc(t)}</span><span class="cv-a"${lang(a?.name)}>${esc(a?.name || "")}</span></div>`;
  };
  // "★ 4.3" from PaperSoul readers, and your own stars: account.js fills these in when it can
  const r2card = slug => `<span class="r2 card" data-r2="b:${esc(slug)}" hidden></span>`;
  // The cover opens the book in place; the title goes to its page.
  const coverLink = b => `<a class="cv-link" data-open href="book.html#${esc(b.slug)}" aria-label="${esc(b.title)}">${cover(b)}</a>`;
  const item = (b, i = 0, trend = false) => {
    const a = authorOf(b);
    return `<article data-reveal style="--i:${i % 4}">${coverLink(b)}
      <div class="cap"><div>${trend ? `<em class="ours-tag">Trending</em>` : b.ours ? `<em class="ours-tag">By PaperSoul</em>` : ""}<a href="book.html#${esc(b.slug)}"${lang(b.title)}>${esc(b.title)}</a><span${lang(a?.name)}>${esc(a?.name || "")}</span>${r2card(b.slug)}</div>${heart(b)}</div></article>`;
  };
  // A title page under a hinged cover
  const opener = (b, id = "") => {
    const a = authorOf(b), y = year(b);
    return `<div class="opener shut"${id ? ` id="${id}"` : ""}>
      <div class="titlepage" aria-hidden="true">
        <span class="tp-k">${esc(b.genre)}</span>
        <span class="tp-t"${lang(b.title)}>${esc(b.title)}</span>
        <span class="tp-a"${lang(a?.name)}>${esc(a?.name || "")}</span>
        ${y ? `<span class="tp-y">${esc(y)}</span>` : ""}
      </div>
      ${[0, 1, 2, 3].map(k => `<span class="leaf" style="--k:${k}" aria-hidden="true"></span>`).join("")}
      <div class="board"><div class="face front">${cover(b)}</div><div class="face back"></div></div>
    </div>`;
  };
  const funFact = b => b.fact ? `<aside class="funfact"><b>Fun fact</b><p>${esc(b.fact)}</p></aside>` : "";
  const facts = (b, keys) => {
    const d = { Language: b.lang, Form: b.genre, ...(b.details || {}) };
    const rows = (keys || Object.keys(d)).filter(k => d[k]);
    return `<dl class="facts">${rows.map(k => `<div><dt>${esc(k)}</dt><dd>${esc(d[k])}</dd></div>`).join("")}</dl>`;
  };

  /* ---------- reading list: saved in this browser, no account needed ---------- */
  const LIST = "ps-reading-list";
  const getList = () => { try { return JSON.parse(localStorage.getItem(LIST)) || []; } catch { return []; } };
  const inList = slug => getList().includes(slug);
  const HEART = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3s-7.4-4.5-9.2-9.2C1.6 7.8 3.7 4.6 7 4.6c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.3 0 5.4 3.2 4.2 6.5-1.8 4.7-9.2 9.2-9.2 9.2z"/></svg>`;
  const heart = (b, big) => {
    const on = inList(b.slug);
    return `<button class="want${big ? " big" : ""}" type="button" data-want="${esc(b.slug)}" aria-pressed="${on}" aria-label="Want to read: ${esc(b.title)}" title="Want to read">${HEART}${big ? `<span class="want-t">${on ? "On your list" : "Want to read"}</span>` : ""}</button>`;
  };

  /* ---------- share: WhatsApp, X, and the phone's share sheet (Instagram and the rest) ---------- */
  const SITE = "https://papersoul.biz/";
  const shareBar = (url, text, label = "Share") => `<div class="share" data-url="${esc(url)}" data-text="${esc(text)}">
      <span class="small">${esc(label)}</span>
      <a class="sh" href="https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}" target="_blank" rel="noopener">WhatsApp</a>
      <a class="sh" href="https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}" target="_blank" rel="noopener">X</a>
      <button class="sh" type="button" data-share-more>${navigator.share ? "Instagram &amp; more" : "Copy link"}</button>
    </div>`;
  const bookShare = b => {
    const a = authorOf(b), by = a ? ` by ${a.name}` : "";
    const text = b.ours ? `"${b.title}"${by}, published by PaperSoul.` : `"${b.title}"${by}, on PaperSoul.`;
    return shareBar(`${SITE}book.html#${b.slug}`, text, "Share this book");
  };

  /* ---------- reveal on scroll ---------- */
  let io = null;
  if (motionOK && "IntersectionObserver" in window) {
    document.documentElement.classList.add("js");
    io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -6% 0px", threshold: .1 });
  }
  const reveal = (r = document) => $$("[data-reveal]:not(.in)", r).forEach(el => io ? io.observe(el) : el.classList.add("in"));

  /* ---------- reader: the clicked book flies forward and opens ---------- */
  const reader = document.createElement("dialog");
  reader.className = "reader";
  reader.setAttribute("aria-labelledby", "rd-title");
  document.body.append(reader);
  let src = null, closing = false;

  const openReader = (b, from) => {
    closing = false;
    const a = authorOf(b);
    reader.innerHTML = `<div class="rd-in">
        <div class="rd-book">${opener(b)}</div>
        <div class="rd-info">
          <h2 id="rd-title" tabindex="-1"${lang(b.title)}>${esc(b.title)}</h2>
          ${a ? `<p class="by"><a href="author.html#${esc(a.slug)}"${lang(a.name)}>${esc(a.name)}</a></p>` : ""}
          <p class="rd-meta">${year(b) ? `<span>Published <b>${esc(year(b))}</b></span>` : ""}<span>${esc(b.genre)}</span><span>${esc(b.lang)}</span></p>
          <p class="rd-label">The story</p>
          <p class="rd-story">${esc(b.story || b.blurb)}</p>
          ${funFact(b)}
          <div class="actions"><a class="btn" href="book.html#${esc(b.slug)}">More about it</a>${heart(b, true)}${b.buy ? `<a class="btn ghost" href="${esc(b.buy.url)}" target="_blank" rel="noopener">${esc(b.buy.label)}</a>` : ""}</div>
          ${bookShare(b)}
          <p class="pick">${note(b)}</p>
        </div>
      </div>
      <button class="rd-x" type="button">Close</button>`;
    reader.classList.remove("opened", "leaving", "on");
    reader.showModal();
    $("#rd-title", reader).focus({ preventScroll: true });
    document.documentElement.classList.add("reading");
    const op = $(".opener", reader), board = $(".board", reader);
    const open = () => { op.classList.remove("shut"); reader.classList.add("opened"); };
    setTimeout(() => reader.classList.add("on"), 20);
    src = from;
    if (!from || !motionOK) { setTimeout(open, 60); return; }
    // FLIP: start the closed book exactly over the cover that was clicked
    const f = from.getBoundingClientRect(), t = board.getBoundingClientRect();
    op.style.transformOrigin = "0 0";
    op.style.transition = "none";
    op.style.transform = `translate(${f.left - t.left}px, ${f.top - t.top}px) scale(${f.width / t.width})`;
    from.style.visibility = "hidden";
    op.getBoundingClientRect();
    setTimeout(() => { op.style.transition = "transform .75s cubic-bezier(.2,.7,.2,1)"; op.style.transform = ""; }, 20);
    setTimeout(() => { op.style.transition = op.style.transform = op.style.transformOrigin = ""; open(); }, 800);
  };
  const cleanup = () => {
    document.documentElement.classList.remove("reading");
    if (src) src.style.visibility = "";
    src = null;
    if (!reader.open) reader.innerHTML = "";
  };
  const closeReader = () => {
    if (closing || !reader.open) return;
    closing = true;
    $(".opener", reader)?.classList.add("shut");
    reader.classList.remove("opened", "on");
    reader.classList.add("leaving");
    setTimeout(() => { reader.close(); cleanup(); }, motionOK ? 450 : 0);
  };
  reader.addEventListener("close", cleanup);
  reader.addEventListener("cancel", e => { e.preventDefault(); closeReader(); });
  reader.addEventListener("click", e => { if (e.target === reader || e.target.classList.contains("rd-in") || e.target.closest(".rd-x")) closeReader(); });

  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest("a[data-open]");
    if (!link || reader.contains(link)) return;
    const b = D.books.find(x => x.slug === decodeURIComponent(link.hash.slice(1)));
    if (!b) return;
    e.preventDefault();
    openReader(b, link.querySelector(".cover"));
  });

  /* ---------- visitor stats (GoatCounter, only once configured) ---------- */
  if (C.goatcounter && !/^(localhost|127\.)/.test(location.hostname) && location.protocol !== "file:") {
    const gc = document.createElement("script");
    gc.async = true;
    gc.src = "https://gc.zgo.at/count.js";
    gc.dataset.goatcounter = `https://${C.goatcounter}.goatcounter.com/count`;
    document.head.append(gc);
  }
  // counts an action (newsletter sign-up, sent form, finished quiz) as an event in GoatCounter
  const track = name => { try { window.goatcounter?.count?.({ path: name, title: name, event: true }); } catch {} };

  /* ---------- pages ---------- */
  if (page === "home") {
    // the wordmark is typed out, letter by letter, behind a blinking caret
    const bm = $(".brandmark");
    if (bm && motionOK) {
      const chars = $$(".ch", bm), caret = document.createElement("span");
      caret.className = "caret";
      caret.setAttribute("aria-hidden", "true");
      bm.classList.add("typing");
      chars[0].before(caret);
      let i = 0;
      const type = () => {
        if (i < chars.length) {
          chars[i].classList.add("on");
          chars[i].after(caret);
          i++;
          setTimeout(type, 95 + Math.random() * 70);
        } else { caret.classList.add("done"); setTimeout(() => caret.remove(), 3600); }
      };
      setTimeout(type, 450);
    }
  }

  // the three Trending books; PaperSoul's picks, Hindi and English in turn, until readers' adds are known
  const pickOrder = (() => { const h = D.books.filter(b => !b.ours && b.lang === "Hindi"), e = D.books.filter(b => !b.ours && b.lang !== "Hindi"), out = []; for (let i = 0; i < Math.max(h.length, e.length); i++) { if (h[i]) out.push(h[i]); if (e[i]) out.push(e[i]); } return out; })();
  let trendHtml = pickOrder.slice(0, 3).map((b, i) => item(b, i, true)).join("");
  const setTrending = h => { trendHtml = h; const el = $("#trend-grid"); if (el) { el.innerHTML = h; $$("[data-reveal]", el).forEach(x => x.classList.add("in")); } };
  // Trending authors: until readers' picks are known, the authors of those first picks
  const initials = n => (n || "").replace(/[^\p{L}\p{M}\s]/gu, "").trim().split(/\s+/).map(w => [...w][0] || "").slice(0, 2).join("").toUpperCase() || "?";
  const auList = list => `<ol class="au-list">${list.map(a => `<li><span class="au-av" aria-hidden="true"${lang(a.name)}>${esc(initials(a.name))}</span><div><a href="author.html#${esc(a.id)}"${lang(a.name)}>${esc(a.name)}</a><span class="small">${esc(a.sub || "")}</span><span class="r2 card" data-r2="a:${esc(a.id)}" hidden></span></div></li>`).join("")}</ol>`;
  const authorPicks = [...new Set(pickOrder.map(b => b.author))].map(s => D.authors.find(a => a.slug === s)).filter(Boolean);
  let trendAuHtml = auList(authorPicks.slice(0, 3).map(a => ({ id: a.slug, name: a.name, sub: a.place })));
  const setTrendingAuthors = list => { trendAuHtml = auList(list); const el = $("#trend-au"); if (el) el.innerHTML = trendAuHtml; };

  if (page === "books") {
    const root = $("#catalogue");
    const ours = D.books.filter(b => b.ours), reads = D.books.filter(b => !b.ours);
    // PaperSoul's own books: a highlighted card, not a plain cover
    const feature = b => {
      const a = authorOf(b), y = year(b);
      return `<article class="ours-card" data-reveal>
        <a class="cv-link" data-open href="book.html#${esc(b.slug)}" aria-label="${esc(b.title)}">${cover(b)}</a>
        <div>
          <em class="ours-tag">By PaperSoul</em>
          <h3${lang(b.title)}><a href="book.html#${esc(b.slug)}">${esc(b.title)}</a></h3>
          ${a ? `<p class="by"${lang(a.name)}>${esc(a.name)}</p>` : ""}
          <div class="r2 full" data-r2="b:${esc(b.slug)}" hidden></div>
          <p class="rd-meta">${y ? `<span>Published <b>${esc(y)}</b></span>` : ""}<span>${esc(b.genre)}</span><span>${esc(b.lang)}</span></p>
          <p class="ours-blurb">${esc(b.story || b.blurb)}</p>
          <div class="actions"><a class="btn" data-open href="book.html#${esc(b.slug)}">Open the book</a>${heart(b, true)}${b.buy ? `<a class="btn ghost" href="${esc(b.buy.url)}" target="_blank" rel="noopener">${esc(b.buy.label)}</a>` : ""}</div>
          ${bookShare(b)}
        </div>
      </article>`;
    };
    // PaperSoul's own book, small: a quiet strip under Trending, not a whole section
    const strip = b => {
      const a = authorOf(b);
      return `<a class="ours-strip" href="book.html#${esc(b.slug)}" data-reveal>
        <span class="os-cv" aria-hidden="true">${cover(b)}</span>
        <span class="os-b"><em class="ours-tag">New from PaperSoul</em><b${lang(b.title)}>${esc(b.title)}</b>${a ? `<span${lang(a.name)}>${esc(a.name)}</span>` : ""}</span>
        <span class="os-go">Open the book <span aria-hidden="true">→</span></span>
      </a>`;
    };
    // Trending: the three books readers added most. account.js fills it in; until then, three of PaperSoul's picks.
    const trending = () => `<section class="group" aria-labelledby="trend-h">
        <div class="group-h"><h3 id="trend-h">Trending.</h3><span class="small">Most added by PaperSoul readers · published by others</span></div>
        <div class="fav-split trend-split">
          <div class="grid fav-books trend-grid" id="trend-grid">${trendHtml}</div>
          <div><p class="small fav-h">Trending authors</p><div id="trend-au">${trendAuHtml}</div></div>
        </div>
      </section>`;
    const myList = () => {
      const bs = getList().map(s => D.books.find(b => b.slug === s)).filter(Boolean);
      return bs.length ? `<section class="group">
        <div class="group-h"><h3>Want to read.</h3><span class="small">${bs.length} ${bs.length === 1 ? "book" : "books"} · saved in this browser</span></div>
        <div class="grid">${bs.map(item).join("")}</div>
      </section>` : `<div class="list-empty"><p>Your list is empty.</p><p class="small">Tap ♡ on any book to save it here. It stays in this browser, no account needed.</p></div>`;
    };
    const countEl = $("[data-list-count]");
    const count = () => { if (countEl) { const n = getList().length; countEl.textContent = n ? n : ""; } };
    let view = location.hash === "#my-list" ? "list" : "all";
    const render = () => {
      count();
      root.innerHTML = view === "ours"
        ? `<div class="ours-list">${ours.map(feature).join("")}</div>`
        : view === "list" ? myList()
        : `${trending()}${ours.map(strip).join("")}`;
      $$("[data-view]").forEach(x => x.setAttribute("aria-pressed", x.dataset.view === view));
      if (first) { reveal(root); first = false; } else $$("[data-reveal]", root).forEach(el => el.classList.add("in")); // tab switches show at once
    };
    let first = true;
    $$("[data-view]").forEach(x => x.addEventListener("click", () => { view = x.dataset.view; render(); }));
    addEventListener("ps-list", () => { if (view === "list") render(); else count(); });
    render();
  }

  /* ---------- any other book or author, from Open Library: book.html#ol-OL…W, author.html#ol-OL…A ---------- */
  const OL_W = /^ol-OL[0-9]{1,12}W$/, OL_A = /^ol-OL[0-9]{1,12}A$/;
  const olGet = async path => { const r = await fetch(`https://openlibrary.org${path}`); if (!r.ok) throw new Error(r.status); return r.json(); };
  // Open Library text comes as plain text or { value }, often with markdown links and a "----" footer of sources
  const olText = v => (typeof v === "string" ? v : v?.value || "").replace(/\r/g, "").split(/\n-{3,}/)[0]
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\(\[[^\]]*\]\[\d+\]\)|\[\d+\]:\s*\S+/g, "").replace(/\[([^\]]+)\]\[\d+\]/g, "$1")
    .split(/\n\s*\n/).map(p => p.replace(/\s+/g, " ").trim()).filter(p => p.length > 1).slice(0, 4);
  const olYear = v => ((v || "").match(/\d{4}/) || [])[0] || "";
  const plainCover = (title, author, img, seed) => img
    ? `<div class="cover has-img"><img src="${esc(img)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"></div>`
    : `<div class="cover tone-${[...seed].reduce((h, c) => h + c.charCodeAt(0), 0) % 6}"><span class="cv-t"${lang(title)}>${esc(title)}</span><span class="cv-a"${lang(author)}>${esc(author)}</span></div>`;
  const extFail = (root, what) => { root.innerHTML = `<h1>That ${what} didn't load.</h1><p class="lede">Open Library may be busy. Please try again in a minute.</p><div class="actions"><button class="btn" type="button" onclick="location.reload()">Try again</button><a class="btn ghost" href="books.html">See the books</a></div>`; };
  const extBook = async (root, id) => {
    root.innerHTML = `<p class="crumbs"><a href="books.html">Books &amp; Authors</a></p><p class="small">Opening the book…</p>`;
    let w, a;
    try {
      w = await olGet(`/works/${id.slice(3)}.json`);
      const ak = (w.authors || []).map(x => x.author?.key || "").find(k => /^\/authors\/OL\d+A$/.test(k));
      a = ak ? await olGet(`${ak}.json`).catch(() => null) : null;
    } catch { if (location.hash.slice(1) === id) extFail(root, "book"); return; }
    if (decodeURIComponent(location.hash.slice(1)) !== id) return; // the reader moved on meanwhile
    const title = (w.title || "Untitled").slice(0, 300), author = (a?.name || "").slice(0, 200);
    const aid = a?.key ? `ol-${a.key.split("/").pop()}` : "";
    const c = (w.covers || []).find(n => n > 0), img = c ? `https://covers.openlibrary.org/b/id/${c}-L.jpg` : "";
    const about = olText(w.description), first = olYear(w.first_publish_date);
    window.PS.extBook = { slug: id, title, author, cover: c ? `https://covers.openlibrary.org/b/id/${c}-M.jpg` : "" };
    document.title = `${title} | PaperSoul`;
    root.innerHTML = `
      <p class="crumbs"><a href="books.html">Books &amp; Authors</a> / From Open Library</p>
      <div class="detail">
        <div class="stage"><div class="ext-cover">${plainCover(title, author, img, id)}</div></div>
        <div>
          <h1${lang(title)}>${esc(title)}</h1>
          ${author ? `<p class="by">${aid ? `<a href="author.html#${esc(aid)}"${lang(author)}>${esc(author)}</a>` : esc(author)}</p>` : ""}
          <div class="r2 full" data-r2="b:${esc(id)}" hidden></div>
          ${about.length ? `<div class="body">${about.map(p => `<p${lang(p)}>${esc(p)}</p>`).join("")}</div>` : ""}
          ${first ? `<dl class="facts"><div><dt>First published</dt><dd>${esc(first)}</dd></div></dl>` : ""}
          <p class="pick">Published by others. Details from <a href="https://openlibrary.org/works/${esc(id.slice(3))}" target="_blank" rel="noopener">Open Library</a>.</p>
          <div class="shelf-pick" data-shelf="${esc(id)}" hidden></div>
          ${shareBar(`${SITE}book.html#${id}`, `"${title}"${author ? ` by ${author}` : ""}, on PaperSoul.`, "Share this book")}
        </div>
      </div>
      <section class="sec ratings" id="ratings" data-book="${esc(id)}" hidden></section>`;
    scrollTo({ top: 0, behavior: "instant" });
    dispatchEvent(new Event("ps-page")); // account.js adds the shelves and the ratings
  };
  const extAuthor = async (root, id) => {
    root.innerHTML = `<p class="crumbs"><a href="books.html">Books &amp; Authors</a></p><p class="small">Loading…</p>`;
    let a, works;
    try {
      [a, works] = await Promise.all([
        olGet(`/authors/${id.slice(3)}.json`),
        olGet(`/search.json?author_key=${id.slice(3)}&sort=editions&limit=24&fields=key,title,cover_i,first_publish_year`).then(r => r.docs || []).catch(() => [])
      ]);
    } catch { if (location.hash.slice(1) === id) extFail(root, "author"); return; }
    if (decodeURIComponent(location.hash.slice(1)) !== id) return;
    const name = (a.name || a.personal_name || "Unknown").slice(0, 200);
    const by = olYear(a.birth_date), dy = olYear(a.death_date), years = by && dy ? `${by}–${dy}` : by ? `Born ${by}` : "";
    const bio = olText(a.bio), seen = new Set();
    const list = works.filter(w => { const k = (w.title || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ""); if (!k || seen.has(k) || !/^\/works\/OL\d+W$/.test(w.key || "")) return false; seen.add(k); return true; }).slice(0, 8);
    window.PS.extAuthor = { id, name, years };
    document.title = `${name} | PaperSoul`;
    root.innerHTML = `
      <p class="crumbs"><a href="books.html">Books &amp; Authors</a> / From Open Library</p>
      <div class="narrow">
        <h1${lang(name)}>${esc(name)}</h1>
        ${years ? `<p class="lede">${esc(years)}</p>` : ""}
        <div class="r2 full" data-r2="a:${esc(id)}" hidden></div>
        ${bio.length ? `<div class="prose" style="margin-top:40px">${bio.map(p => `<p${lang(p)}>${esc(p)}</p>`).join("")}</div>` : ""}
        <p class="pick">Details from <a href="https://openlibrary.org/authors/${esc(id.slice(3))}" target="_blank" rel="noopener">Open Library</a>.</p>
      </div>
      ${list.length ? `<section class="sec"><div class="more-h"><h2>Their books.</h2></div><div class="grid">${list.map((w, i) => {
        const s = `ol-${w.key.split("/").pop()}`, t = (w.title || "").slice(0, 300);
        return `<article data-reveal style="--i:${i % 4}"><a class="cv-link" href="book.html#${esc(s)}" aria-label="${esc(t)}">${plainCover(t, name, w.cover_i ? `https://covers.openlibrary.org/b/id/${w.cover_i}-M.jpg` : "", s)}</a>
          <div class="cap"><div><a href="book.html#${esc(s)}"${lang(t)}>${esc(t)}</a><span>${esc(w.first_publish_year || "")}</span>${r2card(s)}</div></div></article>`;
      }).join("")}</div></section>` : ""}`;
    reveal(root);
    scrollTo({ top: 0, behavior: "instant" });
    dispatchEvent(new Event("ps-page"));
  };

  if (page === "book") {
    const root = $("#book");
    const show = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      const b = D.books.find(x => x.slug === id);
      if (!b && OL_W.test(id)) return extBook(root, id);
      if (!b) {
        root.innerHTML = `<h1>Book not found.</h1><div class="actions"><a class="btn" href="books.html">See the books</a></div>`;
        document.title = "Not found | PaperSoul";
        return;
      }
      const a = authorOf(b);
      const more = D.books.filter(x => x.slug !== b.slug && x.lang === b.lang).slice(0, 4);
      document.title = `${b.title} | PaperSoul`;
      $('meta[name="description"]')?.setAttribute("content", b.blurb);
      root.innerHTML = `
        <p class="crumbs"><a href="books.html">Books &amp; Authors</a> / ${esc(b.lang)}</p>
        <div class="detail">
          <div class="stage">${opener(b, "opener")}<button class="toggle-book" type="button">Close the book</button></div>
          <div>
            <h1${lang(b.title)}>${esc(b.title)}</h1>
            ${a ? `<p class="by"><a href="author.html#${esc(a.slug)}"${lang(a.name)}>${esc(a.name)}</a></p>` : ""}
            <div class="r2 full" data-r2="b:${esc(b.slug)}" hidden></div>
            <div class="body">${(b.description || [b.blurb]).map(p => `<p>${esc(p)}</p>`).join("")}</div>
            ${funFact(b)}
            ${facts(b)}
            <p class="pick">${note(b)} ${esc(b.availability || "")}</p>
            <div class="actions">${b.buy ? `<a class="btn" href="${esc(b.buy.url)}" target="_blank" rel="noopener">${esc(b.buy.label)}</a>` : ""}${heart(b, true)}<a class="btn ghost" href="community.html">Talk about it</a></div>
            <div class="shelf-pick" data-shelf="${esc(b.slug)}" hidden></div>
            ${bookShare(b)}
          </div>
        </div>
        <section class="sec ratings" id="ratings" data-book="${esc(b.slug)}" hidden></section>
        ${more.length ? `<section class="sec"><div class="more-h"><h2>More reads.</h2><a class="link" href="books.html">All books</a></div><div class="grid">${more.map(item).join("")}</div></section>` : ""}`;
      reveal(root);
      scrollTo({ top: 0, behavior: "instant" });
      const op = $("#opener"), tg = $(".toggle-book", root);
      const set = o => { op.classList.toggle("shut", !o); tg.textContent = o ? "Close the book" : "Open the book"; };
      setTimeout(() => set(true), 450);
      tg.addEventListener("click", () => set(op.classList.contains("shut")));
      op.addEventListener("click", () => set(op.classList.contains("shut")));
    };
    addEventListener("hashchange", show);
    show();
  }

  if ($("#authors")) {
    $("#authors").innerHTML = D.authors.map((a, i) => `<li data-reveal style="--i:${i % 2}"><a href="author.html#${esc(a.slug)}"><b${lang(a.name)}>${esc(a.name)}</b><span>${esc(a.place || "")}</span></a></li>`).join("");
  }

  if (page === "author") {
    const root = $("#author");
    const show = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      const a = D.authors.find(x => x.slug === id);
      if (!a && OL_A.test(id)) return extAuthor(root, id);
      if (!a) { root.innerHTML = `<h1>Author not found.</h1><div class="actions"><a class="btn" href="books.html">Books &amp; Authors</a></div>`; return; }
      const works = booksBy(a);
      document.title = `${a.name} | PaperSoul`;
      root.innerHTML = `
        <p class="crumbs"><a href="books.html">Books &amp; Authors</a></p>
        <div class="narrow">
          <h1${lang(a.name)}>${esc(a.name)}</h1>
          ${a.place ? `<p class="lede">${esc(a.place)}</p>` : ""}
          <div class="r2 full" data-r2="a:${esc(a.slug)}" hidden></div>
          <div class="prose" style="margin-top:40px">${(a.bio || []).map(p => `<p>${esc(p)}</p>`).join("")}</div>
        </div>
        ${works.length ? `<section class="sec"><div class="more-h"><h2>${works.every(w => w.ours) ? "Published by PaperSoul." : "On PaperSoul."}</h2></div><div class="grid">${works.map(item).join("")}</div></section>` : ""}`;
      reveal(root);
      scrollTo({ top: 0, behavior: "instant" });
    };
    addEventListener("hashchange", show);
    show();
  }

  if ($("#c-type")) {
    const sel = $("#c-type"), note = $("#manuscript-note");
    const sync = () => { note.hidden = sel.value !== "manuscript"; };
    const fromHash = () => { const h = location.hash.slice(1); if ([...sel.options].some(o => o.value === h)) sel.value = h; sync(); };
    sel.addEventListener("change", sync);
    addEventListener("hashchange", fromHash);
    fromHash();
  }

  reveal();

  /* ---------- reading quiz: nine quick questions, your top three, with how well each one matches ---------- */
  // w: how much a question counts towards the match. "any" answers don't count either way.
  const QUIZ = [
    { k: "lang", w: 3, q: "Which language do you want to read in?", a: [["Hindi", "Hindi"], ["English", "English"], ["Either is fine", "any"]] },
    { k: "form", w: 3, q: "What kind of book?", a: [["Poems", "Poetry"], ["A novel or story", "Fiction"], ["A play", "Drama"], ["Surprise me", "any"]] },
    { k: "mood", w: 3, q: "What mood are you in?", a: [["Thoughtful", "thoughtful"], ["Tender", "tender"], ["Ready to laugh", "funny"], ["Something epic", "epic"]] },
    { k: "themes", w: 3, q: "What pulls you into a book?", a: [["Love and longing", "love"], ["How society works", "society"], ["Family", "family"], ["Faith and big questions", "philosophy"], ["Finding who you are", "identity"], ["A bit of everything", "any"]] },
    { k: "setting", w: 2, q: "Where should it take you?", a: [["A village or small town", "village"], ["A busy city", "city"], ["Back in history, or myth", "history"], ["Deep inside someone's mind", "inner"], ["Anywhere", "any"]] },
    { k: "feel", w: 2, q: "How should it leave you?", a: [["Hopeful", "hopeful"], ["Bittersweet", "bittersweet"], ["Shaken, in a good way", "shaken"], ["Smiling", "smiling"]] },
    { k: "style", w: 2, q: "How do you like the writing?", a: [["Simple and clear", "plain"], ["Rich and poetic", "lyrical"], ["Sharp and witty", "witty"], ["No preference", "any"]] },
    { k: "len", w: 1.5, q: "How much time do you have?", a: [["An evening or two", "short"], ["Weeks. I want to sink in.", "long"], ["Doesn't matter", "any"]] },
    { k: "era", w: 1.5, q: "Old or new?", a: [["A classic, before 1960", "old"], ["Something modern", "new"], ["Doesn't matter", "any"]] }
  ];
  const quiz = document.createElement("dialog");
  quiz.className = "quiz";
  quiz.setAttribute("aria-label", "Reading quiz");
  document.body.append(quiz);
  let qStep = 0, qAns = {}, qPicks = [];
  const X = `<button class="qz-x" type="button" aria-label="Close">×</button>`;
  const yearNum = b => +((year(b).match(/\d{4}/) || [])[0] || 0);
  const label = (k, v) => (QUIZ.find(q => q.k === k).a.find(x => x[1] === v) || [""])[0];
  const fits = (k, v, b) => k === "lang" ? b.lang === v : k === "form" ? b.genre === v : k === "len" ? b.length === v
    : k === "era" ? !!yearNum(b) && (v === "old" ? yearNum(b) < 1960 : yearNum(b) >= 1960)
    : k === "mood" || k === "themes" ? (b[k] || []).includes(v) : b[k] === v;
  // match = the share of what you asked for that the book has, weighted by question
  const qMatch = b => {
    let got = 0, max = 0;
    const why = [];
    QUIZ.forEach(({ k, w }) => { const v = qAns[k]; if (!v || v === "any") return; max += w; if (fits(k, v, b)) { got += w; why.push(label(k, v)); } });
    return { pct: max ? Math.round(got / max * 100) : null, got, why: why.filter(t => !["Hindi", "English"].includes(t)).slice(0, 3) };
  };
  const pickBooks = () => {
    const h = window.PS?.habits; // signed in: skip what you've read, lean towards what you rated highly
    let pool = D.books.filter(b => qAns.lang === "any" || b.lang === qAns.lang);
    if (h?.seen?.size && pool.filter(b => !h.seen.has(b.slug)).length >= 3) pool = pool.filter(b => !h.seen.has(b.slug));
    const liked = (h?.liked || []).map(s => D.books.find(b => b.slug === s)).filter(Boolean);
    const lean = b => liked.reduce((n, l) => n + (l.genre === b.genre) + (b.mood || []).filter(m => (l.mood || []).includes(m)).length * .5 + (b.themes || []).filter(t => (l.themes || []).includes(t)).length * .5, 0);
    return pool.map(b => ({ b, m: qMatch(b), lean: lean(b), r: Math.random() }))
      .sort((x, y) => (y.m.got - x.m.got) || (y.lean - x.lean) || (y.r - x.r)).slice(0, 3);
  };
  const drawQ = () => {
    const s = QUIZ[qStep];
    quiz.innerHTML = `<div class="qz">${X}
      <p class="small">Question ${qStep + 1} of ${QUIZ.length}${qStep ? ` · <button class="link-btn qz-back" type="button" data-qz="back">Back</button>` : ""}</p>
      <div class="qz-bar"><i style="width:${qStep / QUIZ.length * 100}%"></i></div>
      <h2>${s.q}</h2>
      <div class="qz-opts">${s.a.map(([t, v]) => `<button class="qz-opt${qAns[s.k] === v ? " on" : ""}" type="button" data-v="${v}">${t}</button>`).join("")}</div>
    </div>`;
    requestAnimationFrame(() => { const i = $(".qz-bar i", quiz); if (i) i.style.width = `${(qStep + 1) / QUIZ.length * 100}%`; });
    $(".qz-opt", quiz).focus();
  };
  const drawR = () => {
    const P = window.PS || {}, mine = !!P.habits;
    quiz.innerHTML = `<div class="qz qz-res">${X}
      <p class="small">Your top three</p>
      <h2>Books for you.</h2>
      <ol class="qz-top">${qPicks.map(({ b, m }, n) => { const a = authorOf(b); return `<li>
        <a class="cv-link qz-cv" data-open href="book.html#${esc(b.slug)}" aria-label="${esc(b.title)}">${cover(b)}</a>
        <div class="qz-b">
          ${m.pct != null ? `<span class="qz-pct${n ? "" : " top"}">${m.pct}% match</span>` : ""}
          <a class="qz-t" href="book.html#${esc(b.slug)}"${lang(b.title)}>${esc(b.title)}</a>
          <span class="small"${lang(a?.name)}>${esc(a?.name || "")}${year(b) ? ` · ${esc(year(b))}` : ""}${b.ours ? " · By PaperSoul" : ""}</span>
          ${m.why.length ? `<span class="small qz-why">${m.why.map(esc).join(" · ")}</span>` : ""}
        </div>
        ${heart(b)}
      </li>`; }).join("")}</ol>
      <p class="qz-nudge">${mine ? "Picked with your shelves and ratings in mind." : `<a href="signin.html" data-signin>Sign in</a>, and your picks learn from what you read and rate.`}</p>
      <div class="actions"><button class="btn ghost" type="button" data-qz="again">Start over</button></div>
      ${shareBar(`${SITE}books.html#quiz`, `I took the PaperSoul reading quiz and got "${qPicks[0].b.title}". Find yours:`, "Share your result")}
    </div>`;
  };
  const startQuiz = () => {
    qStep = 0; qAns = {};
    drawQ();
    if (!quiz.open) quiz.showModal();
    track("quiz-started");
  };
  quiz.addEventListener("click", e => {
    const o = e.target.closest(".qz-opt");
    if (o) {
      qAns[QUIZ[qStep].k] = o.dataset.v;
      if (++qStep < QUIZ.length) return drawQ();
      qPicks = pickBooks();
      drawR();
      track("quiz-finished");
      return;
    }
    const c = e.target.closest("[data-qz]");
    if (c) { if (c.dataset.qz === "back") { qStep = Math.max(0, qStep - 1); drawQ(); } else startQuiz(); return; }
    if (e.target.closest("[data-signin]")) return; // follow the link
    if (e.target === quiz || e.target.closest(".qz-x")) quiz.close();
  });
  document.addEventListener("click", e => {
    const t = e.target.closest("[data-quiz]");
    if (t) { e.preventDefault(); startQuiz(); }
  });
  if (location.hash === "#quiz") startQuiz();

  /* ---------- hearts and share buttons, wherever they appear ---------- */
  document.addEventListener("click", async e => {
    const w = e.target.closest("[data-want]");
    if (w) {
      const slug = w.dataset.want, l = getList(), i = l.indexOf(slug);
      if (i < 0) l.push(slug); else l.splice(i, 1);
      try { localStorage.setItem(LIST, JSON.stringify(l)); } catch {}
      const on = i < 0;
      $$(`[data-want="${CSS.escape(slug)}"]`).forEach(x => {
        x.setAttribute("aria-pressed", on);
        const t = $(".want-t", x); if (t) t.textContent = on ? "On your list" : "Want to read";
        x.classList.remove("pop"); void x.offsetWidth; if (on) x.classList.add("pop");
      });
      if (on) track(`want-to-read/${slug}`); // one counter per book, private in GoatCounter
      dispatchEvent(new CustomEvent("ps-list", { detail: { slug, on } }));
      return;
    }
    const m = e.target.closest("[data-share-more]");
    if (m) {
      const bar = m.closest(".share"), url = bar.dataset.url, text = bar.dataset.text;
      if (navigator.share) { try { await navigator.share({ title: "PaperSoul", text, url }); } catch {} return; }
      try { await navigator.clipboard.writeText(`${text} ${url}`); } catch {}
      let n = $(".share-note", bar);
      if (!n) { n = document.createElement("span"); n.className = "share-note"; n.setAttribute("role", "status"); bar.append(n); }
      n.textContent = "Link copied. Paste it into Instagram, or anywhere you like.";
    }
  });
  /* ---------- accounts: loaded only once Supabase is set in config.js ---------- */
  window.PS = { D, esc, lang, authorOf, track, getList, LIST, cover, coverLink, reveal, year, item, setTrending, setTrendingAuthors, authorPicks, pickOrder, lineupMonth: fill.when };
  if (C.supabaseUrl && C.supabaseKey) {
    const s = document.createElement("script");
    s.src = "assets/js/account.js";
    document.body.append(s);
  } else $$("[data-acct-off]").forEach(el => { el.hidden = false; });

  $$("[data-share]").forEach(el => { el.outerHTML = shareBar(SITE + (el.dataset.share || ""), el.dataset.text || "", el.dataset.label || "Share"); });

  /* ---------- forms ---------- */
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  $$("form[data-form]").forEach(form => {
    const status = $("[role=status]", form);
    form.addEventListener("submit", async e => {
      e.preventDefault();
      let first = null;
      $$("[required]", form).forEach(el => {
        const err = $(`#${el.id}-err`);
        let msg = "";
        if (el.type === "checkbox" ? !el.checked : !el.value.trim()) msg = el.dataset.msg || "Required.";
        else if (el.type === "email" && !EMAIL.test(el.value.trim())) msg = "Please enter a valid email.";
        else if (el.minLength > 0 && el.value.trim().length < el.minLength) msg = `At least ${el.minLength} characters, please.`;
        el.setAttribute("aria-invalid", msg ? "true" : "false");
        if (err) err.textContent = msg;
        if (msg && !first) first = el;
      });
      if (first) { first.focus(); status.textContent = ""; return; }
      const d = Object.fromEntries(new FormData(form));
      const btn = $("button[type=submit]", form);
      const send = async (msg, ok, fn) => {
        btn.disabled = true;
        status.textContent = msg;
        try { await fn(); form.reset(); status.textContent = ok; }
        catch { status.textContent = "That didn't go through. Please try again."; }
        finally { btn.disabled = false; }
      };

      // newsletter: Buttondown (asks the reader to confirm by email)
      if (form.dataset.form === "newsletter") {
        return send("Subscribing…", "Almost there. Check your inbox to confirm.", async () => {
          await fetch(`https://buttondown.com/api/emails/embed-subscribe/${encodeURIComponent(C.newsletter)}`, { method: "POST", mode: "no-cors", body: new URLSearchParams({ email: d.email.trim() }) });
          track("newsletter-signup");
        });
      }

      if (d.botcheck) { form.reset(); status.textContent = "Thanks. We'll reply by email."; return; } // a bot filled the hidden box
      const subj = { manuscript: "Manuscript", community: "Community", general: "Hello" }[d.subject] || "Hello";

      // contact / manuscript: Web3Forms emails it straight to us
      if (C.web3formsKey) {
        return send("Sending…", "Thanks. It's with us, and a real person will reply by email.", async () => {
          const r = await fetch("https://api.web3forms.com/submit", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ access_key: C.web3formsKey, subject: `${subj} from ${d.name} · PaperSoul website`, from_name: "PaperSoul website", replyto: d.email, name: d.name, email: d.email, about: subj, message: d.message })
          });
          const j = await r.json().catch(() => ({}));
          if (!r.ok || j.success === false) throw new Error(r.status);
          track("publish-form-sent");
        });
      }

      if (C.formEndpoint) {
        return send("Sending…", "Thanks. We'll reply by email.", async () => {
          const r = await fetch(C.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ ...d, _form: form.dataset.form }) });
          if (!r.ok) throw new Error(r.status);
        });
      }

      // no form service yet: open the visitor's email app, addressed to us and filled in
      const to = form.dataset.mailto || C.email;
      if (!to) { status.textContent = "Thanks. Our forms aren't connected yet, so nothing was sent."; return; }
      location.href = `mailto:${to}?subject=${encodeURIComponent(`${subj} from ${d.name || "a reader"}`)}&body=${encodeURIComponent(`${d.message || ""}\n\n${d.name || ""}\n${d.email || ""}`)}`;
      status.textContent = `Opening your email app. If nothing happens, write to ${to}.`;
    });
    $$("[required]", form).forEach(el => el.addEventListener("input", () => {
      if (el.getAttribute("aria-invalid") === "true") { el.setAttribute("aria-invalid", "false"); const err = $(`#${el.id}-err`); if (err) err.textContent = ""; }
    }));
  });
})();
