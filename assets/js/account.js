/* PaperSoul accounts: sign-in, profile, ratings and reviews, and "Want to read" hearts kept on every device.
   site.js loads this only when supabaseUrl and supabaseKey are set in config.js. */
(async () => {
  const C = window.PS_CONFIG || {}, P = window.PS;
  const { D, esc, lang, track } = P;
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
  const stats = {};
  const name = () => profile?.display_name || "Reader";
  const when = d => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const starRow = n => `<span class="rv-stars" role="img" aria-label="${n} out of 5">${"★".repeat(n)}<span>${"★".repeat(5 - n)}</span></span>`;
  const bookOf = slug => D.books.find(b => b.slug === slug);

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
    const all = [...new Set([...local, ...remote])];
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
    if (stats[d.slug]) { stats[d.slug].hearts = Math.max(0, stats[d.slug].hearts + (d.on ? 1 : -1)); drawStats(d.slug); }
    if (d.on) await sb.from("hearts").upsert({ user_id: user.id, book_slug: d.slug }, { onConflict: "user_id,book_slug", ignoreDuplicates: true });
    else await sb.from("hearts").delete().eq("user_id", user.id).eq("book_slug", d.slug);
  });

  const setUser = async u => {
    user = u; profile = null;
    if (user) { await loadProfile(); await syncHearts(); }
    drawChip();
  };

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
        <header><b${lang(who)}>${esc(who)}${me ? " <em>(you)</em>" : ""}</b>${starRow(r.stars)}<time class="small" datetime="${esc(r.updated_at)}">${when(r.updated_at)}</time></header>
        <p${lang(r.review)}>${esc(r.review)}</p>
        ${me || !C.email ? "" : `<a class="small rv-report" href="mailto:${esc(C.email)}?subject=${encodeURIComponent(`Report a review on ${r.book_slug}`)}&body=${encodeURIComponent(`Review by ${who}, ${when(r.updated_at)}.\n\nWhat's wrong with it:\n`)}">Report</a>`}
      </article>`;
  };

  const renderBook = async () => {
    const sec = $("#ratings");
    if (!sec) return;
    const slug = sec.dataset.book;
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
    if (!user) { try { localStorage.setItem(RETURN, "account.html"); } catch {} return location.replace("signin.html"); }
    const [rt, ht] = await Promise.all([
      sb.from("ratings").select("book_slug, stars, review, updated_at").eq("user_id", user.id).order("updated_at", { ascending: false }),
      sb.from("hearts").select("book_slug, created_at").eq("user_id", user.id)
    ]);
    const mine = rt.data || [], hearts = ht.data || [];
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
        <aside class="mail-card acct-card">
          <p class="small">Your shelf</p>
          <p class="acct-num"><b>${hearts.length}</b> want to read</p>
          <p class="acct-num"><b>${mine.length}</b> rated</p>
          <div class="actions"><a class="btn" href="books.html#my-list">Open your list</a><a class="btn ghost" href="books.html">Find a book</a></div>
        </aside>
      </div>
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

    const ast = $("#acct-status");
    root.onclick = async e => {
      const act = e.target.closest("[data-act]")?.dataset.act;
      if (act === "download") {
        const data = { email: user.email, joined: user.created_at, profile, ratings: mine, want_to_read: hearts, exported: new Date().toISOString() };
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
        a.download = "papersoul-my-data.json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      }
      if (act === "signout") { await sb.auth.signOut(); location.href = "index.html"; }
      if (act === "delete") {
        if (!confirm("Delete your PaperSoul account?\n\nYour profile, ratings, reviews and saved list will be removed for good. This can't be undone.")) return;
        ast.textContent = "Deleting…";
        const { error } = await sb.rpc("delete_my_account");
        if (error) { ast.textContent = `That didn't work. Please write to ${C.email || "us"} and we'll delete it by hand.`; return; }
        await sb.auth.signOut();
        try { localStorage.removeItem(P.LIST); localStorage.removeItem(CONSENT); } catch {}
        location.replace("index.html");
      }
    };
  };

  /* ---------- start ---------- */
  const route = () => {
    if (page === "signin") signinPage();
    else if (page === "account") accountPage();
    else if (page === "book") renderBook();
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
})();
