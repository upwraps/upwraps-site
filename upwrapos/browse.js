/* Tern, my desktop browser, rebuilt for upwrapOS: tabs down the side, workspaces, split view and its own colours.
   Everything it remembers lives in this function, so it is gone the moment the window closes. Nothing is written to storage.
   Some sites refuse to be shown inside another page. /api/frame says which, and those open in a real window straight away. */
window.OS_BROWSER = (w, X) => {
  const { $, esc, ic, store } = X, here = location.origin, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), START = "upwrapos:start", MARK = '<svg class="tn-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M1.5 13.5c4.2-.4 7.4-1.8 9.6-4.6L14 3.2l.6 5.9 7.9-1.6-6.8 4.6c-1.9 1.3-3.4 3.3-4.4 6.4l-1.3-3.9c-2.4.3-5.3.1-8.5-1.1Z"/></svg>';
  const D = { pins: ["/", "https://en.wikipedia.org/", "https://discord.com/app", "https://github.com/upwraps"], hist: [] }, LOOKS = ["Upwraps", "Arctic", "Fog", "Night", "Midnight", "Dune"];
  const PLACES = [["Wikipedia", "https://en.wikipedia.org/"], ["YouTube", "https://www.youtube.com/"], ["Discord", "https://discord.com/app"], ["Roblox", "https://www.roblox.com/"], ["GitHub", "https://github.com/upwraps"], ["Archive", "https://archive.org/"], ["Reddit", "https://www.reddit.com/"], ["Excalidraw", "https://excalidraw.com/"], ["xkcd", "https://xkcd.com/"], ["Everything", "/upwraps-site/sites/"], ["Games", "/upwraps-site/games/"], ["upwraps", "/"]];
  const abs = (u) => (u === START ? START : new URL(u, here).href), own = (u) => u !== START && new URL(u).origin === here, host = (u) => new URL(u).host.replace(/^www\./, ""), nice = (u) => (u === START ? "" : own(u) ? u.slice(here.length) : u.replace(/^https:\/\//, "").replace(/^([^/]+)\/$/, "$1"));
  const find = (q) => `https://www.bing.com/search?q=${encodeURIComponent(q)}`, query = (u) => (u !== START && /(^|\.)bing\.com$/.test(new URL(u).host) && new URL(u).pathname === "/search" ? new URL(u).searchParams.get("q") : null);
  /* Tern's search shortcuts: w arctic tern, yt cats */
  const SHORT = { w: "https://en.wikipedia.org/w/index.php?search=", yt: "https://www.youtube.com/results?search_query=", gh: "https://github.com/search?q=", g: "https://www.google.com/search?q=", r: "https://www.reddit.com/search/?q=", rbx: "https://www.roblox.com/discover/?Keyword=", mdn: "https://developer.mozilla.org/en-US/search?q=", maps: "https://www.google.com/maps/search/" };
  /* what someone typed: one of our pages, a web address, or words to search for */
  const fix = (q) => {
    q = q.trim(); if (!q || q === START) return START; if (/^\/(?!\/)/.test(q)) return abs(q); const m = q.match(/^([a-z]{1,4})\s+(\S.*)$/i); if (m && Object.hasOwn(SHORT, m[1].toLowerCase())) return SHORT[m[1].toLowerCase()] + encodeURIComponent(m[2]);
    if (/^https?:\/\//i.test(q)) { try { return new URL(q).href; } catch { return find(q); } }
    if (/^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?(\/\S*)?$/i.test(q)) { try { return new URL("http://" + q).href; } catch {} }
    if (!/\s/.test(q) && /^([\w-]+\.)+[a-z][\w-]+(:\d+)?([/?#].*)?$/i.test(q)) { try { return new URL("https://" + q).href; } catch {} }
    return find(q);
  };
  /* some sites have a page made for showing elsewhere */
  const seat = (u) => {
    const v = new URL(u), h = v.host.replace(/^(www|m)\./, ""), p = v.pathname.split("/").filter(Boolean); let m;
    if (h === "youtu.be" && p[0]) m = p[0]; if (h === "youtube.com") m = v.searchParams.get("v") || (/^(shorts|live|embed)$/.test(p[0]) && p[1]); if (m && /^[\w-]{11}$/.test(m)) return `https://www.youtube-nocookie.com/embed/${m}?autoplay=1`;
    if (h === "open.spotify.com" && /^(track|album|playlist|artist|episode|show)$/.test(p[0]) && /^\w{22}$/.test(p[1] || "")) return `https://open.spotify.com/embed/${p[0]}/${p[1]}?theme=0`;
    if (h === "vimeo.com" && /^\d+$/.test(p[0] || "")) return `https://player.vimeo.com/video/${p[0]}`;
    if (h === "openstreetmap.org" && !p.length) return "https://www.openstreetmap.org/export/embed.html?bbox=-130,-50,150,72";
    if ((/^google\.[a-z.]+$/.test(h) && p[0] === "maps") || h === "maps.google.com") return `https://maps.google.com/maps?output=embed&q=${encodeURIComponent(v.searchParams.get("q") || (/^(place|search)$/.test(p[1]) ? decodeURIComponent(p[2] || "").replace(/\+/g, " ") : "world"))}`;
    return null;
  };
  /* the big ones that always say no, so their window opens with no wait */
  const NO = /(^|\.)(google\.[a-z.]+|gmail\.com|youtube\.com|github\.com|discord\.com|reddit\.com|x\.com|twitter\.com|instagram\.com|facebook\.com|tiktok\.com|netflix\.com|amazon\.[a-z.]+|twitch\.tv|linkedin\.com|chatgpt\.com|claude\.ai|roblox\.com|spotify\.com|pinterest\.com|whatsapp\.com|paypal\.com|duckduckgo\.com)$/;
  const known = new Map(), ask = async (u) => { const o = new URL(u).origin + new URL(u).pathname; if (known.has(o)) return known.get(o); let ok = null; try { const r = await fetch(`/api/frame?u=${encodeURIComponent(o)}`, { signal: AbortSignal.timeout(4000), cache: "no-store" }); if (r.ok) ok = (await r.json()).ok; } catch {} known.set(o, ok); return ok; };

  let tabs = [], cur = null, two = null, hot = -1, sug = [], ws = 0, WS = [["Personal", "#d9482b"]]; const NAMES = [["Games", "#4ade80"], ["School", "#38bdf8"], ["Music", "#a78bfa"], ["Projects", "#facc15"], ["Extra", "#f472b6"]], real = new Set();
  const bt = (d, i, l, c = "") => `<button type="button" class="tn-b ${c}" ${d} aria-label="${l}" title="${l}">${ic(i)}</button>`;
  w.c.innerHTML = `<div class="tn"><aside><div class="tn-r">${bt('data-b="-1"', "chevron-left", "Back")}${bt('data-b="1"', "chevron-right", "Forward")}${bt('data-b="0"', "rotate-cw", "Load again")}<i></i>${bt("data-side", "panel-left", "Hide the sidebar")}</div><form class="tn-u"><input aria-label="Address" placeholder="Search or type an address" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" role="combobox" aria-expanded="false">${bt("data-star", "pin", "Pin this page")}</form><div class="tn-p"></div><p class="tn-w"></p><div class="tn-t"></div><button type="button" class="tn-n" data-n>${ic("plus")}New tab</button><footer></footer></aside><section><header>${bt("data-side", "panel-left", "Show the sidebar", "tn-s")}<b></b>${bt("data-out", "external-link", "Open in a real window")}${bt("data-two", "columns-2", "Split view")}${bt("data-menu", "menu", "Menu")}</header><div class="tn-v"></div><p class="tn-note" hidden></p></section><div class="tn-g" hidden></div><div class="tn-m" hidden></div></div>`;
  const T = $(".tn", w.c), A = $(".tn-u input", w.c), V = $(".tn-v", w.c), N = $(".tn-note", w.c), G = $(".tn-g", w.c), M = $(".tn-m", w.c), at = () => cur.h[cur.i];
  const wear = (l) => { T.dataset.look = l; }; wear(LOOKS.includes(store.get("tern-look")) ? store.get("tern-look") : "Upwraps");
  const label = (u) => { const q = query(u); return u === START ? "New tab" : q ? q : own(u) ? nice(u) : host(u); };
  const HUE = ["#d9482b", "#2f6fdf", "#1e8e5a", "#8a5cf0", "#b45309", "#0e7490", "#be3a76", "#4b5563"], BRAND = { discord: "#5865f2", youtube: "#e60000", github: "#24292f", reddit: "#d93a00", roblox: "#335fff", wikipedia: "#54595d", archive: "#6b7280", spotify: "#12833b", twitch: "#7c3aed", google: "#1a73e8", excalidraw: "#6965db", xkcd: "#6e7b91", tiktok: "#111" }, fav = (u) => { if (u === START) return `<i class="tn-f">${MARK}</i>`; if (query(u)) return `<i class="tn-f">${ic("search")}</i>`; const n = own(u) ? "upwraps" : host(u).split(".").slice(-2)[0]; return `<i class="tn-f" style="--h:${own(u) ? "#000" : BRAND[n] || HUE[[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % HUE.length]}">${esc(n[0].toUpperCase())}</i>`; };
  /* a real browser window. We keep hold of it so it can be closed when Tern closes */
  const pop = (u) => {
    const r = w.c.getBoundingClientRect(), W = Math.round(clamp(r.width, 760, screen.availWidth)), H = Math.round(clamp(r.height, 560, screen.availHeight)), flat = innerWidth < 760 || matchMedia("(pointer: coarse)").matches;
    const p = open("", "_blank", flat ? "" : `popup,width=${W},height=${H},left=${Math.max(0, Math.round(screenX + r.left))},top=${Math.max(0, Math.round(screenY + outerHeight - innerHeight + r.top))}`); if (!p) return null;
    /* a window can only be closed from here while it still knows who opened it. That also lets it reach back, so only the big sites get to */
    if (!NO.test(new URL(u).host)) try { p.opener = null; } catch {}
    p.location.replace(u); real.add(p); return p;
  };
  const shutReal = (p) => { try { p?.close(); } catch {} real.delete(p); };
  const pinned = () => D.pins.findIndex((u) => abs(u) === at());
  const draw = () => {
    const L = tabs.filter((t) => t.ws === ws); if (two && (two === cur || two.ws !== ws)) two = null;
    $(".tn-w", w.c).innerHTML = `<i style="background:${WS[ws][1]}"></i>${esc(WS[ws][0])}`;
    $(".tn-t", w.c).innerHTML = L.map((t) => { const i = tabs.indexOf(t); return `<span class="${t === cur ? "on" : t === two ? "by" : ""}"><button data-t="${i}" title="${esc(t.name)}"${t === cur ? ' aria-current="true"' : ""}>${fav(t.h[t.i])}<b>${esc(t.name)}</b></button><button data-x="${i}" aria-label="Close ${esc(t.name)}">${ic("x")}</button></span>`; }).join("");
    $(".tn-p", w.c).innerHTML = D.pins.map((u) => `<button data-u="${esc(u)}" title="${esc(label(abs(u)) === "/" ? "upwraps" : label(abs(u)))}" aria-label="${esc(label(abs(u)) === "/" ? "upwraps" : label(abs(u)))}">${fav(abs(u))}</button>`).join("");
    $("footer", w.c).innerHTML = WS.map(([n, c], i) => `<button data-ws="${i}" class="${i === ws ? "on" : ""}" aria-label="${n} workspace" title="${n}"><i style="background:${c}"></i></button>`).join("") + (WS.length <= NAMES.length ? `<button data-nw aria-label="New workspace" title="New workspace">${ic("plus")}</button>` : "");
    tabs.forEach((t) => { t.f.hidden = t !== cur && t !== two; t.f.classList.toggle("tn-l", !!two && t === cur); t.f.classList.toggle("tn-2", !!two && t === two); }); if (document.activeElement !== A) A.value = query(at()) || nice(at());
    $("header b", w.c).textContent = cur.name; $('[data-b="-1"]', w.c).disabled = cur.i < 1 && !cur.deep; $('[data-b="1"]', w.c).disabled = cur.i >= cur.h.length - 1; for (const s of ["[data-star]", "[data-out]"]) $(s, w.c).disabled = at() === START;
    const on = at() !== START && pinned() >= 0, st = $("[data-star]", w.c); st.classList.toggle("on", on); st.title = on ? "Unpin this page" : "Pin this page"; st.setAttribute("aria-label", st.title); $("[data-two]", w.c).classList.toggle("on", !!two);
    N.hidden = !cur.note; N.textContent = cur.note || "";
  };
  const log = (u) => { if (u !== START) D.hist = [[u, Date.now()], ...D.hist.filter((h) => h[0] !== u)].slice(0, 200); };
  const swap = (t, n) => { t.f?.remove(); t.f = n; n.hidden = t !== cur && t !== two; V.append(n); }, box = (cls, html) => { const d = document.createElement("div"); d.className = "tn-page " + cls; d.innerHTML = html; return d; };
  const startPage = (t) => {
    t.name = "New tab"; swap(t, box("tn-start", `${MARK}<form><input aria-label="Search the web" placeholder="Search the web" autocomplete="off" spellcheck="false" enterkeyhint="search"></form><p>Tern forgets everything when you close this window.</p><div>${PLACES.map(([n, u]) => `<button data-u="${esc(u)}">${fav(abs(u))}<span>${esc(n)}</span></button>`).join("")}</div>`));
    $("form", t.f).onsubmit = (e) => { e.preventDefault(); const q = $("input", t.f).value; if (q.trim()) { pick(t); go(q); } };
  };
  const refuse = (t, u, sure) => {
    const h = esc(host(u)), up = !!t.win; t.name = label(u);
    swap(t, box("tn-no", `<h2>${up ? `${h} is open in a real window` : `${h} needs a real window`}</h2><p>${up ? "It doesn't let itself be shown inside another page, so Tern opened it on top. Signing in works there as usual." : "It doesn't let itself be shown inside another page. Your browser stopped Tern from opening the window by itself, so press the button."}</p><div><button class="pri" data-pop>${up ? "Bring it to the front" : `Open ${h}`}</button>${sure ? "" : '<button data-in>Try it in this tab</button>'}</div><small>A real window belongs to your own browser, so your browser's history can still list it.${up && !NO.test(new URL(u).host) ? " This one stays open until you close it yourself." : ""}</small>`));
    $("[data-pop]", t.f).onclick = () => { if (t.win && !t.win.closed) return t.win.focus(); t.win = pop(u); refuse(t, u, sure); draw(); }; const i = $("[data-in]", t.f); if (i) i.onclick = () => { shutReal(t.win); t.win = null; show(t, u); draw(); };
  };
  const show = (t, u) => {
    const mine = own(u), s = mine ? null : seat(u), f = document.createElement("iframe"); let n = 0; f.title = label(u); f.className = "on";
    /* credentialless gives the site an empty, throwaway cookie jar in browsers that have it. Bing shows no results without a real one */
    if (!mine) { f.sandbox = "allow-scripts allow-forms allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals allow-pointer-lock allow-presentation"; f.credentialless = !query(u); }
    f.allow = "fullscreen; autoplay; encrypted-media; picture-in-picture; clipboard-write"; f.referrerPolicy = s ? "strict-origin-when-cross-origin" : "no-referrer"; f.src = s || u; swap(t, f);
    f.onload = () => {
      if (t.f !== f) return;
      if (mine) { try { const l = f.contentWindow.location.href; if (l !== t.h[t.i] && l.startsWith(here)) { t.h = [...t.h.slice(0, t.i + 1), l]; t.i++; log(l); } t.name = f.contentDocument.title.replace(/ [·|-] upwraps.*$/, "") || nice(l); } catch {} }
      else if (++n > 1) { t.deep = true; t.note = "Page gone blank? Press Back, then middle-click the link and it opens in a real tab."; }
      draw();
    };
  };
  const load = async (t, gone) => {
    const u = t.h[t.i], me = (t.run = {}); t.deep = false; t.note = ""; if (gone) { shutReal(t.win); t.win = null; } if (u === START) { startPage(t); return draw(); }
    t.name = label(u); if (own(u) || seat(u) || query(u)) { show(t, u); return draw(); }
    const out = (sure) => { if (gone) t.win = pop(u); refuse(t, u, sure); draw(); }; if (u.startsWith("http:") || NO.test(new URL(u).host)) return out(true);
    swap(t, box("tn-wait", "")); t.f.setAttribute("aria-label", "Loading"); draw(); const ok = await ask(u); if (t.run !== me || !tabs.includes(t)) return;
    if (ok) { show(t, u); draw(); } else out(ok === false);
  };
  const pick = (t) => { if (t === two) two = cur; cur = t; };
  const go = (q) => { const u = fix(q); cur.h = [...cur.h.slice(0, cur.i + 1), u]; cur.i++; log(u); hush(); T.classList.remove("open"); load(cur, true); };
  const fresh = (u = START, by) => { const t = { h: [fix(u)], i: 0, name: "", ws }; tabs.push(t); if (by) two = t; else cur = t; load(t, u !== START); if (t.h[0] === START && !by && !matchMedia("(pointer: coarse)").matches) $("input", t.f)?.focus({ preventScroll: true }); };
  const step = (d) => { if (d < 0 && cur.deep) return load(cur); const i = clamp(cur.i + d, 0, cur.h.length - 1); if (i === cur.i && d) return; cur.i = i; load(cur); };
  const drop = (t) => {
    t.run = {}; shutReal(t.win); t.f.remove(); const L = tabs.filter((q) => q.ws === t.ws), i = L.indexOf(t); tabs = tabs.filter((q) => q !== t); if (two === t) two = null; if (!tabs.length) return X.shut(w);
    if (L.length === 1) { WS.splice(t.ws, 1); tabs.forEach((q) => q.ws > t.ws && q.ws--); ws = clamp(ws > t.ws ? ws - 1 : ws, 0, WS.length - 1); cur = tabs.findLast((q) => q.ws === ws); } else if (cur === t) { cur = L[i ? i - 1 : 1]; if (cur === two) two = null; } draw();
  };

  /* suggestions while typing: pinned pages, this window's history and apps */
  const hush = () => { G.hidden = true; hot = -1; A.setAttribute("aria-expanded", "false"); };
  const hint = () => {
    const q = A.value.trim().toLowerCase(); if (!q) return hush(); const got = new Set(), add = (n, u, d) => { const k = abs(u); if (!got.has(k) && sug.length < 7) { got.add(k); sug.push([n, k, d]); } }; sug = [];
    const goes = fix(A.value); sug.push([query(goes) ? `Search for ${A.value.trim()}` : `Go to ${nice(goes)}`, goes, ""]); got.add(goes);
    for (const u of D.pins) if (u.toLowerCase().includes(q)) add(label(abs(u)), u, "Pinned"); for (const [u] of D.hist) if (nice(u).toLowerCase().includes(q) || (query(u) || "").toLowerCase().includes(q)) add(label(u), u, query(u) ? "Searched before" : nice(u)); for (const s of X.slugs) if (X.CAT[s].name.toLowerCase().startsWith(q)) add(X.CAT[s].name, `/upwraps-site/sites/${s}/`, "App");
    hot = -1; G.innerHTML = sug.map(([n, u, d], i) => `<button type="button" data-s="${i}">${fav(u)}<b>${esc(n)}</b><small>${esc(d)}</small></button>`).join(""); G.hidden = false; A.setAttribute("aria-expanded", "true");
  };
  A.onfocus = () => { A.value = at() === START ? "" : query(at()) || (own(at()) ? nice(at()) : at()); A.select(); }; A.oninput = hint; A.onblur = () => setTimeout(() => { hush(); if (cur) draw(); }, 150);
  A.onkeydown = (e) => { if (e.key === "Escape") { e.stopPropagation(); A.blur(); } if (G.hidden || !/^Arrow(Up|Down)$/.test(e.key)) return; e.preventDefault(); hot = (hot + (e.key === "ArrowDown" ? 1 : -1) + sug.length) % sug.length; [...G.children].forEach((b, i) => b.classList.toggle("on", i === hot)); };
  G.onpointerdown = (e) => e.preventDefault();
  $(".tn-u", w.c).onsubmit = (e) => { e.preventDefault(); const q = hot >= 0 ? sug[hot][1] : A.value; if (!q.trim()) return; go(q); A.blur(); };
  const story = (t) => { t.run = {}; t.note = ""; t.name = "History"; swap(t, box("tn-hist", `<h2>History</h2><p>Only since you opened this window. It isn't saved anywhere.</p>${D.hist.length ? `<button data-clear>Forget it now</button><div>${D.hist.map(([u, d]) => `<button data-u="${esc(u)}">${fav(u)}<b>${esc(label(u))}</b><small>${esc(new Date(d).toLocaleTimeString([], { timeStyle: "short" }))}</small></button>`).join("")}</div>` : ""}`)); const c = $("[data-clear]", t.f); if (c) c.onclick = (e) => { e.stopPropagation(); D.hist = []; story(t); }; draw(); };
  const menu = () => { M.innerHTML = `<button data-hist>${ic("history")}History</button><h3>Look</h3><div>${LOOKS.map((l) => `<button data-look="${l}" class="${T.dataset.look === l ? "on" : ""}">${l}</button>`).join("")}</div><a href="https://upwraps.github.io/tern-browser/" target="_blank" rel="noopener">${ic("download")}Get Tern for your computer</a><p>This is Tern's look on top of your own browser. The full app also blocks ads and trackers.</p><h3>Quick searches</h3><p>Start with w, yt, gh, g, r, rbx, mdn or maps. Try <b>yt cats</b> or <b>w arctic tern</b>.</p>`; M.hidden = false; };
  T.onclick = (e) => {
    const b = e.target.closest("button"); if (!e.target.closest(".tn-m, [data-menu]")) M.hidden = true; if (!b) { if (!e.target.closest("aside, .tn-g")) T.classList.remove("open"); return; } const d = b.dataset, pane = tabs.find((t) => t.f.contains(b)); if (pane) pick(pane);
    if (d.b) step(+d.b); if (d.s) { go(sug[d.s][1]); A.blur(); } if (d.u) { if (b.closest(".tn-p") && at() !== START) fresh(d.u), log(fix(d.u)), T.classList.remove("open"); else go(d.u); } if ("n" in d) { fresh(); T.classList.remove("open"); } if (d.t) { pick(tabs[d.t]); T.classList.remove("open"); draw(); }
    if ("side" in d) T.classList.toggle(T.classList.contains("slim") ? "open" : "shut"); if ("menu" in d) M.hidden ? menu() : (M.hidden = true); if (d.look) { wear(d.look); store.set("tern-look", d.look); menu(); }
    if ("out" in d) pop(at()); if ("hist" in d) { M.hidden = true; story(cur); }
    if ("two" in d) { if (two) two = null; else { two = tabs.find((t) => t.ws === ws && t !== cur); if (!two) fresh(START, true); } draw(); }
    if ("star" in d) { const i = pinned(); if (i >= 0) D.pins.splice(i, 1); else D.pins.push(own(at()) ? nice(at()) : at()); draw(); }
    if (d.ws) { ws = +d.ws; two = null; cur = tabs.findLast((t) => t.ws === ws); draw(); } if ("nw" in d) { WS.push(NAMES.find((n) => !WS.some((q) => q[0] === n[0]))); ws = WS.length - 1; two = null; fresh(); }
    if (d.x) drop(tabs[d.x]);
  };
  /* middle-click opens a page in a new tab and closes a tab */
  T.onauxclick = (e) => { const b = e.button === 1 && e.target.closest("[data-u], [data-t]"); if (!b) return; e.preventDefault(); if (b.dataset.u) { fresh(b.dataset.u); log(fix(b.dataset.u)); } else drop(tabs[b.dataset.t]); };
  const ro = new ResizeObserver(() => T.classList.toggle("slim", T.clientWidth < 680)); ro.observe(T); T.classList.toggle("slim", T.clientWidth < 680);
  const was = w.off; w.off = () => { ro.disconnect(); real.forEach(shutReal); tabs.forEach((t) => { t.run = {}; t.f.remove(); }); tabs = []; cur = null; D.hist = []; D.pins = []; was?.(); };
  w.go = go; fresh(typeof w.args === "string" && w.args ? w.args : START);
};
