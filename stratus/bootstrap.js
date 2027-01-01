// The development page: ES modules and the wasm-bindgen output in ./pkg, served
// over http (python3 web/dev-server.py). The single-file page is made by
// web/build-single.py from the same modules.
//
// Every Play needs a fresh WebAssembly instance, and a module's instance lives as
// long as the module record does. So the glue (wasm-bindgen --target no-modules) is
// run as a function each time instead of imported: the old instance is garbage once
// the page lets go of it. The wasm itself is compiled once.
import "./audio.js"; // before the game's glue, which keeps the AudioContext it finds
import "./input.js";
import { boot } from "./core.js";
const params = new URLSearchParams(location.search);
// Compiled once per game build: the plain one in ./pkg, and each build with native mods in it
// (`{ pkg }` is its address, native.js).
const builds = new Map();
// Big files on a host that limits file size (Cloudflare: 25 MiB): deploy/build.sh gzips them and cuts
// them into parts, listed in <file>.parts.json, and the page joins and unzips the parts as they arrive.
// Resolves to the file's bytes as a stream, or null when there is no list (the one plain file is used).
async function partsStream(url) {
  const list = await fetch(`${url}.parts.json`, { cache: "no-cache" })
    .then((r) => (r.ok && /json/.test(r.headers.get("Content-Type") ?? "") ? r.json() : null))
    .catch(() => null);
  if (!list?.parts?.length) return null;
  const base = url.slice(0, url.lastIndexOf("/") + 1);
  const parts = await Promise.all(
    list.parts.map(async (name) => {
      const response = await fetch(`${base}${name}`);
      if (!response.ok) throw new Error(`${name} did not load (${response.status}).`);
      return response.blob();
    }),
  );
  const stream = new Blob(parts).stream();
  return list.encoding === "gzip" ? stream.pipeThrough(new DecompressionStream("gzip")) : stream;
}
async function compileGame(pkg) {
  const url = `${pkg}horizon_client_web_bg.wasm`;
  const stream = await partsStream(url);
  if (!stream) return WebAssembly.compileStreaming(fetch(url));
  return WebAssembly.compileStreaming(new Response(stream, { headers: { "Content-Type": "application/wasm" } }));
}
// `{ local: { key, source, wasm } }` is a build kept in the browser (builds.js).
async function makeInstance({ pkg = "./pkg/", local } = {}) {
  const id = local ? `local:${local.key}` : pkg;
  let build = builds.get(id);
  if (!build && local) {
    build = { source: local.source, module: await WebAssembly.compile(local.wasm) };
    builds.set(id, build);
  }
  if (!build) {
    const [source, module] = await Promise.all([
      fetch(`${pkg}horizon_client_web.js`).then((r) => r.text()),
      compileGame(pkg),
    ]);
    build = { source, module };
    builds.set(id, build);
  }
  const wasm = new Function(`${build.source}\nreturn wasm_bindgen;`)();
  await wasm({ module_or_path: build.module });
  return wasm;
}
// Horizon's game data package (tools/web_data_pack.py), served beside this page or named with ?resources=. It
// holds no Mojang file: those come from the player's download from Mojang (harness.js).
async function loadResources(show, version) {
  // `?resources=none` meant "no full package" before the game data package existed; it is ignored now, so an old
  // link still starts the game with its data.
  const asked = params.get("resources");
  const name = asked && asked !== "none" ? asked : `horizon-${version}-data.hwp`;
  show(`loading ${name}…`);
  const parts = await partsStream(new URL(name, location.href).href).catch((error) => {
    console.warn("Stratus: the game data parts did not load", error);
    return null;
  });
  if (parts) return new Uint8Array(await new Response(parts).arrayBuffer());
  const response = await fetch(name).catch(() => null);
  if (response?.ok) {
    return new Uint8Array(await response.arrayBuffer());
  }
  console.warn(`Horizon: no game data package at ${name} (make it with tools/web_data_pack.py)`);
  return undefined;
}
boot({ makeInstance, loadResources, params });
