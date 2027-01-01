/* upwraps/sites kit: helpers shared by the newer app packs.
   T(slug, name, desc, cat, fields, fn) makes a whole form tool from one pure function.
   A field is "key|Label|default|type"; types: num text area check date time color btn sel:a,b,c range:min:max:step
   fn(values) returns a string, or { big, rows: [[label, value]], text, html, svg }. */
window.KIT = (() => {
  const H = window.APP_HELPERS, APPS = window.APPS;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const el = (root, html) => { root.insertAdjacentHTML("beforeend", html.trim()); return root.lastElementChild; };
  const store = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem("up:" + k)) ?? d; } catch { return d; } },
    set: (k, v) => { try { localStorage.setItem("up:" + k, JSON.stringify(v)); } catch { /* storage full or blocked */ } },
  };
  const n = (x, sig = 10) => (typeof x === "bigint" ? x.toString() : !isFinite(x) ? String(x) : x !== 0 && (Math.abs(x) >= 1e15 || Math.abs(x) < 1e-6) ? x.toExponential(6).replace(/\.?0+e/, "e") : (+x.toPrecision(sig)).toLocaleString("en-GB", { maximumFractionDigits: 10 }));
  const nums = (s) => (String(s).match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || []).map(Number);
  const money = (x) => x.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const save = (name, data, type = "text/plain") => { const a = document.createElement("a"); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  const copy = (t, btn) => { navigator.clipboard?.writeText(t); if (btn) { const o = btn.textContent; btn.textContent = "Copied"; setTimeout(() => (btn.textContent = o), 900); } };
  const libs = {};
  const lib = (url) => (libs[url] ||= new Promise((ok, no) => { const s = document.createElement("script"); s.src = url; s.onload = ok; s.onerror = () => { delete libs[url]; no(new Error("Couldn't load a library. Are you online?")); }; document.head.append(s); }));

  /* line, area and bar charts as SVG */
  function plot(series, { w = 560, h = 220, x0, x1, y0, y1, marks = [], names } = {}) {
    const all = series.flatMap((s) => s.pts).filter((p) => isFinite(p[1]));
    if (!all.length) return "";
    x0 ??= Math.min(...all.map((p) => p[0])); x1 ??= Math.max(...all.map((p) => p[0])); y0 ??= Math.min(0, ...all.map((p) => p[1])); y1 ??= Math.max(...all.map((p) => p[1]));
    if (x0 === x1) x1 = x0 + 1; if (y0 === y1) y1 = y0 + 1;
    const X = (v) => 44 + ((v - x0) / (x1 - x0)) * (w - 56), Y = (v) => h - 24 - ((v - y0) / (y1 - y0)) * (h - 36);
    const COL = ["#38bdf8", "#f472b6", "#facc15", "#4ade80", "#a78bfa", "#fb923c"];
    let g = "";
    for (let i = 0; i <= 4; i++) { const v = y0 + ((y1 - y0) * i) / 4, u = x0 + ((x1 - x0) * i) / 4; g += `<line x1="44" x2="${w - 12}" y1="${Y(v)}" y2="${Y(v)}" stroke="#fff" stroke-opacity=".08"/><text x="38" y="${Y(v) + 4}" text-anchor="end">${esc(short(v))}</text><text x="${X(u)}" y="${h - 6}" text-anchor="middle">${esc(short(u))}</text>`; }
    series.forEach((s, i) => {
      const c = s.color || COL[i % COL.length], p = s.pts.filter((q) => isFinite(q[1]));
      if (s.bars) { const bw = Math.max(1, ((w - 56) / Math.max(1, p.length)) * 0.8); g += p.map((q) => `<rect x="${X(q[0]) - bw / 2}" y="${Math.min(Y(q[1]), Y(Math.max(0, y0)))}" width="${bw}" height="${Math.abs(Y(q[1]) - Y(Math.max(0, y0)))}" rx="1.5" fill="${s.hi && s.hi(q[0]) ? "#facc15" : c}"/>`).join(""); }
      else if (s.dots) g += p.map((q) => `<circle cx="${X(q[0])}" cy="${Y(q[1])}" r="4" fill="${c}"/>`).join("");
      else { const d = p.map((q, k) => (k ? "L" : "M") + X(q[0]).toFixed(1) + " " + Y(Math.max(y0 - (y1 - y0), Math.min(y1 + (y1 - y0), q[1]))).toFixed(1)).join(""); if (s.fill) g += `<path d="${d}L${X(p.at(-1)[0])} ${Y(Math.max(0, y0))}L${X(p[0][0])} ${Y(Math.max(0, y0))}Z" fill="${c}" opacity=".22"/>`; g += `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/>`; }
    });
    g += marks.map((m) => `<line x1="${X(m)}" x2="${X(m)}" y1="12" y2="${h - 24}" stroke="#facc15" stroke-dasharray="4 4"/>`).join("");
    const key = names ? `<div class="key-row">${names.map((t, i) => `<span><i style="background:${COL[i % COL.length]}"></i>${esc(t)}</span>`).join("")}</div>` : "";
    return `<svg class="plot" viewBox="0 0 ${w} ${h}"><clipPath id="pc"><rect x="44" y="8" width="${w - 56}" height="${h - 32}"/></clipPath>${g}</svg>${key}`;
  }
  const short = (v) => (Math.abs(v) >= 1e9 || (v && Math.abs(v) < 1e-3) ? v.toExponential(0) : Math.abs(v) >= 1e6 ? +(v / 1e6).toFixed(1) + "M" : Math.abs(v) >= 1e4 ? +(v / 1e3).toFixed(1) + "k" : +v.toFixed(3));

  function render(r) {
    if (r == null || r === "") return "";
    if (typeof r !== "object") return `<div class="out">${esc(r)}</div>`;
    return (r.big != null ? `<div class="big-out">${esc(r.big)}</div>` : "") + (r.sub ? `<div class="msg">${esc(r.sub)}</div>` : "") + (r.svg || "") +
      (r.rows?.length ? `<div class="rows">${r.rows.map(([a, b]) => `<button type="button" class="rw" title="Click to copy"><span>${esc(a)}</span><b>${esc(b)}</b></button>`).join("")}</div>` : "") +
      (r.html || "") + (r.text != null ? `<div class="out">${esc(r.text)}</div>` : "");
  }
  const parseF = (f) => { const [k, label, def = "", type] = Array.isArray(f) ? f : f.split("|"); return { k, label, def, type: type || (def !== "" && !isNaN(def) ? "num" : "text") }; };
  const input = (f) => {
    const id = `data-k="${f.k}"`, d = esc(f.def);
    if (f.type === "area") return `<label class="wide">${esc(f.label)}<textarea ${id} spellcheck="false">${d}</textarea></label>`;
    if (f.type.startsWith("sel:")) return `<label>${esc(f.label)}<select ${id}>${f.type.slice(4).split(",").map((o) => `<option${o === f.def ? " selected" : ""}>${esc(o)}</option>`).join("")}</select></label>`;
    if (f.type.startsWith("range:")) { const [, a, b, s] = f.type.split(":"); return `<label>${esc(f.label)} <output>${d}</output><input type="range" ${id} min="${a}" max="${b}" step="${s || 1}" value="${d}"></label>`; }
    if (f.type === "check") return `<label class="chk"><input type="checkbox" ${id}${f.def ? " checked" : ""}> ${esc(f.label)}</label>`;
    if (f.type === "btn") return `<button type="button" class="btn main" data-go>${esc(f.label)}</button>`;
    const t = { num: "number", text: "text", date: "date", time: "time", color: "color" }[f.type];
    return `<label>${esc(f.label)}<input type="${t}" ${id} value="${d}"${f.type === "num" ? ' step="any"' : ""} spellcheck="false"></label>`;
  };
  const defaults = (F) => Object.fromEntries(F.filter((f) => f.type !== "btn").map((f) => [f.k, f.type === "num" || f.type.startsWith("range") ? +f.def : f.type === "check" ? !!f.def : f.def]));

  function T(slug, name, desc, cat, fields, fn, opt = {}) {
    APPS[slug] = {
      name, desc, cat, form: true, fields, fn,
      run(root, preview) {
        const F = (typeof fields === "function" ? fields() : fields).map(parseF);
        if (preview) { root.innerHTML = `<div class="center tool-prev"><div class="big-out">${esc(name)}</div></div>`; return () => {}; }
        const box = el(root, `<div class="center scroll"><div class="tool${opt.wide ? " xl" : ""}"><div class="frm">${F.map(input).join("")}</div><div class="res"></div></div></div>`);
        const res = box.querySelector(".res"); let job = 0;
        const read = () => { const v = {}; box.querySelectorAll("[data-k]").forEach((i) => { const f = F.find((q) => q.k === i.dataset.k); v[f.k] = i.type === "checkbox" ? i.checked : f.type === "num" || f.type.startsWith("range") ? parseFloat(i.value) : i.value; }); return v; };
        const go = async () => {
          const my = ++job, v = read();
          try { const bad = F.find((f) => f.type === "num" && isNaN(v[f.k])); if (bad) throw new Error(`Enter a number for "${bad.label}"`); const r = await fn(v); if (my === job) { res.innerHTML = render(r); opt.after?.(res, v, go); } }
          catch (e) { if (my === job) res.innerHTML = `<div class="out bad">${esc(e.message)}</div>`; }
        };
        box.addEventListener("input", (e) => { const o = e.target.parentElement.querySelector("output"); if (o) o.textContent = e.target.value; if (!opt.manual) go(); });
        box.addEventListener("click", (e) => { if (e.target.closest("[data-go]")) go(); const r = e.target.closest(".rw"); if (r) { copy(r.lastElementChild.textContent); r.classList.add("ok"); setTimeout(() => r.classList.remove("ok"), 600); } });
        go();
        const iv = opt.every ? setInterval(go, opt.every) : 0;
        return () => { job++; clearInterval(iv); };
      },
    };
  }
  /* a rich app: A(slug, name, desc, cat, run) */
  const A = (slug, name, desc, cat, run) => { APPS[slug] = { name, desc, cat, run }; };

  /* panel layout used by editors: a toolbar on top and a body below */
  const pane = (root, tools, body) => { const p = el(root, `<div class="pane"><div class="pane-bar">${tools}</div><div class="pane-body">${body}</div></div>`), nf = [...p.firstElementChild.querySelectorAll(":scope > .inf")];
    if (nf.length && root.clientWidth < 620) { const d = document.createElement("div"); d.className = "inf-row"; d.append(...nf); p.firstElementChild.after(d); }   // on a phone the status line gets its own row
    return { p, bar: p.firstElementChild, body: p.lastElementChild, $: (s) => p.querySelector(s), $$: (s) => [...p.querySelectorAll(s)] }; };
  /* a drop zone that also opens a file picker */
  function drop(root, label, accept, cb, multiple) {
    const d = el(root, `<label class="drop"><input type="file" hidden ${accept ? `accept="${accept}"` : ""} ${multiple ? "multiple" : ""}><b>${esc(label)}</b><small>Drop it here or click to choose. It never leaves your device.</small></label>`);
    const take = (fs) => { if (fs.length) cb(multiple ? [...fs] : fs[0]); };
    d.firstElementChild.onchange = (e) => { take(e.target.files); e.target.value = ""; };
    d.ondragover = (e) => { e.preventDefault(); d.classList.add("over"); }; d.ondragleave = () => d.classList.remove("over");
    d.ondrop = (e) => { e.preventDefault(); d.classList.remove("over"); take(e.dataTransfer.files); };
    if (EX[label]) { const b = el(root, '<button class="btn drop-ex" type="button">Try an example</button>'); b.onclick = async () => { b.disabled = true; try { take([await EX[label]()].flat()); } catch { b.textContent = "The example couldn't load"; } b.disabled = false; }; }
    return d;
  }
  /* example files, made on the spot, for tools that need a file before they can show anything */
  const F = (name, data, type) => new File([data], name, { type }), blobOf = (c, t, q) => new Promise((r) => c.toBlob(r, t, q));
  const NOTE = "Hello from upwraps.\n\nThis is an example file. Open one of your own to see the real thing.\n" + "The quick brown fox jumps over the lazy dog. ".repeat(40);
  const EX = {
    async "Open a photo"() {   // a small picture with camera details and a location written into it
      const jpg = new Uint8Array(await (await blobOf(sample(900, 600), "image/jpeg", 0.9)).arrayBuffer()), out = [], ext = []; let at = 0;
      const u16 = (v) => [v >> 8, v & 255], u32 = (v) => [(v >>> 24) & 255, (v >> 16) & 255, (v >> 8) & 255, v & 255], str = (s) => [...s, "\0"].map((c) => c.charCodeAt(0)), rat = (a) => a.flatMap((v) => [...u32(Math.round(v * 100)), ...u32(100)]);
      const ifd = (base, rows) => { let p = base + 2 + rows.length * 12 + 4; const tail = [], head = [...u16(rows.length)]; for (const [tag, type, n, data] of rows) { head.push(...u16(tag), ...u16(type), ...u32(n)); if (data.length <= 4) head.push(...data, ...Array(4 - data.length).fill(0)); else { head.push(...u32(p)); tail.push(...data); p += data.length; if (data.length % 2) { tail.push(0); p++; } } } return [...head, 0, 0, 0, 0, ...tail]; };
      const main = (g) => ifd(8, [[0x10f, 2, 8, str("Example")], [0x110, 2, 9, str("Camera 1")], [0x132, 2, 20, str("2026:06:21 20:45:00")], [0x8825, 4, 1, u32(g)]]), g0 = 8 + main(0).length;
      const tiff = [77, 77, 0, 42, 0, 0, 0, 8, ...main(g0), ...ifd(g0, [[1, 2, 2, str("N")], [2, 5, 3, rat([51, 30, 2.5])], [3, 2, 2, str("W")], [4, 5, 3, rat([0, 7, 28.6])]])], body = [69, 120, 105, 102, 0, 0, ...tiff];
      return F("holiday.jpg", new Blob([jpg.slice(0, 2), new Uint8Array([255, 225, ...u16(body.length + 2), ...body]), jpg.slice(2)]), "image/jpeg");
    },
    "Open a GIF"() {   // twelve frames of a bouncing ball
      const W = 160, H = 110, pal = Array.from({ length: 128 }, (_, i) => (i ? [255 - i, 90 + i, 60 + i * 1.4] : [18, 18, 26])).flat().map((v) => Math.round(v)), o = [...[..."GIF89a"].map((c) => c.charCodeAt(0)), W, 0, H, 0, 0xf6, 0, 0, ...pal, 0x21, 0xff, 11, ...[..."NETSCAPE2.0"].map((c) => c.charCodeAt(0)), 3, 1, 0, 0, 0];
      for (let k = 0; k < 12; k++) { o.push(0x21, 0xf9, 4, 0, 7, 0, 0, 0, 0x2c, 0, 0, 0, 0, W, 0, H, 0, 0, 7); const x0 = 80 + 48 * Math.sin((k / 12) * 6.283), y0 = 84 - 56 * Math.abs(Math.sin((k / 12) * 6.283)); const px = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.hypot(x - x0, y - y0); px.push(d < 17 ? 20 + ((d * 5) | 0) : y > 102 ? 110 : 0); } for (let i = 0; i < px.length; i += 120) o.push(Math.min(120, px.length - i) + 1, 128, ...px.slice(i, i + 120)); o.push(1, 129, 0); }
      o.push(0x3b); return F("ball.gif", new Uint8Array(o), "image/gif");
    },
    "Open an SVG": () => F("badge.svg", `<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n<!-- Made by hand, with a lot of clutter left in -->\n<svg xmlns="http://www.w3.org/2000/svg" width="200.0000" height="200.0000" viewBox="0 0 200 200" version="1.1" id="layer_1">\n  <title>Badge</title>\n  <metadata>Nothing useful</metadata>\n  <defs></defs>\n  <g id="group_1" style="fill:none;stroke:none">\n    <g id="group_2">\n      <circle id="circle_1" cx="100.00000" cy="100.00000" r="90.00000" style="fill:#7c3aed;stroke:none;stroke-width:0"/>\n      <path id="path_1" d="M 100.00000,34.00000 L 119.40000,73.30000 L 162.80000,79.60000 L 131.40000,110.20000 L 138.80000,153.40000 L 100.00000,133.00000 L 61.20000,153.40000 L 68.60000,110.20000 L 37.20000,79.60000 L 80.60000,73.30000 Z" style="fill:#facc15;fill-opacity:1.0000"/>\n    </g>\n  </g>\n</svg>`, "image/svg+xml"),
    "Open a GPX, KML or TCX track": () => F("morning-run.gpx", `<?xml version="1.0"?><gpx version="1.1" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Morning run</name><trkseg>${Array.from({ length: 260 }, (_, i) => { const a = (i / 259) * 6.283; return `<trkpt lat="${(51.5075 + 0.011 * Math.sin(a) + 0.002 * Math.sin(a * 5)).toFixed(6)}" lon="${(-0.165 + 0.024 * Math.cos(a) + 0.003 * Math.cos(a * 4)).toFixed(6)}"><ele>${(28 + 14 * Math.sin(a * 1.5) ** 2 + 5 * Math.sin(a * 6)).toFixed(1)}</ele><time>${new Date(Date.UTC(2026, 5, 21, 6, 30) + i * 8000).toISOString()}</time></trkpt>`; }).join("")}</trkseg></trk></gpx>`, "application/gpx+xml"),
    "Open a zip, or drop files to pack": async () => [F("notes.txt", NOTE, "text/plain"), F("scores.csv", "name,score\nSam,42\nAlex,37\nJo,51\n", "text/csv"), F("picture.png", await blobOf(sample(300, 200), "image/png"), "image/png")],
    "Open any file": async () => (/hex|signature/.test(location.href) ? F("holiday-photo.txt", await blobOf(sample(120, 80), "image/png"), "text/plain") : F("notes.txt", NOTE, "text/plain")),
    "Open a CSV file": () => F("planets.csv", "planet,diameter_km,moons,day_hours,year_days\nMercury,4879,0,4222.6,88\nVenus,12104,0,2802,224.7\nEarth,12756,1,24,365.2\nMars,6792,2,24.7,687\nJupiter,142984,95,9.9,4331\nSaturn,120536,146,10.7,10747\nUranus,51118,28,17.2,30589\nNeptune,49528,16,16.1,59800\n", "text/csv"),
    async "Open a picture with words in it"() { const c = document.createElement("canvas"); c.width = 900; c.height = 420; const g = c.getContext("2d"); g.fillStyle = "#fdfcf7"; g.fillRect(0, 0, 900, 420); g.fillStyle = "#16161a"; g.font = "700 54px Georgia, serif"; g.fillText("Shopping list", 60, 100); g.font = "38px Georgia, serif"; ["Six eggs and a loaf of bread", "Two pints of milk", "Something nice for the dog"].forEach((t, i) => g.fillText(t, 60, 180 + i * 70)); return F("list.png", await blobOf(c, "image/png"), "image/png"); },
    async "Open a font file (ttf, otf, woff)"() { return F("lobster.woff2", await (await fetch("https://cdn.jsdelivr.net/npm/@fontsource/lobster@5/files/lobster-latin-400-normal.woff2")).blob(), "font/woff2"); },
    PDF() {   // two plain pages, written out by hand
      const text = [["An example PDF", "Page one. Search for the word lighthouse,", "zoom in, or copy this sentence."], ["Page two", "The lighthouse keeper logged every ship", "that passed, and one that did not."]], s = text.map(([h, ...l]) => `BT /F1 34 Tf 72 700 Td (${h}) Tj /F1 18 Tf ${l.map((t, i) => `0 ${i ? -28 : -54} Td (${t}) Tj`).join(" ")} ET`);
      const O = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>", ...[6, 7].map((k) => `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents ${k} 0 R >>`), "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>", ...s.map((t) => `<< /Length ${t.length} >>\nstream\n${t}\nendstream`)]; let p = "%PDF-1.4\n"; const at = O.map((o, i) => { const a = p.length; p += `${i + 1} 0 obj\n${o}\nendobj\n`; return a; }), x = p.length;
      return F("example.pdf", `${p}xref\n0 ${O.length + 1}\n0000000000 65535 f \n${at.map((a) => String(a).padStart(10, "0") + " 00000 n \n").join("")}trailer << /Size ${O.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`, "application/pdf");
    },
  };
  const img = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("That image couldn't be opened")); i.src = src instanceof Blob ? URL.createObjectURL(src) : src; });
  /* a colourful picture, so every image tool has something to show before you add your own */
  function sample(w = 480, h = 320) {
    const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d");
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, "#1e1b4b"); s.addColorStop(0.5, "#c2410c"); s.addColorStop(0.62, "#fbbf24"); g.fillStyle = s; g.fillRect(0, 0, w, h);
    g.fillStyle = "#fef3c7"; g.beginPath(); g.arc(w * 0.68, h * 0.52, h * 0.1, 0, 7); g.fill();
    [["#4c1d95", 0.6, 0.16], ["#2e1065", 0.72, 0.12], ["#14532d", 0.84, 0.07]].forEach(([col, y, a], k) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 4) g.lineTo(x, h * (y + a * Math.sin(x / (38 + k * 13) + k * 2) * Math.sin(x / 91 + k))); g.lineTo(w, h); g.fill(); });
    return c;
  }
  /* a row of live controls: ctl(host, fields, onChange) returns a read() function */
  function ctl(host, fields, cb) {
    const F = fields.map(parseF); host.insertAdjacentHTML("beforeend", F.map(input).join(""));
    const read = () => Object.fromEntries(F.filter((f) => f.type !== "btn").map((f) => { const i = host.querySelector(`[data-k="${f.k}"]`); return [f.k, i.type === "checkbox" ? i.checked : f.type === "num" || f.type.startsWith("range") ? parseFloat(i.value) || 0 : i.value]; }));
    host.addEventListener("input", (e) => { if (!e.target.dataset.k) return; const o = e.target.parentElement.querySelector("output"); if (o) o.textContent = e.target.value; cb(read(), e.target.dataset.k); });
    return read;
  }
  /* touch controls: turns swipes, an on-screen pad or the phone's keyboard into the key presses a game already listens for.
     touch(root, "swipe"), touch(root, "type"), or touch(root, "pad", [["Space", "Jump"], ["x", "Fire"]]) with arrows: "lr" | "ud" | "all" | "" */
  const isTouch = () => matchMedia("(pointer: coarse)").matches || (navigator.maxTouchPoints > 0 && innerWidth < 900);
  const CODE = { " ": "Space", Space: "Space", Shift: "ShiftLeft", Enter: "Enter" };
  const press = (k, up) => { const key = k === "Space" ? " " : k; window.dispatchEvent(new KeyboardEvent(up ? "keyup" : "keydown", { key, code: CODE[k] || (/^[a-z]$/i.test(k) ? "Key" + k.toUpperCase() : /^\d$/.test(k) ? "Digit" + k : k), bubbles: true, cancelable: true })); };
  const tapKey = (k) => { press(k); setTimeout(() => press(k, true), 60); };
  function touch(root, mode, btns = [], arrows = "all") {
    if (!isTouch()) return () => {};
    if (mode === "swipe") {
      root.style.touchAction = "none"; let p = null;
      const dn = (e) => (p = [e.clientX, e.clientY]), mv = (e) => { if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return; tapKey(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "ArrowRight" : "ArrowLeft") : dy > 0 ? "ArrowDown" : "ArrowUp"); p = [e.clientX, e.clientY]; }, up = () => (p = null);
      root.addEventListener("pointerdown", dn); root.addEventListener("pointermove", mv); root.addEventListener("pointerup", up); root.addEventListener("pointercancel", up);
      return () => { root.removeEventListener("pointerdown", dn); root.removeEventListener("pointermove", mv); root.removeEventListener("pointerup", up); };
    }
    if (mode === "type") {
      const i = el(root, '<input class="ghost" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Type here" value="  ">'), b = el(root, '<button class="btn main ghost-b">Open keyboard</button>');
      b.onclick = () => i.focus(); i.onfocus = () => (b.hidden = true); i.onblur = () => (b.hidden = false);
      i.oninput = (e) => { if (/delete/.test(e.inputType)) tapKey("Backspace"); else [...(e.data || "")].forEach(tapKey); i.value = "  "; };
      i.onkeydown = (e) => { if (e.key === "Enter") return; e.stopPropagation(); }; root.addEventListener("click", (e) => { if (!e.target.closest("button")) i.focus(); });
      return () => { i.remove(); b.remove(); };
    }
    const A = { all: ["ArrowUp", "ArrowLeft", "ArrowRight", "ArrowDown"], lr: ["ArrowLeft", "ArrowRight"], ud: ["ArrowUp", "ArrowDown"], "": [] }[arrows], G = { ArrowUp: "M6 15l6-6 6 6", ArrowDown: "M6 9l6 6 6-6", ArrowLeft: "M15 6l-6 6 6 6", ArrowRight: "M9 6l6 6-6 6" };
    const h = el(root, `<div class="tpad"><div class="dp ${arrows}">${A.map((k) => `<button data-k="${k}" aria-label="${k.slice(5)}"><svg viewBox="0 0 24 24"><path d="${G[k]}"/></svg></button>`).join("")}</div><div class="ab">${btns.map(([k, t]) => `<button data-k="${k}">${esc(t)}</button>`).join("")}</div></div>`), held = new Map();
    const at = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest?.(".tpad [data-k]"), set = (id, b) => { const o = held.get(id); if (o === b) return; if (o) { press(o.dataset.k, true); o.classList.remove("on"); } if (b) { press(b.dataset.k); b.classList.add("on"); held.set(id, b); } else held.delete(id); };
    h.onpointerdown = (e) => { const b = at(e); if (b) { e.preventDefault(); e.stopPropagation(); try { e.target.releasePointerCapture(e.pointerId); } catch {} set(e.pointerId, b); navigator.vibrate?.(8); } };
    const mv = (e) => held.has(e.pointerId) && set(e.pointerId, at(e) || null), up = (e) => held.has(e.pointerId) && set(e.pointerId, null); h.oncontextmenu = (e) => e.preventDefault();
    addEventListener("pointermove", mv); addEventListener("pointerup", up); addEventListener("pointercancel", up); root.classList.add("has-pad");
    return () => { [...held.keys()].forEach((id) => set(id, null)); removeEventListener("pointermove", mv); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); h.remove(); root.classList.remove("has-pad"); };
  }
  const RND = { int: (a, b) => a + Math.floor((crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) * (b - a + 1)), pick: (a) => a[RND.int(0, a.length - 1)], shuffle: (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = RND.int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; } };
  let AC; const beep = (f = 440, d = 0.08, t = "square", v = 0.05, to) => { if (store.get("mute", false)) return; try { AC ||= new AudioContext(); const o = AC.createOscillator(), g = AC.createGain(); o.type = t; o.frequency.setValueAtTime(f, AC.currentTime); if (to) o.frequency.exponentialRampToValueAtTime(to, AC.currentTime + d); g.gain.setValueAtTime(v, AC.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + d); o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + d); } catch {} };
  const wav = (ch, sr) => { const N = ch[0].length, C = ch.length, V = new DataView(new ArrayBuffer(44 + N * C * 2)), s = (o, t) => [...t].forEach((c, i) => V.setUint8(o + i, c.charCodeAt())); s(0, "RIFF"); V.setUint32(4, 36 + N * C * 2, true); s(8, "WAVEfmt "); V.setUint32(16, 16, true); V.setUint16(20, 1, true); V.setUint16(22, C, true); V.setUint32(24, sr, true); V.setUint32(28, sr * C * 2, true); V.setUint16(32, C * 2, true); V.setUint16(34, 16, true); s(36, "data"); V.setUint32(40, N * C * 2, true); for (let i = 0, o = 44; i < N; i++) for (let c = 0; c < C; c++, o += 2) V.setInt16(o, H.clamp(ch[c][i], -1, 1) * 32767, true); return new Blob([V], { type: "audio/wav" }); };
  return { ...H, esc, el, store, beep, wav, n, nums, money, save, copy, lib, plot, render, parseF, defaults, T, A, pane, ctl, drop, EX, img, sample, RND, short, touch, isTouch };
})();
