// Keeps a copy of the app on the device, so it opens without the internet. VERSION is filled in by build.py.
const NAME = "chores-2e635fd323", CORE = ["./", "app.js", "fonts/Fredoka-latin-ext.woff2", "fonts/Fredoka-latin.woff2", "fonts/NunitoSans-latin-ext.woff2", "fonts/NunitoSans-latin.woff2", "fonts/fonts.css", "game.js", "home.js", "icon-180.png", "icon-512.png", "index.html", "listen.js", "manifest.webmanifest", "party.js", "pose/pose_lite.bin", "pose/vision.js", "pose/vision_wasm_internal.js", "pose/vision_wasm_internal.wasm", "reps.js", "sound/audio.js", "sound/audio_wasm_internal.js", "sound/audio_wasm_internal.wasm", "sound/yamnet.bin"];
self.addEventListener("install", e => e.waitUntil(caches.open(NAME).then(c => c.addAll(CORE.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("chores-") && k !== NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(NAME).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true }); if (hit) return hit;
    const r = await fetch(e.request); if (r.ok && r.status === 200) c.put(e.request, r.clone()); return r;
  }));
});
