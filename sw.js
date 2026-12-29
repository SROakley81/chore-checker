// Keeps a copy of the app on the device, so it opens without the internet. build.py fills in the names and lists.
// The motion and sound networks are large and rarely change, so they have a store of their own and arrive after the app.
const NAME = "chores-b9e9071ad6", CORE = ["./", "app.js", "fonts/Fredoka-latin-ext.woff2", "fonts/Fredoka-latin.woff2", "fonts/NunitoSans-latin-ext.woff2", "fonts/NunitoSans-latin.woff2", "fonts/fonts.css", "game.js", "home.js", "icon-180.png", "icon-512.png", "index.html", "keyboard.js", "listen.js", "manifest.webmanifest", "party.js", "reps.js"], NETS = "chores-nets-5f23a12775", BIG = ["pose/pose_lite.bin", "pose/vision.js", "pose/vision_wasm_internal.js", "pose/vision_wasm_internal.wasm", "pose/vision_wasm_nosimd_internal.js", "pose/vision_wasm_nosimd_internal.wasm", "sound/audio.js", "sound/audio_wasm_internal.js", "sound/audio_wasm_internal.wasm", "sound/audio_wasm_nosimd_internal.js", "sound/audio_wasm_nosimd_internal.wasm", "sound/yamnet.bin"];
const simd = WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));
const wanted = BIG.filter(f => !f.includes("_wasm_") || f.includes("_nosimd_") !== simd); // each device needs one of the two builds
self.addEventListener("install", e => e.waitUntil(caches.open(NAME).then(c => c.addAll(CORE.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("chores-") && k !== NAME && k !== NETS).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("message", e => {
  if (e.data === "nets") e.waitUntil(caches.open(NETS).then(async c => { for (const f of wanted) if (!await c.match(f)) await c.add(f); }).catch(() => {})); // the next visit tries again
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  const big = BIG.some(f => new URL(f, self.registration.scope).pathname === new URL(e.request.url).pathname);
  e.respondWith(caches.open(big ? NETS : NAME).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true }); if (hit) return hit;
    const r = await fetch(e.request); if (r.ok && r.status === 200) c.put(e.request, r.clone()).catch(() => {}); return r;
  }));
});
