/* The moving pictures for a rock clash (the rules are in clash.js).
   scene() is the strip above the questions: two mountains, a rock on each, rolling down towards one another. The faster a rock goes, the quicker the
   hill rushes past it, the bigger it gets and the harder it burns.
   smash() is the ending: they meet at the bottom, push, and the stronger one breaks the other.
   Everything is drawn on a canvas. With less movement switched on, on the device or in the app, both are still pictures, unless the movement has been
   turned on for this game alone (prefs.move: 1 on, 0 off, nothing means go by the device). */
window.Roll = (function () {
  "use strict";
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), mix = (a, b, t) => a + (b - a) * t, lim = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => t * t * (3 - 2 * t), calm = () => { const p = Store.get("prefs"); return p.move === undefined ? UI.still() || !!p.still : !p.move; };
  /* how sharp the picture is. A computer that can't keep up gets a softer one, so it still moves smoothly. A phone saving its battery draws exactly 30
     times a second however little there is to do, so that doesn't count as slow */
  function pace() { let fine = 2, slow = 0, n = 0, lo = 1, hi = 0; return { get fine() { return fine; }, see(gone) { if (gone > .4 || fine < .8) return; gone = Math.min(.05, gone); slow = slow ? slow * .92 + gone * .08 : gone; lo = Math.min(lo, gone); hi = Math.max(hi, gone); if (++n < 30) return; const saver = lo > .029 && hi < .038; if (slow > .026 && !saver) { fine = fine > 1 ? 1 : .75; slow = 0; } n = hi = 0; lo = 1; } }; }
  const PACE = { roll: pace(), end: pace() };
  const AWAY = 20;   // km/h, for a rock whose owner has left
  const FONT = `Nunito, "Avenir Next", system-ui, sans-serif`, pen = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  /* a colour part of the way along a list of them */
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hue = (l, t) => { const x = lim(t, 0, 1) * (l.length - 1), i = Math.min(l.length - 2, Math.floor(x)), a = rgb(l[i]), b = rgb(l[i + 1]); return `rgb(${a.map((v, j) => Math.round(mix(v, b[j], x - i))).join(",")})`; };
  const SKY = ["#7cc3ee", "#ffc46b", "#5a1a3c"], LOW = ["#e4f5ff", "#fff0c9", "#ff7a3d"], FAR = ["#a5c3dc", "#cf9f78", "#4a1c34"], TOP = ["#ffffff", "#9bd676", "#e8965a"], EARTH = ["#c4d9ea", "#5f9f4c", "#8c3f2a"], HAZE = ["255,255,255", "255,240,205", "255,150,80"];

  /* ---------- Pebble as a picture to draw with. k is how it's dressed (wear.js). Its middle is at MX, MY in a square BOX across, and the stone is RAD from
     middle to edge. o: bare (no hat), hat (only the hat), crown ---------- */
  const BOX = 340, MX = 170, MY = 237, RAD = 82, kept = new Map(); let loads = 0;
  function sprite(k, mood, px, o) {
    o = o || {}; const id = [k, mood, px, Object.keys(o)].join(); const had = kept.get(id); if (had) { if (kept.size > 60) { kept.delete(id); kept.set(id, had); } return had; } if (kept.size > 110) kept.delete(kept.keys().next().value);      /* the one that hasn't been used for longest goes first */
    const w = Wear.read(k), look = o.bare || o.crown ? Object.assign({}, w.look, { hat: "" }) : w.look, W = Wear.layers({ hat: w.look.hat, coat: "", more: [] });
    const body = o.hat ? W.under + W.over : Pebble.draw(mood, { rock: w.rock, look, free: 1, prop: o.crown ? "crown" : "" }).replace(/^<svg[^>]*>|<\/svg>$/g, "").replace(/<ellipse[^>]*class="sh"\/>/, "");
    const s = { c: pen(px, px), hots: {}, hat: !!w.look.hat, ok: false }, im = new Image(); kept.set(id, s);
    im.onload = () => { s.c.getContext("2d").drawImage(im, 0, 0, px, px); s.ok = true; loads++; };
    im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="-60 -100 ${BOX} ${BOX}">${body}</svg>`); return s;
  }
  /* the same rock lit up by its own fire. k is which colour, 0 to 3 */
  function lit(s, k) {
    if (s.hots[k]) return s.hots[k]; const px = s.c.width, p = s.hots[k] = pen(px, px), h = p.getContext("2d"), z = px / BOX, g = h.createRadialGradient(MX * z, MY * z, RAD * .25 * z, MX * z, MY * z, RAD * 1.1 * z);
    h.drawImage(s.c, 0, 0); h.globalCompositeOperation = "source-atop"; [[0, 3, .3], [.6, 2, .62], [1, 1, .95]].forEach(([at, i, a]) => g.addColorStop(at, tint(k, i, a))); h.fillStyle = g; h.fillRect(0, 0, px, px); return p;
  }
  /* a rock with its middle at x, y. squash flattens it against the slope it's on, which is at angle on */
  function rock(c, s, x, y, r, ang, heat, o) {
    o = o || {}; const z = r / RAD; c.save(); c.translate(x, y); if (o.squash) { c.rotate(o.on || 0); c.scale(1 + o.squash, 1 - o.squash); c.rotate(-(o.on || 0)); } if (o.flip) c.scale(-1, 1); c.rotate(o.flip ? -ang : ang); if (o.wide) c.scale(o.wide, 2 - o.wide); if (o.a !== undefined) c.globalAlpha = o.a;
    if (!s.ok) { c.fillStyle = "#aab6c3"; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); } else { c.drawImage(o.pic || s.c, -MX * z, -MY * z, BOX * z, BOX * z); if (heat > .02 && !o.pic) { c.globalAlpha *= lim(heat * .95, 0, .6); c.drawImage(lit(s, Math.round(lim(o.tone || 0, 0, 3))), -MX * z, -MY * z, BOX * z, BOX * z); } } c.restore();
  }
  function glow(c, x, y, r, heat, tone) { if (heat < .04) return; const k = tone || 0, g = c.createRadialGradient(x, y, r * .5, x, y, r * 2.8); g.addColorStop(0, tint(k, 2, lim(.8 * heat, 0, 1))); g.addColorStop(.42, tint(k, 1, lim(.42 * heat, 0, 1))); g.addColorStop(1, tint(k, 0, 0)); c.fillStyle = g; c.fillRect(x - r * 2.8, y - r * 2.8, r * 5.6, r * 5.6); }

  /* ---------- fire. It changes colour as a rock heats up: orange, yellow, blue, then white-hot. A tone is where it is between them, 0 to 3 ---------- */
  const STEPS = [.1, .38, .53, .68], FLAME = [["#c4301a", "#ff6a1f", "#ffb236", "#ffeeb0"], ["#ee7a08", "#ffb514", "#ffe049", "#fffbd2"], ["#1636cf", "#1f7bff", "#4fcdff", "#e6fbff"], ["#8450ff", "#cdb2ff", "#f6f1ff", "#ffffff"]], SHOUT = ["On fire!", "Golden fire!", "Blue fire!", "White-hot!"];
  const stage = heat => STEPS.filter(x => heat >= x).length, toneOf = heat => Math.max(0, stage(heat) - 1), inks = new Map();
  function tint(tone, i, a) {
    const k = Math.round(tone * 8) / 8, id = k + "," + i; let v = inks.get(id); if (!v) { const lo = Math.floor(k), hi = Math.min(3, lo + 1), x = rgb(FLAME[lo][i]), y = rgb(FLAME[hi][i]); inks.set(id, v = x.map((n, j) => Math.round(mix(n, y[j], k - lo))).join(",")); } return a === undefined ? `rgb(${v})` : `rgba(${v},${a})`;
  }
  /* the flames round a rock, blown back from the way it's going (ang). flare above 1 is a burst, below 1 is nearly out */
  function blaze(c, x, y, r, ang, heat, tone, t, flare) {
    if (heat < STEPS[0]) return; const q = lim((heat - .05) / .75, 0, 1), len = r * (1.25 + 2.5 * q) * (flare || 1), a0 = c.globalAlpha; c.save(); c.translate(x, y); c.rotate(ang);
    [[1.2, 1, 7], [1.08, .8, 6], [.9, .58, 5], [.62, .4, 4]].forEach(([w, l, n], k) => {
      const E = r * w; c.fillStyle = tint(tone, k); c.globalAlpha = a0 * (k ? 1 : .8); c.beginPath(); c.arc(0, 0, E, -Math.PI / 2, Math.PI / 2); let ya = E;
      for (let i = 0; i < n; i++) {
        const b = 1 - 2 * (i + 1) / n, m = 1 - (2 * i + 1) / n, wob = Math.sin(t * 15 + i * 2.1 + k * 1.3) + .6 * Math.sin(t * 27 + i * 4.3 + k * 2.1), L = E * .5 + len * l * (1 - .6 * m * m) * (.84 + .17 * wob), ty = E * m * .5 + r * .1 * Math.sin(t * 10 + i * 2.6 + k), end = i === n - 1, yb = end ? -E : E * b * .9, xb = end ? 0 : -(E * .42 + L * .2);
        c.quadraticCurveTo(-L * .42, ya * 1.04, -L, ty); c.quadraticCurveTo(-L * .42, yb + (ty - yb) * .12, xb, yb); ya = yb;
      } c.closePath(); c.fill();
    }); c.restore();
  }

  /* ---------- bits that fly: fire, dust, sparks and chips ---------- */
  function bits() {
    let l = [];
    return {
      get n() { return l.length; }, clear() { l = []; }, add(k, x, y, vx, vy, r, life, o) { if (l.length < 520) l.push(Object.assign({ k, x, y, vx, vy, r, life, t: 0, g: 0, a: rnd(0, TAU), w: rnd(-8, 8) }, o)); },
      step(dt, floor) { l = l.filter(p => { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; if (floor && p.g && p.vy > 0) { const y = floor(p.x); if (p.y > y) { p.y = y; p.vy *= -.35; p.vx *= .6; p.w *= .5; } } return p.t < p.life; }); },
      draw(c, k) {
        for (const p of l) {
          if (k && p.k !== k) continue; const q = p.t / p.life;
          if (p.k === "fire") { c.globalAlpha = q > .7 ? (1 - q) / .3 : 1; c.fillStyle = tint(p.tone || 0, 3 - Math.min(3, Math.floor(q * 4.4))); c.beginPath(); c.arc(p.x, p.y, Math.max(.5, p.r * (1 - q * .75)), 0, TAU); c.fill(); }
          else if (p.k === "dust") { c.globalAlpha = (1 - q) * .75; c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.r * (.6 + q * 1.3), 0, TAU); c.fill(); }
          else if (p.k === "gift") { const s = p.r * (q < .12 ? q / .12 : 1); c.globalAlpha = lim((1 - q) * 3, 0, 1); c.imageSmoothingEnabled = false; c.drawImage(p.pic, p.x + Math.sin(p.t * 3 + p.a) * p.r * 2 - s * 4.5, p.y - s * 4, s * 9, s * 8); c.imageSmoothingEnabled = true; }
          else if (p.k === "spark") { c.globalAlpha = 1 - q * q; c.strokeStyle = p.tone === undefined ? (q < .4 ? "#fff6cf" : "#ffb63c") : tint(p.tone, q < .4 ? 3 : 2); c.lineWidth = p.r; c.lineCap = "round"; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); c.stroke(); }
          else { c.globalAlpha = q > .8 ? (1 - q) / .2 : 1; c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillStyle = p.c; c.beginPath(); c.moveTo(-p.r, p.r * .5); c.lineTo(-p.r * .3, -p.r * .8); c.lineTo(p.r, -p.r * .2); c.lineTo(p.r * .5, p.r * .8); c.fill(); c.restore(); }
        } c.globalAlpha = 1;
      }
    };
  }

  /* ---------- lightning and small fires, for the roll and the ending ---------- */
  /* a jagged line from one place to another. k is how far it strays */
  function zap(x0, y0, x1, y1, k) { let l = [[x0, y0], [x1, y1]]; for (let d = k * Math.hypot(x1 - x0, y1 - y0), n = 0; n < 4; n++, d /= 2) { const o = [l[0]]; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i]; o.push([(a[0] + b[0]) / 2 + rnd(-d, d), (a[1] + b[1]) / 2 + rnd(-d, d)], b); } l = o; } return l; }
  function bolt(c, l, w, col, a) { const a0 = c.globalAlpha; c.lineCap = c.lineJoin = "round"; c.beginPath(); l.forEach((p, i) => c[i ? "lineTo" : "moveTo"](p[0], p[1])); [[w * 4, col, .3], [w * 1.7, col, .8], [w * .7, "#fff", 1]].forEach(([k, v, b]) => { c.globalAlpha = a0 * a * b; c.lineWidth = k; c.strokeStyle = v; c.stroke(); }); c.globalAlpha = a0; }
  /* one tongue of a small fire standing at x, y. It leans over by lean */
  function tongue(c, x, y, w, h, lean, tone) { [[1, 1], [.62, 2], [.32, 3]].forEach(([k, i]) => { const v = w * k, u = h * k, l = lean * k; c.fillStyle = tint(tone, i); c.beginPath(); c.moveTo(x - v, y); c.bezierCurveTo(x - v * 1.15, y - u * .42, x - v * .1 + l, y - u * .5, x + l, y - u); c.bezierCurveTo(x + v * .35 + l, y - u * .55, x + v * 1.2, y - u * .4, x + v, y); c.fill(); }); }

  /* ---------- things growing on the hill ---------- */
  function pine(c, h, leaf, snow) { c.fillStyle = "#6b4a33"; c.fillRect(-h * .04, -h * .2, h * .08, h * .22); [[.12, .3, .5], [.36, .24, .4], [.6, .17, .4]].forEach(([y, w, t], i) => { c.fillStyle = leaf; c.beginPath(); c.moveTo(-h * w, -h * y); c.lineTo(0, -h * (y + t)); c.lineTo(h * w, -h * y); c.fill(); if (snow) { c.fillStyle = "#fff"; c.beginPath(); c.moveTo(-h * w * .5, -h * (y + t * .5)); c.lineTo(0, -h * (y + t)); c.lineTo(h * w * .5, -h * (y + t * .5)); c.lineTo(h * w * .16, -h * (y + t * .38)); c.lineTo(-h * w * .14, -h * (y + t * .52)); c.fill(); } }); }
  function lump(c, h, a, b) { c.fillStyle = a; c.beginPath(); c.moveTo(-h * .5, 2); c.lineTo(-h * .4, -h * .3); c.lineTo(-h * .08, -h * .52); c.lineTo(h * .3, -h * .38); c.lineTo(h * .5, 2); c.fill(); c.fillStyle = b; c.beginPath(); c.moveTo(-h * .4, -h * .3); c.lineTo(-h * .08, -h * .52); c.lineTo(h * .3, -h * .38); c.lineTo(0, -h * .28); c.fill(); }
  function snag(c, h) { c.strokeStyle = "#4b2620"; c.lineCap = "round"; c.lineWidth = Math.max(2, h * .07); c.beginPath(); c.moveTo(0, 2); c.lineTo(h * .03, -h * .82); c.moveTo(h * .01, -h * .4); c.lineTo(-h * .24, -h * .68); c.moveTo(h * .02, -h * .52); c.lineTo(h * .24, -h * .78); c.stroke(); }
  function spire(c, h) { c.fillStyle = "#a9512f"; c.beginPath(); c.moveTo(-h * .26, 3); c.lineTo(-h * .16, -h * .7); c.lineTo(h * .02, -h); c.lineTo(h * .16, -h * .66); c.lineTo(h * .24, 3); c.fill(); c.fillStyle = "#d9743f"; c.beginPath(); c.moveTo(-h * .16, -h * .7); c.lineTo(h * .02, -h); c.lineTo(0, 3); c.lineTo(-h * .2, 3); c.fill(); }
  /* a kicker: a bank of earth that curls up at the end. It's drawn along the slope */
  function ramp(c, h) { const top = () => { c.moveTo(-h * 2.2, 4); c.quadraticCurveTo(-h * .3, h * .02, h * .5, -h * .72); }; c.fillStyle = "#7a4c38"; c.beginPath(); top(); c.lineTo(h * .78, 5); c.fill(); c.fillStyle = "#5a3329"; c.beginPath(); c.moveTo(h * .5, -h * .72); c.lineTo(h * .78, 5); c.lineTo(h * .2, 5); c.fill(); c.strokeStyle = "#ffe0a3"; c.lineWidth = Math.max(2.5, h * .13); c.lineCap = "round"; c.beginPath(); top(); c.stroke(); }
  const grow = (c, it) => { const h = it.h; if (it.k === "ramp") return ramp(c, h); it.k === "snowpine" ? pine(c, h, "#4f8a83", 1) : it.k === "pine" ? pine(c, h, "#3f7f45") : it.k === "drift" ? lump(c, h * .8, "#dbe9f4", "#fff") : it.k === "stone" ? lump(c, h * .6, "#8f9aa5", "#b9c4ce") : it.k === "bush" ? lump(c, h * .6, "#4c8a3f", "#79b85c") : it.k === "snag" ? snag(c, h) : it.k === "spire" ? spire(c, h) : lump(c, h * .6, "#7a3424", "#c56a42"); };
  const PLANTS = [["snowpine", "snowpine", "drift"], ["pine", "pine", "bush", "stone"], ["snag", "spire", "ember", "spire"]], plant = (p, front) => { const l = PLANTS[p < .3 ? 0 : p < .66 ? 1 : 2]; return front ? l[l.length - 1] : l[Math.floor(Math.random() * l.length)]; };

  /* ---------- the strip above the questions. state() says how things stand: { left, total } in seconds, me and foe as { n name, k look, kmh, heat 0 to 1, off } ---------- */
  function scene(state) {
    const el = document.createElement("div"); el.className = "roll"; Crowd.ready();
    el.innerHTML = `<canvas aria-hidden="true"></canvas><div class="rhud"><p class="rside me"><b></b><span><i></i> km/h</span></p><p class="rclock" role="timer"></p><p class="rside foe"><b></b><span aria-hidden="true"><i>??</i> km/h</span><span class="sr">Speed hidden</span></p></div><p class="rbig" aria-hidden="true"></p>`;
    const cv = el.querySelector("canvas"), c = cv.getContext("2d"), put = (s, t) => { const e = el.querySelector(s); if (e.textContent !== t) { e.textContent = t; return e; } return null; };
    /* a side's heat, tone (colour of fire) and lunge follow the real thing smoothly. surge, slip and land are how much is left of a speed-up, a slow-down and a landing */
    const side = flip => ({ flip, kmh: 0, heat: 0, tone: 0, stage: 0, lunge: 0, ang: 0, off: 0, hop: 0, up: 0, surge: 0, slip: 0, land: 0, items: [], front: [], path: [], next: 0, nextF: 60, nextP: 380, nextR: 900, scars: [], pack: Array.from({ length: 7 }, (_, i) => ({ a: rnd(0, TAU), v: rnd(4.5, 7.5), r: rnd(.13, .27), d: rnd(-.25, .25) })), arcs: [], arcT: 0, grav: 1500, says: [], rings: [], fly: bits(), was: null, t: 0 }), A = side(false), B = side(true);
    let W = 0, H = 0, raf = 0, last = 0, shake = 0, px = 256, clock = 0, drawn = "", bad = 0, punch = 0, meteors = [], nextM = 0, storm = 2, strike = null; const lava = bits();
    const clouds = Array.from({ length: 8 }, (_, i) => ({ k: i % 2 ? 1 : -1, d: i / 8 + rnd(0, .1), y: rnd(.1, .42), s: rnd(.7, 1.25) }));

    function size() { const w = el.clientWidth, h = el.clientHeight, d = Math.min(PACE.roll.fine, devicePixelRatio || 1); if (w === W && h === H && cv.width === Math.round(w * d)) return; W = w; H = h; cv.width = Math.round(w * d); cv.height = Math.round(h * d); c.setTransform(d, 0, 0, d, 0, 0); px = H * d > 300 ? 512 : 384; drawn = ""; }
    const face = (S, x) => sprite(x.k, S.slip > .15 ? "oops" : x.heat > .3 ? "fierce" : "happy", px);

    /* one mountain, drawn as if it were on the left. The other one is the same thing in a mirror. It gives back what's left to draw once the mist is there */
    function half(S, x, p, dt, begun, near) {
      const hw = W / 2, y0 = H * .36, y1 = H * .95, L = Math.hypot(hw, y1 - y0), a = Math.atan2(y1 - y0, hw), R = Math.min(H * .15, hw * .17) * (1 + .42 * S.heat), y = u => y0 + (y1 - y0) * u, still = !dt, fade = (v, k) => Math.max(0, v - dt * k);
      const go = begun ? S.kmh * 3.1 * (1 + S.surge * .9) * (1 - .45 * ease(lim(S.slip, 0, 1))) : 0; S.off += go * dt; S.surge = fade(S.surge, 1.3); S.slip = fade(S.slip, 1.1); S.land = fade(S.land, 5);
      S.lunge += ((S.surge > .3 ? 1 : 0) - (S.slip > .35 ? .7 : 0) - S.lunge) * (1 - Math.exp(-dt * 7));
      const u = mix(.24, .66, Math.pow(p, 1.25)) + .075 * S.lunge + .1 * near, at = u * L; S.ang = begun ? S.ang + go * dt / R * (S.hop > H * .05 ? 1.45 : 1) : still ? 0 : Math.sin(clock * 3.2 + (S.flip ? 1 : 0)) * .13;
      S.up += -S.grav * dt; S.hop += S.up * dt; if (S.hop < 0) { if (S.up < -160) { S.land = Math.min(1, -S.up / 330); puff(S, 7, hue(TOP, p)); if (S.grav < 1500) crash(S, R, go, a, p); } S.grav = 1500; S.hop = 0; S.up = S.up < -160 ? -S.up * .4 : 0; }
      /* it stretches out as it shoots forward, and flattens when it lands */
      const flat = .12 * ease(S.surge) + .2 * S.land, turn = Math.max(0, -Math.cos(S.ang)) * (face(S, x).hat ? .2 : .06) * R, lift = R * .97 * (1 - flat) + S.hop + (begun ? turn : 0), X = hw * u + Math.sin(a) * lift, Y = y(u) - Math.cos(a) * lift;
      S.X = X; S.x = S.flip ? W - X : X; S.y = Y; S.r = R;
      const turned = () => { c.save(); if (S.flip) { c.translate(W, 0); c.scale(-1, 1); } }; turned();
      /* the top of the mountain, until it has gone past */
      const top = at - S.off - R * .7, peak = top > 0, tx = Math.cos(a) * top, ty = y0 + Math.sin(a) * top;
      while (S.next < S.off + L * .4) { if (S.next > 30) S.items.push({ d: S.next, k: plant(p), h: H * rnd(.16, .34) }); S.next += rnd(46, 120); }
      while (S.nextF < (S.off + L * .4) * 1.3) { S.front.push({ d: S.nextF, k: plant(p, 1), h: H * rnd(.12, .2) }); S.nextF += rnd(190, 420); }
      while (S.nextP < S.off + L) { S.path.push({ d: S.nextP, k: p < .3 ? "drift" : p < .66 ? "stone" : "ember", h: H * rnd(.13, .19) }); S.nextP += rnd(560, 1150); }
      while (S.nextR < S.off + L) { S.path.push({ d: S.nextR, k: "ramp", h: H * .19 }); S.nextR += rnd(1500, 2700); }
      const place = (it, k, low) => { const s = at + it.d - S.off * k, v = s / L; if (v > 1.04) return true; if (v < -.25) return false; c.save(); c.globalAlpha = lim((1 - v) * 6, 0, 1); c.translate(Math.cos(a) * s, y0 + Math.sin(a) * s + low); if (it.k === "ramp") c.rotate(a); grow(c, it); c.restore(); return true; };
      S.items = S.items.filter(it => place(it, 1, 3));
      /* the ground, with a pale edge */
      const path = d => { c.beginPath(); c.moveTo(-20, H + 20); if (peak) { c.lineTo(-20, ty + tx * .8 + 20 + d); c.lineTo(tx, ty + d); } else c.lineTo(-20, y0 - 20 * Math.tan(a) + d); c.lineTo(hw + 1, y1 + d); c.lineTo(hw + 1, H + 20); c.fill(); };
      c.fillStyle = hue(TOP, p); path(0); c.fillStyle = hue(EARTH, p); path(H * .05);
      /* marks on the slope that rush past */
      c.strokeStyle = "rgba(255,255,255,.34)"; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); for (let i = 0; i < 9; i++) { const gap = L * 1.3 / 9, s = L * 1.15 - ((S.off + i * gap) % (L * 1.3)), low = H * (.11 + (i % 3) * .09), len = 10 + go * .045; if (peak && s < top + 30) continue; c.moveTo(Math.cos(a) * s, y0 + Math.sin(a) * s + low); c.lineTo(Math.cos(a) * (s + len), y0 + Math.sin(a) * (s + len) + low); } c.stroke();
      /* a hot rock leaves the slope glowing behind it */
      if (S.heat > STEPS[0] && begun) { const s0 = Math.max(peak ? top + R * .7 : -20, at - R * (1.5 + 8 * S.heat)), q = s => [Math.cos(a) * s, y0 + Math.sin(a) * s + H * .012], [ax, ay] = q(s0), [bx, by] = q(at), g = c.createLinearGradient(ax, ay, bx, by); g.addColorStop(0, tint(S.tone, 0, 0)); g.addColorStop(.6, tint(S.tone, 1, .75)); g.addColorStop(1, tint(S.tone, 3, 1)); c.strokeStyle = g; c.lineWidth = H * .028; c.lineCap = "round"; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); }
      /* cracks where it came down hard, and small fires all the way back up the slope */
      c.save(); c.translate(0, y0); c.rotate(a); c.lineCap = "round"; S.scars = S.scars.filter(k => { const s = at + k.d - S.off; if (s < -L * .2 || (k.t += dt) > 7) return false; const f = lim(k.t / .12, 0, 1); [["rgba(40,16,24,.75)", 1], [tint(k.k, 2, lim(1 - k.t / 2.4, 0, 1) * .95), .4]].forEach(([col, w]) => { c.strokeStyle = col; k.l.forEach(l => { c.lineWidth = H * .02 * w; c.beginPath(); l.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](s + x * H * f, y * H * f + 2)); c.stroke(); }); }); return true; });
      if (S.heat > STEPS[0] && begun) { const gap = R * .42, n = 5 + Math.round(15 * S.heat), k0 = Math.floor((S.off - R * .9) / gap); for (let i = n; i >= 0; i--) { const k = k0 - i, s = at + k * gap - S.off, f = 1 - i / (n + 1), wob = Math.sin(clock * 14 + k * 2.3) + .6 * Math.sin(clock * 23 + k * 4.1); if (k < 0 || s < -R || (peak && s < top)) continue; tongue(c, s, 4, R * .24, R * (.16 + .62 * f * (.5 + S.heat)) * (1 + .25 * wob), R * (.1 * wob - .16), S.tone); } } c.restore();
      if (S.hop > 4) { c.save(); c.translate(hw * u, y(u) + 2); c.rotate(a); c.fillStyle = `rgba(20,14,24,${.4 * lim(1 - S.hop / (H * .5), .3, 1)})`; c.beginPath(); c.ellipse(0, 0, R * .8, R * .17, 0, 0, TAU); c.fill(); c.restore(); }
      /* stones in the way: a cold rock knocks them aside, a burning one goes straight through them */
      S.path = S.path.filter(it => {
        const gap = it.d - S.off; if (it.past) return place(it, 1, 2) && gap > -at - 60; if (gap > R * (it.k === "ramp" ? .35 : .85)) return place(it, 1, 2); if (still) return it.k === "ramp";
        if (it.k === "ramp") { it.past = 1; if (go > 60) { const up = H * mix(.13, .24, S.heat); S.grav = 980; S.hop = Math.max(S.hop, 1); S.up = Math.sqrt(2 * S.grav * up); S.surge = Math.max(S.surge, .5); puff(S, 10, hue(TOP, p)); if (!S.flip) Sound.leap(); } return true; } if (S.hop > it.h * .8) { it.past = 1; return true; } const v = go * .5 + 140, col = it.k === "drift" ? ["#ffffff", "#cfe1ef"] : it.k === "stone" ? ["#b9c4ce", "#8f9aa5"] : ["#c56a42", "#7a3424"], sx = X + R * .7, sy = Y + R * .55; if (!S.flip) Sound.thud(S.stage ? .9 : .45);
        if (S.stage) { shake = Math.max(shake, 2.5); for (let i = 0; i < 14; i++) S.fly.add("chip", sx, sy, rnd(-.2, 1.1) * v, -rnd(120, 460), H * rnd(.012, .036), rnd(.5, 1), { g: 1300, c: col[i % 2] }); for (let i = 0; i < 10; i++) S.fly.add("spark", sx, sy, rnd(-.1, 1.3) * v, -rnd(80, 480), rnd(1.5, 3), rnd(.25, .55), { g: 900, tone: S.tone }); }
        else { S.up = Math.max(S.up, 190); for (let i = 0; i < 3; i++) S.fly.add("chip", sx, sy, v * rnd(.7, 1.3), -rnd(220, 380), it.h * rnd(.16, .3), rnd(.7, 1), { g: 1200, c: col[i % 2] }); } return false;
      });
      c.restore(); return () => { turned();
      /* what it kicks up, and loose bits of fire once it's hot */
      const back = -Math.cos(a), rise = -Math.sin(a);
      if (dt) {
        const v = go * .55 + 30; let n = (begun ? 8 + S.kmh * .16 : 0) * dt + S.t; for (; n > 1; n--) S.fly.add("dust", X - Math.sin(a) * R * .8 + rnd(-6, 6), Y + Math.cos(a) * R * .9, back * v + rnd(-30, 30), rise * v - rnd(10, 70), rnd(3, 7) * (H / 220), rnd(.35, .8), { c: hue(TOP, p) }); S.t = n;
        const f = S.heat > STEPS[0] ? (14 + 80 * S.heat) * dt * (1 + S.surge * 2.4) : 0; for (let i = Math.floor(f + Math.random()); i > 0 && f; i--) { const q = rnd(-1, 1), far = R * rnd(.6, 1.4 + 1.6 * S.heat); S.fly.add("fire", X + back * far + Math.sin(a) * q * R * .7, Y + rise * far - Math.cos(a) * q * R * .7 - R * .2, back * v * rnd(.5, 1.1), rise * v * rnd(.5, 1.1) - rnd(20, 90), R * rnd(.1, .26), rnd(.25, .6), { tone: S.tone }); }
        if (S.slip > .35 && Math.random() < dt * 34) S.fly.add("dust", X + back * R * .6, Y + rise * R * .6, back * 90 + rnd(-30, 30), rise * 90 - rnd(30, 90), R * rnd(.2, .36), rnd(.5, .9), { c: "#4b4652" });
        S.fly.step(dt);
      }
      /* speed lines */
      if (dt && S.kmh > 60 && begun) { c.strokeStyle = `rgba(255,255,255,${lim((S.kmh - 60) / 260, 0, .5)})`; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 7; i++) { const s = Math.random() * L * .9, k = rnd(R * 1.5, H * .6), len = rnd(20, 50) + S.kmh * .25, sx = Math.cos(a) * s + Math.sin(a) * k, sy = y0 + Math.sin(a) * s - Math.cos(a) * k; c.moveTo(sx, sy); c.lineTo(sx - Math.cos(a) * len, sy - Math.sin(a) * len); } c.stroke(); }
      const flare = 1 + .5 * ease(S.surge) - .62 * ease(lim(S.slip * 1.5, 0, 1)), O = { flip: S.flip, tone: S.tone, squash: flat, on: a };
      S.fly.draw(c, "dust"); if (begun && !still) follow(S, X, Y, R, a, p, flare); glow(c, X, Y, R, S.heat * (1 + S.surge * .5) * (S.slip > .1 ? .6 : 1), S.tone); if (begun) blaze(c, X, Y, R, a + .14, S.heat, S.tone, clock + (S.flip ? 3 : 0), flare); S.fly.draw(c, "fire");
      const s = face(S, x); if (dt && S.kmh > 90) [2, 1].forEach(i => rock(c, s, X - Math.cos(a) * R * .3 * i, Y - Math.sin(a) * R * .3 * i, R, S.ang - i * .25, S.heat, Object.assign({}, O, { a: .16 })));
      rock(c, s, X, Y, R, S.ang, S.heat, x.off ? Object.assign(O, { a: .55 }) : O); S.fly.draw(c, "spark"); S.fly.draw(c, "chip"); if (begun && !still) force(S, X, Y, R, a, dt, x.last);
      /* a new colour goes off with a bang */
      S.rings = S.rings.filter(k => (k.t += dt || .1) < .55); S.rings.forEach(k => { const f = k.t / .55, e = 1 - (1 - f) * (1 - f); c.fillStyle = tint(k.k, 3, (1 - f) * .55); c.beginPath(); c.arc(X, Y, R * (1.1 + e * 1.3), 0, TAU); c.fill(); c.strokeStyle = tint(k.k, 2, 1 - f); c.lineWidth = R * .34 * (1 - f); c.beginPath(); c.arc(X, Y, R * (1.1 + e * 2.9), 0, TAU); c.stroke(); });
      S.front = S.front.filter(it => place(it, 1.3, H * .16)); c.restore();
      S.says = S.says.filter(m => (m.t += dt || .016) < m.life); S.says.forEach(m => { if (m.t < 0) return; const pop = calm() ? 1 : 1 + .5 * Math.pow(1 - lim(m.t / .16, 0, 1), 2); c.globalAlpha = lim((m.life - m.t) * 4, 0, 1); c.font = `900 ${Math.round(H * (m.hot === undefined ? .13 : .115) * pop)}px ${FONT}`; c.textAlign = "center"; c.lineWidth = 6; c.lineJoin = "round"; c.strokeStyle = "rgba(20,24,34,.85)"; c.fillStyle = m.hot === undefined ? (m.good ? "#ffe27a" : "#ffb3ab") : tint(m.hot, 2); const w = c.measureText(m.w).width / 2 + 10, beside = m.hot !== undefined && W > 520, ty = (beside ? S.y - S.r * .5 : Math.max(H * .3, S.y - S.r * 1.15)) - m.t * H * .1, at = beside ? S.x + (S.flip ? -1 : 1) * (S.r * 1.5 + w) : S.x, mid = x.last ? H * .2 : 44, tx = S.flip ? lim(at, Math.min(W - w, W / 2 + mid + w), W - w) : lim(at, w, Math.max(w, W / 2 - mid - w)); c.strokeText(m.w, tx, ty); c.fillText(m.w, tx, ty); c.globalAlpha = 1; });
      };
    }
    /* what comes down the mountain after it: a tail like a comet's, and more and more loose stones */
    function follow(S, X, Y, R, a, p, flare) {
      c.save(); c.translate(X, Y); c.rotate(a); const n = [0, 2, 4, 6, 7][S.stage]; if (S.heat > STEPS[0]) { const len = R * (3.5 + 7.5 * S.heat) * flare, g = c.createLinearGradient(0, 0, -len, 0); g.addColorStop(0, tint(S.tone, 2, .62)); g.addColorStop(.35, tint(S.tone, 1, .36)); g.addColorStop(1, tint(S.tone, 0, 0)); c.globalCompositeOperation = p > .4 ? "lighter" : "source-over"; c.fillStyle = g; const w = Math.sin(clock * 9) * R * .3; c.beginPath(); c.moveTo(0, -R * 1.25); c.quadraticCurveTo(-len * .4, -R * 1.1 + w, -len, -R * .1); c.quadraticCurveTo(-len * .4, R * 1.05 + w * .4, 0, R * 1.15); c.fill(); c.globalCompositeOperation = "source-over"; }
      S.pack.slice(0, n).forEach((q, i) => { const r = R * q.r, x = -R * (1.7 + i * .62 + .16 * Math.sin(clock * 2.1 + i * 2)), y = R * .97 - r - Math.abs(Math.sin(clock * q.v + i * 1.9)) * R * (.35 + .5 * S.heat), k = q.a + clock * (7 + i); c.save(); c.translate(x, y); c.rotate(k); c.fillStyle = hue(["#9fb3c4", "#7d6a5a", "#5b2a22"], p); c.beginPath(); c.moveTo(-r, r * .3); c.lineTo(-r * .5, -r * .8); c.lineTo(r * .5, -r * .9); c.lineTo(r, 0); c.lineTo(r * .4, r * .9); c.lineTo(-r * .5, r * .8); c.fill(); c.fillStyle = hue(["#e8f1f8", "#b8a48c", "#a8543a"], p); c.beginPath(); c.moveTo(-r * .5, -r * .8); c.lineTo(r * .5, -r * .9); c.lineTo(r * .2, -r * .1); c.lineTo(-r * .6, 0); c.fill(); c.restore(); }); c.restore();
    }
    /* the air in front of a fast rock, and sparks of lightning round a white-hot one */
    function force(S, X, Y, R, a, dt, last) {
      if (S.stage >= 3) { c.lineCap = "round"; for (let i = 0; i < 3; i++) { const f = (clock * 2.6 + i / 3) % 1, r = R * (1.75 - .5 * f); c.strokeStyle = tint(S.tone, 3, .75 * Math.sin(f * Math.PI)); c.lineWidth = R * .09 * (1 - f * .5); c.beginPath(); c.arc(X + Math.cos(a) * R * .12, Y + Math.sin(a) * R * .12, r, a - .75 * (1 - f * .3), a + .75 * (1 - f * .3)); c.stroke(); } }
      if (S.stage < 4 && !(last && S.stage > 1)) return; S.arcT -= dt; if (S.arcT < 0) { S.arcT = rnd(.05, .1); S.arcs = Array.from({ length: Math.random() < .6 ? 2 : 1 }, () => { const g = rnd(0, TAU), h = g + rnd(.5, 1.3), r = R * rnd(1.02, 1.5); return zap(Math.cos(g) * R * 1.05, Math.sin(g) * R * 1.05, Math.cos(h) * r, Math.sin(h) * r, .24); }); }
      c.save(); c.translate(X, Y); S.arcs.forEach(l => bolt(c, l, Math.max(1, R * .035), tint(S.tone, 1), .9)); c.restore();
    }
    /* coming down from a jump */
    function crash(S, R, go, a, p) {
      shake = Math.max(shake, 5 + 5 * S.heat); S.scars.push({ d: S.off, t: 0, k: S.tone, l: Array.from({ length: 5 }, (_, i) => { let x = 0, y = 0; const g = [.05, .5, 1.1, 2.5, 3.05][i]; return Array.from({ length: 4 }, (_, j) => { if (j) { x += Math.cos(g + rnd(-.4, .4)) * rnd(.04, .1); y += Math.abs(Math.sin(g + rnd(-.4, .4))) * rnd(.03, .08); } return [x, y]; }); }) });
      const col = hue(EARTH, p), pale = hue(TOP, p); for (let i = 0; i < 16; i++) S.fly.add("chip", S.X + rnd(-1, 1) * R * .5, S.y + R * .9, rnd(-1, 1) * (go * .4 + 160), -rnd(120, 420), H * rnd(.01, .032), rnd(.4, .9), { g: 1300, c: i % 2 ? col : pale }); if (S.heat > STEPS[0]) for (let i = 0; i < 14; i++) S.fly.add("spark", S.X, S.y + R * .9, rnd(-1, 1) * (go * .5 + 200), -rnd(60, 420), rnd(1.5, 3), rnd(.25, .55), { g: 900, tone: S.tone }); if (!S.flip) Sound.thud(1);
    }
    /* the sky joins in on the way down: shooting stars, then mountains that spit fire, then lightning */
    function wild(p, dt) {
      if (dt && p > .36) { nextM -= dt; if (nextM < 0) { nextM = mix(1.7, .4, (p - .36) / .64) * rnd(.6, 1.4); const k = Math.random() < .5 ? 1 : -1; meteors.push({ x: rnd(.1, .9) * W, y: -10, vx: k * rnd(120, 260), vy: rnd(130, 250), r: rnd(1.6, 3.6), t: 0 }); } } meteors = meteors.filter(m => { m.t += dt; m.x += m.vx * dt; m.y += m.vy * dt; if (m.y > H * .8) return false; const g = c.createLinearGradient(m.x, m.y, m.x - m.vx * .32, m.y - m.vy * .32); g.addColorStop(0, "rgba(255,250,225,.95)"); g.addColorStop(.3, "rgba(255,190,90,.6)"); g.addColorStop(1, "rgba(255,120,60,0)"); c.strokeStyle = g; c.lineWidth = m.r; c.lineCap = "round"; c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(m.x - m.vx * .32, m.y - m.vy * .32); c.stroke(); return true; });
      if (dt && p > .62) { storm -= dt; if (storm < 0) { storm = rnd(2.6, 4.6); const x = W * (Math.random() < .5 ? rnd(.08, .32) : rnd(.68, .92)); strike = { l: zap(x, -6, x + rnd(-.08, .08) * W, H * rnd(.42, .6), .2), t: 0, x }; } } if (strike && (strike.t += dt) < .34) { const f = 1 - strike.t / .34, g = c.createRadialGradient(strike.x, 0, 0, strike.x, 0, H * .8); g.addColorStop(0, `rgba(255,220,200,${.4 * f})`); g.addColorStop(1, "rgba(255,200,180,0)"); c.fillStyle = g; c.fillRect(strike.x - H * .8, 0, H * 1.6, H * .8); bolt(c, strike.l, 1.8, "#ffc9a3", f); }
    }
    function erupt(p, dt) { if (p < .55) return; const k = lim((p - .55) / .25, 0, 1); [[.3, .34, .28], [.68, .36, .28]].forEach(([x, y, v], i) => { const X = W * x, Y = H * (y - p * v + .1); if (dt) for (let n = Math.floor(34 * k * dt + Math.random()); n > 0; n--) lava.add("spark", X + rnd(-3, 3), Y, rnd(-55, 55), -rnd(60, 190) * (.6 + .5 * Math.abs(Math.sin(clock * 1.7 + i * 2))) * H / 220, rnd(1.4, 3), rnd(.5, 1.1), { g: 230 * H / 220, tone: 0 }); const g = c.createRadialGradient(X, Y, 0, X, Y, H * .2); g.addColorStop(0, `rgba(255,170,70,${.75 * k})`); g.addColorStop(1, "rgba(255,110,40,0)"); c.fillStyle = g; c.fillRect(X - H * .2, Y - H * .2, H * .4, H * .4); }); lava.step(dt); lava.draw(c); }
    function puff(S, n, col) { for (let i = 0; i < n; i++) S.fly.add("dust", (S.X || 0) + rnd(-10, 10), (S.y || 0) + (S.r || 0) * .8, rnd(-130, 60), rnd(-130, -20), rnd(4, 9), rnd(.4, .8), { c: col }); }
    /* a change in speed: up makes it shoot forward and flare, down makes it hit a bump and smoke. Reaching a new colour of fire is a moment of its own.
       The other rock's numbers are never written down, so you only find out how fast it was when they hit */
    function change(S, x) {
      const was = S.was, k = stage(x.heat), more = k > S.stage; S.was = x.kmh; if (was === null) { S.stage = k; S.heat = x.heat; S.tone = toneOf(x.heat); return; } if (was === x.kmh) return; const up = x.kmh > was, say = { t: 0, life: 1.1, good: up, w: `${up ? "+" : "−"}${Math.abs(x.kmh - was)}` }; S.says = S.says.filter(m => m.t >= 0); S.says.forEach(m => { m.life = Math.min(m.life, m.t + .1); }); if (S.flip) Sound[up ? "faster" : "slower"](1); else S.says.push(say);
      S.stage = k; if (more) { say.life = .55; S.says.push({ t: S.flip ? 0 : -.5, life: 1.15, hot: k - 1, w: SHOUT[k - 1] }); Sound.flare(k, S.flip); } if (calm()) return; if (more) punch = Math.max(punch, S.flip ? .5 : 1);
      if (up) { S.surge = 1; S.slip = 0; shake = Math.max(shake, more ? 7 : 3); } else { S.up = 330; S.slip = 1.1; S.surge = 0; puff(S, 12, "#cfd8df"); puff(S, 7, "#4b4652"); }
      if (more) { S.rings.push({ t: 0, k: k - 1 }); for (let i = 0; i < 26; i++) { const a = rnd(0, TAU), v = rnd(120, 420); S.fly.add(i % 2 ? "fire" : "spark", S.X, S.y, Math.cos(a) * v, Math.sin(a) * v, i % 2 ? S.r * rnd(.14, .3) : rnd(2, 4), rnd(.3, .6), { tone: k - 1 }); } }
    }
    function far(p) {
      c.fillStyle = hue(FAR, p); [[.02, .5, .04, .3], [.98, .5, .08, .3], [.3, .34, .34, .2], [.68, .36, .3, .22]].forEach(([x, w, y, cap], i) => { const X = W * x, Y = H * (y - p * (i < 2 ? .5 : .28) + .1), b = W * w * (i < 2 ? .62 : .5); c.globalAlpha = i < 2 ? 1 : .55; c.beginPath(); c.moveTo(X - b, H); c.lineTo(X - b * .1, Y + H * .05); c.lineTo(X, Y); c.lineTo(X + b * .13, Y + H * .07); c.lineTo(X + b, H); c.fill(); if (p < .6) { c.save(); c.globalAlpha *= 1 - p / .6; c.fillStyle = "#fff"; c.beginPath(); c.moveTo(X - b * cap, Y + H * cap); c.lineTo(X - b * .1, Y + H * .05); c.lineTo(X, Y); c.lineTo(X + b * .13, Y + H * .07); c.lineTo(X + b * cap, Y + H * cap); c.lineTo(X + b * cap * .4, Y + H * cap * .72); c.lineTo(X, Y + H * cap * 1.05); c.lineTo(X - b * cap * .5, Y + H * cap * .78); c.fill(); c.restore(); } }); c.globalAlpha = 1;
    }
    /* clouds stream away from the middle, quicker as the rocks speed up. Near the bottom they're smoke */
    function sky(p, dt) { c.fillStyle = hue(["#ffffff", "#fff2dc", "#7b3a45"], p); clouds.forEach(q => { q.d += dt * (.018 + (q.k < 0 ? A : B).kmh * .0011) * q.s; if (q.d > 1.15) { q.d = 0; q.y = rnd(.08, .42); } const x = W / 2 + q.k * q.d * (W / 2 + 20), y = H * q.y, r = H * .075 * q.s * (.6 + q.d * .7); c.globalAlpha = .72 * lim(q.d * 5, 0, 1); c.beginPath(); [[-1.5, .25, .8], [-.4, -.25, 1.15], [.9, 0, 1], [1.9, .3, .65]].forEach(([i, j, k]) => { c.moveTo(x + (i + k) * r, y + j * r); c.arc(x + i * r, y + j * r, k * r, 0, TAU); }); c.fill(); }); c.globalAlpha = 1; }
    function paint(s, dt) {
      const begun = s.left <= s.total, p = begun ? lim(1 - s.left / s.total, 0, 1) : 0, end = begun && s.left < 10.5, soft = k => (dt ? 1 - Math.exp(-dt * k) : 1);
      [[A, s.me], [B, s.foe]].forEach(([S, x]) => { change(S, x); const to = x.off ? AWAY : x.kmh, h = x.off ? 0 : x.heat; S.kmh += ((begun || !dt ? to : 0) - S.kmh) * soft(3.5); S.heat += (h - S.heat) * soft(5); S.tone += (toneOf(h) - S.tone) * soft(6); });
      c.save(); shake = Math.max(0, shake - dt * 14) || 0; const j = dt && begun ? shake + (end ? 1.8 : 0) + Math.max(A.heat, B.heat) * 1.1 : 0; c.clearRect(0, 0, W, H); if (j) c.translate(rnd(-j, j), rnd(-j, j));
      /* the camera closes in over the last ten seconds, with a beat every second */
      const beat = end ? Math.pow(s.left % 1, 3) : 0, cam = (end ? 1 + .13 * ease(1 - s.left / 10.5) + (dt ? beat * .016 : 0) : 1) + .055 * ease(punch); punch = Math.max(0, punch - dt * 2.4); if (cam > 1) { c.translate(W / 2, H * .78); c.scale(cam, cam); c.translate(-W / 2, -H * .78); }
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, hue(SKY, p)); g.addColorStop(1, hue(LOW, p)); c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
      c.fillStyle = `rgba(255,255,255,${mix(.75, .28, p)})`; c.beginPath(); c.arc(W * .5, H * mix(.2, .62, p), H * mix(.1, .3, p), 0, TAU); c.fill(); if (dt) wild(p, dt); sky(p, begun ? dt : dt * .3); far(p); if (dt) erupt(p, dt);
      /* snow near the top, sparks in the air near the bottom */
      if (dt && (p < .34 || p > .66)) { c.fillStyle = p < .5 ? "rgba(255,255,255,.9)" : "rgba(255,196,96,.85)"; for (let i = 0; i < 22; i++) { const v = p < .5 ? 40 + i * 3 : -30 - i * 3; const y = (((i * 71 + clock * v) % H) + H) % H; c.beginPath(); c.arc((i * 137.5 + Math.sin(clock + i) * 14) % W, y, 1.3 + i % 3 * .7, 0, TAU); c.fill(); } }
      s.me.last = s.foe.last = end; const near = begun ? ease(lim(1 - s.left / 2.6, 0, 1)) : 0, rocks = [half(A, s.me, p, dt, begun, near), half(B, s.foe, p, dt, begun, near)];
      /* the bottom, hidden in the mist until they're nearly there */
      const m = hue(["#ffffff", "#fff0cd", "#ff9650"], p).slice(4, -1), r = Math.min(W * .3, H * .95), f = c.createRadialGradient(W / 2, H * 1.02, 0, W / 2, H * 1.02, r); f.addColorStop(0, `rgba(${m},1)`); f.addColorStop(.4, `rgba(${m},.86)`); f.addColorStop(1, `rgba(${m},0)`); c.globalAlpha = 1 - .55 * Math.pow(p, 3); c.fillStyle = f; c.fillRect(W / 2 - r, H * 1.02 - r, r * 2, r); c.globalAlpha = 1; rocks.forEach(f => f()); c.restore();
      if (end) { const red = calm() ? .22 : .16 + .26 * Math.pow(s.left % 1, 2), v = c.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .62); v.addColorStop(0, "rgba(220,20,20,0)"); v.addColorStop(1, `rgba(220,20,20,${red * 1.25})`); c.fillStyle = v; c.fillRect(0, 0, W, H); }
    }
    function words(s) {
      const begun = s.left <= s.total, left = Math.max(0, Math.ceil(s.left)), end = begun && left <= 10; put(".me b", s.me.n); put(".foe b", s.foe.off ? `${s.foe.n} left` : s.foe.n); put(".me i", String(Math.round(A.kmh))); const mine = el.querySelector(".me"), hot = String(A.stage); if (mine.dataset.hot !== hot) mine.dataset.hot = hot;
      const now = !begun ? Math.max(1, Math.ceil(s.left - s.total)) : s.left > s.total - .8 ? "Go!" : end && left ? left : ""; put(".rclock", UI.clockText(Math.min(left, s.total))); el.classList.toggle("end", end); el.classList.toggle("wait", !begun);
      const big = put(".rbig", String(now)); if (!big || now === "") return; if (now === "Go!") Sound.count(0); else if (begun) Sound.late(now); else if (now < 4) Sound.count(now);
      if (big.animate && !calm()) big.animate([{ transform: "scale(1.7)", opacity: .2 }, { transform: "scale(1)", opacity: 1 }], { duration: 260, easing: "cubic-bezier(.2,.9,.3,1.2)" });
    }
    /* if one picture can't be drawn, start clean with the next one rather than stopping */
    const draw = (s, dt) => { try { paint(s, dt); } catch (e) { W = 0; if (!bad) console.error(e); bad = 1; } words(s); };
    function loop(t) {
      raf = 0; if (!el.isConnected) { last = 0; return; } const s = state(); raf = requestAnimationFrame(loop); if (!s || document.hidden || document.body.classList.contains("smashing")) { last = t; return; } size(); if (!W) return; const dt = last ? Math.min(.05, (t - last) / 1000) : .016; if (last && !calm()) PACE.roll.see((t - last) / 1000); last = t; clock += dt; Sound.run({ left: s.left, total: s.total, me: A.kmh, foe: B.kmh, hot: s.me.heat, foehot: s.foe.heat });
      if (calm()) { const now = JSON.stringify([Math.ceil(s.left), s.me, s.foe, W, A.says.length + B.says.length ? t : 0, sprite(s.me.k, "happy", px).ok]); if (now !== drawn) { drawn = now; draw(s, 0); } return; } drawn = "";
      draw(s, dt);
    }
    /* put it in the page. It's the same one after every question, so it never starts again */
    return { el, into(box) { if (el.parentNode !== box) box.appendChild(el); if (!raf) raf = requestAnimationFrame(loop); } };
  }

  /* ---------- breaking a rock ---------- */
  /* cracks that run from where it was hit to the far side. dir is 1 when the other rock is on its right */
  function cracks(dir) {
    const l = [], run = (x, y, a, n, w) => { const p = [[x, y]]; for (let i = 0; i < n; i++) { a += rnd(-.55, .55); const d = rnd(16, 30); x += Math.cos(a) * d; y += Math.sin(a) * d; p.push([x, y]); if (w > 3 && i > 0 && Math.random() < .55) run(x, y, a + (Math.random() < .5 ? -1 : 1) * rnd(.6, 1.1), 3, 2.6); } l.push({ p, w }); };
    for (let i = -2; i <= 2; i++) run(dir * 80, rnd(-8, 8), (dir > 0 ? Math.PI : 0) + i * .34, 7, i % 2 ? 4 : 5.5); return l;
  }
  function crack(s, l, q, hot, pic) {
    const px = s.c.width, z = px / BOX, c = pic.getContext("2d"); if (pic.width !== px) pic.width = pic.height = px; else c.clearRect(0, 0, px, px); c.drawImage(s.c, 0, 0); if (!s.ok) return pic; c.save(); c.globalCompositeOperation = "source-atop"; c.translate(MX * z, MY * z); c.scale(z, z); c.beginPath(); c.arc(0, 0, RAD + 8, 0, TAU); c.clip(); c.lineCap = c.lineJoin = "round";
    [["#2a1512", 1], [`rgba(255,226,140,${hot})`, .5]].forEach(([col, k]) => { if (k < 1 && !hot) return; c.strokeStyle = col; l.forEach(x => { const n = q * x.p.length; c.lineWidth = x.w * k * (.6 + q * .7); c.beginPath(); x.p.forEach((a, i) => { if (!i) return c.moveTo(...a); if (i - 1 > n) return; const b = x.p[i - 1], t = Math.min(1, n - i + 1); c.lineTo(mix(b[0], a[0], t), mix(b[1], a[1], t)); }); c.stroke(); }); }); c.restore(); return pic;
  }
  /* the pieces: every spot belongs to the nearest of a few points, which gives chunks that fit together */
  function pieces() {
    const at = [[rnd(-8, 8), rnd(-8, 8)]]; [[6, 40], [11, 74]].forEach(([n, r]) => { const o = rnd(0, 1); for (let i = 0; i < n; i++) { const a = (i + o + rnd(-.2, .2)) / n * TAU, d = r * rnd(.88, 1.1); at.push([Math.cos(a) * d, Math.sin(a) * d]); } });
    return at.map((a, i) => { let p = [[-MX, -MY], [MX, -MY], [MX, BOX - MY], [-MX, BOX - MY]]; at.forEach((b, j) => { if (i === j || !p.length) return; const nx = b[0] - a[0], ny = b[1] - a[1], m = (a[0] + b[0]) / 2 * nx + (a[1] + b[1]) / 2 * ny, f = q => q[0] * nx + q[1] * ny - m, o = []; p.forEach((q, k) => { const r = p[(k + 1) % p.length], u = f(q), v = f(r); if (u <= 0) o.push(q); if ((u < 0 && v > 0) || (u > 0 && v < 0)) { const t = u / (u - v); o.push([mix(q[0], r[0], t), mix(q[1], r[1], t)]); } }); p = o; }); return { a, p }; }).filter(x => x.p.length > 2);
  }

  /* ---------- the ending. o: me and foe as { n, k, kmh, heat }, final() gives the other side's last speed as { ok, kmh, heat, left } once it's in, told(result) is
     called when it's decided (1 I won, 0 a draw, -1 I lost), done() when it's closed ---------- */
  function smash(o) {
    const el = document.createElement("div"); el.className = "smash"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "The clash"); const n = UI.esc;
    el.innerHTML = `<canvas aria-hidden="true"></canvas><p class="skm me"><b>${n(o.me.n)}</b><span><i>0</i> km/h</span></p><p class="skm foe"><b>${n(o.foe.n)}</b><span><i>0</i> km/h</span></p><div class="swords" aria-live="polite"></div><div class="stop">${Sound.button()}<button class="skip">Skip</button></div>`;
    document.body.appendChild(el); document.body.classList.add("smashing"); const cv = el.querySelector("canvas"), c = cv.getContext("2d"), q = s => el.querySelector(s), was = document.activeElement, still = calm(), fly = bits(), front = bits();
    let W = 0, H = 0, R = 60, cx = 0, gy = 0, raf = 0, last = 0, ph = 0, t = 0, all = 0, res = null, foe = Object.assign({}, o.foe), shake = 0, white = 0, zoom = 1, shut = 0, parts = null, broke = null, burnt = null, ended = 0, rings = [], stones = [], twice = 0, since = 0, beams = 0, rays = [], snap = -1, flip = 0, wave = 9, tilt = 0, split = 0, bolts = [], next = 0, tower = null, wiped = 0, lane = null;
    const me = o.me, cr = [cracks(1), cracks(-1)], pic = [pen(8, 8), pen(8, 8)], RUSH = 1.25, SLOW = .84, CRAWL = .27, BOUNCE = .62, HIT = .13, CRACK = 1.15, HOLD = .34, tn = x => toneOf(x.heat), UPHILL = [.16, Math.PI - .16];
    const spr = (x, mood, more) => sprite(x.k, mood, 768, more); [me, foe].forEach(x => { ["fierce", "scared", "oops"].forEach(m => spr(x, m)); spr(x, "scared", { bare: 1 }); spr(x, "oops", { bare: 1 }); spr(x, "", { hat: 1 }); spr(x, "happy", { crown: 1 }); }); Crowd.ready();
    /* cracks in the ground, as shares of a rock's size from the middle. They open a bit more with every hit */
    const deep = (() => { const l = [], run = (x, y, kx, ky, n, w, from) => { const p = [[x, y]]; for (let i = 0; i < n; i++) { x += kx * rnd(.5, 1.3) + rnd(-.09, .09); y = Math.max(.03, y + ky * rnd(.5, 1.4) + rnd(-.1, .1)); p.push([x, y]); if (n > 3 && i > 0 && Math.random() < .6) run(x, y, kx * .5 + rnd(-.16, .16), Math.max(.05, ky) + rnd(0, .14), 3, w * .55, from + i + 1); } l.push({ p, w, from }); }; [[-.62, .035, 5], [.6, .04, 5], [-.36, .17, 6], [.4, .16, 6], [-.13, .26, 6], [.1, .28, 6], [.27, .24, 5], [-.28, .27, 4]].forEach(([kx, ky, n]) => run(rnd(-.12, .12), .03, kx, ky, n, 1, 0)); return l; })(), floats = Array.from({ length: 16 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * rnd(1.5, 4.6), r: rnd(.06, .2), v: rnd(.5, 1.25), a: rnd(0, TAU), w: rnd(-2, 2), up: 0 }));
    function size() { const w = el.clientWidth, h = el.clientHeight, d = Math.min(PACE.end.fine, devicePixelRatio || 1); if (w === W && h === H && cv.width === Math.round(w * d)) return; W = w; H = h; cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.width = w + "px"; cv.style.height = h + "px"; c.setTransform(d, 0, 0, d, 0, 0); R = Math.min(W * .17, H * .15); cx = W / 2; gy = H * .74; }
    const ground = x => { const d = Math.max(0, Math.abs(x - cx) - R * 2.4), k = W / 2 - R * 2.4, up = wave < .9 ? R * .55 * (1 - wave / .9) * Math.exp(-(((Math.abs(x - cx) - wave * W * .8) / (R * .7)) ** 2)) : 0; return gy - up - Math.min(H * .62, k > 40 ? (gy - H * .2) * Math.pow(d / k, 1.6) : d * 2.4); };
    const big = x => R * (1 + .22 * x.heat);
    /* it opens out of the strip above the questions */
    if (o.from && !still && el.animate && o.from.bottom > 0 && o.from.top < innerHeight) el.animate([{ clipPath: `inset(${Math.max(0, o.from.top)}px ${Math.max(0, el.clientWidth - o.from.right)}px ${Math.max(0, innerHeight - o.from.bottom)}px ${Math.max(0, o.from.left)}px round 22px)` }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }], { duration: 420, easing: "cubic-bezier(.4,0,.2,1)" });

    function back() {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#3b1235"); g.addColorStop(.45, "#b83a35"); g.addColorStop(.8, "#ff9a4a"); c.fillStyle = g; c.fillRect(-60, -60, W + 120, H + 120);
      const s = c.createRadialGradient(cx, gy, 0, cx, gy, H * .6); s.addColorStop(0, "rgba(255,236,170,.95)"); s.addColorStop(.3, "rgba(255,200,110,.5)"); s.addColorStop(1, "rgba(255,170,80,0)"); c.fillStyle = s; c.fillRect(-60, -60, W + 120, H + 120);
      [[-1, .24, .5, "#6e2038"], [1, .2, .52, "#6e2038"], [-1, .06, .3, "#481630"], [1, .1, .28, "#481630"]].forEach(([k, y, r, col]) => { const X = cx + k * W * (.5 - (r - .28) * .7); c.fillStyle = col; c.beginPath(); c.moveTo(X - W * r, H); c.lineTo(X - W * .05, H * (y + .05)); c.lineTo(X, H * y); c.lineTo(X + W * .06, H * (y + .08)); c.lineTo(X + W * r, H); c.fill(); });
      /* each fire lights up its own side, then the winner's lights up all of it */
      const light = (x, X, a) => { if (x.heat < STEPS[0] || a < .02) return; const k = tn(x), r = H * .62, g = c.createRadialGradient(X, gy - R, 0, X, gy - R, r); g.addColorStop(0, tint(k, 2, a)); g.addColorStop(.35, tint(k, 1, a * .6)); g.addColorStop(1, tint(k, 0, 0)); c.fillStyle = g; c.fillRect(X - r, gy - R - r, r * 2, r * 2); };
      if (ph < 5) { const k = ph ? .75 : .75 * lim(t / RUSH, 0, 1); light(me, cx - R * 1.5, k * me.heat); light(foe, cx + R * 1.5, k * foe.heat); } else if (win) light(win, cx + dir * R * 1.2, .7 * win.heat);
      c.fillStyle = "rgba(255,206,120,.8)"; for (let i = 0; i < 34; i++) { c.beginPath(); c.arc((i * 173.3 + Math.sin(all * .9 + i) * 24) % W, H - ((i * 97 + all * (26 + i % 5 * 13)) % H), 1.2 + i % 3, 0, TAU); c.fill(); }
      const floor = d => { c.beginPath(); c.moveTo(-60, H + 60); for (let x = -60; x <= W + 60; x += 14) c.lineTo(x, ground(x) + d); c.lineTo(W + 60, H + 60); c.fill(); }; c.fillStyle = "#f0a062"; floor(0); c.fillStyle = "#94432c"; floor(R * .16); c.fillStyle = "#6d2d24"; floor(R * .75);
      if (split > .02) {
        const hot = .75 + .25 * Math.sin(all * 7); c.lineCap = "round"; const at = deep.map(({ p, w, from }) => { const m = lim(split * 9.5 - from, 0, p.length - 1), l = p.slice(0, Math.floor(m) + 1), b = p[Math.floor(m) + 1]; if (b) { const a = p[Math.floor(m)], f = m % 1; l.push([mix(a[0], b[0], f), mix(a[1], b[1], f)]); } return { w, n: p.length, l: l.map(([x, y]) => [cx + x * R, ground(cx + x * R) + y * R]) }; });
        [[.17, "#4a1518", 1], [.1, "#ff5a1f", hot], [.04, "#ffe9a8", hot]].forEach(([k, col, a]) => { c.globalAlpha = a; c.strokeStyle = col; at.forEach(({ w, n, l }) => { for (let j = 1; j < l.length; j++) { c.lineWidth = Math.max(.6, R * k * w * (1 - .85 * j / n)); c.beginPath(); c.moveTo(...l[j - 1]); c.lineTo(...l[j]); c.stroke(); } }); }); c.globalAlpha = 1;
      }
    }
    /* lines that rush in towards the middle, as in a comic */
    const focus = a => { if (a < .02) return; const n = 44, tick = Math.floor(all * 14), far = Math.hypot(W, H) * .62; c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); for (let i = 0; i < n; i++) { const r = k => { const v = Math.sin((i + 1) * 12.9898 + tick * 78.233 + k * 37.7) * 43758.5; return v - Math.floor(v); }, g = (i + r(1)) / n * TAU, w = .008 + .022 * r(2), d = far * (.5 + .34 * r(3)); c.moveTo(cx + Math.cos(g) * d, gy - R + Math.sin(g) * d); c.lineTo(cx + Math.cos(g - w) * far * 1.7, gy - R + Math.sin(g - w) * far * 1.7); c.lineTo(cx + Math.cos(g + w) * far * 1.7, gy - R + Math.sin(g + w) * far * 1.7); } c.fill(); };
    /* the ground burns where a hot rock has been */
    const scorch = (X, k, x, r) => { if (x.heat < STEPS[0]) return; const n = 8 + Math.round(20 * x.heat), gap = r * .3, base = Math.floor(X / gap); for (let i = n; i > 0; i--) { const m = base - k * i, at = m * gap, f = 1 - i / n, wob = Math.sin(all * 14 + m * 2.3) + .6 * Math.sin(all * 23 + m * 4.1); if (at < -40 || at > W + 40 || (X - at) * k < r * .3) continue; const steep = Math.min(1.6, Math.abs(ground(at + 6) - ground(at - 6)) / 12); tongue(c, at, ground(at) + 4 + r * .2 * steep, r * .24 / (1 + steep), r * (.12 + .2 * steep + .55 * f * (.5 + x.heat)) * (1 + .28 * wob), r * (.1 * wob - k * .12), tn(x)); } };
    /* the light that shoots up from where they push: half in one colour, half in the other. The stronger side takes over */
    function pillar(x, k, own) { const w = R * (.3 + .75 * k) * (1 + .07 * Math.sin(all * 31)); c.save(); c.globalCompositeOperation = "lighter"; [[-1, me], [1, foe]].forEach(([s, o]) => { const v = w * (own ? (s === -own ? 1 + .9 * k : 1 - .6 * k) : 1), g = c.createLinearGradient(x, 0, x + s * v, 0); g.addColorStop(0, `rgba(255,255,255,${.85 * k})`); g.addColorStop(.28, tint(tn(o), 2, .7 * k)); g.addColorStop(1, tint(tn(o), 1, 0)); c.fillStyle = g; c.fillRect(s < 0 ? x - v : x, -H * .3, v, gy + H * .3 - R * .1); }); c.restore(); }
    /* dark clouds that turn round the top of it */
    const storm = (x, k) => { for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + all * (1.1 + k), z = Math.sin(a), r = H * (.075 + .035 * (i % 3)) * (1 + .25 * z); c.globalAlpha = lim(k * 1.4, 0, 1) * (.62 + .2 * z); c.fillStyle = i % 2 ? "#3a1233" : "#57203d"; c.beginPath(); c.arc(x + Math.cos(a) * W * (.2 + .03 * (i % 4)) * (1.3 - .3 * k), H * .045 + z * H * .045, r, 0, TAU); c.fill(); } c.globalAlpha = 1; };
    /* lightning, and stones that the force lifts off the ground */
    function charge(dt, x, k) {
      next -= dt; if (next < 0) { next = rnd(.16, .5) * (1.4 - .6 * k); const s = Math.random() < .5 ? -1 : 1, to = Math.random() < .45 ? [x + rnd(-.3, .3) * R, gy - R * 1.7] : [cx + s * rnd(1.8, 4) * R, 0]; if (!to[1]) to[1] = ground(to[0]); bolts.push({ l: zap(x + s * rnd(.05, .3) * W, -20, to[0], to[1], .16), t: 0, k: tn(s < 0 ? me : foe), s: 1 }); for (let i = 0; i < 9; i++) front.add("spark", to[0], to[1], rnd(-420, 420) * H / 860, rnd(-620, -60) * H / 860, rnd(1.5, 3.5), rnd(.2, .5), { g: 1500 }); }
      floats.forEach(f => { f.up += f.v * k * dt * 1.5; f.a += f.w * dt; const X = cx + f.x * R, y = ground(X) + R * .1 - f.up * R + Math.sin(all * 3 + f.a) * R * .05, r = f.r * R * lim(f.up * 3, 0, 1); c.save(); c.translate(X, y); c.rotate(f.a); c.fillStyle = "#5b2320"; c.beginPath(); c.moveTo(-r, r * .4); c.lineTo(-r * .4, -r * .8); c.lineTo(r * .8, -r * .5); c.lineTo(r, r * .5); c.lineTo(0, r); c.fill(); c.fillStyle = "#c26a45"; c.beginPath(); c.moveTo(-r, r * .4); c.lineTo(-r * .4, -r * .8); c.lineTo(r * .8, -r * .5); c.lineTo(-r * .1, -r * .1); c.fill(); c.restore(); });
    }
    const flashes = dt => { bolts = bolts.filter(b => (b.t += dt) < .2); bolts.forEach(b => bolt(c, b.l, Math.max(1.6, R * .03) * b.s, tint(b.k, 2), 1 - b.t / .2)); };
    const trail = (o, r, dir, heat, dt, X, Y) => { for (let i = Math.floor((20 + 110 * heat) * dt + Math.random()); i > 0; i--) if (heat > STEPS[0]) fly.add("fire", X - dir * r * rnd(.5, 1.8), Y + rnd(-.8, .5) * r, -dir * rnd(120, 460), rnd(-260, -40), r * rnd(.04, .14), rnd(.3, .75), { tone: tn(o) }); for (let i = Math.floor(60 * dt + Math.random()); i > 0; i--) fly.add("dust", X - dir * r * .4, Y + r * .9, -dir * rnd(60, 260), rnd(-150, -10), r * rnd(.08, .2), rnd(.4, .9), { c: "#f3c39a" }); };
    const burst = (n, x, y, v, up) => { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), d = rnd(.25, 1) * v; front.add("spark", x, y, Math.cos(a) * d, Math.sin(a) * d - (up || 0), rnd(2, 5), rnd(.3, .9), { g: 1500, tone: i % 3 ? tn(i % 2 ? me : foe) : undefined }); } }, ring = (x, y) => rings.push({ x, y, t: 0 });
    const hit = b => { white = b ? 1 : .8; shake = b ? 38 : 22; beams = b ? 1 : .7; rays = Array.from({ length: 26 }, (_, i) => [(i + rnd(-.4, .4)) / 26 * TAU, rnd(.02, .075), rnd(1.9, 3)]); ring(cx, gy - R); burst(b ? 130 : 70, cx, gy - R, (b ? 1250 : 850) * H / 860, 160); for (let i = 0; i < (b ? 26 : 12); i++) front.add("chip", cx + rnd(-1, 1) * R, gy, rnd(-520, 520) * H / 860, -rnd(200, b ? 900 : 560) * H / 860, R * rnd(.03, .09), rnd(.7, 1.4), { g: 1700, c: i % 2 ? "#94432c" : "#f0a062" }); Sound.hit(b); };
    /* the big moment: the loser comes apart, its hat goes up in the air, and the winner goes straight through */
    function shatter(L, dir, X, Y, r) {
      const z = r / RAD, k = H / 860; broke = pen(8, 8); crack(spr(L, "scared", { bare: 1 }), cr[L === me ? 0 : 1], 1, .9, broke); burnt = pen(broke.width, broke.height); const b = burnt.getContext("2d"); b.drawImage(broke, 0, 0); b.globalCompositeOperation = "source-atop"; b.fillStyle = "rgba(48,38,46,.8)"; b.fillRect(0, 0, burnt.width, burnt.height);
      parts = pieces().map(({ a, p }) => { const s = Math.hypot(a[0], a[1]) || 1, out = rnd(280, 760) * k; return { p, z, x: X + a[0] * z, y: Y + a[1] * z, cx: a[0], cy: a[1], vx: (a[0] / s * out + dir * rnd(140, 620) * k), vy: a[1] / s * out * .8 - rnd(260, 880) * k, a: 0, w: rnd(-9, 9) }; });
      tower = { x: X, k: tn(win || me) }; const C = Rocks.get(Wear.read(L.k).rock); for (let i = 0; i < 90; i++) front.add("chip", X + rnd(-.6, .6) * r, Y + rnd(-.6, .6) * r, rnd(-700, 700) * k + dir * 200, rnd(-1000, -100) * k, r * rnd(.03, .15), rnd(1.4, 3), { g: 1700 * k, c: i % 2 ? C.low : C.high });
      for (let i = 0; i < 60; i++) { const a = rnd(-Math.PI, 0), v = rnd(200, 900) * k; fly.add("fire", X + rnd(-.5, .5) * r, Y, Math.cos(a) * v + dir * 160 * k, Math.sin(a) * v, r * rnd(.08, .24), rnd(.35, 1), { tone: tower.k }); }
      for (let i = 0; i < 34; i++) fly.add("dust", X + rnd(-1, 1) * r, Y + rnd(-.4, 1) * r, rnd(-420, 420) * k, rnd(-260, 20) * k, r * rnd(.25, .6), rnd(.7, 1.5), { c: i % 3 ? "#f3c39a" : "#fff0dc" }); burst(90, X, Y, 1400 * k, 200); for (let i = 0; i < 2; i++) ring(X, Y);
    }
    function pushPieces(dt) { const k = H / 860; parts.forEach(p => { if (p.off) return; p.vy += 1900 * k * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; const y = ground(p.x) - R * .12; if (p.y > y) { p.y = y; p.vy *= -.32; p.vx *= .62; p.w *= .45; const tilt = (ground(p.x + 8) - ground(p.x - 8)) / 16; if (Math.abs(tilt) > .05) { p.vx += tilt * 260 * k; p.w += tilt * .8; return; } if (Math.abs(p.vy) < 40) { p.vy = 0; if (Math.abs(p.vx) < 14) { p.vx = 0; p.w = 0; } } } }); }
    const chunk = p => { c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.scale(p.z, p.z); c.beginPath(); p.p.forEach((v, i) => c[i ? "lineTo" : "moveTo"](v[0] - p.cx, v[1] - p.cy)); c.closePath(); c.save(); c.clip(); c.drawImage(broke, -MX - p.cx, -MY - p.cy, BOX, BOX); if (p.burnt && burnt) { c.globalAlpha *= p.burnt; c.drawImage(burnt, -MX - p.cx, -MY - p.cy, BOX, BOX); } c.restore(); c.strokeStyle = p.burnt ? `rgba(255,${Math.round(120 + 50 * Math.sin(all * 6 + p.cx))},50,${.35 + .6 * p.burnt * (p.cool || 1)})` : "rgba(42,21,18,.6)"; c.lineWidth = p.burnt ? 3.4 : 2.6; c.lineCap = "round"; c.beginPath(); p.p.forEach((v, i) => { const w = p.p[(i + 1) % p.p.length]; if (Math.hypot(...v) < 80 && Math.hypot(...w) < 80) { c.moveTo(v[0] - p.cx, v[1] - p.cy); c.lineTo(w[0] - p.cx, w[1] - p.cy); } }); c.stroke(); c.restore(); };
    const speeds = f => { [[me, ".me i"], [foe, ".foe i"]].forEach(([x, s]) => { q(".skm" + s).textContent = String(Math.round(x.kmh * f)); }); };

    function decide() { const f = o.final(); if (!f.ok) return false; foe = Object.assign(foe, f.left ? { kmh: AWAY, heat: 0 } : { kmh: f.kmh, heat: f.heat }); res = f.left ? 1 : Math.sign(me.kmh - foe.kmh); foe.left = f.left; if (o.told) o.told(res); return true; }
    const to = k => { ph = k; t = 0; if (k > 1) el.classList.add("met"); if (k === 2) Sound.push(); if (k === 4) Sound.hold(); };
    function frame(dt) {
      /* it breaks in slow motion, then speeds back up */
      const real = dt; if (ph === 6) return parade(dt); if (ph === 0 && t > RUSH * SLOW) { if (!since) { since = 1; if (!still) Sound.slow(); } dt *= CRAWL; } if (ph === 5) { since += dt; dt *= .14 + .86 * ease(lim((since - .16) / .8, 0, 1)); }
      all += dt; t += dt; const l = big(me), r = big(foe), Y = x => ground(x); let lean = 0; beams = Math.max(0, beams - real * 2.4); if (flip <= 0) white = Math.max(0, white - real * 3.6); wave += real; split += ((ph < 1 ? 0 : ph < 2 ? (twice ? .55 : .3) : ph < 3 ? .8 : 1) - split) * (1 - Math.exp(-real * 9)); shake = Math.max(0, shake - real * 42);
      const j = shake; c.save(); if (j) c.translate(rnd(-j, j), rnd(-j, j)); const want = ph < 1 ? (since ? 1.34 : 1) : ph < 3 ? 1.14 : ph < 5 ? 1.3 : 1; zoom += (want - zoom) * (1 - Math.exp(-(ph === 5 ? dt * 2.4 : real * 5))); tilt += ((ph === 2 ? .014 * Math.sin(all * 2.3) : ph === 3 || ph === 4 ? (res || 0) * .055 : 0) - tilt) * (1 - Math.exp(-real * 3)); c.translate(cx, gy - R); c.scale(zoom, zoom); c.rotate(tilt); c.translate(-cx, -(gy - R)); back();
      if (ph === 0) {
        const f = Math.pow(lim(t / RUSH, 0, 1), 1.75), xa = mix(-l * 1.6, cx - l, f), xb = mix(W + r * 1.6, cx + r, f), ya = Y(xa) - l, yb = Y(xb) - r; focus(.34 * lim((f - .25) / .5, 0, 1)); scorch(xa, 1, me, l); scorch(xb, -1, foe, r); trail(me, l, 1, me.heat, dt, xa, ya); trail(foe, r, -1, foe.heat, dt, xb, yb); fly.step(dt); fly.draw(c, "dust"); fires(xa, ya, l, xb, yb, r, 1 + f * .25, 1 + f * .25);
        rock(c, spr(me, "fierce"), xa, ya, l, (xa - cx + l) / l, me.heat, { tone: tn(me) }); rock(c, spr(foe, "fierce"), xb, yb, r, (xb - cx - r) / r, foe.heat, { tone: tn(foe) }); shake = Math.max(shake, 5 * f); if (t >= RUSH) { to(1); since = 0; wave = 0; hit(0); }
      } else if (ph < 5) {
        /* the first hit throws them apart, and they come straight back for a bigger one */
        const b = ph === 1 ? lim((t - .1) / BOUNCE, 0, 1) : 0, arc = 4 * b * (1 - b), gap = arc * Math.min(R * 1.8, cx - l * 1.6); if (ph === 1 && b >= 1 && !twice) { twice = 1; wave = 0; hit(1); } if (ph === 1 && t > .1 + BOUNCE + HIT) to(2); const near = Math.abs(me.kmh - foe.kmh) <= 15; if (ph === 2 && t > (near ? 2.3 : 1.6) && decide()) to(3); if (ph === 3 && t > CRACK) { to(4); } if (ph === 4 && t > HOLD) { finish(l, r); c.restore(); return frame(0.001); }
        const p3 = ph === 3 ? ease(lim(t / CRACK, 0, 1)) : ph === 4 ? 1 : 0; lean = ph === 1 ? 0 : (1 - p3) * R * (.12 * Math.sin(all * 5.1) + .07 * Math.sin(all * 9.7)) + p3 * (res || 0) * R * .6; const jig = ph === 1 || ph === 4 ? 0 : 2.5 + p3 * 3, xa = cx + lean - l * .97 - gap + rnd(-jig, jig), xb = cx + lean + r * .97 + gap + rnd(-jig, jig), ya = ground(xa) - l - arc * R * .45 + rnd(-jig, jig) * .5, yb = ground(xb) - r - arc * R * .45 + rnd(-jig, jig) * .5;
        const power = ph === 2 ? .55 * ease(lim(t / .7, 0, 1)) : ph === 3 ? .55 + .45 * p3 : ph === 4 ? 1 : 0; if (power) { storm(cx + lean, power); pillar(cx + lean, power * (ph === 4 ? .35 : 1), ph > 2 ? res : 0); if (ph < 4) charge(dt, cx + lean, power); else charge(0, cx + lean, power); } if (ph > 2) focus(.1 + .16 * p3); scorch(xa, 1, me, l); scorch(xb, -1, foe, r);
        if (ph === 3 && Math.min(3, Math.floor(p3 * 4)) > snap) { snap++; shake = Math.max(shake, 14); Sound.crack(snap); }
        if (ph === 2 || ph === 3) { shake = Math.max(shake, 4 + p3 * 7); for (let i = Math.floor(210 * dt + Math.random()); i > 0; i--) { const a = -Math.PI / 2 + rnd(-1.25, 1.25), v = rnd(300, 1050) * H / 860; front.add("spark", cx + lean, gy - R + rnd(-.4, .5) * R, Math.cos(a) * v, Math.sin(a) * v, rnd(2, 4.5), rnd(.25, .7), { g: 1600 }); } trail(me, l, 1, me.heat * .7, dt, xa, ya); trail(foe, r, -1, foe.heat * .7, dt, xb, yb); }
        if (ph !== 4 && (ph !== 1 || (t > .1 && !twice))) { fly.step(dt); front.step(dt, ground); } speeds(ph === 1 ? 0 : ph === 2 ? ease(lim(t / 1.3, 0, 1)) : 1);
        const fan = k => (1.1 + .12 * Math.sin(all * 9 + k)) * (res && ph > 2 ? ((k ? -1 : 1) === res ? 1 + .3 * p3 : 1 - .6 * p3) : 1); fly.draw(c, "dust"); fires(xa, ya, l, xb, yb, r, fan(0), fan(1));
        [[me, xa, ya, l, 0, res === 1], [foe, xb, yb, r, 1, res === -1]].forEach(([x, X, y, rr, i, wins]) => { const hurt = ph >= 3 && !wins, s = spr(x, hurt ? (res === 0 ? "oops" : "scared") : "fierce"), k = ph === 1 ? 0 : hurt ? .3 + .7 * (Math.floor(p3 * 4) + Math.min(1, (p3 * 4 % 1) * 3)) / 4 * (res ? 1 : .45) : ph === 2 ? .24 * lim((t - .5) / .8, 0, 1) : .24; if (k > .02 && s.ok) { crack(s, cr[i], lim(k, 0, 1), hurt ? p3 : 0, pic[i]); rock(c, s, X, y, rr, 0, x.heat, { wide: .95, tone: tn(x) }); rock(c, s, X, y, rr, 0, 0, { pic: pic[i], wide: .95, a: hurt ? .92 : .8 }); } else rock(c, s, X, y, rr, (i ? 1 : -1) * gap / rr * .5, x.heat, { wide: gap ? 1 : .95, tone: tn(x) }); });
        const g = c.createRadialGradient(cx + lean, gy - R, 0, cx + lean, gy - R, R * .9); c.globalAlpha = 1 - arc; g.addColorStop(0, "rgba(255,255,230,.95)"); g.addColorStop(.3, "rgba(255,220,120,.5)"); g.addColorStop(1, "rgba(255,190,80,0)"); c.fillStyle = g; c.fillRect(cx + lean - R, gy - R * 2, R * 2, R * 2); c.globalAlpha = 1; flashes(ph === 4 ? 0 : real); front.draw(c);
        if (ph === 4) { c.fillStyle = "rgba(24,4,20,.42)"; c.fillRect(-60, -60, W + 120, H + 120); }
      } else after(dt, l, r);
      if (beams > .02) { c.fillStyle = `rgba(255,255,255,${beams * .55})`; c.beginPath(); rays.forEach(([a, w, d]) => { const x = cx + Math.cos(a) * R * d, y = gy - R + Math.sin(a) * R * d, q = Math.max(W, H); c.moveTo(x, y); c.lineTo(cx + Math.cos(a - w) * q, gy - R + Math.sin(a - w) * q); c.lineTo(cx + Math.cos(a + w) * q, gy - R + Math.sin(a + w) * q); }); c.fill(); }
      rings = rings.filter(x => (x.t += real) < .7); rings.forEach(x => { const f = x.t / .7; c.strokeStyle = `rgba(255,255,255,${(1 - f) * .9})`; c.lineWidth = R * .2 * (1 - f); c.beginPath(); c.arc(x.x, x.y, R * .6 + f * W * .55, 0, TAU); c.stroke(); c.lineWidth = R * .1 * (1 - f); c.beginPath(); c.ellipse(x.x, gy, R * .8 + f * W * .7, R * .16 + f * R * .8, 0, 0, TAU); c.stroke(); }); c.restore();
      if (wiped) sweep(wiped);
      /* the instant it breaks, everything turns inside out */
      if (flip > 0) { flip -= real; c.globalCompositeOperation = "difference"; c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); c.globalCompositeOperation = "source-over"; return; }
      if (white > .01) { c.fillStyle = `rgba(255,255,255,${white * .88})`; c.fillRect(0, 0, W, H); }
    }
    const fires = (xa, ya, l, xb, yb, r, fa, fb) => { [[me, xa, ya, l, fa], [foe, xb, yb, r, fb]].forEach(([x, X, Y, q, f], i) => { glow(c, X, Y, q, x.heat, tn(x)); blaze(c, X, Y, q, UPHILL[i], x.heat, tn(x), all + i * 3, f * .8); }); fly.draw(c, "fire"); };
    let win = null, lose = null, dir = 0, from = 0;
    function finish(l, r) {
      to(5); since = 0; wave = 0; bolts = []; hit(1); if (!still && res) flip = .075; speeds(1); if (!still) { Sound.ease(); if (res) Sound.shatter(); } if (res) { win = res > 0 ? me : foe; lose = res > 0 ? foe : me; dir = res; from = cx + res * R * .6 - dir * big(win); const lr = big(lose); shatter(lose, dir, cx + res * R * .6 + dir * lr * .97, gy - lr, lr); } else { burst(90, cx, gy - R, 1200, 200); for (let i = 0; i < 40; i++) front.add("chip", cx, gy - R, rnd(-600, 600), rnd(-900, -100), R * rnd(.04, .11), rnd(1.4, 2.6), { g: 1700, c: i % 2 ? "#8c99a9" : "#c3cdd7" }); [me, foe].forEach((x, i) => crack(spr(x, "oops"), cr[i], .85, 0, pic[i])); }
      if (res > 0) { const C = ["#f3c64f", "#f09a84", "#6fb7e6", "#8fc7b6", "#b09ae8", "#ffffff"]; stones = Array.from({ length: 70 }, (_, i) => ({ x: rnd(0, W), y: rnd(-H * .9, -20), v: rnd(190, 420), r: rnd(5, 11), w: rnd(-5, 5), c: C[i % 6] })); }
    }
    function after(dt, l, r) {
      front.step(dt, ground); fly.step(dt); const hop = (at, h) => { const x = t - at; return x > 0 && !still ? Math.abs(Math.sin(x * 5.4)) * h * Math.max(.14, Math.exp(-x * .8)) : 0; };
      if (!res) {
        const f = 1 - Math.pow(1 - lim(t / .8, 0, 1), 3), d = R * 1.15 * f, up = Math.sin(lim(t / .8, 0, 1) * Math.PI) * R * .5; fly.draw(c, "dust"); [[me, -1, l, 0], [foe, 1, r, 1]].forEach(([x, k, rr, i]) => { const s = spr(x, "oops"), X = lim(cx + k * (rr + d), rr * 1.3, W - rr * 1.3), sway = still ? 0 : Math.sin(all * 2 + i) * .04; rock(c, s, X, gy - rr - up, rr, k * .16 * f + sway, 0, { pic: s.ok ? pic[i] : 0 }); });
      } else {
        /* it bursts straight through and charges on, up the far side, while the pieces burn to ash. A wall of fire follows it across */
        const wr = big(win), k = tn(win), on = Math.max(0, t - .42), X = from + dir * (R * 2 * ease(lim(t / .6, 0, 1)) + Math.pow(on / .74, 1.7) * (W / 2 + R)), y = ground(X) - wr;
        if (tower) { const f = lim(t / .75, 0, 1), w = R * (1.5 - .9 * f); if (f < 1) { c.save(); c.globalCompositeOperation = "lighter"; const g = c.createLinearGradient(tower.x - w, 0, tower.x + w, 0); g.addColorStop(0, tint(k, 1, 0)); g.addColorStop(.3, tint(k, 1, .55 * (1 - f))); g.addColorStop(.5, `rgba(255,255,255,${1 - f})`); g.addColorStop(.7, tint(k, 1, .55 * (1 - f))); g.addColorStop(1, tint(k, 1, 0)); c.fillStyle = g; c.fillRect(tower.x - w, -H * .3, w * 2, gy + H * .3); c.restore(); } }
        focus(.3 * (1 - lim(t / .4, 0, 1))); parts.forEach(p => { p.burnt = lim((t - .35 - Math.abs(p.cx) * .002) / .6, 0, 1); if (p.burnt > 0 && dt && Math.random() < dt * 9) fly.add(Math.random() < .5 ? "fire" : "dust", p.x, p.y, rnd(-50, 50), -rnd(60, 220) * H / 860, R * rnd(.05, .14), rnd(.4, .9), { c: "#8d8088", tone: 0 }); });
        pushPieces(dt); fly.draw(c, "dust"); parts.forEach(chunk); scorch(X, dir, win, wr); const hs = spr(lose, "", { hat: 1 }); if (hs.hat) rock(c, hs, cx + dir * R * 1.6 - dir * t * R, gy - big(lose) - Math.sin(lim(t / 1.6, 0, 1) * Math.PI) * H * .4, big(lose), -dir * t * 5, 0);
        glow(c, X, y, wr, win.heat, k); trail(win, wr, dir, win.heat, dt, X, y); blaze(c, X, y, wr, UPHILL[dir > 0 ? 0 : 1], win.heat, k, all, 1.15); fly.draw(c, "fire"); rock(c, spr(win, "fierce"), X, y, wr, (X - from) / wr, win.heat, { tone: k });
        if (t > .86) { if (!wiped && !still) Sound.wipe(); wiped = Math.max(.001, (t - .86) / .4); if (wiped >= 1) { front.clear(); fly.clear(); rings = []; to(6); wiped = 1; } }
      }
      front.draw(c); confetti(dt); if (!res && t > .75) say();
    }
    const confetti = dt => stones.forEach(s => { s.y += s.v * dt; if (s.y > H + 20) { if (t > 6) return; s.y = -20; } c.save(); c.translate(s.x, s.y); c.rotate(all * s.w); c.fillStyle = s.c; c.beginPath(); c.ellipse(0, 0, s.r, s.r * .72, 0, 0, TAU); c.fill(); c.restore(); });
    /* the wall of fire. q goes from 0 to 1 as it covers the picture, then to 2 as it moves off the other side */
    function sweep(q) {
      const k = tn(win), n = 11, lead = mix(-.3, 1.32, lim(q, 0, 1)), tail = mix(-.42, 1.3, lim(q - 1, 0, 1)); c.save(); if (dir < 0) { c.translate(W, 0); c.scale(-1, 1); }
      [[0, 3], [.05, 2], [.11, 1], [.19, 0]].forEach(([d, i]) => { const a = lead - d, b = tail + d * .8; if (a <= b) return; c.fillStyle = tint(k, i); c.beginPath(); c.moveTo(b * W, -10); for (let j = 0; j <= n; j++) { const y = j / n * (H + 20) - 10, out = (j % 2 ? .13 : .02) + .035 * Math.sin(all * 19 + j * 2.4 + i); c.lineTo((a + out) * W, y); } c.lineTo(b * W, H + 10); for (let j = n; j >= 0; j--) { const y = j / n * (H + 20) - 10; c.lineTo((b + (j % 2 ? -.1 : .03) + .03 * Math.sin(all * 17 + j * 3.1 + i)) * W, y); } c.fill(); }); c.restore();
    }

    /* ---------- the last scene: the winner rolls through the ashes of the other rock, between the dealers cheering for it (crowd.js) ---------- */
    const GREY = "#7d7480", ENTER = 1.5, ASH = ["#8d8490", "#6d6470", "#a79ea8"];
    /* where everything goes. h is how tall a dealer is. When there's no room for four in a row, two of them stand behind */
    function spots() {
      let wr = Math.min(R * .78, W * .13) * (1 + .12 * win.heat); const fy = H * .8, low = H < 520, h = Math.min(H * (low ? .5 : .47), (W / 2 - wr - 8) / .44), row = wr + h * 1.03 + 6 < W / 2; if (!row) wr = Math.min(wr, h * .215); const d = row ? mix(wr + h * .25 + 6, Math.min(W / 2 - h * .72, W * .24), .8) : wr + h * .25 + 6, e = Math.min(d + h * .7, mix(d + h * .5, W / 2 - h * .22, .7));
      return { wr, fy, h, tone: tn(win), row, at: row ? [[-e, -.018, .96], [e, -.018, .96], [-d, 0, 1], [d, 0, 1]] : [[-h * .19, -.08, .8], [h * .19, -.08, .8], [-d, 0, 1], [d, 0, 1]] };
    }
    function start() {
      const who = [0, 1, 2, 3].sort(() => Math.random() - .5), C = Rocks.get(Wear.read(lose.k).rock); zoom = 1; tilt = 0; wave = 9; front.clear(); fly.clear(); rings = [];
      lane = { who, air: [0, 0, 0, 0], shout: ["Let's go!", "Yes!!", "So strong!", "Woohoo!"].sort(() => Math.random() - .5), ash: [hue([C.low, GREY], .86), hue([C.high, "#a49ca6"], .84)], bumps: Array.from({ length: 5 }, () => rnd(0, TAU)), back: null, crown: 0, gift: 0, petals: Array.from({ length: 34 }, () => ({ x: rnd(0, 1), y: rnd(-1, 1), v: rnd(.05, .13), s: rnd(3, 6.5), a: rnd(0, TAU), c: Math.random() < .7 ? "#ffb7cf" : "#ffe08a" })),
        bits: parts.slice().sort(() => Math.random() - .5).slice(0, 11).map((p, i) => ({ p: p.p, cx: p.cx, cy: p.cy, u: (i / 10 - .5) * 2.1 + rnd(-.08, .08), low: rnd(0, 1), k: rnd(.24, .46), a: rnd(0, TAU), up: 0, vy: 0, w: 0, burnt: .8, cool: .5 })) };
    }
    /* the parts of the scene that never move are drawn once */
    function setting() {
      const b = lane.back; if (b && b.w === W && b.h === H && b.d === cv.width) return b.c; const d = cv.width / W, s = pen(cv.width, cv.height), g = s.getContext("2d"), hz = H * .7, r0 = c; g.setTransform(d, 0, 0, d, 0, 0); lane.back = { w: W, h: H, d: cv.width, c: s };
      const sky = g.createLinearGradient(0, 0, 0, hz); [[0, "#120a2c"], [.42, "#4b1c5c"], [.76, "#c1475c"], [1, "#ffb25e"]].forEach(([k, v]) => sky.addColorStop(k, v)); g.fillStyle = sky; g.fillRect(0, 0, W, hz + 2); g.fillStyle = "#fff"; for (let i = 0; i < 60; i++) { g.globalAlpha = .25 + .6 * Math.abs(Math.sin(i * 7.7)); const v = 1 + i % 3 * .6; g.fillRect((i * 197.3) % W, (i * 83.1) % (hz * .5), v, v); } g.globalAlpha = 1;
      const sun = g.createRadialGradient(cx, hz, 0, cx, hz, H * .5); sun.addColorStop(0, "rgba(255,240,190,1)"); sun.addColorStop(.38, "rgba(255,214,130,.95)"); sun.addColorStop(.4, "rgba(255,190,110,.5)"); sun.addColorStop(1, "rgba(255,150,90,0)"); g.fillStyle = sun; g.fillRect(0, 0, W, hz);
      [["#7c2a52", .2, .1], ["#4a1a40", .12, .05]].forEach(([col, up, low], j) => { g.fillStyle = col; g.beginPath(); g.moveTo(-10, hz + 4); for (let i = 0; i <= 12; i++) { const x = i / 12, side = Math.abs(x - .5) * 2; g.lineTo(x * W, hz - H * (low * .4 + up * side * (.75 + .5 * Math.abs(Math.sin(i * 2.7 + j * 1.9))))); } g.lineTo(W + 10, hz + 4); g.fill(); });
      const ground = g.createLinearGradient(0, hz, 0, H); [[0, "#8b6f78"], [.22, "#6c5b69"], [1, "#2a2030"]].forEach(([k, v]) => ground.addColorStop(k, v)); g.fillStyle = ground; g.fillRect(0, hz, W, H - hz); const warm = g.createRadialGradient(cx, hz, 0, cx, hz, W * .5); warm.addColorStop(0, "rgba(255,190,120,.55)"); warm.addColorStop(1, "rgba(255,150,100,0)"); g.save(); g.beginPath(); g.rect(0, hz, W, H - hz); g.clip(); g.fillStyle = warm; g.fillRect(0, hz, W, H - hz);
      for (let i = 0; i < 90; i++) { const v = Math.pow((i * .618) % 1, 1.4), y = hz + v * (H - hz), x = (i * 131.7) % W, l = 10 + 46 * v; g.globalAlpha = .3; g.fillStyle = i % 2 ? "#b9a9b2" : "#1f1726"; g.beginPath(); g.ellipse(x, y, l, 1 + 3 * v, 0, 0, TAU); g.fill(); } g.restore(); return s;
    }
    function parade(dt) {
      if (!lane) start(); all += dt; t += dt; const P = spots(), { wr, fy, h, tone } = P, floor = () => fy, back = cx - dir * (W / 2 + wr * 1.7), go = lim(t / ENTER, 0, 1), roll = 1 - Math.pow(1 - go, 2.1), late = Math.max(0, t - ENTER), X = mix(back, cx, roll) + (late ? dir * wr * .22 * Math.exp(-late * 3.4) * Math.sin(late * 7) : 0), here = t > ENTER, v = here ? 0 : 1 - go * .8;
      shake = Math.max(0, shake - dt * 42); white = Math.max(0, white - dt * 3.6); c.save(); if (shake) c.translate(rnd(-shake, shake), rnd(-shake, shake)); c.drawImage(setting(), 0, 0, W, H);
      /* beams of light turning behind the winner */
      const lit = .1 + .11 * lim(late * 2, 0, 1), far = Math.hypot(W, H); c.save(); c.beginPath(); c.rect(-20, -20, W + 40, H * .7 + 20); c.clip(); c.globalCompositeOperation = "lighter"; c.globalAlpha = lit; c.fillStyle = tint(tone, 2); c.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + all * .16; c.moveTo(cx, H * .68); c.lineTo(cx + Math.cos(a) * far, H * .68 + Math.sin(a) * far); c.lineTo(cx + Math.cos(a + .2) * far, H * .68 + Math.sin(a + .2) * far); } c.fill(); c.restore();
      /* lanterns on a string */
      const hang = x => H * (.015 + .1 * (1 - Math.pow((x / W - .5) * 2, 2))) * (H < 520 ? .5 : 1), many = Math.max(6, Math.min(12, Math.round(W / 120))); c.strokeStyle = "#1c0d26"; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 24; i++) c[i ? "lineTo" : "moveTo"](i / 24 * W, hang(i / 24 * W)); c.stroke(); for (let i = 0; i < many; i++) { const x = (i + .5) / many * W, s = Math.min(15, H * .017); c.save(); c.translate(x, hang(x)); c.rotate(.13 * Math.sin(all * 1.6 + i)); const g = c.createRadialGradient(0, s * 1.7, 0, 0, s * 1.7, s * 4); g.addColorStop(0, "rgba(255,190,90,.6)"); g.addColorStop(1, "rgba(255,150,70,0)"); c.fillStyle = g; c.fillRect(-s * 4, -s * 2.3, s * 8, s * 8); c.fillStyle = "#e2463c"; c.beginPath(); c.ellipse(0, s * 1.7, s * .95, s * 1.1, 0, 0, TAU); c.fill(); c.fillStyle = "#ffcf6b"; c.beginPath(); c.ellipse(0, s * 1.7, s * .4, s * .95, 0, 0, TAU); c.fill(); c.fillStyle = "#3a1636"; c.fillRect(-s * .4, s * .4, s * .8, s * .26); c.fillRect(-s * .4, s * 2.7, s * .8, s * .26); c.restore(); }
      /* the dealers. They jump higher as the rock goes by, and all together when it stops */
      const wild = late > .05 && late < 2.6 ? 1.45 : 1; P.at.forEach(([x, up, z], i) => {
        const near = Math.exp(-(((X - cx - x) / (h * .5)) ** 2)), p = still ? Crowd.still(i) : Crowd.cheer(all, i, wild + .7 * near * v), y = fy + up * H - H * .012, tall = h * z, px = cx + x; c.fillStyle = `rgba(20,10,26,${.42 - p.lift * 1.6})`; c.beginPath(); c.ellipse(px, y, tall * (.2 - p.lift * .5), tall * .026, 0, 0, TAU); c.fill();
        if (lane.air[i] > 0 && !p.lift && dt) for (let j = 0; j < 5; j++) fly.add("dust", px + rnd(-.1, .1) * tall, y, rnd(-90, 90), -rnd(10, 60), tall * rnd(.016, .035), rnd(.3, .6), { c: ASH[j % 3] }); lane.air[i] = p.lift;
        Crowd.draw(c, lane.who[i], p, px, y, tall, x > 0);
      });
      /* what they throw: hearts and stars */
      if (dt && Crowd.ok) { lane.gift -= dt * (here ? 1 : 1.8); if (lane.gift < 0) { lane.gift = rnd(.12, .3); const i = Math.floor(rnd(0, 4)), [x, up, z] = P.at[i], heart = Math.random() < .6; fly.add("gift", cx + x + rnd(-.16, .16) * h, fy + up * H - h * z * rnd(1, 1.08), rnd(-14, 14), -rnd(.05, .11) * H, Math.max(1.6, h / 150) * rnd(.8, 1.3), rnd(1.2, 2), { pic: Crowd.gift(heart ? "heart" : "star", heart ? ["#ff5f8f", "#ff8fb5"][i % 2] : "#ffd95e") }); } }
      /* the ashes, with a glowing track where the winner has been */
      const wide = Math.min(W * .4, wr * 4.4), deep = wr * .9, mound = x => { const u = (x - cx) / wide; if (Math.abs(u) > 1) return 0; const e = Math.pow(1 - u * u, 1.5), b = lane.bumps, n = .78 + .13 * Math.sin(u * 7 + b[0]) + .1 * Math.sin(u * 17 + b[1]) + .05 * Math.sin(u * 41 + b[2]), gone = lim((X - x) * dir / wr + .4, 0, 1); return deep * e * n * (1 - .55 * gone); }, Y = fy - mound(X) * .5 - wr;
      const heap = (k, d) => { c.beginPath(); c.moveTo(cx - wide, fy + 8 + d); for (let x = cx - wide; x <= cx + wide; x += 6) c.lineTo(x, fy + d + 7 - mound(x) * k); c.lineTo(cx + wide, fy + 8 + d); c.quadraticCurveTo(cx, fy + d + deep * .9, cx - wide, fy + 8 + d); c.fill(); }; c.fillStyle = lane.ash[1]; heap(1, 0);
      const bit = b => { const x = cx + b.u * wide * .8, by = fy + b.low * wr * .3 - mound(x) * (b.low > .5 ? .2 : .75) - b.up; if (dt && !b.hit && (X - x) * dir > -wr * .7) { b.hit = 1; b.vy = rnd(260, 620) * H / 860; b.w = rnd(-7, 7); } if (b.vy || b.up) { b.up += b.vy * dt; b.vy -= 1700 * H / 860 * dt; b.a += b.w * dt; if (b.up <= 0) { b.up = 0; b.vy = b.vy < -160 ? -b.vy * .3 : 0; } } chunk({ p: b.p, cx: b.cx, cy: b.cy, x, y: by, z: b.k * wr / RAD, a: b.a, burnt: b.burnt, cool: b.cool }); }; lane.bits.forEach(b => { if (b.low <= .5) bit(b); });
      c.fillStyle = lane.ash[0]; heap(.6, 3); const x0 = Math.max(cx - wide, Math.min(X, back)), x1 = Math.min(cx + wide, Math.max(X, back)); if (x1 > x0) { const g = c.createLinearGradient(dir > 0 ? x0 : x1, 0, X, 0); g.addColorStop(0, tint(tone, 1, .25)); g.addColorStop(1, tint(tone, 2, .95)); c.strokeStyle = g; c.lineWidth = Math.max(3, wr * .1); c.lineCap = "round"; c.beginPath(); for (let x = x0, i = 0; x <= x1; x += 6, i++) c[i ? "lineTo" : "moveTo"](x, fy + 6 - mound(x) * .52); c.stroke(); }
      for (let i = 0; i < 26; i++) { const x = cx + Math.sin(i * 5.3) * wide, y = fy + 8 + Math.abs(Math.sin(i * 9.1)) * wr * .34 - mound(x) * .4; c.globalAlpha = .35 + .5 * Math.abs(Math.sin(all * 1.7 + i * 1.3)); c.fillStyle = i % 3 ? "#ff8a3c" : "#ffd27a"; c.fillRect(x, y, 2.4, 2.4); } c.globalAlpha = 1; lane.bits.forEach(b => { if (b.low > .5) bit(b); });
      /* the winner, throwing up ash as it goes */
      if (dt && !here && Math.abs(X - cx) < wide * 1.25) { for (let i = Math.floor(230 * dt + Math.random()); i > 0; i--) fly.add("dust", X + rnd(-.6, .5) * wr, fy, -dir * rnd(20, 330) * v + rnd(-40, 40), -rnd(40, 420) * H / 860, wr * rnd(.07, .24), rnd(.5, 1.2), { g: 380, c: ASH[Math.floor(rnd(0, 3))] }); for (let i = Math.floor(70 * dt + Math.random()); i > 0; i--) front.add("spark", X, fy, -dir * rnd(-60, 420), -rnd(80, 560) * H / 860, rnd(1.6, 3.4), rnd(.3, .8), { g: 1100, tone }); }
      if (dt && Math.random() < dt * 7) fly.add("dust", cx + rnd(-.8, .8) * wide, fy - 4, rnd(-12, 12), -rnd(24, 60), wr * rnd(.08, .16), rnd(1.4, 2.4), { c: "#a99ca6" });
      fly.step(dt); front.step(dt, floor); if (dt && !here) trail(win, wr, dir, win.heat * (1 - go * .5), dt, X, Y); fly.draw(c, "dust"); const up = lim(late / .4, 0, 1), jump = still ? 0 : Math.abs(Math.sin(late * 5.4)) * wr * .55 * (late > .2 ? Math.max(.12, Math.exp(-(late - .2) * .8)) : 0), y = Y - jump, top = late > .22 || still;
      glow(c, X, y, wr, Math.max(.35, win.heat * (here ? .7 : 1)), tone); if (here) blaze(c, X, y, wr, Math.PI / 2, Math.max(win.heat, .2), tone, all, .18 + .34 * up); else blaze(c, X, y, wr, dir > 0 ? 0 : Math.PI, win.heat, tone, all, 1.1 - .3 * go); fly.draw(c, "fire");
      if (top && !lane.crown) { lane.crown = 1; if (!still) { ring(X, y); for (let i = 0; i < 46; i++) { const a = rnd(0, TAU), q = rnd(200, 760) * H / 860; front.add("spark", X, y - wr * .6, Math.cos(a) * q, Math.sin(a) * q - 160, rnd(2, 4.5), rnd(.4, .9), { g: 1100 }); } } } rock(c, spr(win, top ? "happy" : "fierce", top ? { crown: 1 } : undefined), X, y, wr, (X - cx) / wr, here ? win.heat * Math.max(0, .5 - late * .4) : win.heat, { tone });
      /* the one that lost, very small now, climbs out of its own ashes */
      const pop = lim((late - .75) / .35, 0, 1), big1 = pop * (1 + .35 * Math.sin(pop * Math.PI)), tr = wr * .36, tx = cx - dir * (wr + tr * 1.25), ty = fy + H * .022; if (pop > 0) { rock(c, spr(lose, "oops", { bare: 1 }), tx, ty - tr * big1 + (still ? 0 : Math.sin(all * 3) * 1.2), tr * Math.max(.05, big1), 0, 0); c.fillStyle = lane.ash[0]; c.beginPath(); c.ellipse(tx, ty + 1, tr * 1.25, tr * .3, 0, 0, TAU); c.fill(); const hs = spr(lose, "", { hat: 1 }); if (hs.hat) { const q = lim((late - .95) / .55, 0, 1); rock(c, hs, tx, mix(-H * .1, ty - tr, q * q), tr, (1 - q) * dir * 5, 0); } }
      fly.draw(c, "gift"); front.draw(c); rings = rings.filter(x => (x.t += dt) < .7); rings.forEach(x => { const f = x.t / .7; c.strokeStyle = tint(tone, 3, 1 - f); c.lineWidth = wr * .22 * (1 - f); c.beginPath(); c.arc(x.x, x.y, wr + f * W * .3, 0, TAU); c.stroke(); });
      if (!still && Crowd.ok) P.at.forEach(([x, up, z], i) => { const at = lane.said = lane.said || [], turn = P.row ? 1 : i > 1; if (!turn) return; if (!at[i] && (X - cx - x) * dir > -h * .3) at[i] = t; const s = at[i] ? t - at[i] : 0; if (!s || s > 1.15) return; const a = s < .14 ? s / .14 * 1.1 : s > 1.02 ? (1.15 - s) / .13 : 1; Crowd.bubble(c, lane.shout[i], cx + x, fy + up * H - h * z * 1.13, Math.max(13, Math.min(20, h * .056)), Math.max(.01, a), 8, W - 8); });
      lane.petals.forEach(p => { p.y += p.v * dt; if (p.y > 1.05) { p.y = -.05; p.x = rnd(0, 1); } const x = (p.x + .03 * Math.sin(all * .9 + p.a)) * W, y = p.y * H; if (y < -10) return; c.save(); c.translate(x, y); c.rotate(p.a + all * 1.3); c.scale(1, .55 + .4 * Math.sin(all * 2.6 + p.a)); c.fillStyle = p.c; c.beginPath(); c.ellipse(0, 0, p.s, p.s * .62, 0, 0, TAU); c.fill(); c.restore(); }); confetti(dt); c.restore();
      if (wiped && wiped < 2) { wiped = 1 + t / .5; if (wiped < 2) sweep(wiped); } if (white > .01) { c.fillStyle = `rgba(255,255,255,${white * .88})`; c.fillRect(0, 0, W, H); }
      if (t > .1 && !lane.loud) { lane.loud = 1; if (!still) Sound.cheer(0); } if (here && lane.loud < 2) { lane.loud = 2; if (!still) Sound.cheer(1); } if (late > .25) say();
    }
    function say() {
      if (ended) return; ended = 1; if (!still) Sound.over(res); const f = foe.n, kph = v => `${Math.round(v)}\u00a0km/h`, head = res > 0 ? `You smashed ${n(f)}'s rock!` : res < 0 ? `${n(f)}'s rock smashed yours` : "It's a draw", why = foe.left ? `${n(f)} left before the end, so nobody was pushing it.` : res ? `${kph(res > 0 ? me.kmh : foe.kmh)} beats ${Math.round(res > 0 ? foe.kmh : me.kmh)}.` : `Both rocks cracked at ${kph(me.kmh)}.`;
      q(".swords").innerHTML = `<h2>${head}</h2><p>${why}</p><button class="go">See the scores <kbd>Enter</kbd></button>`; q(".skip").hidden = true; q(".swords .go").onclick = close; q(".swords .go").focus({ preventScroll: true });
    }
    function close() { if (shut) return; if (res === null) { const f = o.final(); foe = Object.assign(foe, { kmh: f.kmh, heat: f.heat }); if (o.told) o.told(f.left ? 1 : Math.sign(me.kmh - f.kmh)); } if (!ended) Sound.stop(); shut = 1; cancelAnimationFrame(raf); clearTimeout(raf); removeEventListener("keydown", key, true); document.body.classList.remove("smashing"); el.remove(); if (was && was.isConnected && was.focus) was.focus({ preventScroll: true }); if (o.done) o.done(); }
    const mute = () => { Sound.toggle(); q(".snd").outerHTML = Sound.button(); q(".snd").onclick = mute; };
    /* only Esc skips it, because Enter may still be on its way from the last answer */
    function key(e) { e.stopImmediatePropagation(); if (["Enter", " ", "Escape"].includes(e.key)) { if (e.key !== "Escape" && document.activeElement === q(".snd")) return; e.preventDefault(); if (!e.repeat && (ended || e.key === "Escape")) close(); } else if (e.key === "m" || e.key === "M") mute(); else if (e.key === "Tab") { e.preventDefault(); const l = [q(".swords .go") || q(".skip"), q(".snd")]; l[document.activeElement === l[0] ? 1 : 0].focus(); } }
    /* everything has already happened: the winner standing in the pieces */
    let tries = 0; function picture() { if (shut) return; size(); const ready = ++tries > 20 || [me, foe].every(x => ["fierce", "oops"].every(m => spr(x, m).ok) && spr(x, "scared", { bare: 1 }).ok && spr(x, "happy", { crown: 1 }).ok) && Crowd.ok; if (!ready || !decide()) { raf = setTimeout(picture, 150); return; } finish(big(me), big(foe)); if (res) Sound.shatter(); Sound.over(res); front.clear(); fly.clear(); rings = []; stones = []; if (res) { to(6); lane = null; } const show = () => { size(); white = shake = beams = flip = 0; rings = []; zoom = 1; t = 3.6; frame(0); }; show(); speeds(1); addEventListener("resize", function f() { if (shut) return removeEventListener("resize", f); show(); }); }
    /* if the ending can't be drawn, you still get told who won */
    function plain() { if (shut) return; if (res === null && !decide()) { raf = setTimeout(plain, 150); return; } Sound.stop(); el.classList.add("met"); speeds(1); say(); }
    function loop(now) { raf = requestAnimationFrame(loop); if (document.hidden) { last = now; return; } size(); const gone = last ? (now - last) / 1000 : .016, dt = Math.min(.05, gone); last = now; try { frame(dt); } catch (e) { console.error(e); cancelAnimationFrame(raf); return plain(); }
      PACE.end.see(gone);
    }
    addEventListener("keydown", key, true); q(".skip").onclick = close; q(".snd").onclick = mute; if (!still) Sound.rush(RUSH * SLOW + RUSH * (1 - SLOW) / CRAWL); q(".skip").focus({ preventScroll: true }); if (still) picture(); else raf = requestAnimationFrame(loop); return { el, close };
  }
  /* get the pictures ready a little early, so the ending starts without a wait */
  const ready = k => { ["fierce", "scared", "oops"].forEach(m => sprite(k, m, 768)); ["scared", "oops"].forEach(m => sprite(k, m, 768, { bare: 1 })); sprite(k, "", 768, { hat: 1 }); sprite(k, "happy", 768, { crown: 1 }); };
  /* the drawing tools, for the other games (plunge.js) */
  const kit = { TAU, FONT, RAD, rnd, mix, lim, ease, calm, pace, pen, hue, sprite, loaded: () => loads, rock, glow, tint, blaze, bits, zap, bolt, tongue, pine, lump, toneOf };
  return { scene, smash, ready, calm, kit };
})();
