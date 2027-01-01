/* Icons for my own apps, drawn in the same style as every app tile on the site:
   a black tile, a planet rising at the edge in the app's colour, a few stars, and the app's mark. */
(() => {
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  const MARK = {
    dihrill: '<path d="M12 3 20 7.5v9L12 21l-8-4.5v-9Z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/><path d="M7 11.2v1.6M9.4 15.4v1.2M15 14.6v1.6M17 11v1.2"/>',
    endfeather: '<path d="M19.5 4.5C12 4.5 7.5 9.5 7 16.5l-3 3.5"/><path d="M19.5 4.5c0 7.5-5 12-12.5 12"/><path d="M10 14l5.5-5.5M12.5 15.6l1.6-1.6M8.4 11.6h2.2"/>',
    "ti84-evo-ai": '<rect x="5" y="2.5" width="11" height="19" rx="2.2"/><rect x="7.2" y="5" width="6.6" height="4" rx=".8"/><path d="M7.8 12.5h.01M10.5 12.5h.01M13.2 12.5h.01M7.8 15.5h.01M10.5 15.5h.01M13.2 15.5h.01M7.8 18.5h.01M10.5 18.5h.01"/><path d="M19.5 9l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7Z" fill="currentColor"/>',
    tern: '<path fill="currentColor" stroke="none" d="M1.5 13.5c4.2-.4 7.4-1.8 9.6-4.6L14 3.2l.6 5.9 7.9-1.6-6.8 4.6c-1.9 1.3-3.4 3.3-4.4 6.4l-1.3-3.9c-2.4.3-5.3.1-8.5-1.1Z"/>',
    stratus: '<path d="M6.5 15h10a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.5-.9A4 4 0 0 0 6.5 15Z"/><path d="M3.5 18.5h13M7 21.5h12"/>',
    "nimbus-studio": '<path d="M7 18.5h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.3-.6A4.3 4.3 0 0 0 7 18.5Z"/><path d="m10.2 11.8-2 2 2 2M13.8 11.8l2 2-2 2"/>',
    "metro-atlas": '<path d="M3 17h5l4-8h9"/><path d="M6 3.5v6l6 6V21"/><circle cx="12" cy="9" r="1.7" fill="#09090e"/><circle cx="8" cy="17" r="1.7" fill="#09090e"/><circle cx="9.3" cy="12.8" r="1.7" fill="#09090e"/>',
    drift: '<path d="M11 21s-6-5.6-6-10.5a6 6 0 0 1 12 0C17 15.4 11 21 11 21Z"/><circle cx="11" cy="10.5" r="2.2"/><path d="M18.5 3.5h3v3M21.5 3.5 16.8 8.2"/>',
    veyra: '<path d="M11 21s-6-5.6-6-10.5a6 6 0 0 1 12 0C17 15.4 11 21 11 21Z"/><circle cx="11" cy="10.5" r="2.2"/><path d="M17.5 5.5a4.5 4.5 0 0 1 4 4M18.5 2.5a7.5 7.5 0 0 1 3.2 3"/>',
    "drift-veyra": '<path d="M9 20s-5-4.7-5-8.8a5 5 0 0 1 10 0C14 15.3 9 20 9 20Z"/><circle cx="9" cy="11.2" r="1.8"/><path d="M15.5 21s-3.6-3.4-3.6-6.3a3.6 3.6 0 0 1 7.2 0c0 2.9-3.6 6.3-3.6 6.3Z"/><path d="M17 3.5h3.5V7M20.5 3.5 16 8"/>',
    "rooq-plus": '<path d="M6 20V5h5.5a4 4 0 0 1 0 8H6M11.5 13l4 7"/><path d="M19 3v5M16.5 5.5h5"/>',
    "up-ai": '<path d="M4 5h16v11H9.5L4 20Z"/><path d="M12 7.2l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9Z" fill="currentColor"/>',
    "little-city": '<path d="M3 21h18"/><path d="M5 21V11l3-2v12"/><path d="M8 21V6h4v15"/><path d="M12 21V9.5l3.5-2V21"/><path d="M15.5 21v-7H19v7"/><path d="M10 3v3"/><path d="M9.6 9h.8M9.6 12h.8M9.6 15h.8M13.6 12h.4M13.6 15h.4"/>',
    upwrapos: '<rect x="2.5" y="3.5" width="19" height="14" rx="2.5"/><path d="M2.5 7.5h19M8 21h8M12 17.5V21"/><circle cx="12" cy="12.5" r="2.4"/>',
    sites: '<circle cx="12" cy="12" r="4.2"/><ellipse cx="12" cy="12" rx="9.8" ry="3.4" transform="rotate(-22 12 12)"/><circle cx="19.5" cy="5" r=".9" fill="currentColor"/>',
    games: '<path d="M6.5 7h11a4.5 4.5 0 0 1 4.3 5.8l-1 3.6a2.6 2.6 0 0 1-4.5.9L14.5 15h-5l-1.8 2.3a2.6 2.6 0 0 1-4.5-.9l-1-3.6A4.5 4.5 0 0 1 6.5 7Z"/><path d="M7.5 10v3M6 11.5h3M15.5 11h.01M17.5 12.5h.01"/>',
    apps: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><circle cx="17" cy="17" r="3.5"/>',
    jukebox: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.2"/><path d="M12 5.5a6.5 6.5 0 0 1 6.5 6.5"/>',
    about: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5h.01"/>',
  };
  const badge = (key, c, mark) => { const h = hash(key), a = ((h % 1000) / 1000) * 1.3 - 0.65 + Math.PI / 2 + (h & 1 ? 0 : 0.2), px = (24 + Math.cos(a) * 64).toFixed(1), py = (24 + Math.sin(a) * 64).toFixed(1), id = "mi-" + (h % 1e6).toString(36),
      st = [0, 1, 2].map((k) => { const q = (h >>> (k * 7 + 3)) & 127; return `<circle cx="${5 + (q % 38)}" cy="${4 + ((q * 3) % 16)}" r="${k ? 0.55 : 0.8}" fill="#fff" opacity="${k ? 0.5 : 0.85}"/>`; }).join("");
    return `<svg class="ai" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" aria-hidden="true"><defs><clipPath id="${id}"><rect width="48" height="48" rx="13"/></clipPath><radialGradient id="${id}g" cx="${px}" cy="${py}" r="50" gradientUnits="userSpaceOnUse"><stop offset=".8" stop-color="#050508"/><stop offset=".95" stop-color="${c}" stop-opacity=".55"/><stop offset="1" stop-color="${c}"/></radialGradient><radialGradient id="${id}h" cx="${px}" cy="${py}" r="60" gradientUnits="userSpaceOnUse"><stop offset=".78" stop-color="${c}" stop-opacity=".5"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><g clip-path="url(#${id})"><rect width="48" height="48" fill="#0a0a10"/><rect width="48" height="48" fill="url(#${id}h)"/>${st}<circle cx="${px}" cy="${py}" r="48" fill="url(#${id}g)"/><circle cx="${px}" cy="${py}" r="48" fill="none" stroke="#fff" stroke-width=".7" opacity=".7"/></g><rect x=".5" y=".5" width="47" height="47" rx="12.5" fill="none" stroke="#fff" stroke-opacity=".14"/><g transform="translate(10.4 9.4) scale(1.13)" color="#fff" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${mark}</g></svg>`; };
  const KEY = (name) => String(name).toLowerCase().replace(/\+/g, "-plus").replace(/&/g, "").replace(/'s /g, "-").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").replace(/^upwraps-/, "").replace("ti-84-", "ti84-").replace("roblox-games", "games").replace("all-apps", "apps");
  const MY = (name, c) => { const k = KEY(name), m = MARK[k] || MARK[k.replace(/^up-s-/, "up-")]; return m ? badge(k, c, m) : ""; };
  MY.MARK = MARK; MY.badge = badge; MY.key = KEY;
  if (typeof window !== "undefined") window.MYICON = MY; if (typeof module !== "undefined") module.exports = MY;
})();
