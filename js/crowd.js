/* The crowd at the end of a rock clash: four dealers, head to toe, who cheer for whichever rock wins.
   They're one picture, img/cheer.png: a row for each of them and a column for each pose (arms up, crouch, one fist up). A cheer is a crouch, a jump with
   the arms up and a landing, and the top half sways as it goes. The picture only loads when a clash starts, and if it can't, the ending goes on without them. */
window.Crowd = (function () {
  "use strict";
  const CW = 104, CH = 200, FEET = 197, MID = 52, WAIST = 96, UP = 0, LOW = 1, FIST = 2, WHO = ["reika", "homura", "shion", "kiara"], FILE = "img/cheer.png";
  let pic = null, ok = false;
  function ready() {
    if (pic) return; pic = new Image(); pic.onload = () => { ok = true; };
    /* inside Claude a picture has to arrive as data first. Opened straight from a folder, only the plain way works */
    fetch(FILE).then(r => { if (!r.ok) throw new Error(FILE); return r.blob(); }).then(b => { pic.src = URL.createObjectURL(b); }).catch(() => { pic.src = FILE; });
  }

  /* where a dealer is in their cheer. t is the time, k which one they are (so they aren't all in step), high how excited they are (1 is normal).
     lift is how far off the ground, as a share of their height */
  function cheer(t, k, high) {
    const T = .88, x = t / T + k * .31, n = Math.floor(x), q = x - n, sway = Math.sin((t / T + k * .31) * Math.PI) * 3.4;
    if (q < .26) { const f = Math.sin(q / .26 * Math.PI); return { pose: LOW, lift: 0, tall: 1 - .055 * f * high, sway: sway * .5, n }; }
    if (q < .84) { const f = (q - .26) / .58; return { pose: (n + k) % 3 === 2 ? FIST : UP, lift: 4 * f * (1 - f) * .085 * high, tall: 1 + .05 * (1 - f) * high, sway: sway + Math.sin(t * 17 + k) * 1.3, n }; }
    const f = Math.sin((q - .84) / .16 * Math.PI); return { pose: LOW, lift: 0, tall: 1 - .075 * f * high, sway: sway * .5, n };
  }
  const still = k => ({ pose: k % 2 ? FIST : UP, lift: 0, tall: 1, sway: 0, n: 0 });

  /* one dealer with their feet at x, y, and h from head to toe. The top half is drawn in slices, each a bit further over than the one below, so it bends */
  function draw(c, who, p, x, y, h, flip) {
    if (!ok) return; const z = h / FEET, sx = p.pose * CW, sy = who * CH, up = p.lift * h; c.save(); c.imageSmoothingEnabled = false; c.translate(x, y - up); c.scale((flip ? -1 : 1) * z * (2 - p.tall), z * p.tall);
    c.drawImage(pic, sx, sy + WAIST, CW, CH - WAIST, -MID, WAIST - FEET, CW, CH - WAIST);
    for (let v = 0; v < WAIST; v += 6) { const f = (WAIST - v) / WAIST; c.drawImage(pic, sx, sy + v, CW, 6, -MID + p.sway * f * f, v - FEET, CW, 6.2); } c.restore();
  }

  /* little pixel hearts and stars that float up from them */
  const ART = { heart: ["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"], star: ["0001000", "0001000", "1111111", "0111110", "0111110", "1100011"] }, kept = {};
  function gift(k, col) {
    const id = k + col; if (kept[id]) return kept[id]; const s = document.createElement("canvas"); s.width = 9; s.height = 8; const g = s.getContext("2d"), on = (x, y) => (ART[k][y] || "")[x] === "1";
    for (let y = -1; y < 7; y++) for (let x = -1; x < 8; x++) { const near = on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1); if (!on(x, y) && !near) continue; g.fillStyle = on(x, y) ? (k === "heart" && y === 1 && x === 1 ? "#fff" : col) : "#2b0d26"; g.fillRect(x + 1, y + 1, 1, 1); } return kept[id] = s;
  }
  /* what they shout, in a bubble whose tail points at x, y. a is how far it has popped up (0 to 1) */
  function bubble(c, words, x, y, size, a, lo, hi) {
    c.save(); c.font = `900 ${size}px Nunito, "Avenir Next", system-ui, sans-serif`; const w = c.measureText(words).width + size * 1.3, h = size * 1.75, bx = Math.max(lo + w / 2, Math.min(hi - w / 2, x)); c.translate(x, y); c.scale(a, a); c.translate(-x, -y);
    const box = (d, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(bx - w / 2 - d, y - size * .7 - h - d + 4); [[bx - w / 2 - d, y - size * .7 + d - 4], [bx - w / 2 - d + 4, y - size * .7 + d], [x - size * .32 - d, y - size * .7 + d], [x, y + d * 1.6], [x + size * .32 + d, y - size * .7 + d], [bx + w / 2 + d - 4, y - size * .7 + d], [bx + w / 2 + d, y - size * .7 + d - 4], [bx + w / 2 + d, y - size * .7 - h - d + 4], [bx + w / 2 + d - 4, y - size * .7 - h - d], [bx - w / 2 - d + 4, y - size * .7 - h - d]].forEach(q => c.lineTo(...q)); c.fill(); };
    box(3, "#2b0d26"); box(0, "#fff"); c.fillStyle = "#2b0d26"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(words, bx, y - size * .7 - h / 2 + 1); c.restore();
  }
  return { ready, cheer, still, draw, gift, bubble, WHO, get ok() { return ok; } };
})();
