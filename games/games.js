/* the games page: a scroll-driven walk through Shoot For Monsters, and one shift at the TVA desk */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  $("[data-discord]").href = SITE.socials.discord;

  /* ---------- the walk ---------- */
  const W = [
    ["dead-acres", "Dead Acres", "A farm nobody came back to."],
    ["hollow-graves", "Hollow Graves", "Someone left the gates open."],
    ["night-plains", "Night Plains", "Dry grass, ruins and a dead ranch."],
    ["rotwater-swamp", "Rotwater Swamp", "Stilt shacks, and boats nobody came back for."],
    ["silent-carnival", "Silent Carnival", "A fairground that closed between one night and the next."],
    ["frozen-reach", "Frozen Reach", "An expedition that never came home."],
    ["drowned-cove", "Drowned Cove", "A harbour the tide took and never gave back."],
    ["bone-desert", "Bone Desert", "Tombs opened from the inside."],
    ["the-manor", "The Manor", "The house has spread out over its own grounds."],
  ];
  const walk = $(".walk"), view = $(".walk-v"), ring = $(".walk-r"), head = $(".walk-h"), word = $(".walk-w"), wb = $("b", word), ws = $("span", word);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const imgs = W.map(([f], i) => { const m = new Image(); m.alt = ""; m.decoding = "async"; m.dataset.src = `img/${f}.webp`; m.style.zIndex = i; if (!i) m.src = m.dataset.src; $(".walk-l").append(m); return m; });
  walk.style.height = `${W.length * 85}vh`;
  let shown = -1, cur = -1, vw = 0, vh = 0, len = 1, busy = false, goal = 0, now = -1, last = 0;
  const size = () => { vw = view.clientWidth; vh = view.clientHeight; len = Math.max(1, walk.offsetHeight - vh); cur = -1; kick(); };
  const load = (i) => { const m = imgs[i]; if (m && !m.getAttribute("src")) m.src = m.dataset.src; };
  const draw = (t) => {
    const i = Math.min(W.length - 1, Math.floor(t)), f = t - i;
    if (i !== cur) { cur = i; load(i); load(i + 1); load(i + 2); imgs.forEach((m, j) => { m.style.visibility = j === i || j === i + 1 ? "visible" : "hidden"; }); }
    // the canyon's far end sits a little below the middle of every picture
    const ih = Math.max(vh, vw * 623 / 1096), cx = vw / 2, cy = vh / 2 + ih * 0.035;
    const open = clamp((f - 0.42) / 0.58), big = Math.hypot(Math.max(cx, vw - cx), Math.max(cy, vh - cy)) + 8;
    const r = open * open * (3 - 2 * open) * big, zoom = calm.matches ? 1 : 1 + f * 0.7;
    const a = imgs[i], b = imgs[i + 1];
    a.style.transformOrigin = `${cx}px ${cy}px`; a.style.transform = `scale(${zoom.toFixed(4)})`; a.style.clipPath = "none";
    if (b) {
      const z = calm.matches ? 1 : 1.5 - 0.5 * open;
      b.style.visibility = open > 0 ? "visible" : "hidden";
      b.style.transformOrigin = `${cx}px ${cy}px`; b.style.transform = `scale(${z.toFixed(4)})`; b.style.clipPath = `circle(${(r / z).toFixed(1)}px at ${cx}px ${cy}px)`;
    }
    const d = Math.round(r) * 2;
    ring.style.width = ring.style.height = `${d}px`; ring.style.transform = `translate(${(cx - d / 2).toFixed(1)}px, ${(cy - d / 2).toFixed(1)}px)`;
    ring.style.opacity = b && open > 0 ? clamp((1 - open) * 4) : 0;
    head.style.opacity = clamp(1 - t * 3.2); head.style.visibility = t > 0.32 ? "hidden" : "visible"; head.style.transform = `translateY(${-t * 60}px)`;
    // the name changes while the scope is half open
    const w = f > 0.72 && b ? i + 1 : i;
    if (w !== shown) { shown = w; wb.textContent = W[w][1]; ws.textContent = W[w][2]; }
    word.style.opacity = Math.min(clamp((t - 0.72) * 6), b ? clamp(Math.abs(f - 0.72) * 9) : 1);
  };
  const loop = (ts) => {
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016; last = ts;
    goal = clamp((scrollY - walk.offsetTop) / len) * (W.length - 1);
    now = now < 0 || calm.matches ? goal : now + (goal - now) * (1 - Math.exp(-dt * 11));
    if (Math.abs(goal - now) < 0.0006) now = goal;
    draw(now);
    if (now !== goal) requestAnimationFrame(loop); else { busy = false; last = 0; }
  };
  function kick() { if (!busy) { busy = true; requestAnimationFrame(loop); } }
  addEventListener("scroll", () => { if (scrollY < walk.offsetTop + walk.offsetHeight + vh || now !== goal) kick(); }, { passive: true });
  new ResizeObserver(size).observe(view); size();

  /* ---------- one shift at the desk ---------- */
  const desk = $("#desk"), say = $(".tick span", desk), tick = $(".tick", desk), over = $(".over", desk), rules = $("#rules");
  const pick = (a) => a[Math.random() * a.length | 0], mix = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const FIRST = ["Hazel", "Otto", "Wilma", "Clem", "Dottie", "Ansel", "Ruth", "Barnaby", "Ivy", "Mort", "Edith", "Gus"], LAST = ["Pike", "Larkin", "Bloom", "Quill", "Marsh", "Tibbs", "Crane", "Holloway", "Sprig", "Dunmore"];
  const LINE = ["I'm just passing through.", "Is this going to take long?", "I've been here before. Or will be.", "Nice desk.", "They said it was this line.", "I have done nothing wrong. Yet."];
  const SAFE = ["Keys and a bus ticket", "A sandwich, half eaten", "Reading glasses", "A pocket watch, stopped", "Two mints and some string", "Nothing"], BAD = ["Reset Charge", "Stolen time pad", "Time stick"];
  const GOOD = ["Tidy as a pocket watch.", "The timeline thanks you.", "Right on the dot.", "Lovely work."], OOPS = ["Hm. Let's hope nobody noticed.", "That'll come back later.", "Oh dear. Moving on."];
  let cases = [], at = 0, wrong = [], seen = {}, raf = 0;
  const make = (kind) => { const n = `${pick(FIRST)} ${pick(LAST)}`; return { kind, name: n, id: `TL-${1000 + (Math.random() * 9000 | 0)}-${kind === "rogue" ? pick([..."DEKRXZ"]) : pick([..."ABC"])}`, year: 1890 + (Math.random() * 160 | 0), item: kind === "smuggler" ? pick(BAD) : pick(SAFE), line: pick(LINE) }; };
  const right = { fine: "ok", smuggler: "con", rogue: "pr", synth: "pr" };
  const out = (k) => $(`[data-o="${k}"]`, desk);
  const talk = (s, bad) => { say.textContent = s; tick.classList.toggle("oops", !!bad); };
  function next() {
    cancelAnimationFrame(raf); seen = {};
    const c = cases[at]; $(".d-shift", desk).textContent = `Person ${at + 1} of 5`; $(".f-say", desk).textContent = `"The name's ${c.name}. ${c.line}"`;
    ["file", "aura", "bag"].forEach((k) => { out(k).textContent = ""; });
    $$("[data-t]", desk).forEach((b) => (b.disabled = false));
  }
  function start() { cases = mix(["fine", "smuggler", "rogue", "synth", pick(["fine", "smuggler", "rogue", "synth", "fine"])]).map(make); at = 0; wrong = []; over.hidden = true; talk("Check the papers, the aura and the pockets, then decide."); next(); }
  function aura(flat) {
    const c = document.createElement("canvas"), g = c.getContext("2d"); c.setAttribute("role", "img"); c.setAttribute("aria-label", flat ? "A flat line" : "A line that keeps moving"); out("aura").replaceChildren(c);
    const d = Math.min(2, devicePixelRatio), w = c.width = Math.max(100, c.clientWidth * d), h = c.height = 60 * d, p = Math.random() * 9;
    const f = (ms) => {
      const t = ms / 1000; g.clearRect(0, 0, w, h); g.lineWidth = 2 * d; g.strokeStyle = flat ? "#ff7a4d" : "#9fe870"; g.beginPath();
      for (let x = 0; x <= w; x += 3) { const u = x / w * 9, y = flat ? 0 : (Math.sin(u * 2 + t * 3 + p) * .5 + Math.sin(u * 5.3 - t * 4) * .3 + Math.sin(u * 11 + t * 7) * .14) * h * .4; g.lineTo(x, h / 2 + y); }
      g.stroke(); if (!calm.matches && !flat && c.isConnected) raf = requestAnimationFrame(f);
    }; f(0); if (!calm.matches && !flat) raf = requestAnimationFrame(f);
  }
  $$("[data-t]", desk).forEach((b) => b.addEventListener("click", () => {
    const k = b.dataset.t, c = cases[at]; if (seen[k]) return; seen[k] = 1; b.disabled = true;
    if (k === "file") out(k).textContent = `${c.name}, born ${c.year}\nTimeline ID ${c.id}`; else if (k === "bag") out(k).textContent = c.item; else aura(c.kind === "synth");
  }));
  $$("[data-v]", desk).forEach((b) => b.addEventListener("click", () => {
    const c = cases[at], v = b.dataset.v, ok = right[c.kind] === v;
    if (!ok) wrong.push(v === "pr" ? `${c.name} was innocent. The elevator locks until you override two terminals.` : c.kind === "synth" ? `${c.name} was a synth. It's in the hallway now.` : c.kind === "smuggler" && c.item === "Reset Charge" ? `${c.name} walked in with a Reset Charge. You have 45 seconds of floor left.` : c.kind === "smuggler" ? `${c.name} kept a ${c.item.toLowerCase()}. Your pay is cut.` : c.kind === "rogue" ? `${c.name} came from a rogue branch. The halls get darker.` : `You took something from ${c.name} that wasn't contraband. Your pay is cut.`);
    talk(pick(ok ? GOOD : OOPS), !ok);
    if (++at < 5) return next();
    cancelAnimationFrame(raf); $("h3", over).textContent = wrong.length ? `${wrong.length} mistake${wrong.length > 1 ? "s" : ""}. The lights go out.` : "Perfect shift. Walk out calmly.";
    $("ul", over).replaceChildren(...(wrong.length ? wrong : ["Nothing follows you to the elevator, and there's a bonus in your pay."]).map((s) => { const li = document.createElement("li"); li.textContent = s; return li; }));
    over.hidden = false; $("h3", over).focus({ preventScroll: true });
  }));
  $(".again", desk).onclick = () => { start(); $("[data-t]", desk).focus({ preventScroll: true }); };
  $(".d-rules", desk).onclick = (e) => { const on = rules.classList.toggle("on"); e.currentTarget.setAttribute("aria-expanded", on); };
  start();
})();
