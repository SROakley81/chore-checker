// Turns body positions into counted reps.
// Input: 33 body points per frame from the pose network, as {x, y, visibility} in 0..1 of the frame.
// Each exercise is a two-step cycle ("a" then "b"). A rep counts only when a full "a" is followed by a full "b".
(function (root) {
  const L = { nose: 0, sh: [11, 12], el: [13, 14], wr: [15, 16], hip: [23, 24], kn: [25, 26], an: [27, 28] };
  const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  const mid = (p, q) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, visibility: Math.min(p.visibility, q.visibility) });
  function angle(a, b, c) { // degrees at b
    const t = Math.atan2(a.y - b.y, a.x - b.x) - Math.atan2(c.y - b.y, c.x - b.x);
    const d = Math.abs(t * 180 / Math.PI) % 360;
    return d > 180 ? 360 - d : d;
  }
  const seen = (...ps) => ps.every(p => p.visibility > 0.5);

  // The side of the body the camera sees best.
  function side(p, names) {
    const score = i => names.reduce((s, n) => s + p[L[n][i]].visibility, 0);
    const i = score(0) >= score(1) ? 0 : 1;
    return Object.fromEntries(names.map(n => [n, p[L[n][i]]]));
  }

  // Each reads one frame and returns {pos: "a" | "b" | null, hint}. hint says why nothing can count.
  const READ = {
    jacks(p) {
      const [ls, rs] = L.sh.map(i => p[i]), [lw, rw] = L.wr.map(i => p[i]), [la, ra] = L.an.map(i => p[i]);
      const s = mid(ls, rs), h = mid(p[23], p[24]), torso = dist(s, h);
      if (!seen(ls, rs, p[23], p[24], la, ra)) return { pos: null, hint: "Step back until your whole body fits" };
      if (h.y - s.y < torso * 0.7) return { pos: null, hint: "Stand up facing the camera" };
      const spread = Math.abs(la.x - ra.x) / torso;
      const up = Math.max(lw.y, rw.y) < s.y - torso * 0.15;
      const down = Math.min(lw.y, rw.y) > s.y + torso * 0.45;
      if (up && spread > 0.55) return { pos: "a" };
      if (down && spread < 0.55) return { pos: "b" };
      return { pos: null };
    },
    pushups(p) {
      const s = side(p, ["sh", "el", "wr", "hip", "an"]);
      if (!seen(s.sh, s.el, s.wr)) return { pos: null, hint: "Turn side-on so your arms and body show" };
      const arm = dist(s.sh, s.el) + dist(s.el, s.wr);
      // Hands at floor level: rules out bending your arms while standing or kneeling up.
      if (s.wr.y < s.an.y - arm * 0.6 || s.wr.y < s.sh.y) return { pos: null, hint: "Get into a plank, hands on the floor" };
      // Facing the camera, elbows hardly seem to bend, so use how far the shoulders drop toward the hands instead.
      const wide = dist(p[11], p[12]);
      if (wide > dist(s.sh, s.hip) * 0.7) {
        const high = (s.wr.y - mid(p[11], p[12]).y) / wide;
        return { pos: high < 0.75 ? "a" : high > 1.1 ? "b" : null, v: high * 100 };
      }
      const e = angle(s.sh, s.el, s.wr);
      return { pos: e < 105 ? "a" : e > 140 ? "b" : null, v: e };
    },
    situps(p) {
      const s = side(p, ["sh", "hip", "kn", "an"]);
      if (!seen(s.sh, s.hip, s.kn)) return { pos: null, hint: "Turn side-on so your shoulders, hips and knees show" };
      const torso = dist(s.sh, s.hip);
      // Hips near the floor: rules out bending over while standing.
      if (s.an.y - s.hip.y > torso * 0.9) return { pos: null, hint: "Lie down with your knees bent" };
      const lift = Math.atan2(s.hip.y - s.sh.y, Math.abs(s.hip.x - s.sh.x)) * 180 / Math.PI;
      return { pos: lift < 25 ? "a" : lift > 45 ? "b" : null, v: lift };
    }
  };

  // Counter for one exercise. push(points, aspect, ms) returns {count, counted, hint, pos}.
  function counter(kind, start) {
    let count = start || 0, armed = false, last = null, since = 0, lastRep = -1e9, sm = null, before = null;
    return {
      get count() { return count; },
      push(pts, aspect, t) {
        if (!pts) { sm = null; last = null; return { count, counted: false, hint: "Nobody in view yet", pos: null }; }
        // Even out jitter, and undo the frame's shape so that angles are true.
        // A slow device looks less often, so the older look counts for less and one look has to be enough.
        const gap = before == null ? 0 : t - before, k = gap > 70 ? 1 - Math.pow(0.4, gap / 67) : 0.6; before = t;
        sm = pts.map((q, i) => {
          const x = q.x * aspect, y = q.y, v = q.visibility == null ? 1 : q.visibility, o = sm && sm[i];
          return o ? { x: o.x + k * (x - o.x), y: o.y + k * (y - o.y), visibility: v } : { x, y, visibility: v };
        });
        const r = READ[kind](sm);
        if (r.pos !== last) { last = r.pos; since = t; }
        let counted = false;
        const held = t - since >= 60 || gap >= 160; // one stray frame is not a position
        if (held && r.pos === "a") armed = true;
        else if (held && r.pos === "b" && armed) {
          armed = false;
          if (t - lastRep > 400) { count++; counted = true; lastRep = t; }
        }
        return { count, counted, hint: r.hint || null, pos: r.pos, v: r.v };
      }
    };
  }
  const api = { counter, POINTS: L };
  if (typeof module === "object" && module.exports) module.exports = api; else root.Reps = api;
})(typeof self === "object" ? self : this);
