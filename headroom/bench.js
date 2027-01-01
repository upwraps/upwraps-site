/* Headroom's test chunk, run in a worker so the page stays smooth.
   One chunk = 16 × 16 × 384 blocks. Each block asks three octaves of 3D value noise whether it is solid.
   That is about 250 operations a block, so roughly 25 million a chunk. The GPU version in app.js does the same sums. */
const W = 16, H = 384, N = W * W * H;
const hash = (x, y, z) => {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) & 0xffff) / 65535;
};
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const a = hash(xi, yi, zi), b = hash(xi + 1, yi, zi), c = hash(xi, yi + 1, zi), d = hash(xi + 1, yi + 1, zi);
  const e = hash(xi, yi, zi + 1), f = hash(xi + 1, yi, zi + 1), g = hash(xi, yi + 1, zi + 1), h = hash(xi + 1, yi + 1, zi + 1);
  const x1 = a + (b - a) * u, x2 = c + (d - c) * u, x3 = e + (f - e) * u, x4 = g + (h - g) * u;
  const y1 = x1 + (x2 - x1) * v, y2 = x3 + (x4 - x3) * v;
  return y1 + (y2 - y1) * w;
}
const out = new Uint8Array(N);
function chunk(cx, cz) {
  let solid = 0;
  for (let y = 0; y < H; y++) {
    const fall = (y - 96) / 64;
    for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
      const wx = cx * W + x, wz = cz * W + z;
      const d = noise(wx / 48, y / 32, wz / 48) + 0.5 * noise(wx / 24, y / 16, wz / 24) + 0.25 * noise(wx / 12, y / 8, wz / 12) - fall;
      const s = d > 0.9 ? 1 : 0; out[(y * W + z) * W + x] = s; solid += s;
    }
  }
  return solid;
}
onmessage = (e) => {
  const { ms = 1500, seed = 0 } = e.data || {};
  const t0 = performance.now(); let n = 0, solid = 0;
  chunk(seed, 0);   // warm up
  while (performance.now() - t0 < ms) { solid += chunk(seed + n, 7); n++; }
  postMessage({ chunks: n, ms: performance.now() - t0, solid });
};
