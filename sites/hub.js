/* upwraps/sites: search, on-demand app loading, and the hub, /apps and app pages */
(() => {
  const CAT = window.CATALOG, slugs = Object.keys(CAT), DEPS = window.CATALOG_DEPS || {}, K = window.KIT;
  const me = document.currentScript.src, DIR = new URL(".", me).href, V = (me.match(/\?v=[^&]+/) || [""])[0];
  const $ = (s, r = document) => r.querySelector(s), { esc, store } = K, body = document.body;
  const COL = { Games: "#fb5a72", Chaos: "#a78bfa", Maths: "#38bdf8", Utilities: "#facc15", Sound: "#4ade80" };
  const LABEL = { Utilities: "Tools" }, label = (c) => LABEL[c] || c, dir = (c) => label(c).toLowerCase();
  const link = (s) => `${DIR}${s}/`, icon = (s) => window.APPICON(s, CAT[s].icon, CAT[s].cat);

  /* each app's code is fetched the first time something needs it */
  const file = (f) => (DEPS[f] || []).reduce((p, d) => p.then(() => file(d)), Promise.resolve()).then(() => K.lib(DIR + f + V));
  const load = async (s) => { if (!window.APPS[s]) await file(CAT[s].file); return window.APPS[s]; };
  const match = (q) => {
    const w = q.toLowerCase().trim().split(/\s+/).filter(Boolean); if (!w.length) return slugs;
    return slugs.map((s) => { const a = CAT[s], nm = a.name.toLowerCase(), all = `${nm} ${s} ${a.desc} ${label(a.cat)} ${a.sub}`.toLowerCase(); if (!w.every((x) => all.includes(x))) return null; return [s, nm === q.toLowerCase().trim() ? 0 : nm.startsWith(w[0]) ? 1 : w.every((x) => nm.includes(x)) ? 2 : 3]; }).filter(Boolean).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
  };
  window.UP = { CAT, COL, slugs, load, link, icon, match, label, DIR };

  /* search (ctrl K) */
  const embed = new URLSearchParams(location.search).has("embed");
  if (!embed && body.dataset.page !== "os") {
    const modal = document.createElement("div"); modal.className = "modal"; modal.setAttribute("role", "dialog"); modal.setAttribute("aria-label", "Search apps");
    modal.innerHTML = `<div class="modal-box"><input placeholder="Search ${slugs.length} apps" aria-label="Search apps" spellcheck="false"><div class="results"></div></div>`; body.append(modal);
    const inp = $("input", modal), res = $(".results", modal); let sel = 0, back;
    const render = () => { const h = (inp.value.trim() ? match(inp.value) : [...new Set([...store.get("recent", []).filter((s) => CAT[s]), ...slugs])]).slice(0, 40); sel = Math.min(sel, Math.max(0, h.length - 1)); res.innerHTML = h.map((s, i) => `<a href="${link(s)}" style="--c:${COL[CAT[s].cat]}" class="${i === sel ? "sel" : ""}"><i class="ic">${icon(s)}</i><span>${esc(CAT[s].name)}</span><small>${esc(CAT[s].desc)}</small></a>`).join("") || `<p>No app matches that. Try a shorter word.</p>`; $(".sel", res)?.scrollIntoView({ block: "nearest" }); };
    const open = () => { back = document.activeElement; modal.classList.add("open"); inp.value = ""; sel = 0; render(); inp.focus(); }, close = () => { modal.classList.remove("open"); back?.focus?.(); };
    inp.oninput = () => { sel = 0; render(); };
    inp.onkeydown = (e) => { const k = res.querySelectorAll("a").length; if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (k) { sel = (sel + (e.key === "ArrowDown" ? 1 : k - 1)) % k; render(); } } if (e.key === "Enter") res.querySelectorAll("a")[sel]?.click(); if (e.key === "Escape") close(); e.stopPropagation(); };
    modal.onclick = (e) => e.target === modal && close();
    addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); e.stopPropagation(); open(); } }, true);
    document.querySelectorAll("[data-search]").forEach((b) => (b.onclick = open));
  }

  /* older keyboard games get touch input here; newer ones ask for it themselves */
  const TOUCH = { snake: ["swipe"], 2048: ["swipe"], "typing-test": ["type"], "key-codes": ["type"], neon: null };

  /* sliders fill up to their thumb, and short dropdowns become a row of pills. The real <select> stays underneath, so apps don't notice. */
  const paint = (r) => { const a = +r.min || 0, b = r.max === "" ? 100 : +r.max, p = b > a ? (r.valueAsNumber - a) / (b - a) : 0.5; r.style.setProperty("--v", `calc(3px + ${p} * (100% - 6px))`); r.toggleAttribute("data-on", p > 0); };
  /* while a slider moves, its value rides above the marker. Sliders that run 0 to 1 read as a percentage; data-say overrides */
  let rv, rt; const say = (r) => { if (!rv?.isConnected) { rv = document.createElement("output"); rv.className = "r-val"; rv.setAttribute("aria-hidden", "true"); (document.fullscreenElement || document.body).append(rv); } const a = +r.min || 0, b = r.max === "" ? 100 : +r.max, v = r.valueAsNumber, p = (v - a) / (b - a || 1), q = r.getBoundingClientRect(); rv.textContent = r.dataset.say || (a === 0 && b === 1 ? Math.round(v * 100) + "%" : String(+v.toFixed(Math.abs(b - a) < 10 ? 2 : Math.abs(b - a) < 100 ? 1 : 0))); rv.style.transform = `translate(${Math.max(4, Math.min(innerWidth - rv.offsetWidth - 4, q.left + 3 + p * (q.width - 6) - rv.offsetWidth / 2))}px,${q.top - 30}px)`; rv.classList.add("on"); clearTimeout(rt); rt = setTimeout(() => rv.classList.remove("on"), 900); };
  function pills(s) {
    const o = [...s.options], ok = !s.multiple && s.size < 2 && o.length > 1 && o.length < 6 && o.every((x) => x.value !== "" && !x.disabled) && o.reduce((n, x) => n + x.textContent.trim().length + 3, 0) <= (s.closest(".pane-bar, .app-bar") ? 34 : 46) && !s.style.width; let g = s._seg;
    if (!ok) { if (g) { g.remove(); s._seg = null; s.classList.remove("seg-src"); } return; }
    if (!g) { g = s._seg = document.createElement("span"); g.className = "seg"; g.setAttribute("role", "radiogroup"); const lb = s.getAttribute("aria-label") || s.closest("label")?.firstChild?.textContent?.trim(); if (lb) g.setAttribute("aria-label", lb); s.after(g); s.classList.add("seg-src"); g.onclick = (e) => { e.preventDefault(); e.stopPropagation(); const b = e.target.closest("button"); if (!b) return; const i = [...g.children].indexOf(b); if (s.selectedIndex === i) return; s.selectedIndex = i; for (const t of ["input", "change"]) s.dispatchEvent(new Event(t, { bubbles: true })); light(s); }; g.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); const n = g.children[(s.selectedIndex + d + g.children.length) % g.children.length]; n.click(); n.focus(); }; }
    const k = o.map((x) => x.textContent).join("|"); if (g._k !== k) { g._k = k; g.replaceChildren(...o.map((x) => { const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "radio"); b.textContent = x.textContent.trim(); return b; })); } light(s);
  }
  const light = (s) => s._seg && [...s._seg.children].forEach((b, i) => { b.setAttribute("aria-checked", String(i === s.selectedIndex)); b.tabIndex = i === s.selectedIndex ? 0 : -1; });
  function dress(root) {
    const wrap = (P, k, fn) => { const d = Object.getOwnPropertyDescriptor(P, k); Object.defineProperty(P, k, { ...d, set(v) { d.set.call(this, v); fn(this); } }); };
    wrap(HTMLInputElement.prototype, "value", (i) => i.type === "range" && paint(i)); wrap(HTMLSelectElement.prototype, "value", light); wrap(HTMLSelectElement.prototype, "selectedIndex", light);
    root.addEventListener("input", (e) => { if (e.target.type === "range") { paint(e.target); requestAnimationFrame(() => say(e.target)); } else if (e.target._seg) light(e.target); }, true);
    const look = (n) => { if (n.nodeType !== 1) return; if (n.matches("input[type=range]")) paint(n); n.querySelectorAll("input[type=range]").forEach(paint); const s = n.closest("select"); if (s) pills(s); n.querySelectorAll("select").forEach(pills); };
    new MutationObserver((M) => M.forEach((m) => { if (m.type === "attributes") return m.target.type === "range" && paint(m.target); m.addedNodes.forEach(look); if (m.target.nodeName === "SELECT") pills(m.target); })).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["min", "max"] });
  }

  /* ---- one app ---- */
  /* inside an upwrapOS window, hand the desktop its own shortcuts */
  if (embed && parent !== window) addEventListener("keydown", (e) => { const k = e.key.toLowerCase(); if (((e.ctrlKey || e.metaKey) && k === "k") || (e.altKey && e.shiftKey)) { e.preventDefault(); parent.postMessage({ upwrapos: "key", key: e.key, ctrl: e.ctrlKey || e.metaKey, alt: e.altKey, shift: e.shiftKey }, location.origin); } });

  const slug = body.dataset.app;
  if (slug) {
    const root = $(".app-root"), act = $(".app-act"); if (embed) body.classList.add("embed");
    $(".app-page").style.setProperty("--c", COL[CAT[slug].cat]); const orb = $(".orb"); if (orb) orb.innerHTML = icon(slug); dress(root);
    if (CAT[slug].cat === "Chaos") { let tm; const wake = () => { root.classList.remove("idle"); clearTimeout(tm); tm = setTimeout(() => root.classList.add("idle"), 4500); }; ["pointermove", "pointerdown", "keydown", "focusin"].forEach((k) => addEventListener(k, wake, { passive: true })); wake(); }
    store.set("recent", [slug, ...store.get("recent", []).filter((s) => s !== slug)].slice(0, 24));
    const near = slugs.filter((s) => s !== slug && CAT[s].cat === CAT[slug].cat && CAT[s].sub === CAT[slug].sub);
    const S = (p) => `<svg viewBox="0 0 24 24">${p}</svg>`;
    act.innerHTML = `<button data-a="star" title="Star this app" aria-label="Star this app">${S('<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.400l-5.900 3.100 1.200-6.500L2.500 9.400l6.600-.9z"/>')}</button><button data-a="link" title="Copy the link" aria-label="Copy the link">${S('<path d="M10 14a5 5 0 0 0 7.500.500l3-3a5 5 0 0 0-7-7l-1.700 1.700"/><path d="M14 10a5 5 0 0 0-7.500-.500l-3 3a5 5 0 0 0 7 7l1.700-1.700"/>')}</button><button data-a="full" title="Full screen" aria-label="Full screen">${S('<path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/>')}</button>${near.length ? `<button data-a="more" title="More like this" aria-label="More like this">${S('<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>')}</button>` : ""}`;
    const star = $('[data-a="star"]', act), mark = () => star.classList.toggle("on", store.get("stars", []).includes(slug)); mark();
    act.onclick = (e) => {
      const b = e.target.closest("button"); if (!b) return; const a = b.dataset.a;
      if (a === "star") { const L = store.get("stars", []); store.set("stars", L.includes(slug) ? L.filter((s) => s !== slug) : [slug, ...L]); mark(); }
      if (a === "link") { navigator.clipboard?.writeText(location.origin + location.pathname); b.classList.add("on"); setTimeout(() => b.classList.remove("on"), 900); }
      if (a === "full") document.fullscreenElement ? document.exitFullscreen() : $(".app-page").requestFullscreen?.();
      if (a === "more") { const o = $(".more"); if (o) return o.remove(); K.el(body, `<aside class="more">${near.slice(0, 14).map((s) => `<a href="${link(s)}" style="--c:${COL[CAT[s].cat]}"><i class="ic">${icon(s)}</i><span>${esc(CAT[s].name)}</span></a>`).join("")}</aside>`); }
    };
    addEventListener("pointerdown", (e) => { const o = $(".more"); if (o && !o.contains(e.target) && !act.contains(e.target)) o.remove(); });
    const start = () => load(slug).then((a) => { root.innerHTML = ""; a.run(root, false); const t = TOUCH[slug]; if (t) K.touch(root, ...t); }).catch((e) => { console.error(e); root.innerHTML = `<div class="center"><div class="msg">This app didn't load. Check your connection.</div><button class="btn main">Try again</button></div>`; $(".btn", root).onclick = start; });
    start(); return;
  }

  /* live previews run only while they can be seen */
  const live = (host) => {
    const on = new Map(), io = new IntersectionObserver((E) => E.forEach((e) => {
      const t = e.target, s = t.dataset.s, p = $(".prev", t);
      if (e.isIntersecting && !on.has(t)) { on.set(t, null); load(s).then((a) => { if (!on.has(t)) return; try { on.set(t, a.run(p, true) || (() => {})); } catch { p.innerHTML = ""; } }).catch(() => {}); }
      else if (!e.isIntersecting && on.has(t)) { on.get(t)?.(); on.delete(t); p.innerHTML = ""; }
    }), { rootMargin: "80px" });
    host.querySelectorAll("[data-s]").forEach((t) => { io.observe(t); t._stop = () => { io.unobserve(t); on.get(t)?.(); on.delete(t); }; });
  };
  const cats = Object.keys(COL), subs = (c) => [...new Set(slugs.filter((s) => CAT[s].cat === c).map((s) => CAT[s].sub))];
  const row = (s) => `<a class="ap" href="${link(s)}" data-n="${s}" style="--c:${COL[CAT[s].cat]}"><i class="ic">${icon(s)}</i><span><b>${esc(CAT[s].name)}</b><small>${esc(CAT[s].desc)}</small></span></a>`;

  /* ---- /apps ---- */
  if (body.dataset.page === "apps") {
    const only = body.dataset.cat, list = slugs.filter((s) => !only || CAT[s].cat === only), up = only ? "../" : "", main = $(".cp-body"), find = $(".cp-find input"), id = (u) => u.toLowerCase().replace(/\W+/g, "-");
    const n = (c) => slugs.filter((s) => CAT[s].cat === c).length, inSub = (c, u) => slugs.filter((s) => CAT[s].cat === c && CAT[s].sub === u);
    const FEAT = { "": ["murmuration", "little-city", "chess", "fluid", "drums"], Games: ["chess", "twisty-cube", "maze"], Chaos: ["murmuration", "fireworks", "terrain"], Maths: ["mandelbulb", "attractors", "pendulum"], Sound: ["synth", "drums", "music-visualiser"] };
    $(".cp-head h1").textContent = only ? label(only) : `${slugs.length} apps`; find.placeholder = only ? `Search ${list.length} ${label(only).toLowerCase()}` : "Search by name or what it does";
    $(".cp-pills").innerHTML = `<a href="${up || "./"}"${only ? "" : ' aria-current="page"'}>All</a>` + cats.map((c) => `<a href="${up}${dir(c)}/"${only === c ? ' aria-current="page"' : ""}>${label(c)}<small>${n(c)}</small></a>`).join("");
    const line = (s) => `<a class="cp-app" href="${link(s)}" data-n="${s}">${icon(s)}<span><b>${esc(CAT[s].name)}</b><small>${esc(CAT[s].desc)}</small></span></a>`, rows = (L) => `<div class="cp-list">${L.map(line).join("")}</div>`;
    const sec = (t, inner, more = "", at = "") => `<section${at ? ` id="${at}"` : ""}><header><h2>${t}</h2>${more}</header>${inner}</section>`;
    const mine = store.get("stars", []).filter((s) => list.includes(s)), last = store.get("recent", []).filter((s) => list.includes(s) && !mine.includes(s)).slice(0, 6);
    const feat = (FEAT[only] || []).filter((s) => CAT[s]), home = () => {
      main.innerHTML = (feat.length ? `<div class="cp-feat${only ? " three" : ""}">${feat.map((s) => `<a class="tile" href="${link(s)}" data-s="${s}"><div class="prev"></div><div class="cap"><b>${esc(CAT[s].name)}</b><small>${esc(CAT[s].desc)}</small></div></a>`).join("")}</div>` : "")
        + (mine.length ? sec("Starred", rows(mine)) : "") + (last.length ? sec("Opened recently", rows(last)) : "")
        + (only ? subs(only).map((u) => sec(esc(u), rows(inSub(only, u)), "", id(u))).join("")
          : cats.map((c) => sec(label(c), `<div class="cp-groups">${subs(c).map((u) => { const L = inSub(c, u); return `<a href="${dir(c)}/#${id(u)}"><i>${L.slice(0, 5).map(icon).join("")}</i><b>${esc(u)}</b><small>${L.length} app${L.length === 1 ? "" : "s"}</small></a>`; }).join("")}</div>`, `<a href="${dir(c)}/">See all ${n(c)}</a>`)).join("")
            + sec("Everything, A to Z", `<div class="cp-az">${[...slugs].sort((a, b) => CAT[a].name.localeCompare(CAT[b].name, "en", { numeric: true })).map((s) => `<a href="${link(s)}">${esc(CAT[s].name)}</a>`).join("")}</div>`));
      live(main);
    };
    const clear = () => main.querySelectorAll("[data-s]").forEach((t) => t._stop?.());
    find.oninput = () => { const q = find.value.trim(); clear(); if (!q) return home(); const L = match(q).filter((s) => list.includes(s)); main.innerHTML = L.length ? sec(`${L.length} found`, rows(L)) : `<p class="cp-none">Nothing matches “${esc(q)}”. Try a shorter word${only ? ", or search all the apps instead" : ""}.</p>`; };
    find.onkeydown = (e) => { if (e.key === "Enter" && find.value.trim()) $(".cp-app", main)?.click(); if (e.key === "Escape") { find.value = ""; find.oninput(); } };
    find.value = new URLSearchParams(location.search).get("q") || ""; find.value ? find.oninput() : home(); if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    return;
  }

  /* ---- /sites ---- */
  const bento = $(".bento"); if (!bento) return;
  const size = ["xl", "xl", "wide", "wide", "wide", "wide"];
  bento.innerHTML = (bento.dataset.apps || "").split(/\s+/).filter((s) => CAT[s]).map((s, i) => `<a class="tile ${size[i % size.length]}" href="${link(s)}" data-s="${s}"><div class="prev"></div><div class="cap"><b>${esc(CAT[s].name)}</b><small>${esc(CAT[s].desc)}</small></div></a>`).join(""); live(bento);
  const cty = $(".cty"); if (cty) { cty.innerHTML = '<div class="osa" data-s="little-city"><div class="prev"></div></div><a href="../little-city/"><h2>Little City</h2><p>A whole seaside city, different every time. Fly over it, walk its top floors, or watch it get built day by day.</p><span class="btn main">Visit the city</span></a>'; live(cty); }
  const osb = $(".osb:not(.cty)"); if (osb) { const w = (s, c) => `<div class="osw ${c}" data-s="${s}"><header><i class="ic">${icon(s)}</i>${esc(CAT[s].name)}</header><div class="prev"></div></div>`; osb.innerHTML = `<div class="osa" data-s="aurora"><div class="prev"></div></div>${w("galaxy-collision", "a")}${w("snake", "b")}<a href="../upwrapos/"><h2>upwrapOS</h2><p>The same ${slugs.length} apps as a desktop, with windows, files, a terminal, live wallpapers and a panel for hacking Little City.</p><span class="btn main">Start it up</span></a>`; live(osb); }
  const chips = $(".chips"), all = $(".all"), count = $(".count");
  const show = (c) => { const L = slugs.filter((s) => c === "All" || CAT[s].cat === c); chips.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.c === c)); count.textContent = `${L.length} ${c === "All" ? "apps" : label(c).toLowerCase()}`; all.innerHTML = L.map(row).join(""); };
  chips.innerHTML = ["All", ...cats].map((c) => `<button data-c="${c}">${label(c)}<small>${c === "All" ? slugs.length : slugs.filter((s) => CAT[s].cat === c).length}</small></button>`).join("");
  chips.onclick = (e) => { const b = e.target.closest("button"); if (b) show(b.dataset.c); };
  const want = decodeURIComponent(location.hash.slice(1)); show(COL[want] ? want : "All");
  document.querySelectorAll("[data-count]").forEach((x) => (x.textContent = slugs.length));
})();
