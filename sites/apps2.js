/* upwraps/sites — batch 2: games and simulations */
Object.assign(window.APPS, (() => {
  const { canvas, loop, bar, pos, rnd, clamp } = window.APP_HELPERS;
  const html = (root, h) => { root.insertAdjacentHTML("beforeend", h); return root.lastElementChild; };
  const font = (d, w = 700, s = 14) => `${w} ${s * d}px Inter, sans-serif`;

  /* ---------- Minesweeper ---------- */
  function minesweeper(root, preview) {
    const S = !preview && root.clientWidth < 520, W = preview ? 10 : S ? 9 : 16, H = preview ? 8 : S ? 13 : 12, M = preview ? 12 : S ? 18 : 36; let flag = false;
    let g, first, over, left;
    const box = html(root, `<div class="center"><div class="msg"></div><div class="board mine-b" style="grid-template-columns:repeat(${W},minmax(0,${preview ? 18 : S ? 40 : "min(46px, 5.6vh)"}${preview || S ? "px" : ""}))"></div>${preview ? "" : '<div class="btns"><button class="btn">New game</button><button class="btn" data-fl>⚑ Flag mode</button></div>'}</div>`);
    const board = box.querySelector(".board"), msg = box.querySelector(".msg");
    const nb = (i) => { const x = i % W, y = (i / W) | 0, r = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if ((dx || dy) && X >= 0 && X < W && Y >= 0 && Y < H) r.push(Y * W + X); } return r; };
    const reset = () => { g = Array.from({ length: W * H }, () => ({ m: 0, o: 0, f: 0, n: 0 })); first = true; over = false; left = W * H - M; msg.textContent = `${M} mines`; draw(); };
    const lay = (safe) => { const ban = new Set([safe, ...nb(safe)]); let k = 0; while (k < M) { const i = (Math.random() * W * H) | 0; if (!g[i].m && !ban.has(i)) { g[i].m = 1; k++; } } g.forEach((c, i) => (c.n = nb(i).filter((j) => g[j].m).length)); };
    const open = (i) => { const c = g[i]; if (c.o || c.f) return; c.o = 1; left--; if (c.m) { over = true; g.forEach((x) => x.m && (x.o = 1)); msg.textContent = "Boom. Try again."; return; } if (!c.n) nb(i).forEach(open); if (!left && !over) { over = true; msg.textContent = "Cleared it!"; } };
    const COLS = ["", "#60a5fa", "#4ade80", "#f87171", "#c084fc", "#fb923c", "#22d3ee", "#eee", "#999"];
    const draw = () => { board.innerHTML = g.map((c, i) => `<button data-i="${i}" style="aspect-ratio:1;font-size:${preview ? 10 : 15}px;${c.o ? `color:${COLS[c.n]}` : ""}" class="${c.o ? (c.m ? "bm" : "op") : c.f ? "fl" : ""}${((i % W) + ((i / W) | 0)) % 2 ? " odd" : ""}">${c.o ? (c.m ? "✹" : c.n || "") : c.f ? "⚑" : ""}</button>`).join(""); };
    board.onclick = (e) => { const b = e.target.closest("button"); if (!b || over) return; const i = +b.dataset.i; if (flag && !g[i].o) { g[i].f ^= 1; return draw(); } if (g[i].o && nb(i).filter((j) => g[j].f).length === g[i].n) { nb(i).forEach((j) => !g[j].f && open(j)); return draw(); } if (first) { lay(i); first = false; } open(i); draw(); };
    board.oncontextmenu = (e) => { e.preventDefault(); const b = e.target.closest("button"); if (!b || over) return; const c = g[+b.dataset.i]; if (!c.o) c.f ^= 1; draw(); };
    box.querySelector(".btn")?.addEventListener("click", reset); const fb = box.querySelector("[data-fl]"); if (fb) fb.onclick = () => { flag = !flag; fb.classList.toggle("main", flag); };
    reset();
    if (preview) { const iv = setInterval(() => { if (over) return reset(); const closed = g.map((c, i) => i).filter((i) => !g[i].o && (!g[i].m || first)); const i = closed[(Math.random() * closed.length) | 0]; if (first) { lay(i); first = false; } if (!g[i].m) open(i); draw(); }, 500); return () => clearInterval(iv); }
    return () => {};
  }

  /* ---------- Connect Four ---------- */
  function connect4(root, preview) {
    const C = 7, R = 6;
    let b, over, busy = false;
    const box = html(root, `<div class="center"><div class="msg"></div><div class="board c4" style="grid-template-columns:repeat(7,${preview ? "22px" : "min(56px,11.4vw)"});padding:10px;border-radius:14px;background:#1e3a8a"></div>${preview ? "" : '<button class="btn">New game</button>'}</div>`);
    const el = box.querySelector(".board"), msg = box.querySelector(".msg");
    const win = (bb, p) => { for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { let k = 0; while (k < 4 && bb[r + dr * k]?.[c + dc * k] === p) k++; if (k === 4) return true; } return false; };
    const drop = (bb, c, p) => { for (let r = R - 1; r >= 0; r--) if (!bb[r][c]) { bb[r][c] = p; return r; } return -1; };
    const score = (bb, depth, p) => { // tiny negamax
      if (depth === 0) return 0;
      let best = -1e9;
      for (let c = 0; c < C; c++) { const r = drop(bb, c, p); if (r < 0) continue; const s = win(bb, p) ? 1000 + depth : -score(bb, depth - 1, 3 - p); bb[r][c] = 0; if (s > best) best = s; }
      return best === -1e9 ? 0 : best;
    };
    const ai = (p) => { let bc = 3, bs = -1e9; [3, 2, 4, 1, 5, 0, 6].forEach((c) => { const r = drop(b, c, p); if (r < 0) return; const s = win(b, p) ? 1e6 : -score(b, 4, 3 - p); b[r][c] = 0; if (s > bs) { bs = s; bc = c; } }); return bc; };
    const draw = () => { el.innerHTML = b.flat().map((v, i) => `<button data-c="${i % C}" style="aspect-ratio:1;border-radius:50%;background:${v === 1 ? "#facc15" : v === 2 ? "#ef4444" : "#0b1430"}"></button>`).join(""); };
    const move = (c, p) => { if (over || drop(b, c, p) < 0) return false; if (win(b, p)) { over = true; msg.textContent = p === 1 ? (preview ? "Yellow wins" : "You win!") : (preview ? "Red wins" : "Computer wins"); } else if (b.every((r) => r.every((v) => v))) { over = true; msg.textContent = "Draw"; } draw(); return true; };
    const reset = () => { b = Array.from({ length: R }, () => Array(C).fill(0)); over = false; msg.textContent = preview ? "" : "You are yellow"; draw(); };
    el.onclick = (e) => { const t = e.target.closest("button"); if (!t || over || preview || busy) return; if (move(+t.dataset.c, 1) && !over) { busy = true; setTimeout(() => { move(ai(2), 2); busy = false; }, 150); } };
    box.querySelector(".btn")?.addEventListener("click", reset);
    reset();
    if (preview) { let p = 1; const iv = setInterval(() => { if (over) { reset(); return; } move(Math.random() < 0.3 ? (Math.random() * 7) | 0 : ai(p), p); p = 3 - p; }, 600); return () => clearInterval(iv); }
    return () => {};
  }

  /* ---------- Tic-tac-toe (unbeatable) ---------- */
  function tictactoe(root, preview) {
    let b, over, fresh = -1, w; const sc = [0, 0, 0], X = "#38bdf8", O = "#fb5a72";
    const box = html(root, `<div class="center"><div class="t3">${preview ? "" : '<div class="msg" aria-live="polite"></div>'}<div class="board"${preview ? ' style="width:132px;gap:4px"' : ""}></div>${preview ? "" : '<div class="t3-s"><span>You<b>0</b></span><span>Draws<b>0</b></span><span>Computer<b>0</b></span></div><div class="t3-s"><button class="btn main">New game</button><button class="btn" data-h>Make it beatable</button></div>'}</div></div>`);
    const el = box.querySelector(".board"), msg = box.querySelector(".msg") || {}, L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]; let easy = false;
    const line = (q) => L.find(([a, c, d]) => q[a] && q[a] === q[c] && q[a] === q[d]);
    const mm = (q, p) => { const l = line(q); if (l) return q[l[0]] === "O" ? 1 : -1; if (q.every(Boolean)) return 0; let best = p === "O" ? -2 : 2; q.forEach((v, i) => { if (v) return; q[i] = p; const s = mm(q, p === "O" ? "X" : "O"); q[i] = ""; best = p === "O" ? Math.max(best, s) : Math.min(best, s); }); return best; };
    const free = () => b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0), ai = (p) => { if (easy && Math.random() < 0.45) { const f = free(); return f[(Math.random() * f.length) | 0]; } let bi = -1, bs = p === "O" ? -3 : 3; b.forEach((v, i) => { if (v) return; b[i] = p; const s = mm(b, p === "O" ? "X" : "O") + Math.random() * 0.1; b[i] = ""; if (p === "O" ? s > bs : s < bs) { bs = s; bi = i; } }); return bi; };
    const mark = (v, i) => (v ? `<svg viewBox="0 0 100 100" class="${w && !w.includes(i) ? "lose" : ""}" stroke="${v === "X" ? X : O}" aria-hidden="true">${v === "X" ? `<path class="${i === fresh ? "dr" : ""}" d="M30 30 70 70M70 30 30 70"/>` : `<circle class="${i === fresh ? "dr" : ""}" cx="50" cy="50" r="22"/>`}</svg>` : "");
    const draw = () => (el.innerHTML = b.map((v, i) => `<button data-i="${i}" aria-label="${v || "Empty"}">${mark(v, i)}</button>`).join(""));
    const put = (i, p) => { b[i] = p; fresh = i; w = line(b); if (w) { over = true; sc[p === "X" ? 0 : 2]++; msg.textContent = p === "X" ? "You win" : "The computer wins"; } else if (b.every(Boolean)) { over = true; sc[1]++; msg.textContent = "A draw"; } draw(); box.querySelectorAll(".t3-s b").forEach((q, k) => (q.textContent = sc[k])); };
    const reset = () => { b = Array(9).fill(""); over = false; w = null; fresh = -1; msg.textContent = "You're X. Your move"; draw(); };
    let to; el.onclick = (e) => { const t = e.target.closest("button"); if (!t || over || preview || b[+t.dataset.i] || b.filter(Boolean).length % 2) return; put(+t.dataset.i, "X"); if (!over) { msg.textContent = "Thinking"; to = setTimeout(() => { msg.textContent = "Your move"; put(ai("O"), "O"); }, 380); } };
    if (!preview) { box.querySelector(".main").onclick = () => { clearTimeout(to); reset(); }; box.querySelector("[data-h]").onclick = (e) => { easy = !easy; e.target.classList.toggle("on", easy); clearTimeout(to); reset(); }; }
    reset(); if (!preview) return () => clearTimeout(to);
    let p = "X"; const iv = setInterval(() => { if (over) { p = "X"; return reset(); } put(Math.random() < 0.4 ? free()[0] : ai(p), p); p = p === "X" ? "O" : "X"; }, 700); return () => clearInterval(iv);
  }

  /* ---------- Five Letters (word game) ---------- */
  function fiveletters(root, preview) {
    const WORDS = "about above actor acute admit adopt adult after again agent agree ahead alarm album alert alike alive allow alone along alter amber angel anger angle angry apart apple apply arena argue arise array arrow aside asset audio avoid award aware badge baker basic beach began begin being below bench birth black blade blame blank blast blend blind block blood board boost brain brand brave bread break brick brief bring broad brown build built burst cabin cable candy carry catch cause chain chair chalk charm chart chase cheap check chess chest chief child chill civic claim class clean clear clerk click cliff climb clock close cloud coach coast color count court cover crack craft crane crash cream crime cross crowd crown crush curve cycle daily dance dealt death debut delay depth dirty doubt dozen draft drain drama drawn dream dress drink drive eager early earth eight elite empty enemy enjoy enter entry equal error event every exact exist extra faith false fancy fault feast fence field fifth fight final flame flash fleet floor fluid focus force forth forum found frame fresh front frost fruit funny giant given glass globe glory grace grade grain grand grant grape graph grass great green greet grill gross group guard guess guest guide habit happy harsh heart heavy hello honey horse hotel house human humor ideal image index inner input issue jelly jewel joint judge juice knife label large laser later laugh layer learn lemon level light limit local logic loose lucky lunar lunch magic major maker march match maybe mayor medal metal meter minor mixed model money month moral motor mount mouse mouth movie music naval nerve never night noble noise north novel nurse ocean offer often olive onion orbit order other outer owner paint panel paper party peace pearl phase phone photo piano piece pilot pitch pixel place plain plane plant plate point polar power press price pride prime print prize proof proud pulse punch queen quick quiet quite radar radio raise rally range rapid ratio reach ready realm rebel relax reply rider ridge right rival river robot rocky round route royal rugby ruler rural salad scale scene scope score sense serve seven shade shake shape share sharp sheep shelf shell shift shine shirt shock shoot short shown sight silly since sixth skill sleep slice slide small smart smile smoke snake solar solid solve sound south space spare speak speed spend spice spike spine split sport spray squad stack staff stage stair stake stamp stand stare start state steam steel stick still stock stone store storm story stove strap straw strip study stuff style sugar suite sunny super sweet swing sword table taste teach thank theme thick thing think third thumb tiger tight timer title toast today token topic total touch tough tower toxic track trade trail train trend trial tribe trick truck truly trust truth twist ultra uncle under union unity upper upset urban usage usual valid value video viral virus visit vital vivid vocal voice waste watch water whale wheat wheel where white whole wider woman world worry worth would wound write wrong yield young youth zebra".split(" ");
    const ans = WORDS[(Math.random() * WORDS.length) | 0];
    let rows = [], cur = "", done = false;
    const box = html(root, `<div class="center"><div class="board fl" style="grid-template-columns:repeat(5,${preview ? 22 : 56}px)"></div><div class="msg"></div>${preview ? "" : '<div class="kb"></div>'}</div>`);
    const el = box.querySelector(".board"), msg = box.querySelector(".msg"), kb = box.querySelector(".kb");
    const mark = (g) => { const r = Array(5).fill("#3a3a3c"), a = ans.split(""); g.split("").forEach((c, i) => { if (c === a[i]) { r[i] = "#22c55e"; a[i] = null; } }); g.split("").forEach((c, i) => { if (r[i] !== "#22c55e" && a.includes(c)) { r[i] = "#ca8a04"; a[a.indexOf(c)] = null; } }); return r; };
    const draw = () => {
      const cells = [];
      for (let r = 0; r < 6; r++) { const w = rows[r] || (r === rows.length ? cur : ""), m = rows[r] ? mark(rows[r]) : null; for (let i = 0; i < 5; i++) cells.push(`<button style="aspect-ratio:1;font-size:${preview ? 11 : 26}px;text-transform:uppercase;border:1px solid #333;background:${m ? m[i] : "#0b0b0b"}">${w[i] || ""}</button>`); }
      el.innerHTML = cells.join("");
      if (kb) kb.innerHTML = ["qwertyuiop", "asdfghjkl", "↵zxcvbnm⌫"].map((r) => `<div style="display:flex;gap:4px;justify-content:center;margin:4px 0">${[...r].map((k) => `<button class="btn" data-k="${k}" style="padding:12px 0;min-width:${k === "↵" || k === "⌫" ? 52 : 34}px">${k}</button>`).join("")}</div>`).join("");
    };
    const key = (k) => { if (done) return; if (k === "↵" || k === "Enter") { if (cur.length < 5) return; if (!WORDS.includes(cur)) { msg.textContent = "Not in the word list"; return; } rows.push(cur); cur = ""; msg.textContent = ""; if (rows.at(-1) === ans) { done = true; msg.textContent = "Got it!"; } else if (rows.length === 6) { done = true; msg.textContent = `It was ${ans.toUpperCase()}`; } } else if (k === "⌫" || k === "Backspace") cur = cur.slice(0, -1); else if (/^[a-z]$/.test(k) && cur.length < 5) cur += k; draw(); };
    draw();
    if (preview) { const tries = [WORDS[3], WORDS[90], ans]; let i = 0; const iv = setInterval(() => { if (i < 3) { rows.push(tries[i++]); draw(); } else { rows = []; i = 0; draw(); } }, 900); return () => clearInterval(iv); }
    kb.onclick = (e) => { const b = e.target.closest("[data-k]"); if (b) key(b.dataset.k); };
    const kd = (e) => key(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    addEventListener("keydown", kd);
    return () => removeEventListener("keydown", kd);
  }

  /* ---------- Typing test ---------- */
  function typing(root, preview) {
    const W = "the of and to in is you that it he was for on are as with his they at be this have from or one had by word but not what all were we when your can said there use an each which she do how their if will up other about out many then them these so some her would make like him into time has look two more write go see number no way could people my than first water been call who oil its now find long down day did get come made may part".split(" ");
    const words = Array.from({ length: 60 }, () => W[(Math.random() * W.length) | 0]);
    const box = html(root, `<div class="center"><div class="msg">${preview ? "" : "start typing · 30 seconds"}</div><div class="tt" style="max-width:760px;font:500 ${preview ? 13 : 24}px/1.6 var(--mono);color:#555"></div>${preview ? "" : '<button class="btn">Restart</button>'}</div>`);
    const el = box.querySelector(".tt"), msg = box.querySelector(".msg");
    let typed = "", start = 0, done = false, timer;
    const text = words.join(" ");
    const draw = () => { el.innerHTML = [...text].map((c, i) => i < typed.length ? `<span style="color:${typed[i] === c ? "#eee" : "#f87171"}">${c}</span>` : i === typed.length ? `<span style="border-left:2px solid #facc15">${c}</span>` : c).join(""); };
    const finish = () => { done = true; const correct = [...typed].filter((c, i) => c === text[i]).length; msg.textContent = `${Math.round((correct / 5) / 0.5)} wpm · ${typed.length ? Math.round((correct / typed.length) * 100) : 0}% accuracy`; };
    const kd = (e) => { if (done) return; if (e.key === "Backspace") typed = typed.slice(0, -1); else if (e.key.length === 1) { if (!start) { start = Date.now(); timer = setTimeout(finish, 30000); } typed += e.key; e.preventDefault(); } else return; draw(); if (start) msg.textContent = `${Math.max(0, 30 - Math.floor((Date.now() - start) / 1000))}s`; };
    draw();
    if (preview) { const iv = setInterval(() => { typed = typed.length > 90 ? "" : text.slice(0, typed.length + 1); draw(); }, 90); return () => clearInterval(iv); }
    addEventListener("keydown", kd);
    box.querySelector(".btn").onclick = () => { clearTimeout(timer); root.innerHTML = ""; removeEventListener("keydown", kd); typing(root, false); };
    return () => { clearTimeout(timer); removeEventListener("keydown", kd); };
  }

  /* ---------- 2048 ---------- */
  function g2048(root, preview) {
    let g, score;
    const box = html(root, `<div class="center"><div class="msg"></div><div class="board" style="grid-template-columns:repeat(4,${preview ? "30px" : "min(86px,20vw)"});padding:8px;border-radius:12px;background:#1a1a1a"></div>${preview ? "" : '<button class="btn">New game</button>'}</div>`);
    const el = box.querySelector(".board"), msg = box.querySelector(".msg");
    const add = () => { const e = g.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0); if (e.length) g[e[(Math.random() * e.length) | 0]] = Math.random() < 0.9 ? 2 : 4; };
    const COL = { 2: "#eee4da", 4: "#ede0c8", 8: "#f2b179", 16: "#f59563", 32: "#f67c5f", 64: "#f65e3b", 128: "#edcf72", 256: "#edcc61", 512: "#edc850", 1024: "#edc53f", 2048: "#edc22e" };
    const draw = () => { el.innerHTML = g.map((v) => `<button style="aspect-ratio:1;font-size:${preview ? 11 : v > 512 ? 26 : 32}px;background:${v ? COL[v] || "#3c3a32" : "#2a2a2a"};color:${v > 4 ? "#fff" : "#776e65"}">${v || ""}</button>`).join(""); msg.textContent = `score ${score}`; };
    const slide = (row) => { const a = row.filter(Boolean); for (let i = 0; i < a.length - 1; i++) if (a[i] === a[i + 1]) { a[i] *= 2; score += a[i]; a.splice(i + 1, 1); } while (a.length < 4) a.push(0); return a; };
    const move = (d) => { const before = g.join(); for (let k = 0; k < 4; k++) { const idx = [0, 1, 2, 3].map((j) => (d === "L" ? k * 4 + j : d === "R" ? k * 4 + 3 - j : d === "U" ? j * 4 + k : (3 - j) * 4 + k)); slide(idx.map((i) => g[i])).forEach((v, j) => (g[idx[j]] = v)); } if (g.join() !== before) { add(); draw(); } };
    const reset = () => { g = Array(16).fill(0); score = 0; add(); add(); draw(); };
    reset();
    if (preview) { const iv = setInterval(() => { move("LURD"[(Math.random() * 4) | 0]); if (!g.includes(0)) reset(); }, 350); return () => clearInterval(iv); }
    const kd = (e) => { const d = { ArrowLeft: "L", ArrowRight: "R", ArrowUp: "U", ArrowDown: "D", a: "L", d: "R", w: "U", s: "D" }[e.key]; if (d) { e.preventDefault(); move(d); } };
    addEventListener("keydown", kd);
    box.querySelector(".btn").onclick = reset;
    return () => removeEventListener("keydown", kd);
  }

  /* ---------- Breakout ---------- */
  function breakout(root, preview) {
    const st = canvas(root);
    let px = 0.5, bx = 0.5, by = 0.7, vx = 0.004, vy = -0.006, bricks, lives = 3, score = 0;
    const reset = () => { bricks = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 10; c++) bricks.push({ r, c, on: 1 }); };
    reset();
    if (!preview) st.c.onpointermove = (e) => { const r = st.c.getBoundingClientRect(); px = (e.clientX - r.left) / r.width; };
    const COL = ["#f43f5e", "#fb923c", "#facc15", "#4ade80", "#38bdf8", "#a78bfa"];
    const stop = loop(() => {
      const { ctx, w, h, d } = st; const pw = 0.14;
      if (preview) px += (bx - px) * 0.2;
      bx += vx; by += vy;
      if (bx < 0.01 || bx > 0.99) vx = -vx; if (by < 0.01) vy = -vy;
      if (by > 0.92 && by < 0.95 && Math.abs(bx - px) < pw / 2) { vy = -Math.abs(vy); vx = (bx - px) * 0.08; }
      if (by > 1) { lives--; bx = 0.5; by = 0.7; vy = -0.006; if (lives < 0) { lives = 3; score = 0; reset(); } }
      bricks.forEach((b) => { if (!b.on) return; const x0 = 0.05 + b.c * 0.09, y0 = 0.1 + b.r * 0.045; if (bx > x0 && bx < x0 + 0.085 && by > y0 && by < y0 + 0.035) { b.on = 0; vy = -vy; score += 10; } });
      if (!bricks.some((b) => b.on)) reset();
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h);
      bricks.forEach((b) => { if (b.on) { ctx.fillStyle = COL[b.r]; ctx.fillRect((0.05 + b.c * 0.09) * w, (0.1 + b.r * 0.045) * h, 0.085 * w, 0.035 * h); } });
      ctx.fillStyle = "#fff"; ctx.fillRect((px - pw / 2) * w, 0.93 * h, pw * w, 8 * d);
      ctx.beginPath(); ctx.arc(bx * w, by * h, 6 * d, 0, 7); ctx.fill();
      ctx.font = font(d); ctx.fillText(`${score}   ♥ ${Math.max(0, lives)}`, 12 * d, 24 * d);
    });
    return () => { stop(); st.stop(); };
  }

  /* ---------- Memory match ---------- */
  function memory(root, preview) {
    const E = ["🍒", "🍋", "🍇", "🥝", "🍑", "🍍", "🥥", "🍉"];
    let cards, open = [], moves = 0;
    const box = html(root, `<div class="center"><div class="msg"></div><div class="board" style="grid-template-columns:repeat(4,${preview ? 32 : 84}px)"></div>${preview ? "" : '<button class="btn">Shuffle</button>'}</div>`);
    const el = box.querySelector(".board"), msg = box.querySelector(".msg");
    const reset = () => { cards = [...E, ...E].sort(() => Math.random() - 0.5).map((e) => ({ e, up: 0, done: 0 })); moves = 0; open = []; draw(); };
    const draw = () => { el.innerHTML = cards.map((c, i) => `<button data-i="${i}" style="aspect-ratio:1;font-size:${preview ? 16 : 40}px;background:${c.up || c.done ? "#1f1f1f" : "linear-gradient(135deg,#7c3aed,#db2777)"}">${c.up || c.done ? c.e : ""}</button>`).join(""); msg.textContent = cards.every((c) => c.done) ? `Done in ${moves} moves` : `${moves} moves`; };
    const flip = (i) => { const c = cards[i]; if (c.up || c.done || open.length === 2) return; c.up = 1; open.push(i); if (open.length === 2) { moves++; const [a, b] = open; setTimeout(() => { if (cards[a].e === cards[b].e) cards[a].done = cards[b].done = 1; cards[a].up = cards[b].up = 0; open = []; draw(); }, 600); } draw(); };
    el.onclick = (e) => { const b = e.target.closest("button"); if (b && !preview) flip(+b.dataset.i); };
    box.querySelector(".btn")?.addEventListener("click", reset);
    reset();
    if (preview) { const iv = setInterval(() => { if (cards.every((c) => c.done)) return reset(); const c = cards.map((c, i) => (c.done || c.up ? -1 : i)).filter((i) => i >= 0); flip(c[(Math.random() * c.length) | 0]); }, 400); return () => clearInterval(iv); }
    return () => {};
  }

  /* ---------- Double pendulum ---------- */

  /* ---------- Particles ---------- */

  /* ---------- Reaction diffusion ---------- */

  /* ---------- Sandpile ---------- */
  function sandpile(root, preview) {
    let W, H, g, img;
    const st = canvas(root, preview ? 0.35 : 0.5, (s) => { W = s.w | 1; H = s.h | 1; g = new Uint32Array(W * H); img = s.ctx.createImageData(s.w, s.h); });
    const COL = [[8, 8, 12], [56, 189, 248], [250, 204, 21], [244, 63, 94]];
    const stop = loop(() => {
      g[((H / 2) | 0) * W + ((W / 2) | 0)] += preview ? 400 : 800;
      for (let it = 0; it < 30; it++) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const k = y * W + x; if (g[k] >= 4) { const q = g[k] >> 2; g[k] -= q * 4; g[k - 1] += q; g[k + 1] += q; g[k - W] += q; g[k + W] += q; } }
      const D = img.data, sw = st.w; for (let y = 0; y < st.h && y < H; y++) for (let x = 0; x < sw && x < W; x++) { const c = COL[Math.min(3, g[y * W + x])], k = (y * sw + x) * 4; D[k] = c[0]; D[k + 1] = c[1]; D[k + 2] = c[2]; D[k + 3] = 255; }
      st.ctx.putImageData(img, 0, 0);
    });
    if (!preview) bar(root, `<span>grains pile up in the middle and topple at four</span>`);
    return () => { stop(); st.stop(); };
  }

  /* ---------- Noise field (flow lines) ---------- */
  function noisefield(root, preview) {
    const st = canvas(root);
    const perm = new Uint8Array(512).map((_, i) => i < 256 ? i : 0); for (let i = 255; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [perm[i], perm[j]] = [perm[j], perm[i]]; } for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];
    const fade = (t) => t * t * (3 - 2 * t), lr = (a, b, t) => a + (b - a) * t;
    const grad = (h, x, y) => ((h & 1 ? -x : x) + (h & 2 ? -y : y));
    const noise = (x, y) => { const X = Math.floor(x) & 255, Y = Math.floor(y) & 255; x -= Math.floor(x); y -= Math.floor(y); const u = fade(x), v = fade(y); return lr(lr(grad(perm[X + perm[Y]], x, y), grad(perm[X + 1 + perm[Y]], x - 1, y), u), lr(grad(perm[X + perm[Y + 1]], x, y - 1), grad(perm[X + 1 + perm[Y + 1]], x - 1, y - 1), u), v); };
    const P = Array.from({ length: preview ? 500 : 2500 }, () => ({ x: rnd(st.w), y: rnd(st.h), life: rnd(200) }));
    let t = 0;
    const stop = loop(() => {
      t += 0.002; const { ctx, w, h, d } = st;
      ctx.fillStyle = "rgba(0,0,0,.04)"; ctx.fillRect(0, 0, w, h);
      for (const p of P) { const a = noise(p.x / (180 * d), p.y / (180 * d) + t) * Math.PI * 3; const nx = p.x + Math.cos(a) * 1.4 * d, ny = p.y + Math.sin(a) * 1.4 * d; ctx.strokeStyle = `hsla(${(a * 40 + t * 400) % 360},80%,65%,.35)`; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(nx, ny); ctx.stroke(); p.x = nx; p.y = ny; if (--p.life < 0 || p.x < 0 || p.x > w || p.y < 0 || p.y > h) { p.x = rnd(w); p.y = rnd(h); p.life = rnd(300); } }
    });
    return () => { stop(); st.stop(); };
  }

  /* ---------- L-system plants ---------- */

  /* ---------- Strange attractors ---------- */

  /* ---------- Dendrite (diffusion-limited aggregation) ---------- */

  /* ---------- Cloth ---------- */

  /* ---------- Sorting visualiser ---------- */
  function sorting(root, preview) {
    const st = canvas(root);
    const N = preview ? 40 : 120;
    let arr, steps, i, algo = "quick";
    const record = (name) => {
      const a = Array.from({ length: N }, (_, k) => k + 1).sort(() => Math.random() - 0.5), s = [], sw = (x, y) => { [a[x], a[y]] = [a[y], a[x]]; s.push([x, y]); };
      const start = a.slice();
      if (name === "bubble") for (let x = 0; x < N; x++) for (let y = 0; y < N - x - 1; y++) if (a[y] > a[y + 1]) sw(y, y + 1);
      if (name === "insertion") for (let x = 1; x < N; x++) for (let y = x; y > 0 && a[y - 1] > a[y]; y--) sw(y, y - 1);
      if (name === "selection") for (let x = 0; x < N; x++) { let m = x; for (let y = x + 1; y < N; y++) if (a[y] < a[m]) m = y; sw(x, m); }
      if (name === "quick") { const q = (lo, hi) => { if (lo >= hi) return; const p = a[hi]; let k = lo; for (let y = lo; y < hi; y++) if (a[y] < p) sw(k++, y); sw(k, hi); q(lo, k - 1); q(k + 1, hi); }; q(0, N - 1); }
      if (name === "heap") { const sift = (st0, end) => { let r = st0; while (r * 2 + 1 <= end) { let c = r * 2 + 1; if (c + 1 <= end && a[c] < a[c + 1]) c++; if (a[r] < a[c]) { sw(r, c); r = c; } else return; } }; for (let s0 = (N >> 1) - 1; s0 >= 0; s0--) sift(s0, N - 1); for (let e = N - 1; e > 0; e--) { sw(0, e); sift(0, e - 1); } }
      if (name === "shell") for (let gap = N >> 1; gap; gap >>= 1) for (let x = gap; x < N; x++) for (let y = x; y >= gap && a[y - gap] > a[y]; y -= gap) sw(y, y - gap);
      arr = start; steps = s; i = 0;
    };
    const ALG = ["quick", "heap", "shell", "insertion", "selection", "bubble"];
    record(algo);
    if (!preview) { const b = bar(root, ALG.map((n) => `<button data-a="${n}" class="${n === algo ? "on" : ""}">${n}</button>`).join("")); b.onclick = (e) => { const t = e.target.closest("button"); if (!t) return; algo = t.dataset.a; b.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === t)); record(algo); }; }
    let hold = 0;
    const stop = loop(() => {
      const { ctx, w, h } = st, per = Math.max(1, Math.ceil(steps.length / (preview ? 240 : 600)));
      let last = null;
      for (let k = 0; k < per && i < steps.length; k++, i++) { const [x, y] = steps[i]; [arr[x], arr[y]] = [arr[y], arr[x]]; last = steps[i]; }
      if (i >= steps.length && ++hold > 80) { hold = 0; if (preview) algo = ALG[(ALG.indexOf(algo) + 1) % ALG.length]; record(algo); }
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h);
      const bw = w / N;
      arr.forEach((v, k) => { ctx.fillStyle = last && (k === last[0] || k === last[1]) ? "#f43f5e" : `hsl(${200 + v / N * 120},80%,60%)`; ctx.fillRect(k * bw, h - (v / N) * h * 0.9, bw - 1, (v / N) * h * 0.9); });
    });
    return () => { stop(); st.stop(); };
  }

  /* ---------- Pathfinding (A*) ---------- */
  function pathfinding(root, preview) {
    const st = canvas(root);
    const CS = preview ? 12 : 22;
    let W, H, walls, S, E, open, came, gS, closed, path, done;
    const setup = () => { W = Math.floor(st.w / (CS * st.d)); H = Math.floor(st.h / (CS * st.d)); walls = new Uint8Array(W * H).map(() => (Math.random() < 0.28 ? 1 : 0)); S = 0; E = W * H - 1; walls[S] = walls[E] = 0; start(); };
    const hh = (k) => Math.abs((k % W) - (E % W)) + Math.abs(((k / W) | 0) - ((E / W) | 0));
    const start = () => { open = new Set([S]); came = new Map(); gS = new Map([[S, 0]]); closed = new Set(); path = []; done = false; };
    const step = () => {
      if (done || !open.size) { done = true; return; }
      let cur = null, best = 1e9; for (const k of open) { const f = gS.get(k) + hh(k); if (f < best) { best = f; cur = k; } }
      if (cur === E) { done = true; let k = E; while (k !== undefined) { path.push(k); k = came.get(k); } return; }
      open.delete(cur); closed.add(cur);
      const x = cur % W, y = (cur / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const n = Y * W + X; if (walls[n] || closed.has(n)) continue; const g = gS.get(cur) + 1; if (g < (gS.get(n) ?? 1e9)) { gS.set(n, g); came.set(n, cur); open.add(n); } }
    };
    setup();
    let paint = -1;
    if (!preview) { bar(root, `<button data-n>New maze</button><span>draw walls with the mouse</span>`).querySelector("[data-n]").onclick = setup;
      const cell = (e) => { const r = st.c.getBoundingClientRect(); return Math.floor(((e.clientY - r.top) / r.height) * H) * W + Math.floor(((e.clientX - r.left) / r.width) * W); };
      st.c.onpointerdown = (e) => { const k = cell(e); paint = walls[k] ? 0 : 1; walls[k] = paint; start(); st.c.setPointerCapture(e.pointerId); };
      st.c.onpointermove = (e) => { if (paint >= 0) { const k = cell(e); if (k !== S && k !== E) walls[k] = paint; start(); } };
      st.c.onpointerup = () => (paint = -1); }
    let hold = 0;
    const stop = loop(() => {
      for (let k = 0; k < (preview ? 3 : 6); k++) step();
      if (done && preview && ++hold > 90) { hold = 0; setup(); }
      const { ctx, w, h, d } = st, cs = CS * d;
      ctx.fillStyle = "#050505"; ctx.fillRect(0, 0, w, h);
      for (let k = 0; k < W * H; k++) { const x = (k % W) * cs, y = ((k / W) | 0) * cs; ctx.fillStyle = walls[k] ? "#3f3f46" : closed.has(k) ? "#1e3a5f" : open.has(k) ? "#2563eb" : "#0d0d0d"; ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2); }
      ctx.fillStyle = "#facc15"; for (const k of path) ctx.fillRect((k % W) * cs + 3, ((k / W) | 0) * cs + 3, cs - 6, cs - 6);
      ctx.fillStyle = "#22c55e"; ctx.fillRect((S % W) * cs, ((S / W) | 0) * cs, cs, cs); ctx.fillStyle = "#ef4444"; ctx.fillRect((E % W) * cs, ((E / W) | 0) * cs, cs, cs);
    });
    return () => { stop(); st.stop(); };
  }

  return {
    minesweeper: { name: "Minesweeper", desc: "Safe first click, right-click to flag", cat: "Games", run: minesweeper },
    "connect-four": { name: "Connect Four", desc: "Four in a row against the computer", cat: "Games", run: connect4 },
    tictactoe: { name: "Tic-Tac-Toe", desc: "Against a computer that never loses, unless you ask it to", cat: "Games", run: tictactoe },
    "five-letters": { name: "Five Letters", desc: "Guess the word in six tries", cat: "Games", run: fiveletters },
    "typing-test": { name: "Typing Test", desc: "Words per minute in 30 seconds", cat: "Games", run: typing },
    "2048": { name: "2048", desc: "Slide and merge the tiles", cat: "Games", run: g2048 },
    breakout: { name: "Breakout", desc: "Paddle, ball and a wall of bricks", cat: "Games", run: breakout },
    memory: { name: "Memory", desc: "Flip cards and find the pairs", cat: "Games", run: memory },
    sandpile: { name: "Sandpile", desc: "Grains topple into a fractal", cat: "Chaos", run: sandpile },
    noise: { name: "Noise Field", desc: "Flow lines through Perlin noise", cat: "Chaos", run: noisefield },
    sorting: { name: "Sorting", desc: "Six sorting algorithms, step by step", cat: "Maths", run: sorting },
    pathfinding: { name: "Pathfinding", desc: "A* searching a maze you draw", cat: "Maths", run: pathfinding },
  };
})());
