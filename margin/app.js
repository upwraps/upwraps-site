/* Margin: a whiteboard with an examiner. Everything is kept in this browser. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const strip = (h) => String(h).replace(/<sup>(.*?)<\/sup>/g, "^$1").replace(/<sub>(.*?)<\/sub>/g, "_$1").replace(/<br>/g, "\n").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const board = $("#board"), cv = $("#ink"), g = cv.getContext("2d"), layer = $("#layer");
  const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem("margin." + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem("margin." + k, JSON.stringify(v)); return true; } catch { return false; } } };
  const toast = (t) => { const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2600); };
  const uid = () => Math.random().toString(36).slice(2, 9);

  /* ---------- state ---------- */
  const COLORS = ["ink", "#3b82f6", "#ef4444", "#22c55e", "#f59e0b", "#a855f7"];
  const SIZES = [2, 4, 8];
  let S = { els: [], cam: { x: 0, y: 0, z: 1 } }, tool = "pen", color = "ink", sizeI = 1, grid = store.get("grid", 1), sel = null;
  let boards = store.get("boards", null), cur = store.get("current", null);
  if (!boards || !boards.length) { boards = [{ id: uid(), name: "My board", updated: Date.now() }]; cur = boards[0].id; }
  if (!boards.some((b) => b.id === cur)) cur = boards[0].id;
  const undo = [], redo = [];
  const inkOf = (c) => (c === "ink" ? getComputedStyle(document.body).getPropertyValue("--ink").trim() : c);
  if (store.get("theme", "dark") === "light") document.body.classList.remove("dark");

  /* ---------- camera ---------- */
  const toWorld = (x, y) => [(x - S.cam.x) / S.cam.z, (y - S.cam.y) / S.cam.z];
  const applyCam = () => { layer.style.transform = `translate(${S.cam.x}px, ${S.cam.y}px) scale(${S.cam.z})`; $("#zlabel").textContent = Math.round(S.cam.z * 100) + "%"; dirty = true; };
  const zoomAt = (sx, sy, f) => { const z = Math.min(6, Math.max(0.15, S.cam.z * f)); S.cam.x = sx - (sx - S.cam.x) * (z / S.cam.z); S.cam.y = sy - (sy - S.cam.y) * (z / S.cam.z); S.cam.z = z; applyCam(); save(); };

  /* ---------- drawing the ink ---------- */
  let dirty = true, live = null;
  function resize() { const d = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * d; cv.height = innerHeight * d; dirty = true; }
  addEventListener("resize", resize); resize();
  function path(el, ctx = g) {
    ctx.strokeStyle = inkOf(el.c); ctx.fillStyle = inkOf(el.c); ctx.lineCap = "round"; ctx.lineJoin = "round";
    if (el.type === "pen") {
      const P = el.p; if (P.length === 1) { ctx.beginPath(); ctx.arc(P[0][0], P[0][1], el.w * 0.6, 0, 7); ctx.fill(); return; }
      // smooth the line through midpoints, width following pen pressure
      for (let i = 1; i < P.length; i++) {
        const a = P[i - 1], b = P[i], m0 = i > 1 ? [(P[i - 2][0] + a[0]) / 2, (P[i - 2][1] + a[1]) / 2] : a, m1 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        ctx.lineWidth = el.w * (0.55 + 0.9 * (b[2] ?? 0.5));
        ctx.beginPath(); ctx.moveTo(m0[0], m0[1]); ctx.quadraticCurveTo(a[0], a[1], m1[0], m1[1]); ctx.stroke();
      }
      const a = P[P.length - 1]; ctx.beginPath(); ctx.moveTo((P[P.length - 2][0] + a[0]) / 2, (P[P.length - 2][1] + a[1]) / 2); ctx.lineTo(a[0], a[1]); ctx.stroke();
    } else {
      ctx.lineWidth = el.w; const [x1, y1, x2, y2] = el.r;
      ctx.beginPath();
      if (el.type === "rect") ctx.roundRect ? ctx.roundRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1), 4) : ctx.rect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
      else { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); }
      ctx.stroke();
      if (el.type === "arrow") { const a = Math.atan2(y2 - y1, x2 - x1), L = 10 + el.w * 3; ctx.beginPath(); ctx.moveTo(x2 - L * Math.cos(a - 0.45), y2 - L * Math.sin(a - 0.45)); ctx.lineTo(x2, y2); ctx.lineTo(x2 - L * Math.cos(a + 0.45), y2 - L * Math.sin(a + 0.45)); ctx.stroke(); }
    }
  }
  function frame() {
    requestAnimationFrame(frame);
    if (!dirty) return; dirty = false;
    const d = cv.width / innerWidth;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    g.setTransform(d * S.cam.z, 0, 0, d * S.cam.z, d * S.cam.x, d * S.cam.y);
    for (const el of S.els) if (el.type === "pen" || el.type === "line" || el.type === "arrow" || el.type === "rect") { if (sel === el) { g.save(); g.shadowColor = "#8b7cff"; g.shadowBlur = 10; path(el); g.restore(); } else path(el); }
    if (live) path(live);
  }
  requestAnimationFrame(frame);
  // the dot grid sits behind everything, as a CSS background that follows the camera
  function drawGrid() {
    const step = [0, 24, 48, 96][grid] * S.cam.z;
    board.style.backgroundImage = grid ? "radial-gradient(circle, var(--dot) 1.3px, transparent 1.6px)" : "none";
    board.style.backgroundSize = `${step}px ${step}px`; board.style.backgroundPosition = `${S.cam.x}px ${S.cam.y}px`;
  }
  const _apply = applyCam; // keep the grid in step with the camera
  const camChanged = () => { _apply(); drawGrid(); };

  /* ---------- DOM things on the board: sheets, text, pictures ---------- */
  const nodes = new Map();
  function place(el) { const n = nodes.get(el.id); if (n) { n.style.left = el.x + "px"; n.style.top = el.y + "px"; } }
  function build(el) {
    let n;
    if (el.type === "text") {
      n = document.createElement("div"); n.className = "tbox" + (el.math ? " math" : ""); n.contentEditable = "true"; n.spellcheck = false;
      n.innerHTML = el.math ? mathHTML(el.t) : esc(el.t); n.style.color = inkOf(el.c);
      n.addEventListener("focus", () => { if (el.math) n.textContent = el.t; });
      n.addEventListener("blur", () => { const t = n.innerText.replace(/\n$/, ""); if (!t.trim()) { remove(el); return; } if (t !== el.t) { el.t = t; commit(); } if (el.math) n.innerHTML = mathHTML(el.t); });
    } else if (el.type === "img") {
      n = document.createElement("img"); n.className = "pic"; n.src = el.src; n.style.width = el.w + "px"; n.draggable = false; n.alt = "";
    } else if (el.type === "sheet") n = sheetNode(el);
    else if (el.type === "lesson") {
      n = document.createElement("div"); n.className = "sheet lessonsheet";
      n.innerHTML = `<div class="meta"><span>Lesson · ${esc(QS.T[el.key].name)}</span><span>${esc(QS.T[el.key].level)}</span></div><div class="q">${QS.LESSONS[el.key]}</div><div class="more"><button class="btn" data-try>Try one</button><button class="btn" data-del>Remove</button></div>`;
      n.querySelector("[data-try]").onclick = () => setQuestion(el.key, el.x + 480, el.y);
      n.querySelector("[data-del]").onclick = () => remove(el);
    }
    n.dataset.id = el.id; layer.append(n); nodes.set(el.id, n); place(el); return n;
  }
  function rebuild() { layer.innerHTML = ""; nodes.clear(); for (const el of S.els) if (!isInk(el)) build(el); dirty = true; }
  const isInk = (el) => el.type === "pen" || el.type === "line" || el.type === "arrow" || el.type === "rect";
  function remove(el) { S.els = S.els.filter((e) => e !== el); nodes.get(el.id)?.remove(); nodes.delete(el.id); if (sel === el) sel = null; commit(); }
  // typed maths: x^2 → x², sqrt(2) → √2, * → ×, pi → π
  const mathHTML = (t) => esc(t).replace(/\bsqrt\(([^()]*)\)/g, "√<span style=\"text-decoration:overline\">$1</span>").replace(/\^\(([^()]*)\)/g, "<sup>$1</sup>").replace(/\^(-?[\w.]+)/g, "<sup>$1</sup>").replace(/\*/g, "×").replace(/\bpi\b/g, "π").replace(/\btheta\b/g, "θ").replace(/&lt;=/g, "≤").replace(/&gt;=/g, "≥").replace(/!=/g, "≠").replace(/([a-zA-Z])_(\w)/g, "$1<sub>$2</sub>");

  /* ---------- history and saving ---------- */
  const snap = () => JSON.stringify(S.els);
  let last = "[]";
  function commit() { const now = snap(); if (now === last) return; undo.push(last); if (undo.length > 120) undo.shift(); redo.length = 0; last = now; dirty = true; save(); }
  function restore(json) { S.els = JSON.parse(json); last = json; sel = null; rebuild(); save(); }
  let saveT = 0;
  function save() { clearTimeout(saveT); saveT = setTimeout(() => { if (!store.set("board." + cur, S)) toast("This board is too big to save. Remove a picture."); const b = boards.find((x) => x.id === cur); if (b) b.updated = Date.now(); store.set("boards", boards); store.set("current", cur); }, 400); }
  function load(id) {
    cur = id; S = store.get("board." + id, { els: [], cam: { x: innerWidth / 2 - 240, y: 120, z: 1 } });
    last = snap(); undo.length = redo.length = 0; sel = null; rebuild(); camChanged(); store.set("current", cur); drawBoards();
  }

  /* ---------- pointer input ---------- */
  const pts = new Map(); let act = null, space = false;
  const layerLive = () => { const through = tool === "pen" || tool === "erase" || tool === "line" || tool === "arrow" || tool === "rect"; layer.style.pointerEvents = "none"; for (const n of layer.children) { n.style.pointerEvents = through ? "none" : "auto"; for (const k of n.querySelectorAll("input,button,select")) k.style.pointerEvents = "auto"; } };
  board.addEventListener("pointerdown", (e) => {
    if (e.target.closest("input,button,select,[contenteditable='true']:focus")) return;
    try { board.setPointerCapture(e.pointerId); } catch {} pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { if (live) { live = null; } const [a, b] = [...pts.values()]; act = { k: "pinch", d: Math.hypot(a[0] - b[0], a[1] - b[1]), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; return; }
    if (e.button === 1 || space || (e.pointerType === "touch" && tool === "select")) { act = { k: "pan", x: e.clientX, y: e.clientY }; board.classList.add("panning"); return; }
    if (e.button !== 0) return;
    const [wx, wy] = toWorld(e.clientX, e.clientY), pr = e.pressure && e.pointerType === "pen" ? e.pressure : 0.5;
    if (tool === "pen") { live = { id: uid(), type: "pen", c: color, w: SIZES[sizeI], p: [[wx, wy, pr]] }; act = { k: "pen" }; }
    else if (tool === "erase") { act = { k: "erase" }; eraseAt(wx, wy); }
    else if (tool === "line" || tool === "arrow" || tool === "rect") { live = { id: uid(), type: tool, c: color, w: SIZES[sizeI], r: [wx, wy, wx, wy] }; act = { k: "shape" }; }
    else if (tool === "text" || tool === "math") {
      const hit = e.target.closest(".tbox"); if (hit) return;
      const el = { id: uid(), type: "text", math: tool === "math", t: "", c: color, x: wx, y: wy - 18 }; S.els.push(el); const n = build(el); layerLive(); setTimeout(() => n.focus(), 0); e.preventDefault();
    } else if (tool === "select") {
      const n = e.target.closest("#layer > *"), el = n ? S.els.find((x) => x.id === n.dataset.id) : hitInk(wx, wy);
      select(el || null);
      if (el && !(n && e.target.closest(".q,.steps,.res") && el.type === "sheet" && !e.target.closest(".meta"))) act = { k: "move", el, x: wx, y: wy };
      else if (!el) act = { k: "pan", x: e.clientX, y: e.clientY };
    }
  });
  board.addEventListener("pointermove", (e) => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (!act) return;
    if (act.k === "pinch" && pts.size >= 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; S.cam.x += m[0] - act.m[0]; S.cam.y += m[1] - act.m[1]; act.m = m; zoomAt(m[0], m[1], d / act.d); act.d = d; camChanged(); return; }
    if (act.k === "pan") { S.cam.x += e.clientX - act.x; S.cam.y += e.clientY - act.y; act.x = e.clientX; act.y = e.clientY; camChanged(); return; }
    const [wx, wy] = toWorld(e.clientX, e.clientY);
    if (act.k === "pen" && live) { const co = e.getCoalescedEvents?.(); for (const c of co && co.length ? co : [e]) { const [x, y] = toWorld(c.clientX, c.clientY); const l = live.p[live.p.length - 1]; if (Math.hypot(x - l[0], y - l[1]) * S.cam.z > 1.2) live.p.push([x, y, c.pressure && c.pointerType === "pen" ? c.pressure : 0.5]); } dirty = true; }
    else if (act.k === "shape" && live) { live.r[2] = wx; live.r[3] = wy; if (e.shiftKey && live.type !== "rect") { const a = Math.round(Math.atan2(wy - live.r[1], wx - live.r[0]) / (Math.PI / 4)) * (Math.PI / 4), L = Math.hypot(wx - live.r[0], wy - live.r[1]); live.r[2] = live.r[0] + L * Math.cos(a); live.r[3] = live.r[1] + L * Math.sin(a); } dirty = true; }
    else if (act.k === "erase") eraseAt(wx, wy);
    else if (act.k === "move") { const dx = wx - act.x, dy = wy - act.y; act.x = wx; act.y = wy; moveBy(act.el, dx, dy); act.moved = true; }
  });
  const end = (e) => {
    pts.delete(e.pointerId); board.classList.remove("panning");
    if (!act) return;
    if (act.k === "pen" && live) { S.els.push(live); live = null; commit(); }
    else if (act.k === "shape" && live) { if (Math.hypot(live.r[2] - live.r[0], live.r[3] - live.r[1]) > 3) S.els.push(live); live = null; commit(); }
    else if (act.k === "erase" || (act.k === "move" && act.moved)) commit();
    else if (act.k === "pan" || act.k === "pinch") save();
    if (pts.size < 2) act = null;
  };
  board.addEventListener("pointerup", end); board.addEventListener("pointercancel", end);
  board.addEventListener("wheel", (e) => { e.preventDefault(); if (e.ctrlKey || e.metaKey) zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.01)); else { S.cam.x -= e.deltaX; S.cam.y -= e.deltaY; applyCam(); save(); } camChanged(); }, { passive: false });
  const near = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)); return Math.hypot(px - ax - t * dx, py - ay - t * dy); };
  function hitInk(x, y, r = 8 / S.cam.z) {
    for (let i = S.els.length - 1; i >= 0; i--) { const el = S.els[i];
      if (el.type === "pen") { for (let j = 0; j < el.p.length; j++) { const a = el.p[Math.max(0, j - 1)], b = el.p[j]; if (near(x, y, a[0], a[1], b[0], b[1]) < r + el.w) return el; } }
      else if (isInk(el)) { const [x1, y1, x2, y2] = el.r; if (el.type === "rect" ? [near(x, y, x1, y1, x2, y1), near(x, y, x2, y1, x2, y2), near(x, y, x2, y2, x1, y2), near(x, y, x1, y2, x1, y1)].some((d) => d < r + el.w) : near(x, y, x1, y1, x2, y2) < r + el.w) return el; } }
    return null;
  }
  function eraseAt(x, y) { const el = hitInk(x, y, 10 / S.cam.z); if (el) { S.els = S.els.filter((e) => e !== el); dirty = true; } }
  function moveBy(el, dx, dy) { if (el.type === "pen") el.p.forEach((p) => { p[0] += dx; p[1] += dy; }); else if (isInk(el)) { el.r[0] += dx; el.r[1] += dy; el.r[2] += dx; el.r[3] += dy; } else { el.x += dx; el.y += dy; place(el); } dirty = true; }
  function select(el) { sel = el; for (const n of layer.children) n.classList.toggle("sel", !!el && n.dataset.id === el.id); dirty = true; }

  /* ---------- toolbar ---------- */
  function setTool(t) {
    if (t === "pen" && tool === "pen") { sizeI = (sizeI + 1) % SIZES.length; $("#size-dot").style.transform = `scale(${[0.7, 1, 1.5][sizeI]})`; toast(["Thin", "Medium", "Thick"][sizeI] + " pen"); }
    tool = t; $$(".bar [data-tool]").forEach((b) => b.classList.toggle("on", b.dataset.tool === t));
    board.className = "t-" + t; if (t !== "select") select(null); layerLive();
  }
  $("#swatches").innerHTML = COLORS.map((c) => `<button data-c="${c}" title="${c === "ink" ? "Ink" : c}" class="${c === color ? "on" : ""}"><i style="background:${c === "ink" ? "var(--ink)" : c}"></i></button>`).join("");
  $("#swatches").addEventListener("click", (e) => { const b = e.target.closest("[data-c]"); if (!b) return; color = b.dataset.c; $$("#swatches button").forEach((x) => x.classList.toggle("on", x === b)); if (tool !== "pen" && tool !== "text" && tool !== "math" && !isShape(tool)) setTool("pen"); if (sel && isInk(sel)) { sel.c = color; commit(); } });
  const isShape = (t) => t === "line" || t === "arrow" || t === "rect";
  $("#bar").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.tool === "boards") return togglePanel("boards");
    if (b.dataset.tool) return setTool(b.dataset.tool);
    const a = b.dataset.act;
    if (a === "undo") doUndo(); else if (a === "redo") doRedo();
    else if (a === "clear") { if (!S.els.length) return; S.els = []; rebuild(); commit(); toast("Cleared. Undo brings it back."); }
    else if (a === "image") $("#file").click();
    else if (a === "export") exportPNG();
    else if (a === "grid") { grid = (grid + 1) % 4; store.set("grid", grid); drawGrid(); toast(["Grid off", "Small grid", "Medium grid", "Large grid"][grid]); }
    else if (a === "theme") { document.body.classList.toggle("dark"); store.set("theme", document.body.classList.contains("dark") ? "dark" : "light"); rebuild(); }
    else if (a === "full") document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
    else if (a === "calc") { $("#calc").hidden = !$("#calc").hidden; if (!$("#calc").hidden) $("#calc-in").focus(); }
    else if (a === "tutor") togglePanel("tutor");
  });
  const doUndo = () => { if (!undo.length) return; redo.push(last); restore(undo.pop()); };
  const doRedo = () => { if (!redo.length) return; undo.push(last); restore(redo.pop()); };
  function togglePanel(id) { const p = $("#" + id), show = p.hidden; $$(".panel").forEach((x) => (x.hidden = true)); p.hidden = !show; }
  $$("[data-close]").forEach((b) => b.addEventListener("click", () => (b.closest(".panel,.calc").hidden = true)));
  $$(".zoom button").forEach((b) => b.addEventListener("click", () => { const z = +b.dataset.z; if (!z) { zoomAt(innerWidth / 2, innerHeight / 2, 1 / S.cam.z); } else zoomAt(innerWidth / 2, innerHeight / 2, z > 0 ? 1.2 : 1 / 1.2); camChanged(); }));
  addEventListener("keydown", (e) => {
    const typing = e.target.closest?.("input,textarea,select,[contenteditable='true']");
    if (e.key === " " && !typing) { space = true; board.classList.add("pan"); e.preventDefault(); return; }
    if (typing) { if (e.key === "Escape") e.target.blur(); return; }
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === "z") { e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); return; }
    if ((e.ctrlKey || e.metaKey) && k === "y") { e.preventDefault(); doRedo(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if ((k === "delete" || k === "backspace") && sel) { remove(sel); return; }
    const map = { s: "select", d: "pen", e: "erase", t: "text", m: "math", l: "line", a: "arrow", r: "rect" };
    if (map[k]) setTool(map[k]);
    else if (k === "b") togglePanel("boards"); else if (k === "c") togglePanel("tutor");
    else if (k === "x") exportPNG(); else if (k === "g") $("[data-act=grid]").click(); else if (k === "n") $("[data-act=theme]").click();
    else if (k === "f") $("[data-act=full]").click(); else if (k === "k") $("[data-act=calc]").click();
    else if (k === "escape") { select(null); $$(".panel").forEach((x) => (x.hidden = true)); }
  });
  addEventListener("keyup", (e) => { if (e.key === " ") { space = false; board.classList.remove("pan"); } });

  /* pictures: from the button, a drop or a paste */
  function addImage(file, at) {
    if (!file || !file.type.startsWith("image/")) return;
    const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => {
      const max = 1200, s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = im.width * s; c.height = im.height * s; c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      const [x, y] = at || toWorld(innerWidth / 2 - 200, innerHeight / 2 - 150);
      const el = { id: uid(), type: "img", src: c.toDataURL("image/jpeg", 0.85), x, y, w: Math.min(520, c.width) }; S.els.push(el); build(el); layerLive(); commit();
    }; im.src = r.result; }; r.readAsDataURL(file);
  }
  $("#file").addEventListener("change", (e) => { addImage(e.target.files[0]); e.target.value = ""; });
  board.addEventListener("dragover", (e) => e.preventDefault());
  board.addEventListener("drop", (e) => { e.preventDefault(); addImage(e.dataTransfer.files[0], toWorld(e.clientX, e.clientY)); });
  addEventListener("paste", (e) => { if (e.target.closest?.("input,[contenteditable='true']")) return; const f = [...(e.clipboardData?.files || [])][0]; if (f) addImage(f); });

  /* ---------- picture of a region, for saving and for the AI ---------- */
  function boundsOf(els) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const grow = (x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
    for (const el of els) { if (el.type === "pen") el.p.forEach((p) => grow(p[0], p[1])); else if (isInk(el)) { grow(el.r[0], el.r[1]); grow(el.r[2], el.r[3]); } else { const n = nodes.get(el.id); grow(el.x, el.y); grow(el.x + (n?.offsetWidth || 200), el.y + (n?.offsetHeight || 100)); } }
    return isFinite(x0) ? [x0 - 30, y0 - 30, x1 + 30, y1 + 30] : null;
  }
  function wrapText(ctx, t, x, y, w, lh) { let line = "", yy = y; for (const word of t.split(" ")) { const test = line ? line + " " + word : word; if (ctx.measureText(test).width > w && line) { ctx.fillText(line, x, yy); line = word; yy += lh; } else line = test; } if (line) ctx.fillText(line, x, yy); return yy + lh; }
  function render(els, maxSide = 2400) {
    const b = boundsOf(els); if (!b) return null;
    const [x0, y0, x1, y1] = b, s = Math.min(2, maxSide / Math.max(x1 - x0, y1 - y0)), c = document.createElement("canvas"); c.width = (x1 - x0) * s; c.height = (y1 - y0) * s;
    const ctx = c.getContext("2d"), css = getComputedStyle(document.body);
    ctx.fillStyle = css.getPropertyValue("--bg").trim(); ctx.fillRect(0, 0, c.width, c.height); ctx.setTransform(s, 0, 0, s, -x0 * s, -y0 * s);
    for (const el of els) {
      if (isInk(el)) { path(el, ctx); continue; }
      const n = nodes.get(el.id), w = n?.offsetWidth || 300, h = n?.offsetHeight || 60;
      if (el.type === "img" && n?.complete) ctx.drawImage(n, el.x, el.y, w, h);
      else if (el.type === "text") { ctx.fillStyle = inkOf(el.c); ctx.font = el.math ? "italic 26px 'Times New Roman', serif" : "30px Caveat, cursive"; el.t.split("\n").forEach((l, i) => ctx.fillText(el.math ? strip(mathHTML(l)) : l, el.x + 4, el.y + 28 + i * 36)); }
      else if (el.type === "sheet" || el.type === "lesson") {
        ctx.fillStyle = css.getPropertyValue("--sheet").trim(); ctx.strokeStyle = css.getPropertyValue("--sheet-line").trim(); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(el.x, el.y, w, h, 14) : ctx.rect(el.x, el.y, w, h); ctx.fill(); ctx.stroke();
        ctx.fillStyle = css.getPropertyValue("--text").trim(); ctx.font = "600 17px Inter, sans-serif";
        let yy = wrapText(ctx, el.type === "sheet" ? el.q.text : strip(QS.LESSONS[el.key]), el.x + 20, el.y + 34, w - 40, 24);
        if (el.type === "sheet" && el.a) { ctx.font = "15px 'Geist Mono', monospace"; ctx.fillText("Answer: " + el.a + (el.res ? `  (${el.res.got}/${el.q.marks})` : ""), el.x + 20, yy + 8); }
      }
    }
    return c;
  }
  function exportPNG() { const c = render(S.els); if (!c) return toast("The board is empty."); const a = document.createElement("a"); a.download = (boards.find((b) => b.id === cur)?.name || "board") + ".png"; a.href = c.toDataURL("image/png"); a.click(); toast("Saved as a picture."); }

  /* ---------- boards ---------- */
  function drawBoards() {
    $("#board-list").innerHTML = boards.slice().sort((a, b) => b.updated - a.updated).map((b) => `<button data-b="${b.id}" class="${b.id === cur ? "on" : ""}"><span>${esc(b.name)}<br><small>${new Date(b.updated).toLocaleDateString()}</small></span><span class="del" data-del="${b.id}" title="Delete">×</span></button>`).join("");
  }
  $("#board-list").addEventListener("click", (e) => {
    const d = e.target.closest("[data-del]"); if (d) { if (boards.length < 2) return toast("Keep at least one board."); if (!confirm("Delete this board? It can't be brought back.")) return; boards = boards.filter((b) => b.id !== d.dataset.del); localStorage.removeItem("margin.board." + d.dataset.del); store.set("boards", boards); if (cur === d.dataset.del) load(boards[0].id); else drawBoards(); return; }
    const b = e.target.closest("[data-b]"); if (b && b.dataset.b !== cur) load(b.dataset.b);
  });
  $("#board-list").addEventListener("dblclick", (e) => { const b = e.target.closest("[data-b]"); if (!b) return; const x = boards.find((z) => z.id === b.dataset.b), n = prompt("Name this board", x.name); if (n) { x.name = n.slice(0, 60); store.set("boards", boards); drawBoards(); } });
  $("#new-board").addEventListener("click", () => { const b = { id: uid(), name: "Board " + (boards.length + 1), updated: Date.now() }; boards.push(b); store.set("boards", boards); load(b.id); toast("New board. Double-click its name to rename it."); });

  /* ---------- answers ---------- */
  // a small, safe expression reader: numbers, + − × ÷ ^, brackets, sqrt, trig, ln, log, pi, e
  function evaluate(src, deg = false) {
    let s = String(src).toLowerCase().replace(/[£$%°]|cm|m\b|degrees?/g, "").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/π/g, "pi").replace(/√/g, "sqrt").replace(/\s+/g, "");
    let i = 0;
    const peek = () => s[i], eat = (c) => (s[i] === c ? (i++, true) : false);
    const F = { sqrt: Math.sqrt, sin: (x) => Math.sin(deg ? (x * Math.PI) / 180 : x), cos: (x) => Math.cos(deg ? (x * Math.PI) / 180 : x), tan: (x) => Math.tan(deg ? (x * Math.PI) / 180 : x), asin: (x) => (deg ? (Math.asin(x) * 180) / Math.PI : Math.asin(x)), acos: (x) => (deg ? (Math.acos(x) * 180) / Math.PI : Math.acos(x)), atan: (x) => (deg ? (Math.atan(x) * 180) / Math.PI : Math.atan(x)), ln: Math.log, log: Math.log10, abs: Math.abs };
    function atom() {
      if (eat("(")) { const v = expr(); eat(")"); return v; }
      if (eat("-")) return -power();
      if (eat("+")) return power();
      const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/.exec(s.slice(i)); if (m) { i += m[0].length; return parseFloat(m[0]); }
      const w = /^[a-z]+/.exec(s.slice(i)); if (w) { const name = w[0]; i += name.length;
        if (name === "pi") return Math.PI; if (name === "e") return Math.E; if (name === "ans") return evaluate.ans || 0;
        if (F[name]) { const v = eat("(") ? (() => { const x = expr(); eat(")"); return x; })() : power(); return F[name](v); }
        throw new Error("?"); }
      throw new Error("?");
    }
    function power() { let b = atom(); if (eat("^")) b = b ** unary(); return b; }
    function unary() { if (eat("-")) return -unary(); return power(); }
    function term() { let v = unary(); for (;;) { if (eat("*")) v *= unary(); else if (eat("/")) v /= unary(); else if (peek() && /[\d(a-z.]/.test(peek())) v *= unary(); else return v; } }
    function expr() { let v = term(); for (;;) { if (eat("+")) v += term(); else if (eat("-")) v -= term(); else return v; } }
    const v = expr(); if (i < s.length) throw new Error("?"); return v;
  }
  function readAnswer(q, raw) {
    let t = String(raw).trim().replace(/^\(|\)$/g, "").replace(/[a-zθ]\s*=\s*/gi, (m) => (/^[ei]/i.test(m) ? m : "")).replace(/\bor\b|\band\b|;/gi, ",");
    if (q.key === "complex") { const m = /^\s*([+-−]?\s*[\d.]+)?\s*([+-−])\s*([\d.]*)\s*i\s*$/i.exec(t.replace(/\s/g, "")); if (m) { const re = parseFloat((m[1] || "0").replace("−", "-")), im = parseFloat((m[2] === "+" ? "" : "-") + (m[3] || "1")); return [re, im]; } }
    if (q.key === "surds") { const m = /^\s*(\d+)\s*(?:√|sqrt)\s*\(?(\d+)\)?\s*$/i.exec(t); if (m) return [+m[1], +m[2]]; }
    return t.split(",").map((x) => x.trim()).filter(Boolean).map((x) => evaluate(x));
  }
  function mark(q, raw) {
    let got; try { got = readAnswer(q, raw); } catch { return { ok: false, got: 0, why: "Margin couldn't read that. Use numbers, fractions like 3/4, and commas between answers." }; }
    if (!got.length || got.some((v) => !isFinite(v))) return { ok: false, got: 0, why: "Margin couldn't read that. Use numbers, fractions like 3/4, and commas between answers." };
    const need = q.ans.slice(), left = got.slice(); let right = 0;
    need.forEach((v, k) => { const j = q.any ? left.findIndex((x) => Math.abs(x - v) <= q.tol) : Math.abs(left[k] - v) <= q.tol ? k : -1; if (j >= 0) { right++; if (q.any) left.splice(j, 1); } });
    const ok = right === need.length && got.length === need.length, marks = ok ? q.marks : Math.floor((q.marks - 1) * (right / need.length));
    return { ok, got: marks, why: ok ? "" : right ? `${right} of ${need.length} right.` : got.length !== need.length ? `This one needs ${need.length} value${need.length > 1 ? "s" : ""}.` : "" };
  }

  /* ---------- sheets ---------- */
  const prog = store.get("progress", {});
  function sheetNode(el) {
    const q = el.q, n = document.createElement("div"); n.className = "sheet";
    n.innerHTML = `<div class="meta"><span>${esc(q.topic)}</span><span>${esc(q.level)} · ${q.marks} marks</span></div><div class="q">${q.q}</div>
      <form class="ansrow"><input placeholder="${esc(q.form)}" aria-label="Your answer" value="${esc(el.a || "")}"><button class="btn main">Mark</button></form>
      <div class="res"></div><ol class="steps" hidden>${q.steps.map((s) => `<li>${s}</li>`).join("")}</ol>
      <div class="more"><button class="btn" type="button" data-hint>Hint</button><button class="btn" type="button" data-show>Show the working</button><button class="btn" type="button" data-ai>Mark my handwriting</button><button class="btn" type="button" data-next>Another like this</button><button class="btn" type="button" data-del>Remove</button></div>`;
    const res = n.querySelector(".res"), steps = n.querySelector(".steps"), input = n.querySelector("input");
    const showRes = () => { if (!el.res) return; res.className = "res " + (el.res.ok ? "ok" : "no"); res.innerHTML = el.res.ok ? `<b>Right.</b> ${el.res.got} out of ${q.marks}.` : `<b>Not yet.</b> ${el.res.got} out of ${q.marks}. ${esc(el.res.why || "")}`; };
    showRes(); if (el.shown) steps.hidden = false;
    n.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault(); el.a = input.value; if (!el.a.trim()) return input.focus();
      el.res = mark(q, el.a); showRes();
      const p = (prog[q.key] ||= { tries: 0, right: 0, marks: 0, of: 0 }); p.tries++; p.marks += el.res.got; p.of += q.marks; if (el.res.ok) p.right++; store.set("progress", prog); drawProgress();
      if (!el.res.ok && el.res.got === 0 && !el.hinted) { el.hinted = true; res.innerHTML += `<br>Start here: ${q.steps[0]}`; }
      commit();
    });
    n.querySelector("[data-hint]").onclick = () => { const k = (el.hints = (el.hints || 0) + 1); res.className = "res"; res.innerHTML = `Step ${Math.min(k, q.steps.length)}: ${q.steps[Math.min(k, q.steps.length) - 1]}`; };
    n.querySelector("[data-show]").onclick = () => { el.shown = !el.shown; steps.hidden = !el.shown; commit(); };
    n.querySelector("[data-next]").onclick = () => setQuestion(q.key, el.x, el.y + n.offsetHeight + 40);
    n.querySelector("[data-del]").onclick = () => remove(el);
    n.querySelector("[data-ai]").onclick = () => aiMark(el);
    return n;
  }
  function setQuestion(key, x, y) {
    if (!key || key === "mixed") { const L = topicsFor($("#subject").value); key = L[Math.floor(Math.random() * L.length)]; }
    const q = QS.make(key), [wx, wy] = x != null ? [x, y] : toWorld(innerWidth < 720 ? 16 : Math.max(70, innerWidth * 0.08), Math.max(80, innerHeight * 0.14));
    const el = { id: uid(), type: "sheet", q, x: wx, y: wy }; S.els.push(el); build(el); layerLive(); commit();
    if (x != null) { const sx = wx * S.cam.z + S.cam.x, sy = wy * S.cam.z + S.cam.y; if (sy > innerHeight - 200 || sx > innerWidth - 200) { S.cam.x -= sx - innerWidth * 0.1; S.cam.y -= sy - innerHeight * 0.15; camChanged(); } }
    lastSheet = el; return el;
  }
  let lastSheet = null;

  /* ---------- the examiner panel ---------- */
  const topicsFor = (subj) => Object.keys(QS.T).filter((k) => QS.SUBJECTS[subj].includes(QS.T[k].level));
  $("#subject").innerHTML = Object.keys(QS.SUBJECTS).map((s) => `<option>${s}</option>`).join("");
  $("#subject").value = store.get("subject", "A-level Maths");
  const fillTopics = () => { $("#topic").innerHTML = `<option value="mixed">Mixed</option>` + topicsFor($("#subject").value).map((k) => `<option value="${k}">${esc(QS.T[k].name)} (${QS.T[k].level})</option>`).join(""); };
  fillTopics(); $("#subject").addEventListener("change", () => { store.set("subject", $("#subject").value); fillTopics(); drawLessons(); drawProgress(); });
  $("#set-q").addEventListener("click", () => { setQuestion($("#topic").value); if (innerWidth < 720) $("#tutor").hidden = true; });
  $$(".tabs button").forEach((b) => b.addEventListener("click", () => { $$(".tabs button").forEach((x) => x.classList.toggle("on", x === b)); $$("#tutor [data-pane]").forEach((p) => (p.hidden = p.dataset.pane !== b.dataset.tab)); }));
  function drawLessons() { $("#lessons").innerHTML = topicsFor($("#subject").value).map((k) => `<div class="lesson"><b>${esc(QS.T[k].name)}</b><p>${QS.LESSONS[k]}</p><button class="btn" data-l="${k}">Put it on the board</button></div>`).join(""); }
  $("#lessons").addEventListener("click", (e) => { const b = e.target.closest("[data-l]"); if (!b) return; const [x, y] = toWorld(innerWidth < 720 ? 16 : Math.max(70, innerWidth * 0.08), innerHeight * 0.15); const el = { id: uid(), type: "lesson", key: b.dataset.l, x, y }; S.els.push(el); build(el); layerLive(); commit(); });
  function drawProgress() {
    const L = topicsFor($("#subject").value), done = L.filter((k) => prog[k]);
    $("#progress").innerHTML = (done.length ? "" : `<p class="fine">Nothing marked yet. Every answer you mark shows up here.</p>`) + L.map((k) => { const p = prog[k] || { tries: 0, marks: 0, of: 0 }, pc = p.of ? Math.round((p.marks / p.of) * 100) : 0; return `<div class="prog"><span style="text-align:left;color:var(--text);font-family:var(--sans);font-size:14px">${esc(QS.T[k].name)}</span><i><b style="width:${pc}%"></b></i><span>${p.of ? pc + "%" : "–"}</span></div>`; }).join("");
  }
  $("#reset-prog").addEventListener("click", () => { if (!confirm("Clear your progress? This can't be undone.")) return; for (const k in prog) delete prog[k]; store.set("progress", prog); drawProgress(); });
  drawLessons(); drawProgress();

  /* ---------- your AI ---------- */
  const DEF = { anthropic: "claude-sonnet-5-6", openai: "gpt-4.1-mini", gemini: "gemini-2.5-flash", local: "llama3.2-vision" };
  let ai = store.get("ai", { prov: "anthropic", model: DEF.anthropic, key: "", url: "" });
  const aiReady = () => !!(ai.prov === "local" ? ai.url : ai.key);
  function showAI() { $("#ai-prov").value = ai.prov; $("#ai-model").value = ai.model || DEF[ai.prov]; $("#ai-key").value = ai.key ? "••••••••" : ""; $("#ai-url").value = ai.url || ""; $("#ai-url-l").hidden = ai.prov !== "local"; $("#ai-key").placeholder = ai.prov === "local" ? "Optional" : "Paste a key"; }
  $("#ai-prov").addEventListener("change", () => { ai = { ...ai, prov: $("#ai-prov").value, model: DEF[$("#ai-prov").value] }; showAI(); });
  $("#ai-save").addEventListener("click", () => { const k = $("#ai-key").value.trim(); ai = { prov: $("#ai-prov").value, model: $("#ai-model").value.trim() || DEF[$("#ai-prov").value], key: k && !k.startsWith("•") ? k : ai.key, url: $("#ai-url").value.trim().replace(/\/$/, "") }; store.set("ai", ai); showAI(); toast(aiReady() ? "Saved. Margin can read handwriting now." : "Saved, but there's no key yet."); });
  $("#ai-forget").addEventListener("click", () => { ai = { prov: ai.prov, model: DEF[ai.prov], key: "", url: "" }; store.set("ai", ai); showAI(); toast("Forgotten."); });
  showAI();
  async function askAI(system, text, png) {
    const p = ai.prov, model = ai.model || DEF[p];
    if (p === "anthropic") {
      const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "content-type": "application/json", "x-api-key": ai.key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
        body: JSON.stringify({ model, max_tokens: 1200, system, messages: [{ role: "user", content: [...(png ? [{ type: "image", source: { type: "base64", media_type: "image/png", data: png } }] : []), { type: "text", text }] }] }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || r.status); return j.content?.map((c) => c.text || "").join("") || "";
    }
    if (p === "gemini") {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": ai.key },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [...(png ? [{ inline_data: { mime_type: "image/png", data: png } }] : []), { text }] }] }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || r.status); return j.candidates?.[0]?.content?.parts?.map((x) => x.text || "").join("") || "";
    }
    const base = p === "local" ? ai.url : "https://api.openai.com/v1";
    const r = await fetch(base + "/chat/completions", { method: "POST", headers: { "content-type": "application/json", ...(ai.key ? { authorization: "Bearer " + ai.key } : {}) },
      body: JSON.stringify({ model, messages: [{ role: "system", content: system }, { role: "user", content: [{ type: "text", text }, ...(png ? [{ type: "image_url", image_url: { url: "data:image/png;base64," + png } }] : [])] }] }) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || r.status); return j.choices?.[0]?.message?.content || "";
  }
  const SYS = "You are a fair, encouraging maths examiner for UK students. Reply in plain text, no markdown headings, under 180 words. Use the mark scheme you are given.";
  const chat = $("#chat"), say = (t, cls = "") => { const d = document.createElement("div"); d.className = "msg " + cls; d.textContent = t; chat.append(d); chat.scrollTop = chat.scrollHeight; return d; };
  async function aiMark(el) {
    togglePanel("tutor"); $("#tutor").hidden = false; $$(".tabs button")[0].click();
    if (!aiReady()) { say("To read handwriting, connect your AI in the Your AI tab. Typed answers are marked without it."); return; }
    const n = nodes.get(el.id), [sx0, sy0, sx1, sy1] = [el.x - 40, el.y - 40, el.x + (n?.offsetWidth || 460) + 900, el.y + (n?.offsetHeight || 200) + 700];
    const near = S.els.filter((e) => e === el || (isInk(e) && (() => { const b = boundsOf([e]); return b && b[2] > sx0 && b[0] < sx1 && b[3] > sy0 && b[1] < sy1; })()) || (e.type === "text" && e.x > sx0 && e.x < sx1 && e.y > sy0 && e.y < sy1));
    if (near.length < 2) { say("There's no working next to this sheet yet. Write it on the board beside or below the question, then press the button again."); return; }
    const c = render(near, 1400), png = c.toDataURL("image/png").split(",")[1];
    const w = say("Reading your working…", "wait");
    try {
      const t = await askAI(SYS, `Question (${el.q.marks} marks): ${el.q.text}\nCorrect answer: ${el.q.ans.join(", ")}\nMark scheme: ${el.q.steps.map(strip).join(" | ")}\n\nThe picture shows the student's handwritten working next to the question. Read it line by line. Say what mark out of ${el.q.marks} it earns, which lines are right, and where the first mistake is, if any. Don't just give the answer away if they went wrong; point them at the step to redo.`, png);
      w.className = "msg"; w.textContent = t.trim();
    } catch (e) { w.className = "msg"; w.textContent = "The AI didn't answer: " + e.message + ". Check the key and model in the Your AI tab."; }
  }
  $("#ask").addEventListener("submit", async (e) => {
    e.preventDefault(); const t = $("#ask-in").value.trim(); if (!t) return; $("#ask-in").value = ""; say(t, "me");
    if (!aiReady()) { say("Connect your AI in the Your AI tab to ask questions. Every sheet already has hints and the full working."); return; }
    const q = lastSheet || [...S.els].reverse().find((x) => x.type === "sheet"), w = say("Thinking…", "wait");
    try { const a = await askAI(SYS + " Help the student understand; give hints before full answers.", (q ? `Current question: ${q.q.text}\nMark scheme: ${q.q.steps.map(strip).join(" | ")}\n\n` : "") + "Student asks: " + t); w.className = "msg"; w.textContent = a.trim(); }
    catch (err) { w.className = "msg"; w.textContent = "The AI didn't answer: " + err.message; }
  });

  /* ---------- calculator ---------- */
  const KEYS = ["7", "8", "9", "÷", "(", "4", "5", "6", "×", ")", "1", "2", "3", "−", "^", "0", ".", "π", "+", "√", "sin", "cos", "tan", "ln", "C", "⌫", "ans", "e", "log", "="];
  $("#calc-keys").innerHTML = KEYS.map((k) => `<button type="button" class="${k === "=" ? "eq" : ""}">${k}</button>`).join("");
  const calcRun = () => { try { const v = evaluate($("#calc-in").value, $("#calc-deg").checked); evaluate.ans = v; $("#calc-out").textContent = Number.isInteger(v) ? v : +v.toPrecision(12); } catch { $("#calc-out").textContent = "…"; } };
  $("#calc-keys").addEventListener("click", (e) => { const k = e.target.closest("button")?.textContent; if (!k) return; const inp = $("#calc-in");
    if (k === "=") calcRun(); else if (k === "C") { inp.value = ""; $("#calc-out").textContent = "0"; } else if (k === "⌫") inp.value = inp.value.slice(0, -1);
    else inp.value += ["sin", "cos", "tan", "ln", "log", "√"].includes(k) ? k + "(" : k; if (k !== "=") calcRun(); inp.focus(); });
  $("#calc-in").addEventListener("input", calcRun); $("#calc-in").addEventListener("keydown", (e) => { if (e.key === "Enter") calcRun(); });
  $("#calc-deg").addEventListener("change", calcRun);

  /* ---------- start ---------- */
  load(cur); setTool("pen");
  if (!store.get("seen", false)) {
    $("#intro").hidden = false;
    $("#intro-go").onclick = () => { $("#intro").hidden = true; store.set("seen", true); setQuestion("mixed"); };
    $("#intro-skip").onclick = () => { $("#intro").hidden = true; store.set("seen", true); };
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) store.set("board." + cur, S); });
})();
