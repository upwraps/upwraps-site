/* Headroom: pick parts, work out the limits, draw them. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const HW = window.HW;
  const CPU = HW.cpus.map((a) => ({ name: a[0], group: a[1], year: a[2], p: a[3], e: a[4], threads: a[5], pg: a[6], eg: a[7], pf: a[8], ef: a[9], l3: a[10], ch: a[11], mem: a[12], w: a[13], ubw: a[14] || 0 }));
  const GPU = HW.gpus.map((a) => ({ name: a[0], group: a[1], year: a[2], tf: a[3], bw: a[4], vram: a[5], pcie: a[6], eff: a[7], w: a[8] }));
  const RAM = HW.rams.map((a) => ({ name: a[0], type: a[1], mts: a[2], lat: a[3], note: a[4] }));
  const DISK = HW.disks.map((a) => ({ name: a[0], gbs: a[1], lat: a[2] }));
  const by = (L, n) => L.find((x) => x.name === n);

  /* ---------- the model: every number on the page comes out of here ---------- */
  const SHAPE = 12e6, FINISH = 18e6, BLOCKS = 16 * 16 * 384, PACKED = BLOCKS / 2, TICK = 0.05;
  function model(cpu, gpu, ram, gb, disk) {
    const apple = cpu.mem[0] === "unified", shared = gpu.pcie === 0;
    const cycles = (cpu.p * cpu.pg + cpu.e * cpu.eg) * 1e9;                  // cycles a second, all cores
    const flops = (cpu.p * cpu.pg * cpu.pf + cpu.e * cpu.eg * cpu.ef) * 1e9;  // widest sums, all cores
    const ramBw = apple ? cpu.ubw : cpu.ch * 8 * ram.mts / 1000;             // GB/s
    const ramLat = apple ? 105 : ram.lat + (cpu.group === "Server" || cpu.group === "Workstation" ? 14 : 0);
    const gFlops = gpu.tf * 1e12, gBw = shared ? ramBw : gpu.bw;
    const pipe = shared ? ramBw : gpu.pcie;                                   // GB/s between the chips
    const now = Math.min(cpu.p + cpu.e, 4) * cpu.pg * 1e9 * 0.3 * 0.8 / (SHAPE + FINISH);   // objects everywhere, four threads
    const tight1 = cpu.pg * 1e9 * 2 / SHAPE;                                  // plain compiled code, one core
    const simd1 = cpu.pg * 1e9 * cpu.pf * 0.35 / SHAPE;                       // widest instructions, one core
    const simdAllRaw = flops * 0.35 * 0.9 / SHAPE;                            // ...on every core
    const simdAll = Math.min(simdAllRaw, ramBw * 1e9 / (PACKED * 2 + 200e3)); // capped by what memory can carry
    const gpuRaw = gFlops * gpu.eff / SHAPE;
    const pipeCap = pipe * 1e9 / PACKED;                                      // chunks a second the link can carry
    const gpuLand = Math.min(gpuRaw, shared ? gpuRaw : pipeCap);
    const finish = cycles * 2 * 0.8 / FINISH;                                 // the hard-to-split part, on every core
    const full = Math.min(Math.max(simdAll, gpuLand), finish);
    const inRam = gb * 0.6 * 1e9 / (BLOCKS * 2 + 64e3);                       // chunks that fit in the memory the game may use
    const vramGB = shared ? gb * 0.5 : gpu.vram;
    return {
      cpu, gpu, ram, gb, disk, apple, shared, cycles, flops, ramBw, ramLat, gFlops, gBw, pipe,
      now, tight1, simd1, simdAll, simdAllRaw, gpuRaw, gpuLand, pipeCap, finish, full, vramGB,
      fly16: full * 16 / 33, fly32: full * 16 / 65, flyNow: now * 16 / 21,
      view32: Math.PI * 32 * 32, sweep: (Math.PI * 32 * 32 * PACKED) / (ramBw * 1e9),
      maxView: Math.floor(Math.sqrt(inRam / Math.PI)),
      waitCycles: ramLat * cpu.pg, lostFlops: ramLat * cpu.pg * cpu.pf,
      diskChunks: disk.gbs * 1e9 / (PACKED * 0.35),                          // compressed saves streamed off the drive
      watts: cpu.w + gpu.w,
    };
  }

  /* ---------- number words ---------- */
  const fmt = (n, d = 0) => !isFinite(n) ? "–" : n >= 1e9 ? (n / 1e9).toFixed(n >= 1e10 ? 0 : 1) + " billion" : n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + " million" : Math.round(n * 10 ** d) / 10 ** d >= 1000 ? Math.round(n).toLocaleString("en-US") : (Math.round(n * 10 ** d) / 10 ** d).toLocaleString("en-US");
  const short = (n) => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + "M" : n >= 1e4 ? Math.round(n / 1e3) + "k" : n >= 1000 ? (n / 1e3).toFixed(1) + "k" : n >= 10 ? Math.round(n) + "" : n.toFixed(1);
  const time = (s) => s < 60 ? `${s < 10 ? s.toFixed(1) : Math.round(s)} seconds` : s < 3600 ? `${(s / 60).toFixed(s < 600 ? 1 : 0)} minutes` : s < 86400 ? `${(s / 3600).toFixed(1)} hours` : s < 86400 * 365 ? `${(s / 86400).toFixed(1)} days` : `${(s / 86400 / 365).toFixed(1)} years`;
  const speed = (ms) => ms >= 1000 ? `${(ms / 1000).toFixed(ms >= 10000 ? 0 : 1)} km a second` : `${Math.round(ms)} m a second`;
  const gbs = (x) => x >= 100 ? Math.round(x) + " GB/s" : x >= 1 ? x.toFixed(1) + " GB/s" : Math.round(x * 1000) + " MB/s";
  const tflop = (f) => f >= 1e12 ? (f / 1e12).toFixed(f >= 1e13 ? 0 : 1) + " trillion" : Math.round(f / 1e9) + " billion";

  /* ---------- the picker ---------- */
  const sel = { cpu: $("#cpu"), gpu: $("#gpu"), ram: $("#ram"), gb: $("#gb"), disk: $("#disk"), preset: $("#preset") };
  const groups = (L) => { const m = new Map(); L.forEach((x, i) => { if (!m.has(x.group)) m.set(x.group, []); m.get(x.group).push([x, i]); }); return m; };
  const fillGrouped = (el, L) => { el.innerHTML = [...groups(L)].map(([g, xs]) => `<optgroup label="${esc(g)}">${xs.map(([x, i]) => `<option value="${i}">${esc(x.name)}</option>`).join("")}</optgroup>`).join(""); };
  fillGrouped(sel.cpu, CPU); fillGrouped(sel.gpu, GPU);
  sel.disk.innerHTML = DISK.map((d, i) => `<option value="${i}">${esc(d.name)}</option>`).join("");
  sel.gb.innerHTML = HW.sizes.map((s) => `<option value="${s}">${s >= 1024 ? s / 1024 + " TB" : s + " GB"}</option>`).join("");
  sel.preset.innerHTML += HW.builds.map((b, i) => `<option value="${i}">${esc(b[0])}</option>`).join("");
  function fillRam() {
    const cpu = CPU[+sel.cpu.value], was = RAM[+sel.ram.value]?.name;
    if (cpu.mem[0] === "unified") { sel.ram.innerHTML = `<option value="-1">Unified, ${cpu.ubw} GB/s</option>`; sel.ram.disabled = true; return; }
    sel.ram.disabled = false;
    sel.ram.innerHTML = RAM.map((r, i) => cpu.mem.includes(r.type) ? `<option value="${i}">${esc(r.name)}</option>` : "").join("");
    const keep = RAM.findIndex((r) => r.name === was && cpu.mem.includes(r.type));
    sel.ram.value = keep >= 0 ? keep : sel.ram.options[Math.min(2, sel.ram.options.length - 1)].value;
  }
  const params = new URLSearchParams(location.search);
  const start = HW.builds[9];
  sel.cpu.value = CPU.findIndex((c) => c.name === (params.get("cpu") || start[1]));
  if (sel.cpu.value === "-1" || sel.cpu.value === "") sel.cpu.value = CPU.findIndex((c) => c.name === start[1]);
  sel.gpu.value = Math.max(0, GPU.findIndex((g) => g.name === (params.get("gpu") || start[2])));
  fillRam(); if (!sel.ram.disabled) sel.ram.value = Math.max(0, RAM.findIndex((r) => r.name === start[3]));
  sel.gb.value = params.get("gb") || start[4]; sel.disk.value = Math.max(0, DISK.findIndex((d) => d.name === start[5]));
  function loadBuild(b) {
    sel.cpu.value = CPU.findIndex((c) => c.name === b[1]); fillRam();
    sel.gpu.value = GPU.findIndex((g) => g.name === b[2]);
    if (b[3]) sel.ram.value = RAM.findIndex((r) => r.name === b[3]);
    sel.gb.value = b[4]; sel.disk.value = DISK.findIndex((d) => d.name === b[5]);
    update();
  }
  sel.preset.addEventListener("change", () => { if (sel.preset.value !== "") loadBuild(HW.builds[+sel.preset.value]); });
  sel.cpu.addEventListener("change", () => { fillRam(); sel.preset.value = ""; update(); });
  for (const k of ["gpu", "ram", "gb", "disk"]) sel[k].addEventListener("change", () => { sel.preset.value = ""; update(); });
  const current = () => model(CPU[+sel.cpu.value], GPU[+sel.gpu.value], sel.ram.disabled ? RAM[6] : RAM[+sel.ram.value], +sel.gb.value, DISK[+sel.disk.value]);

  /* ---------- hero map: land drawn to scale, zooming out from the smallest box ---------- */
  const map = $("#map"), mg = map.getContext("2d"), tags = $("#tags");
  const low = document.createElement("canvas"), lg = low.getContext("2d");
  let M = null, t0 = performance.now(), mapOn = true;
  const hsh = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = hsh(xi, yi), b = hsh(xi + 1, yi), c = hsh(xi, yi + 1), d = hsh(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, y, o) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vn(x * f, y * f); a *= 0.5; f *= 2.03; } return s; };
  const PAL = [[0.36, [24, 66, 110]], [0.42, [40, 104, 150]], [0.445, [214, 198, 150]], [0.55, [86, 142, 60]], [0.64, [52, 108, 48]], [0.72, [110, 112, 104]], [0.8, [170, 170, 166]], [1, [236, 240, 244]]];
  const colour = (h) => { for (let i = 0; i < PAL.length; i++) if (h < PAL[i][0]) { if (!i) return PAL[0][1]; const [h0, c0] = PAL[i - 1], [h1, c1] = PAL[i], k = Math.min(1, (h - h0) / (h1 - h0)), s = i === 2 || i === 3 ? k : 0; return c0.map((c, j) => c + (c1[j] - c) * (s ? s : k)); } return PAL[PAL.length - 1][1]; };
  function drawMap(now) {
    if (!M || !mapOn) return;
    const W = map.clientWidth, H = map.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    if (map.width !== Math.round(W * dpr)) { map.width = Math.round(W * dpr); map.height = Math.round(H * dpr); }
    const boxes = M.boxes, biggest = boxes[boxes.length - 1].side, smallest = boxes[0].side;
    // camera: starts framing the smallest box, eases out until the biggest fills the view
    const T = Math.min(1, (now - t0) / 9000), e = T < 0.5 ? 4 * T * T * T : 1 - Math.pow(-2 * T + 2, 3) / 2;
    const top = Math.min(H * 0.55, (document.querySelector(".hero-text")?.getBoundingClientRect().bottom || 200) - map.getBoundingClientRect().top + 44), room = Math.max(120, H - 70 - top);
    const fitS = Math.min(W * 0.3, room * 0.45) / smallest, fitB = Math.min(W * 0.9, room * 0.92) / biggest;
    const scale = Math.exp(Math.log(fitS) + (Math.log(fitB) - Math.log(fitS)) * e);   // pixels per chunk
    const cx = W * 0.5, cy = top + room / 2;
    // land at ~3 screen pixels per sample, then smoothed up
    const P = 2, lw = Math.ceil(W / P), lh = Math.ceil(H / P);
    if (low.width !== lw) { low.width = lw; low.height = lh; }
    const img = lg.createImageData(lw, lh), D = img.data, chunkPer = P / scale;
    const f = 1 / 40;   // land features every ~40 chunks
    const oct = Math.max(2, Math.min(7, Math.floor(Math.log2(0.45 / (f * chunkPer))) + 1));   // no detail finer than two samples, so nothing shimmers or looks blocky
    for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) {
      const wx = (x * P - cx) / scale, wy = (y * P - cy) / scale;
      const h = fbm(wx * f + 11.3, wy * f - 4.1, oct) * 1.08 - 0.02;
      const hx = (fbm((wx + chunkPer) * f + 11.3, (wy - chunkPer) * f - 4.1, oct) * 1.08 - 0.02 - h) / Math.max(chunkPer * f, 1e-6);
      let [r, g, b] = colour(h);
      const shade = h < 0.42 ? 1 : 1 + hx * 0.9;
      const k = Math.max(0.55, Math.min(1.35, shade));
      const i = (y * lw + x) * 4; D[i] = r * k; D[i + 1] = g * k; D[i + 2] = b * k; D[i + 3] = 255;
    }
    lg.putImageData(img, 0, 0);
    mg.setTransform(dpr, 0, 0, dpr, 0, 0);
    mg.imageSmoothingEnabled = true; mg.imageSmoothingQuality = "high";
    mg.drawImage(low, 0, 0, lw * P, lh * P);
    // chunk grid once chunks are big enough to see
    if (scale > 6) { mg.globalAlpha = Math.min(0.22, (scale - 6) / 40); mg.strokeStyle = "#000"; mg.lineWidth = 1; mg.beginPath(); const x0 = cx % scale, y0 = cy % scale; for (let x = x0; x < W; x += scale) { mg.moveTo(x, 0); mg.lineTo(x, H); } for (let y = y0; y < H; y += scale) { mg.moveTo(0, y); mg.lineTo(W, y); } mg.stroke(); mg.globalAlpha = 1; }
    // the boxes
    let html = "";
    boxes.forEach((b, i) => {
      const s = b.side * scale; if (s < 3) return;
      const col = b.k === "w" ? "#ffffff" : b.k === "c" ? "#5cc8ff" : "#ff9a3c";
      const grow = Math.min(1, Math.max(0, (now - t0 - i * 350) / 900));
      const ss = s * (0.6 + 0.4 * grow);
      mg.globalAlpha = grow; mg.strokeStyle = col; mg.lineWidth = b.k === "w" ? 2.5 : 2;
      if (b.k === "c") mg.setLineDash([8, 6]); else mg.setLineDash([]);
      mg.fillStyle = b.k === "w" ? "rgba(255,255,255,.10)" : "rgba(255,154,60,.05)";
      mg.fillRect(cx - ss / 2, cy - ss / 2, ss, ss); mg.strokeRect(cx - ss / 2, cy - ss / 2, ss, ss);
      mg.globalAlpha = 1; mg.setLineDash([]);
      const ty = cy - ss / 2 - 8;
      if (s > 26 && s < Math.max(W, H) * 1.6 && ty > top - 30 && grow > 0.3) html += `<span class="tag ${b.k}" style="left:${cx}px;top:${ty}px;opacity:${grow}">${esc(b.label)}<b>${short(b.n)} chunks</b></span>`;
    });
    tags.innerHTML = html;
    if (T < 1 || boxes.some((b, i) => now - t0 < i * 350 + 900)) requestAnimationFrame(drawMap);
  }
  new IntersectionObserver(([e]) => { mapOn = e.isIntersecting; if (mapOn) requestAnimationFrame(drawMap); }).observe(map);
  addEventListener("resize", () => requestAnimationFrame(drawMap));

  /* ---------- page sections ---------- */
  let lastFull = 0;
  function update() {
    const m = current();
    history.replaceState(null, "", `?cpu=${encodeURIComponent(m.cpu.name)}&gpu=${encodeURIComponent(m.gpu.name)}&gb=${m.gb}`);
    // hero boxes, per tick
    const B = [
      { k: "w", label: "How games do it now", n: m.now * TICK },
      { k: "o", label: "Plain compiled code, one core", n: m.tight1 * TICK },
      { k: "o", label: "Every core, widest sums", n: m.simdAll * TICK },
      { k: "c", label: "What fits through the pipe", n: m.shared ? 0 : m.pipeCap * TICK },
      { k: "o", label: m.shared ? "The built-in graphics, on paper" : "The graphics card, on paper", n: m.gpuRaw * TICK },
    ].filter((b) => b.n > 0).sort((a, b) => a.n - b.n);
    B.forEach((b) => (b.side = Math.sqrt(b.n)));
    M = { boxes: B };
    if (Math.abs(m.full - lastFull) / (lastFull || 1) > 0.001) { t0 = performance.now() - (lastFull ? 7000 : 0); lastFull = m.full; }
    requestAnimationFrame(drawMap);

    $("#headline").innerHTML = `
      <div><strong>${short(m.now * TICK)}</strong><p><b>chunks a tick</b> the way most block games are written today, with the world as objects on a few threads.</p></div>
      <div><strong class="o">${short(m.simdAll * TICK)}</strong><p><b>chunks a tick</b> from the same CPU using every core and its widest instructions: <b>${Math.round(m.simdAll / m.now)}×</b> more.</p></div>
      <div><strong class="o">${short(m.gpuLand * TICK)}</strong><p><b>chunks a tick</b> from the ${m.shared ? "built-in graphics" : "graphics card"}${!m.shared && m.gpuRaw > m.pipeCap ? `, held back by the ${m.pipe} GB/s link to the CPU` : ""}.</p></div>
      <div><strong class="c">${speed(m.fly32)}</strong><p>the fastest you could <b>fly at view distance 32</b> with the land finished in time. Today's way keeps up with ${speed(m.now * 16 / 65)}.</p></div>`;

    drawPipes(m); drawLadder(m); drawBars(m); drawRoom(m); drawHz(m); drawTable(m); drawHow(m);
  }

  /* 01: pipes drawn to scale */
  function drawPipes(m) {
    const cw = Math.sqrt(m.flops / 1e12) * 92, gw = Math.sqrt(m.gFlops * m.gpu.eff / 0.4 / 1e12) * 92;
    const px = (g) => Math.max(0.5, g / 12);   // 12 GB/s = one pixel of pipe
    const W = 1000, H = 380, cpuX = 330, gpuX = 720, midY = 190;
    const node = (x, y, w, h, fill, title, l1, l2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${fill}" stroke="rgba(255,255,255,.18)"/><text x="${x + 12}" y="${y + 24}" font-size="15" font-weight="800">${esc(title)}</text><text x="${x + 12}" y="${y + 44}" font-size="13" class="m">${esc(l1)}</text>${l2 ? `<text x="${x + 12}" y="${y + 62}" font-size="13" class="m">${esc(l2)}</text>` : ""}`;
    const pipe = (x1, y1, x2, y2, w, col, lab, lab2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="${w}" stroke-linecap="butt"/><text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - Math.max(8, w / 2 + 6)}" font-size="12.5" text-anchor="middle" class="m">${esc(lab)}</text>${lab2 ? `<text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 + Math.max(18, w / 2 + 16)}" font-size="12" text-anchor="middle" class="m">${esc(lab2)}</text>` : ""}`;
    const cS = Math.max(120, Math.min(250, cw)), gS = Math.max(120, Math.min(300, gw));
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="The parts of this machine drawn to scale">`;
    // memory, drive, internet on the left
    s += node(20, 30, 170, 76, "#101014", m.apple ? "Unified memory" : "Memory", `${m.gb >= 1024 ? m.gb / 1024 + " TB" : m.gb + " GB"}, ${Math.round(m.ramLat)} ns away`, m.apple ? "" : m.ram.name);
    s += node(20, 152, 170, 76, "#101014", "Drive", `${m.disk.lat >= 1000 ? m.disk.lat / 1000 + " ms" : m.disk.lat + " µs"} away`, m.disk.name.replace(" (7,200 rpm)", ""));
    s += node(20, 274, 170, 76, "#101014", "Internet", "20 ms+ away", "a good home line");
    s += pipe(190, 68, cpuX - cS / 2, midY - 20, px(m.ramBw), "#5cc8ff", gbs(m.ramBw));
    s += pipe(190, 190, cpuX - cS / 2, midY, px(m.disk.gbs), "#5cc8ff", gbs(m.disk.gbs));
    s += pipe(190, 312, cpuX - cS / 2, midY + 20, px(0.125), "#5cc8ff", "125 MB/s");
    s += `<rect x="${cpuX - cS / 2}" y="${midY - cS / 2}" width="${cS}" height="${cS}" rx="14" fill="#1c1208" stroke="#ff9a3c"/><text x="${cpuX}" y="${midY - 12}" font-size="15" font-weight="800" text-anchor="middle">CPU, ${m.cpu.p + m.cpu.e} cores</text><text x="${cpuX}" y="${midY + 10}" font-size="13" text-anchor="middle" class="m">${tflop(m.flops)}</text><text x="${cpuX}" y="${midY + 28}" font-size="13" text-anchor="middle" class="m">sums a second</text>`;
    if (m.shared) {
      s += `<rect x="${gpuX - gS / 2}" y="${midY - gS / 2}" width="${gS}" height="${gS}" rx="14" fill="#07141c" stroke="#5cc8ff" stroke-dasharray="6 5"/><text x="${gpuX}" y="${midY - 12}" font-size="15" font-weight="800" text-anchor="middle">${esc(m.gpu.group === "Apple" ? "GPU, same chip" : "Built-in graphics")}</text><text x="${gpuX}" y="${midY + 10}" font-size="13" text-anchor="middle" class="m">${tflop(m.gFlops)}</text><text x="${gpuX}" y="${midY + 28}" font-size="13" text-anchor="middle" class="m">shares the memory</text>`;
      s += pipe(cpuX + cS / 2, midY, gpuX - gS / 2, midY, px(m.ramBw), "#5cc8ff", "same memory, no copy", gbs(m.ramBw));
    } else {
      s += pipe(cpuX + cS / 2, midY, gpuX - gS / 2, midY, px(m.pipe), "#5cc8ff", `PCIe, ${m.pipe} GB/s`);
      s += `<rect x="${gpuX - gS / 2}" y="${midY - gS / 2}" width="${gS}" height="${gS}" rx="14" fill="#1c1208" stroke="#ff9a3c"/><text x="${gpuX}" y="${midY - 12}" font-size="15" font-weight="800" text-anchor="middle">${esc(m.gpu.name.replace("GeForce ", "").replace("Radeon ", ""))}</text><text x="${gpuX}" y="${midY + 10}" font-size="13" text-anchor="middle" class="m">${tflop(m.gFlops)}</text><text x="${gpuX}" y="${midY + 28}" font-size="13" text-anchor="middle" class="m">sums a second</text>`;
      s += pipe(gpuX + gS / 2, midY, 900, midY, px(m.gBw), "#5cc8ff", gbs(m.gBw));
      s += node(900 - 2, midY - 38, 100, 76, "#101014", "VRAM", `${m.gpu.vram} GB`, "");
    }
    s += "</svg>";
    $("#pipes").innerHTML = s;
    const perByte = m.flops / (m.ramBw * 1e9);
    $("#pipe-note").innerHTML = `This CPU can do about <b>${Math.round(perByte)} sums for every byte</b> memory can hand it. ${m.shared ? "The graphics share that same memory, so nothing is copied between them, but they also share its bandwidth." : `The link to the graphics card is ${Math.round(m.gBw / m.pipe)}× thinner than the card's own memory, so whatever the card makes is best kept on the card.`} The internet line is drawn too, it's just too thin to see.`;
  }

  /* 02: the wait */
  let ladderT = 0, ladderRun = false, ladderM = null;
  function drawLadder(m) {
    ladderM = m;
    const g = m.cpu.pg, R = [
      ["L1 cache", 4 / g, "inside the core"], ["L2 cache", 14 / g, "next to the core"], ["L3 cache", (m.cpu.l3 >= 96 ? 54 : 48) / g, `${m.cpu.l3} MB, shared`],
      ["Memory", m.ramLat, m.apple ? "unified" : m.ram.name], ["Drive", m.disk.lat * 1000, m.disk.name], ["Home network", 0.3e6, "wired, one hop"],
      ["A server in your country", 20e6, "a good line"], ["Across the Atlantic", 56e6, "light in glass, there and back"],
    ];
    $("#ladder").innerHTML = R.map(([n, ns, sub], i) => `<div class="rung" data-ns="${ns}"><span><b>${esc(n)}</b><br><small style="color:#71717a">${esc(sub)}</small></span><span class="real">${ns < 1000 ? ns.toFixed(ns < 10 ? 1 : 0) + " ns" : ns < 1e6 ? (ns / 1000).toFixed(ns < 1e4 ? 1 : 0) + " µs" : (ns / 1e6).toFixed(ns < 1e7 ? 1 : 0) + " ms"}</span><span class="track"><i class="dot"></i></span><span class="slow">${time(ns)}<small>slowed down</small></span></div>`).join("");
    $("#wait-side").innerHTML = `<div><strong>${Math.round(m.waitCycles).toLocaleString("en-US")}</strong><span>cycles a core sits through for one trip to memory</span></div><div><strong>${fmt(m.lostFlops)}</strong><span>sums it could have done with its widest instructions instead</span></div><div><span>Code that keeps its data packed in the order it's used rarely pays this. Code that follows pointers all over memory pays it constantly.</span></div>`;
  }
  function tickLadder(now) {
    if (!ladderRun) return;
    const t = (now - ladderT) / 1000;   // seconds since the ladder came into view = nanoseconds slowed down
    for (const r of document.querySelectorAll(".rung")) {
      const ns = +r.dataset.ns, p = (t % (ns * 2)) / (ns * 2), k = p < 0.5 ? p * 2 : 2 - p * 2;
      r.querySelector(".dot").style.left = `calc(${(k * 100).toFixed(2)}% - ${(k * 10).toFixed(1)}px)`;
    }
    drawCycles(t);
    requestAnimationFrame(tickLadder);
  }
  const cyc = $("#cycles"), cg = cyc.getContext("2d");
  function drawCycles(t) {
    const m = ladderM; if (!m) return;
    const W = cyc.clientWidth, H = cyc.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    if (cyc.width !== Math.round(W * dpr)) { cyc.width = Math.round(W * dpr); cyc.height = Math.round(H * dpr); }
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); cg.clearRect(0, 0, W, H);
    const n = Math.round(m.waitCycles), cols = Math.ceil(Math.sqrt(n * W / H)), rows = Math.ceil(n / cols), cell = Math.min((W - 32) / cols, (H - 40) / rows);
    const shown = Math.min(n, Math.floor((t * 160) % (n + 60)));
    for (let i = 0; i < n; i++) {
      const x = 16 + (i % cols) * cell, y = 28 + Math.floor(i / cols) * cell;
      cg.fillStyle = i === n - 1 && shown >= n ? "#ffffff" : i < shown ? "#ff9a3c" : "#1b1b20";
      cg.fillRect(x, y, Math.max(1, cell - 1.5), Math.max(1, cell - 1.5));
    }
    cg.fillStyle = "#a1a1aa"; cg.font = "12px Inter, sans-serif"; cg.fillText(`One square is one cycle waiting on memory. ${shown.toLocaleString("en-US")} of ${n.toLocaleString("en-US")}`, 16, 18);
  }
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !ladderRun) { ladderRun = true; ladderT = performance.now(); requestAnimationFrame(tickLadder); } else if (!e.isIntersecting) ladderRun = false; }).observe($("#wait"));

  /* 03: bars on a log scale, 1 to 10 million chunks a second */
  function drawBars(m) {
    const L = [
      ["How games do it now", "objects, four threads", m.now, "w"],
      ["Plain compiled code", "one core, land only", m.tight1, "o"],
      ["Widest instructions", "one core", m.simd1, "o"],
      ["Every core", "widest instructions on all", m.simdAll, "o"],
      [m.shared ? "The built-in graphics" : "The graphics card", m.shared ? "sharing memory" : `${m.gpu.name.replace("GeForce ", "")}, land only`, m.gpuRaw, "o"],
      ["The pipe", m.shared ? "no copy needed" : `PCIe at ${m.pipe} GB/s`, m.shared ? m.ramBw * 1e9 / PACKED : m.pipeCap, "c"],
      ["Finished chunks", "land on the fastest part, the rest on every core", m.full, "o"],
    ];
    const lg10 = (v) => Math.max(0, Math.min(1, Math.log10(Math.max(1, v)) / 7));
    $("#bars").innerHTML = `<div class="axis"><span></span><div><span>1</span><span>10</span><span>100</span><span>1k</span><span>10k</span><span>100k</span><span>1M</span><span>10M</span></div></div>` +
      L.map(([a, b, v, k]) => `<div class="bar"><div class="l"><b>${esc(a)}</b><small>${esc(b)}</small></div><div class="t"><i class="f ${k}" style="width:${(lg10(v) * 100).toFixed(2)}%"></i><span class="v" style="left:${(lg10(v) * 100).toFixed(2)}%">${fmt(v)}</span></div></div>`).join("");
    const limiter = m.full === m.finish ? "the finishing work (caves, ores, trees and light), which only the CPU does well" : m.gpuLand >= m.simdAll ? (m.shared || m.gpuRaw <= m.pipeCap ? "the graphics card's own speed" : "the link between the CPU and the graphics card") : m.simdAll < m.simdAllRaw ? "memory bandwidth" : "the CPU's sums";
    $("#facts").innerHTML = `
      <div class="fact"><strong>${Math.round(m.full / m.now)}×</strong><p>from today's usual way to finished chunks on this machine. The limit here is <b>${limiter}</b>.</p></div>
      <div class="fact"><strong>${speed(m.fly16)}</strong><p>the top flying speed at view distance 16 with every chunk finished in time. At 32 it's ${speed(m.fly32)}.</p></div>
      <div class="fact"><strong>${fmt(m.diskChunks)}</strong><p>saved chunks a second the ${esc(m.disk.name.replace(" (7,200 rpm)", ""))} can read back, compressed. ${m.diskChunks < m.full ? "Slower than making them fresh." : "Faster than making them, so loading beats generating."}</p></div>`;
  }

  /* 05: memory and VRAM */
  function drawRoom(m) {
    const meshFaces = 6000, packedV = m.vramGB * 0.7 * 1e9 / (meshFaces * 8), naiveV = m.vramGB * 0.7 * 1e9 / (meshFaces * 96);
    const rPacked = Math.floor(Math.sqrt(packedV / 24 / Math.PI) * 1), rNaive = Math.floor(Math.sqrt(naiveV / Math.PI));
    $("#room-cards").innerHTML = `
      <div class="fact"><strong>${Math.min(m.maxView, 9999).toLocaleString("en-US")}</strong><p>chunks of <b>view distance</b> that fit in ${m.gb >= 1024 ? m.gb / 1024 + " TB" : m.gb + " GB"} of memory, keeping 40% for everything else. Each chunk costs about 260 KB loaded.</p></div>
      <div class="fact"><strong>${(m.sweep * 1000).toFixed(1)} ms</strong><p>to read <b>every block</b> you can see at view distance 32 once, packed at half a byte each. ${Math.floor(50 / (m.sweep * 1000))} passes fit in one tick.</p></div>
      <div class="fact"><strong>${Math.min(rNaive, 9999).toLocaleString("en-US")}</strong><p>view distance whose meshes fit in ${m.vramGB} GB of ${m.shared ? "shared memory" : "VRAM"} stored the simple way. Packed tightly, about ${Math.min(rPacked * 5, 9999).toLocaleString("en-US")}.</p></div>`;
    const F = [["Floats for everything", "4 corners × 24 bytes", 96], ["Half floats", "4 corners × 12 bytes", 48], ["Packed corners", "4 corners × 5 bytes", 20], ["One number per face", "the card works out the corners", 8]];
    $("#faces").innerHTML = `<h3>Bytes to describe one block face</h3>` + F.map(([a, b, n]) => `<div class="face"><span><b>${a}</b><small>${b}</small></span><span class="t"><i style="width:${n / 96 * 100}%"></i></span><span class="n">${n}</span></div>`).join("") + `<p class="note">Every face this card draws is read from memory every frame, so a smaller face is a faster frame as well as a bigger world.</p>`;
  }

  /* 06: refresh rates */
  function drawHz(m) {
    const perCall = 25e-6 * 5.0 / m.cpu.pg;     // seconds of CPU per draw request, faster on faster cores
    const sections = Math.round(Math.PI * 32 * 32 * 24 * 0.45);   // sections in view at 32, after culling
    $("#hz").innerHTML = [60, 144, 240].map((hz) => {
      const ms = 1000 / hz, calls = Math.floor(ms / 1000 * 0.5 / perCall), px = 2560 * 1440, fill = m.gFlops * m.gpu.eff / hz / px;
      return `<div class="hzc"><h3>${hz} Hz <small>${ms.toFixed(1)} ms a frame</small></h3><dl>
        <dt>Sums per pixel, per frame</dt><dd>${fmt(fill)}</dd>
        <dt>Draw requests one core can send</dt><dd>${calls.toLocaleString("en-US")}</dd>
        <dt>Sections in view at 32</dt><dd>${sections.toLocaleString("en-US")}</dd>
        <dt>One request each</dt><dd class="${calls >= sections ? "good" : "bad"}">${calls >= sections ? "fits" : Math.round(sections / calls) + "× too many"}</dd>
        <dt>Everything in one request</dt><dd class="good">fits</dd></dl></div>`;
    }).join("");
  }

  /* 07: every build */
  let sortKey = "full", sortUp = false;
  function drawTable(m) {
    const rows = HW.builds.map((b) => ({ name: b[0], parts: `${b[1]} · ${b[2]}${b[3] ? " · " + b[3] : ""} · ${b[4] >= 1024 ? b[4] / 1024 + " TB" : b[4] + " GB"}`, b, m: model(by(CPU, b[1]), by(GPU, b[2]), b[3] ? by(RAM, b[3]) : RAM[6], b[4], by(DISK, b[5])) }));
    rows.push({ name: "Your pick", parts: `${m.cpu.name} · ${m.gpu.name}${m.apple ? "" : " · " + m.ram.name} · ${m.gb} GB`, m, you: true });
    const C = [["name", "Machine"], ["parts", "Parts"], ["now", "Today's way"], ["simdAll", "Every core"], ["gpuLand", "Graphics"], ["full", "Finished"], ["fly32", "Fly at 32"], ["maxView", "View distance"], ["watts", "Watts"]];
    const val = (r, k) => k === "name" || k === "parts" ? r[k] : r.m[k];
    rows.sort((a, b) => { const x = val(a, sortKey), y = val(b, sortKey); const c = typeof x === "string" ? x.localeCompare(y) : x - y; return sortUp ? c : -c; });
    $("#builds").innerHTML = `<thead><tr>${C.map(([k, l]) => `<th data-k="${k}" class="${k === sortKey ? "on" + (sortUp ? " up" : "") : ""}">${l}</th>`).join("")}</tr></thead><tbody>${rows.map((r, i) => `<tr class="${r.you ? "you" : ""}" data-b="${r.you ? "" : HW.builds.indexOf(r.b)}"><td>${esc(r.name)}</td><td>${esc(r.parts)}</td><td>${short(r.m.now)}</td><td class="o">${short(r.m.simdAll)}</td><td class="o">${short(r.m.gpuLand)}</td><td><span class="o">${short(r.m.full)}</span></td><td>${speed(r.m.fly32)}</td><td>${Math.min(r.m.maxView, 9999)}</td><td>${r.m.watts}</td></tr>`).join("")}</tbody>`;
  }
  $("#builds").addEventListener("click", (e) => {
    const th = e.target.closest("th"); if (th) { const k = th.dataset.k; if (k === sortKey) sortUp = !sortUp; else { sortKey = k; sortUp = k === "name" || k === "parts"; } update(); return; }
    const tr = e.target.closest("tr[data-b]"); if (tr && tr.dataset.b !== "") { loadBuild(HW.builds[+tr.dataset.b]); sel.preset.value = tr.dataset.b; scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
  });

  /* 08: the working */
  function drawHow(m) {
    const H = [
      ["One chunk", "16 × 16 × 384 blocks, 98,304 in all. Shaping its land from 3D noise is taken as 12 million sums; caves, ores, trees and light as another 18 million that share out badly across cores."],
      ["Today's way", "Four threads, each managing about 0.3 useful sums a cycle, because the world is kept as separate objects and the core spends most of its time waiting for them. This lands close to what popular servers measure."],
      ["On paper", `Cores × clock × the widest sums a core can do each cycle, then a third of that (35%), because real code never keeps every unit busy. For this CPU that's ${tflop(m.flops)} a second before the discount.`],
      ["Memory", "Bandwidth is channels × 8 bytes × transfers a second. Each chunk made on the CPU is taken to move about 250 KB through memory, which caps the every-core figure on machines with lots of cores and few channels."],
      ["Graphics", `The maker's FP32 figure × a share real compute code reaches: 40% on most cards, 22–25% on Radeon 7000 and 9000 cards, whose headline number counts two sums per unit that code rarely gets. This card: ${Math.round(m.gpu.eff * 100)}%.`],
      ["The pipe", "A finished chunk packed at half a byte a block is 49 KB. The link's speed divided by that is the most chunks a second that can travel from the card to the CPU. Built-in graphics share memory and skip the copy."],
      ["Flying", "Moving one chunk forward at view distance R needs a fresh row of 2R + 1 chunks, so top speed is chunks a second × 16 ÷ (2R + 1) metres a second."],
      ["The test", "The in-browser test is real but different: three octaves of noise for every block, about 25 million operations a chunk, in JavaScript and WebGPU. Browsers add their own overhead, so native code would go faster."],
    ];
    $("#how-list").innerHTML = H.map(([a, b]) => `<div><b>${a}</b><p>${esc(b)}</p></div>`).join("");
  }

  /* 04: the live test */
  const runBtn = $("#run"), note = $("#test-note");
  const setRun = (k, v, on) => { const el = document.querySelector(`.run[data-k="${k}"]`); el.classList.toggle("on", !!on); if (v != null) el.querySelector("span").textContent = v; };
  const inWorker = (ms, seed) => new Promise((res, rej) => { const w = new Worker("bench.js"); w.onmessage = (e) => { w.terminate(); res(e.data); }; w.onerror = (e) => { w.terminate(); rej(e); }; w.postMessage({ ms, seed }); });
  async function gpuTest() {
    if (!navigator.gpu) return null;
    const ad = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" }); if (!ad) return null;
    const dev = await ad.requestDevice();
    const code = `
      @group(0) @binding(0) var<storage, read_write> out: array<u32>;
      @group(0) @binding(1) var<uniform> base: vec4<u32>;
      fn hash(x: i32, y: i32, z: i32) -> f32 { var h = x * 374761393 + y * 668265263 + z * 2147483647; h = (h ^ (h >> 13u)) * 1274126177; return f32((h ^ (h >> 16u)) & 0xffff) / 65535.0; }
      fn noise(p: vec3<f32>) -> f32 { let i = vec3<i32>(floor(p)); let f = fract(p); let u = f * f * (3.0 - 2.0 * f);
        let a = hash(i.x, i.y, i.z); let b = hash(i.x + 1, i.y, i.z); let c = hash(i.x, i.y + 1, i.z); let d = hash(i.x + 1, i.y + 1, i.z);
        let e = hash(i.x, i.y, i.z + 1); let g = hash(i.x + 1, i.y, i.z + 1); let h = hash(i.x, i.y + 1, i.z + 1); let k = hash(i.x + 1, i.y + 1, i.z + 1);
        return mix(mix(mix(a, b, u.x), mix(c, d, u.x), u.y), mix(mix(e, g, u.x), mix(h, k, u.x), u.y), u.z); }
      @compute @workgroup_size(256) fn main(@builtin(global_invocation_id) id: vec3<u32>) {
        let i = id.x; let chunk = i / 98304u; let j = i % 98304u; let x = j % 16u; let z = (j / 16u) % 16u; let y = j / 256u;
        let w = vec3<f32>(f32((base.x + chunk) * 16u + x), f32(y), f32(7u * 16u + z));
        let d = noise(w / vec3<f32>(48.0, 32.0, 48.0)) + 0.5 * noise(w / vec3<f32>(24.0, 16.0, 24.0)) + 0.25 * noise(w / vec3<f32>(12.0, 8.0, 12.0)) - (f32(y) - 96.0) / 64.0;
        if (d > 0.9) { out[i / 32u] = out[i / 32u] | (1u << (i % 32u)); } }`;
    const K = 64, n = 98304 * K;
    const buf = dev.createBuffer({ size: n / 8, usage: GPUBufferUsage.STORAGE }), uni = dev.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const pipe = dev.createComputePipeline({ layout: "auto", compute: { module: dev.createShaderModule({ code }), entryPoint: "main" } });
    const bg = dev.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: buf } }, { binding: 1, resource: { buffer: uni } }] });
    const batch = async (reps) => { for (let r = 0; r < reps; r++) { dev.queue.writeBuffer(uni, 0, new Uint32Array([r * K, 0, 0, 0])); const enc = dev.createCommandEncoder(), p = enc.beginComputePass(); p.setPipeline(pipe); p.setBindGroup(0, bg); p.dispatchWorkgroups(Math.ceil(n / 256)); p.end(); dev.queue.submit([enc.finish()]); } await dev.queue.onSubmittedWorkDone(); };
    await batch(2);
    let reps = 4, t = 0, done = 0;
    while (t < 1500) { const a = performance.now(); await batch(reps); const dt = performance.now() - a; t += dt; done += reps * K; if (dt < 200) reps *= 2; }
    dev.destroy();
    return done / (t / 1000);
  }
  runBtn.addEventListener("click", async () => {
    runBtn.disabled = true; note.textContent = "Running on one core…";
    ["one", "all", "gpu"].forEach((k) => setRun(k, "–"));
    try {
      setRun("one", "…", true);
      const a = await inWorker(2000, 1); const one = a.chunks / (a.ms / 1000); setRun("one", one.toFixed(1), false);
      const cores = Math.min(navigator.hardwareConcurrency || 4, 32);
      note.textContent = `Running on ${cores} threads…`; setRun("all", "…", true);
      const rs = await Promise.all(Array.from({ length: cores }, (_, i) => inWorker(2500, 100 + i * 50)));
      const all = rs.reduce((s, r) => s + r.chunks / (r.ms / 1000), 0); setRun("all", all.toFixed(0), false);
      note.textContent = "Running on the graphics card…"; setRun("gpu", "…", true);
      let gp = null; try { gp = await gpuTest(); } catch (e) { gp = null; }
      setRun("gpu", gp ? short(gp) : "not available", false);
      const m = current();
      note.innerHTML = `Your browser made <b>${one.toFixed(1)}</b> test chunks a second on one core and <b>${all.toFixed(0)}</b> on ${cores} threads (${(all / one).toFixed(1)}× more)${gp ? `, and <b>${short(gp)}</b> on the graphics card: <b>${Math.round(gp / all)}×</b> the CPU` : ". WebGPU isn't switched on in this browser, so the graphics card sat this one out"}. At roughly 25 million operations a chunk, the CPU side reached about <b>${Math.round(all * 25e6 / 1e9)} billion</b> a second. The ${esc(m.cpu.name)} in the picker is rated for ${tflop(m.flops)} with its widest instructions, which plain JavaScript can't use.`;
    } catch (e) { note.textContent = "The test couldn't start here: this browser blocked its worker. Try another browser."; }
    runBtn.disabled = false; runBtn.textContent = "Run it again";
  });

  update();
})();
