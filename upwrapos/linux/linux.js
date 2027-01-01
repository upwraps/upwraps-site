/* A real Linux on an emulated PC (v86). Inside upwrapOS the window gives this page a HOST, so /mnt and Documents/Linux
   are the same folder. The machine lives in memory only, so closing it switches it off. Only the shared folder is kept. */
(() => {
  const $ = (s) => document.querySelector(s), esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const KEY = "machine-1", MEM = 64, BIG = 30e6, V = $("#view"), T = $("#screen > div"), kb = $("#kb"), touch = matchMedia("(pointer: coarse)").matches, say = (t) => ($("#say").textContent = t), now = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  let E, ready = false, used = false, known = {}, over = false, dead = false, kept = 0;

  /* ---------- keeping the machine ---------- */
  const off1 = () => /reboot: (Power down|System halted)|Kernel panic/.test(T.innerText);
  const save = async () => { if (ready && !dead) await share().catch(() => {}); };
  const ended = () => { if (dead) return; dead = true; $("#load").innerHTML = `<b>Linux has shut down</b><button class="main">Start it again</button>`; $("#load").hidden = false; $("#load").style.display = ""; $("#load button").onclick = () => location.reload(); $("#load button").focus(); say("Off"); };

  /* ---------- files: /mnt on one side, the window's folder on the other ---------- */
  const fs = () => E.fs9p, utf = new TextEncoder(), idOf = (p) => { const r = fs().SearchPath(p); return r.id; };
  const walk = (d = "", o = {}) => { for (const n of fs().read_dir("/" + d) || []) { if (n === "." || n === "..") continue; const p = d ? d + "/" + n : n, id = idOf(p); if (id < 0) continue; const i = fs().GetInode(id), k = i.mode & 0xf000; if (k === 0x4000) walk(p, o); else if (k === 0x8000 && i.size <= BIG) o[p] = `${i.mtime}.${i.size}.${i.qid?.version}`; } return o; };
  const put = async (p, data) => { const D = p.split("/"); D.pop(); let id = 0, q = ""; for (const n of D) { q = q ? q + "/" + n : n; const r = idOf(q); id = r < 0 ? fs().CreateDirectory(n, id) : r; } await E.create_file(p, new Uint8Array(data)); }, del = (p) => { const r = fs().SearchPath(p); if (r.id >= 0) fs().Unlink(r.parentid, r.name ?? p.split("/").pop()); };
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  let busy = false;
  const share = async () => { const H = window.HOST; if (!H || !ready || busy) return; busy = true; try {
    const L = walk(), O = H.list(); for (const p of new Set([...Object.keys(L), ...Object.keys(O), ...Object.keys(known)])) { const l = L[p], o = O[p], k = known[p], lc = !k || l !== k.l, oc = !k || o !== k.o, note = () => { const a = walk()[p], b = H.list()[p]; a && b ? (known[p] = { l: a, o: b }) : delete known[p]; };
      if (l && o) { if (!lc && !oc) continue; const a = await E.read_file(p), b = new Uint8Array(await H.read(p)); if (!same(a, b)) { if (lc && oc) { H.write(p.replace(/(\.[^./]*)?$/, " (from Linux)$1"), a); await put(p, b); } else if (lc) H.write(p, a); else await put(p, b); } note(); }
      else if (l) { if (k && !lc) { del(p); delete known[p]; } else { H.write(p, await E.read_file(p)); note(); } }
      else if (o) { if (k && !oc) { H.bin(p); delete known[p]; } else { await put(p, await H.read(p)); note(); } }
      else delete known[p]; } } catch (e) { console.warn("shared folder", e); } finally { busy = false; } };

  /* ---------- the screen ---------- */
  const fit = () => { if (!V.clientWidth) return; T.style.fontSize = "20px"; const c = document.createElement("canvas").getContext("2d"); c.font = `20px ${getComputedStyle(T).fontFamily}`; const cw = c.measureText("0".repeat(80)).width / 20, s = Math.min((V.clientWidth - 18) / cw, (V.clientHeight - 18) / (25 * 1.25)); T.style.fontSize = Math.max(touch ? 12.5 : 9, Math.min(26, s)).toFixed(2) + "px"; follow(); };
  const follow = () => { const c = $("#screen .cursor"); if (!c) return; const a = c.getBoundingClientRect(), b = V.getBoundingClientRect(); if (a.right > b.right - 12) V.scrollLeft += a.right - b.right + 60; if (a.left < b.left + 8) V.scrollLeft -= b.left - a.left + 60; if (a.bottom > b.bottom - 4) V.scrollTop += a.bottom - b.bottom + 12; if (a.top < b.top) V.scrollTop -= b.top - a.top + 12; };
  new ResizeObserver(fit).observe(V); document.fonts?.ready.then(fit);

  /* ---------- typing ---------- */
  const codes = (L) => { used = true; E.keyboard_send_scancodes(L); }, press = (L) => { const c = +L.at(-1), pre = L.length > 1 ? [+L[0]] : []; codes([...pre, c, ...pre, c | 128]); }, hold = (on) => { $("[data-ctrl]").setAttribute("aria-pressed", on); }, held = () => $("[data-ctrl]").getAttribute("aria-pressed") === "true";
  let line = Promise.resolve(); const type = (t) => (line = line.then(async () => { used = true; const s = t.replace(/\r\n?/g, "\n"); for (let i = 0; i < s.length; i += 12) { E.keyboard_send_text(s.slice(i, i + 12)); if (s.length > 12) await wait(24); } setTimeout(follow, 60); }));
  kb.value = "  "; kb.addEventListener("beforeinput", (e) => { if (!ready) return; const t = e.inputType; if (e.isComposing) return; if (/^deleteContentBackward|^deleteWord/.test(t)) press([14]); else if (/insertLineBreak|insertParagraph/.test(t)) press([28]); else if (e.data) { if (held()) { codes([29]); E.keyboard_send_text(e.data[0]); codes([157]); hold(false); } else type(e.data); } else return; e.preventDefault(); }); kb.addEventListener("compositionend", (e) => { if (e.data) type(e.data); kb.value = "  "; });
  kb.addEventListener("keydown", (e) => { const k = { Tab: [15], Escape: [1], ArrowLeft: [224, 75], ArrowUp: [224, 72], ArrowDown: [224, 80], ArrowRight: [224, 77] }[e.key]; if (k) { e.preventDefault(); press(k); } });
  V.addEventListener("click", () => { if (!getSelection().toString()) (touch ? kb : $("#screen")).focus({ preventScroll: true }); });
  $("#keys").addEventListener("pointerdown", (e) => { const b = e.target.closest("button"); if (!b) return; e.preventDefault(); if (!ready) return; if ("ctrl" in b.dataset) hold(!held()); else press(b.dataset.k.split(",")); });
  addEventListener("keydown", (e) => { used = true; if (e.ctrlKey && e.shiftKey && e.code === "KeyC") { e.preventDefault(); e.stopImmediatePropagation(); navigator.clipboard?.writeText(getSelection().toString().replace(/[ \u00a0]+$/gm, "")); } if (e.ctrlKey && e.key.toLowerCase() === "v") e.stopImmediatePropagation(); if ($("dialog[open]") || e.target.closest?.("header, #load")) e.stopImmediatePropagation(); setTimeout(follow, 60); }, true);
  addEventListener("keyup", (e) => { if ($("dialog[open]")) e.stopImmediatePropagation(); }, true);
  addEventListener("paste", (e) => { const t = e.clipboardData?.getData("text"); if (t && ready) { e.preventDefault(); type(t); } });

  /* ---------- buttons ---------- */
  const D = $("#dlg"), show = (h) => { D.innerHTML = h; if (!D.open) D.showModal(); const c = D.querySelector("[data-x]"); if (c) c.onclick = () => D.close(); }; D.onclose = () => { if (ready) (touch ? V : $("#screen")).focus({ preventScroll: true }); };
  $("#files").onclick = async () => { if (window.HOST) { await share(); return HOST.show(); } if (!ready) return; const L = Object.keys(walk()); show(`<h1>Shared folder</h1><p>Files you add here show up in <code>/mnt</code>. Save something to <code>/mnt</code> in Linux to get it out.</p>${L.length ? `<ul>${L.map((p, i) => `<li><span>${esc(p)}</span><button data-g="${i}">Download</button></li>`).join("")}</ul>` : ""}<footer><button data-x>Close</button><button class="main" data-add>Add files</button></footer>`);
    D.querySelector("[data-add]").onclick = () => { const i = document.createElement("input"); i.type = "file"; i.multiple = true; i.onchange = async () => { for (const f of i.files) if (f.size <= BIG) { await put(f.name.replace(/\//g, "-"), await f.arrayBuffer()); used = true; } $("#files").click(); }; i.click(); }; D.querySelectorAll("[data-g]").forEach((b) => (b.onclick = async () => { const p = L[b.dataset.g], a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([await E.read_file(p)])); a.download = p.split("/").pop(); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); })); };
  $("#fresh").onclick = () => { show(`<h1>Start fresh?</h1><p>Linux goes back to how it was the first time you opened it. ${window.HOST ? "Files in <code>/mnt</code> stay, because they're also in Documents/Linux. Everything else in it is erased." : "Everything you saved in it is erased, including <code>/mnt</code>."}</p><footer><button data-x>Cancel</button><button class="main" data-go>Erase and restart</button></footer>`); D.querySelector("[data-go]").onclick = async () => { await save(); dead = true; location.reload(); }; };
  $("#info").onclick = () => show(`<h1>This is real Linux</h1><p>It's Linux 5.6.15 running on a pretend PC inside this page. Try <code>top</code>, <code>vi</code>, <code>lua</code> or <code>ls /usr/bin</code>.</p><p>${window.HOST ? "Save something to <code>/mnt</code> and it appears in Documents/Linux." : "Save something to <code>/mnt</code>, then get it from Shared folder."} It has no internet access.</p><p>Closing it switches it off, and it starts clean next time. ${window.HOST ? "Only <code>/mnt</code> is kept." : "Download anything you want to keep first."}</p><p>The PC is <a href="https://github.com/copy/v86" target="_blank" rel="noopener">v86</a> by copy (<a href="LICENSE.txt" target="_blank">licence</a>), with <a href="https://github.com/coreboot/seabios" target="_blank" rel="noopener">SeaBIOS</a> (<a href="COPYING.LESSER.txt" target="_blank">LGPL</a>). Linux and its tools are free software under the GPL. Source: <a href="https://cdn.kernel.org/pub/linux/kernel/v5.x/linux-5.6.15.tar.xz" target="_blank" rel="noopener">Linux 5.6.15</a> and <a href="https://buildroot.org/downloads/" target="_blank" rel="noopener">Buildroot</a>.</p><footer><button class="main" data-x>Close</button></footer>`);

  /* ---------- start ---------- */
  (async () => {
    if (typeof WebAssembly !== "object" || typeof V86 !== "function") { $("#load").innerHTML = "<b>This browser can't run Linux</b><p>It needs WebAssembly. Any recent browser has it.</p>"; return; }
    const B = $("#load progress");
    E = new V86({ wasm_path: "v86.wasm", memory_size: MEM << 20, vga_memory_size: 2 << 20, bios: { url: "seabios.bin" }, vga_bios: { url: "vgabios.bin" }, bzimage: { url: "linux.bin" }, cmdline: "tsc=reliable mitigations=off random.trust_cpu=on", filesystem: {}, screen_container: $("#screen"), disable_mouse: true, disable_speaker: true, autostart: false });
    const got = {}; E.add_listener("download-progress", (e) => { got[e.file_name] = e.loaded; B.value = Object.values(got).reduce((a, b) => a + b, 0) / 7290157; });
    E.add_listener("download-error", (e) => { $("#load").innerHTML = "<b>Linux didn't load</b><p>Check your connection, then try again.</p><button class='main'>Try again</button>"; $("#load button").onclick = () => location.reload(); say("Not loaded"); });
    E.add_listener("emulator-loaded", async () => {
      await E.run(); $("#load").style.display = "none"; fit(); if (!touch) $("#screen").focus({ preventScroll: true });
      say("Starting up");
      for (let i = 0; i < 300 && !/% ?$/.test(T.innerText.trimEnd()); i++) await wait(100);
      ready = true; say("Ready"); await share(); window.LINUX.ready = true;
      /* a PC that has been switched off runs no instructions at all, while an idle one still ticks */
      let last = -1, still = 0; setInterval(() => { if (dead) return; if (document.hidden) return void (still = 0); const n = E.get_instruction_counter(); still = n === last ? still + 1 : 0; last = n; if (still > 1 || off1()) return ended(); share(); }, 2000);
    });
  })();
  /* it also rests while you are in another tab, and picks up when you come back */
  document.addEventListener("visibilitychange", () => { if (!ready || dead) return; document.hidden ? save().then(() => document.hidden && E.stop()) : E.run(); });
  addEventListener("pagehide", () => { dead = true; try { E?.destroy(); } catch {} });
  window.LINUX = { save, share, walk, put, type, press, ready: false, text: () => T.innerText, get E() { return E; } };
})();
