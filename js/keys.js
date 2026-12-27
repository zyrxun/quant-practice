/* The buttons under a code box: arrows to move around, line start and end, indent, undo and redo.
   They work on the Python box and the SQL box. Number and formula boxes get a left and a right button, one on
   each side, to move along the digits. Hold one down to keep going. */
window.CodeKeys = (function () {
  "use strict";
  const { $, esc, icon } = UI;
  const MOVES = [["left", "Left"], ["up", "Up a line"], ["down", "Down a line"], ["right", "Right"]];
  const MORE = [["home", "Start of line", "Start"], ["end", "End of line", "End"], ["in", "Indent", "Indent"], ["out", "Take out one indent", "Outdent"], ["undo", "Undo", "Undo"], ["redo", "Redo", "Redo"]];
  const html = id => `<div class="ckeys" role="toolbar" aria-label="Move around your code" aria-controls="${id}"><span class="pad4">${MOVES.map(([k, t]) => `<button type="button" data-key="${k}" data-for="${id}" title="${t}" aria-label="${t}">${icon(k)}</button>`).join("")}</span><span class="more6">${MORE.map(([k, t, s]) => `<button type="button" data-key="${k}" data-for="${id}" title="${t}">${esc(s)}</button>`).join("")}</span></div>`;

  /* a number box with its two buttons. The keyboard's own arrow keys do the same, so Tab skips these. */
  const side = (id, k, t) => `<button type="button" tabindex="-1" data-key="${k}" data-for="${id}" title="${t}" aria-label="${t}">${icon(k)}</button>`;
  const digits = (id, box, open) => (open === false ? box : `<div class="numbox">${side(id, "left", "Left one place")}${box}${side(id, "right", "Right one place")}</div>`);

  /* the line the cursor is on, and how far along it is */
  const at = (v, p) => { const from = v.lastIndexOf("\n", p - 1) + 1, to = v.indexOf("\n", p); return { from, to: to < 0 ? v.length : to, col: p - from }; };
  let goal = -1;      /* the column to come back to when passing through a short line */
  function put(box, text) { if (!document.execCommand("insertText", false, text)) { box.setRangeText(text, box.selectionStart, box.selectionEnd, "end"); box.dispatchEvent(new Event("input", { bubbles: true })); } }
  /* four spaces in or out, for every line that's selected */
  function indent(box, out) {
    const v = box.value, s = box.selectionStart, n = box.selectionEnd, from = at(v, s).from, to = at(v, n).to, was = v.slice(from, to), now = was.split("\n").map(l => (out ? l.replace(/^ {1,4}/, "") : "    " + l)).join("\n");
    if (now === was) return; const first = now.split("\n")[0].length - was.split("\n")[0].length; box.setSelectionRange(from, to); if (now) put(box, now); else document.execCommand("delete");
    s === n ? box.setSelectionRange(Math.max(from, s + first), Math.max(from, s + first)) : box.setSelectionRange(from, from + now.length);
  }
  function press(box, key) {
    if (!box || box.disabled) return; if (document.activeElement !== box) box.focus({ preventScroll: true });
    const v = box.value, s = box.selectionStart, n = box.selectionEnd, to = p => box.setSelectionRange(p, p); if (key !== "up" && key !== "down") goal = -1;
    if (key === "left") to(s !== n ? s : Math.max(0, s - 1)); else if (key === "right") to(s !== n ? n : Math.min(v.length, n + 1));
    else if (key === "home") { const l = at(v, s), first = l.from + v.slice(l.from, l.to).search(/\S|$/); to(s === first ? l.from : first); } else if (key === "end") to(at(v, n).to);
    else if (key === "up") { const l = at(v, s); if (goal < 0) goal = l.col; if (!l.from) to(0); else { const u = at(v, l.from - 1); to(Math.min(u.from + goal, u.to)); } }
    else if (key === "down") { const l = at(v, n); if (goal < 0) goal = l.col; if (l.to >= v.length) to(v.length); else { const d = at(v, l.to + 1); to(Math.min(d.from + goal, d.to)); } }
    else if (key === "in" || key === "out") indent(box, key === "out"); else if (key === "undo" || key === "redo") document.execCommand(key);
    follow(box); box.dispatchEvent(new Event("cursor"));
  }
  /* keep the cursor in view */
  function follow(box) {
    const c = getComputedStyle(box), h = parseFloat(c.lineHeight) || 24, l = at(box.value, box.selectionEnd), row = box.value.slice(0, l.from).split("\n").length - 1, y = row * h, pad = parseFloat(c.paddingTop);
    if (y < box.scrollTop) box.scrollTop = Math.max(0, y - pad); else if (y + h + pad * 2 > box.scrollTop + box.clientHeight) box.scrollTop = y + h + pad * 2 - box.clientHeight;
    const pen = follow.pen || (follow.pen = document.createElement("canvas").getContext("2d")); pen.font = c.font; const x = l.col * pen.measureText("0").width, w = box.clientWidth - pad * 2;
    if (x < box.scrollLeft) box.scrollLeft = Math.max(0, x - 40); else if (x > box.scrollLeft + w - 12) box.scrollLeft = x - w + 60;
  }
  let hold = 0;
  const stop = () => { clearTimeout(hold); hold = 0; };
  document.addEventListener("pointerdown", e => {
    const b = e.target.closest("[data-key]"); if (!b || e.button) return; e.preventDefault(); const go = () => press($(b.dataset.for), b.dataset.key); go();
    if (/^(left|right|up|down|undo|redo)$/.test(b.dataset.key)) { stop(); const again = () => { if (!b.isConnected) return stop(); go(); hold = setTimeout(again, 55); }; hold = setTimeout(again, 380); }
  });
  ["pointerup", "pointercancel", "blur"].forEach(n => addEventListener(n, stop));
  document.addEventListener("click", e => { const b = e.target.closest("[data-key]"); if (b && e.detail === 0) press($(b.dataset.for), b.dataset.key); });      /* from the keyboard */
  /* the box's own arrow keys and clicks start a new column to aim for */
  document.addEventListener("keydown", e => { if (/^(code|sql)$/.test(e.target.id || "")) goal = -1; });
  return { html, digits, press, row: box => box.value.slice(0, box.selectionEnd).split("\n").length };
})();
