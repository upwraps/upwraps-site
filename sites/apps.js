/* upwraps/sites — every app lives here.
   To add one: give it a slug, name, desc, cat and a run(root, preview) function,
   then add a folder site/<slug>/ with a copy of any app's index.html.
   run() draws into root; preview=true is the small live tile on the hub.
   It returns a stop() function. */
window.APPS = (() => {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));

  // canvas that fills root, keeps up with resizes
  function canvas(root, scale = 1, onResize) {
    const c = document.createElement("canvas");
    c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    root.append(c);
    const ctx = c.getContext("2d");
    const st = { c, ctx, w: 0, h: 0 };
    let lastW = 0, lastH = 0;
    const fit = (notify = true) => {
      const r = root.getBoundingClientRect();
      const d = Math.min(devicePixelRatio || 1, 2) * scale;
      const w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
      if (w === lastW && h === lastH && notify !== "force") return;
      lastW = st.w = c.width = w; lastH = st.h = c.height = h; st.d = d;
      notify && onResize && onResize(st);
    };
    fit(false);                                   // size now
    if (onResize) queueMicrotask(() => onResize(st)); // tell the app once its own setup has run
    const ro = new ResizeObserver(() => fit()); ro.observe(root);
    st.stop = () => ro.disconnect();
    return st;
  }
  // animation loop with stop
  function loop(fn) {
    let id, on = true;
    const tick = (t) => { if (!on) return; fn(t); id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick);
    return () => { on = false; cancelAnimationFrame(id); };
  }
  // settings for full apps: a round button under the back arrow opens them, and anything the app has to say sits beside it
  function bar(root, html, open) {
    const t = document.createElement("div"), b = document.createElement("div"), g = document.createElement("button");
    t.className = "app-tools"; b.className = "app-bar"; b.innerHTML = html; b.id = "set" + Math.random().toString(36).slice(2, 8);
    const show = (v) => { b.classList.toggle("open", v); g.setAttribute("aria-expanded", v); g.title = v ? "Close settings" : "Settings"; g.setAttribute("aria-label", g.title); };
    if (b.querySelector("button, input, select")) {
      g.type = "button"; g.className = "app-set"; g.setAttribute("aria-controls", b.id);
      g.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg>';
      g.onclick = () => { show(!b.classList.contains("open")); g.blur(); }; b.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); show(false); g.focus(); } });
      show(!!open); t.append(g);
    } else show(false);
    root.append(t, b);
    queueMicrotask(() => { const i = b.querySelector(".inf") || (t.firstChild ? null : b.firstElementChild); if (i) { i.classList.add("inf"); t.append(i); const q = b.querySelector.bind(b); b.querySelector = (x) => q(x) || (x === ".inf" ? i : null); } });
    return b;
  }
  const pos = (e, el, st) => { const r = el.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * st.w, ((e.clientY - r.top) / r.height) * st.h]; };

  /* ---------------- Fractals ---------------- */
  function fractals(root, preview) {
    let cx = -0.5, cy = 0, zoom = 1, kind = "mandelbrot", job = 0;
    const st = canvas(root, preview ? 0.35 : 0.6, () => draw());
    const pal = (i, max) => {
      if (i >= max) return [0, 0, 0];
      const t = i / max;
      return [9 * (1 - t) * t * t * t * 255, 15 * (1 - t) * (1 - t) * t * t * 255, 8.5 * (1 - t) * (1 - t) * (1 - t) * t * 255].map((v) => Math.min(255, v + 18));
    };
    function draw() {
      const my = ++job, { w, h, ctx } = st;
      const img = ctx.createImageData(w, h), D = img.data;
      const max = Math.floor(90 + Math.log2(zoom + 1) * 28), scale = 3 / (zoom * Math.min(w, h));
      let row = 0;
      const step = () => {
        if (my !== job) return;
        const end = Math.min(h, row + 24);
        for (; row < end; row++) for (let x = 0; x < w; x++) {
          let a = cx + (x - w / 2) * scale, b = cy + (row - h / 2) * scale, zr = a, zi = b, i = 0;
          if (kind === "julia") { a = -0.8; b = 0.156; }
          if (kind === "mandelbrot" || kind === "julia") { zr = kind === "julia" ? zr : 0; zi = kind === "julia" ? zi : 0; }
          for (; i < max; i++) {
            if (kind === "ship") { zr = Math.abs(zr); zi = Math.abs(zi); }
            const t = zr * zr - zi * zi + a; zi = (kind === "tricorn" ? -2 : 2) * zr * zi + b; zr = t;
            if (zr * zr + zi * zi > 4) break;
          }
          const [r, g, bl] = pal(i, max), k = (row * w + x) * 4;
          D[k] = r; D[k + 1] = g; D[k + 2] = bl; D[k + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
        if (row < h) requestAnimationFrame(step);
      };
      step();
    }
    if (preview) {
      cx = -0.743643887; cy = 0.131825904;
      const iv = setInterval(() => { zoom = zoom > 4000 ? 1 : zoom * 1.6; draw(); }, 900);
      return () => { clearInterval(iv); job++; st.stop(); };
    }
    const b = bar(root, `<select>${["mandelbrot", "julia", "ship", "tricorn"].map((k) => `<option value="${k}">${{ mandelbrot: "Mandelbrot", julia: "Julia", ship: "Burning Ship", tricorn: "Tricorn" }[k]}</option>`).join("")}</select><button data-r>Reset</button><span>click to zoom in · right-click to zoom out</span>`);
    b.querySelector("select").onchange = (e) => { kind = e.target.value; cx = kind === "mandelbrot" ? -0.5 : kind === "ship" ? -0.4 : 0; cy = kind === "ship" ? -0.5 : 0; zoom = 1; draw(); };
    b.querySelector("[data-r]").onclick = () => { cx = kind === "mandelbrot" ? -0.5 : 0; cy = 0; zoom = 1; draw(); };
    const zoomAt = (e, f) => { e.preventDefault(); const [x, y] = pos(e, st.c, st); const s = 3 / (zoom * Math.min(st.w, st.h)); cx += (x - st.w / 2) * s; cy += (y - st.h / 2) * s; zoom *= f; draw(); };
    st.c.onclick = (e) => zoomAt(e, 3);
    st.c.oncontextmenu = (e) => zoomAt(e, 1 / 3);
    return () => { job++; st.stop(); };
  }

  /* ---------------- Falling sand ---------------- */

  /* ---------------- Murmuration (flocking) ---------------- */

  /* ---------------- Slime mould (physarum) ---------------- */

  /* ---------------- Game of Life ---------------- */
  function life(root, preview) {
    const CS = preview ? 6 : 10;
    let W, H, g, n2, run = true, speed = preview ? 4 : 3;
    const st = canvas(root, 1, (s) => { W = Math.ceil(s.w / (CS * s.d)); H = Math.ceil(s.h / (CS * s.d)); g = new Uint8Array(W * H).map(() => (Math.random() < 0.22 ? 1 : 0)); n2 = new Uint8Array(W * H); });
    const step = () => {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let n = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) n += g[((y + dy + H) % H) * W + ((x + dx + W) % W)];
        const k = y * W + x; n2[k] = n === 3 || (n === 2 && g[k]) ? 1 : 0;
      }
      [g, n2] = [n2, g];
    };
    if (!preview) {
      const b = bar(root, `<button data-p>Pause</button><button data-s>Step</button><button data-r>Random</button><button data-c>Clear</button><span>click cells to toggle</span>`);
      b.onclick = (e) => { const t = e.target.closest("button"); if (!t) return;
        if (t.dataset.p !== undefined) { run = !run; t.textContent = run ? "Pause" : "Play"; }
        if (t.dataset.s !== undefined) step();
        if (t.dataset.r !== undefined) g = g.map(() => (Math.random() < 0.22 ? 1 : 0));
        if (t.dataset.c !== undefined) g.fill(0); };
      st.c.onpointerdown = (e) => { const r = st.c.getBoundingClientRect(); const x = Math.floor(((e.clientX - r.left) / r.width) * W), y = Math.floor(((e.clientY - r.top) / r.height) * H); g[y * W + x] ^= 1; };
    }
    let f = 0;
    const stop = loop(() => {
      if (run && ++f % speed === 0) step();
      const { ctx, w, h, d } = st, cs = CS * d;
      ctx.fillStyle = "#050505"; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#4ade80";
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y * W + x]) ctx.fillRect(x * cs + 1, y * cs + 1, cs - 2, cs - 2);
    });
    return () => { stop(); st.stop(); };
  }

  /* ---------------- Snake ---------------- */
  function snake(root, preview) {
    const G = 22;
    let s, dir, food, score, dead, best = +(localStorage.getItem("snake-best") || 0), acc = 0, last = 0;
    const reset = () => { s = [[10, 11], [9, 11], [8, 11]]; dir = [1, 0]; score = 0; dead = false; place(); };
    const place = () => { do food = [Math.floor(rnd(G)), Math.floor(rnd(G))]; while (s.some((p) => p[0] === food[0] && p[1] === food[1])); };
    reset();
    const st = canvas(root);
    let queue = [];
    const key = (e) => { const m = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] }[e.key]; if (m) { e.preventDefault(); if (dead) reset(); queue.push(m); } };
    if (!preview) addEventListener("keydown", key);
    const tick = () => {
      if (preview) { // tiny autopilot
        const [hx, hy] = s[0]; const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter((d) => !(d[0] === -dir[0] && d[1] === -dir[1])).filter((d) => !s.some((p) => p[0] === (hx + d[0] + G) % G && p[1] === (hy + d[1] + G) % G));
        opts.sort((a, b) => Math.hypot(hx + a[0] - food[0], hy + a[1] - food[1]) - Math.hypot(hx + b[0] - food[0], hy + b[1] - food[1])); if (opts[0]) dir = opts[0];
      } else { const n = queue.shift(); if (n && !(n[0] === -dir[0] && n[1] === -dir[1])) dir = n; }
      const h = [(s[0][0] + dir[0] + G) % G, (s[0][1] + dir[1] + G) % G];
      if (s.some((p) => p[0] === h[0] && p[1] === h[1])) { dead = true; if (preview) reset(); return; }
      s.unshift(h);
      if (h[0] === food[0] && h[1] === food[1]) { score++; if (score > best) { best = score; localStorage.setItem("snake-best", best); } place(); } else s.pop();
    };
    const stop = loop((t) => {
      if (!dead) { acc += t - (last || t); last = t; const ms = Math.max(55, 120 - score * 2); while (acc > ms) { acc -= ms; tick(); } } else last = t;
      const { ctx, w, h, d } = st, cs = Math.floor(Math.min(w, h) / G), ox = (w - cs * G) / 2, oy = (h - cs * G) / 2;
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#0c0c0c"; ctx.fillRect(ox, oy, cs * G, cs * G);
      ctx.fillStyle = "#f43f5e"; ctx.fillRect(ox + food[0] * cs + 2, oy + food[1] * cs + 2, cs - 4, cs - 4);
      s.forEach((p, i) => { ctx.fillStyle = i ? "#22c55e" : "#86efac"; ctx.fillRect(ox + p[0] * cs + 1, oy + p[1] * cs + 1, cs - 2, cs - 2); });
      ctx.fillStyle = "#fff"; ctx.font = `700 ${14 * d}px Inter, sans-serif`; ctx.fillText(`${score}  ·  best ${best}`, ox + 8 * d, oy + 20 * d);
      if (dead) { ctx.textAlign = "center"; ctx.font = `800 ${28 * d}px Inter, sans-serif`; ctx.fillText("game over", w / 2, h / 2); ctx.font = `500 ${13 * d}px Inter, sans-serif`; ctx.fillText("press an arrow key", w / 2, h / 2 + 24 * d); ctx.textAlign = "left"; }
    });
    return () => { stop(); st.stop(); removeEventListener("keydown", key); };
  }

  /* ---------------- Pong ---------------- */
  function pong(root, preview) {
    const st = canvas(root);
    let L = 0.5, R = 0.5, bx = 0.5, by = 0.5, vx = 0.006, vy = 0.004, sl = 0, sr = 0, ty = 0.5;
    if (!preview) st.c.onpointermove = (e) => { const r = st.c.getBoundingClientRect(); ty = (e.clientY - r.top) / r.height; };
    const keys = {};
    const kd = (e) => (keys[e.key] = e.type === "keydown");
    if (!preview) { addEventListener("keydown", kd); addEventListener("keyup", kd); }
    const stop = loop(() => {
      const { ctx, w, h, d } = st, ph = 0.18;
      if (keys.w || keys.ArrowUp) ty -= 0.02; if (keys.s || keys.ArrowDown) ty += 0.02; ty = clamp(ty, 0, 1);
      L += ((preview ? by + Math.sin(bx * 9) * 0.05 : ty) - L) * (preview ? 0.08 : 0.3);
      R += (by - R) * 0.075;
      bx += vx; by += vy;
      if (by < 0.02 || by > 0.98) vy = -vy;
      if (bx < 0.04 && Math.abs(by - L) < ph / 2) { vx = Math.abs(vx) * 1.04; vy += (by - L) * 0.05; }
      if (bx > 0.96 && Math.abs(by - R) < ph / 2) { vx = -Math.abs(vx) * 1.04; vy += (by - R) * 0.05; }
      if (bx < 0 || bx > 1) { bx < 0 ? sr++ : sl++; bx = 0.5; by = 0.5; vx = (bx < 0 ? 1 : -1) * 0.006 * (Math.random() < 0.5 ? 1 : -1); vy = rnd(-0.005, 0.005); }
      vx = clamp(vx, -0.02, 0.02);
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#222"; for (let y = 0; y < h; y += 20 * d) ctx.fillRect(w / 2 - d, y, 2 * d, 10 * d);
      ctx.fillStyle = "#fff";
      ctx.fillRect(w * 0.02, (L - ph / 2) * h, 8 * d, ph * h); ctx.fillRect(w * 0.98 - 8 * d, (R - ph / 2) * h, 8 * d, ph * h);
      ctx.fillRect(bx * w - 5 * d, by * h - 5 * d, 10 * d, 10 * d);
      ctx.font = `800 ${32 * d}px Inter, sans-serif`; ctx.textAlign = "center"; ctx.fillText(sl, w * 0.4, 50 * d); ctx.fillText(sr, w * 0.6, 50 * d); ctx.textAlign = "left";
    });
    return () => { stop(); st.stop(); removeEventListener("keydown", kd); removeEventListener("keyup", kd); };
  }

  /* ---------------- Night sky (warp starfield) ---------------- */

  /* ---------------- Type Lab (neon text) ---------------- */
  function neon(root, preview) {
    root.insertAdjacentHTML("beforeend", `<div class="neon-wrap"><div class="neon" contenteditable="${!preview}" spellcheck="false">${preview ? "Neon" : "type here"}</div></div>`);
    const el = root.querySelector(".neon");
    if (!preview) {
      const b = bar(root, `<input type="color" value="#ff3ea5"><select><option>neon</option><option>outline</option><option>chrome</option><option>glitch</option></select><button data-f>Flicker</button>`);
      const col = b.querySelector("input"), sel = b.querySelector("select");
      const apply = () => { el.style.setProperty("--c", col.value); el.dataset.s = sel.value; };
      col.oninput = apply; sel.onchange = apply; apply();
      b.querySelector("[data-f]").onclick = (e) => { el.classList.toggle("flick"); e.target.classList.toggle("on"); };
      el.classList.add("flick");
    } else { el.style.setProperty("--c", "#ff3ea5"); el.dataset.s = "neon"; el.classList.add("flick"); }
    return () => {};
  }

  /* ---------------- Stopwatch / timer ---------------- */
  function timer(root, preview) {
    root.insertAdjacentHTML("beforeend", `<div class="clock"><div class="clock-t">00:00.00</div>${preview ? "" : `<div class="clock-b"><button data-go>Start</button><button data-lap>Lap</button><button data-rs>Reset</button></div><ol class="laps"></ol>`}</div>`);
    const out = root.querySelector(".clock-t");
    let start = preview ? performance.now() : 0, acc = 0, running = preview;
    const fmt = (ms) => { const m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60, c = Math.floor(ms / 10) % 100; return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(c).padStart(2, "0")}`; };
    const now = () => acc + (running ? performance.now() - start : 0);
    if (!preview) {
      const go = root.querySelector("[data-go]"), laps = root.querySelector(".laps");
      go.onclick = () => { if (running) { acc = now(); running = false; go.textContent = "Start"; } else { start = performance.now(); running = true; go.textContent = "Stop"; } };
      root.querySelector("[data-lap]").onclick = () => running && laps.insertAdjacentHTML("afterbegin", `<li>${fmt(now())}</li>`);
      root.querySelector("[data-rs]").onclick = () => { acc = 0; start = performance.now(); laps.innerHTML = ""; };
    }
    const stop = loop(() => (out.textContent = fmt(now())));
    return stop;
  }

  /* ---------------- Password generator ---------------- */
  function password(root, preview) {
    const sets = { a: "abcdefghijkmnopqrstuvwxyz", A: "ABCDEFGHJKLMNPQRSTUVWXYZ", n: "23456789", s: "!@#$%^&*-_=+?" };
    const gen = (len, use) => { const pool = Object.keys(sets).filter((k) => use[k]).map((k) => sets[k]).join("") || sets.a; const r = new Uint32Array(len); crypto.getRandomValues(r); return [...r].map((x) => pool[x % pool.length]).join(""); };
    if (preview) { root.insertAdjacentHTML("beforeend", '<div class="pw"><code class="pw-out"></code></div>'); const out = root.querySelector(".pw-out"), iv = setInterval(() => (out.textContent = gen(14, { a: 1, A: 1, n: 1, s: 1 })), 140); return () => clearInterval(iv); }
    root.insertAdjacentHTML("beforeend", `<div class="center scroll"><div class="tool pwt"><div class="res"><code class="pw-out" aria-live="polite"></code><div class="meter"><i></i></div><div class="msg"></div></div><div class="btns"><button class="btn main" data-g>New password</button><button class="btn" data-c>Copy</button></div><label>Length <output>20</output><input type="range" min="8" max="64" value="20"></label><div class="pw-opts">${[["a", "Lowercase"], ["A", "Uppercase"], ["n", "Numbers"], ["s", "Symbols"]].map(([k, l]) => `<label class="chk"><input type="checkbox" data-k="${k}" checked> ${l}</label>`).join("")}</div></div></div>`);
    const $ = (s) => root.querySelector(s), out = $(".pw-out"), len = $("input[type=range]"), C = { a: "#fff", A: "#fff", n: "#38bdf8", s: "#fb7185" };
    let now = "";
    const make = () => {
      const use = {}; root.querySelectorAll("[data-k]").forEach((c) => (use[c.dataset.k] = c.checked)); if (!Object.values(use).some(Boolean)) { $('[data-k="a"]').checked = use.a = true; }
      now = gen(+len.value, use); $("output").textContent = len.value;
      out.replaceChildren(...[...now].map((ch) => { const i = document.createElement("i"); i.textContent = ch; i.style.color = C[Object.keys(sets).find((k) => sets[k].includes(ch))]; return i; }));
      const bits = Math.round(now.length * Math.log2(Object.keys(sets).filter((k) => use[k]).reduce((n, k) => n + sets[k].length, 0))), g = bits < 50 ? ["Weak", "#fb5a72"] : bits < 75 ? ["Fine for most sites", "#facc15"] : bits < 100 ? ["Strong", "#4ade80"] : ["Very strong", "#4ade80"];
      $(".meter i").style.cssText = `width:${Math.min(100, bits / 1.28)}%;background:${g[1]}`; $(".msg").textContent = `${g[0]}, ${bits} bits`;
    };
    root.querySelector(".pwt").oninput = make; $("[data-g]").onclick = make;
    $("[data-c]").onclick = (e) => navigator.clipboard?.writeText(now).then(() => { e.target.textContent = "Copied"; setTimeout(() => (e.target.textContent = "Copy"), 1200); });
    make();
    return () => {};
  }

  /* ---------------- Synth ---------------- */
  function synth(root, preview) {
    if (preview) {
      const st = canvas(root); let t = 0;
      const stop = loop(() => { t += 0.04; const { ctx, w, h, d } = st; ctx.fillStyle = "#07060a"; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = "#c084fc"; ctx.lineWidth = 2.5 * d; ctx.beginPath(); for (let x = 0; x < w; x += 3) { const y = h / 2 + Math.sin(x * 0.02 + t * 3) * h * 0.18 + Math.sin(x * 0.051 - t * 2) * h * 0.08; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); });
      return () => { stop(); st.stop(); };
    }
    const KEYS = "awsedftgyhujkolp;", notes = [];
    for (let i = 0; i < 17; i++) notes.push({ k: KEYS[i], f: 261.63 * Math.pow(2, i / 12), black: [1, 3, 6, 8, 10, 13, 15].includes(i) });
    root.insertAdjacentHTML("beforeend", `<div class="keys">${notes.map((n, i) => `<button class="key ${n.black ? "black" : ""}" data-i="${i}"><small>${n.k}</small></button>`).join("")}</div>`);
    const b = bar(root, `<select><option>sawtooth</option><option>square</option><option>triangle</option><option>sine</option></select><span>play with the mouse or keys A–;</span>`);
    let ac; const live = {};
    const on = (i) => { ac = ac || new AudioContext(); if (live[i]) return; const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = b.querySelector("select").value; o.frequency.value = notes[i].f; f.frequency.value = 2400; g.gain.setValueAtTime(0, ac.currentTime); g.gain.linearRampToValueAtTime(0.18, ac.currentTime + 0.01); o.connect(f).connect(g).connect(ac.destination); o.start(); live[i] = { o, g }; root.querySelector(`[data-i="${i}"]`).classList.add("on"); };
    const off = (i) => { const n = live[i]; if (!n) return; n.g.gain.linearRampToValueAtTime(0, ac.currentTime + 0.25); n.o.stop(ac.currentTime + 0.3); delete live[i]; root.querySelector(`[data-i="${i}"]`).classList.remove("on"); };
    root.querySelectorAll(".key").forEach((k) => { k.onpointerdown = () => on(+k.dataset.i); k.onpointerup = k.onpointerleave = () => off(+k.dataset.i); });
    const kd = (e) => { const i = KEYS.indexOf(e.key.toLowerCase()); if (i < 0 || e.repeat) return; e.type === "keydown" ? on(i) : off(i); };
    addEventListener("keydown", kd); addEventListener("keyup", kd);
    return () => { removeEventListener("keydown", kd); removeEventListener("keyup", kd); ac?.close(); };
  }

  window.APP_HELPERS = { canvas, loop, bar, pos, rnd, clamp };

  return {
    fractals: { name: "Fractals", desc: "Mandelbrot, Julia, Burning Ship and Tricorn", cat: "Maths", run: fractals },
    neon: { name: "Type Lab", desc: "Neon, chrome and glitch text", cat: "Utilities", run: neon },
    life: { name: "Life", desc: "Conway's Game of Life", cat: "Maths", run: life },
    snake: { name: "Snake", desc: "The classic, with a high score", cat: "Games", run: snake },
    pong: { name: "Pong", desc: "You against the computer", cat: "Games", run: pong },
    synth: { name: "Synth", desc: "Play a synth with your keyboard", cat: "Sound", run: synth },
    timer: { name: "Stopwatch", desc: "Stopwatch with laps", cat: "Utilities", run: timer },
    password: { name: "Passwords", desc: "Strong random passwords", cat: "Utilities", run: password },
  };
})();
