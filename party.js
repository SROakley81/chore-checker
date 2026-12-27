// Confetti and sounds. Sounds are made on the spot, so there is nothing to download.
(function (root) {
  let ctx = null, on = true, stopConfetti = null;
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Browsers only allow sound after a tap, so every tap makes sure it is ready.
  function ready() { try { ctx = ctx || new (root.AudioContext || root.webkitAudioContext)(); if (ctx.state !== "running") ctx.resume().catch(() => {}); } catch { ctx = null; } }
  root.addEventListener("pointerdown", ready, true); root.addEventListener("keydown", ready, true);
  function tone(f, at = 0, len = .15, type = "triangle", vol = .22) {
    if (!ctx || !on) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + .02);
  }
  function hiss(at, len, freq, vol, slow) { // filtered noise: a popper, or a crowd when it swells slowly
    if (!ctx || !on) return;
    const n = Math.round(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at;
    s.buffer = b; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = .8;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (slow ? len * .3 : .005)); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    s.connect(f).connect(g).connect(ctx.destination); s.start(t);
  }
  const play = {
    rep: k => tone(440 + 440 * k, 0, .12),
    goal: () => [660, 830, 990].forEach((f, i) => tone(f, .12 + i * .13, .22)),
    chore() { hiss(0, .16, 1800, .5); [988, 1319].forEach((f, i) => tone(f, .1 + i * .09, i ? .5 : .1, "square", .08)); [523, 659, 784].forEach((f, i) => tone(f, .3 + i * .1, .25)); },
    badge() { this.chore(); [784, 988, 1175, 1568].forEach((f, i) => tone(f, .75 + i * .11, .35)); },
    all() { this.chore(); [523, 523, 523, 698, 880, 1047].forEach((f, i) => tone(f, .7 + [0, .13, .26, .39, .58, .77][i], i === 5 ? .9 : .2, "triangle", .26)); hiss(.8, 2.4, 1100, .22, true); hiss(1, .16, 2200, .4); hiss(1.3, .16, 1500, .4); }
  };
  function confetti(host, amount) {
    stopConfetti?.(); if (calm()) return;
    const cv = document.createElement("canvas"), g = cv.getContext("2d"), W = cv.width = innerWidth, H = cv.height = innerHeight;
    cv.className = "confetti"; cv.setAttribute("aria-hidden", "true"); host.append(cv);
    const colors = ["#ffd52e", "#00907c", "#d9482b", "#a9def0", "#d9c8f2", "#f58fb0"], bits = Array.from({ length: amount }, (_, i) => {
      const left = i % 2, a = (left ? -60 : -120) * Math.PI / 180 + (Math.random() - .5) * .9, v = (.55 + Math.random() * .75) * Math.min(H, 900) * 1.5;
      return { x: left ? 0 : W, y: H * .75, vx: Math.cos(a) * v * Math.min(1, W / 700), vy: Math.sin(a) * v, s: 6 + Math.random() * 8, r: Math.random() * 6, w: (Math.random() - .5) * 12, c: colors[i % 6], round: i % 5 === 0 };
    });
    let last = performance.now(), age = 0, live = true;
    stopConfetti = () => { live = false; cv.remove(); };
    const step = now => {
      if (!live) return;
      const dt = Math.min(.04, (now - last) / 1000); last = now; age += dt; g.clearRect(0, 0, W, H);
      for (const b of bits) {
        b.vy += 900 * dt; b.vx *= 1 - .9 * dt; if (b.vy > 260) b.vy = 260; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.w * dt;
        g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.globalAlpha = Math.max(0, Math.min(1, (4 - age) * 1.5)); g.fillStyle = b.c;
        if (b.round) { g.beginPath(); g.arc(0, 0, b.s / 2, 0, 7); g.fill(); } else g.fillRect(-b.s / 2, -b.s * .3 * Math.cos(b.r * 2), b.s, b.s * .6 * Math.cos(b.r * 2));
        g.restore();
      }
      if (age < 4) requestAnimationFrame(step); else stopConfetti();
    };
    requestAnimationFrame(step);
  }
  root.Party = { play, confetti, ready, get on() { return on; }, set on(v) { on = v; } };
})(self);
