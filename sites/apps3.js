/* upwraps/sites — batch 3: more chaos, maths, utilities, sound and games */
Object.assign(window.APPS, (() => {
  const { canvas, loop, bar, pos, rnd, clamp } = window.APP_HELPERS;
  const html = (root, h) => { root.insertAdjacentHTML("beforeend", h); return root.lastElementChild; };
  const font = (d, w = 700, s = 14) => `${w} ${s * d}px Inter, sans-serif`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let AC; const audio = () => (AC ||= new AudioContext());
  const beep = (f, t = 0.08, type = "sine", vol = 0.2, when = 0) => { const ac = audio(), o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + when; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(0.0001, s + t); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + t + 0.02); };

  /* ================= CHAOS ================= */


  function langton(root, preview) {
    let W, H, g, ants, img;
    const CS = preview ? 3 : 4;
    const st = canvas(root, 1 / CS, (s) => { W = s.w; H = s.h; g = new Uint8Array(W * H); img = s.ctx.createImageData(W, H); ants = [{ x: W >> 1, y: H >> 1, d: 0 }]; });
    if (!preview) { st.c.onpointerdown = (e) => { const [x, y] = pos(e, st.c, st); ants.push({ x: x | 0, y: y | 0, d: (rnd(4)) | 0 }); }; bar(root, "<span>click to add another ant</span>"); }
    const stop = loop(() => {
      for (let s = 0; s < (preview ? 60 : 150); s++) for (const a of ants) { const k = a.y * W + a.x; a.d = (a.d + (g[k] ? 3 : 1)) % 4; g[k] ^= 1; a.x = (a.x + [0, 1, 0, -1][a.d] + W) % W; a.y = (a.y + [-1, 0, 1, 0][a.d] + H) % H; }
      const D = img.data; for (let k = 0; k < W * H; k++) { const v = g[k]; D[k * 4] = v ? 250 : 8; D[k * 4 + 1] = v ? 204 : 8; D[k * 4 + 2] = v ? 21 : 12; D[k * 4 + 3] = 255; }
      st.ctx.putImageData(img, 0, 0); st.ctx.fillStyle = "#f43f5e"; ants.forEach((a) => st.ctx.fillRect(a.x - 1, a.y - 1, 3, 3));
    });
    return () => { stop(); st.stop(); };
  }

  function harmonograph(root, preview) {
    const st = canvas(root);
    let P, t = 0;
    const seed = () => { P = Array.from({ length: 4 }, (_, i) => ({ f: 2 + Math.round(rnd(3)) + rnd(-0.01, 0.01), p: rnd(7), a: 1, d: rnd(0.0008, 0.002) })); t = 0; st.ctx.fillStyle = "#000"; st.ctx.fillRect(0, 0, st.w, st.h); };
    seed();
    if (!preview) bar(root, "<button>New drawing</button><span>two pendulums swinging a pen</span>").querySelector("button").onclick = seed;
    const stop = loop(() => {
      const { ctx, w, h, d } = st, s = Math.min(w, h) * 0.22;
      const at = (t) => [w / 2 + s * (Math.sin(t * P[0].f + P[0].p) * Math.exp(-P[0].d * t) + Math.sin(t * P[1].f + P[1].p) * Math.exp(-P[1].d * t)), h / 2 + s * (Math.sin(t * P[2].f + P[2].p) * Math.exp(-P[2].d * t) + Math.sin(t * P[3].f + P[3].p) * Math.exp(-P[3].d * t))];
      ctx.lineWidth = 1 * d; ctx.beginPath(); ctx.moveTo(...at(t));
      for (let i = 0; i < 40; i++) { t += 0.02; ctx.lineTo(...at(t)); }
      ctx.strokeStyle = `hsla(${(t * 2) % 360},80%,65%,.6)`; ctx.stroke();
      if (t > 1600) seed();
    });
    return () => { stop(); st.stop(); };
  }


  function rain(root, preview) {
    const st = canvas(root);
    const CH = "アイウエオカキクケコサシスセソ0123456789ABCDEF<>/{}*+";
    let cols = [];
    const stop = loop(() => {
      const { ctx, w, h, d } = st, fs = 16 * d, n = Math.ceil(w / fs);
      while (cols.length < n) cols.push(rnd(-40, 0));
      ctx.fillStyle = "rgba(0,0,0,.08)"; ctx.fillRect(0, 0, w, h);
      ctx.font = `${fs}px "Geist Mono", monospace`;
      for (let i = 0; i < n; i++) { const y = cols[i] * fs; ctx.fillStyle = rnd() < 0.05 ? "#e8fff0" : "#22c55e"; ctx.fillText(CH[(rnd(CH.length)) | 0], i * fs, y); if (y > h && rnd() > 0.975) cols[i] = 0; cols[i] += 0.5; }
    });
    return () => { stop(); st.stop(); };
  }

  /* ================= MATHS ================= */
  function epicycles(root, preview) {
    const st = canvas(root);
    // sample a heart curve, take its Fourier series, redraw it with spinning circles
    const N = 200, pts = Array.from({ length: N }, (_, i) => { const t = (i / N) * Math.PI * 2; return [16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; });
    const X = []; for (let k = 0; k < N; k++) { let re = 0, im = 0; pts.forEach(([x, y], n) => { const p = (2 * Math.PI * k * n) / N; re += x * Math.cos(p) + y * Math.sin(p); im += y * Math.cos(p) - x * Math.sin(p); }); X.push({ f: k > N / 2 ? k - N : k, a: Math.hypot(re, im) / N, p: Math.atan2(im, re) }); }
    X.sort((a, b) => b.a - a.a);
    let t = 0, path = [], terms = preview ? 40 : 80;
    if (!preview) { const b = bar(root, `<span>circles</span><input type="range" min="2" max="200" value="80">`); b.querySelector("input").oninput = (e) => { terms = +e.target.value; path = []; }; }
    const stop = loop(() => {
      const { ctx, w, h, d } = st, s = Math.min(w, h) / 40;
      ctx.fillStyle = "#050508"; ctx.fillRect(0, 0, w, h);
      let x = w / 2, y = h / 2;
      ctx.lineWidth = 1 * d;
      for (let i = 0; i < Math.min(terms, X.length); i++) { const { f, a, p } = X[i], px = x, py = y; x += a * s * Math.cos(f * t + p); y += a * s * Math.sin(f * t + p); ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.beginPath(); ctx.arc(px, py, a * s, 0, 7); ctx.stroke(); ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke(); }
      path.push([x, y]); if (path.length > N) path.shift();
      ctx.strokeStyle = "#f472b6"; ctx.lineWidth = 2.5 * d; ctx.beginPath(); path.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.stroke();
      t += (Math.PI * 2) / N;
    });
    return () => { stop(); st.stop(); };
  }

  function ulam(root, preview) {
    const st = canvas(root);
    const isP = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
    let n = 1, x = 0, y = 0, dir = 0, len = 1, stepIn = 0, turns = 0, cs = preview ? 3 : 4;
    const reset = () => { n = 1; x = y = dir = stepIn = turns = 0; len = 1; st.ctx.fillStyle = "#000"; st.ctx.fillRect(0, 0, st.w, st.h); };
    reset();
    const stop = loop(() => {
      const { ctx, w, h, d } = st, c = cs * d;
      for (let i = 0; i < (preview ? 300 : 900); i++) {
        if (isP(n)) { ctx.fillStyle = `hsl(${190 + (n % 120)},90%,65%)`; ctx.fillRect(w / 2 + x * c, h / 2 + y * c, c * 0.9, c * 0.9); }
        n++; x += [1, 0, -1, 0][dir]; y += [0, -1, 0, 1][dir];
        if (++stepIn === len) { stepIn = 0; dir = (dir + 1) % 4; if (++turns % 2 === 0) len++; }
      }
      if (len * c > Math.max(w, h) * 1.05) reset();
    });
    if (!preview) bar(root, "<span>primes on a spiral of whole numbers: they line up on diagonals</span>");
    return () => { stop(); st.stop(); };
  }

  function grapher(root, preview) {
    const st = canvas(root);
    let fns = ["sin(x)*3", "x^2/4-2", "2*cos(x/2)"], t = 0;
    const COLS = ["#38bdf8", "#f472b6", "#facc15"];
    const compile = (s) => { try { const js = s.replace(/\^/g, "**").replace(/\b(sin|cos|tan|sqrt|abs|log|exp|floor|PI)\b/g, "Math.$1"); return new Function("x", "t", `return ${js}`); } catch { return null; } };
    if (!preview) { const b = bar(root, fns.map((f, i) => `<input data-i="${i}" value="${esc(f)}" style="width:150px;border-color:${COLS[i]}">`).join("") + "<span>use x, and t for time</span>"); b.oninput = (e) => { const i = +e.target.dataset.i; fns[i] = e.target.value; }; }
    const stop = loop(() => {
      t += 0.016; const { ctx, w, h, d } = st, sc = Math.min(w, h) / 16;
      ctx.fillStyle = "#07090d"; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(255,255,255,.06)"; ctx.lineWidth = 1; for (let gx = w / 2 % sc; gx < w; gx += sc) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); } for (let gy = h / 2 % sc; gy < h; gy += sc) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }
      ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke();
      fns.forEach((s, i) => { const f = compile(s); if (!f) return; ctx.strokeStyle = COLS[i]; ctx.lineWidth = 2.5 * d; ctx.beginPath(); let pen = false; for (let px = 0; px <= w; px += 2) { const x = (px - w / 2) / sc; let y; try { y = f(x, preview ? t : t); } catch { y = NaN; } const py = h / 2 - y * sc; if (!isFinite(py) || Math.abs(py) > h * 3) { pen = false; continue; } pen ? ctx.lineTo(px, py) : ctx.moveTo(px, py); pen = true; } ctx.stroke(); });
      if (preview) fns = ["sin(x+t)*3", "x^2/4-2+sin(t)", "2*cos(x/2-t)"];
    });
    return () => { stop(); st.stop(); };
  }

  function maze(root, preview) {
    const st = canvas(root, 1, () => C && setup()); let C, R, walls, stack, seen, sol, auto, cs, ox, oy, me, trail, t0, won, hold = 0, size = 1; const SZ = [15, 25, 41];
    const setup = () => { const n = preview ? 13 : SZ[size], top = preview ? 0 : 20 * st.d, bot = preview ? 0 : 96 * st.d, H = st.h - top - bot; cs = Math.min(H / n, st.w / n); C = Math.max(6, Math.floor((st.w * 0.96) / cs)); R = Math.max(6, Math.floor(H / cs)); ox = (st.w - C * cs) / 2; oy = top + (H - R * cs) / 2; walls = Array.from({ length: C * R }, () => [1, 1, 1, 1]); seen = new Uint8Array(C * R); stack = [0]; seen[0] = 1; sol = null; auto = preview; me = { k: 0, x: 0, y: 0 }; trail = [0]; won = 0; t0 = 0; };
    const nb = (k) => { const x = k % C, y = (k / C) | 0, r = []; if (y > 0) r.push([k - C, 0, 2]); if (x < C - 1) r.push([k + 1, 1, 3]); if (y < R - 1) r.push([k + C, 2, 0]); if (x > 0) r.push([k - 1, 3, 1]); return r; };
    const solve = () => { const prev = new Map([[me.k, -1]]), q = [me.k]; for (const k of q) { if (k === C * R - 1) break; for (const [n, a] of nb(k)) if (!walls[k][a] && !prev.has(n)) { prev.set(n, k); q.push(n); } } const o = []; for (let k = C * R - 1; k >= 0; k = prev.get(k)) o.push(k); return o.reverse().slice(1); };
    const inf = preview ? null : bar(root, '<button data-n>New maze</button><select aria-label="Size"><option>Small</option><option selected>Medium</option><option>Large</option></select><button data-s>Show me the way</button><span class="inf">Arrow keys, or drag from the dot</span>'), say = (t) => inf && (inf.querySelector(".inf").textContent = t);
    const go = (d) => { if (stack.length || won) return false; const q = nb(me.k).find(([, a]) => a === d); if (!q || walls[me.k][d]) return false; t0 ||= performance.now(); me.k = q[0]; if (trail.at(-2) === me.k) trail.pop(); else trail.push(me.k); if (me.k === C * R - 1) { won = performance.now(); say(auto ? "That's the way out" : `Out in ${((won - t0) / 1000).toFixed(1)} seconds`); } return true; };
    const key = (e) => { const d = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 }[e.code]; if (d === undefined || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; e.preventDefault(); if (!auto) go(d); };
    if (!preview) { addEventListener("keydown", key); inf.querySelector("[data-n]").onclick = () => { setup(); say("Arrow keys, or drag from the dot"); }; inf.querySelector("select").onchange = (e) => { size = e.target.selectedIndex; setup(); e.target.blur(); }; inf.querySelector("[data-s]").onclick = () => { if (!stack.length && !won) { auto = true; sol = null; } }; st.c.style.touchAction = "none"; let on = false; const to = (e) => { const b = st.c.getBoundingClientRect(), x = Math.floor(((e.clientX - b.left) * st.d - ox) / cs), y = Math.floor(((e.clientY - b.top) * st.d - oy) / cs); for (let i = 0; i < 60; i++) { const dx = x - (me.k % C), dy = y - ((me.k / C) | 0); if (!dx && !dy) return; const a = dx > 0 ? 1 : 3, v = dy > 0 ? 2 : 0; if (!((Math.abs(dx) >= Math.abs(dy) ? dx && go(a) : dy && go(v)) || (Math.abs(dx) >= Math.abs(dy) ? dy && go(v) : dx && go(a)))) return; } }; st.c.onpointerdown = (e) => { on = !auto; st.c.setPointerCapture(e.pointerId); if (on) to(e); }; st.c.onpointermove = (e) => on && to(e); st.c.onpointerup = () => (on = false); }
    setup();
    const stop = loop((t) => {
      const { ctx, w, h, d } = st; if (!w) return;
      for (let s = 0; s < (preview ? 3 : Math.ceil((C * R) / 70)) && stack.length; s++) { const k = stack.at(-1), o = nb(k).filter(([n]) => !seen[n]); if (!o.length) { stack.pop(); s -= 0.7; continue; } const [n, a, b] = o[rnd(o.length) | 0]; walls[k][a] = 0; walls[n][b] = 0; seen[n] = 1; stack.push(n); }
      if (!stack.length && auto && !won) { sol ||= solve(); for (let q = 0; q < (preview ? 1 : 2) && sol.length; q++) { const n = sol.shift(), x = nb(me.k).find(([m]) => m === n); x && go(x[1]); } }
      if (won && preview && ++hold > 70) { hold = 0; setup(); }
      const X = (k) => ox + ((k % C) + 0.5) * cs, Y = (k) => oy + (((k / C) | 0) + 0.5) * cs; me.x += (me.k % C - me.x) * 0.4; me.y += (((me.k / C) | 0) - me.y) * 0.4;
      ctx.clearRect(0, 0, w, h); ctx.fillStyle = "#0b0b11"; ctx.beginPath(); ctx.roundRect(ox - 8 * d, oy - 8 * d, C * cs + 16 * d, R * cs + 16 * d, 14 * d); ctx.fill();
      const gx = X(C * R - 1), gy = Y(C * R - 1), pu = 1 + 0.12 * Math.sin(t / 260); let g = ctx.createRadialGradient(gx, gy, 0, gx, gy, cs * 3.2); g.addColorStop(0, "rgba(74,222,128,.42)"); g.addColorStop(1, "rgba(74,222,128,0)"); ctx.fillStyle = g; ctx.fillRect(ox, oy, C * cs, R * cs);
      g = ctx.createRadialGradient(ox + (me.x + 0.5) * cs, oy + (me.y + 0.5) * cs, 0, ox + (me.x + 0.5) * cs, oy + (me.y + 0.5) * cs, cs * 5); g.addColorStop(0, "rgba(251,90,114,.30)"); g.addColorStop(1, "rgba(251,90,114,0)"); ctx.fillStyle = g; ctx.fillRect(ox, oy, C * cs, R * cs);
      ctx.lineCap = ctx.lineJoin = "round"; ctx.strokeStyle = "#fb5a72"; ctx.globalAlpha = 0.75; ctx.lineWidth = cs * 0.2; ctx.beginPath(); trail.forEach((k, i) => ctx[i ? "lineTo" : "moveTo"](X(k), Y(k))); ctx.stroke(); ctx.globalAlpha = 1;
      for (const [off, col] of [[Math.max(1.5 * d, cs * 0.09), "#050508"], [0, "#c9c9dc"]]) { ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.6 * d, cs * 0.11); ctx.beginPath(); for (let k = 0; k < C * R; k++) { const wl = walls[k], x = ox + (k % C) * cs, y = oy + ((k / C) | 0) * cs + off; if (!seen[k]) continue; if (wl[1]) { ctx.moveTo(x + cs, y); ctx.lineTo(x + cs, y + cs); } if (wl[2]) { ctx.moveTo(x, y + cs); ctx.lineTo(x + cs, y + cs); } if (wl[0]) { ctx.moveTo(x, y); ctx.lineTo(x + cs, y); } if (wl[3]) { ctx.moveTo(x, y); ctx.lineTo(x, y + cs); } } ctx.stroke(); }
      ctx.fillStyle = "#4ade80"; ctx.beginPath(); ctx.arc(gx, gy, cs * 0.24 * pu, 0, 7); ctx.fill(); const k = stack.at(-1), mx = k !== undefined ? X(k) : ox + (me.x + 0.5) * cs, my = k !== undefined ? Y(k) : oy + (me.y + 0.5) * cs; g = ctx.createRadialGradient(mx - cs * 0.1, my - cs * 0.12, 0, mx, my, cs * 0.32); g.addColorStop(0, "#fff"); g.addColorStop(0.45, "#fb7f92"); g.addColorStop(1, "#e11d48"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(mx, my, cs * 0.3, 0, 7); ctx.fill();
    });
    return () => { stop(); st.stop(); removeEventListener("keydown", key); };
  }

  /* ================= UTILITIES ================= */
  const toolBox = (root, inner) => html(root, `<div class="center"><div class="tool">${inner}</div></div>`);

  function units(root) {
    const U = { Length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, "µm": 1e-6, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254, "nautical mi": 1852, "light year": 9.4607304725808e15 }, Mass: { kg: 1, g: 0.001, mg: 1e-6, lb: 0.45359237, oz: 0.028349523125, stone: 6.35029318, t: 1000 }, Volume: { l: 1, ml: 0.001, "m³": 1000, "US gal": 3.785411784, "UK gal": 4.54609, qt: 0.946352946, "UK pint": 0.56826125, cup: 0.2365882365, "fl oz": 0.0295735296, tbsp: 0.01478676478, tsp: 0.00492892159 }, Speed: { "m/s": 1, "km/h": 1 / 3.6, mph: 0.44704, knot: 1852 / 3600, "ft/s": 0.3048 }, Time: { s: 1, ms: 0.001, min: 60, h: 3600, day: 86400, week: 604800, year: 31557600 }, Temperature: { "°C": 0, "°F": 0, K: 0 }, Area: { "m²": 1, "km²": 1e6, "cm²": 1e-4, "ft²": 0.09290304, "mi²": 2589988.110336, acre: 4046.8564224, hectare: 1e4 }, Energy: { J: 1, kJ: 1000, cal: 4.184, kcal: 4184, kWh: 3.6e6, BTU: 1055.05585262 }, Pressure: { Pa: 1, kPa: 1000, bar: 1e5, psi: 6894.757293168, atm: 101325, mmHg: 133.322387415 }, Angle: { "°": 1, rad: 180 / Math.PI, turn: 360, gradian: 0.9 } };
    const START = { Length: ["km", "mi"], Mass: ["kg", "lb"], Volume: ["l", "US gal"], Speed: ["km/h", "mph"], Time: ["h", "min"], Temperature: ["°C", "°F"], Area: ["m²", "ft²"], Energy: ["kcal", "kJ"], Pressure: ["bar", "psi"], Angle: ["°", "rad"] };
    const box = toolBox(root, `<label>Kind<select class="k">${Object.keys(U).map((k) => `<option>${k}</option>`).join("")}</select></label><div class="uc"><label>Amount<input class="v" type="number" step="any" value="1"></label><label>From<select class="a"></select></label><button class="btn uc-s" aria-label="Swap the units" title="Swap the units"><svg viewBox="0 0 24 24"><path d="M4 9h15l-4-4M20 15H5l4 4"/></svg></button><label>To<select class="b"></select></label></div><div class="res"><div class="big-out"></div><div class="msg"></div><div class="rows"></div></div>`);
    const $ = (s) => box.querySelector(s), show = (n) => (n !== 0 && (Math.abs(n) >= 1e12 || Math.abs(n) < 1e-6) ? n.toExponential(5).replace(/\.?0+e/, "e") : (+n.toPrecision(9)).toLocaleString("en", { maximumFractionDigits: 10 }));
    const fill = () => { const k = $(".k").value; $(".a").innerHTML = $(".b").innerHTML = Object.keys(U[k]).map((x) => `<option>${x}</option>`).join(""); [$(".a").value, $(".b").value] = START[k]; calc(); };
    const temp = (v, a, b) => { const c = a === "°C" ? v : a === "°F" ? (v - 32) * 5 / 9 : v - 273.15; return b === "°C" ? c : b === "°F" ? c * 9 / 5 + 32 : c + 273.15; };
    const calc = () => { const k = $(".k").value, v = +$(".v").value, a = $(".a").value, b = $(".b").value, to = (x, u) => (k === "Temperature" ? temp(x, a, u) : (x * U[k][a]) / U[k][u]); $(".big-out").textContent = `${show(to(v, b))} ${b}`; $(".msg").textContent = k === "Temperature" ? `${show(v)} ${a} is the same as` : `1 ${a} = ${show(to(1, b))} ${b}`; if (k === "Temperature") $(".msg").textContent = `${show(v)} ${a} in every unit`; $(".rows").innerHTML = Object.keys(U[k]).filter((u) => u !== a && u !== b).map((u) => `<button class="rw" title="Copy"><span>${u}</span><b>${show(to(v, u))}</b></button>`).join(""); };
    box.oninput = (e) => (e.target.classList.contains("k") ? fill() : calc());
    box.onclick = (e) => { if (e.target.closest(".uc-s")) { const a = $(".a").value; $(".a").value = $(".b").value; $(".b").value = a; calc(); } const r = e.target.closest(".rw"); if (r) { navigator.clipboard?.writeText(r.lastElementChild.textContent); r.classList.add("ok"); setTimeout(() => r.classList.remove("ok"), 600); } };
    fill(); return () => {};
  }

  function bases(root) {
    const box = toolBox(root, `<label>Decimal<input data-b="10" value="2026"></label><label>Binary<input data-b="2"></label><label>Hexadecimal<input data-b="16"></label><label>Octal<input data-b="8"></label><label>Base 36<input data-b="36"></label><div class="msg"></div>`);
    const ins = [...box.querySelectorAll("input")];
    const set = (src) => { let n; try { n = BigInt(src.dataset.b === "10" ? src.value || "0" : (src.dataset.b === "16" ? "0x" : src.dataset.b === "2" ? "0b" : src.dataset.b === "8" ? "0o" : "") + (src.value || "0")); } catch { if (src.dataset.b === "36") n = [...src.value.toLowerCase()].reduce((a, c) => a * 36n + BigInt(parseInt(c, 36)), 0n); } if (n === undefined || n === null) { box.querySelector(".msg").textContent = "Not a valid number"; return; } box.querySelector(".msg").textContent = ""; ins.forEach((i) => i !== src && (i.value = n.toString(+i.dataset.b).toUpperCase())); };
    box.oninput = (e) => set(e.target); set(ins[0]); return () => {};
  }

  function colors(root) {
    const box = toolBox(root, `<div class="sw" style="height:140px;border-radius:14px;border:1px solid rgba(255,255,255,.1)"></div><div class="row2"><label>Pick<input type="color" value="#7c3aed" style="height:46px;padding:4px"></label><label>HEX<input class="hex"></label></div><div class="out"></div><div class="pal" style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px"></div>`);
    const $ = (s) => box.querySelector(s);
    const toRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const toHsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0; if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [Math.round(h), Math.round(s * 100), Math.round(l * 100)]; };
    const show = (hex) => { if (!/^#[0-9a-f]{6}$/i.test(hex)) return; const rgb = toRgb(hex), [h, s, l] = toHsl(rgb); $(".sw").style.background = hex; $("input[type=color]").value = hex; $(".hex").value = hex; $(".out").textContent = `rgb(${rgb.join(", ")})\nhsl(${h}, ${s}%, ${l}%)`; $(".pal").innerHTML = [-40, -20, 0, 20, 40].map((dl) => `hsl(${h},${s}%,${clamp(l + dl, 5, 95)}%)`).concat([0, 30, 150, 180, 210].map((dh) => `hsl(${(h + dh) % 360},${s}%,${l}%)`)).map((c) => `<button class="btn" title="${c}" style="height:44px;background:${c};border:0"></button>`).join(""); };
    box.oninput = (e) => show(e.target.type === "color" ? e.target.value : e.target.value.trim());
    show("#7c3aed"); return () => {};
  }

  function jsonFmt(root) {
    const box = toolBox(root, `<label>JSON<textarea class="in">{"name":"upwraps","projects":["Dihrill","Tern","Stratus"],"live":true,"apps":51}</textarea></label><div style="display:flex;gap:8px"><button class="btn main" data-a="pretty">Format</button><button class="btn" data-a="min">Minify</button><button class="btn" data-a="sort">Sort keys</button></div><div class="out"></div>`);
    const sortK = (v) => Array.isArray(v) ? v.map(sortK) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortK(v[k])])) : v;
    const run = (a = "pretty") => { const o = box.querySelector(".out"); try { let v = JSON.parse(box.querySelector(".in").value); if (a === "sort") v = sortK(v); o.textContent = JSON.stringify(v, null, a === "min" ? 0 : 2); o.style.color = ""; } catch (e) { o.textContent = e.message; o.style.color = "#f87171"; } };
    box.onclick = (e) => e.target.dataset.a && run(e.target.dataset.a); run(); return () => {};
  }

  function encoder(root) {
    const box = toolBox(root, `<label>Text<textarea class="in">upwraps · ünïcödé ✓</textarea></label><label>Mode<select class="m"><option>Base64 encode</option><option>Base64 decode</option><option>URL encode</option><option>URL decode</option><option>HTML escape</option><option>Hex</option><option>Binary</option></select></label><div class="out"></div>`);
    const run = () => { const v = box.querySelector(".in").value, m = box.querySelector(".m").value, o = box.querySelector(".out"); try { const bytes = new TextEncoder().encode(v); o.textContent = m === "Base64 encode" ? btoa(String.fromCharCode(...bytes)) : m === "Base64 decode" ? new TextDecoder().decode(Uint8Array.from(atob(v.trim()), (c) => c.charCodeAt(0))) : m === "URL encode" ? encodeURIComponent(v) : m === "URL decode" ? decodeURIComponent(v) : m === "HTML escape" ? esc(v) : m === "Hex" ? [...bytes].map((b) => b.toString(16).padStart(2, "0")).join(" ") : [...bytes].map((b) => b.toString(2).padStart(8, "0")).join(" "); o.style.color = ""; } catch (e) { o.textContent = "Can't decode that: " + e.message; o.style.color = "#f87171"; } };
    box.oninput = run; run(); return () => {};
  }

  function textStats(root) {
    const box = toolBox(root, `<label>Your text<textarea class="in" style="min-height:200px;font-family:Inter,sans-serif;font-size:15px">Paste or type anything here. It counts words, characters, sentences and reading time as you go.</textarea></label><div class="out"></div><div style="display:flex;gap:8px;flex-wrap:wrap">${["UPPER", "lower", "Title Case", "Sentence case", "Reverse"].map((l) => `<button class="btn" data-c="${l}">${l}</button>`).join("")}</div>`);
    const ta = box.querySelector(".in");
    const run = () => { const v = ta.value, words = v.match(/\S+/g) || [], sent = v.split(/[.!?]+\s/).filter((s) => s.trim()).length; const top = Object.entries(words.reduce((m, w) => { w = w.toLowerCase().replace(/[^\p{L}\p{N}']/gu, ""); if (w.length > 3) m[w] = (m[w] || 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 5); box.querySelector(".out").textContent = `${words.length} words · ${v.length} characters · ${v.replace(/\s/g, "").length} without spaces\n${sent} sentences · ${v.split(/\n\s*\n/).filter((s) => s.trim()).length} paragraphs · ${Math.max(1, Math.round(words.length / 230))} min read\nmost used: ${top.map(([w, n]) => `${w} (${n})`).join(", ") || "-"}`; };
    box.onclick = (e) => { const c = e.target.dataset.c; if (!c) return; const v = ta.value; ta.value = c === "UPPER" ? v.toUpperCase() : c === "lower" ? v.toLowerCase() : c === "Title Case" ? v.toLowerCase().replace(/\b\p{L}/gu, (m) => m.toUpperCase()) : c === "Sentence case" ? v.toLowerCase().replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()) : [...v].reverse().join(""); run(); };
    ta.oninput = run; run(); return () => {};
  }

  function contrast(root) {
    const box = toolBox(root, `<div class="pv" style="padding:30px;border-radius:14px;font-size:22px;font-weight:700;text-align:center">The quick brown fox<br><small style="font-size:14px;font-weight:500">small text needs more contrast</small></div><div class="row2"><label>Text<input type="color" class="fg" value="#e5e7eb" style="height:46px;padding:4px"></label><label>Background<input type="color" class="bg" value="#4c1d95" style="height:46px;padding:4px"></label></div><div class="out big-out"></div><div class="msg"></div>`);
    const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    const run = () => { const f = box.querySelector(".fg").value, b = box.querySelector(".bg").value, a = lum(f), c = lum(b), r = (Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05); const pv = box.querySelector(".pv"); pv.style.color = f; pv.style.background = b; box.querySelector(".out").textContent = r.toFixed(2) + " : 1"; box.querySelector(".msg").textContent = `AA normal ${r >= 4.5 ? "✓" : "✗"}   AA large ${r >= 3 ? "✓" : "✗"}   AAA normal ${r >= 7 ? "✓" : "✗"}   AAA large ${r >= 4.5 ? "✓" : "✗"}`; };
    box.oninput = run; run(); return () => {};
  }

  function uuid(root) {
    const box = toolBox(root, `<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn main" data-a="uuid">UUID v4</button><button class="btn" data-a="nano">Short ID</button><button class="btn" data-a="hex">Hex token</button><button class="btn" data-a="ts">Timestamps</button></div><div class="out" style="min-height:180px"></div><div class="msg">click a line to copy it</div>`);
    const out = box.querySelector(".out");
    const gen = { uuid: () => crypto.randomUUID(), nano: () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_-"[b & 63]).join(""), hex: () => Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, "0")).join("") };
    const run = (a) => { if (a === "ts") { const d = new Date(); out.innerHTML = [`unix ${Math.floor(d / 1000)}`, `ms ${+d}`, d.toISOString(), d.toUTCString(), d.toLocaleString()].map((l) => `<div style="cursor:pointer">${esc(l)}</div>`).join(""); return; } out.innerHTML = Array.from({ length: 6 }, gen[a]).map((l) => `<div style="cursor:pointer">${l}</div>`).join(""); };
    box.onclick = (e) => { if (e.target.dataset.a) run(e.target.dataset.a); else if (e.target.parentElement === out) { navigator.clipboard?.writeText(e.target.textContent.replace(/^(unix|ms) /, "")); box.querySelector(".msg").textContent = "copied: " + e.target.textContent; } };
    run("uuid"); return () => {};
  }

  /* ================= SOUND ================= */
  function metronome(root, preview) {
    let bpm = 100, beats = 4, on = false, n = 0, timer, nextT = 0;
    const box = html(root, `<div class="center"><div class="dots" style="display:flex;gap:14px"></div><div class="big-out"><span class="b">100</span> <small style="font-size:18px;color:#888">bpm</small></div>${preview ? "" : `<input type="range" min="30" max="240" value="100" style="width:min(420px,80%)"><div style="display:flex;gap:8px"><button class="btn main" data-a="go">Start</button><button class="btn" data-a="tap">Tap tempo</button><select class="btn"><option>4</option><option>3</option><option>2</option><option>6</option></select></div>`}</div>`);
    const dots = box.querySelector(".dots");
    const draw = (hit) => (dots.innerHTML = Array.from({ length: beats }, (_, i) => `<span style="width:26px;height:26px;border-radius:50%;background:${i === hit ? (i ? "#fff" : "#f43f5e") : "#222"};transition:background .08s"></span>`).join(""));
    const sched = () => { const ac = audio(); while (nextT < ac.currentTime + 0.1) { const i = n % beats, at = nextT - ac.currentTime; beep(i ? 1000 : 1600, 0.05, "square", 0.15, Math.max(0, at)); setTimeout(() => draw(i), Math.max(0, at * 1000)); n++; nextT += 60 / bpm; } };
    draw(-1);
    if (preview) { const iv = setInterval(() => draw(n++ % beats), 600); return () => clearInterval(iv); }
    const taps = [];
    box.oninput = (e) => { if (e.target.type === "range") { bpm = +e.target.value; box.querySelector(".b").textContent = bpm; } else { beats = +e.target.value; draw(-1); } };
    box.onclick = (e) => { const a = e.target.dataset.a; if (a === "go") { on = !on; e.target.textContent = on ? "Stop" : "Start"; if (on) { n = 0; nextT = audio().currentTime + 0.05; timer = setInterval(sched, 25); } else clearInterval(timer); } if (a === "tap") { const t = performance.now(); taps.push(t); while (taps.length > 5) taps.shift(); if (taps.length > 1) { bpm = Math.round(60000 / ((taps.at(-1) - taps[0]) / (taps.length - 1))); bpm = clamp(bpm, 30, 240); box.querySelector(".b").textContent = bpm; box.querySelector("input").value = bpm; } } };
    return () => clearInterval(timer);
  }

  function drums(root, preview) {
    const ROWS = ["Kick", "Snare", "Hat", "Clap", "Tom", "Bell"], S = 16;
    const g = ROWS.map((_, r) => Array.from({ length: S }, (_, i) => (r === 0 && i % 4 === 0) || (r === 1 && i % 8 === 4) || (r === 2 && i % 2 === 0)));
    let step = -1, on = false, timer, bpm = 112;
    const box = html(root, `<div class="center"><div class="grid" style="display:grid;grid-template-columns:auto repeat(16,1fr);gap:4px;width:min(900px,100%)"></div>${preview ? "" : `<div style="display:flex;gap:8px;align-items:center"><button class="btn main" data-a="go">Play</button><button class="btn" data-a="clear">Clear</button><input type="range" min="60" max="180" value="112"><span class="msg">112 bpm</span></div>`}</div>`);
    const grid = box.querySelector(".grid");
    const draw = () => (grid.innerHTML = ROWS.map((n, r) => `<span style="font-size:12px;color:#999;padding-right:6px;align-self:center">${preview ? "" : n}</span>` + g[r].map((v, i) => `<button data-r="${r}" data-i="${i}" style="aspect-ratio:1;border:0;border-radius:6px;background:${v ? `hsl(${r * 55},80%,60%)` : i % 4 ? "#161616" : "#222"};outline:${i === step ? "2px solid #fff" : "none"}"></button>`).join("")).join(""));
    const hit = (r) => { const ac = audio(), t = ac.currentTime;
      if (r === 0) { const o = ac.createOscillator(), gg = ac.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15); gg.gain.setValueAtTime(0.9, t); gg.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(gg).connect(ac.destination); o.start(t); o.stop(t + 0.3); return; }
      if (r === 4) return beep(140, 0.25, "sine", 0.5); if (r === 5) return beep(1320, 0.4, "triangle", 0.15);
      const len = r === 2 ? 0.05 : 0.18, buf = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** (r === 3 ? 4 : 2);
      const src = ac.createBufferSource(), f = ac.createBiquadFilter(), gg = ac.createGain(); src.buffer = buf; f.type = r === 2 ? "highpass" : "bandpass"; f.frequency.value = r === 2 ? 7000 : r === 3 ? 1500 : 1800; gg.gain.value = r === 2 ? 0.25 : 0.6; src.connect(f).connect(gg).connect(ac.destination); src.start(t); };
    const tick = () => { step = (step + 1) % S; if (!preview) g.forEach((row, r) => row[step] && hit(r)); draw(); };
    draw();
    if (preview) { const iv = setInterval(tick, 140); return () => clearInterval(iv); }
    grid.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; const r = +b.dataset.r, i = +b.dataset.i; g[r][i] = !g[r][i]; if (g[r][i]) hit(r); draw(); };
    const restart = () => { clearInterval(timer); if (on) timer = setInterval(tick, 60000 / bpm / 4); };
    box.onclick = (e) => { const a = e.target.dataset.a; if (a === "go") { on = !on; e.target.textContent = on ? "Stop" : "Play"; restart(); } if (a === "clear") { g.forEach((r) => r.fill(false)); draw(); } };
    box.oninput = (e) => { bpm = +e.target.value; box.querySelector(".msg").textContent = bpm + " bpm"; restart(); };
    return () => clearInterval(timer);
  }

  function tone(root, preview) {
    let osc, gain, an, raf;
    const box = html(root, `<div class="center"><canvas style="width:min(700px,100%);height:180px;border-radius:14px;background:#070707"></canvas><div class="big-out"><span class="f">440</span> <small style="font-size:18px;color:#888">Hz</small></div>${preview ? "" : `<input type="range" min="0" max="1000" value="${Math.round(Math.log(440 / 20) / Math.log(1000) * 1000)}" style="width:min(520px,85%)"><div style="display:flex;gap:8px"><button class="btn main" data-a="go">Play</button><select class="btn w"><option>sine</option><option>square</option><option>sawtooth</option><option>triangle</option></select></div>`}</div>`);
    const cv = box.querySelector("canvas"), ctx = cv.getContext("2d");
    let f = 440, ph = 0;
    const draw = () => { cv.width = cv.clientWidth * 2; cv.height = 360; ctx.fillStyle = "#070707"; ctx.fillRect(0, 0, cv.width, cv.height); ctx.strokeStyle = "#4ade80"; ctx.lineWidth = 3; ctx.beginPath(); const type = box.querySelector(".w")?.value || "sine"; for (let x = 0; x < cv.width; x++) { const t = (x / cv.width) * Math.min(12, f / 60) * Math.PI * 2 + ph, s = Math.sin(t); const y = type === "square" ? Math.sign(s) : type === "sawtooth" ? ((t / Math.PI) % 2) - 1 : type === "triangle" ? Math.asin(s) / (Math.PI / 2) : s; x ? ctx.lineTo(x, 180 - y * 130) : ctx.moveTo(x, 180 - y * 130); } ctx.stroke(); ph += 0.05; raf = requestAnimationFrame(draw); };
    draw();
    if (!preview) {
      box.oninput = (e) => { if (e.target.type === "range") f = Math.round(20 * 1000 ** (e.target.value / 1000)); box.querySelector(".f").textContent = f; if (osc) { osc.frequency.setTargetAtTime(f, audio().currentTime, 0.02); osc.type = box.querySelector(".w").value; } };
      box.onclick = (e) => { if (e.target.dataset.a !== "go") return; if (osc) { gain.gain.setTargetAtTime(0, audio().currentTime, 0.03); osc.stop(audio().currentTime + 0.2); osc = null; e.target.textContent = "Play"; return; } const ac = audio(); osc = ac.createOscillator(); gain = ac.createGain(); osc.type = box.querySelector(".w").value; osc.frequency.value = f; gain.gain.value = 0; gain.gain.setTargetAtTime(0.15, ac.currentTime, 0.03); osc.connect(gain).connect(ac.destination); osc.start(); e.target.textContent = "Stop"; };
    }
    return () => { cancelAnimationFrame(raf); if (osc) osc.stop(); };
  }

  /* ================= GAMES ================= */
  function reaction(root, preview) {
    let state = "idle", t0 = 0, timer, best = +(localStorage.getItem("rx-best") || 0);
    const box = html(root, `<div class="center rx" style="cursor:pointer;transition:background .1s"><div class="big-out">Click to start</div><div class="msg">${best ? `best ${best} ms` : "how fast are you?"}</div></div>`);
    const big = box.querySelector(".big-out"), msg = box.querySelector(".msg");
    const set = (s, bg, t) => { state = s; box.style.background = bg; big.textContent = t; };
    const go = () => { set("wait", "#7f1d1d", "Wait for green…"); timer = setTimeout(() => { set("now", "#15803d", "CLICK!"); t0 = performance.now(); }, rnd(1200, 3500)); };
    if (preview) { const iv = setInterval(() => (state === "now" ? set("idle", "#000", "312 ms") : state === "wait" ? (set("now", "#15803d", "CLICK!")) : set("wait", "#7f1d1d", "Wait for green…")), 900); return () => clearInterval(iv); }
    box.onpointerdown = () => { if (state === "idle" || state === "done") go(); else if (state === "wait") { clearTimeout(timer); set("done", "#000", "Too soon!"); } else if (state === "now") { const ms = Math.round(performance.now() - t0); if (!best || ms < best) { best = ms; localStorage.setItem("rx-best", ms); } set("done", "#000", `${ms} ms`); msg.textContent = `best ${best} ms · click to go again`; } };
    return () => clearTimeout(timer);
  }

  function simon(root, preview) {
    const C = ["#22c55e", "#ef4444", "#facc15", "#3b82f6"], F = [329.6, 261.6, 220, 164.8];
    let seq = [], inp = 0, busy = true, best = 0;
    const box = html(root, `<div class="center"><div class="board" style="grid-template-columns:repeat(2,${preview ? 60 : 140}px);gap:10px"></div><div class="msg">${preview ? "" : "Click to start"}</div></div>`);
    const board = box.querySelector(".board"), msg = box.querySelector(".msg");
    board.innerHTML = C.map((c, i) => `<button data-i="${i}" style="aspect-ratio:1;border-radius:${["100% 12px 12px 12px", "12px 100% 12px 12px", "12px 12px 12px 100%", "12px 12px 100% 12px"][i]};background:${c};opacity:.35;transition:opacity .12s"></button>`).join("");
    const flash = (i, ms = 350) => { const b = board.children[i]; b.style.opacity = 1; if (!preview) beep(F[i], ms / 1000, "triangle", 0.2); setTimeout(() => (b.style.opacity = 0.35), ms); };
    const play = () => { busy = true; inp = 0; seq.forEach((v, k) => setTimeout(() => flash(v), 600 * k + 400)); setTimeout(() => (busy = false), 600 * seq.length + 400); };
    const next = () => { seq.push((rnd(4)) | 0); msg.textContent = `round ${seq.length}${best ? ` · best ${best}` : ""}`; play(); };
    if (preview) { const iv = setInterval(() => flash((rnd(4)) | 0, 300), 500); return () => clearInterval(iv); }
    msg.onclick = board.onclick = (e) => { const b = e.target.closest("button"); if (!seq.length) return next(); if (!b || busy) return; const i = +b.dataset.i; flash(i, 200); if (i !== seq[inp]) { best = Math.max(best, seq.length - 1); msg.textContent = `Wrong! You reached round ${seq.length}. Click to retry.`; seq = []; return; } if (++inp === seq.length) setTimeout(next, 500); };
    box.querySelector(".center")?.addEventListener("click", () => {});
    return () => {};
  }

  function whack(root, preview) {
    let score = 0, timeLeft = 30, up = -1, timer, clock, playing = false;
    const box = html(root, `<div class="center"><div class="msg">${preview ? "" : "Click start, then whack the moles"}</div><div class="board" style="grid-template-columns:repeat(3,${preview ? 50 : 110}px);gap:12px"></div>${preview ? "" : '<button class="btn main">Start</button>'}</div>`);
    const board = box.querySelector(".board"), msg = box.querySelector(".msg");
    const draw = () => (board.innerHTML = Array.from({ length: 9 }, (_, i) => `<button data-i="${i}" style="aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 50% 70%, #3b2416, #1a0f08);font-size:${preview ? 26 : 56}px">${i === up ? "🐹" : ""}</button>`).join(""));
    const pop = () => { let n; do n = (rnd(9)) | 0; while (n === up); up = n; draw(); };
    draw();
    if (preview) { const iv = setInterval(pop, 700); return () => clearInterval(iv); }
    board.onclick = (e) => { const b = e.target.closest("button"); if (!playing || !b) return; if (+b.dataset.i === up) { score++; beep(880, 0.06, "square", 0.12); up = -1; draw(); clearInterval(timer); setTimeout(pop, 150); timer = setInterval(pop, Math.max(380, 900 - score * 20)); } msg.textContent = `score ${score} · ${timeLeft}s`; };
    box.querySelector(".btn").onclick = () => { score = 0; timeLeft = 30; playing = true; pop(); clearInterval(timer); clearInterval(clock); timer = setInterval(pop, 900); clock = setInterval(() => { timeLeft--; msg.textContent = `score ${score} · ${timeLeft}s`; if (timeLeft <= 0) { playing = false; clearInterval(timer); clearInterval(clock); up = -1; draw(); msg.textContent = `Time! You got ${score}.`; } }, 1000); };
    return () => { clearInterval(timer); clearInterval(clock); };
  }

  return {
    langton: { name: "Langton's Ant", desc: "One simple rule builds a highway", cat: "Chaos", run: langton },
    harmonograph: { name: "Harmonograph", desc: "Pendulum drawings that decay to rest", cat: "Chaos", run: harmonograph },
    "digital-rain": { name: "Digital Rain", desc: "Falling green code", cat: "Chaos", run: rain },
    epicycles: { name: "Epicycles", desc: "Circles on circles draw a heart (Fourier)", cat: "Maths", run: epicycles },
    ulam: { name: "Prime Spiral", desc: "Primes line up on the Ulam spiral", cat: "Maths", run: ulam },
    grapher: { name: "Grapher", desc: "Plot up to three functions live", cat: "Maths", run: grapher },
    maze: { name: "Maze", desc: "A new maze every time. Find the way out", cat: "Maths", run: maze },
    units: { name: "Unit Converter", desc: "Length, mass, volume, speed, time, temperature", cat: "Utilities", run: units },
    bases: { name: "Number Bases", desc: "Decimal, binary, hex, octal and base 36", cat: "Utilities", run: bases },
    colors: { name: "Colour Picker", desc: "HEX, RGB, HSL and a palette", cat: "Utilities", run: colors },
    json: { name: "JSON Formatter", desc: "Format, minify and sort JSON", cat: "Utilities", run: jsonFmt },
    encoder: { name: "Encoder", desc: "Base64, URL, HTML, hex and binary", cat: "Utilities", run: encoder },
    "text-stats": { name: "Text Stats", desc: "Words, characters, reading time and case tools", cat: "Utilities", run: textStats },
    contrast: { name: "Contrast Checker", desc: "WCAG contrast for any two colours", cat: "Utilities", run: contrast },
    ids: { name: "ID Generator", desc: "UUIDs, short IDs, tokens and timestamps", cat: "Utilities", run: uuid },
    metronome: { name: "Metronome", desc: "Steady clicks with tap tempo", cat: "Sound", run: metronome },
    drums: { name: "Drum Machine", desc: "A 16-step beat sequencer", cat: "Sound", run: drums },
    tone: { name: "Tone Generator", desc: "Any frequency from 20 Hz to 20 kHz", cat: "Sound", run: tone },
    reaction: { name: "Reaction Time", desc: "Click the moment it turns green", cat: "Games", run: reaction },
    simon: { name: "Simon", desc: "Repeat the growing pattern", cat: "Games", run: simon },
    whack: { name: "Whack-a-Mole", desc: "30 seconds, as many as you can", cat: "Games", run: whack },
  };
})());
