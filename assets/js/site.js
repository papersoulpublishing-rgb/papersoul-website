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
        <nav id="nav" class="nav" aria-label="Main"><ul>${NAV.map(([k, t, h]) => `<li><a href="${h}"${k === "community" ? ' class="pill"' : ""}${k === here ? ' aria-current="page"' : ""}>${t}</a></li>`).join("")}</ul></nav>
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
    foot.outerHTML = `<footer class="site-foot"><div class="wrap foot">
      <span>PaperSoul · Hindi and English literature © ${new Date().getFullYear()}</span>
      <ul>${C.email ? `<li><a href="mailto:${esc(C.email)}">${esc(C.email)}</a></li>` : ""}<li><a href="about.html">About</a></li><li><a href="publish.html#write">Contact</a></li>${soc.map(([k, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${names[k] || k}</a></li>`).join("")}</ul>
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
  // The cover opens the book in place; the title goes to its page.
  const coverLink = b => `<a class="cv-link" data-open href="book.html#${esc(b.slug)}" aria-label="${esc(b.title)}">${cover(b)}</a>`;
  const item = (b, i = 0) => {
    const a = authorOf(b);
    return `<article data-reveal style="--i:${i % 4}">${coverLink(b)}
      <div class="cap">${b.ours ? `<em class="ours-tag">By PaperSoul</em>` : ""}<a href="book.html#${esc(b.slug)}"${lang(b.title)}>${esc(b.title)}</a><span${lang(a?.name)}>${esc(a?.name || "")}</span></div></article>`;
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
          <div class="actions"><a class="btn" href="book.html#${esc(b.slug)}">More about it</a>${b.buy ? `<a class="btn ghost" href="${esc(b.buy.url)}" target="_blank" rel="noopener">${esc(b.buy.label)}</a>` : ""}</div>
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

  if (page === "books") {
    const root = $("#catalogue"), langs = $("#langs");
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
          <p class="rd-meta">${y ? `<span>Published <b>${esc(y)}</b></span>` : ""}<span>${esc(b.genre)}</span><span>${esc(b.lang)}</span></p>
          <p class="ours-blurb">${esc(b.story || b.blurb)}</p>
          <div class="actions"><a class="btn" data-open href="book.html#${esc(b.slug)}">Open the book</a>${b.buy ? `<a class="btn ghost" href="${esc(b.buy.url)}" target="_blank" rel="noopener">${esc(b.buy.label)}</a>` : ""}</div>
        </div>
      </article>`;
    };
    const group = l => {
      const bs = reads.filter(b => b.lang === l);
      return bs.length ? `<section class="group">
        <div class="group-h"><h3>${l === "Hindi" ? `Hindi <span lang="hi">हिंदी</span>` : "English"}</h3><span class="small">${bs.length} reads · chosen by PaperSoul, published by others</span></div>
        <div class="grid">${bs.map(item).join("")}</div>
      </section>` : "";
    };
    let view = "all", pick = "Hindi";
    const render = () => {
      root.innerHTML = view === "ours"
        ? `<div class="ours-list">${ours.map(feature).join("")}</div>`
        : `${ours.length ? `<div class="ours-list">${ours.map(feature).join("")}</div>` : ""}${group(pick)}`;
      langs.hidden = view !== "all";
      $$("[data-view]").forEach(x => x.setAttribute("aria-pressed", x.dataset.view === view));
      $$("[data-lang]").forEach(x => x.setAttribute("aria-pressed", x.dataset.lang === pick));
      reveal(root);
    };
    $$("[data-view]").forEach(x => x.addEventListener("click", () => { view = x.dataset.view; render(); }));
    $$("[data-lang]").forEach(x => x.addEventListener("click", () => { pick = x.dataset.lang; render(); }));
    render();
  }

  if (page === "book") {
    const root = $("#book");
    const show = () => {
      const b = D.books.find(x => x.slug === decodeURIComponent(location.hash.slice(1)));
      if (!b) {
        root.innerHTML = `<h1>Book not found.</h1><div class="actions"><a class="btn" href="books.html">See all twenty</a></div>`;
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
            <div class="body">${(b.description || [b.blurb]).map(p => `<p>${esc(p)}</p>`).join("")}</div>
            ${funFact(b)}
            ${facts(b)}
            <p class="pick">${note(b)} ${esc(b.availability || "")}</p>
            <div class="actions">${b.buy ? `<a class="btn" href="${esc(b.buy.url)}" target="_blank" rel="noopener">${esc(b.buy.label)}</a>` : ""}<a class="btn ghost" href="community.html">Talk about it</a></div>
          </div>
        </div>
        ${more.length ? `<section class="sec"><div class="more-h"><h2>More reads.</h2><a class="link" href="books.html">All twenty</a></div><div class="grid">${more.map(item).join("")}</div></section>` : ""}`;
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
      const a = D.authors.find(x => x.slug === decodeURIComponent(location.hash.slice(1)));
      if (!a) { root.innerHTML = `<h1>Author not found.</h1><div class="actions"><a class="btn" href="books.html">Books &amp; Authors</a></div>`; return; }
      const works = booksBy(a);
      document.title = `${a.name} | PaperSoul`;
      root.innerHTML = `
        <p class="crumbs"><a href="books.html">Books &amp; Authors</a></p>
        <div class="narrow">
          <h1${lang(a.name)}>${esc(a.name)}</h1>
          ${a.place ? `<p class="lede">${esc(a.place)}</p>` : ""}
          <div class="prose" style="margin-top:40px">${(a.bio || []).map(p => `<p>${esc(p)}</p>`).join("")}</div>
        </div>
        ${works.length ? `<section class="sec"><div class="more-h"><h2>${works.every(w => w.ours) ? "Published by PaperSoul." : "In this month's reads."}</h2></div><div class="grid">${works.map(item).join("")}</div></section>` : ""}`;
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
      if (!C.formEndpoint) {
        // No form service yet: open the visitor's email app, addressed to us and filled in
        const to = form.dataset.mailto || C.email;
        if (!to) { status.textContent = "Thanks. Our forms aren't connected yet, so nothing was sent."; return; }
        const d = Object.fromEntries(new FormData(form));
        const subj = { manuscript: "Manuscript", community: "Community", general: "Hello" }[d.subject] || "Hello";
        location.href = `mailto:${to}?subject=${encodeURIComponent(`${subj} from ${d.name || "a reader"}`)}&body=${encodeURIComponent(`${d.message || ""}\n\n${d.name || ""}\n${d.email || ""}`)}`;
        status.textContent = `Opening your email app. If nothing happens, write to ${to}.`;
        return;
      }
      const btn = $("button[type=submit]", form);
      btn.disabled = true;
      status.textContent = "Sending…";
      try {
        const data = Object.fromEntries(new FormData(form));
        data._form = form.dataset.form;
        const r = await fetch(C.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) });
        if (!r.ok) throw new Error(r.status);
        form.reset();
        status.textContent = form.dataset.form === "newsletter" ? "You're on the list." : "Thanks. We'll reply by email.";
      } catch {
        status.textContent = "That didn't send. Please try again.";
      } finally {
        btn.disabled = false;
      }
    });
    $$("[required]", form).forEach(el => el.addEventListener("input", () => {
      if (el.getAttribute("aria-invalid") === "true") { el.setAttribute("aria-invalid", "false"); const err = $(`#${el.id}-err`); if (err) err.textContent = ""; }
    }));
  });
})();
