// A keyboard inside the app. On older iPads the system one doesn't always come up in a Home Screen app.
// Fields keep the real focus and cursor, so a keyboard connected to the iPad still works as well.
(function () {
  const LETTERS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"], SYMBOLS = ["1234567890", "-/:;()$&@\"", "%#+=*_"];
  const css = document.createElement("style");
  css.textContent = `#kb{position:fixed;left:0;right:0;bottom:0;z-index:20;background:var(--panel);border-top:1px solid var(--line);padding:8px max(8px,env(safe-area-inset-left)) calc(8px + env(safe-area-inset-bottom));display:grid;gap:8px;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:none}
#kb .keys{display:flex;gap:7px;justify-content:center;width:100%;max-width:900px;margin:auto}
#kb button{flex:1 1 0;min-width:0;min-height:54px;padding:0 4px;font-size:23px;font-weight:400;border-radius:10px;background:var(--bg);color:var(--ink);box-shadow:0 1px 2px #0005;touch-action:none}
#kb button.w{flex-grow:1.6;font-size:17px;font-weight:700}#kb button.space{flex-grow:5;font-size:17px}#kb button.go{flex-grow:1.8;font-size:17px;font-weight:700;background:var(--teal);color:var(--onteal)}
#kb button.on{background:var(--ink);color:var(--bg)}#kb button.down{opacity:.55}
#kb.pad .keys{max-width:420px}#kb.pad button{font-size:26px}#kb.pad button.go,#kb.pad button.w{flex-grow:1;font-size:19px}
dialog.kb{margin-top:8px;margin-bottom:auto;height:-webkit-fit-content;height:fit-content;max-height:calc(100vh - var(--kb) - 16px)}
@media(max-width:600px){#kb .keys{gap:4px}#kb button{min-height:46px;font-size:20px}}`;
  document.head.append(css);

  let box = null, field = null, shift = false, symbols = false, held = 0, finger = false;
  const wants = t => t && t.matches && t.matches("textarea,input[type=text],input[type=number]") && !t.readOnly && !t.disabled;
  const numeric = f => f.dataset.keys === "number" || f.inputMode === "numeric" || f.inputMode === "decimal" || f.type === "number";
  // Tells the system not to bring up its own keyboard, and remembers which of ours fits.
  function ready(f) {
    if (f.dataset.keys) return;
    f.dataset.keys = numeric(f) ? "number" : "text";
    f.dataset.point = f.inputMode === "decimal" ? "1" : "";
    if (f.type === "number") f.type = "text"; // number fields don't say where the cursor is
    f.inputMode = "none";
  }
  function type(text) {
    const a = field.selectionStart, b = field.selectionEnd;
    if (field.maxLength > 0 && field.value.length - (b - a) + text.length > field.maxLength) return;
    field.setRangeText(text, a, b, "end"); changed();
  }
  function erase() {
    const a = field.selectionStart, b = field.selectionEnd;
    if (a !== b) field.setRangeText("", a, b, "end"); else if (a) { const n = [...field.value.slice(0, a)].pop().length; field.setRangeText("", a - n, a, "end"); } else return;
    changed();
  }
  function changed() { field.dispatchEvent(new Event("input", { bubbles: true })); if (field.dataset.keys === "text") capital(); }
  // A capital at the start of a field, a line or a sentence.
  function capital() { const s = /(^|\n|[.!?] )$/.test(field.value.slice(0, field.selectionStart)); if (s !== shift) { shift = s; if (!symbols) draw(); } }
  function press(k) {
    if (!field || !field.isConnected) return hide();
    if (document.activeElement !== field) field.focus();
    if (k === "del") erase();
    else if (k === "shift") { shift = !shift; draw(); }
    else if (k === "symbols") { symbols = !symbols; draw(); }
    else if (k === "enter") type("\n");
    else if (k === "done") { const go = field.id === "pin" && document.getElementById("pinGo"), f = field; if (go) go.click(); else { hide(); f.blur(); } }
    else { type(k); if (shift && k !== " ") { shift = false; draw(); } }
  }
  function key(k, label, cls, name) {
    const b = document.createElement("button"); b.type = "button"; b.tabIndex = -1; b.textContent = label || k; b.className = cls || ""; b.dataset.k = k; if (name) b.setAttribute("aria-label", name);
    return b;
  }
  function draw() {
    const row = (...keys) => { const r = document.createElement("div"); r.className = "keys"; r.append(...keys); return r; };
    box.className = field.dataset.keys === "number" ? "pad" : "";
    if (box.className) {
      box.replaceChildren(...["123", "456", "789"].map(l => row(...[...l].map(c => key(c)))),
        row(field.dataset.point ? key(".", ".", "", "Point") : key("del", "⌫", "w", "Delete"), key("0"), ...(field.dataset.point ? [key("del", "⌫", "w", "Delete")] : []), key("done", field.id === "pin" ? "OK" : "Done", "go")));
    } else {
      const [a, b, c] = (symbols ? SYMBOLS : LETTERS).map(l => [...l].map(x => key(shift && !symbols ? x.toUpperCase() : x)));
      box.replaceChildren(row(...a), row(...b), row(...(symbols ? [] : [key("shift", "⇧", "w" + (shift ? " on" : ""), "Capital letter")]), ...c, key("del", "⌫", "w", "Delete")),
        row(key("symbols", symbols ? "ABC" : "123", "w"), key(","), key("'", "’", "", "Apostrophe"), key(" ", "space", "space"), key("."), key(symbols ? "!" : "?"), ...(field.tagName === "TEXTAREA" ? [key("enter", "New line", "w")] : []), key("done", "Done", "go")));
    }
  }
  function show(f) {
    if (!navigator.maxTouchPoints) return; // a computer has its own keyboard
    ready(f);
    if (field === f && box.isConnected) return;
    const home = f.closest("dialog") || document.body;
    if (field) field.closest("dialog")?.classList.remove("kb");
    field = f; symbols = false; shift = f.dataset.keys === "text" && /(^|\n|[.!?] )$/.test(f.value.slice(0, f.selectionStart));
    draw(); home.append(box);
    if (home !== document.body) { home.style.setProperty("--kb", box.offsetHeight + "px"); home.classList.add("kb"); }
    f.scrollIntoView({ block: "center" });
  }
  function hide() {
    clearInterval(held);
    if (!field) return;
    field = null; box.remove(); document.querySelectorAll("dialog.kb").forEach(d => d.classList.remove("kb"));
  }

  // Putting the keyboard away moves the page, so it waits until the finger is up. Otherwise the button it was on would miss the tap.
  function leave() {
    if (finger) { setTimeout(leave, 60); return; }
    setTimeout(() => { if (field && document.activeElement !== field) hide(); }, 60);
  }

  box = document.createElement("div"); box.id = "kb"; box.setAttribute("role", "group"); box.setAttribute("aria-label", "Keyboard");
  // Acting when the finger lands keeps the field focused, and cancelling the rest stops a second press.
  box.addEventListener("pointerdown", e => {
    e.preventDefault(); const b = e.target.closest("button"); if (!b) return;
    const k = b.dataset.k; b.classList.add("down"); setTimeout(() => b.classList.remove("down"), 120); clearInterval(held);
    if (k === "done") return; // on lifting the finger, so that nothing underneath gets the tap
    press(k);
    if (k === "del") { const from = Date.now(); held = setInterval(() => { if (Date.now() - from > 450) press("del"); }, 90); }
  });
  for (const t of ["pointerup", "pointercancel", "pointerleave"]) box.addEventListener(t, () => clearInterval(held));
  for (const t of ["mousedown", "touchstart"]) box.addEventListener(t, e => e.preventDefault(), { passive: false });
  box.addEventListener("pointerup", e => { const b = e.target.closest("button"); if (b && b.dataset.k === "done") { const f = field; setTimeout(() => { if (f === field) press("done"); }, 60); } });
  box.addEventListener("click", e => { e.stopPropagation(); if (!e.detail && e.target.dataset.k) press(e.target.dataset.k); }); // VoiceOver and the like

  // Fields are made ready as they appear, before anyone touches them.
  const all = () => document.querySelectorAll("input,textarea").forEach(f => { if (wants(f)) ready(f); });
  if (navigator.maxTouchPoints) { all(); new MutationObserver(all).observe(document.getElementById("form"), { childList: true, subtree: true }); }
  const before = e => { if (navigator.maxTouchPoints && wants(e.target)) ready(e.target); };
  document.addEventListener("touchstart", before, { capture: true, passive: true }); document.addEventListener("pointerdown", before, true);
  document.addEventListener("focusin", e => { if (wants(e.target)) show(e.target); else if (!box.contains(e.target)) leave(); });
  document.addEventListener("pointerdown", () => { finger = true; }, true);
  for (const t of ["pointerup", "pointercancel"]) document.addEventListener(t, () => { finger = false; }, true);
  document.addEventListener("click", e => { if (wants(e.target)) show(e.target); else setTimeout(() => { if (field && !field.isConnected) hide(); }); });
  document.addEventListener("close", hide, true);
})();
