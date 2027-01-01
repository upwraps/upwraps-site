/* the page scrolls, the city behind it lives through a day. The city is the real app in a frame; this only calls its window.CITY */
(() => {
  const $ = (q) => document.querySelector(q), B = document.body, F = $("iframe"), V = $(".view"), CL = $(".hour b"), CN = $(".hour span"), BK = $(".back-t"), SEC = [...document.querySelectorAll(".day section")], HIDE = ".app-tools,.app-bar,.lc-walk,.lc-card,.lc-stick{display:none!important}";
  const city = () => F.contentWindow?.CITY; let css = null, ready = false, at = -1, playing = false, tops = [], timer = 0, raf = 0;
  const tour = (on) => { const d = F.contentDocument; if (!d) return; if (on) { css ||= Object.assign(d.createElement("style"), { textContent: HIDE }); d.head.append(css); } else css?.remove(); };

  const scene = () => {
    timer = 0; const C = city(), s = SEC[at]; if (!C || !s || playing) return; const q = s.dataset;
    C.weather("Clear"); C.colour("hack" in q ? "party" : "warm"); C.signals("hack" in q ? 3 : 0); C.billboard("hack" in q ? "YOURS NOW" : "");
    if ("in" in q) { if (!C.indoors) C.inside(); return; }
    if (C.indoors) C.leave(); setTimeout(() => { if (SEC[at] === s && !playing) C.go(C.looks.includes(q.go) ? q.go : "Whole city"); }, C.indoors ? 380 : 0);
    if ("show" in q) { C.finale(); }
  };
  const measure = () => { tops = SEC.map((s) => s.offsetTop); };
  const scroll = () => {
    raf = 0; if (playing) return; const y = scrollY + 1; let i = 0; while (i < SEC.length - 1 && y >= tops[i + 1]) i++; const k = i < SEC.length - 1 ? Math.min(1, (y - tops[i]) / (tops[i + 1] - tops[i])) : 0, a = +SEC[i].dataset.t, b = +(SEC[i + 1] || SEC[i]).dataset.t, n = Math.min(SEC.length - 1, i + (k > 0.5 ? 1 : 0));
    const t = a + (b - a) * k; if (ready) city().time(t / 24); clock(t); if (n !== at) { at = n; if (ready) { clearTimeout(timer); timer = setTimeout(scene, 220); } }
  };
  const clock = (h) => { const m = Math.round(h * 60) % 1440; CL.textContent = `${String((m / 60) | 0).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
  const name = () => { const p = city().place; CN.textContent = `${p.name}, a ${p.kind.toLowerCase()}`; };

  const play = (on) => {
    playing = on; B.classList.toggle("playing", on); BK.hidden = !on; V.toggleAttribute("aria-hidden", !on); V.setAttribute("aria-hidden", String(!on)); F.tabIndex = on ? 0 : -1; $(".day").inert = on; tour(!on); const C = city();
    if (on) { clearTimeout(timer); C.colour("warm"); C.signals(0); C.billboard(""); C.weather(""); C.speed(1); if (C.indoors) C.leave(); F.contentWindow.focus(); } else { at = -1; C.speed(1); scroll(); $("[data-play]").focus({ preventScroll: true }); }
  };
  document.querySelectorAll("[data-play]").forEach((b) => (b.onclick = () => (ready ? play(true) : (location.href = "../sites/little-city/")))); BK.onclick = () => play(false);
  $("form").onsubmit = (e) => { e.preventDefault(); if (!ready) return; const d = new FormData(e.target); CN.textContent = "Building it now"; setTimeout(() => { city().fresh(d.get("s"), d.get("l")); setTimeout(() => { city().finish(); city().time(+SEC[at].dataset.t / 24); name(); }, 300); }, 60); };

  addEventListener("scroll", () => { raf ||= requestAnimationFrame(scroll); }, { passive: true }); addEventListener("resize", () => { measure(); scroll(); });
  measure(); scroll(); document.fonts?.ready.then(() => { measure(); scroll(); });
  /* wait for the first city, then finish building it and fade it in over the picture */
  const t0 = Date.now(), wait = setInterval(() => { const c = F.contentDocument?.querySelector(".app-root canvas"); if (city() && c?.dataset.live) { clearInterval(wait); ready = true; tour(true); city().finish(); name(); at = -1; scroll(); setTimeout(() => V.classList.add("on"), 900); } else if (Date.now() - t0 > 45000) { clearInterval(wait); CN.textContent = "This browser can't run the live city"; } }, 200);
})();
