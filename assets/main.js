/* upwraps — one page, no frameworks */
(() => {
  const S = window.SITE;
  const TOUR = (window.TOUR = { t: 0, px: 0, py: 0, mob: false });   // read by scene3d.js
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const smooth = (t) => t * t * (3 - 2 * t);
  const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const isMobile = () => innerWidth <= 860;
  // the tall height of the screen, so nothing jumps when a phone's address bar slides away
  const glEl = document.getElementById("gl"), VH = () => glEl.clientHeight || innerHeight;

  /* ---------- icons ---------- */
  const I = {
    github: '<svg viewBox="0 0 24 24"><path d="M12 .8a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.2.8-.5v-2.2c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.7-1.3-1.7-1.1-.8.1-.8.1-.8 1.2.1 1.900 1.2 1.9 1.2 1 1.9 2.8 1.3 3.4 1 .1-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.8 5.4-5.5 5.7.5.4.8 1.1.8 2.2v3.3c0 .3.2.6.8.5A11.5 11.5 0 0 0 12 .8Z"/></svg>',
    discord: '<svg viewBox="0 0 24 24"><path d="M20.32 4.37a19.8 19.8 0 0 0-4.89-1.52.07.07 0 0 0-.08.04c-.21.38-.44.87-.6 1.25a18.3 18.3 0 0 0-5.49 0 12.6 12.6 0 0 0-.62-1.25.08.08 0 0 0-.08-.04 19.7 19.7 0 0 0-4.88 1.52.07.07 0 0 0-.03.03C.53 9.05-.32 13.58.1 18.06a.08.08 0 0 0 .03.05 19.9 19.9 0 0 0 5.99 3.03.08.08 0 0 0 .09-.03c.46-.63.87-1.3 1.220-1.99a.08.08 0 0 0-.04-.1 13.1 13.1 0 0 1-1.87-.9.08.08 0 0 1 0-.12l.37-.3a.07.07 0 0 1 .08-.01c3.93 1.8 8.18 1.8 12.06 0a.07.07 0 0 1 .08 0l.37.3a.08.08 0 0 1 0 .13c-.6.35-1.22.65-1.88.9a.08.08 0 0 0-.04.1c.36.7.77 1.36 1.23 1.99a.08.08 0 0 0 .08.03 19.8 19.8 0 0 0 6-3.03.08.08 0 0 0 .03-.05c.5-5.18-.84-9.67-3.55-13.66a.06.06 0 0 0-.03-.03ZM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.160 2.42 0 1.34-.96 2.42-2.16 2.42Zm7.97 0c-1.18 0-2.15-1.08-2.15-2.42 0-1.33.95-2.42 2.15-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Z"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24"><path d="M12.53.02C13.84 0 15.14.01 16.44 0c.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03a10.7 10.7 0 0 1-5.82-1.9c-.01 2.92.01 5.84-.02 8.75a7.7 7.7 0 0 1-1.35 3.94 7.4 7.4 0 0 1-5.91 3.21 7.3 7.3 0 0 1-4.08-1.03 7.6 7.6 0 0 1-3.65-5.71c-.02-.5-.03-1-.01-1.49a7.5 7.5 0 0 1 8.73-6.68c.02 1.48-.04 2.96-.04 4.44a3.4 3.4 0 0 0-4.38 2.12c-.21.51-.15 1.07-.14 1.61a3.3 3.3 0 0 0 6.27 1.26c.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.070Z"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><rect x="5.5" y="4" width="4.5" height="16" rx="1.2"/><rect x="14" y="4" width="4.5" height="16" rx="1.2"/></svg>',
    prev: '<svg viewBox="0 0 24 24"><path d="M6 5h2v14H6zM20 5.5v13a1 1 0 0 1-1.55.83L9.5 13.2a1.4 1.4 0 0 1 0-2.4l8.95-6.13A1 1 0 0 1 20 5.5Z"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M16 5h2v14h-2zM4 5.5v13a1 1 0 0 0 1.55.83l8.95-6.13a1.4 1.4 0 0 0 0-2.4L5.55 4.67A1 1 0 0 0 4 5.5Z"/></svg>',
    vol: '<svg viewBox="0 0 24 24"><path d="M4 9h3.5L12 5v14l-4.5-4H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1Zm11.5-1.5a6 6 0 0 1 0 9l-1.06-1.06a4.5 4.5 0 0 0 0-6.88L15.5 7.5Zm2.5-2.5a9.5 9.5 0 0 1 0 14l-1.06-1.06a8 8 0 0 0 0-11.88L18 5Z"/></svg>',
    mute: '<svg viewBox="0 0 24 24"><path d="M4 9h3.5L12 5v14l-4.5-4H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1Zm11.3.3 1.4-1.4L19 10.2l2.3-2.3 1.4 1.4-2.3 2.3 2.3 2.3-1.4 1.4-2.3-2.3-2.3 2.3-1.4-1.4 2.3-2.3-2.3-2.3Z"/></svg>',
  };

  /* ---------- language badges ---------- */
  const LANG = {
    JS: ["#f7df1e", "#000"], TS: ["#3178c6"], HTML: ["#e34f26"], CSS: ["#1572b6"], Java: ["#e76f00"],
    Rust: ["#dea584", "#000"], Python: ["#3776ab"], "C#": ["#68217a"], "C++": ["#00599c"], C: ["#555"],
    Lua: ["#000080"], Kotlin: ["#7f52ff"], Go: ["#00add8", "#000"], React: ["#61dafb", "#000"], Node: ["#3c873a"],
    Fabric: ["#dbd0b4", "#000"], Forge: ["#1e2d3e"], Swift: ["#f05138"], Shell: ["#4eaa25"],
  };
  const SHORT = { Python: "PY", Swift: "SW", Kotlin: "KT", React: "RE", Fabric: "FAB", Forge: "FG", Shell: "SH", Node: "NO", Java: "JV", Rust: "RS", HTML: "HT", CSS: "CS" };
  const lang = (t) => { const [bg, fg] = LANG[t] || ["#2a2a2a"]; return `<span class="lang" style="--lc:${bg};--lt:${fg || "#fff"}" title="${esc(t)}">${esc(SHORT[t] || t.slice(0, 3))}</span>`; };

  /* ---------- toast + copy ---------- */
  let toastT;
  const toast = (msg) => {
    let t = $(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.append(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 1800);
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-copy]");
    if (!b) return;
    navigator.clipboard?.writeText(b.dataset.copy).then(() => toast(`copied discord: ${b.dataset.copy}`), () => toast(`discord: ${b.dataset.copy}`));
  });

  /* ---------- cursor (vstxx style) ---------- */
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const root = document.documentElement;
    const dot = document.createElement("div"); dot.className = "cursor-dot";
    const ring = document.createElement("div"); ring.className = "cursor-ring";
    document.body.append(ring, dot);
    root.classList.add("has-cursor");
    let mx = -100, my = -100, rx = -100, ry = -100;
    addEventListener("mousemove", (e) => {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate3d(${mx}px,${my}px,0)`;
      root.classList.add("cursor-on");
      root.classList.toggle("cursor-hover", !!e.target.closest("a,button,input,.progress,.row") || TOUR.hover);
    });
    document.addEventListener("mouseleave", () => root.classList.remove("cursor-on"));
    (function loop() { rx = lerp(rx, mx, 0.18); ry = lerp(ry, my, 0.18); ring.style.transform = `translate3d(${rx}px,${ry}px,0)`; requestAnimationFrame(loop); })();
  }

  /* ---------- top right ---------- */
  $(".socials").innerHTML = `
    <a href="${S.socials.github}" target="_blank" rel="noopener" aria-label="GitHub">${I.github}</a>
    <a href="${S.socials.discord}" target="_blank" rel="noopener" aria-label="Join my Discord server">${I.discord}</a>
    <a href="${S.socials.tiktok}" target="_blank" rel="noopener" aria-label="TikTok">${I.tiktok}</a>
    <button type="button" class="menu-btn" aria-label="Menu" aria-expanded="false"><i></i><i></i></button>`;
  if (matchMedia("(pointer: coarse)").matches) $(".splash-text").textContent = "tap to enter";
  const menu = (on) => { document.documentElement.classList.toggle("menu-open", on); $(".menu-btn").setAttribute("aria-expanded", on); };
  $(".menu-btn").onclick = () => menu(!document.documentElement.classList.contains("menu-open"));
  $(".quick").addEventListener("click", () => menu(false));
  addEventListener("keydown", (e) => e.key === "Escape" && menu(false));

  /* ---------- build tour stops ---------- */
  const tour = $("#tour");
  const MI = (p) => { const s = window.MYICON?.(p.name, p.accent); return s ? `<span class="myic">${s}</span>` : ""; };
  const sectionHTML = (p) => `
    <section class="stop stop-section" data-stop="${esc(p.name)}" style="--a:${p.accent}">
      <div class="info">
        ${MI(p)}<h2>${esc(p.name)}</h2>
        <p>${esc(p.desc)}</p>
        ${p.tags?.length ? `<div class="langs">${p.tags.map(lang).join("")}</div>` : ""}
        <div class="links">
          ${p.links ? p.links.map((l) => `<a class="go" style="--a:${l.accent || p.accent}" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join("") : `
          ${p.link ? `<a class="go" href="${esc(p.link)}"${p.link.startsWith("#") ? "" : ' target="_blank" rel="noopener"'}>${esc(p.domain || "Open")}</a>` : ""}
          ${p.repo ? `<a href="${esc(p.repo)}" target="_blank" rel="noopener" aria-label="Source on GitHub">${I.github}</a>` : ""}`}
        </div>
      </div>
    </section>`;
  const H = S.siteHub, CN = window.APP_COUNTS || { total: "Hundreds of" };
  tour.insertAdjacentHTML("beforeend", S.flagships.map((p) => `
    <section class="stop stop-section flag" data-stop="${esc(p.name)}" style="--a:${p.accent}">
      <div class="info">
        ${MI(p)}<h2>${esc(p.name)}</h2>
        <p>${esc(p.desc.replace("{n}", CN.total))}</p>
        <div class="links">${p.links.map((l) => `<a class="go" style="--a:${l.accent}" href="${esc(l.url)}">${esc(l.label)}</a>`).join("")}</div>
      </div>
    </section>`).join(""));
  tour.insertAdjacentHTML("beforeend", `
    <section class="stop stop-section" id="apps" data-stop="${esc(H.name)}" style="--a:${H.accent}">
      <div class="info">
        ${MI(H)}<h2>${esc(H.name)}</h2>
        <p>${esc(H.desc.replace("{n}", CN.total))}</p>
        <div class="mini">${H.cats.map(([c, ex]) => { const nm = c === "Utilities" ? "Tools" : c; return `<a class="mini-row" href="apps/${nm.toLowerCase()}/"><span><b>${esc(nm)}</b><small>${esc(ex)}</small></span><span class="chips"><small>${CN[c] || ""} apps</small></span></a>`; }).join("")}</div>
        <div class="links">${H.links.map((l) => `<a class="go" style="--a:${l.accent}" href="${esc(l.url)}">${esc(l.label)}</a>`).join("")}</div>
      </div>
    </section>`);
  const G = S.games;
  tour.insertAdjacentHTML("beforeend", `
    <section class="stop stop-section" id="games" data-stop="${esc(G.name)}" style="--a:${G.accent}">
      <div class="info">
        ${MI(G)}<h2>${esc(G.name)}</h2>
        <p>${esc(G.desc)}</p>
        <div class="mini">${G.list.map((g) => `<a class="mini-row" style="--a:${g.accent}" href="${esc(g.url)}"><span><b>${esc(g.name)}</b><small>${esc(g.desc)}</small></span></a>`).join("")}</div>
        <div class="links"><a class="go" href="${esc(G.link.url)}">${esc(G.link.label)}</a></div>
      </div>
    </section>`);
  tour.insertAdjacentHTML("beforeend", S.projects.map(sectionHTML).join(""));

  tour.insertAdjacentHTML("beforeend", `
    <section class="stop stop-section" id="music" data-stop="Music" style="--a:${S.musicAccent}">
      <div class="info">
        <h2>Music</h2>
        <p>A shuffle of my playlist${S.spotify?.name ? ` <b>${esc(S.spotify.name)}</b>` : ""}. It keeps playing while you scroll. Up next:</p>
        <div class="mini" id="tracks"></div>
        <div class="sp-embed" id="sp-embed"></div>
        <p class="sp-note">Full songs if you're logged in to Spotify, 30-second previews otherwise. The whole playlist is at the <a href="#playlist">bottom of the page</a>.</p>
      </div>
    </section>`);
  $("#projects").classList.add("stop");
  $("#projects").dataset.stop = "Projects";

  /* 3D objects are drawn by scene3d.js (WebGL) */
  // smoothed pointer (-0.5..0.5) for parallax
  let px = 0, py = 0, tpx = 0, tpy = 0;
  addEventListener("pointermove", (e) => { tpx = e.clientX / innerWidth - 0.5; tpy = e.clientY / innerHeight - 0.5; kick(); });

  /* ---------- name, line ---------- */
  const nameEl = $("#name");
  nameEl.textContent = S.name;
  nameEl.setAttribute("aria-label", S.name);
  nameEl.innerHTML = [...S.name].map((c, i) => `<span class="ch" aria-hidden="true" style="transition-delay:${i * 60}ms">${esc(c)}</span>`).join("");
  const lineEl = $("#line");
  lineEl.innerHTML = `<span class="lw"><span class="q open">\u201C</span>${S.quote.map(esc).join("<br>")}<span class="q close">\u201D</span></span>`;
  setInterval(() => { if (scrollY < 50) { nameEl.classList.remove("glitch"); void nameEl.offsetWidth; nameEl.classList.add("glitch"); } }, 4800);

  /* ---------- stops, anchors ---------- */
  let stops = [], anchors = [], nm = {};
  const measure = () => {
    stops = $$(".stop");
    const vh = VH();
    anchors = stops.map((s, i) => {
      const top = s.getBoundingClientRect().top + scrollY;
      if (i === 0) return 0;
      if (s.classList.contains("stop-section")) return top + vh * 0.25;
      return top;
    });
    const r = nameEl.getBoundingClientRect();
    const st = getComputedStyle(nameEl);
    nm = { w: nameEl.offsetWidth, h: nameEl.offsetHeight, left: parseFloat(st.left), top: parseFloat(st.top) };
    void r;
  };
  const tAt = (y) => {
    if (y <= anchors[0]) return 0;
    for (let i = 0; i < anchors.length - 1; i++) if (y < anchors[i + 1]) return i + (y - anchors[i]) / (anchors[i + 1] - anchors[i]);
    return anchors.length - 1;
  };
  const goTo = (i) => scrollToY(anchors[i] + (i === 0 ? 0 : 2));
  TOUR.goTo = goTo;

  /* ---------- quick access (top right) ---------- */
  const quick = $(".quick");
  const appsIdx = 2 + S.flagships.length, gamesIdx = appsIdx + 1, firstProject = gamesIdx + 1;
  const N_P = S.projects.length, musicIdx = firstProject + N_P, projIdx = musicIdx + 1;
  const modsIdx = firstProject + Math.max(0, S.projects.findIndex((p) => p.visual === "block"));   // Dihrill
  const Q = [
    ["Home", () => goTo(0), (t) => t < 1.5],
    ["Apps", () => goTo(appsIdx), (t) => Math.round(t) === appsIdx],
  ];
  quick.innerHTML = Q.map(([l]) => `<button type="button">${l}</button>`).join("") + '<a class="only-m" href="apps/">All apps</a><a href="ask/">Ask</a><a href="little-city/">Little City</a><a href="upwrapos/">upwrapOS</a>';
  const qBtns = $$("button", quick);
  qBtns.forEach((b, i) => b.addEventListener("click", Q[i][1]));

  /* ---------- rail ---------- */
  const rail = $("#rail");
  /* one mark per section, every name shown; the light follows the section you're on */
  /* a ruler: a long tick for each section, short ticks between, and a light that slides to where you are */
  const SUB = 4;
  let rows = [], ticks = [], wide = [], gap = 24;
  const ind = document.createElement("i"), lab = document.createElement("b");

  /* ---------- frame ---------- */
  let lastStop = -1;
  const infos = [], shown = [], cue = $("#cue");
  // the nav highlight needs layout reads, so only refresh it a few times a second
  let navAt = 0; const still_ = () => { const n = performance.now(); if (TOUR.moving && n - navAt < 120) return true; navAt = n; return false; };
  const frame = () => {
    const vw = innerWidth, vh = VH(), y = cy, mob = isMobile();
    const t = tAt(y);

    // name: huge + centred -> small top-left
    const n = ease(clamp(y / (vh * 0.6)));
    const bigScale = Math.min((vw * (mob ? 0.78 : 0.42)) / nm.w, 9);
    const bx = (vw - nm.w * bigScale) / 2 - nm.left;
    const by = vh * (mob ? 0.32 : 0.28) - nm.top;
    nameEl.style.transform = `translate(${lerp(bx, 0, n)}px, ${lerp(by, 0, n)}px) scale(${lerp(bigScale, 1, n)})`;
    lineEl.style.top = `${vh * (mob ? 0.32 : 0.28) + nm.h * bigScale * 0.95 + 18 - y * 0.4}px`;
    lineEl.style.opacity = 1 - clamp(y / (vh * 0.35));
    cue.style.opacity = y > 40 ? 0 : 1;

    TOUR.t = t; TOUR.px = px; TOUR.py = py; TOUR.mob = mob;

    // info panels
    stops.forEach((s, i) => {
      const info = infos[i] === undefined ? (infos[i] = s.querySelector(":scope > .info")) : infos[i];
      if (!info) return;
      const o = clamp(1.7 * (1 - Math.abs(t - i)) - 0.25);
      if (o === 0 && shown[i] === 0) return;
      shown[i] = o;
      info.style.opacity = o.toFixed(3);
      info.style.transform = `translateY(${(i - t) * 40}px)`;
      info.style.pointerEvents = o > 0.5 ? "auto" : "none";
    });

    // rail
    ind.style.translate = lab.style.translate = `0 ${(t * gap).toFixed(1)}px`;
    const cur = t * SUB;
    ticks.forEach((tk, j) => { const d = Math.max(0, 1 - Math.abs(j - cur) / 4.5), wd = ((j % SUB ? 7 : 16) + 20 * d * d) / 36; if (Math.abs(wd - wide[j]) > 0.002) { wide[j] = wd; tk.style.transform = `scaleX(${wd.toFixed(3)})`; } });
    const si = Math.round(t);
    if (si !== lastStop) {
      lastStop = si;
      rail.style.setProperty("--ra", stops[si]?.style.getPropertyValue("--a") || "#fff");
      lab.textContent = stops[si]?.dataset.stop || "";
      rows.forEach((r, i) => { r.classList.toggle("on", i === si); if (i === si) r.setAttribute("aria-current", "true"); else r.removeAttribute("aria-current"); });
    }
    if (!still_(t)) qBtns.forEach((b, i) => b.classList.toggle("on", Q[i][2](t)));
  };

  /* ---------- smooth scrolling ----------
     The wheel moves a target and the page follows on a critically damped spring, so it
     speeds up and settles softly and feels the same at 60, 144 or 240 Hz.
     Keyboard, touch and scrollbar stay native. */
  let ty = scrollY, cy = scrollY, vel = 0, running = false, lastT = 0, glide = 0.16, max_ = 0;
  const maxY = () => max_ || (max_ = document.documentElement.scrollHeight - innerHeight);
  const smoothOK = matchMedia("(pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (smoothOK) addEventListener("wheel", (e) => {
    if (e.ctrlKey || document.body.classList.contains("locked")) return;
    e.preventDefault();
    const d = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1);
    // a trackpad already sends tiny smooth steps, so follow it tightly; a mouse wheel gets a longer glide
    glide = Math.abs(d) < 40 ? 0.07 : 0.16;
    ty = clamp(ty + d, 0, maxY());
    kick();
  }, { passive: false });
  addEventListener("scroll", () => {
    if (running && Math.abs(scrollY - cy) < 3) return;  // our own scrollTo
    if (Math.abs(scrollY - cy) < 1.5) return;
    ty = cy = scrollY; vel = 0; kick();   // native scroll (keys, touch, scrollbar)
  }, { passive: true });
  var scrollToY = (y) => { ty = clamp(y, 0, maxY()); glide = clamp(Math.abs(ty - cy) / 9000, 0.2, 0.42); kick(); };
  function kick() { if (!running) { running = true; lastT = 0; requestAnimationFrame(loop); } }
  function loop(now) {
    const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 1 / 60; lastT = now;
    // spring step (exact for any frame time)
    const w = 2 / glide, x = w * dt, k = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), diff = cy - ty, tmp = (vel + w * diff) * dt;
    vel = (vel - w * tmp) * k; cy = ty + (diff + tmp) * k;
    const still = Math.abs(ty - cy) < 0.25 && Math.abs(vel) < 4;
    if (still) { cy = ty; vel = 0; }
    if (Math.abs(scrollY - cy) >= 0.1) scrollTo(0, cy);
    const m = 1 - Math.exp(-dt * 4.5);
    px = lerp(px, tpx, m); py = lerp(py, tpy, m);
    TOUR.moving = !still;
    frame();
    if (!still || Math.abs(tpx - px) > 0.001 || Math.abs(tpy - py) > 0.001) requestAnimationFrame(loop);
    else running = false;
  }
  new ResizeObserver(() => { max_ = 0; measure(); kick(); }).observe(document.body);
  addEventListener("resize", () => { max_ = 0; measure(); ty = cy = scrollY; frame(); });

  /* ---------- closing Projects section ---------- */
  const rowsHTML = (items, withPics) => `<div class="rows">${items.map((p, i) => `${p.also ? '<div class="duo">' : ""}
    ${p.url ? `<a class="row" href="${esc(p.url)}" ${p.url.startsWith("#") || !/^https?:/.test(p.url) ? "" : 'target="_blank" rel="noopener"'} data-i="${i}" style="--a:${p.accent}">` : `<div class="row slot" data-i="${i}">`}
      <span class="ic">${p.url ? (window.MYICON?.(p.name, p.accent) || esc(p.name[0])) : "+"}</span><span class="nm">${esc(p.name)}</span><span class="ds">${esc(p.desc)}</span>
    ${p.url ? "</a>" : "</div>"}${p.also ? `<a class="also" href="${esc(p.also.url)}" target="_blank" rel="noopener">${esc(p.also.label)}</a></div>` : ""}`).join("")}</div>${withPics ? `<div class="pics">${items.map((p, i) => `<div class="pic${i ? "" : " on"}" style="--a:${p.accent}">${p.image ? `<img src="${esc(p.image)}" alt="">` : `<b>${esc(p.name.slice(0, 2))}</b>`}</div>`).join("")}</div>` : ""}`;
  /* the list at the end: one big card, three with pictures, then plain rows */
  const LANGS = { JS: ["JS", "#f7df1e", "#1a1a1a"], TS: ["TS", "#3178c6"], TypeScript: ["TS", "#3178c6"], HTML: ["5", "#e34f26"], CSS: ["3", "#1572b6"], Rust: ["Rs", "#dea584", "#1a1a1a"], Python: ["Py", "#3776ab"], "C#": ["C#", "#68217a"], Swift: ["Sw", "#f05138"], Kotlin: ["Kt", "#7f52ff"], Svelte: ["Sv", "#ff3e00"], GLSL: ["GL", "#5586a4"], Luau: ["Lu", "#00a2ff"] };
  const langChips = (p) => `<span class="langs">${(p.tags || []).map((l) => { const [s, bg, fg] = LANGS[l] || [l.slice(0, 2), "#444"]; return `<i title="${esc(l)}" style="background:${bg};color:${fg || "#fff"}">${esc(s)}</i>`; }).join("")}</span>`;
  const ext = (u) => /^https?:/.test(u) ? ' target="_blank" rel="noopener"' : "";
  const fill = (s) => String(s || "").replace("{n}", (window.APP_COUNTS || {}).total || "Hundreds of");
  const endIcon = (u) => /github\.com/.test(u) ? I.github : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg>`;
  const LC = S.flagships[0];
  $("#feat").style.setProperty("--a", LC.accent);
  $("#feat").innerHTML = `
    <div class="feat-text">
      <h4>${esc(LC.name)}</h4>
      <p>${esc(LC.desc)}</p>
      <p>${esc(LC.more || "")}</p>
      ${langChips(LC)}
      <div class="feat-go"><a class="pill" href="${esc(LC.links[1].url)}">Play Little City</a><a class="ico" href="${S.socials.discord}" target="_blank" rel="noopener" aria-label="Talk about it on Discord">${I.discord}</a></div>
      <div class="feat-more">${LC.links.filter((l, i) => i !== 1).map((l) => `<a href="${esc(l.url)}"${ext(l.url)}>${esc(l.label)}</a>`).join("")}</div>
    </div>
    <div class="feat-live"><iframe title="Little City, running" data-src="sites/little-city/?embed" loading="lazy" tabindex="-1"></iframe><span class="feat-cover">Little City, live</span></div>`;
  // the live city only runs while you can see it
  const fr = $("#feat iframe");
  new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (!fr.src) fr.src = fr.dataset.src; } else if (fr.src && e.boundingClientRect.top > innerHeight * 2) fr.removeAttribute("src"); }, { rootMargin: "300px" }).observe(fr);
  const cards = [
    { ...S.flagships[1], pic: "assets/shots/upwrapos.jpg", url: S.flagships[1].url },
    { ...S.siteHub, pic: "assets/shots/sites.jpg", url: "sites/" },
    { ...S.games, pic: "assets/shots/games.jpg", url: S.games.link.url },
  ];
  $("#tri").innerHTML = cards.map((p) => `
    <a class="card" href="${esc(p.url)}" style="--a:${p.accent}">
      <span class="card-pic"><img src="${p.pic}" alt="" loading="lazy" decoding="async"></span>
      <span class="card-body">
        <span class="card-name">${window.MYICON?.(p.name, p.accent) || ""}<b>${esc(p.name)}</b></span>
        <span class="card-desc">${esc(fill(p.desc).match(/^[^.!?]*[.!?]/)?.[0] || fill(p.desc))}</span>
        <span class="card-foot">${langChips(p)}<span class="ico">${endIcon(p.url)}</span></span>
      </span>
    </a>`).join("");
  const rowHTML = (p) => { const u = p.url || "#"; return `
    <a class="trow" href="${esc(u)}"${ext(u)} style="--a:${p.accent}">
      <span class="tname">${window.MYICON?.(p.name, p.accent) || ""}<b>${esc(p.name)}</b></span>
      <span class="tdesc">${esc(fill(p.short || p.desc))}</span>
      ${langChips(p)}
      <span class="ico">${endIcon(u)}</span>
    </a>`; };
  $("#more-t").innerHTML = S.projects.flatMap((p) => p.parts ? p.parts.map((q) => ({ ...q, short: q.name === "Drift" ? "Change your iPhone's location, no jailbreak" : "Change your Android phone's location", tags: [q.name === "Drift" ? "Swift" : "Kotlin"], url: q.links?.[0]?.url || q.repo })) : [{ ...p, url: p.link || p.repo }]).map(rowHTML).join("");
  $("#site-stack").innerHTML = S.sites.filter((s) => s.url && !S.flagships.some((f) => f.url === s.url)).map((s) => rowHTML({ ...s, short: s.desc })).join("");
  $("#contact-list").innerHTML = `
    <a class="contact-row" href="${S.socials.discord}" target="_blank" rel="noopener"><span>${I.discord}Discord</span><small>join my server</small></a>
    <a class="contact-row" href="${S.socials.github}" target="_blank" rel="noopener"><span>${I.github}GitHub</span><small>upwraps</small></a>
    <a class="contact-row" href="${S.socials.tiktok}" target="_blank" rel="noopener"><span>${I.tiktok}TikTok</span><small>@zvtwuser</small></a>`;

  // in-page links (#mods, #music) go through the tour anchors
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href").slice(1);
    const i = stops.findIndex((s) => s.id === id);
    if (i >= 0) { e.preventDefault(); goTo(i); return; }
    const el = document.getElementById(id);
    if (el) { e.preventDefault(); scrollToY(el.getBoundingClientRect().top + scrollY - 130); }
  });

  /* ---------- music player (Spotify) ----------
     The player card is ours; the sound comes from Spotify's official embed, which sits
     in the Music stop. Each visit shuffles the playlist. */
  const fmt = (s) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");
  const SP = S.spotify || { tracks: [] };
  const TR = SP.tracks.map(([id, title, artist, ms]) => ({ id, title, artist, ms }));
  for (let i = TR.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [TR[i], TR[j]] = [TR[j], TR[i]]; }
  let ti = 0, ctrl = null, paused = true, pos = 0, dur = 0, wantPlay = false, lastPos = 0, loadedId = "", settle = 0, embedReady = false;
  const player = document.createElement("div");
  player.className = "player";
  player.innerHTML = `
    <div class="p-cover">${SP.cover ? `<img src="${esc(SP.cover)}" alt="">` : '<div class="disc"></div>'}</div>
    <div class="p-main">
      <div class="p-title"><span></span></div>
      <div class="p-artist"></div>
      <div class="p-bar"><span class="cur">0:00</span><div class="progress"><div class="progress-fill"></div></div><span class="dur">0:00</span></div>
    </div>
    <div class="p-ctrl">
      <button class="pc" data-a="prev" aria-label="Previous">${I.prev}</button>
      <button class="pc play" data-a="play" aria-label="Play">${I.play}</button>
      <button class="pc" data-a="next" aria-label="Next">${I.next}</button>
    </div>`;
  document.body.append(player);

  const trackList = $("#tracks");
  const UP_NEXT = 5;
  function drawList() {
    if (!trackList) return;
    trackList.innerHTML = Array.from({ length: Math.min(UP_NEXT, TR.length) }, (_, k) => {
      const i = (ti + k) % TR.length, t = TR[i];
      return `<button class="mini-row${k === 0 ? " now" : ""}" type="button" data-i="${i}">
        <span><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></span>
        <span class="chips">${k === 0 ? '<span class="eq"><i></i><i></i><i></i></span>' : ""}<span class="chip len">${fmt(t.ms / 1000)}</span></span>
      </button>`;
    }).join("");
  }
  trackList?.addEventListener("click", (e) => { const b = e.target.closest("button.mini-row"); if (b) pick(+b.dataset.i); });

  function icons() {
    const p = !paused;
    document.body.classList.toggle("playing", p);
    const b = $('[data-a="play"]', player); b.innerHTML = p ? I.pause : I.play; b.setAttribute("aria-label", p ? "Pause" : "Play");
    if (trackList) $$("button.mini-row", trackList).forEach((r) => r.classList.toggle("playing", +r.dataset.i === ti && p));
  }
  function show(i) {
    if (!TR.length) return;
    ti = (i + TR.length) % TR.length;
    const t = TR[ti], title = $(".p-title", player);
    $("span", title).textContent = t.title;
    $(".p-artist", player).textContent = t.artist;
    $(".dur", player).textContent = fmt(t.ms / 1000);
    $(".cur", player).textContent = "0:00";
    $(".progress-fill", player).style.width = "0%";
    requestAnimationFrame(() => title.classList.toggle("marquee", $("span", title).offsetWidth > title.offsetWidth));
    drawList(); icons();
  }
  function play() {
    wantPlay = true;
    if (!ctrl || !embedReady) return;        // starts as soon as the embed is ready
    const id = TR[ti].id;
    if (loadedId !== id) { loadedId = id; lastPos = 0; settle = performance.now() + 2500; ctrl.loadUri("spotify:track:" + id); }
    ctrl.play();
  }
  const pause = () => { wantPlay = false; ctrl?.pause(); };
  const resume = () => { wantPlay = true; ctrl?.resume(); };
  const go = (i) => { show(i); play(); };
  const pick = (i) => { if (i === ti && ctrl && loadedId === TR[ti].id) { paused ? resume() : pause(); return; } go(i); };
  player.addEventListener("click", (e) => {
    const a = e.target.closest("[data-a]")?.dataset.a;
    if (a === "play") { if (!paused) pause(); else if (ctrl && loadedId === TR[ti].id && pos > 0) resume(); else play(); }
    if (a === "next") go(ti + 1);
    if (a === "prev") { if (pos > 3) ctrl?.seek(0); else go(ti - 1); }
  });
  const prog = $(".progress", player);
  prog.addEventListener("pointerdown", (e) => { if (!ctrl || !dur) return; const r = prog.getBoundingClientRect(); ctrl.seek(clamp((e.clientX - r.left) / r.width) * dur); });

  if (TR.length) {
    show(0);
    // the embed: Spotify's own player, in the Music stop
    const host = $("#sp-embed");
    window.onSpotifyIframeApiReady = (API) => {
      const el = document.createElement("div"); host.append(el);
      API.createController(el, { uri: "spotify:track:" + TR[ti].id, width: "100%", height: 80 }, (c) => {
        ctrl = c; loadedId = TR[ti].id;
        // Spotify makes its iframe lazy, so it would sleep until you scroll to Music: wake it now
        host.querySelector("iframe")?.setAttribute("loading", "eager");
        c.addListener("playback_update", (e) => {
          const d = e.data || {};
          const wasPlaying = !paused;
          paused = !!d.isPaused; pos = (d.position || 0) / 1000; dur = (d.duration || 0) / 1000;
          $(".cur", player).textContent = fmt(pos);
          if (dur) { $(".dur", player).textContent = fmt(dur); $(".progress-fill", player).style.width = Math.min(100, (pos / dur) * 100) + "%"; }
          // finished (full song or 30s preview): move on
          if (performance.now() < settle) { lastPos = 0; icons(); return; }   // ignore leftovers from the previous track
          if (wantPlay && dur && (lastPos > dur - 1.5 || (wasPlaying && paused && pos === 0 && lastPos > 5))) { lastPos = 0; go(ti + 1); return; }
          lastPos = pos; icons();
        });
        c.addListener("ready", () => { embedReady = true; if (wantPlay) play(); });
      });
    };
    const sc = document.createElement("script"); sc.src = "https://open.spotify.com/embed/iframe-api/v1"; sc.async = true; document.head.append(sc);
  } else { $("span", $(".p-title", player)).textContent = "no songs yet"; $(".p-artist", player).textContent = ""; }

  // full playlist, at the very bottom of the page
  const full = $("#playlist-embed");
  if (full && SP.playlist) full.innerHTML = `<iframe title="${esc(SP.name || "Playlist")} on Spotify" src="https://open.spotify.com/embed/playlist/${esc(SP.playlist)}?theme=0" width="100%" height="452" frameborder="0" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe>`;

  /* ---------- splash / enter ---------- */
  const splash = $(".splash");
  const reveal = () => { nameEl.classList.add("in"); lineEl.classList.add("in"); frame(); };
  document.body.classList.add("locked");
  const enter = () => {
    splash.classList.add("gone");
    document.body.classList.remove("locked");
    if (TR.length) play();
    setTimeout(reveal, 200);
    removeEventListener("keydown", enter);
  };
  splash.addEventListener("click", enter, { once: true });
  addEventListener("keydown", enter, { once: true });

  // rail list (needs stops)
  const boot = () => {
    measure();
    gap = Math.max(16, Math.min(28, (VH() * 0.72) / Math.max(1, stops.length - 1)));
    rail.style.setProperty("--gap", gap + "px"); rail.style.height = (stops.length - 1) * gap + "px";
    const n = (stops.length - 1) * SUB + 1;
    rail.innerHTML = Array.from({ length: n }, (_, j) => `<s style="top:${(j * gap) / SUB}px"></s>`).join("") +
      stops.map((s, i) => `<button type="button" style="top:${i * gap}px" aria-label="Go to ${esc(s.dataset.stop)}"><span>${esc(s.dataset.stop)}</span></button>`).join("");
    rail.append(ind, lab);
    ticks = $$(":scope > s", rail); wide = ticks.map(() => -1); rows = $$("button", rail);
    rows.forEach((b, i) => b.addEventListener("click", () => goTo(i)));
    lastStop = -1;
    frame();
  };
  if (document.fonts?.ready) document.fonts.ready.then(boot); else boot();
  boot();
})();
