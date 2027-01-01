/* upwraps — the 3D scene behind the tour (three.js, WebGL).
   Every project gets a real 3D model. They gather in the "Everything" collage,
   then each one flies in on its own stop. main.js writes window.TOUR (scroll + cursor). */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const S = window.SITE, TOUR = window.TOUR;
const cvs = document.getElementById("gl");
const renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true, alpha: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.set(0, 0, 14);
const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 7, 9); scene.add(key);
const rim = new THREE.DirectionalLight(0x9ab8ff, 1.2); rim.position.set(-6, 2, -4); scene.add(rim);
scene.add(new THREE.AmbientLight(0xffffff, 0.25));
const ANISO = renderer.capabilities.getMaxAnisotropy();

/* ---------- helpers ---------- */
let seed = 1234567;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[(rnd() * a.length) | 0];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const ease = (t) => 1 - Math.pow(1 - t, 3);

/* live: the picture is drawn again with the time (seconds) while its model is on screen */
const LIVE = [];
function canvasTex(w, h, draw, { pixel = false, live = false } = {}) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (live) { t.userData.live = { g, w, h, draw, tex: t, last: -1, item: null }; LIVE.push(t.userData.live); }
  t.colorSpace = THREE.SRGBColorSpace;
  if (pixel) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = ANISO; }   // crisp up close, smooth far away
  else t.anisotropy = ANISO;
  return t;
}
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const txt = (g, s, x, y, font, color, align = "left", base = "alphabetic") => { g.font = font; g.fillStyle = color; g.textAlign = align; g.textBaseline = base; g.fillText(s, x, y); };
const F = (w, s) => `${w} ${s}px Inter, system-ui, sans-serif`;
const M = (w, s) => `${w} ${s}px "Geist Mono", ui-monospace, monospace`;
const rbox = (w, h, d, r, mat, seg = 4) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2)), mat);
const std = (o) => new THREE.MeshStandardMaterial(o);
const unlit = (map, o = {}) => new THREE.MeshBasicMaterial({ map, toneMapped: false, ...o });
// a flat rounded rectangle with 0..1 UVs (screens, glass)
function roundedPlane(w, h, r, seg = 10) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const geo = new THREE.ShapeGeometry(s, seg), p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - x) / w, (p.getY(i) - y) / h);
  return geo;
}
// centre a model and scale it so its biggest side is 1
function normalize(obj) {
  const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const k = 1 / Math.max(size.x, size.y);
  obj.position.sub(c).multiplyScalar(k); obj.scale.multiplyScalar(k);
  const wrap = new THREE.Group(); wrap.add(obj);
  wrap.userData.aspect = size.x / size.y;   // width / height
  return wrap;
}

/* ---------- pixel textures (16x16, like the real game) ---------- */
const pix = (fn) => canvasTex(16, 16, (g) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = fn(x, y); g.fillRect(x, y, 1, 1); } }, { pixel: true });
const DIRT = ["#866043", "#79553a", "#966c4a", "#6b4a30", "#866043", "#5d4029"];
const GRASS = ["#5d9b3b", "#6aab45", "#4f8a31", "#78b84f", "#5a9638", "#64a33f"];
const STONE = ["#6b6b6b", "#747474", "#5e5e5e", "#7d7d7d", "#686868"];
const T = {};
function pixelSet() {
  T.dirt = pix(() => pick(DIRT));
  T.top = pix(() => pick(GRASS));
  const depth = Array.from({ length: 16 }, () => 2 + (rnd() < 0.55 ? 1 : 0) + (rnd() < 0.25 ? 1 : 0));
  T.side = pix((x, y) => (y < depth[x] ? pick(GRASS) : y === depth[x] && rnd() < 0.3 ? "#4b7a2c" : pick(DIRT)));
  T.stone = pix(() => pick(STONE));
  const ore = (cols) => { const spots = new Set(); for (let i = 0; i < 4; i++) { const x = 2 + (rnd() * 11) | 0, y = 2 + (rnd() * 11) | 0; [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b]) => rnd() < 0.85 && spots.add((y + b) * 16 + x + a)); } return pix((x, y) => (spots.has(y * 16 + x) ? pick(cols) : pick(STONE))); };
  T.diamond = ore(["#5decf5", "#2fc8d6", "#a8f7fb"]); T.iron = ore(["#d8af93", "#c49a7c", "#e6c4a8"]); T.coal = ore(["#1d1d1d", "#2a2a2a"]);
  T.log = pix((x) => (x % 4 === 0 ? "#4d3a22" : pick(["#6b5233", "#5e4729", "#735a38"])));
  T.logTop = pix((x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return d > 6.5 ? "#5e4729" : d % 2 < 1 ? "#a8875a" : "#b8966a"; });
  T.leaf = pix(() => (rnd() < 0.18 ? "#1f4d16" : pick(["#3f7f2a", "#4a8f32", "#367024", "#57a03b"])));
  T.water = pix(() => pick(["#3f76e4", "#4682ea", "#3a6fd8", "#4d8af0"]));
  T.sand = pix(() => pick(["#dbd3a0", "#e3dbac", "#cfc794", "#d8cf9c"]));
}
const pmat = (map, o = {}) => std({ map, roughness: 1, metalness: 0, ...o });

/* ===================================================================
   MODELS
   =================================================================== */

/* Dihrill: a dirt block (grass on top), straight out of the game */
function grassBlock() {
  const mats = [pmat(T.side), pmat(T.side), pmat(T.top), pmat(T.dirt), pmat(T.side), pmat(T.side)];
  const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mats);
  const g = new THREE.Group(); g.add(m);
  return normalize(g);
}

/* TI-84 Evo with Evo AI running in the Python app */
function calculator(accent) {
  const W = 1, H = 2.15, D = 0.14, z0 = D / 2;
  const g = new THREE.Group();
  g.add(rbox(W, H, D, 0.1, new THREE.MeshPhysicalMaterial({ color: 0x17191f, roughness: 0.38, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.18 }), 8));
  const band = rbox(W + 0.018, H + 0.018, D * 0.62, 0.11, std({ color: 0xa7adb6, roughness: 0.28, metalness: 0.92 }), 8); band.position.z = -0.012; g.add(band);
  const plate = rbox(W - 0.05, H * 0.56, 0.012, 0.06, new THREE.MeshPhysicalMaterial({ color: 0x20232b, roughness: 0.5, metalness: 0.1, clearcoat: 0.6, clearcoatRoughness: 0.4 }), 4); plate.position.set(0, -0.445, z0 + 0.001); g.add(plate);
  // printed face: bezel, brand, small 2nd/alpha labels above keys
  const PX = 1100, s = PX / W;
  const keys = [];
  const fnRow = ["y=", "window", "zoom", "trace", "graph"];
  const ROWS = [
    ["math", "apps", "prgm", "vars", "clear"], ["x⁻¹", "sin", "cos", "tan", "^"], ["x²", ",", "(", ")", "÷"],
    ["log", "7", "8", "9", "×"], ["ln", "4", "5", "6", "−"], ["sto→", "1", "2", "3", "+"], ["on", "0", ".", "(−)", "enter"]];
  const SND = { math: "test", apps: "angle", prgm: "draw", vars: "distr", clear: "", "x⁻¹": "matrix", sin: "sin⁻¹", cos: "cos⁻¹", tan: "tan⁻¹", "^": "π", "x²": "√", ",": "EE", "(": "{", ")": "}", "÷": "e", log: "10ˣ", "7": "u", "8": "v", "9": "w", "×": "[", ln: "eˣ", "4": "L4", "5": "L5", "6": "L6", "−": "]", "sto→": "rcl", "1": "L1", "2": "L2", "3": "L3", "+": "mem", on: "off", "0": "catalog", ".": "i", "(−)": "ans", enter: "entry", mode: "quit", del: "ins", "X,T,θ,n": "link", stat: "list" };
  const ALP = "ABC D E F G H I J K L M N O P Q R S T U V W X Y Z θ".split(" ").join("").split("");
  const cols = [-0.38, -0.19, 0, 0.19, 0.38];
  // layout in face units (y up, centre origin)
  fnRow.forEach((l, i) => keys.push({ l, x: cols[i], y: 0.235, w: 0.158, h: 0.05, kind: "fn" }));
  [["2nd", "mode", "del"], ["alpha", "X,T,θ,n", "stat"]].forEach((row, r) => row.forEach((l, c) => keys.push({ l, x: cols[c], y: 0.12 - r * 0.118, w: 0.158, h: 0.072, kind: l === "2nd" ? "blue" : l === "alpha" ? "green" : "dark" })));
  let ai = 0;
  ROWS.forEach((row, r) => row.forEach((l, c) => {
    const num = /^[0-9.]$/.test(l) || l === "(−)";
    const k = { l, x: cols[c], y: -0.135 - r * 0.122, w: 0.158, h: num ? 0.088 : 0.078, kind: num ? "num" : c === 4 ? "op" : "dark" };
    if (r >= 0 && !(r === 6) && !(r === 0 && c > 2) && l !== "clear") k.alpha = ALP[ai++];
    keys.push(k);
  }));
  const face = canvasTex(PX, Math.round(H * s), (c, w, h) => {
    const X = (u) => w / 2 + u * s, Y = (v) => h / 2 - v * s;
    c.fillStyle = "rgba(0,0,0,0)"; c.clearRect(0, 0, w, h);
    // screen bezel
    rr(c, X(-0.46), Y(0.99), 0.92 * s, 0.7 * s, 26); c.fillStyle = "#0b0c0f"; c.fill();
    txt(c, "TI-84 Evo", X(-0.44), Y(1.025), F(800, 36), "#f4f5f8");
    txt(c, "COLOR · PYTHON · AI", X(-0.44), Y(-1.03), F(700, 18), "rgba(255,255,255,.35)");
    txt(c, "PYTHON", X(0.44), Y(1.025), F(700, 22), accent, "right");
    // key area divider
    c.fillStyle = "rgba(255,255,255,.05)"; c.fillRect(X(-0.47), Y(0.275), 0.94 * s, 2);
    // secondary labels
    keys.forEach((k) => {
      const top = Y(k.y + k.h / 2) - 8;
      if (SND[k.l]) txt(c, SND[k.l], X(k.x - k.w / 2) + 2, top, F(700, 17), "#5cc8ff");
      if (k.alpha) txt(c, k.alpha, X(k.x + k.w / 2) - 2, top, F(800, 17), "#6fdc7a", "right");
    });
    // d-pad ring
    c.beginPath(); c.arc(X(0.28), Y(0.06), 0.15 * s, 0, 7); c.fillStyle = "#1a1c21"; c.fill();
  });
  const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: face, transparent: true, roughness: 0.5 }));
  facePlane.position.z = z0 + 0.0008; g.add(facePlane);

  // screen: Evo AI chat in the Python shell
  let pressed = null;
  const Q = [["solve x^2-5x+6=0", "x = 2    x = 3"], ["deriv x^3 at 2", "slope = 12"], ["5 km to mi", "3.10686 mi"], ["integ x^2 from 0 to 3", "9.0"]], KS = 0.12;
  const steps = []; { let tt = 0.6; for (const [q] of Q) { steps.push([tt, tt + q.length * KS]); tt += q.length * KS + 1.4; } steps.total = tt + 2.2; }
  const keyFor = (ch) => /[0-9]/.test(ch) ? ch : ch === "x" ? "X,T,θ,n" : ch === "^" ? "^" : ch === "+" ? "+" : ch === "-" ? "−" : ch === "(" ? "(" : ch === ")" ? ")" : ch === "." ? "." : /[a-z=]/.test(ch) ? "alpha" : null;
  const scr = canvasTex(1024, 760, (c, w, h, T = 99) => {
    const bg = c.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#0d1220"); bg.addColorStop(1, "#070a12"); c.fillStyle = bg; c.fillRect(0, 0, w, h);
    const bar = c.createLinearGradient(0, 0, w, 0); bar.addColorStop(0, "#1c2740"); bar.addColorStop(1, "#13192a"); c.fillStyle = bar; c.fillRect(0, 0, w, 54);
    txt(c, "EVO AI", 22, 37, F(800, 26), "#ffffff"); txt(c, "python shell", 124, 37, M(500, 22), "#7d8aa8");
    txt(c, "RAD  AUTO", w - 120, 37, M(600, 20), "#9fd8ff", "right");
    /* the graph of the first answer, y = x² − 5x + 6, with its two roots lit */
    const gx = 640, gy = 76, gw = 360, gh = 300; rr(c, gx, gy, gw, gh, 16); c.fillStyle = "rgba(255,255,255,.035)"; c.fill();
    c.strokeStyle = "rgba(160,180,220,.12)"; c.lineWidth = 1; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(gx + (i * gw) / 6, gy + 8); c.lineTo(gx + (i * gw) / 6, gy + gh - 8); c.stroke(); c.beginPath(); c.moveTo(gx + 8, gy + (i * gh) / 6); c.lineTo(gx + gw - 8, gy + (i * gh) / 6); c.stroke(); }
    const PX2 = (x) => gx + 20 + ((x + 0.5) / 6) * (gw - 40), PY2 = (y) => gy + gh * 0.72 - y * 38;
    c.strokeStyle = "rgba(220,230,255,.45)"; c.lineWidth = 2; c.beginPath(); c.moveTo(gx + 12, PY2(0)); c.lineTo(gx + gw - 12, PY2(0)); c.stroke(); c.beginPath(); c.moveTo(PX2(0), gy + 12); c.lineTo(PX2(0), gy + gh - 12); c.stroke();
    c.strokeStyle = accent; c.lineWidth = 5; c.shadowColor = accent; c.shadowBlur = 14; c.beginPath(); for (let i = 0; i <= 60; i++) { const x = -0.3 + (i / 60) * 5.6, y = x * x - 5 * x + 6; i ? c.lineTo(PX2(x), PY2(y)) : c.moveTo(PX2(x), PY2(y)); } c.stroke(); c.shadowBlur = 0;
    for (const r of [2, 3]) { c.fillStyle = "#ffd166"; c.beginPath(); c.arc(PX2(r), PY2(0), 8, 0, 7); c.fill(); }
    txt(c, "y = x² − 5x + 6", gx + 18, gy + 34, M(600, 22), "#c7d2fe");
    rr(c, w - 90, 16, 54, 24, 5); c.strokeStyle = "#e6e6e6"; c.lineWidth = 3; c.stroke(); c.fillStyle = "#7ee787"; c.fillRect(w - 86, 20, 38, 16);
    const ph = T >= 99 ? 1e9 : T % steps.total, L = []; pressed = null;
    let caret = true;
    Q.forEach(([q, a], i) => { const [s0, s1] = steps[i]; if (ph < s0) return;
      if (ph < s1) { const n = Math.floor((ph - s0) / KS); L.push(["> ", q.slice(0, n) + (Math.floor(T * 3) % 2 ? "_" : " ")]); pressed = keyFor(q[n]); caret = false; return; }
      L.push(["> ", q]); if (ph < s1 + 0.3) pressed = "enter"; if (ph >= s1 + 0.35) L.push(["", a]); else caret = false; });
    if (caret) L.push(["> ", Math.floor(T * 3) % 2 || T >= 99 ? "_" : ""]);
    L.slice(-9).forEach(([p, t], i) => { const y = 112 + i * 58; if (p) { txt(c, p, 26, y, M(700, 34), accent); txt(c, t, 64, y, M(500, 34), "#e8ecf6"); } else txt(c, t, 64, y, M(700, 34), "#7ee7b8"); });
    c.fillStyle = "#121829"; c.fillRect(0, h - 70, w, 70);
    ["Fns", "a A #", "Tools", "Editor", "Files"].forEach((l, i) => { rr(c, 10 + i * 202, h - 60, 190, 50, 12); c.fillStyle = i === 2 ? accent : "rgba(255,255,255,.07)"; c.fill(); txt(c, l, 105 + i * 202, h - 26, F(700, 25), i === 2 ? "#06121f" : "#c9d1e4", "center"); });
    const gl = c.createLinearGradient(0, 0, w, h); gl.addColorStop(0, "rgba(255,255,255,.16)"); gl.addColorStop(0.45, "rgba(255,255,255,0)"); c.fillStyle = gl; c.fillRect(0, 0, w, h);
  }, { live: true });
  const screen = new THREE.Mesh(roundedPlane(0.84, 0.624, 0.02), unlit(scr));
  screen.position.set(0, 0.64, z0 + 0.002); g.add(screen);

  // real keys: rounded caps with labels from one atlas
  const CW = 256, CH = 128, PER = 8;
  const all = [...keys, ...["▲", "◀", "▶", "▼"].map((l, i) => ({ l, kind: "arrow", x: 0.28 + [0, -0.1, 0.1, 0][i], y: 0.06 + [0.1, 0, 0, -0.1][i], w: 0.09, h: 0.075 }))];
  const COL = { fn: ["#8d939e", "#0d0f13"], dark: ["#2a2e37", "#f3f4f6"], op: [accent, "#06121f"], num: ["#f3f4f7", "#14161b"], blue: ["#3a9bea", "#ffffff"], green: ["#46b866", "#ffffff"], arrow: ["#30343d", "#e5e7eb"] };
  const atlasH = Math.ceil(all.length / PER) * CH;
  const atlas = canvasTex(CW * PER, atlasH, (c) => all.forEach((k, i) => {
    const x = (i % PER) * CW, y = Math.floor(i / PER) * CH, [bg, fg] = COL[k.kind];
    c.fillStyle = bg; c.fillRect(x, y, CW, CH);
    const sz = k.kind === "num" ? 64 : k.l.length > 4 ? 34 : k.kind === "arrow" ? 46 : 44;
    txt(c, k.l, x + CW / 2, y + CH / 2 + 2, F(k.kind === "num" ? 800 : 700, sz), fg, "center", "middle");
  }));
  const mats = {}, capOf = {};
  all.forEach((k, i) => {
    const [bg] = COL[k.kind];
    mats[k.kind] ||= new THREE.MeshPhysicalMaterial({ color: bg, roughness: k.kind === "num" ? 0.3 : 0.4, metalness: 0.02, clearcoat: 0.8, clearcoatRoughness: 0.25 });
    const cap = rbox(k.w, k.h, 0.05, Math.min(k.w, k.h) * 0.42, mats[k.kind], 5);
    cap.position.set(k.x, k.y, z0 + 0.025); g.add(cap);
    const geo = new THREE.PlaneGeometry(k.w * 0.82, k.h * 0.72), uv = geo.attributes.uv;
    const u0 = (i % PER) / PER, v1 = 1 - Math.floor(i / PER) * CH / atlasH, du = 1 / PER, dv = CH / atlasH;
    const cu = 0.09 * du, cv = 0.14 * dv;  // crop to the middle of the cell
    for (let j = 0; j < uv.count; j++) uv.setXY(j, u0 + cu + uv.getX(j) * (du - 2 * cu), v1 - dv + cv + uv.getY(j) * (dv - 2 * cv));
    const lab = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.45 }));
    lab.position.set(k.x, k.y, z0 + 0.0505); g.add(lab);
    capOf[k.l] = [cap, lab];
  });
  const out = normalize(g);
  let down = null;
  out.userData.spin = () => { if (down === pressed) return; if (down && capOf[down]) { capOf[down][0].position.z += 0.014; capOf[down][1].position.z += 0.014; } down = pressed; if (down && capOf[down]) { capOf[down][0].position.z -= 0.014; capOf[down][1].position.z -= 0.014; } };
  return out;
}

/* phones: iPhone (Drift) and Android (Veyra) */
function phoneScreen(kind, accent, w = 600, h = 1300) {
  return canvasTex(w, h, (c) => {
    c.fillStyle = "#ebe7de"; c.fillRect(0, 0, w, h);
    // parks + water
    c.fillStyle = "#c9e5b1"; rr(c, 330, 240, 220, 260, 30); c.fill(); rr(c, 40, 760, 190, 170, 24); c.fill();
    c.fillStyle = "#a9d3f2"; c.beginPath(); c.ellipse(120, 1180, 300, 200, -0.3, 0, 7); c.fill();
    // roads
    const road = (pts, wdt, col) => { c.strokeStyle = "#d2cdc2"; c.lineWidth = wdt + 6; c.lineCap = "round"; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.strokeStyle = col; c.lineWidth = wdt; c.stroke(); };
    [90, 260, 430, 560].forEach((x) => road([[x, 0], [x + 20, h]], 18, "#fff"));
    [180, 420, 640, 900, 1080].forEach((y) => road([[0, y], [w, y - 30]], 18, "#fff"));
    road([[-20, 980], [620, 330]], 30, "#f6d36b");
    // pin
    const px = 300, py = 620;
    const glow = c.createRadialGradient(px, py, 0, px, py, 120); glow.addColorStop(0, accent + "88"); glow.addColorStop(1, accent + "00");
    c.fillStyle = glow; c.beginPath(); c.arc(px, py, 120, 0, 7); c.fill();
    c.fillStyle = "#fff"; c.beginPath(); c.arc(px, py, 26, 0, 7); c.fill(); c.fillStyle = accent; c.beginPath(); c.arc(px, py, 18, 0, 7); c.fill();
    // search bar
    c.shadowColor = "rgba(0,0,0,.18)"; c.shadowBlur = 20;
    rr(c, 30, kind === "ios" ? 150 : 110, w - 60, 76, 38); c.fillStyle = "#fff"; c.fill();
    c.shadowBlur = 0;
    txt(c, "Search for a place", 80, (kind === "ios" ? 150 : 110) + 48, F(500, 28), "#8a8a8a");
    // bottom card
    c.shadowBlur = 30; rr(c, 22, h - 330, w - 44, 290, 36); c.fillStyle = "#fff"; c.fill(); c.shadowBlur = 0;
    if (kind === "ios") {
      txt(c, "Drift", 56, h - 268, F(800, 40), "#111");
      txt(c, "Shibuya Crossing, Tokyo", 56, h - 226, F(500, 26), "#666");
      txt(c, "35.6595, 139.7005", 56, h - 192, M(500, 22), "#999");
      rr(c, w - 140, h - 300, 86, 50, 25); c.fillStyle = "#34c759"; c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(w - 79, h - 275, 21, 0, 7); c.fill();
      rr(c, 50, h - 150, w - 100, 82, 22); c.fillStyle = accent; c.fill();
      txt(c, "Teleport here", w / 2, h - 98, F(700, 30), "#04202a", "center");
      txt(c, "9:41", 70, 72, F(700, 30), "#111");
    } else {
      txt(c, "Veyra", 56, h - 268, F(800, 40), "#111");
      txt(c, "Mocking location · Eiffel Tower", 56, h - 226, F(500, 25), "#666");
      ["Teleport", "Route", "Joystick"].forEach((l, i) => { rr(c, 56 + i * 168, h - 190, 152, 58, 29); c.fillStyle = i ? "#eef2ef" : accent; c.fill(); txt(c, l, 132 + i * 168, h - 152, F(700, 24), i ? "#333" : "#052e1c", "center"); });
      c.fillStyle = "#bbb"; [w / 2 - 110, w / 2, w / 2 + 110].forEach((x, i) => { if (i === 1) { c.beginPath(); c.arc(x, h - 40, 12, 0, 7); c.fill(); } else c.fillRect(x - 12, h - 52, 24, 24); });
      txt(c, "12:30", 50, 60, F(700, 26), "#111");
      c.fillStyle = "#111"; c.beginPath(); c.arc(w / 2, 48, 16, 0, 7); c.fill();
    }
  });
}
function phone(kind, accent) {
  const ios = kind === "ios", W = 0.5, H = 1.04, D = 0.06, R = ios ? 0.08 : 0.055;
  const g = new THREE.Group();
  g.add(rbox(W, H, D, R, std(ios ? { color: 0x8e8b84, metalness: 0.85, roughness: 0.32 } : { color: 0x1d2024, metalness: 0.4, roughness: 0.35 }), 6));
  const glass = new THREE.Mesh(roundedPlane(W - 0.008, H - 0.008, R - 0.004), std({ color: 0x050505, roughness: 0.08, metalness: 0.2 }));
  glass.position.z = D / 2 + 0.0006; g.add(glass);
  const sc = new THREE.Mesh(roundedPlane(W - 0.03, H - 0.03, R - 0.016), unlit(phoneScreen(kind, accent)));
  sc.position.z = D / 2 + 0.0012; g.add(sc);
  if (ios) { const isl = new THREE.Mesh(roundedPlane(0.13, 0.036, 0.018), new THREE.MeshBasicMaterial({ color: 0x000000 })); isl.position.set(0, H / 2 - 0.045, D / 2 + 0.002); g.add(isl); }
  // side buttons
  const btn = std({ color: ios ? 0x8e8b84 : 0x1d2024, metalness: 0.8, roughness: 0.3 });
  [[0.22, 0.12], [0.08, 0.12]].forEach(([y, h]) => { const b = rbox(0.012, h, 0.025, 0.005, btn, 2); b.position.set(-W / 2 - 0.004, y, 0); g.add(b); });
  const pb = rbox(0.012, 0.16, 0.025, 0.005, btn, 2); pb.position.set(W / 2 + 0.004, 0.16, 0); g.add(pb);
  return normalize(g);
}

/* a desktop window (Tern browser, Nimbus Studio IDE) */
function windowSlab(tex, aspect = 1.6) {
  const W = aspect, H = 1, D = 0.045;
  const g = new THREE.Group();
  g.add(rbox(W, H, D, 0.035, std({ color: 0x15161a, metalness: 0.3, roughness: 0.4 }), 5));
  const sc = new THREE.Mesh(roundedPlane(W - 0.016, H - 0.016, 0.028), unlit(tex));
  sc.position.z = D / 2 + 0.001; g.add(sc);
  return normalize(g);
}
/* up's ai: a chat app with its pink assistant panel open */
function upaiTex(accent) {
  return canvasTex(2048, 1280, (c, w, h) => {
    c.fillStyle = "#000"; c.fillRect(0, 0, w, h);
    txt(c, "Lantern Bay", w / 2, 40, F(700, 26), "#e4e4e7", "center");
    // server rail
    rr(c, 22, 76, 84, 84, 24); c.fillStyle = accent; c.fill(); txt(c, "✳", 64, 120, F(800, 40), "#fff", "center", "middle");
    ["#f45905", "#e9c46a", "#48cae4"].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(64, 230 + i * 104, 40, 0, 7); c.fill(); });
    // channels
    c.fillStyle = "#0a0a0c"; c.fillRect(128, 70, 380, h - 70);
    txt(c, "Lantern Bay", 156, 124, F(800, 30), "#fff");
    ["welcome", "news", "general", "art", "code", "playtests"].forEach((n, i) => { const y = 190 + i * 66; if (n === "general") { rr(c, 140, y - 40, 356, 56, 12); c.fillStyle = "#1c1c20"; c.fill(); } txt(c, "#  " + n, 160, y, F(600, 28), n === "general" ? "#fff" : "#8a8b93"); });
    txt(c, "Lounge", 160, 640, F(600, 28), "#8a8b93"); ["Okapi", "Wren", "Tomasz"].forEach((n, i) => { c.fillStyle = ["#e9c46a", "#48cae4", "#f45905"][i]; c.beginPath(); c.arc(186, 690 + i * 52, 16, 0, 7); c.fill(); txt(c, n, 216, 700 + i * 52, F(500, 24), "#b4b5bc"); });
    // messages
    const msgs = [["Juniper", "#f1c40f", "Playtest is Saturday at 18:00, voice in Lounge."], ["Wren", "#48cae4", "I'm in"], ["Okapi", "#48cae4", "what is still open before Saturday?"], ["up's ai", accent, "T4 harbour ambience, B7 save file lost while the boat moves."], ["Bram", "#48cae4", "I can take the tide clock"]];
    msgs.forEach(([n, col, t], i) => { const y = 170 + i * 150; c.fillStyle = col; c.globalAlpha = 0.85; c.beginPath(); c.arc(590, y + 16, 34, 0, 7); c.fill(); c.globalAlpha = 1; txt(c, n, 644, y + 8, F(700, 28), col); txt(c, t, 644, y + 52, F(500, 27), "#d4d5d8"); });
    rr(c, 540, h - 120, 900, 80, 18); c.fillStyle = "#101013"; c.fill(); txt(c, "Message #general", 580, h - 70, F(500, 26), "#6f7078");
    // assistant panel
    const X = 1440, Y = 90, PW = w - X - 30, PH = h - 130;
    c.shadowColor = "rgba(0,0,0,.7)"; c.shadowBlur = 50; rr(c, X, Y, PW, PH, 24); c.fillStyle = "#111114"; c.fill(); c.shadowBlur = 0;
    txt(c, "✦  up's ai", X + 32, Y + 58, F(700, 30), "#fff"); c.fillStyle = accent; c.fillRect(X + 32, Y + 40, 0, 0);
    rr(c, X + PW - 380, Y + 110, 350, 70, 35); c.fillStyle = accent; c.fill(); txt(c, "what's on my todo?", X + PW - 205, Y + 154, F(600, 24), "#fff", "center");
    txt(c, "Reading your notes", X + 32, Y + 240, F(500, 22), "#8a8b93");
    [["T4", "record the harbour ambience"], ["T6", "bigger tide clock"], ["B7", "save lost while sailing"]].forEach(([id, t], i) => { const y = Y + 300 + i * 64; txt(c, id, X + 40, y, F(800, 26), accent); txt(c, t, X + 100, y, F(500, 24), "#d4d5d8"); });
    rr(c, X + 24, Y + PH - 100, PW - 48, 72, 16); c.fillStyle = "#1a1a1e"; c.fill(); txt(c, "todo: …", X + 52, Y + PH - 54, F(500, 24), "#6f7078");
  });
}

function ternTex(accent) {
  return canvasTex(2048, 1280, (c, w, h, T = 99) => {
    const bg = c.createLinearGradient(0, 0, w, h); bg.addColorStop(0, "#1d1730"); bg.addColorStop(1, "#0e1f26"); c.fillStyle = bg; c.fillRect(0, 0, w, h);
    // sidebar
    ["#ff5f57", "#febc2e", "#28c840"].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(40 + i * 34, 40, 11, 0, 7); c.fill(); });
    rr(c, 24, 80, 290, 54, 14); c.fillStyle = "rgba(255,255,255,.07)"; c.fill();
    c.fillStyle = accent; c.beginPath(); c.arc(52, 107, 9, 0, 7); c.fill(); txt(c, "Personal", 72, 116, F(700, 24), "#e9e6f5");
    const tiles = [["#ff4f4f", "Y"], ["#f5f5f5", "G"], ["#5865f2", "D"], ["#24292f", "◆"], ["#1db954", "S"], ["#ff8a00", "A"]];
    tiles.forEach(([col, l], i) => { const x = 24 + (i % 3) * 99, y = 160 + Math.floor(i / 3) * 84; rr(c, x, y, 90, 74, 16); c.fillStyle = "rgba(255,255,255,.08)"; c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x + 45, y + 37, 16, 0, 7); c.fill(); txt(c, l, x + 45, y + 38, F(800, 18), col === "#f5f5f5" ? "#222" : "#fff", "center", "middle"); });
    txt(c, "Today", 30, 370, F(700, 18), "rgba(255,255,255,.4)");
    const tabs = ["New Tab", "upwraps · GitHub", "Metro Atlas", "Nimbus Studio", "Docs: Tern settings", "Music"];
    tabs.forEach((t, i) => { const y = 392 + i * 62; if (i === 0) { rr(c, 20, y, 296, 52, 14); c.fillStyle = "rgba(255,255,255,.12)"; c.fill(); } c.fillStyle = ["#a78bfa", "#f0f0f0", "#7ba7e1", "#3b82f6", "#facc15", "#f472b6"][i]; rr(c, 38, y + 15, 22, 22, 6); c.fill(); txt(c, t, 76, y + 34, F(600, 22), i === 0 ? "#fff" : "#cfcbe0"); });
    txt(c, "+  New tab", 36, 802, F(600, 22), "rgba(255,255,255,.45)");
    [accent, "#34d399", "#f59e0b"].forEach((col, i) => { c.fillStyle = col; c.globalAlpha = i ? 0.5 : 1; c.beginPath(); c.arc(50 + i * 34, h - 44, 10, 0, 7); c.fill(); }); c.globalAlpha = 1;
    // floating page card
    const X = 340, Y = 22, CW = w - X - 22, CH = h - 44;
    c.shadowColor = "rgba(0,0,0,.5)"; c.shadowBlur = 40; rr(c, X, Y, CW, CH, 22); c.fillStyle = "#0f0f14"; c.fill(); c.shadowBlur = 0;
    c.save(); rr(c, X, Y, CW, CH, 22); c.clip();
    // toolbar
    c.fillStyle = "#17171e"; c.fillRect(X, Y, CW, 76);
    txt(c, "←   →   ↻", X + 30, Y + 48, F(600, 24), "#9b98ab");
    rr(c, X + 190, Y + 16, CW - 520, 44, 22); c.fillStyle = "#24242e"; c.fill();
    const QS = ["pixel art tips", "upwraps github", "how do browsers work", "lofi beats to code to"], SC = 9, qi = Math.floor(T / SC) % QS.length, ph = T >= 99 ? -1 : T % SC, Q = QS[qi];
    const typed = ph < 0 ? "" : Q.slice(0, Math.floor(Math.min(ph, 3) / 3 * Q.length)), results = ph >= 3.4 && ph < 8.2;
    txt(c, results ? "🔒  search.tern.app/?q=" + Q.replace(/ /g, "+") : "🔒  tern://newtab", X + 214, Y + 46, F(500, 22), "#d9d6e8");
    rr(c, X + CW - 310, Y + 16, 200, 44, 22); c.fillStyle = "rgba(52,211,153,.14)"; c.fill();
    txt(c, "🛡 23 blocked", X + CW - 210, Y + 46, F(700, 21), "#34d399", "center");
    txt(c, "⋯", X + CW - 50, Y + 46, F(800, 28), "#9b98ab", "center");
    // new tab page
    const pg = c.createRadialGradient(X + CW / 2, Y + 420, 50, X + CW / 2, Y + 420, 900); pg.addColorStop(0, "#2a1f4d"); pg.addColorStop(1, "#0f0f14"); c.fillStyle = pg; c.fillRect(X, Y + 76, CW, CH - 76);
    txt(c, "9:41", X + CW / 2, Y + 400, F(800, 170), "#f5f3ff", "center");
    txt(c, "Tuesday, December 30", X + CW / 2, Y + 460, F(500, 30), "#a9a3c8", "center");
    rr(c, X + CW / 2 - 420, Y + 520, 840, 84, 42); c.fillStyle = "rgba(255,255,255,.08)"; c.fill(); c.strokeStyle = "rgba(255,255,255,.12)"; c.lineWidth = 2; c.stroke();
    if (typed) { txt(c, typed, X + CW / 2 - 370, Y + 572, F(500, 30), "#f5f3ff"); c.font = F(500, 30); if (Math.floor(T * 2.5) % 2 === 0 || ph < 3) { c.fillStyle = "#c4b5fd"; c.fillRect(X + CW / 2 - 366 + c.measureText(typed).width, Y + 544, 3, 36); } }
    else txt(c, "Search or type a URL", X + CW / 2 - 370, Y + 572, F(500, 30), "#8f8aa8");
    const sc = [["GitHub", "#f0f0f0"], ["YouTube", "#ff4f4f"], ["Discord", "#5865f2"], ["Metro Atlas", "#7ba7e1"], ["Nimbus", "#3b82f6"], ["Spotify", "#1db954"]];
    sc.forEach(([l, col], i) => { const x = X + CW / 2 - 480 + i * 165; rr(c, x, Y + 670, 130, 130, 30); c.fillStyle = "rgba(255,255,255,.07)"; c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x + 65, Y + 735, 28, 0, 7); c.fill(); txt(c, l, x + 65, Y + 840, F(600, 22), "#cfcbe0", "center"); });
    if (results) {
      const k = Math.min(1, (ph - 3.4) / 0.35);
      c.globalAlpha = k; c.fillStyle = "#101016"; c.fillRect(X, Y + 76, CW, CH - 76);
      rr(c, X + 60, Y + 110, 900, 64, 32); c.fillStyle = "#1d1d27"; c.fill(); txt(c, Q, X + 100, Y + 152, F(500, 28), "#f5f3ff");
      txt(c, "About 1,240,000 results · no trackers followed you here", X + 64, Y + 222, F(500, 20), "#8f8aa8");
      const R = [["Guide", "A clear beginner's guide to " + Q], ["Forum", "What people actually recommend for " + Q], ["Video", Q.charAt(0).toUpperCase() + Q.slice(1) + " in 10 minutes"], ["Wiki", Q + ": the basics, the history and the tools"]];
      R.forEach(([tag, t], i) => { const yy = Y + 262 + i * 150, a = Math.min(1, Math.max(0, (ph - 3.6 - i * 0.25) / 0.3)); c.globalAlpha = k * a;
        txt(c, tag.toLowerCase() + ".example · " + tag, X + 64, yy + 24, F(500, 19), "#34d399"); txt(c, t, X + 64, yy + 64, F(700, 30), "#c4b5fd"); txt(c, "Plain words, no pop-ups. Tern blocked 4 trackers on this page.", X + 64, yy + 102, F(500, 21), "#a9a3c8"); });
      c.globalAlpha = 1;
    }
    // protection panel
    rr(c, X + CW - 440, Y + CH - 280, 410, 250, 22); c.fillStyle = "rgba(20,20,28,.92)"; c.fill(); c.strokeStyle = "rgba(255,255,255,.08)"; c.stroke();
    txt(c, "Protection", X + CW - 410, Y + CH - 232, F(800, 26), "#fff");
    [["Ads & trackers", "23 blocked", "#34d399"], ["HTTPS-only", "on", "#34d399"], ["Malware shield", "on", "#34d399"], ["Tunnel", "off", "#8f8aa8"]].forEach(([a, b, col], i) => { txt(c, a, X + CW - 410, Y + CH - 186 + i * 40, F(500, 22), "#cfcbe0"); txt(c, b, X + CW - 60, Y + CH - 186 + i * 40, F(700, 22), col, "right"); });
    c.restore();
  }, { live: true });
}
function ideTex(accent) {
  return canvasTex(2048, 1280, (c, w, h, T = 99) => {
    c.fillStyle = "#1e1e1e"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#2d2d30"; c.fillRect(0, 0, w, 44);
    rr(c, 14, 9, 26, 26, 6); c.fillStyle = accent; c.fill();
    "File  Edit  View  Project  Build  Debug  Tools  Window  Help".split("  ").forEach((m, i) => txt(c, m, 60 + i * 84, 30, F(500, 19), "#d4d4d4"));
    txt(c, "WebApp · Nimbus Studio", w - 24, 30, F(500, 19), "#9d9d9d", "right");
    c.fillStyle = "#333337"; c.fillRect(0, 44, w, 50);
    ["◀", "▶", "💾", "↶", "↷"].forEach((s, i) => txt(c, s, 26 + i * 44, 77, F(500, 20), "#b8b8b8"));
    rr(c, 260, 54, 170, 32, 6); c.fillStyle = "#3e3e42"; c.fill(); txt(c, "Debug  ▾", 278, 77, F(500, 18), "#d4d4d4");
    rr(c, 444, 54, 170, 32, 6); c.fillStyle = "#16a34a"; c.fill(); txt(c, "▶  Run (F5)", 466, 77, F(700, 18), "#fff");
    // solution explorer
    c.fillStyle = "#252526"; c.fillRect(0, 94, 330, h - 124);
    txt(c, "SOLUTION EXPLORER", 18, 126, F(700, 15), "#bbbbbb");
    const tree = [["▾ Solution 'WebApp'", 0, "#d4d4d4"], ["▾ src", 1, "#d4d4d4"], ["main.ts", 2, "#4fc1ff"], ["app.ts", 2, "#4fc1ff"], ["style.css", 2, "#c586c0"], ["index.html", 1, "#e8a35b"], ["package.json", 1, "#dcdcaa"], ["README.md", 1, "#9d9d9d"]];
    tree.forEach(([t, d, col], i) => { if (i === 2) { c.fillStyle = "#37373d"; c.fillRect(0, 140 + i * 36, 330, 34); } txt(c, t, 22 + d * 22, 164 + i * 36, F(500, 19), col); });
    c.fillStyle = "#2d2d30"; c.fillRect(0, 470, 330, 34); txt(c, "PROPERTIES", 18, 494, F(700, 15), "#bbbbbb");
    [["File name", "main.ts"], ["Build action", "Compile"], ["Encoding", "UTF-8"]].forEach(([a, b], i) => { txt(c, a, 18, 540 + i * 34, F(500, 17), "#9d9d9d"); txt(c, b, 170, 540 + i * 34, F(500, 17), "#d4d4d4"); });
    // editor
    const EX = 330, EW = w - 330 - 560;
    c.fillStyle = "#2d2d2d"; c.fillRect(EX, 94, EW, 40);
    c.fillStyle = "#1e1e1e"; c.fillRect(EX, 94, 170, 40); c.fillStyle = accent; c.fillRect(EX, 94, 170, 3);
    txt(c, "main.ts   ×", EX + 18, 121, F(500, 18), "#fff"); txt(c, "index.html", EX + 196, 121, F(500, 18), "#9d9d9d");
    const code = [
      'import { createApp } from "./app";',
      "// Nimbus Studio runs entirely in your browser",
      "interface Ball { x: number; y: number; r: number; }",
      "",
      'const canvas = document.querySelector("canvas")!;',
      'const ctx = canvas.getContext("2d")!;',
      "const balls: Ball[] = Array.from({ length: 24 }, () => ({",
      "  x: Math.random() * 800,",
      "  y: Math.random() * 600,",
      "  r: 8 + Math.random() * 24,",
      "}));",
      "",
      "function frame(t: number) {",
      "  ctx.clearRect(0, 0, canvas.width, canvas.height);",
      "  for (const b of balls) {",
      "    ctx.fillStyle = `hsl(${(b.x + t / 20) % 360} 80% 60%)`;",
      "    ctx.beginPath();",
      "    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);",
      "    ctx.fill();",
      "  }",
      "  requestAnimationFrame(frame);",
      "}",
      "createApp(canvas).start(frame);",
    ];
    const KW = /\b(import|from|const|function|for|of|interface|return|new|let)\b/;
    const tok = /("[^"]*"|`[^`]*`|\/\/.*$|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*(?=\()|\b[A-Z]\w*\b|\b\w+\b|[^\w\s]+|\s+)/g;
    const total = code.reduce((a, l) => a + l.length + 1, 0), CYC = total / 38 + 4, n = T >= 99 ? 1e9 : Math.floor((T % CYC) * 38);
    let at = 0, curLn = 15, curCol = 9;
    code.forEach((full, i) => {
      const y = 172 + i * 40, start = at; at += full.length + 1;
      if (start > n) return;
      const ln = full.slice(0, Math.max(0, n - start)), typing = n < start + full.length + 1;
      if (typing) { curLn = i; curCol = ln.length + 1; }
      txt(c, String(i + 1), EX + 54, y, M(500, 21), typing ? "#c6c6c6" : "#6e7681", "right");
      if (typing) { c.fillStyle = "rgba(255,255,255,.05)"; c.fillRect(EX + 64, y - 28, EW - 64, 38); }
      let x = EX + 80; c.font = M(500, 21); c.textAlign = "left";
      (ln.match(tok) || []).forEach((t) => {
        let col = "#d4d4d4";
        if (/^\/\//.test(t)) col = "#6a9955"; else if (/^["`]/.test(t)) col = "#ce9178"; else if (KW.test(t) && /^\w+$/.test(t)) col = "#569cd6";
        else if (/^\d/.test(t)) col = "#b5cea8"; else if (/^[A-Z]/.test(t)) col = "#4ec9b0"; else if (/^\w+$/.test(t) && ln.slice(ln.indexOf(t) + t.length).startsWith("(")) col = "#dcdcaa"; else if (/^\w+$/.test(t)) col = "#9cdcfe";
        c.fillStyle = col; c.fillText(t, x, y); x += c.measureText(t).width;
      });
      if (typing && Math.floor(T * 2.5) % 2 === 0) { c.fillStyle = "#aeafad"; c.fillRect(x + 1, y - 22, 3, 28); }
    });
    const built = n >= total;
    // preview
    const PX = w - 560;
    c.fillStyle = "#252526"; c.fillRect(PX, 94, 560, h - 124);
    txt(c, "PREVIEW · localhost", PX + 18, 126, F(700, 15), "#bbbbbb");
    rr(c, PX + 16, 146, 528, 400, 10); c.fillStyle = "#0b0b10"; c.fill();
    c.save(); rr(c, PX + 16, 146, 528, 400, 10); c.clip();
    const hs = (k) => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }, bounce = (v, m) => m - Math.abs((((v % (2 * m)) + 2 * m) % (2 * m)) - m);
    for (let i = 0; i < 26; i++) { const a = hs(i), b = hs(i + 50), r = 8 + hs(i + 99) * 26; c.fillStyle = `hsl(${(i * 37 + T * 20) % 360} 80% 60%)`; c.beginPath(); c.arc(PX + 30 + bounce(a * 500 + T * (40 + b * 60), 490), 160 + bounce(b * 380 + T * (30 + a * 70), 370), r, 0, 7); c.fill(); }
    c.restore();
    txt(c, "CONSOLE", PX + 18, 590, F(700, 15), "#bbbbbb");
    ["> app started in 42 ms", "> 24 balls", "> live reload on"].forEach((l, i) => txt(c, l, PX + 18, 630 + i * 32, M(500, 18), i ? "#9d9d9d" : "#4ec9b0"));
    // error list
    c.fillStyle = "#1e1e1e"; c.fillRect(EX, h - 270, EW, 240); c.fillStyle = "#2d2d30"; c.fillRect(EX, h - 270, EW, 36);
    txt(c, "ERROR LIST     OUTPUT", EX + 18, h - 246, F(700, 15), "#bbbbbb");
    txt(c, built ? "✔  Build succeeded · 0 errors · 0 warnings" : "●  Building…  watching main.ts", EX + 18, h - 200, M(500, 19), built ? "#4ec9b0" : "#dcdcaa");
    ["Compiling main.ts …", "Compiling app.ts …", "Serving on the service worker", "Ready in 0.4 s"].forEach((l, i) => txt(c, l, EX + 18, h - 162 + i * 30, M(500, 18), "#9d9d9d"));
    c.fillStyle = accent; c.fillRect(0, h - 30, w, 30); txt(c, `${built ? "Ready" : "Typing"}      main.ts      Ln ${curLn + 1}, Col ${curCol}      TypeScript      UTF-8`, 18, h - 9, F(500, 17), "#fff");
  }, { live: true });
}

/* Stratus: a floating voxel island with clouds */
function island() {
  const R = 7, cols = [];
  const n2 = (x, y) => Math.sin(x * 0.55) * Math.cos(y * 0.5) + Math.sin((x + y) * 0.3) * 0.6;
  const kinds = { grass: [], dirt: [], stone: [], diamond: [], iron: [], coal: [], log: [], leaf: [], water: [], sand: [], cloud: [] };
  for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) {
    const d = Math.hypot(x, z) + rnd() * 0.8;
    if (d > R) continue;
    const top = Math.round(1.4 + n2(x, z) * 1.3 - d * 0.12);
    const pond = Math.hypot(x - 2.5, z + 1.5) < 2.2;
    const bottom = -Math.round((R - d) * 1.15 + rnd() * 1.5);
    cols.push([x, z, top]);
    for (let y = bottom; y <= (pond ? 0 : top); y++) {
      if (pond && y === 0) { kinds.water.push([x, y, z]); continue; }
      let k = y === top ? (top <= 0 && Math.hypot(x - 2.5, z + 1.5) < 3 ? "sand" : "grass") : y > top - 3 ? "dirt" : "stone";
      if (k === "stone") { const r = rnd(); k = r < 0.03 ? "diamond" : r < 0.09 ? "iron" : r < 0.17 ? "coal" : "stone"; }
      kinds[k].push([x, y, z]);
    }
  }
  const tree = (x, z) => { const c = cols.find((q) => q[0] === x && q[1] === z); if (!c) return; const b = c[2]; for (let y = 1; y <= 4; y++) kinds.log.push([x, b + y, z]); for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 3; dy <= 6; dy++) { const r = Math.abs(dx) + Math.abs(dz) + (dy > 4 ? 1.5 : 0); if (r < 3.3 && !(dx === 0 && dz === 0 && dy <= 4) && rnd() > 0.08) kinds.leaf.push([x + dx, b + dy, z + dz]); } };
  tree(-3, -2); tree(-1, 4); tree(4, 4);
  // clouds
  const cloud = (cx, cy, cz, n) => { for (let i = 0; i < n; i++) { const x = cx + Math.round((rnd() - 0.5) * 6), z = cz + Math.round((rnd() - 0.5) * 3); kinds.cloud.push([x, cy, z]); if (rnd() < 0.4) kinds.cloud.push([x, cy + 1, z]); } };
  cloud(-6, 9, -3, 16); cloud(5, 11, 2, 12);
  const g = new THREE.Group(), box = new THREE.BoxGeometry(1, 1, 1), m = new THREE.Matrix4();
  const MAT = {
    grass: [pmat(T.side), pmat(T.side), pmat(T.top), pmat(T.dirt), pmat(T.side), pmat(T.side)],
    dirt: pmat(T.dirt), stone: pmat(T.stone), diamond: pmat(T.diamond), iron: pmat(T.iron), coal: pmat(T.coal), sand: pmat(T.sand), leaf: pmat(T.leaf),
    log: [pmat(T.log), pmat(T.log), pmat(T.logTop), pmat(T.logTop), pmat(T.log), pmat(T.log)],
    water: pmat(T.water, { transparent: true, opacity: 0.85, roughness: 0.2 }),
    cloud: std({ color: 0xffffff, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25, transparent: true, opacity: 0.92 }),
  };
  for (const [k, list] of Object.entries(kinds)) {
    if (!list.length) continue;
    const im = new THREE.InstancedMesh(box, MAT[k], list.length);
    list.forEach(([x, y, z], i) => { m.makeTranslation(x, k === "water" ? y - 0.12 : y, z); im.setMatrixAt(i, m); });
    g.add(im);
  }
  g.rotation.set(0.42, -0.6, 0);
  const wrap = normalize(g);
  wrap.userData.spin = (o, t) => (g.rotation.y = -0.6 + t * 0.08);
  return wrap;
}

/* Metro Atlas: a city of towers on a base */
function skyline(accent) {
  const g = new THREE.Group();
  const win = canvasTex(64, 128, (c, w, h) => { c.fillStyle = "#000"; c.fillRect(0, 0, w, h); for (let y = 3; y < h; y += 12) for (let x = 4; x < w; x += 15) { const on = rnd(); c.fillStyle = on > 0.7 ? (on > 0.93 ? "#fff3c4" : "#ffc86b") : "#0a1220"; c.fillRect(x, y, 9, 7); } });
  win.wrapS = win.wrapT = THREE.RepeatWrapping;
  const base = rbox(1.7, 0.08, 1.1, 0.03, std({ color: 0x0f1a2c, roughness: 0.6, metalness: 0.3 }));
  base.position.y = -0.04; g.add(base);
  const roads = canvasTex(512, 332, (c, w, h) => { c.fillStyle = "#13223a"; c.fillRect(0, 0, w, h); c.strokeStyle = "#2b4468"; c.lineWidth = 3; for (let x = 0; x < w; x += 46) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y < h; y += 46) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 1.02), std({ map: roads, roughness: 0.8 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = 0.001; g.add(ground);
  const glass = [0x7ba7e1, 0x5b86c4, 0x9cc0ee, 0x4a6fa8, 0xb9d3f5];
  for (let i = 0; i < 11; i++) for (let j = 0; j < 7; j++) {
    if (rnd() < 0.12) continue;
    const x = -0.72 + i * 0.144 + (rnd() - 0.5) * 0.02, z = -0.43 + j * 0.144 + (rnd() - 0.5) * 0.02;
    const d = Math.hypot(x * 1.1, z * 1.6);
    const h = 0.06 + Math.max(0, 0.95 - d * 1.2) * (0.35 + rnd() * 0.65) + rnd() * 0.08;
    const w = 0.07 + rnd() * 0.045;
    const geo = new THREE.BoxGeometry(w, h, w), uv = geo.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setY(k, uv.getY(k) * h * 1.6);
    const mat = std({ color: pick(glass), metalness: 0.7, roughness: 0.18, emissiveMap: win, emissive: 0xffffff, emissiveIntensity: 0.9 });
    const t = new THREE.Mesh(geo, mat); t.position.set(x, h / 2, z); g.add(t);
    if (h > 0.75) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.01, 0.22, 8), std({ color: 0xdfe8f5, metalness: 0.9, roughness: 0.2 })); sp.position.set(x, h + 0.11, z); g.add(sp); }
  }
  g.rotation.set(0.38, -0.55, 0);
  return normalize(g);
}

/* Little City: a round slice of it at dusk, with the big wheel, the pier, boats, traffic and a firework now and then */
function littleCity() {
  const g = new THREE.Group(), TAU = Math.PI * 2, lit = (c, e = 1) => std({ color: c, emissive: c, emissiveIntensity: e, roughness: 0.5 }), put = (m, x, y, z) => (m.position.set(x, y, z), g.add(m), m), cyl = (a, b, h, n = 32) => new THREE.CylinderGeometry(a, b, h, n);
  const win = canvasTex(128, 256, (c, w, h) => { c.fillStyle = "#000"; c.fillRect(0, 0, w, h); for (let y = 4; y < h; y += 13) for (let x = 4; x < w; x += 12) { const q = rnd(); c.fillStyle = q > 0.45 ? pick(["#ffb65c", "#ffd08a", "#ffe6bd", "#bcd8ff"]) : "#0a0d14"; c.fillRect(x, y, 7, 8); } }); win.wrapS = win.wrapT = THREE.RepeatWrapping;
  put(new THREE.Mesh(cyl(1, 0.93, 0.13, 96), std({ color: 0x15181f, roughness: 0.5, metalness: 0.3 })), 0, -0.085, 0);
  put(new THREE.Mesh(cyl(0.985, 0.985, 0.02, 96), std({ color: 0x06263a, roughness: 0.16, metalness: 0.5 })), 0, -0.012, 0);
  /* the land is the back of the disc, with a wavy shore */
  const shore = (x) => 0.2 + 0.05 * Math.sin(x * 5 + 0.6), sh = new THREE.Shape(); { const P = []; for (let i = 0; i <= 40; i++) { const x = -0.95 + (i / 40) * 1.9; P.push([x, shore(x)]); } for (let i = 0; i <= 60; i++) { const a = 0.2 - (i / 60) * (Math.PI + 0.4); P.push([Math.cos(a) * 0.975, Math.sin(a) * 0.975]); } P.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z))); }
  const ground = (s, y, mat) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }), mat); m.rotation.x = -Math.PI / 2; m.position.y = y; g.add(m); }; ground(sh, 0, std({ color: 0x2b322c, roughness: 0.95 }));
  const beach = new THREE.Shape(); for (let i = 0; i <= 20; i++) { const x = 0.12 + (i / 20) * 0.72; i ? beach.lineTo(x, -shore(x) - 0.055) : beach.moveTo(x, -shore(x) - 0.055); } for (let i = 20; i >= 0; i--) { const x = 0.12 + (i / 20) * 0.72; beach.lineTo(x, -shore(x) + 0.03); } ground(beach, -0.006, std({ color: 0xd9b27c, roughness: 1 }));
  /* hills along the back */
  { const rock = std({ color: 0x46524a, roughness: 1, flatShading: true }), N1 = 72, M1 = 9, V1 = [], I1 = []; for (let i = 0; i <= N1; i++) for (let j = 0; j <= M1; j++) { const a = Math.PI * (1.03 + 0.94 * (i / N1)), q = j / M1, r = 0.66 + 0.31 * q, e = Math.sin((i / N1) * Math.PI) ** 0.5, h = Math.sin(q * Math.PI) ** 0.8 * e * (0.09 + 0.055 * Math.sin(i * 0.37) + 0.045 * Math.sin(i * 0.83 + 1) + rnd() * 0.035); V1.push(Math.cos(a) * r, 0.02 + h, Math.sin(a) * r); } for (let i = 0; i < N1; i++) for (let j = 0; j < M1; j++) { const k = i * (M1 + 1) + j; I1.push(k, k + 1, k + M1 + 1, k + 1, k + M1 + 2, k + M1 + 1); } const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(V1, 3)); geo.setIndex(I1); geo.computeVertexNormals(); rock.side = THREE.DoubleSide; g.add(new THREE.Mesh(geo, rock)); const T1 = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.0115, 0), std({ color: 0x2c5233, roughness: 1, flatShading: true }), 420), o = new THREE.Object3D(); for (let i = 0; i < 420; i++) { const k = ((rnd() * V1.length) / 3) | 0; o.position.set(V1[k * 3] + (rnd() - 0.5) * 0.02, V1[k * 3 + 1] + 0.006, V1[k * 3 + 2] + (rnd() - 0.5) * 0.02); o.scale.setScalar(V1[k * 3 + 1] > 0.15 ? 0.001 : 0.6 + rnd() * 0.7); o.updateMatrix(); T1.setMatrixAt(i, o.matrix); } g.add(T1); }
  /* streets: rings and spokes, lit */
  const C = [-0.08, -0.25], road = lit(0xff9a3c, 1.1), ring = (r) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.006, 6, 90), road); m.rotation.x = Math.PI / 2; put(m, C[0], 0.022, C[1]); }; [0.16, 0.31].forEach(ring); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.3, m = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.004, 0.011), road); m.rotation.y = -a; put(m, C[0] + Math.cos(a) * 0.24, 0.022, C[1] + Math.sin(a) * 0.24); }
  /* buildings: round, twisted and stepped ones downtown, low roofs near the edge */
  const glass = [0x2c3a4f, 0x4a4038, 0x58504a, 0x243245, 0x5e4c3e], bm = glass.map((c) => std({ color: c, metalness: 0.35, roughness: 0.35, emissiveMap: win, emissive: 0xffffff, emissiveIntensity: 1.25 })), roofs = [0x8a4324, 0x78381f, 0x3c4654].map((c) => std({ color: c, roughness: 0.9 })), walls = [0x9c7f5c, 0x8f6846, 0x9a8c76, 0x84553d].map((c) => std({ color: c, roughness: 0.9, emissiveMap: win, emissive: 0xffffff, emissiveIntensity: 0.8 })), spots = [];
  for (let i = 0; i < 900 && spots.length < 130; i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 0.84, x = Math.cos(a) * r, z = Math.sin(a) * r, d = Math.hypot(x - C[0], z - C[1]); if (z > shore(x) - 0.07 || Math.hypot(x, z) > 0.84 || z < -0.5 && Math.hypot(x, z) > 0.66 || Math.abs(d - 0.16) < 0.03 || Math.abs(d - 0.31) < 0.028 || spots.some((q) => Math.hypot(q[0] - x, q[1] - z) < 0.064)) continue; spots.push([x, z, d]); }
  for (const [x, z, d] of spots) {
    const tall = Math.max(0, 1 - d / 0.33), h = 0.05 + tall * tall * (0.25 + rnd() * 0.5) + rnd() * 0.05, w = 0.021 + rnd() * 0.009, kind = h > 0.2 ? (rnd() * 4) | 0 : 9;
    if (kind === 9) { const m = rbox(w * 2, h, w * 1.7, 0.003, d < 0.34 ? pick(bm) : pick(walls), 1); m.rotation.y = rnd() * 3; put(m, x, 0.02 + h / 2, z); if (d > 0.3) { const t = new THREE.Mesh(new THREE.ConeGeometry(w * 1.5, 0.026, 4), pick(roofs)); t.rotation.y = m.rotation.y + Math.PI / 4; put(t, x, 0.033 + h, z); } continue; }
    const geo = kind === 1 ? new THREE.LatheGeometry(Array.from({ length: 16 }, (_, i) => new THREE.Vector2(w * 1.25 * Math.sqrt(Math.max(0.01, 1 - (i / 15) ** 3)), (i / 15 - 0.5) * h)), 24) : new THREE.CylinderGeometry(w * (kind === 3 ? 0.6 : 1), w * 1.3, h, kind === 2 ? 4 : 20, 14), P = geo.attributes.position, uv = geo.attributes.uv; if (kind === 2) for (let i = 0; i < P.count; i++) { const t = (P.getY(i) / h + 0.5) * 1.3, X = P.getX(i), Z = P.getZ(i); P.setXYZ(i, X * Math.cos(t) - Z * Math.sin(t), P.getY(i), X * Math.sin(t) + Z * Math.cos(t)); } for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * h * 2.2); geo.computeVertexNormals(); put(new THREE.Mesh(geo, pick(bm)), x, 0.02 + h / 2, z); if (rnd() < 0.4) { put(new THREE.Mesh(cyl(0.0015, 0.003, 0.08, 6), std({ color: 0xcfd8e6 })), x, h + 0.055, z); put(new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 6), lit(0xff3b30, 3)), x, h + 0.096, z); }
  }
  /* docks, pier and the wheel */
  const wood = std({ color: 0xa9713f, roughness: 0.9 }); for (let i = 0; i < 4; i++) { const x = -0.62 + i * 0.17, l = 0.17; put(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, l), wood), x, 0.012, shore(x) + l / 2); for (let k = 0; k < 4; k++) put(rbox(0.034, 0.012, 0.014, 0.005, std({ color: 0xf2f2f2, roughness: 0.4 }), 2), x + (k % 2 ? 0.032 : -0.032), 0.008, shore(x) + 0.05 + (k >> 1) * 0.06); }
  const px = 0.44, pz = shore(px) + 0.26; put(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.014, 0.5), wood), px, 0.016, shore(px) + 0.2);
  const wheel = new THREE.Group(), neon = [0xff4fa3, 0x46d9ff, 0xffd166].map((c) => lit(c, 1.6)), R = 0.17; [-0.014, 0.014].forEach((z) => { const m = new THREE.Mesh(new THREE.TorusGeometry(R, 0.0035, 8, 72), neon[z < 0 ? 0 : 1]); m.position.z = z; wheel.add(m); }); for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.0025, R * 2, 0.0025), neon[i % 2]); s.rotation.z = (i / 12) * Math.PI; wheel.add(s); } const cabs = Array.from({ length: 12 }, (_, i) => { const m = rbox(0.024, 0.024, 0.02, 0.008, neon[i % 3], 2), a = (i / 12) * TAU; m.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); wheel.add(m); return m; }); put(wheel, px, R + 0.06, pz);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const m = new THREE.Mesh(cyl(0.005, 0.006, R + 0.07, 8), std({ color: 0xdadde3, metalness: 0.5, roughness: 0.4 })); m.rotation.z = x * 0.32; put(m, px + x * 0.03, (R + 0.06) / 2 + 0.01, pz + z * 0.026); }
  /* boats and cars */
  const boats = Array.from({ length: 5 }, (_, i) => { const b = new THREE.Group(); b.add(rbox(0.06, 0.014, 0.02, 0.006, std({ color: 0xf4f4f4, roughness: 0.4 }), 2)); const s = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.075, 3), std({ color: pick([0xffffff, 0xe34b3b]), roughness: 0.8, side: THREE.DoubleSide })); s.scale.z = 0.15; s.position.y = 0.046; b.add(s); g.add(b); return b; });
  const cars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.014, 0.006, 0.007), lit(0xfff0cf, 2.2), 46), M = new THREE.Object3D(); cars.frustumCulled = false; g.add(cars);
  /* one shell at a time, over the water */
  const N = 150, dir = Array.from({ length: N }, () => { const y = rnd() * 2 - 1, a = rnd() * TAU, r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y, Math.sin(a) * r]; }), fp = new THREE.BufferGeometry(); fp.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3)); const dot = canvasTex(32, 32, (c) => { const r = c.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, "#fff"); r.addColorStop(0.35, "rgba(255,255,255,.7)"); r.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = r; c.fillRect(0, 0, 32, 32); }), fm = new THREE.PointsMaterial({ size: 0.11, map: dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), fw = new THREE.Points(fp, fm); fw.frustumCulled = false; g.add(fw); const hue = [0xffc46b, 0xff6fae, 0x7fd4ff, 0xb9ff8a, 0xffffff];
  g.traverse((m) => { if (m.material && "envMapIntensity" in m.material) m.material.envMapIntensity = 0.45; });
  const turn = new THREE.Group(); turn.add(g); turn.rotation.set(0.5, 0, 0);
  fw.visible = false; const wrap = normalize(turn); fw.visible = true;
  wrap.userData.spin = (o, t) => {
    g.rotation.y = -0.35 + Math.sin(t * 0.12) * 0.55; wheel.rotation.z = t * 0.25; cabs.forEach((c) => (c.rotation.z = -t * 0.25));
    boats.forEach((b, i) => { const a = 0.95 + Math.sin(t * 0.06 + i * 1.7) * 0.5 + 0.55 * (i % 2), r = 0.74 + (i % 3) * 0.075; b.position.set(Math.cos(a) * r, 0.008 + Math.sin(t * 1.4 + i) * 0.002, Math.sin(a) * r); b.rotation.y = -a + Math.PI / 2; });
    for (let i = 0; i < 46; i++) { const big = i % 3, r = (big ? 0.31 : 0.16) + (i % 2 ? 0.006 : -0.006), a = (i / 46) * TAU + t * (i % 2 ? 0.1 : -0.1) * (big ? 1 : 1.7); M.position.set(C[0] + Math.cos(a) * r, 0.03, C[1] + Math.sin(a) * r); M.rotation.y = -a + Math.PI / 2; M.updateMatrix(); cars.setMatrixAt(i, M.matrix); } cars.instanceMatrix.needsUpdate = true;
    const q = (t % 3.2) / 3.2, n = (t / 3.2) | 0, k = 1 - Math.pow(1 - Math.min(1, q * 1.15), 3), e = 0.3 + (n % 3) * 0.05, A = fp.attributes.position, x0 = -0.3 + ((n * 0.37) % 1) * 0.6, y0 = 0.78 + ((n * 0.61) % 1) * 0.12; fm.color.setHex(hue[n % 5]); fm.opacity = Math.max(0, 1 - q * 1.15); for (let i = 0; i < N; i++) { const d = dir[i]; A.setXYZ(i, x0 + d[0] * e * k, y0 + d[1] * e * k - q * q * 0.16, 0.45 + d[2] * e * k); } A.needsUpdate = true; fm.size = 0.11 * o.scale.x * 0.35;
  };
  return wrap;
}

/* upwrapOS: its desktop with a few windows, one of them typing into City Hack */
function osTex(accent) {
  return canvasTex(2048, 1280, (c, w, h, T = 99) => {
    const bg = c.createLinearGradient(0, 0, w, h); bg.addColorStop(0, "#04060d"); bg.addColorStop(1, "#101a33"); c.fillStyle = bg; c.fillRect(0, 0, w, h);
    /* a black hole for wallpaper */
    c.save(); c.translate(w * 0.66, h * 0.4); c.rotate(-0.28); for (let i = 46; i > 0; i--) { c.strokeStyle = `rgba(${255},${150 + i * 2},${70 + i * 3},${0.05 + 0.3 * (1 - i / 46)})`; c.lineWidth = 7; c.beginPath(); c.ellipse(0, 0, 190 + i * 9, 34 + i * 2.4, 0, 0, 7); c.stroke(); } c.fillStyle = "#000"; c.beginPath(); c.arc(0, 0, 150, 0, 7); c.fill(); c.strokeStyle = "#ffe2b0"; c.lineWidth = 8; c.beginPath(); c.arc(0, 0, 156, 0, 7); c.stroke(); c.strokeStyle = "#ffcf8a"; c.lineWidth = 16; c.beginPath(); c.ellipse(0, 0, 250, 46, 0, 0.12, Math.PI - 0.12); c.stroke(); c.restore();
    const frame = (x, y, W, H, t) => { c.shadowColor = "rgba(0,0,0,.6)"; c.shadowBlur = 50; rr(c, x, y, W, H, 20); c.fillStyle = "#0c0d11"; c.fill(); c.shadowBlur = 0; c.strokeStyle = "rgba(255,255,255,.16)"; c.lineWidth = 2; c.stroke(); txt(c, t, x + 28, y + 42, F(700, 25), "#f2f3f5"); ["–", "▢", "✕"].forEach((g, i) => txt(c, g, x + W - 130 + i * 46, y + 41, F(500, 24), "#a5a8b0", "center")); };
    /* City Hack */
    const X = 90, Y = 90, W = 1120, H = 860; frame(X, Y, W, H, "City Hack"); c.save(); rr(c, X + 2, Y + 62, W - 4, H - 64, 18); c.clip(); const sk = c.createLinearGradient(0, Y + 62, 0, Y + 560); sk.addColorStop(0, "#0a1024"); sk.addColorStop(1, "#33203a"); c.fillStyle = sk; c.fillRect(X, Y + 62, W, 500);
    const SC = 7, LN = [["colour party", "The street lights are having a party"], ["bridges up", "Bridges going up once the last car is clear"], ["signals chaos", "The lights are making it up as they go"], ["finale", "Everything on the barges is going up"]], li = T >= 99 ? 0 : ((T / SC) | 0) % LN.length, ph = T >= 99 ? SC : T % SC, L = LN[li], shown = L[0].slice(0, Math.max(0, ((ph - 0.4) * 9) | 0)), done = ph > 0.4 + L[0].length / 9 + 0.5;
    let s = 7; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 44; i++) { const bw = 20 + rn() * 26, x = X + 10 + i * 25, d = Math.abs(i - 20) / 24, bh = 50 + (1 - d) * 250 * (0.3 + rn() * 0.7); c.fillStyle = i % 2 ? "#0b0e17" : "#121624"; c.fillRect(x, Y + 500 - bh, bw, bh); for (let y = Y + 508 - bh; y < Y + 490; y += 13) for (let q = 4; q < bw - 5; q += 9) if (rn() > 0.5) { c.fillStyle = li === 0 && done ? `hsl(${(i * 40 + T * 90) % 360},85%,66%)` : "#ffbf6d"; c.fillRect(x + q, y, 5, 6); } }
    c.fillStyle = "#0a1a2a"; c.fillRect(X, Y + 500, W, 62); [[200, 330, "Bridge"], [470, 200, "Billboards"], [720, 300, "Lights"], [960, 260, "Wheel"]].forEach(([x, y, n], i) => { const on = done && i === li; c.strokeStyle = on ? "#ffb454" : accent; c.lineWidth = 4; c.beginPath(); c.arc(X + x, Y + y, 15 + (on ? 6 * Math.sin(T * 6) : 0), 0, 7); c.stroke(); rr(c, X + x + 26, Y + y - 19, c.measureText(n).width + 30, 38, 9); c.fillStyle = "rgba(0,0,0,.75)"; c.fill(); txt(c, n, X + x + 38, Y + y + 8, F(650, 22), "#fff"); });
    if (li === 3 && done) for (let b = 0; b < 3; b++) { const q = ((ph * 0.7 + b * 0.33) % 1), cx = X + 300 + b * 260, cy = Y + 190 + (b % 2) * 50; c.strokeStyle = ["#ffd166", "#ff6fae", "#7fd4ff"][b]; c.globalAlpha = 1 - q; c.lineWidth = 5; for (let k = 0; k < 20; k++) { const a = (k / 20) * 6.283, r = 110 * q; c.beginPath(); c.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); c.lineTo(cx + Math.cos(a) * (r + 18), cy + Math.sin(a) * (r + 18)); c.stroke(); } c.globalAlpha = 1; }
    c.fillStyle = "#07080b"; c.fillRect(X, Y + 562, W, 320); txt(c, "city> look harbour", X + 30, Y + 616, M(500, 26), "#8d93a0"); txt(c, "Looking at harbour", X + 30, Y + 656, M(500, 26), "#d5d8de"); txt(c, "city> " + shown + (T < 99 && T % 1 < 0.55 ? "▌" : ""), X + 30, Y + 716, M(600, 28), "#fff"); if (done) txt(c, L[1], X + 30, Y + 760, M(500, 26), "#ffb454"); c.restore();
    /* files and music */
    frame(1290, 520, 660, 470, "Files"); ["Documents", "Pictures", "Music", "Projects", "Notes", "Saved cities"].forEach((n, i) => { const x = 1340 + (i % 3) * 200, y = 620 + ((i / 3) | 0) * 180; rr(c, x, y, 52, 20, 6); c.fillStyle = "#7dbbf0"; c.fill(); rr(c, x, y + 10, 118, 82, 10); c.fillStyle = "#9fd0f8"; c.fill(); txt(c, n, x + 59, y + 126, F(600, 21), "#dfe3ea", "center"); });
    /* taskbar */
    rr(c, w / 2 - 430, h - 122, 860, 92, 26); c.fillStyle = "rgba(14,16,22,.94)"; c.fill(); c.strokeStyle = "rgba(255,255,255,.16)"; c.lineWidth = 2; c.stroke(); ["#ffffff", "#9fd0f8", "#a78bfa", "#d9f99d", "#ffb454", "#f472b6", "#34d399"].forEach((q, i) => { rr(c, w / 2 - 400 + i * 84, h - 108, 64, 64, 18); c.fillStyle = q; c.fill(); txt(c, ["u", "F", "T", ">", "C", "♪", "♞"][i], w / 2 - 368 + i * 84, h - 75, F(850, 34), "#0b0c10", "center", "middle"); }); txt(c, "21:30", w / 2 + 380, h - 66, F(650, 28), "#fff", "right");
  }, { live: true });
}

/* Endfeather: a glowing end-coloured feather */
function feather() {
  const tex = canvasTex(512, 1536, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const cx = (y) => w / 2 + Math.sin((y / h) * Math.PI) * 40;
    for (let i = 0; i < 260; i++) {
      const y = 120 + (i / 260) * (h - 300), side = i % 2 ? 1 : -1, t = y / h;
      const len = Math.sin(Math.min(1, (y - 60) / (h - 360)) * Math.PI) * 210 + 20;
      const gap = rnd() < 0.04;
      if (gap) continue;
      const grd = c.createLinearGradient(cx(y), y, cx(y) + side * len, y - len * 0.5);
      grd.addColorStop(0, `hsla(${275 - t * 40},70%,${22 + t * 10}%,1)`); grd.addColorStop(0.6, `hsla(${290 - t * 60},85%,${55 + t * 8}%,.95)`); grd.addColorStop(1, `hsla(${185 + t * 20},90%,70%,.75)`);
      c.strokeStyle = grd; c.lineWidth = 5; c.beginPath(); c.moveTo(cx(y), y); c.quadraticCurveTo(cx(y) + side * len * 0.5, y - len * 0.15, cx(y) + side * len, y - len * 0.55); c.stroke();
    }
    c.strokeStyle = "#efe4ff"; c.lineWidth = 9; c.beginPath(); c.moveTo(cx(60), 60); for (let y = 60; y < h - 40; y += 20) c.lineTo(cx(y), y); c.stroke();
  });
  const geo = new THREE.PlaneGeometry(0.34, 1, 12, 40), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin((y + 0.5) * Math.PI) * 0.08 + x * x * 0.9 - x * 0.1); }
  geo.computeVertexNormals();
  const mat = std({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.55, transparent: true, alphaTest: 0.15, side: THREE.DoubleSide, roughness: 0.5 });
  const f = new THREE.Mesh(geo, mat);
  f.rotation.z = -0.5;
  const g = new THREE.Group(); g.add(f);
  // end sparkles
  const N = 120, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pos[i * 3] = (rnd() - 0.5) * 0.9; pos[i * 3 + 1] = (rnd() - 0.5) * 1.1; pos[i * 3 + 2] = (rnd() - 0.5) * 0.5; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const dot = canvasTex(64, 64, (c) => { const r = c.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.3, "rgba(216,160,255,.8)"); r.addColorStop(1, "rgba(160,80,255,0)"); c.fillStyle = r; c.fillRect(0, 0, 64, 64); });
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.04, map: dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xd8b4fe }));
  g.add(pts);
  const wrap = normalize(g);
  wrap.userData.spin = (o, t) => { f.rotation.z = -0.5 + Math.sin(t * 0.9) * 0.08; f.rotation.y = Math.sin(t * 0.6) * 0.35; pts.rotation.y = t * 0.2; };
  return wrap;
}

/* Endfeather: a light Discord client window, with its feather */
function endTex(accent) {
  return canvasTex(2048, 1280, (c, w, h, T = 99) => {
    c.fillStyle = "#1e1f22"; c.fillRect(0, 0, w, h);
    // title bar
    c.fillStyle = "#17181b"; c.fillRect(0, 0, w, 46);
    c.strokeStyle = accent; c.lineWidth = 4; c.beginPath(); c.moveTo(22, 34); c.quadraticCurveTo(30, 10, 46, 10); c.quadraticCurveTo(40, 26, 22, 34); c.stroke();
    txt(c, "Endfeather", 58, 31, F(700, 20), "#e8e3f5");
    rr(c, 190, 12, 120, 24, 12); c.fillStyle = "rgba(192,132,252,.16)"; c.fill(); txt(c, "Endcord on", 250, 29, F(700, 15), accent, "center");
    ["—", "▢", "✕"].forEach((g, i) => txt(c, g, w - 130 + i * 46, 31, F(500, 20), "#a7a3b3", "center"));
    // server rail
    const sv = [[accent, "E"], ["#5865f2", "M"], ["#23a55a", "S"], ["#f0b232", "D"], ["#eb459e", "A"], ["#3ba1ff", "T"]];
    sv.forEach(([col, l], i) => { const y = 74 + i * 86; if (i === 0) { c.fillStyle = "#fff"; rr(c, 0, y + 8, 6, 48, 3); c.fill(); } rr(c, 20, y, 64, 64, i === 0 ? 20 : 32); c.fillStyle = col; c.fill(); txt(c, l, 52, y + 33, F(800, 26), "#fff", "center", "middle"); });
    // channels
    c.fillStyle = "#2b2d31"; c.fillRect(104, 46, 300, h - 46);
    txt(c, "upwraps hub", 126, 92, F(800, 22), "#f2f3f5");
    c.fillStyle = "rgba(255,255,255,.06)"; c.fillRect(104, 116, 300, 2);
    txt(c, "TEXT CHANNELS", 126, 154, F(700, 15), "#949ba4");
    ["general", "projects", "endfeather", "mods", "showcase", "music"].forEach((ch, i) => { const y = 176 + i * 50; if (i === 2) { rr(c, 114, y, 280, 42, 8); c.fillStyle = "#404249"; c.fill(); } txt(c, "#  " + ch, 130, y + 29, F(600, 20), i === 2 ? "#fff" : "#949ba4"); });
    txt(c, "VOICE", 126, 520, F(700, 15), "#949ba4");
    ["Lounge", "Gaming"].forEach((ch, i) => txt(c, "🔊  " + ch, 130, 556 + i * 46, F(600, 20), "#949ba4"));
    c.fillStyle = "#232428"; c.fillRect(104, h - 76, 300, 76);
    c.fillStyle = accent; c.beginPath(); c.arc(140, h - 38, 20, 0, 7); c.fill(); c.fillStyle = "#23a55a"; c.beginPath(); c.arc(154, h - 24, 7, 0, 7); c.fill();
    txt(c, "upwraps", 172, h - 42, F(700, 18), "#f2f3f5"); txt(c, "online", 172, h - 20, F(500, 15), "#949ba4");
    // chat
    const X = 404, CW = w - X - 360;
    c.fillStyle = "#313338"; c.fillRect(X, 46, CW, h - 46);
    txt(c, "#  endfeather", X + 24, 90, F(700, 22), "#f2f3f5"); txt(c, "light Discord client with Endcord built in", X + 200, 90, F(500, 18), "#949ba4");
    c.fillStyle = "rgba(0,0,0,.25)"; c.fillRect(X, 114, CW, 2);
    const msgs = [["upwraps", accent, "Today at 14:02", ["Endfeather v1.1.0 is out, grab it from the site"]], ["upwraps", accent, "Today at 14:03", ["it runs on the WebView2 that ships with Windows, so there's no bundled Chromium", "close the window and it parks in the tray, pings still come in"]], ["upwraps", accent, "Today at 14:05", ["Endcord's plugins, themes and settings panel load right inside Discord"]], ["upwraps", accent, "Today at 14:06", ["telemetry blocking and the unread badge come from Feathercord"]]];
    let y = 170;
    msgs.forEach(([who, col, when, lines]) => { c.fillStyle = col; c.beginPath(); c.arc(X + 48, y + 18, 22, 0, 7); c.fill(); txt(c, who, X + 86, y + 12, F(700, 20), col); txt(c, when, X + 96 + c.measureText(who).width, y + 12, F(500, 15), "#949ba4"); lines.forEach((l, i) => txt(c, l, X + 86, y + 44 + i * 30, F(500, 20), "#dbdee1")); y += 70 + lines.length * 30; });
    const RE = ["just pushed a fix for the tray icon", "themes sync between PCs now", "anyone want to try the beta?", "RAM use is down to 80 MB"], EC = 7, ri = Math.floor(T / EC) % RE.length, eph = T >= 99 ? -1 : T % EC, say = RE[ri];
    const typedE = eph < 0 ? "" : say.slice(0, Math.floor(Math.min(eph, 3.2) / 3.2 * say.length));
    if (eph >= 3.6) { c.globalAlpha = Math.min(1, (eph - 3.6) / 0.3); c.fillStyle = accent; c.beginPath(); c.arc(X + 48, y + 18, 22, 0, 7); c.fill(); txt(c, "upwraps", X + 86, y + 12, F(700, 20), accent); txt(c, "Today at 14:06", X + 96 + c.measureText("upwraps").width, y + 12, F(500, 15), "#949ba4"); txt(c, say, X + 86, y + 44, F(500, 20), "#dbdee1"); c.globalAlpha = 1; }
    rr(c, X + 20, h - 86, CW - 40, 60, 12); c.fillStyle = "#383a40"; c.fill(); if (typedE && eph < 3.6) { txt(c, typedE, X + 50, h - 48, F(500, 20), "#dbdee1"); c.font = F(500, 20); c.fillStyle = "#dbdee1"; c.fillRect(X + 52 + c.measureText(typedE).width, h - 66, 2, 24); txt(c, "upwraps is typing…", X + 22, h - 8, F(600, 14), "#b5bac1"); }
    else txt(c, "Message #endfeather", X + 50, h - 48, F(500, 20), "#6d6f78");
    // Endcord plugins panel
    const PX = w - 360;
    c.fillStyle = "#2b2d31"; c.fillRect(PX, 46, 360, h - 46);
    txt(c, "ENDCORD", PX + 24, 92, F(800, 16), accent); txt(c, "Plugins", PX + 24, 126, F(800, 26), "#f2f3f5");
    [["Themes", 1], ["Custom CSS", 1], ["Better folders", 1], ["Silent typing", 0], ["Translate", 1], ["Spotify controls", 0]].forEach(([n, on], i) => { const yy = 170 + i * 62; rr(c, PX + 18, yy, 324, 52, 10); c.fillStyle = "#232428"; c.fill(); txt(c, n, PX + 36, yy + 33, F(600, 19), "#dbdee1"); rr(c, PX + 274, yy + 14, 50, 26, 13); c.fillStyle = on ? accent : "#4e5058"; c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(PX + (on ? 311 : 287), yy + 27, 10, 0, 7); c.fill(); });
    // tray menu (from the README)
    rr(c, PX + 18, h - 300, 324, 270, 14); c.fillStyle = "#111214"; c.fill(); c.strokeStyle = "rgba(255,255,255,.08)"; c.lineWidth = 2; c.stroke();
    txt(c, "Tray", PX + 36, h - 262, F(800, 16), "#949ba4");
    [["✓  Load Endcord", "#f2f3f5"], ["Update Endcord now", "#dbdee1"], ["Clear cache", "#dbdee1"], ["Quit", "#f87171"]].forEach(([t, col], i) => txt(c, t, PX + 36, h - 218 + i * 48, F(600, 20), col));
  }, { live: true });
}
function endfeather(accent) {
  // centre and size on the window only, then pin the feather to its top-left corner
  const wrap = normalize(windowSlab(endTex(accent)));
  const f = feather();
  f.scale.multiplyScalar(0.3); f.position.set(-0.47, 0.27, 0.1); f.rotation.z = 0.55;
  wrap.add(f);
  wrap.userData.spin = (o, t) => f.userData.spin?.(f, t);
  return wrap;
}

/* Rooq+: a chessboard mid-game */
function chess(accent) {
  const g = new THREE.Group();
  const N = 8, SQ = 0.125, B = N * SQ;
  const boardTex = canvasTex(1024, 1024, (c, w, h) => {
    const q = w / N;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { c.fillStyle = (x + y) % 2 ? "#7a5a3a" : "#eadbc2"; c.fillRect(x * q, y * q, q, q); }
    // last move highlight and a coach arrow, like a game review
    c.fillStyle = "rgba(232,192,122,.55)"; c.fillRect(4 * q, 4 * q, q, q); c.fillRect(4 * q, 6 * q, q, q);
    c.strokeStyle = "rgba(90,200,120,.85)"; c.lineWidth = q * 0.18; c.lineCap = "round";
    c.beginPath(); c.moveTo(6.5 * q, 7.5 * q); c.lineTo(5.5 * q, 5.7 * q); c.stroke();
    c.fillStyle = "rgba(90,200,120,.85)"; c.beginPath(); c.moveTo(5.5 * q, 5.3 * q); c.lineTo(5.15 * q, 6.0 * q); c.lineTo(5.85 * q, 6.0 * q); c.fill();
  });
  const top = new THREE.Mesh(new THREE.PlaneGeometry(B, B), new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.55 }));
  top.rotation.x = -Math.PI / 2; top.position.y = 0.0405;
  const frame = new THREE.Mesh(new RoundedBoxGeometry(B + 0.08, 0.08, B + 0.08, 4, 0.02), new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.45, metalness: 0.05 }));
  g.add(frame, top);

  const white = new THREE.MeshStandardMaterial({ color: 0xf1ece2, roughness: 0.32, metalness: 0.05 });
  const black = new THREE.MeshStandardMaterial({ color: 0x1b1b1f, roughness: 0.28, metalness: 0.15 });
  const lathe = (pts, mat) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 32), mat);
  const base = [[0, 0], [0.042, 0], [0.044, 0.012], [0.036, 0.02], [0.03, 0.026]];
  const P = {
    pawn: (m) => { const o = lathe([...base, [0.018, 0.05], [0.014, 0.07], [0.022, 0.074], [0.012, 0.078], [0, 0.078]], m); const h = new THREE.Mesh(new THREE.SphereGeometry(0.021, 24, 16), m); h.position.y = 0.092; o.add(h); return o; },
    rook: (m) => { const o = lathe([...base, [0.024, 0.04], [0.024, 0.09], [0.032, 0.096], [0.032, 0.112], [0, 0.112]], m); for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.016, 0.014), m); const a = (i / 4) * Math.PI * 2 + Math.PI / 4; t.position.set(Math.cos(a) * 0.024, 0.12, Math.sin(a) * 0.024); o.add(t); } return o; },
    bishop: (m) => { const o = lathe([...base, [0.017, 0.06], [0.013, 0.085], [0.024, 0.09], [0.012, 0.095]], m); const h = new THREE.Mesh(new THREE.SphereGeometry(0.022, 24, 16), m); h.scale.y = 1.45; h.position.y = 0.118; const k = new THREE.Mesh(new THREE.SphereGeometry(0.007, 12, 8), m); k.position.y = 0.152; o.add(h, k); return o; },
    queen: (m) => { const o = lathe([...base, [0.02, 0.07], [0.016, 0.11], [0.03, 0.12], [0.026, 0.135], [0.012, 0.14], [0, 0.14]], m); for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 8), m); const a = (i / 8) * Math.PI * 2; b.position.set(Math.cos(a) * 0.024, 0.138, Math.sin(a) * 0.024); o.add(b); } const k = new THREE.Mesh(new THREE.SphereGeometry(0.01, 12, 8), m); k.position.y = 0.152; o.add(k); return o; },
    king: (m) => { const o = lathe([...base, [0.021, 0.075], [0.017, 0.12], [0.03, 0.128], [0.024, 0.145], [0, 0.145]], m); const v = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.04, 0.01), m); v.position.y = 0.165; const hz = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.01, 0.01), m); hz.position.y = 0.168; o.add(v, hz); return o; },
  };
  // a calm Italian-style middlegame
  const W = [["king", 6, 7], ["queen", 3, 7], ["rook", 5, 7], ["rook", 0, 7], ["bishop", 2, 4], ["pawn", 0, 6], ["pawn", 1, 6], ["pawn", 2, 5], ["pawn", 4, 4], ["pawn", 5, 6], ["pawn", 6, 6], ["pawn", 7, 6]];
  const Bk = [["king", 6, 0], ["queen", 3, 0], ["rook", 5, 0], ["rook", 0, 0], ["bishop", 2, 3], ["pawn", 0, 1], ["pawn", 1, 1], ["pawn", 2, 1], ["pawn", 3, 2], ["pawn", 4, 3], ["pawn", 5, 1], ["pawn", 6, 1], ["pawn", 7, 2]];
  const place = (list, m) => list.forEach(([k, x, y]) => { const o = P[k](m); o.position.set((x - 3.5) * SQ, 0.041, (y - 3.5) * SQ); o.scale.setScalar(1.25); g.add(o); });
  place(W, white); place(Bk, black);
  g.rotation.x = 0.55;   // tip it toward the camera so the board reads
  const wrap = normalize(g);
  wrap.userData.spin = (o, t) => (g.rotation.y = Math.sin(t * 0.35) * 0.25);
  return wrap;
}

/* Games: a Ghoul from Shoot For Monsters, built from studded blocks */
let _stud;
const studs = (color, o = {}) => { _stud ||= canvasTex(64, 64, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 64, 64); g.fillStyle = "#c9c9c9"; rr(g, 19, 19, 26, 26, 6); g.fill(); g.fillStyle = "#e9e9e9"; rr(g, 24, 24, 16, 16, 4); g.fill(); }); _stud.wrapS = _stud.wrapT = THREE.RepeatWrapping; return std({ map: _stud, color, roughness: 0.8, metalness: 0, ...o }); };
function brick(w, h, d, mat, x, y, z, rot) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, u = 0.22, S6 = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < uv.count; i++) { const s = S6[(i / 4) | 0]; uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(s[0] / u)), uv.getY(i) * Math.max(1, Math.round(s[1] / u))); }
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); if (rot) m.rotation.set(...rot); return m;
}
function ghoul() {
  const g = new THREE.Group(), bone = studs("#b9ad8b"), pale = studs("#e9e0c6"), shade = studs("#8d8162"), dark = std({ color: 0x050403, roughness: 1, envMapIntensity: 0 }), eye = new THREE.MeshBasicMaterial({ color: 0xffc52e, toneMapped: false });
  const A = (...m) => g.add(...m);
  // hunched: hips high at the back, shoulders forward, ribs showing
  A(brick(0.62, 0.42, 0.5, shade, 0, 1.55, -0.6), brick(0.46, 1.0, 0.42, shade, 0, 1.95, -0.3, [0.75, 0, 0]), brick(1.3, 0.72, 0.62, bone, 0, 2.55, 0.3, [0.85, 0, 0]));
  for (let i = 0; i < 4; i++) A(brick(0.98 - i * 0.1, 0.11, 0.6, pale, 0, 2.2 - i * 0.19, 0.08 - i * 0.17, [0.75, 0, 0]));
  for (let i = 0; i < 5; i++) A(brick(0.15, 0.26, 0.15, pale, 0, 2.02 + i * 0.24, -0.78 + i * 0.22, [-0.7, 0, 0]));
  for (const s of [-1, 1]) {
    A(brick(0.26, 1.4, 0.28, bone, s * 1.0, 2.0, 0.68, [-0.3, 0, s * 0.3]), brick(0.22, 1.25, 0.24, shade, s * 1.2, 0.95, 1.0, [0.12, 0, s * -0.04]), brick(0.36, 0.2, 0.36, pale, s * 1.18, 0.34, 0.93));
    for (let c = -1; c <= 1; c++) A(brick(0.09, 0.48, 0.1, pale, s * 1.18 + c * 0.15, 0.16, 1.12 + (c ? 0 : 0.08), [-0.55, 0, c * 0.12]));
    A(brick(0.3, 0.95, 0.32, bone, s * 0.4, 1.15, -0.38, [-0.6, 0, 0]), brick(0.24, 0.85, 0.24, shade, s * 0.42, 0.46, -0.42, [0.45, 0, 0]), brick(0.3, 0.14, 0.58, pale, s * 0.42, 0.07, -0.1));
  }
  const head = new THREE.Group(); head.position.set(0, 2.82, 1.0); head.rotation.x = 0.1; g.add(head);
  head.add(brick(1.12, 0.56, 0.95, pale, 0, 0.42, 0.05), brick(0.82, 0.3, 0.62, pale, 0, 0.12, 0.5), brick(0.8, 0.66, 0.6, dark, 0, -0.16, 0), brick(1.18, 0.14, 0.24, bone, 0, 0.62, 0.5));
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.05), eye); e.position.set(s * 0.29, 0.4, 0.585); head.add(brick(0.34, 0.28, 0.12, dark, s * 0.29, 0.42, 0.5), e, brick(0.09, 0.14, 0.06, dark, s * 0.1, 0.16, 0.8), brick(0.13, 0.62, 0.5, bone, s * 0.5, -0.02, -0.12)); }
  for (let i = 0; i < 6; i++) head.add(brick(0.09, [0.42, 0.24, 0.34, 0.28, 0.22, 0.44][i], 0.09, pale, -0.34 + i * 0.136, -0.14, 0.75));
  const jaw = new THREE.Group(); jaw.position.set(0, -0.36, -0.2); head.add(jaw);
  jaw.add(brick(0.9, 0.18, 0.95, bone, 0, -0.1, 0.45)); for (let i = 0; i < 5; i++) jaw.add(brick(0.09, [0.36, 0.2, 0.28, 0.18, 0.34][i], 0.09, pale, -0.32 + i * 0.16, 0.1, 0.86));
  // the canyon floor it stands on
  const f1 = studs("#6b4a2e"), f2 = studs("#4c3420"), grass = studs("#7c8a45"), soil = studs("#33231a");
  for (let x = 0; x < 5; x++) for (let z = 0; z < 5; z++) A(brick(0.72, 0.16, 0.72, (x + z) % 2 ? f1 : f2, (x - 2) * 0.72, -0.08, (z - 2) * 0.72 + 0.35));
  A(brick(3.6, 0.42, 3.6, soil, 0, -0.37, 0.35)); for (const [x, z, h] of [[-1.55, -1.1, 0.5], [-1.35, -1.2, 0.34], [1.5, -1.0, 0.42], [1.6, 1.6, 0.3]]) A(brick(0.12, h, 0.12, grass, x, h / 2, z, [0.1, 0, 0.12]));
  g.rotation.set(0.12, 0, 0);
  const o = normalize(g); o.userData.spin = (_, t) => { const c = t % 5; jaw.rotation.x = 0.42 + 0.07 * Math.sin(t * 1.3) + (c > 4 ? 0.3 * Math.sin((c - 4) * Math.PI) : 0); head.rotation.y = 0.28 * Math.sin(t * 0.55); };
  return o;
}
/* Games: the TVA intake desk, an old amber terminal with three buttons */
function intakeDesk() {
  const g = new THREE.Group(), tan = std({ color: 0xc9ad7c, roughness: 0.55 }), wood = std({ color: 0x5a2f16, roughness: 0.6 }), black = std({ color: 0x17100a, roughness: 0.5 });
  const tex = canvasTex(1024, 768, (c, W, H) => {
    const gr = c.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 640); gr.addColorStop(0, "#4a2508"); gr.addColorStop(1, "#1d0c02"); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    txt(c, "Case file", 70, 118, F(800, 64), "#ffa938"); txt(c, "Hazel Pike", 70, 214, M(600, 46), "#ffe0ae"); txt(c, "Timeline TL-4471-K", 70, 280, M(500, 42), "#f0bd78");
    c.strokeStyle = "#ffa938"; c.lineWidth = 5; rr(c, 70, 330, W - 140, 180, 14); c.stroke(); c.strokeStyle = "#a8f07c"; c.lineWidth = 9; c.beginPath();
    for (let x = 0; x <= W - 180; x += 4) c.lineTo(90 + x, 420 + (Math.sin(x / 26) * 34 + Math.sin(x / 11) * 20) * Math.sin((x / (W - 180)) * Math.PI)); c.stroke();
    [["Approve", "#3d9a55"], ["Confiscate", "#c4700f"], ["Prune", "#d23a2a"]].forEach(([s, col], i) => { c.fillStyle = col; rr(c, 70 + i * 302, 570, 280, 110, 14); c.fill(); txt(c, s, 210 + i * 302, 640, F(700, 42), "#fff", "center"); });
    c.fillStyle = "rgba(0,0,0,.2)"; for (let y = 0; y < H; y += 8) c.fillRect(0, y, W, 3);
  });
  const crt = new THREE.Group(), body = rbox(2.5, 2.05, 1.5, 0.16, tan), bez = rbox(2.2, 1.7, 0.12, 0.12, black), scr = new THREE.Mesh(roundedPlane(2.0, 1.5, 0.1), unlit(tex)); bez.position.z = 0.74; scr.position.z = 0.812; crt.add(body, bez, scr);
  const back = rbox(1.7, 1.4, 0.7, 0.2, tan); back.position.set(0, 0, -1.0); crt.add(back); crt.position.set(-0.3, 1.32, 0); crt.rotation.x = -0.05; g.add(crt);
  const top = rbox(4.6, 0.24, 2.6, 0.06, wood); top.position.set(0.15, 0.1, 0.45); g.add(top);
  [["#48b866", -1.15], ["#f08c1e", -0.3], ["#e23b2b", 0.55]].forEach(([c, x]) => { const p = rbox(0.68, 0.12, 0.5, 0.05, black), b = rbox(0.54, 0.14, 0.36, 0.06, std({ color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.35 })); p.position.set(x, 0.27, 1.32); b.position.set(x, 0.36, 1.32); g.add(p, b); });
  const base = rbox(0.62, 0.3, 0.7, 0.06, black), lev = new THREE.Group(), rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.95, 16), std({ color: 0xd8d8d8, metalness: 0.8, roughness: 0.25 })), knob = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), std({ color: 0xe02a1c, roughness: 0.3, emissive: 0x7a0f08, emissiveIntensity: 0.4 }));
  base.position.set(1.7, 0.36, 0.7); rod.position.y = 0.48; knob.position.y = 1.0; lev.add(rod, knob); lev.position.set(1.7, 0.45, 0.7); g.add(base, lev);
  g.rotation.x = 0.16;
  const o = normalize(g); o.userData.spin = (_, t) => { const c = t % 6; lev.rotation.x = -0.35 + (c > 5 ? 0.9 * Math.sin((c - 5) * Math.PI) : 0); };
  return o;
}
/* /sites: a sphere of app tiles */
function appSphere() {
  const draws = [
    (c, w, h) => { const img = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let zx = 0, zy = 0, i = 0; const cx = (x / w) * 3 - 2.2, cy = (y / h) * 2.2 - 1.1; while (zx * zx + zy * zy < 4 && i < 40) { const t = zx * zx - zy * zy + cx; zy = 2 * zx * zy + cy; zx = t; i++; } const k = (y * w + x) * 4, v = i === 40 ? 0 : i / 40; img.data[k] = v * 80; img.data[k + 1] = v * 140 + 20; img.data[k + 2] = 90 + v * 165; img.data[k + 3] = 255; } c.putImageData(img, 0, 0); },
    (c, w, h) => { c.fillStyle = "#050a05"; c.fillRect(0, 0, w, h); c.fillStyle = "#4ade80"; for (let y = 0; y < h; y += 10) for (let x = 0; x < w; x += 10) if (rnd() < 0.3) c.fillRect(x, y, 8, 8); },
    (c, w, h) => { c.fillStyle = "#000"; c.fillRect(0, 0, w, h); for (let i = 0; i < 32; i++) { const v = rnd(); c.fillStyle = `hsl(${200 + v * 120},80%,60%)`; c.fillRect(i * (w / 32), h - v * h * 0.9, w / 32 - 1, v * h * 0.9); } },
    (c, w, h) => { c.fillStyle = "#06020a"; c.fillRect(0, 0, w, h); c.lineWidth = 1.5; for (let i = 0; i < 90; i++) { let x = rnd() * w, y = rnd() * h; c.strokeStyle = `hsla(${rnd() * 360},80%,65%,.7)`; c.beginPath(); c.moveTo(x, y); for (let s = 0; s < 14; s++) { const a = Math.sin(x * 0.03) + Math.cos(y * 0.03); x += Math.cos(a) * 5; y += Math.sin(a) * 5; c.lineTo(x, y); } c.stroke(); } },
    (c, w, h) => { c.fillStyle = "#1a1a1a"; c.fillRect(0, 0, w, h); const n = ["", "1", "2", "", "3", "1", "", "2"]; for (let y = 0; y < 6; y++) for (let x = 0; x < 8; x++) { const o = rnd() < 0.55; c.fillStyle = o ? "#0e0e0e" : "#3a3a3a"; c.fillRect(x * 32 + 2, y * 32 + 2, 28, 28); if (o) txt(c, pick(n), x * 32 + 16, y * 32 + 17, F(800, 18), pick(["#60a5fa", "#4ade80", "#f87171"]), "center", "middle"); } },
    (c, w, h) => { c.fillStyle = "#bbada0"; c.fillRect(0, 0, w, h); const v = [2, 4, 8, 16, 32, 64, 128, 0, 0, 2]; const col = { 0: "#cdc1b4", 2: "#eee4da", 4: "#ede0c8", 8: "#f2b179", 16: "#f59563", 32: "#f67c5f", 64: "#f65e3b", 128: "#edcf72" }; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const n = pick(v); c.fillStyle = col[n]; rr(c, 8 + x * 60, 4 + y * 47, 54, 42, 6); c.fill(); if (n) txt(c, String(n), 35 + x * 60, 26 + y * 47, F(800, 18), n > 4 ? "#fff" : "#776e65", "center", "middle"); } },
    (c, w, h) => { const r = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, "#2a0a24"); r.addColorStop(1, "#000"); c.fillStyle = r; c.fillRect(0, 0, w, h); c.shadowColor = "#f472b6"; c.shadowBlur = 20; txt(c, "Neon", w / 2, h / 2 + 4, `italic 700 78px "Segoe Script", cursive`, "#fff", "center", "middle"); },
    (c, w, h) => { c.fillStyle = "#000"; c.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { const a = rnd() * 7, d = rnd() * w * 0.6; c.strokeStyle = `rgba(255,255,255,${rnd()})`; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d); c.lineTo(w / 2 + Math.cos(a) * (d + 8 + d * 0.2), h / 2 + Math.sin(a) * (d + 8 + d * 0.2)); c.stroke(); } },
    (c, w, h) => { c.fillStyle = "#0d0d0d"; c.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 11; x++) { c.fillStyle = rnd() < 0.25 ? "#3f3f46" : rnd() < 0.3 ? "#1e3a5f" : "#141414"; c.fillRect(x * 23 + 1, y * 24 + 1, 21, 22); } c.fillStyle = "#facc15"; for (let i = 0; i < 9; i++) c.fillRect(i * 23 + 4, 100 + Math.round(Math.sin(i) * 2) * 24 + 4, 15, 15); },
    (c, w, h) => { c.fillStyle = "#0b0b0b"; c.fillRect(0, 0, w, h); const g2 = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, 90); g2.addColorStop(0, "#fff1c4"); g2.addColorStop(0.5, "#e2b26d"); g2.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g2; c.fillRect(0, 0, w, h); },
  ];
  // each picture is drawn with its own dark seal around it, so the screen looks set into the ball
  const texs = draws.map((d, i) => canvasTex(560, 432, (c) => {
    const p = document.createElement("canvas"); p.width = 512; p.height = 384; const pc = p.getContext("2d"); if (i) { pc.scale(2, 2); d(pc, 256, 192); } else d(pc, 512, 384);
    c.fillStyle = "#000"; rr(c, 4, 4, 552, 424, 40); c.fill(); c.strokeStyle = "rgba(255,255,255,.16)"; c.lineWidth = 3; c.stroke();
    c.save(); rr(c, 24, 24, 512, 384, 24); c.clip(); c.drawImage(p, 24, 24); c.restore();
  }));
  const g = new THREE.Group(), R = 0.5, TW = 0.408, TH = TW * 432 / 560, UP = new THREE.Vector3(0, 1, 0);
  g.add(new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), std({ color: 0x0b0b0d, roughness: 0.6, metalness: 0.2, envMapIntensity: 0.6 })));
  const mats = texs.map((t) => unlit(t, { transparent: true }));
  // a screen bent to the ball: every point of it is pushed onto the surface
  const screen = (lat, lon, m) => {
    const n = new THREE.Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)), e = Math.abs(n.y) > 0.999 ? new THREE.Vector3(1, 0, 0) : UP.clone().cross(n).normalize(), u = n.clone().cross(e);
    const geo = new THREE.PlaneGeometry(TW, TH, 14, 11), p = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.copy(n).addScaledVector(e, Math.tan(p.getX(i))).addScaledVector(u, Math.tan(p.getY(i))).setLength(R + 0.0025); p.setXYZ(i, v.x, v.y, v.z); }
    geo.computeBoundingSphere(); g.add(new THREE.Mesh(geo, mats[m % mats.length]));
  };
  [[0, 14], [0.362, 13], [-0.362, 13], [0.724, 9], [-0.724, 9], [1.086, 5], [-1.086, 5], [Math.PI / 2, 1], [-Math.PI / 2, 1]].forEach(([lat, n], row) => { for (let i = 0; i < n; i++) screen(lat, ((i + (row % 2) / 2) / n) * Math.PI * 2, i * 3 + row * 4); });
  // one coat of glass over everything: it adds only the reflections
  const glass = new THREE.Mesh(new THREE.SphereGeometry(R + 0.009, 96, 64), std({ color: 0x000000, roughness: 0.24, metalness: 0, envMapIntensity: 0.5, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false })); glass.renderOrder = 2; g.add(glass);
  const wrap = normalize(g);
  wrap.userData.spin = (o, t) => (g.rotation.y = t * 0.18);
  return wrap;
}

/* music: a spinning record with its sleeve */
function vinyl(accent) {
  const g = new THREE.Group();
  const sleeve = canvasTex(1024, 1024, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, accent); gr.addColorStop(1, "#1b0a2a"); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) { c.strokeStyle = `rgba(255,255,255,${0.04 + i * 0.01})`; c.lineWidth = 3; c.beginPath(); c.arc(w * 0.7, h * 0.3, 60 + i * 40, 0, 7); c.stroke(); }
    txt(c, "upwraps", 70, h - 140, F(800, 110), "#fff"); txt(c, "now playing", 74, h - 80, F(600, 40), "rgba(255,255,255,.7)");
  });
  const sl = rbox(1, 1, 0.02, 0.01, [std({ color: 0x111111 })][0]);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(0.99, 0.99), std({ map: sleeve, roughness: 0.6 })); front.position.z = 0.0105;
  const sg = new THREE.Group(); sg.add(sl, front); sg.position.set(-0.22, 0.04, -0.03); g.add(sg);
  const grooves = canvasTex(1024, 1024, (c, w, h) => {
    c.fillStyle = "#0a0a0a"; c.fillRect(0, 0, w, h);
    for (let r = 160; r < 510; r += 3) { c.strokeStyle = r % 9 === 0 ? "#1d1d1d" : "#111"; c.lineWidth = 1.5; c.beginPath(); c.arc(w / 2, h / 2, r, 0, 7); c.stroke(); }
    const sh = c.createLinearGradient(0, 0, w, h); sh.addColorStop(0.3, "rgba(255,255,255,0)"); sh.addColorStop(0.5, "rgba(255,255,255,.09)"); sh.addColorStop(0.7, "rgba(255,255,255,0)"); c.fillStyle = sh; c.beginPath(); c.arc(w / 2, h / 2, 510, 0, 7); c.fill();
    c.fillStyle = accent; c.beginPath(); c.arc(w / 2, h / 2, 150, 0, 7); c.fill();
    txt(c, "UPWRAPS", w / 2, h / 2 - 30, F(800, 44), "#1b0a2a", "center", "middle"); txt(c, "side a · 33⅓", w / 2, h / 2 + 30, F(600, 26), "#1b0a2a", "center", "middle");
    c.fillStyle = "#000"; c.beginPath(); c.arc(w / 2, h / 2, 14, 0, 7); c.fill();
  });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.012, 96), [std({ color: 0x050505, roughness: 0.4 }), std({ map: grooves, roughness: 0.25, metalness: 0.3 }), std({ color: 0x050505 })]);
  disc.rotation.x = Math.PI / 2;
  const dg = new THREE.Group(); dg.add(disc); dg.position.set(0.2, -0.02, 0.01); g.add(dg);
  const wrap = normalize(g);
  wrap.userData.spin = (o, t) => (disc.rotation.y = t * 1.6);
  return wrap;
}

/* ===================================================================
   CHOREOGRAPHY
   collage: [x, y] as a fraction of the view, h = height as a fraction of the view height,
            z depth, rotation [rx, ry, rz]
   =================================================================== */
/* The collage is a pile, not a grid: big pieces stacked front to back, each on its own depth so nothing
   passes through anything else. The nearer a piece, the further it swings with the cursor. */
const COLLAGE = {
  tern: { at: [-0.1, 0.27], h: 0.42, w: 0.6, z: -3.2, rot: [0.06, 0.12, 0] },
  upai: { at: [0.34, 0.2], h: 0.46, w: 0.6, z: -2.6, rot: [0.04, -0.38, 0] },
  os: { at: [-0.3, 0.08], h: 0.52, w: 0.6, z: -2.2, rot: [0.04, 0.38, 0] },
  endfeather: { at: [0.41, -0.08], h: 0.42, w: 0.6, z: -1.9, rot: [0.04, -0.45, 0] },
  ide: { at: [-0.37, -0.24], h: 0.42, w: 0.6, z: -1.3, rot: [0.12, 0.42, 0] },
  island: { at: [0.09, 0.29], h: 0.36, w: 0.6, z: -1.1, rot: [0.12, 0.35, 0] },
  skyline: { at: [0.24, 0.14], h: 0.3, w: 0.6, z: -0.6, rot: [0.3, -0.4, 0] },
  block: { at: [0.42, 0.34], h: 0.13, w: 0.6, z: -0.3, rot: [0.45, -0.7, 0] },
  city: { at: [-0.08, 0.01], h: 0.44, w: 0.5, z: -0.1, rot: [0.15, 0.2, 0] },
  ghoul: { at: [-0.42, -0.02], h: 0.34, w: 0.6, z: 0.3, rot: [0.05, 0.5, 0] },
  phone: { at: [-0.24, -0.13], h: 0.4, w: 0.6, z: 0.7, rot: [-0.05, 0.45, 0.1] },
  calc: { at: [0.15, -0.06], h: 0.66, w: 0.6, z: 1.3, rot: [0.15, -0.35, -0.1] },
  sphere: { at: [-0.11, -0.33], h: 0.38, w: 0.6, z: 1.6, rot: [0, 0, 0] },
  desk: { at: [-0.37, -0.36], h: 0.2, w: 0.6, z: 2.0, rot: [0.15, 0.4, 0] },
  chess: { at: [0.36, -0.31], h: 0.4, w: 0.6, z: 2.2, rot: [0.6, -0.55, 0] },
};
const COLLAGE_MOB = {
  tern: { at: [0, 0.31], h: 0.15, w: 0.7, z: -3.2, rot: [0.06, 0.1, 0] },
  upai: { at: [0.24, 0.2], h: 0.15, w: 0.55, z: -2.6, rot: [0.04, -0.35, 0] },
  os: { at: [-0.22, 0.22], h: 0.17, w: 0.6, z: -2.2, rot: [0.04, 0.35, 0] },
  endfeather: { at: [0.28, -0.1], h: 0.13, w: 0.5, z: -1.9, rot: [0.04, -0.4, 0] },
  ide: { at: [-0.3, -0.04], h: 0.14, w: 0.5, z: -1.4, rot: [0.1, 0.4, 0] },
  island: { at: [0.2, 0.33], h: 0.12, w: 0.42, z: -1.1, rot: [0.12, 0.35, 0] },
  skyline: { at: [0.3, 0.04], h: 0.12, w: 0.4, z: -0.6, rot: [0.3, -0.4, 0] },
  block: { at: [0.37, 0.36], h: 0.07, w: 0.24, z: -0.3, rot: [0.45, -0.7, 0] },
  city: { at: [-0.02, 0.06], h: 0.2, w: 0.78, z: -0.1, rot: [0.15, 0.2, 0] },
  ghoul: { at: [-0.34, 0.1], h: 0.13, w: 0.34, z: 0.3, rot: [0.05, 0.5, 0] },
  phone: { at: [-0.25, -0.17], h: 0.18, w: 0.3, z: 0.7, rot: [-0.05, 0.45, 0.1] },
  calc: { at: [0.12, -0.15], h: 0.28, w: 0.45, z: 1.3, rot: [0.15, -0.35, -0.1] },
  sphere: { at: [-0.14, -0.33], h: 0.15, w: 0.45, z: 1.6, rot: [0, 0, 0] },
  desk: { at: [-0.37, -0.35], h: 0.09, w: 0.3, z: 2.0, rot: [0.15, 0.4, 0] },
  chess: { at: [0.25, -0.33], h: 0.15, w: 0.5, z: 2.2, rot: [0.6, -0.55, 0] },
};
// focus: how big it gets on its own stop (fraction of view height / width)
const FOCUS = { city: [0.92, 0.62], os: [0.7, 0.57], upai: [0.66, 0.54], ghoul: [0.62, 0.3], desk: [0.36, 0.22], calc: [0.7, 0.3], island: [0.78, 0.48], ide: [0.66, 0.54], tern: [0.66, 0.54], skyline: [0.9, 0.64], phone: [0.68, 0.3], block: [0.4, 0.36], endfeather: [0.66, 0.54], chess: [0.62, 0.5], sphere: [0.62, 0.42], vinyl: [0.6, 0.42] };
const FOCUS_ROT = { city: [0.02, 0, 0], os: [0.03, -0.24, 0], ghoul: [0.06, -0.5, 0], desk: [0.1, -0.35, 0], calc: [0.05, -0.32, 0], island: [0, 0.15, 0], ide: [0.03, -0.22, 0], tern: [0.03, -0.22, 0], skyline: [0, -0.15, 0], phone: [0.02, -0.35, 0], block: [0.48, -0.72, 0], endfeather: [0.03, -0.24, 0], chess: [0.1, -0.5, 0], vinyl: [0.05, -0.35, 0] };

const items = [];
const add = (obj, o) => {
  obj.visible = false; scene.add(obj); const it = { obj, ...o }; items.push(it);
  obj.traverse((m) => { for (const mat of [].concat(m.material || [])) if (mat.map?.userData.live) mat.map.userData.live.item = it; });
};

async function build() {
  await Promise.all([document.fonts.load(F(700, 20)), document.fonts.load(F(800, 20)), document.fonts.load(F(500, 20)), document.fonts.load(M(500, 20))]).catch(() => {});
  pixelSet();
  const makers = {
    block: (p) => grassBlock(), endfeather: (p) => endfeather(p.accent), chess: (p) => chess(p.accent), calc: (p) => calculator(p.accent), tern: (p) => windowSlab(ternTex(p.accent)),
    island: (p) => island(), upai: (p) => windowSlab(upaiTex(p.accent)), ide: (p) => windowSlab(ideTex(p.accent)), skyline: (p) => skyline(p.accent),
  };
  // find each model's stop by its section name, so the models can never drift out of step with the page
  const names = [...document.querySelectorAll(".stop")].map((el) => el.dataset.stop);
  const stopOf = (name, fallback) => { const i = names.indexOf(name); return i >= 0 ? i : fallback; };
  const esc1 = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const line = (s) => esc1((String(s || "").match(/^[^.!?]*[.!?]?/) || [""])[0].replace("{n}", (window.APP_COUNTS || {}).total || "Hundreds of"));
  const tip = (p) => [esc1(p.name), line(p.desc)];
  S.projects.forEach((p, j) => {
    const k = stopOf(p.name, 3 + j);
    if (p.visual === "phones") {
      const [q, v] = p.parts || [], a = q?.accent || p.accent, b = v?.accent || "#34d399";
      add(phone("ios", a), { key: "phone", k, link: q?.links[0].url || p.link, collage: true, tip: tip(p), off: [-0.1, 0.01], offM: [-0.2, 0], rotOff: [0, 0.1, 0.02] });
      add(phone("android", b), { key: "phone", k, link: v?.links[0].url || p.link, collage: false, off: [0.07, -0.02], offM: [0.2, 0], rotOff: [0, -0.15, -0.03] });
      return;
    }
    const mk = makers[p.visual];
    if (mk) add(mk(p), { key: p.visual, k, link: p.link, collage: true, tip: tip(p) });
  });
  const FL = { city: () => littleCity(), os: (p) => windowSlab(osTex(p.accent)) };
  (S.flagships || []).forEach((p, j) => add(FL[p.visual](p), { key: p.visual, k: stopOf(p.name, 2 + j), link: p.url, collage: true, tip: tip(p) }));
  add(appSphere(), { key: "sphere", k: stopOf(S.siteHub?.name || "/upwraps-site/sites", 2), link: "sites/", collage: true, offM: [0, 0.095], tip: tip(S.siteHub || { name: "/upwraps-site/sites", desc: "Games, tools and simulations." }) });
  if (S.games) {
    const k = stopOf(S.games.name, 3), [m, d] = S.games.list;
    add(ghoul(), { key: "ghoul", k, link: m.url, collage: true, tip: tip(m), off: [-0.06, 0.07], offM: [-0.16, 0.01] });
    add(intakeDesk(), { key: "desk", k, link: d.url, collage: true, tip: tip(d), off: [0.155, -0.27], offM: [0.27, -0.07], rotOff: [0, 0.1, 0] });
  }
  add(vinyl(S.musicAccent || "#f472b6"), { key: "vinyl", k: stopOf("Music", 3 + S.projects.length), collage: false });
  items.forEach((it, i) => (it.phase = i * 1.7));
  resize();
  // upload every shader and texture now, so nothing stutters the first time you scroll to it
  items.forEach((it) => { it.obj.visible = true; it.obj.traverse((o) => { for (const m of [].concat(o.material || [])) for (const k of ["map", "emissiveMap", "alphaMap"]) if (m[k]) renderer.initTexture(m[k]); }); });
  renderer.compile(scene, camera);
  document.documentElement.classList.add("gl-ready");
  requestAnimationFrame(tick);
}

/* ---------- per-frame ---------- */
const V = { w: 1, h: 1 };
function resize() {
  const w = innerWidth, h = renderer.domElement.clientHeight || innerHeight;
  if (w === V.pw && h === V.ph) return;   // a phone's address bar moving is not a real resize
  V.pw = w; V.ph = h;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  V.h = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360); V.w = V.h * camera.aspect;
}
addEventListener("resize", resize);

const clock = new THREE.Clock();
let sx = 0, sy = 0;   // smoothed pointer
let wasEmpty = false;
// drop the render resolution a little if this machine can't keep up, raise it again when it can
let lastTime = 0, slow = 0, res = Math.min(devicePixelRatio, 2);
const RES_MAX = res, RES_MIN = Math.min(res, 0.85);
function adapt(dt) {
  slow += dt > 0.024 ? 1 : dt < 0.0175 ? -0.25 : 0; slow = Math.max(-240, slow);
  if (slow > 14 && res > RES_MIN) { res = Math.max(RES_MIN, res - 0.25); slow = 0; renderer.setPixelRatio(res); }
  else if (slow <= -240 && res < RES_MAX) { res = Math.min(RES_MAX, res + 0.25); slow = 0; renderer.setPixelRatio(res); }
}
let pointer = null;
const mouse = { x: -999, y: -999 }; let tipX = 0, tipY = 0, tipFor = null;
const TIP = document.createElement("div"); TIP.className = "tip3d"; TIP.setAttribute("aria-hidden", "true"); document.body.append(TIP);
function tick() {
  requestAnimationFrame(tick);
  if (document.hidden) return;
  const time = clock.getElapsedTime(), dt = Math.min(0.05, time - lastTime); lastTime = time;
  const t = TOUR.t, mob = TOUR.mob;
  const follow = 1 - Math.exp(-dt * 5); sx = lerp(sx, TOUR.px, follow); sy = lerp(sy, TOUR.py, follow);
  adapt(dt);
  if (pointer && !TOUR.moving) { hovered = hitTest(pointer); TOUR.hover = !!hovered; pointer = null; }
  const cvAll = t < 1 ? ease(clamp((t - 0.12) / 0.88)) : 1 - ease(clamp(t - 1));
  const C = mob ? COLLAGE_MOB : COLLAGE;
  let any = false;
  for (const it of items) {
    const { obj, key, k } = it;
    const asp = obj.userData.aspect || 1;
    const f = k < 0 ? 0 : smooth(clamp(1 - Math.abs(t - k)));
    const cl = it.collage ? C[key] : null;
    const cv = cl ? cvAll : 0;
    // collage pose
    const cx = cl ? cl.at[0] * V.w : 0, cy = cl ? cl.at[1] * V.h : 0, cz = cl ? cl.z : 0;
    const cs = cl ? Math.min(cl.h * V.h, (cl.w || 0.62) * V.w / asp) : 0;
    // hidden pose: pushed out from the collage spot, shrunk to nothing
    const hx = cx * 1.35, hy = cy * 1.35 - V.h * 0.1, hz = cz - 3;
    // focus pose
    const [fh, fw] = FOCUS[key] || [0.7, 0.45];
    const off = mob ? it.offM || [0, 0] : it.off || [0, 0];
    const fs = mob ? Math.min(fh * 0.42 * V.h, (it.off ? 0.44 : 0.8) * V.w / asp) : Math.min(fh * V.h, fw * V.w / asp);
    const wide = key === "os" || key === "upai" || key === "ide" || key === "tern" || key === "endfeather";
    const fx = (mob ? 0 : wide ? 0.235 : 0.2) * V.w + off[0] * V.w, fy = (mob ? 0.19 : -0.02) * V.h + off[1] * V.h + (k - t) * 0.55 * V.h, fz = 0;
    // blend
    const bx = lerp(hx, cx, cv), by = lerp(hy, cy, cv), bz = lerp(hz, cz, cv), bs = cs * cv;
    const x = lerp(bx, fx, f), y = lerp(by, fy, f), z = lerp(bz, fz, f), s = lerp(bs, fs, f);
    if (s < 0.002) { obj.visible = false; continue; }
    obj.visible = true; any = true;
    const d = lerp(cl ? 0.6 + (cl.z + 2) * 0.15 : 0.5, 0.45, f);   // nearer = more parallax
    const float = Math.sin(time * 0.8 + it.phase) * 0.04 * s;
    it.hz = lerp(it.hz || 0, hovered === it ? 1 : 0, 1 - Math.exp(-dt * 9));
    const pop = it.hz * cv * (1 - f);   // only in the pile: the one under the cursor lifts out of it
    obj.position.set(x + sx * d * 0.6, y + float - sy * d * 0.4, z + pop * (4.6 - (cl ? cl.z : 0)));
    obj.scale.setScalar(s * (1 + it.hz * 0.05) * (1 - pop * 0.18));
    const cr = cl ? cl.rot : [0, 0, 0], fr = FOCUS_ROT[key] || [0, -0.3, 0], ro = it.rotOff || [0, 0, 0];
    obj.rotation.set(
      lerp(cr[0], fr[0] + ro[0], f) + sy * 0.45 * d + Math.sin(time * 0.5 + it.phase) * 0.025,
      lerp(cr[1], fr[1] + ro[1], f) + sx * 0.7 * d + Math.sin(time * 0.4 + it.phase) * 0.04,
      lerp(cr[2], fr[2] + ro[2], f),
    );
    obj.userData.spin?.(obj, time);
    it.f = f;
  }
  // moving screens: redraw only what's on screen, faster when it's the one in focus
  for (const L of LIVE) {
    const it = L.item; if (!it || !it.obj.visible || it.obj.scale.x < 0.05) continue;
    const fps = it.f > 0.5 ? (mob ? 8 : 14) : 4;
    if (time - L.last < 1 / fps) continue;
    L.last = time; L.g.save(); L.draw(L.g, L.w, L.h, time); L.g.restore(); L.tex.needsUpdate = true;
  }
  const showTip = hovered && hovered.tip && cvAll > 0.6 && (hovered.f || 0) < 0.3;
  tipX = lerp(tipX, mouse.x, 1 - Math.exp(-dt * 14)); tipY = lerp(tipY, mouse.y, 1 - Math.exp(-dt * 14));
  if (showTip && tipFor !== hovered) { tipFor = hovered; TIP.innerHTML = `<b>${hovered.tip[0]}</b><span>${hovered.tip[1]}</span>`; }
  TIP.classList.toggle("on", !!showTip);
  if (showTip) { const r = TIP.getBoundingClientRect(), left = tipX + 22 + r.width > innerWidth - 12 ? tipX - r.width - 18 : tipX + 22; TIP.style.transform = `translate(${left.toFixed(1)}px, ${Math.min(innerHeight - r.height - 12, tipY + 18).toFixed(1)}px)`; }
  if (!any && wasEmpty) return;   // nothing on screen: skip drawing
  wasEmpty = !any;
  renderer.render(scene, camera);
}

/* ---------- click a model: in the collage it jumps to its stop, on its own stop it opens the project ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let hovered = null;
const hitTest = (e) => {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const vis = items.filter((it) => it.obj.visible && it.obj.scale.x > 0.3);
  const hit = ray.intersectObjects(vis.map((it) => it.obj), true)[0];
  if (!hit) return null;
  let o = hit.object; while (o && !vis.some((it) => it.obj === o)) o = o.parent;
  return vis.find((it) => it.obj === o) || null;
};
addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse" || e.target.closest?.("a,button,input,.player,.info,#rail,#top-right")) { pointer = hovered = null; TOUR.hover = false; return; }
  pointer = { clientX: e.clientX, clientY: e.clientY };   // tested at most once per frame, in tick()
  if (mouse.x < -900) { tipX = e.clientX; tipY = e.clientY; } mouse.x = e.clientX; mouse.y = e.clientY;
  document.documentElement.classList.toggle("cursor-hover", TOUR.hover);
}, { passive: true });
addEventListener("click", (e) => {
  if (e.target.closest?.("a,button,input,.player,.splash,.info,#rail,#top-right,#projects")) return;
  const it = hitTest(e);
  if (!it) return;
  const onStop = it.k >= 0 && Math.abs(TOUR.t - it.k) < 0.35;
  if (it.k >= 0 && !onStop) TOUR.goTo?.(it.k);
  else if (it.link) it.link.startsWith("http") ? window.open(it.link, "_blank", "noopener") : (location.href = it.link);
});

build();
