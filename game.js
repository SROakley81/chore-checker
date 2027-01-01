// Points, tallies and achievements, all worked out from which chores were done on which day.
// days = { "2026-12-27": { homework: 30, room: 10, bonus: 0 }, ... } for one child.
(function (root) {
  const POINTS = { photo: 10, moves: 10, approve: 30, listen: 30 }, BONUS = 20;
  const pointsOf = c => c.points ?? POINTS[c.type] ?? 10;
  const pad = n => String(n).padStart(2, "0");
  const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const date = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d, 12); };
  const plus = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const monday = d => plus(d, -((d.getDay() + 6) % 7));
  const sum = day => Object.values(day || {}).reduce((a, b) => a + b, 0);

  // Exercise used to be one chore, "moves", for all three. These read what was saved then as three chores with a third of the points each.
  const THREE = [["situps", "Sit-ups", 20], ["pushups", "Push-ups", 10], ["jacks", "Jumping jacks", 30]];
  const third = (pts, i) => Math.floor((pts + 2 - i) / 3);
  // Chores added after the first version: the set-up version that brought each one, and the chore it goes after.
  const LATER = [
    { v: 2, after: "litter", chore: { id: "dogs", type: "approve", pic: "dog", title: "Feed dogs", ask: "Feed the dogs, then ask a parent to approve it.", points: 10, since: "2026-12-27" } },
    { v: 3, after: "jacks", chore: { id: "walk", type: "approve", pic: "walk", title: "Go for a walk with Mom and Dad", ask: "Go for a walk together, then ask a parent to approve it.", points: 30, since: "2026-12-27" } },
    // Weekly extras: they count once from Monday to Sunday, and never towards the full-day bonus.
    { v: 4, chore: { id: "stairs", type: "photo", pic: "stairs", weekly: true, title: "Vacuum stairs", ask: "Take one photo of all the stairs and one close up of a few steps.", checks: ["The steps look vacuumed, with no crumbs, dust or hair", "Nothing is left lying on the stairs"], points: 10 } },
    { v: 4, chore: { id: "basement", type: "photo", pic: "basement", weekly: true, title: "Vacuum basement", ask: "Take two photos of the floor, from opposite sides of the room.", checks: ["The floor looks vacuumed, with no crumbs, dust or hair", "Nothing is left lying on the floor that should be put away"], points: 20 } }
  ];
  // A set-up saved by an older version gets each later chore once.
  function upgrade(set) {
    const s = threeMoves(set), chores = [...s.chores]; let v = s.v || 1;
    for (const l of LATER) if (l.v > (s.v || 1)) {
      v = l.v; if (chores.some(c => c.id === l.chore.id)) continue;
      chores.splice(chores.findIndex(c => c.id === l.after) + 1 || chores.length, 0, l.chore);
    }
    const was = s.v || 1, each = (id, f) => { const i = chores.findIndex(c => c.id === id); if (i >= 0) chores[i] = { ...chores[i], ...f(chores[i]) }; };
    // Version 3 also shortened music from 30 to 20 minutes. A time a parent chose is left alone.
    if (was < 3) each("music", c => c.minutes === 30 ? { minutes: 20 } : {});
    // Version 5: feeding the dogs is worth five cents, and dishes count every time they are done.
    if (was < 5) {
      each("dogs", () => ({ points: Math.max(1, Math.round(rateOf(s) / 20)) }));
      each("dishes", c => ({ repeat: true, ...(c.title === "Clean dinner dishes" ? { title: "Clean dishes" } : {}) }));
    }
    return { ...s, v: Math.max(v, 5), chores };
  }
  const threeMoves = set => ({ ...set, chores: set.chores.flatMap(c => c.type === "moves" && c.goals
    ? THREE.map(([id, title, goal], i) => ({ id, type: "moves", pic: id, title, goal: c.goals[id] ?? goal, points: third(c.points ?? 30, i), ...(c.since ? { since: c.since } : {}) })) : [c]) });
  function oldEntry(e, id, goal) {
    const i = THREE.findIndex(t => t[0] === id); if (!e || i < 0) return null;
    const { counts, pts, note, ...rest } = e, count = counts?.[id] || 0, done = !!e.done || count >= goal;
    return { ...rest, count, done, pts: done ? third(pts ?? 30, i) : undefined };
  }
  function split(day) {
    if (!day || !("moves" in day)) return day;
    const { moves, ...rest } = day; if (THREE.some(([id]) => id in rest)) return rest;
    return { ...rest, ...Object.fromEntries(THREE.map(([id], i) => [id, third(moves, i)])) };
  }

  // A chore that repeats keeps each time as its own result: dishes, dishes-2, dishes-3.
  const baseOf = id => id.replace(/-\d+$/, "");
  function timesOf(c, entryOf) {
    const ids = [c.id]; if (c.repeat) while (Object.keys(entryOf(`${c.id}-${ids.length + 1}`) || {}).length) ids.push(`${c.id}-${ids.length + 1}`);
    return ids;
  }
  const isDone = (c, entryOf) => timesOf(c, entryOf).some(id => entryOf(id)?.done);
  // Fighting takes points off. It is kept like a chore that repeats, but is never on the list of chores.
  const fightOf = set => ({ id: "fight", type: "penalty", repeat: true, title: "Fighting", points: set.fight ?? 10 });
  const daily = set => set.chores.filter(c => !c.weekly);
  // The days of k's week so far, newest first.
  const weekSoFar = k => { const out = []; for (let d = date(k), a = monday(d); d >= a; d = plus(d, -1)) out.push(key(d)); return out; };
  // One day's points. The bonus is for finishing every daily chore on the list that day.
  function dayScore(set, entryOf, k) {
    const due = daily(set).filter(c => !c.since || c.since <= k), out = {};
    for (const c of set.chores) for (const id of timesOf(c, entryOf)) { const e = entryOf(id); out[id] = e?.done ? e.pts ?? pointsOf(c) : 0; }
    const f = fightOf(set);
    for (const id of timesOf(f, entryOf)) { const e = entryOf(id); out[id] = e?.done ? e.pts ?? -f.points : 0; }
    out.bonus = due.length && due.every(c => isDone(c, entryOf)) ? set.bonus ?? BONUS : 0;
    return out;
  }

  // A week, month or year: its days, and the groups that its chart shows. back = 1 is the one before.
  function period(kind, now, back = 0) {
    const days = (a, b) => { const r = []; for (let d = a; d <= b; d = plus(d, 1)) r.push(key(d)); return r; };
    const noon = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
    if (kind === "week") {
      const a = plus(monday(noon), -7 * back), all = days(a, plus(a, 6));
      return { days: all, groups: all.map(k => ({ label: date(k).toLocaleDateString(undefined, { weekday: "short" }), name: date(k).toLocaleDateString(undefined, { weekday: "long" }), days: [k] })) };
    }
    if (kind === "month") {
      const a = new Date(noon.getFullYear(), noon.getMonth() - back, 1, 12), all = days(a, new Date(a.getFullYear(), a.getMonth() + 1, 0, 12)), groups = [];
      for (let i = 0; i < all.length; i += 7) { const g = all.slice(i, i + 7), t = `${i + 1}–${i + g.length}`; groups.push({ label: g.length > 1 ? t : String(i + 1), name: `${a.toLocaleDateString(undefined, { month: "long" })} ${g.length > 1 ? t : i + 1}`, days: g }); }
      return { days: all, groups };
    }
    const y = noon.getFullYear() - back, groups = [];
    for (let m = 0; m < 12; m++) { const a = new Date(y, m, 1, 12); groups.push({ label: a.toLocaleDateString(undefined, { month: "narrow" }), name: a.toLocaleDateString(undefined, { month: "long" }), days: days(a, new Date(y, m + 1, 0, 12)) }); }
    return { days: groups.flatMap(g => g.days), groups };
  }
  const total = (days, list) => list.reduce((s, k) => s + sum(days[k]), 0);

  // Points turn into money at `rate` points to the dollar. A payout uses points up here, but never on the scoreboard.
  const RATE = 100, rateOf = set => set.rate > 0 ? set.rate : RATE;
  function bank(set, days, payouts) {
    const earned = total(days, Object.keys(days)), live = payouts.filter(p => !p.undone), left = earned - live.reduce((s, p) => s + p.points, 0);
    return { earned, left, cents: Math.max(0, Math.floor(left * 100 / rateOf(set) + 1e-9)), paid: live.reduce((s, p) => s + p.cents, 0) };
  }
  const pointsFor = (set, cents, left) => Math.min(left, Math.ceil(cents * rateOf(set) / 100 - 1e-9));
  const dollars = cents => "$" + (cents / 100).toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function facts(set, days, rivals, now) {
    const keys = Object.keys(days).filter(k => Object.values(days[k]).some(p => p > 0)).sort(), times = id => keys.filter(k => days[k][id] > 0).length;
    const earned = k => Object.values(days[k]).reduce((s, p) => s + Math.max(0, p), 0);
    // points is what a child has; earned leaves out points taken off, so that an achievement is never lost again.
    const f = { points: total(days, Object.keys(days)), earned: keys.reduce((s, k) => s + earned(k), 0), chores: 0, clean: 0, homework: times("homework"), music: times("music"), moves: keys.filter(k => THREE.every(([id]) => days[k][id] > 0)).length, full: times("bonus"), streak: 0, run: 0, musicWeek: 0, wins: 0 };
    const clean = ["room", "dishes", "litter", "stairs", "basement"], weeks = {};
    let prev = null, run = 0, all = 0;
    for (const k of keys) {
      const did = Object.entries(days[k]).filter(([id, p]) => id !== "bonus" && p > 0);
      f.chores += did.length; f.clean += did.filter(([id]) => clean.includes(baseOf(id))).length;
      const next = prev && key(plus(date(prev), 1)) === k;
      run = next ? run + 1 : 1; f.streak = Math.max(f.streak, run);
      all = days[k].bonus > 0 ? (next ? all + 1 : 1) : 0; f.run = Math.max(f.run, all);
      const w = weeks[key(monday(date(k)))] ??= { music: 0, pts: 0 }; w.music += days[k].music > 0 ? 1 : 0;
      f.musicWeek = Math.max(f.musicWeek, w.music); prev = k;
    }
    // The streak still going: it survives until a whole day is missed.
    const t = key(now), y = key(plus(date(t), -1)); f.current = prev === t || prev === y ? run : 0;
    const thisWeek = key(monday(date(t)));
    for (const [w, v] of Object.entries(weeks)) if (w < thisWeek) {
      const list = Array.from({ length: 7 }, (_, i) => key(plus(date(w), i))); v.pts = total(days, list);
      if (rivals.length && v.pts > 0 && rivals.every(r => total(r, list) < v.pts)) f.wins++;
    }
    return f;
  }
  const BADGES = [
    ["first", "First chore", "Finish a chore", "chores", 1, "star"], ["chores50", "Super helper", "Finish 50 chores", "chores", 50, "star"], ["chores250", "Legend of the house", "Finish 250 chores", "chores", 250, "star"],
    ["full1", "Clean sweep", "Finish every daily chore in one day", "full", 1, "tick"], ["run3", "Hat-trick", "Finish every daily chore 3 days in a row", "run", 3, "tick"], ["run7", "Perfect week", "Finish every daily chore 7 days in a row", "run", 7, "tick"],
    ["streak5", "On a roll", "Do a chore 5 days in a row", "streak", 5, "flame"], ["streak30", "Unstoppable", "Do a chore 30 days in a row", "streak", 30, "flame"],
    ["home10", "Homework hero", "Finish homework 10 times", "homework", 10, "book"], ["home50", "Brainiac", "Finish homework 50 times", "homework", 50, "book"],
    ["band5", "Band practice", "Play music 5 days in one week", "musicWeek", 5, "note"], ["music30", "Rock star", "Finish music practice 30 times", "music", 30, "note"],
    ["fit10", "Strong start", "Finish all three exercises on 10 days", "moves", 10, "bolt"], ["fit50", "Super athlete", "Finish all three exercises on 50 days", "moves", 50, "bolt"],
    ["clean25", "Sparkle squad", "Finish 25 cleaning chores", "clean", 25, "drop"],
    ["win1", "Week winner", "Win a week on points", "wins", 1, "cup"], ["win10", "Champion", "Win 10 weeks on points", "wins", 10, "cup"],
    ["pts500", "500 club", "Earn 500 points", "earned", 500, "gem"], ["pts2500", "2,500 club", "Earn 2,500 points", "earned", 2500, "gem"], ["pts10000", "10,000 club", "Earn 10,000 points", "earned", 10000, "gem"]
  ].map(([id, name, how, fact, goal, icon]) => ({ id, name, how, fact, goal, icon }));
  const badges = f => BADGES.map(b => ({ ...b, now: Math.min(f[b.fact], b.goal), got: f[b.fact] >= b.goal }));
  const api = { fightOf, baseOf, timesOf, isDone, bank, pointsFor, dollars, rateOf, upgrade, oldEntry, split, daily, weekSoFar, POINTS, BONUS, pointsOf, dayScore, period, total, sum, facts, badges, key };
  if (typeof module === "object" && module.exports) module.exports = api; else root.Game = api;
})(typeof self === "object" ? self : this);
