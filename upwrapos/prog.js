/* Runs programs people write inside upwrapOS.
   Each one gets its own sealed frame: no network, no cookies, no page. It can only ask the system for things, through "os". */
window.OS_PROG = (X) => {
  const { at, up, base, join, write, text, bin, SYS, CAT, run, openPath, sure, ask, notice, ic, esc } = X, procs = new Map(); let pid = 100;

  /* this part runs inside the sealed frame or its worker */
  const BRIDGE = `(() => {
    const W = new Map(); let n = 0, buf = [], last = 0, tm = 0; const post = PORT;
    const flush = () => { clearTimeout(tm); tm = 0; last = Date.now(); if (buf.length) post({ k: "print", v: buf.join("\\n") }); buf = []; };
    const call = (k, ...v) => { flush(); return new Promise((ok, no) => { W.set(++n, [ok, no]); post({ k, v, n }); }); };
    const show = (x) => { if (typeof x === "string") return x; if (x instanceof Error) return String(x); try { return JSON.stringify(x, null, 1) ?? String(x); } catch { return String(x); } };
    globalThis.print = (...a) => { buf.push(a.map(show).join(" ")); if (buf.length > 200 || Date.now() - last > 40) flush(); else tm ||= setTimeout(flush, 20); };
    globalThis.console = { ...console, log: print, info: print, warn: print, error: print };
    globalThis.sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));
    globalThis.ask = (q = "") => call("ask", String(q));
    globalThis.os = { args: ARGS, name: NAME, user: USER, read: (p) => call("read", p), write: (p, t) => call("write", p, typeof t === "string" ? t : show(t)), list: (p = "") => call("list", p), exists: (p) => call("exists", p), remove: (p) => call("remove", p), open: (x) => call("open", x), notify: (t) => call("notify", String(t)), title: (t) => call("title", String(t)), exit: () => { flush(); post({ k: "end" }); }, print, ask, sleep };
    globalThis.__got = (m) => { const w = W.get(m.n); if (!w) return; W.delete(m.n); m.e ? w[1](new Error(m.e)) : w[0](m.v); };
    globalThis.__end = (e) => { flush(); post({ k: "end", e: e ? show(e) : "" }); };
  })();`;
  const js = (v) => JSON.stringify(v).replace(/</g, "\\u003c").replace(/\u2028|\u2029/g, " "), CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; form-action 'none'">`;
  const bridge = (port, o) => { const V = { PORT: port, ARGS: js(o.args || []), NAME: js(o.name), USER: js(X.who()) }; return BRIDGE.replace(/\b(PORT|ARGS|NAME|USER)\b/g, (k) => V[k]); };
  const LOOK = `<style>:root{color-scheme:dark}body{margin:0;padding:18px;background:#000;color:#fff;font:15px/1.5 Inter,system-ui,sans-serif}button,input,select,textarea{font:inherit;color:#fff;background:#151517;border:1px solid #333;border-radius:10px;padding:9px 14px}button{cursor:pointer;font-weight:600}button:hover{background:#26262a}pre{margin:0;white-space:pre-wrap}</style>`;

  const clean = (p) => { const a = []; for (const k of String(p).replace(/^~/, "").split("/").filter(Boolean)) k === ".." ? a.pop() : k !== "." && a.push(k); return a.join("/"); };
  const allow = async (P) => { if (P.ok === undefined) P.ok = sure(`Let ${P.name} use your files?`, "It could read or change anything you've saved here. Programs can't use the internet.", "Allow", "main"); if (!(await P.ok)) throw new Error("you said no to files"); };
  const file = (p) => { const n = at(clean(p)); if (n?.t !== "f") throw new Error(`${p}: no such file`); return n; };
  const DO = {
    ask: (P, q) => (P.io.ask || ask)(q), title: (P, t) => P.io.title?.(t.slice(0, 80)), notify: (P, t) => { if (Date.now() - (P.nt || 0) < 1500) return; P.nt = Date.now(); notice(P.name, t.slice(0, 200)); },
    read: async (P, p) => { await allow(P); return text(file(p)); }, exists: async (P, p) => { await allow(P); return !!at(clean(p)); }, list: async (P, p) => { await allow(P); const n = at(clean(p)); if (n?.t !== "d") throw new Error(`${p}: no such folder`); return Object.keys(n.c); },
    write: async (P, p, t) => { await allow(P); const q = clean(p); if (!q.includes("/")) throw new Error("save it inside a folder, like Documents/" + (q || "file.txt")); if (at(q) && at(q).t !== "f") throw new Error(`${p}: that isn't a file`); if (!write(q, String(t).slice(0, 5e6))) throw new Error(`${up(q)}: no such folder`); },
    remove: async (P, p) => { await allow(P); const q = clean(p); if (!at(q) || !q.includes("/")) throw new Error(`${p}: can't remove that`); bin(q); },
    open: async (P, x) => { const s = String(x); if (SYS[s] || CAT[s]) { await 0; return void run(s); } if (!at(clean(s))) throw new Error(`${s}: nothing to open`); await allow(P); openPath(clean(s)); },
  };
  const end = (P, e = "") => { if (!procs.delete(P.id)) return; removeEventListener("message", P.hear); if (!P.io.keep) P.f.remove(); P.io.end?.(e); P.done(e); };

  /* win: true shows the frame, so the program has a page to draw on. Otherwise it runs in a worker, where an endless loop can always be stopped. */
  const start = (code, o) => {
    const P = { id: ++pid, name: o.name, t0: Date.now(), io: o.io || {}, win: !!o.win }; P.wait = new Promise((r) => (P.done = r)); const f = (P.f = document.createElement("iframe")); f.sandbox = o.win ? "allow-scripts allow-modals" : "allow-scripts"; f.title = o.name;
    if (o.win) { const html = /<\w+[\s>]/.test(code) && !/^\s*(\/\/|\/\*|const|let|import|await|print|os\.)/.test(code); f.srcdoc = `<!doctype html><meta charset="utf-8">${CSP}${LOOK}<script>${bridge('(m) => parent.postMessage(m, "*")', o)}addEventListener("message", (e) => __got(e.data));{const p0 = print; print = os.print = console.log = (...a) => { const d = document.createElement("pre"); d.textContent = a.map((x) => typeof x === "string" ? x : JSON.stringify(x, null, 1)).join(" "); (document.body || document.documentElement).append(d); };}addEventListener("error", (e) => print("Error: " + e.message));addEventListener("unhandledrejection", (e) => print("Error: " + (e.reason?.message || e.reason)));<\/script>${html ? code : `<body><script>(async () => {\n${code.replace(/<\/script/gi, "<\\/script")}\n})()<\/script>`}`; o.host.append(f); f.className = "on"; }
    else { const src = `${bridge("(m) => postMessage(m)", o)}onmessage = (e) => __got(e.data);(async () => {\n${code}\n})().then(() => __end(), (e) => __end(e));`; f.hidden = true; f.srcdoc = `<!doctype html>${CSP}<script>const w = new Worker(URL.createObjectURL(new Blob([${js(src)}], { type: "text/javascript" }))); w.onmessage = (e) => parent.postMessage(e.data, "*"); w.onerror = (e) => { e.preventDefault(); parent.postMessage({ k: "end", e: e.message || "it could not start" }, "*"); }; onmessage = (e) => e.source === parent && w.postMessage(e.data);<\/script>`; document.body.append(f); }
    P.hear = async (e) => { if (e.source !== f.contentWindow || !e.data || typeof e.data !== "object") return; const m = e.data; if (m.k === "print") return P.io.out?.(String(m.v)); if (m.k === "end") return end(P, String(m.e || "")); if (!Object.hasOwn(DO, m.k)) return; const R = { n: m.n }; try { R.v = await DO[m.k](P, ...(Array.isArray(m.v) ? m.v : [])); } catch (x) { R.e = x.message; } f.contentWindow?.postMessage(R, "*"); };
    addEventListener("message", P.hear); procs.set(P.id, P); P.kill = () => end(P, "stopped"); return P;
  };

  /* the programs that come with it, as examples to pull apart */
  const SAMPLES = {
    "Read me first.txt": `Programs you write go in this folder.

There are two kinds:

  something.js    runs in the Terminal
  something.app   gets its own window, and can use HTML

Open one and press Run, or type  run "Guess the number.js"  in the Terminal.

What a program can do:

  print("hi")                       show some text
  await ask("Your name?")           ask a question
  await sleep(1)                    wait a second
  await os.read("Documents/a.txt")  read a file
  await os.write("Documents/a.txt", "text")
  await os.list("Pictures")         what's in a folder
  await os.exists(path), os.remove(path)
  await os.open("chess")            open an app or a file
  os.notify("Tea is ready")         pop up a notice
  os.args                           words typed after its name
  os.user                           your name
  os.exit()                         finish

The first time a program wants your files, upwrapOS asks you.
Programs can't use the internet.
`,
    "Guess the number.js": `// A game for the Terminal. Press Run to play it.
const secret = 1 + Math.floor(Math.random() * 100);
print("I'm thinking of a number from 1 to 100.");

for (let tries = 1; ; tries++) {
  const n = Number(await ask("Your guess?"));
  if (!n) print("Numbers only, please.");
  else if (n < secret) print("Higher.");
  else if (n > secret) print("Lower.");
  else {
    print("Got it in " + tries + ". Well played, " + os.user + "!");
    break;
  }
}
`,
    "To do.app": `<!-- A program with its own window. Press Edit to change it. -->
<style>
  h1 { margin: 0 0 14px; font-size: 30px; letter-spacing: -.04em }
  form { display: flex; gap: 8px } input { flex: 1; min-width: 0 }
  li { display: flex; gap: 12px; align-items: center; padding: 11px 2px; border-bottom: 1px solid #222; cursor: pointer }
  ul { list-style: none; margin: 14px 0; padding: 0 } .done { color: #777; text-decoration: line-through }
</style>
<h1>To do</h1>
<form><input placeholder="Something to do" autofocus><button>Add</button></form>
<ul></ul>
<button id="save">Save to Documents</button>
<script>
  const FILE = "Documents/To do.txt";
  let list = [];

  const draw = () => {
    document.querySelector("ul").replaceChildren(...list.map((t, i) => {
      const li = document.createElement("li");
      li.textContent = t.text;
      li.className = t.done ? "done" : "";
      li.onclick = () => { t.done = !t.done; draw(); };
      li.oncontextmenu = (e) => { e.preventDefault(); list.splice(i, 1); draw(); };
      return li;
    }));
    const left = list.filter((t) => !t.done).length;
    os.title(left ? "To do (" + left + ")" : "To do");
  };

  document.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    const box = document.querySelector("input");
    if (box.value.trim()) list.push({ text: box.value.trim(), done: false });
    box.value = "";
    draw();
  };

  document.querySelector("#save").onclick = async () => {
    await os.write(FILE, list.map((t) => (t.done ? "[x] " : "[ ] ") + t.text).join("\\n") + "\\n");
    os.notify("Saved to " + FILE);
  };
  draw();
<\/script>
`,
    "Big files.sh": `# A script for the Terminal: the five biggest files you have
echo "Your biggest files:"
du | sort -rn | head -n 5
`,
  };
  return { start, procs, SAMPLES };
};
