// The Home Screen version. It gives app.js the same two things that Claude gives the online version,
// a small database and somewhere for photos, but keeps both on this device. Nothing is sent anywhere.
(function (root) {
  const KEY = "chores-db"; let store = {};
  const read = () => { try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { store = {}; } };
  read();
  const listeners = new Set(), fire = () => listeners.forEach(f => f()), copy = v => JSON.parse(JSON.stringify(v)), meta = { fromCache: false, hasPendingWrites: false };
  const commit = () => { localStorage.setItem(KEY, JSON.stringify(store)); fire(); };
  root.addEventListener("storage", e => { if (e.key === KEY) { read(); fire(); } });
  const snap = p => ({ id: p.slice(p.lastIndexOf("/") + 1), exists: p in store, data: () => store[p], metadata: meta });
  const merge = (a, b) => { for (const k in b) if (b[k] && a[k] && typeof b[k] === "object" && typeof a[k] === "object" && !Array.isArray(b[k])) merge(a[k], b[k]); else a[k] = b[k]; };
  const listen = f => { listeners.add(f); setTimeout(f); return () => listeners.delete(f); };
  const query = (c, ok) => ({ onSnapshot: next => listen(() => next({ docs: Object.keys(store).filter(p => p.startsWith(c + "/") && ok(store[p])).sort().map(snap), metadata: meta })) });
  const db = {
    doc: p => ({
      async set(d) { store[p] = copy(d); commit(); },
      async update(d) { if (!(p in store)) throw { code: "invalid_argument" }; const n = copy(store[p]); merge(n, copy(d)); store[p] = n; commit(); },
      onSnapshot: next => listen(() => next(snap(p)))
    }),
    collection: c => ({ ...query(c, () => true), where: (f, _op, v) => query(c, d => d[f] >= v) }) // app.js only ever asks for ">="
  };
  // The monthly tallies keep the points, so daily results can go after two months.
  const old = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
  for (const p of Object.keys(store)) if (p.startsWith("log/") && store[p].date < old) delete store[p];

  const open = new Promise((ok, no) => { const r = indexedDB.open("chores-photos", 1); r.onupgradeneeded = () => r.result.createObjectStore("photos"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  open.catch(() => {});
  const act = async (mode, f) => { const s = (await open).transaction("photos", mode).objectStore("photos"); return new Promise((ok, no) => { const r = f(s); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
  const photos = {
    // Stored as plain bytes, which every version of Safari can keep.
    put: async (id, blobs) => { const list = await Promise.all(blobs.map(b => b.arrayBuffer())); return act("readwrite", s => s.put(list, id)); },
    get: async id => ((await act("readonly", s => s.get(id))) || []).map(b => new Blob([b], { type: "image/jpeg" })),
    drop: id => act("readwrite", s => s.delete(id))
  };
  act("readonly", s => s.getAllKeys()).then(ids => ids.filter(id => !store["log/" + id]?.asked || id < new Date(Date.now() - 8 * 864e5).toISOString()).forEach(photos.drop)).catch(() => {});
  navigator.storage?.persist?.().catch(() => {});

  root.claude = { home: { photos }, use: async n => n === "db" ? db : null };

  addEventListener("DOMContentLoaded", () => {
    const tip = document.getElementById("homeTip"), installed = navigator.standalone || matchMedia("(display-mode: standalone)").matches;
    const show = () => { tip.textContent = !installed && "standalone" in navigator ? "To put this on the Home Screen, tap the Share button, then Add to Home Screen. Do that before you set it up." : !store["settings/main"] ? "Parents: tap the Parents button to choose a PIN and add the children's names." : ""; tip.hidden = !tip.textContent; };
    show(); listeners.add(show);
  });
  // When a new version has arrived, show it straight away, unless someone is in the middle of something.
  if (navigator.serviceWorker?.controller) navigator.serviceWorker.addEventListener("controllerchange", () => { if (!document.querySelector("dialog[open]")) location.reload(); }, { once: true });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").then(() => navigator.serviceWorker.ready).then(r => r.active.postMessage("nets")).catch(() => {});
})(self);
