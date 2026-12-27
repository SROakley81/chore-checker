// Turns the sound network's labels into minutes of practice.
// Input: about one call a second with {label: score 0..1} from YAMNet, which knows 521 everyday sounds.
(function (root) {
  const FAMILY = {
    guitar: ["Guitar", "Electric guitar", "Acoustic guitar", "Bass guitar", "Steel guitar, slide guitar", "Tapping (guitar technique)", "Strum", "Plucked string instrument", "Ukulele", "Banjo", "Mandolin"],
    piano: ["Piano", "Electric piano", "Keyboard (musical)", "Harpsichord", "Organ", "Electronic organ"],
    "a string instrument": ["Bowed string instrument", "Violin, fiddle", "Cello", "Double bass", "String section"],
    "a wind instrument": ["Brass instrument", "Trumpet", "Trombone", "French horn", "Flute", "Saxophone", "Clarinet"],
    drums: ["Drum kit", "Drum", "Snare drum", "Bass drum", "Drum machine", "Drum roll"]
  };
  const MUSIC = 0.3;      // "Music" score that counts as music. Talking and household noise stay well below it.
  const PAUSE = 5;        // seconds of quiet between chords that still count as playing
  const WINDOW = 20;      // calls to look back over when deciding which instrument it is
  const top = (s, names) => Math.max(...names.map(n => s[n] || 0));

  // secs: seconds of playing. sure: how many of those also sounded like the right instrument.
  function listener(instrument, start) {
    let secs = start?.secs || 0, sure = start?.sure || 0, gap = 0, playing = false;
    const recent = [], hits = [];
    return {
      push(scores, dt) {
        const music = (scores.Music || 0) >= MUSIC;
        hits.push(music); if (hits.length > 3) hits.shift();
        if (music) { recent.push(Object.fromEntries(Object.entries(FAMILY).map(([k, n]) => [k, top(scores, n)]))); if (recent.length > WINDOW) recent.shift(); }
        const mean = k => recent.reduce((s, r) => s + r[k], 0) / (recent.length || 1);
        const mine = FAMILY[instrument] ? mean(instrument) : 1;
        // Another instrument must be loud and clear before it stops the clock.
        const other = FAMILY[instrument] && recent.length >= 5 && Object.keys(FAMILY).filter(k => k !== instrument).find(k => mean(k) > 0.25 && mean(k) > mine * 2.5);
        const matched = recent.length >= 5 && mine >= 0.04;
        let add = 0;
        if (other) { playing = false; gap = 0; }
        else if (music && (playing || hits.filter(Boolean).length >= 2)) { add = dt + (playing ? gap : 0); playing = true; gap = 0; }
        else if (playing) { gap += dt; if (gap > PAUSE) { playing = false; gap = 0; } }
        secs += add; if (matched) sure += add;
        if (!playing && !music && hits.length === 3 && !hits.includes(true)) recent.length = 0;
        return { secs, sure, playing, matched, other: music && other ? other : null };
      }
    };
  }
  const api = { listener };
  if (typeof module === "object" && module.exports) module.exports = api; else root.Listen = api;
})(typeof self === "object" ? self : this);
