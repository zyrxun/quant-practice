/* Avalanche: a game for up to eight. Everyone gets the same questions and a rock, and the rocks fall from space to the village through five places.
   Right answers move your rock on. When a place's time is up, the rocks at the back are out, and the rest crash through to the next one. The last rock left wins.
   Each place plays differently (PLACES), and has its own power-up (POWERS): three right in a row gives you one, five in a row turns it gold.
   Computer rocks take the empty spots. Against the computer it works anywhere. Friends play through a live room (live.js), which only works on the website.
   The run itself is an ordinary set of questions, as in a rock clash (clash.js), so what you miss still goes on your review list. The drawing is in plunge.js.

   How a game with friends stays the same for everyone: the places run to one timetable from the shared start. Each player's own app keeps their distance. The computer
   rocks follow a script worked out from the same number as the questions. The first friend still connected is the referee: their app picks what the computer rocks
   throw, and says who's out. All of it travels in the letters and digits of each player's own line in the room (write and read, below). */
window.Fall = (function () {
  "use strict";
  const { $, esc, icon, exhibits } = UI, LENS = [180, 300, 480], N = 8, GAP = 6, SHARE = [.24, .22, .2, .18, .16], CUT = [2, 2, 1, 1, 1], ALL = 15, WARN = 2, SWALLOW = 2.9, mix = (a, b, t) => a + (b - a) * t, fine = () => matchMedia("(pointer:fine)").matches;
  const PLACES = [
    { id: "space", n: "Space", rule: "Every right answer in a row floats you further, up to 20 m.", back: "The meteors", to: "into the clouds" },
    { id: "clouds", n: "The clouds", rule: "A wrong answer gets you struck by lightning, and you lose 10 m.", back: "The storm", to: "onto the peaks" },
    { id: "peaks", n: "The snowy peaks", s: "Snowy peaks", rule: "The snow hides everyone else, so you won't know if you're safe.", back: "The avalanche", to: "into the forest" },
    { id: "forest", n: "The forest", rule: "A quick right answer surfs the slime for 15 m. A slow one gets 10 m.", back: "The slime", to: "into the village" },
    { id: "village", n: "The village", rule: "The gate is closing, and only the rock in front gets through.", back: "The gate", to: "" }
  ];
  /* a power-up is the place's own, whichever place you use it in. Kind 5 is one that bounced back off a gold shield, 6 says something was blocked, 7 that a computer rock has a shield */
  const POWERS = [["Meteor", "Hits the rock just ahead of you", "Hits every other rock"], ["Lightning", "Hits whoever's in front", "Hits every other rock"], ["Ice wall", "Stops the rock closest to you", "Stops every other rock"], ["Slime", "Slimes the rock ahead, and you slide 15 m", "Slimes everyone, and you slide 15 m"], ["Rocket", "Shoots you forward", "Shoots you forward and knocks them back"]], SHIELD = ["Shield", "Blocks the next attack", "Sends the next attack back"], SAY = ["Meteor", "Lightning", "Ice wall", "Slime", "Rocket", "Your attack bounced back"];
  /* the computer: how long the best and the worst of its rocks take compared with a test's own pace, how often they're right, and how often they use what they earn */
  const LV = { easy: { w: "Easy", s: "Four choices, slow rocks", pace: [1.15, 2.3], ok: [.86, .6], use: .5 }, mid: { w: "Medium", s: "Four choices, faster rocks", pace: [.8, 1.6], ok: [.92, .7], use: .75 }, hard: { w: "Hard", s: "Type the numbers, very fast rocks", pace: [.5, 1], ok: [.96, .82], use: 1 } }, LVS = Object.keys(LV);
  const NAMES = ["Chunk", "Crumbles", "Sir Rolls", "Lumpy", "Dusty", "Kevin", "Boulder", "Wobbles", "Nugget", "Gravel"], LOOKS = ["111000", "930000", "687000", "222000", "433000", "544000", "755000", "866000", "a20000", "360000"];
  const th = n => n + (["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || "th"), plural = (n, w) => `${n} ${n === 1 ? w : w + "s"}`, hex = v => (v & 15).toString(16);

  /* ---------- the timetable ---------- */
  const tables = {}, table = f => { if (tables[f]) return tables[f]; let t = 0; return (tables[f] = SHARE.map(x => { const a = t, b = a + Math.round((f - GAP * 4) * x); t = b + GAP; return { a, b }; })); };
  function phase(T, t) {
    if (t < 0) return { k: "wait", r: 0, u: t, p: 0, left: -t };
    for (let r = 0; r < 5; r++) { const { a, b } = T[r]; if (t < b) return { k: "play", r, u: t - a, p: Math.max(0, (t - a) / (b - a)), left: b - t, len: b - a }; if (r < 4 && t < T[r + 1].a) return { k: "gap", r, u: t - b, p: 1, left: T[r + 1].a - t }; } return { k: "end", r: 4, u: t - T[4].b, p: 1, left: 0 };
  }
  /* how far an answer takes you. row is how many in a row you had before it */
  const worth = (r, ok, row, quick) => (r === 0 ? (ok ? 10 + 2 * Math.min(row, 5) : -5) : r === 1 ? (ok ? 10 : -10) : r === 3 ? (ok ? (quick ? 15 : 10) : -5) : ok ? 10 : -5);
  const fast = d => Math.max(2.5, Clash.pace(d) * .75);

  /* ---------- the computer rocks. Everything they'll answer, and when they'd use a power-up, is worked out before the start ---------- */
  function script(d, i, q, T) {
    const L = LV[d.lv] || LV.mid, dice = Duel.dice(d.s, 500 + i), base = Math.max(2, Clash.pace(d)), pace = mix(L.pace[0], L.pace[1], q), good = mix(L.ok[0], L.ok[1], q), l = []; let row = 0, held = 0;
    const use = (t, gold) => { if (dice() > L.use) return; const x = dice(), y = dice(); for (let r = 0; r < 5; r++) { if (t < T[r].b - 2.5) { l.push({ t: Math.max(t, T[r].a + 1.5 + y * 3), use: 1, gold, x }); return; } } };
    T.forEach((R, r) => { let t = R.a + dice() * base * .4; for (let n = 0; n < 200; n++) { const s = base * pace * (.55 + dice() * .9), ok = dice() < good; t += s; if (t >= R.b) break; l.push({ t, add: worth(r, ok, row, s < fast(d)), ok }); if (ok) { row++; if (row === 3 && !held) { if (dice() < .25) held = 1; else { use(t + 1 + dice() * 3, 0); row = 0; } } else if (row === 5 && held) { use(t + 1 + dice() * 2, 1); row = held = 0; } } else row = held = 0; t += ok ? .6 : 2.6; } }); return l;
  }

  /* ---------- the game that's on now. st is the part that's saved with the run ---------- */
  let G = null;
  const blank = () => ({ n: 0, r: 0, d: Array(N).fill(0), m: Array(N).fill(0), row: Array(N).fill(0), sh: Array(N).fill(0), out: Array(N).fill(0), ev: [], my: { row: 0, hold: null, q: 0 }, fun: Jokes.blank() });
  /* something worth a joke: the picture draws it, and it counts for the silly awards */
  const note = (g, m) => { g.log.push(m); Jokes.count(g.st.fun || (g.st.fun = Jokes.blank()), m, g.me); };
  /* people first, in an order everyone's app agrees on, then the computer */
  function seats(d, people) {
    const T = table(d.f), l = people.slice(0, N).map((p, i) => Object.assign({ i }, p)), free = N - l.length, dice = Duel.dice(d.s, 499), names = NAMES.map((n, i) => [n, LOOKS[i], dice()]).sort((a, b) => a[2] - b[2]), taken = new Set(l.map(p => p.n)), order = Array.from({ length: free }, (_, i) => [(i + .5) / Math.max(1, free), dice()]).sort((a, b) => a[1] - b[1]);
    const left = names.filter(x => !taken.has(x[0])); for (let i = l.length, j = 0; i < N; i++, j++) l.push({ i, bot: 1, n: left[j][0], k: left[j][1], plan: script(d, i, order[j][0], T) }); return l;
  }
  function build(d, people, me, st, more) { const g = Object.assign({ d, key: Duel.keyOf(d), T: table(d.f), me, st: st || blank(), pub: [], log: [], seats: seats(d, people) }, more); g.at = {}; index(g); return g; }
  function index(g) { g.at = {}; g.seats.forEach(s => (s.plan || []).forEach(x => { const n = Math.ceil(x.t * 10); (g.at[n] = g.at[n] || []).push([s.i, x]); })); }
  const alive = g => g.seats.filter(s => !g.st.out[s.i]).map(s => s.i), order = g => alive(g).sort((a, b) => g.st.d[b] - g.st.d[a] || g.st.m[b] - g.st.m[a] || a - b);
  const people = g => g.seats.filter(s => !s.bot), clock = g => (g.solo ? (Date.now() - g.start) / 1000 : (Race.now() - g.start) / 1000);

  /* ---------- power-ups ---------- */
  function aim(g, i, kind) { const l = order(g), at = l.indexOf(i); if (at < 0 || l.length < 2 || kind === 4) return -1; if (kind === 1) return at ? l[0] : l[1]; if (kind === 2) return l.filter(x => x !== i).sort((a, b) => Math.abs(g.st.d[a] - g.st.d[i]) - Math.abs(g.st.d[b] - g.st.d[i]) || a - b)[0]; if (kind === 3) return at ? l[at - 1] : -1; return at ? l[at - 1] : l[at + 1]; }
  /* the rock at the back mostly gets something to throw, and the one in front mostly gets a shield. x is a throw of the dice */
  const shields = (g, i, x) => { if (g.st.r === 4) return false; const l = order(g), at = l.indexOf(i); return x < (at === 0 ? .7 : at === l.length - 1 ? .1 : .35); };
  const hurts = e => (e.kind === 3 || e.kind === 4 ? 10 : e.big ? 20 : 15), idOf = e => [e.from, e.kind, e.to, Math.round(e.t * 10)].join();
  function fire(g, i, gold, t) { const l = order(g), kind = g.st.r, last = l[l.length - 1] === i && l.length > 2, e = { from: i, kind, gold: gold ? 1 : 0, to: gold ? ALL : aim(g, i, kind), big: kind === 4 ? (l[0] === i ? 0 : 1) : last ? 1 : 0, t: Math.round(t * 10) / 10 }; if (e.to < 0) e.to = i; add(g, e, 1); return e; }
  /* something was used. mine says it happened in this app, so the others need to hear about it */
  function add(g, e, mine) {
    const id = idOf(e), st = g.st; if (st.ev.some(x => x.id === id)) return; Object.assign(e, { id, r: st.r }); st.ev.push(e); if (st.ev.length > 30) st.ev.shift(); if (mine && !g.solo) { g.pub.push(e); g.pub = g.pub.slice(-3); } const s = g.seats[e.from]; if (!s) return;
    if (e.kind === 7) { st.sh[e.from] = e.gold ? 2 : 1; e.done = 1; return; } if (e.kind === 6) { e.done = 1; const x = st.ev.filter(y => !y.done && strikes(g, y, e.from)); x.forEach(y => { y.safe = (y.safe || []).concat(e.from); }); note(g, { k: "block", i: e.from, t: e.t }); return; }
    if ((e.kind === 3 || e.kind === 4) && (s.bot || e.from === g.me)) st.d[e.from] += e.kind === 3 ? 15 : e.big ? 20 : 10; note(g, { k: "throw", e, t: e.t }); if (e.from === g.me) Sound.throwing(e.kind, e.gold); else if (strikes(g, e, g.me)) Sound.warn();
  }
  const strikes = (g, e, i) => i !== e.from && e.kind < 6 && !g.st.out[i] && (e.to === ALL || e.to === i);
  const coming = (g, t) => g.st.ev.filter(e => !e.done && strikes(g, e, g.me) && !(e.safe || []).includes(g.me) && t < e.t + WARN && e.r === g.st.r);
  function land(g, e, live) {
    e.done = 1; if (e.r !== g.st.r || !live) return; const st = g.st;
    g.seats.forEach(s => {
      const i = s.i; if (!strikes(g, e, i)) return; if ((e.safe || []).includes(i)) return;
      if (s.bot && st.sh[i] && Duel.dice(g.d.s, 900 + Math.round(e.t * 10) + i)() < .85) { const back = st.sh[i] > 1; st.sh[i] = 0; note(g, { k: "block", i, t: e.t + WARN }); if (back && e.kind !== 5) add(g, { from: i, kind: 5, gold: 0, big: 0, to: e.from, t: Math.round((e.t + WARN) * 10) / 10 }); return; }
      if (s.bot || i === g.me) st.d[i] = Math.max(0, st.d[i] - hurts(e)); note(g, { k: "hit", i, e, t: e.t + WARN }); if (i === g.me) Sound.struck(e.kind);
    });
  }

  /* ---------- a tenth of a second at a time, so the same things happen however slow a device is ---------- */
  function step(g) {
    const st = g.st, n = ++st.n, t = n / 10, ph = phase(g.T, t), live = ph.k === "play"; if (live && ph.r !== st.r) { st.r = ph.r; st.d.fill(0); st.my.q = t; if (ph.r === 4 && st.my.hold) st.my.hold.sh = 0; g.fresh = 1; }
    if (live) (g.at[n] || []).forEach(([i, x]) => {
      if (st.out[i]) return; if (x.use) { if (!g.boss) return; if (shields(g, i, x.x)) add(g, { from: i, kind: 7, gold: x.gold, big: 0, to: i, t }, 1); else fire(g, i, x.gold, t); return; }
      st.d[i] = Math.max(0, st.d[i] + x.add); if (x.ok) { st.m[i]++; st.row[i]++; } else { st.row[i] = st.sh[i] = 0; note(g, { k: st.r === 1 ? "bolt" : "slip", i, t }); }
    });
    st.ev.forEach(e => { if (!e.done && t >= e.t + WARN) land(g, e, live); }); if (g.solo && (ph.k === "gap" || ph.k === "end")) judge(g, ph.r);
  }
  /* who goes out. The rocks at the back, and if two are level, the one with fewer right answers */
  const due = r => CUT.slice(0, r + 1).reduce((a, b) => a + b, 0), gone = g => g.st.out.filter(Boolean).length;
  function judge(g, r) { let left = N - gone(g); const need = due(r); if (gone(g) >= need) return; const l = order(g); while (gone(g) < need && l.length > 1) g.st.out[l.pop()] = left--; if (r === 4 && l.length === 1) g.st.out[l[0]] = 1; g.told = 0; }
  const over = g => g.st.out.includes(1);
  /* against the computer the rest can be played out at once, so the result is known as soon as you're out */
  function rest(g) { const x = Object.assign({}, g, { st: JSON.parse(JSON.stringify(g.st)), log: [], pub: [] }), quiet = Sound.hush; Sound.hush = 1; for (let i = 0; i < 6000 && !over(x); i++) step(x); Sound.hush = quiet; return x.st; }

  /* ---------- with friends: what goes in each player's line, after the six letters and digits of their look ----------
     which place it's about, 1 when that distance is final, where each rock finished (0 is still in), then the last three things that were thrown */
  const write = g => { const st = g.st, ph = phase(g.T, clock(g)); return hex(st.r) + (ph.k === "gap" || ph.k === "end" ? "1" : "0") + st.out.map(hex).join("") + g.pub.map(e => hex(e.from | (e.big ? 8 : 0)) + hex(e.kind | (e.gold ? 8 : 0)) + hex(e.to) + Math.round(e.t * 10).toString(16).padStart(4, "0")).join(""); };
  function read(b) {
    if (!/^[0-4][01][0-8]{8}([0-9a-f]{7}){0,3}$/.test(b)) return null; const v = x => parseInt(x, 16), ev = []; for (let i = 10; i + 7 <= b.length; i += 7) { const f = v(b[i]), k = v(b[i + 1]), e = { from: f & 7, big: f >> 3, kind: k & 7, gold: k >> 3, to: v(b[i + 2]), t: v(b.slice(i + 3, i + 7)) / 10 }; if (e.to < N || e.to === ALL) ev.push(e); } return { r: +b[0], fin: b[1] === "1", out: [...b.slice(2, 10)].map(Number), ev };
  }
  function listen(g, t) {
    const st = g.st, by = Object.fromEntries(Race.players().map(p => [p.id, p])); let first = 1, ahead = 0, all = 1; const ph = phase(g.T, t);
    people(g).forEach(s => {
      if (s.i === g.me) { first = 0; return; } const p = by[s.id]; if (!p) return; s.on = p.on; s.did = p.d; const x = read(p.b); if (first && p.on) ahead++; if (!x) return;
      st.d[s.i] = x.r === st.r ? Math.max(0, p.s) : 0; st.m[s.i] = p.m; if (p.t > (s.t || 0)) { if (s.t !== undefined && ph.k === "play" && !st.out[s.i]) note(g, { k: st.r === 1 ? "bolt" : "slip", i: s.i, t }); } s.t = p.t; if (p.on && !p.d && !st.out[s.i] && !(x.fin && x.r === ph.r)) all = 0;
      /* you can only be told about things that person did, or that a computer rock did */
      x.ev.forEach(e => { if ((e.from === s.i || (g.seats[e.from] || {}).bot) && Math.abs(t - e.t) < 12 && (e.kind > 4 || e.kind === st.r)) { if (e.t + WARN < t - 1) e.done = 1; add(g, e); } });
      const mine = st.out.filter(Boolean).length; if (x.out.filter(Boolean).length > mine && (ph.k !== "play" || x.out.filter(Boolean).length <= due(ph.r) - CUT[ph.r]) && st.out.every((v, i) => !v || v === x.out[i])) { st.out = x.out; g.told = 0; }
    });
    g.boss = !ahead; if (ph.k === "gap" || ph.k === "end") { if ((g.boss && all) || ph.u > 1.8 + ahead * 1.2) judge(g, ph.r); }
    else if (ph.k === "play" && ph.r && gone(g) < due(ph.r - 1) && ph.u > ahead) judge(g, ph.r - 1);
  }
  let sent = "", when = 0;
  function tell(g) { const P = play(), st = g.st, n = P ? Clash.tally(P) : null, x = { s: st.d[g.me], b: Wear.code() + write(g) }; if (n) Object.assign(x, { i: Math.min(999, n.r + n.w), m: n.r, t: n.w }); const k = JSON.stringify(x), now = Date.now(); if (k === sent || now - when < 180) return; sent = k; when = now; Race.send(x); }

  /* ---------- finding the game ---------- */
  const run = () => (Runner.run && Runner.run.opt && Runner.run.opt.fall ? Runner.run : null), play = () => (run() ? run().parts[0] : null);
  function find() {
    const r = run(), R = Race.room && Race.room();
    if (R && R.v && R.v.start && R.d && R.d.f && (!r || r.opt.race === R.code)) {
      if (G && G.code === R.code) return G; const P = play(); /* someone who had gone before it began, and never answered, is a computer rock */ const l = Race.players().filter(p => p.me || p.on || p.i > 0 || p.b.length > 1).sort((a, b) => (a.id < b.id ? -1 : 1)).slice(0, N), me = l.findIndex(p => p.me); if (me < 0) return null;
      const st = P && P.fall ? P.fall : blank(); G = build(R.d, l.map(p => ({ id: p.id, n: p.me ? "You" : p.n, k: p.me ? Wear.code() : p.k, on: p.on })), me, st, { code: R.code, start: R.v.start, boss: 0 });
      /* joining again in the middle: the computer rocks catch up from where this place began */
      const t = clock(G), ph = phase(G.T, t); if (ph.k === "end" && ph.u > 8) G.old = G.seen = 1; if (t * 10 - st.n > 30 && t > 0) { st.n = Math.floor(G.T[ph.r].a * 10); st.r = ph.r; st.d.fill(0); st.ev = []; } if (P) P.fall = st; return G;
    }
    if (r && !r.opt.race) { if (G && G.key === r.opt.duel) return G; const d = Duel.get(r.opt.duel), P = play(); if (!d) return null; if (!P.fall) P.fall = blank(); return (G = build(d, [{ n: "You", k: Wear.code() }], 0, P.fall, { solo: 1, start: r.opt.at, boss: 1 })); }
    return r ? null : G && (G.solo ? location.hash === "#d-" + G.key : R && R.code === G.code) ? G : (G = null);
  }

  /* ---------- every tenth of a second ---------- */
  let pic = null, bar = "", lastSay = "", sayT = 0;
  const here = g => (run() ? Runner.view === "session" : location.hash === "#d-" + g.key || location.hash === "#r-" + g.code);
  function tick() {
    if (/^#[dr]-/.test(location.hash)) Gags.paint(document); const g = find(); if (!g) { if (pic) { pic.big(0); pic = null; } return; } const st = g.st, now = Date.now(), r = run(), P = play();
    if (g.solo) { if (st.seen && now - st.seen > 2500) { g.start += now - st.seen; if (r) r.opt.at = g.start; } st.seen = now; }      /* against the computer, closing the page stops the clock */
    const t = clock(g), ph = phase(g.T, t); for (let i = 0; i < 900 && st.n < Math.floor(t * 10); i++) step(g);
    if (!g.solo) { listen(g, t); if (t > 0) tell(g); } if (over(g) && !g.kept) keepResult(g); if (!here(g)) { if (pic) pic.big(0); return; }
    const calm = Roll.calm(), out = st.out[g.me]; if (P && !P.fall) P.fall = st; if (P && r) {
      P.spent = g.T.reduce((n, x) => n + Math.max(0, Math.min(x.b, t) - x.a), 0);
      if (ph.k === "play" && !out) { if (!P.shown || g.fresh) { g.fresh = 0; P.shown = 1; P.qspent = 0; st.my.q = t; const a = P.ans[P.i]; if (a && a.over) return Runner.step(); return Runner.show(1); } const a = P.ans[P.i]; if (a && a.over && now >= (a.hold || 0)) { st.my.q = t; return Runner.step(); } }
      else if (ph.k !== "wait") { if (P.shown) { P.shown = 0; Runner.show(); } if (out && (ph.u > (calm ? 1.5 : SWALLOW) || out === 1)) return hand(g, P); if (g.shownOut !== gone(g)) { g.shownOut = gone(g); Runner.show(); } }
    } else if (g.shownOut !== gone(g) + ph.k + ph.r) { g.shownOut = gone(g) + ph.k + ph.r; const e = $("fallwatch"); if (e) e.innerHTML = Watching(g); }
    if (pic) { pic.big(!calm && !g.shut && (ph.k === "gap" || (ph.k === "end" && !g.seen))); if (ph.k === "end" && (calm ? ph.u > 2.5 : ph.u > 13) && over(g) && !r && !g.seen) finish(); }
    paintBar(g, t, ph);
  }
  /* the run is over for you: keep the answers, then watch */
  function hand(g, P) { P.tally = Clash.tally(P); P.ans.forEach(a => { if (!a) return; if (a.skipped) a.over = false; delete a.hold; delete a.slow; delete a.add; }); delete P.fall; Runner.act.handin(); }
  function finish() { if (!G) return; const g = G; g.seen = 1; if (pic) pic.big(0); if (!over(g) && !g.solo) return; if (g.solo) { G = null; pic = null; } Duel.show(1); }
  /* called by duel.js when the run is handed in */
  function done(d, r, e) { const x = r.parts[0].tally || Clash.tally(r.parts[0]), g = G && G.key === Duel.keyOf(d) ? G : null, st = g ? (g.solo ? rest(g) : g.st) : blank(); d.me = { id: Math.floor(Math.random() * 1679616).toString(36), n: Duel.name() || "A friend", s: g && st.out[g.me] ? 9 - st.out[g.me] : 0, m: x.r, t: x.w, b: "", k: Wear.code() }; d.a = e.id; if (g && g.solo) { d.p = others(g, st); d.fun = prizes(g, st); } Duel.put(d); }
  const others = (g, st) => g.seats.filter(s => s.i !== g.me).map(s => ({ id: s.bot ? "bot" + s.i : Duel.hash(s.id), n: s.n, s: st.out[s.i] ? 9 - st.out[s.i] : 0, m: st.m[s.i], t: 0, b: "", k: s.k, bot: s.bot ? 1 : 0 }));
  /* the silly awards that go with the result: which one, whose, their rock and how many times. The last one can be the rock that kept getting you */
  function prizes(g, st) { const one = (a, i, v) => ({ a, v, me: i === g.me ? 1 : 0, n: g.seats[i].n, k: g.seats[i].k }), l = Jokes.awards(st.fun).map(x => one(...x)), foe = Jokes.nemesis(st.fun); if (foe) l.push(one("nemesis", ...foe)); return l; }
  function keepResult(g) { const d = Duel.get(g.key); if (!d || !d.me) return; g.kept = 1; if (g.solo) return; if (!d.p.length || !d.p.concat(d.me).some(p => p.s === 8)) { d.p = others(g, g.st); d.me.s = 9 - g.st.out[g.me]; d.fun = prizes(g, g.st); Duel.put(d); } if (g.old) Duel.show(1); }

  /* ---------- answering ---------- */
  function answered(P, a) {
    const g = find(); if (!g) return; const st = g.st, my = st.my, t = clock(g), ok = a.ok && !a.skipped, was = st.d[g.me]; a.add = 0;
    if (!a.skipped) { const v = worth(st.r, ok, my.row, t - my.q < fast(g.d)); st.d[g.me] = Math.max(0, was + v); a.add = st.d[g.me] - was; a.quick = ok && st.r === 3 && v > 10 ? 1 : 0; }
    if (ok) { st.m[g.me]++; my.row++; if (my.row === 3 && !my.hold) { my.hold = { sh: shields(g, g.me, Math.random()) ? 1 : 0, gold: 0 }; Sound.prize(0); } else if (my.row === 5 && my.hold && !my.hold.gold) { my.hold.gold = 1; Sound.prize(1); } }
    else if (!a.skipped) { my.row = 0; if (my.hold) { a.lost = my.hold.sh ? "shield" : "power-up"; my.hold = null; } note(g, { k: st.r === 1 ? "bolt" : "slip", i: g.me, t }); }
    st.row[g.me] = my.row; Sound[ok ? "faster" : a.skipped ? "skip" : "slower"](); if (!ok && !a.skipped) { if (st.r === 1) Sound.struck(1); else Sound.banana(); } a.hold = Date.now() + (ok ? (Runner.run.opt.tap ? 480 : 650) : 2600); if (!g.solo) { when = 0; tell(g); }
  }
  /* the power button */
  const hold = g => { const h = g.st.my.hold; if (!h) return null; const x = h.sh ? SHIELD : POWERS[g.st.r]; return { n: x[0], s: h.gold ? x[2] : x[1], sh: h.sh, gold: h.gold }; };
  function use() {
    const g = find(); if (!g) return; const t = clock(g), ph = phase(g.T, t), my = g.st.my, h = my.hold; if (!h || ph.k !== "play" || g.st.out[g.me]) return;
    if (h.sh) { const l = coming(g, t); if (!l.length) return say("Nothing's coming for you yet."); l.forEach(e => { e.safe = (e.safe || []).concat(g.me); }); const from = l[0].from, at = Math.round(t * 10) / 10; if (h.gold) add(g, { from: g.me, kind: 5, gold: 0, big: 0, to: from, t: at }, 1); else add(g, { from: g.me, kind: 6, gold: 0, big: 0, to: from, t: at }, 1); if (h.gold) note(g, { k: "block", i: g.me, t }); Sound.block(); say(h.gold ? "Blocked, and sent back!" : "Blocked!"); }
    else { if (ph.left < WARN + .3) return say("Too late here. Use it in the next place."); const e = fire(g, g.me, h.gold, t), to = g.seats[e.to]; say(e.kind === 4 || (e.kind === 3 && (!to || e.to === g.me)) ? `${POWERS[e.kind][0]}! +${e.kind === 3 ? 15 : e.big ? 20 : 10} m` : e.to === ALL ? `${POWERS[e.kind][0]} at everyone!` : st2(g) ? `${POWERS[e.kind][0]} thrown!` : `${POWERS[e.kind][0]} at ${to.n}!`); }
    my.hold = null; my.row = 0; g.st.row[g.me] = 0; bar = ""; if (!g.solo) { when = 0; tell(g); }
  }
  const st2 = g => g.st.r === 2;      /* in the snow you aren't told who you hit */
  function say(w) { lastSay = w; sayT = Date.now(); bar = ""; }

  /* ---------- what the picture needs to know ---------- */
  /* what has just happened to each rock. A hit counts over a slip */
  function hurts2(g, t) { const l = []; for (let j = g.log.length - 1, n = 0; j >= 0 && n < 60; j--, n++) { const m = g.log[j], k = m.k === "hit" ? m.e.kind : m.k === "slip" ? 6 : m.k === "bolt" ? 7 : -1; if (k < 0 || t < m.t || t - m.t > Gags.LEN[k]) continue; const o = l[m.i]; if (!o || (o.k === 6 && k !== 6)) l[m.i] = { k, u: t - m.t, id: `${m.i},${Math.round(m.t * 10)}` }; } return l; }
  /* the joke about it, or nothing if it isn't worth one. how is good or bad when it's about you. In the snow you aren't told who did what */
  function joke(g, m) {
    const hid = st2(g) && !g.st.out[g.me], nm = i => (i === g.me ? "you" : hid ? "someone" : (g.seats[i] || {}).n || "someone"); if (m.k === "block") return hid && m.i !== g.me ? null : { id: "b" + m.i + Math.round(m.t * 10), w: Jokes.block(m.i + "," + Math.round(m.t * 10), nm(m.i)), how: m.i === g.me ? "good" : "" };
    if (m.k !== "hit") return null; const e = m.e, all = e.to === ALL && e.kind < 5, mine = m.i === g.me || (all && e.from !== g.me && !g.st.out[g.me] && !(e.safe || []).includes(g.me)); if (hid && !mine && !(all && e.from === g.me)) return null;
    return { id: e.id, w: Jokes.hit(e, nm(e.from), nm(m.i), all), how: mine ? "bad" : e.from === g.me ? "good" : "" };
  }
  function view() {
    const g = G; if (!g) return null; const st = g.st, still = Roll.calm(), hurt = hurts2(g, clock(g)), t = clock(g), ph = phase(g.T, t), l = order(g), out = st.out[g.me], hide = ph.k === "play" && ph.r === 2; return {
      key: g.code || g.key, t, ph: ph.k, r: ph.r, u: ph.u, p: ph.p, left: ph.left, hide: hide && !out, me: g.me, cut: CUT[ph.r], out, rank: l.indexOf(g.me) + 1, n: l.length, over: over(g), swallow: SWALLOW, gap: GAP, last: gone(g) >= due(ph.r), place: PLACES[ph.r], next: PLACES[ph.r + 1],
      rocks: g.seats.map(s => ({ i: s.i, n: s.n, k: s.k, me: s.i === g.me, d: st.d[s.i], out: st.out[s.i], off: !s.bot && s.i !== g.me && s.on === false, row: st.row[s.i], fx: hurt[s.i] && (still ? { k: hurt[s.i].k, u: .9, id: "" } : hurt[s.i]), sh: s.i === g.me ? (st.my.hold && st.my.hold.sh ? 1 + st.my.hold.gold : 0) : st.sh[s.i] })),
      ev: st.ev.filter(e => e.r === st.r && e.kind < 6 && t < e.t + WARN + 1), log: g.log, warn: WARN, who: i => g.seats[i], th, joke: m => joke(g, m), bye: (r, names) => Jokes.out(r, g.key, names)
    };
  }
  /* the row under the picture: how many in a row, and what you're holding. While something is on its way, it says so */
  function barOf(g, t, ph) {
    const my = g.st.my, h = hold(g), l = ph.k === "play" ? coming(g, t) : [], e = l[0], who = e && (st2(g) || !g.seats[e.from] ? "Someone" : g.seats[e.from].n), note = Date.now() - sayT < 2200 ? lastSay : "";
    const pips = `<span class="fpips" role="img" aria-label="${plural(my.row, "right answer")} in a row">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= my.row ? "on" : ""} ${i === 3 || i === 5 ? "at" : ""} ${i === 5 ? "au" : ""}"></i>`).join("")}</span>`;
    const text = note ? esc(note) : e ? (h && h.sh ? `<b>${e.kind === 5 ? SAY[5] : `${SAY[e.kind]} from ${esc(who)}`}!</b> Block it now` : `<b>${e.kind === 5 ? SAY[5] : `${SAY[e.kind]} from ${esc(who)}`}!</b>`) : h ? (h.gold || (h.sh && g.st.r === 4) ? esc(h.s) : `${esc(h.s)}<span class="fmore">. Get ${5 - my.row} more right and it turns gold</span>`) : my.row ? `${plural(3 - my.row, "more right answer")} for a power-up` : "3 right in a row gets you a power-up";
    return `<div class="fbar ${e && !note ? "red" : ""}">${pips}<p>${text}</p>${h ? `<button class="fpow ${h.gold ? "au" : ""} ${h.sh ? "sh" : ""} ${e && h.sh ? "now" : ""}" data-act="falluse">${icon(h.sh ? "shield" : ["p0", "p1", "ice", "slime", "rocket"][g.st.r])}<span>${h.gold ? "Gold " : ""}${h.gold ? h.n.toLowerCase() : h.n}</span><kbd>Space</kbd></button>` : ""}</div>`;
  }
  function paintBar(g, t, ph) { const b = $("fallbar"); if (!b) return; const s = barOf(g, t, ph); if (s === bar && b.firstChild) return; bar = s; b.innerHTML = s; }
  function place() { const box = $("rollspot"), g = box && find(); if (!g || (run() ? !run().opt.fall : !here(g))) return false; const key = g.code || g.key; if (!pic || pic.key !== key) { if (pic) pic.big(0); pic = Object.assign(Plunge.scene(view, finish), { key }); } pic.into(box); bar = ""; paintBar(g, clock(g), phase(g.T, clock(g))); const c = document.querySelector(".clashq.yes, .clashq.nope"); if (c) { const y = c.getBoundingClientRect().top; if (y < box.getBoundingClientRect().bottom - 8 || y > innerHeight - 90) c.scrollIntoView({ block: "start" }); } return true; }

  /* ---------- the page while you're in it ---------- */
  const Head = (r, d) => `<header class="bar clashbar"><div><p class="mode">Avalanche</p><h1>${esc(Duel.topicName(d))}</h1></div>${Sound.button()}<button data-act="clashout">Stop here</button></header>`;
  const Rules = () => `<ul class="frules"><li>${icon("check")}<span>Right answers move your rock forward. Wrong ones cost you 5 m.</span></li><li>${icon("p0")}<span>Three right in a row gets you a power-up. Five in a row turns it gold, but one wrong answer and you lose it.</span></li><li>${icon("cross")}<span>When the time is up, the rocks at the back are out.</span></li></ul>`;
  function Session(r, P) {
    const g = find(), d = Duel.get(r.opt.duel) || {}, t = g ? clock(g) : -1, ph = g ? phase(g.T, t) : { k: "wait", r: 0 }, slim = ph.k !== "wait" && Roll.calm() ? `<div class="moves slim">${Clash.TURN}</div>` : "", head = `${Head(r, d)}${slim}<div id="rollspot" class="fallspot"></div>`;
    if (ph.k === "wait" || (ph.k === "play" && !P.shown && !(g && g.st.out[g.me]))) return `${head}<div class="solo"><section class="card mid clashready fallready"><h2>${ph.k === "wait" ? "Get ready for space" : PLACES[ph.r].n}</h2><p class="lead">${PLACES[ph.r].rule}</p>${ph.k === "wait" ? Rules() : ""}${Clash.hushed()}</section></div>`;
    if (ph.k !== "play" || (g && g.st.out[g.me])) return `${head}<div class="solo"><section class="card mid clashready" role="status">${Between(g, ph)}</section></div>`;
    const q = P.qs[P.i], a = Runner.cur(), done = !!a.over, show = { open: !done, reveal: done, focus: fine() }, typed = q.k === "type", keys = typed && !done && !fine(), sum = (q.stat || P.stat) === "trade" ? "sum" : "", right = typed ? Kinds.answer(q) || String(q.val) : "";
    let body = Kinds.body(q, a, show); if (keys) body = body.replace('<input id="ans"', '<input id="ans" inputmode="none"');
    const far = v => (v > 0 ? `+${v} m` : v < 0 ? `−${-v} m` : "0 m"), said = !done ? "" : a.ok ? `<p class="cfb ok" role="status">${icon("check")}<span>${a.quick ? "Right, and quick" : "Right"}</span><b>${far(a.add)}</b></p>` : `<p class="cfb no" role="status">${icon("cross")}<span>${a.skipped ? "Skipped. " : ph.r === 1 ? "Struck by lightning. " : ""}${typed ? `The answer is <b>${esc(right)}</b>` : "The right one is marked"}${a.lost ? `. You lost your ${a.lost}` : ""}</span>${a.skipped ? "" : `<b>${far(a.add)}</b>`}</p><i class="chold" style="--left:${Math.max(0, (a.hold || 0) - Date.now())}ms"><b></b></i>`;
    const bad = a.bad && !done ? `<p class="say" role="status">${esc(a.bad)}</p>` : "", nav = done || !typed || keys ? "" : `<div class="nav"><button class="go" data-act="next">Check <kbd>Enter</kbd></button></div>`, top = `<div class="ctop">${done ? said : `<p class="count"><span>Question ${P.i + 1}</span></p><button class="quiet" data-act="skip">Skip <kbd>S</kbd></button>`}</div>`;
    const card = `<section class="card q clashq ${done ? (a.ok ? "yes" : "nope") : ""}">${top}${q.say ? `<p class="bubble">${esc(q.say)}</p>` : ""}${q.lead ? `<p class="tell">${esc(q.lead)}</p>` : ""}<div class="ask ${sum}">${q.q.split("\n").filter(Boolean).map(x => `<p>${esc(x)}</p>`).join("")}</div>${Kinds.picture(q, a, show)}${body}${bad}${keys ? Clash.pad() : ""}${nav}</section>`, ex = `${q.exs ? exhibits(q.exs) : ""}${q.ex ? exhibits(q.ex) : ""}`;
    return `${head}${ex ? `<div class="two"><div class="side">${ex}</div><div>${card}</div></div>` : `<div class="solo">${card}</div>`}`;
  }
  /* who went out in this place, and what's next */
  const list = l => (l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}` : l[0] || ""), left = (g, r) => { const hi = N - due(r) + CUT[r]; return g.seats.filter(s => g.st.out[s.i] && g.st.out[s.i] <= hi && g.st.out[s.i] > hi - CUT[r]); };
  function Between(g, ph) {
    if (!g) return ""; const l = left(g, ph.r), out = g.st.out[g.me], bye = esc(Jokes.out(ph.r, g.key, l.map(s => (s.i === g.me ? "you" : s.n)).sort((a, b) => (b === "you") - (a === "you")))), names = list(l.map(s => (s.i === g.me ? "you" : esc(s.n)))), one = names && `${names[0].toUpperCase() + names.slice(1)} ${l.length > 1 || names === "you" ? "are" : "is"} out.`;
    if (!l.length) return `<h2>Who's out?</h2><p class="lead">The rocks at the back don't make it.</p>`; if (out) return `<h2>${out === 1 ? "You win!" : "You're out"}</h2><p class="lead">${out === 1 ? "" : `${bye}. `}You came ${th(out)} of ${N}.</p>`; return `<h2>${one}</h2><p>${bye}.</p><p class="lead">You're through. Next: ${PLACES[ph.r + 1].n.replace(/^The/, "the")}.</p><p>${PLACES[ph.r + 1].rule}</p>`;
  }

  /* ---------- once you're out: watch ---------- */
  const place8 = o => (o > 6 ? 0 : o > 4 ? 1 : o === 4 ? 2 : o === 3 ? 3 : 4), where = o => ["in space", "in the clouds", "on the snowy peaks", "in the forest", "at the village gate"][place8(o)];
  const Row = (o, k, n, mine, more) => `<li class="${mine ? "me" : ""} ${o ? "" : "still"}"><i>${o || ""}</i>${Duel.who(k, n)}<span>${more}</span></li>`;
  function Watching(g) {
    const st = g.st, o = st.out[g.me], ph = phase(g.T, clock(g)), l = g.seats.slice().sort((a, b) => (st.out[a.i] || 0) - (st.out[b.i] || 0) || a.i - b.i);
    return `<h2>${o ? `You're out. You came ${th(o)} of ${N}` : "You've stopped"}</h2><p class="lead">${over(g) ? "That's it." : `${plural(N - gone(g), "rock")} left. ${ph.k === "play" ? `They're ${["in space", "in the clouds", "on the snowy peaks", "in the forest", "in the village"][ph.r]} now.` : ""}`}</p><p class="row">${g.solo ? `<button class="go" data-act="fallend">Skip to the result</button>` : `<a class="btn" href="#challenge">Leave</a>`}</p><ol class="board fallboard">${l.map(s => Row(st.out[s.i], s.i === g.me ? Wear.code() : s.k, s.i === g.me ? "You" : esc(s.n), s.i === g.me, st.out[s.i] ? `Out ${where(st.out[s.i])}` : s.on === false ? "Left" : "Still in")).join("")}</ol>`;
  }
  const Watch = (g, crumbs) => `${crumbs}${Roll.calm() ? `<div class="moves slim">${Clash.TURN}</div>` : ""}<div id="rollspot" class="fallspot watch"></div><section class="card mid" id="fallwatch">${Watching(g)}</section>`;

  /* ---------- the result ---------- */
  const Crumbs = () => Pages.crumbs([["Games", "games"], ["Avalanche"]]);
  const Awards = l => (l && l.length ? `<section class="card"><h2>Silly awards</h2><ul class="fawards">${l.map(x => { const p = Jokes.prize(x.a), foe = x.a === "nemesis"; return p || foe ? `<li class="${x.me ? "me" : ""}">${Gags.portrait(x.a, x.me ? Wear.code() : x.k)}<b>${foe ? "Your nemesis" : p.n}</b><span>${x.me ? "You" : esc(x.n)}</span><small>${foe ? `Got you ${Jokes.times(x.v)}` : p.say(x.v)}</small></li>` : ""; }).join("")}</ul></section>` : "");
  function Result(d, k) {
    const crumbs = Crumbs(), me = d.me, g = G && G.key === k && !run() ? G : null; if (g && !g.seen && !(over(g) && g.shut)) return Watch(g, crumbs); if (!me) return `${crumbs}<section class="card mid">${Pebble.draw("think")}<h1>This game wasn't finished</h1><p>Start a new one and you'll get new questions.</p><p class="row"><a class="btn go" href="#challenge">Start a new one</a></p></section>`;
    const o = me.s ? 9 - me.s : 0, l = [[me, 1]].concat(d.p.map(p => [p, 0])).filter(x => x[0].s).sort((a, b) => b[0].s - a[0].s), top = l[0] && !l[0][1] && l[0][0].s === 8 ? l[0][0] : null, beat = d.p.filter(p => p.s && p.s < me.s).length;
    const head = o === 1 ? "You won!" : o ? `You came ${th(o)} of ${N}` : "You left before the end", lead = o === 1 ? "You made it from space to the village, and the gate shut behind you." : o ? `You went out ${where(o)}.${top ? ` ${esc(top.n)} won.` : ""}` : top ? `${esc(top.n)} won.` : "";
    const again = d.bot ? `<p class="row"><button class="go" data-act="fallagain" data-v="${k}">Play again <kbd>Enter</kbd></button><a class="btn" href="#a-${d.a}">See every answer</a></p>` : Race.next(d);
    return `${crumbs}<section class="card result withpeb" ${o === 1 && Date.now() - d.at < 9e5 ? "data-party" : ""}><div><p class="mode">Avalanche${d.bot ? `, against the computer (${LV[d.bot].w.toLowerCase()})` : ""}</p><h1>${head}</h1><p class="lead">${lead}</p><p>${me.m + me.t ? `${me.m} right, ${me.t} wrong.` : "You didn't answer anything."}${beat && o > 1 ? ` You lasted longer than ${beat === 1 ? "one other rock" : `${beat} other rocks`}.` : ""}</p>${Duel.pills(d)}${again}</div>${Pebble.draw(...(o === 1 ? ["happy", { prop: "crown", up: 1, cls: "hop" }] : ["think", { prop: "glasses" }]))}</section>
    ${Awards(d.fun)}${l.length > 1 ? `<section class="card"><h2>How far everyone got</h2><ol class="board fallboard">${l.map(([p, mine]) => Row(9 - p.s, mine ? Wear.code() : p.k, mine ? "You" : esc(p.n), mine, p.s === 8 ? "Made it through the gate" : `Out ${where(9 - p.s)}`)).join("")}</ol></section>` : ""}${d.a ? Tower.landed(d.a, Date.now() - d.at < 9e5) : ""}`;
  }

  /* the page of a game with friends, once you've handed in */
  function Room(d, k) { const g = find(); if (d.p.concat(d.me).some(p => p.s === 8) && (!g || g.seen || g.old)) return Result(d, k); return g && !g.old ? Watch(g, Crumbs()) : `${Crumbs()}<section class="card mid">${Pebble.draw("open")}<h1>Finding out who won…</h1><p>This takes a few seconds.</p></section>`; }

  /* ---------- choosing it, and the buttons ---------- */
  const TEST = { id: "fall", track: "drills", name: "Avalanche", firms: [], src: [], unsure: [], facts: [], parts: [{ kind: "set", name: "Avalanche", stat: "", endless: true, clash: true, skip: true, make: (rng, w, o) => Clash.deal(rng, o) }] };
  const each = x => { const p = Clash.pace(x); return p < 0 ? [0, 0] : [0, 4].map(r => (table(x.f)[r].b - table(x.f)[r].a) / (p + 1.5)); };
  /* the shortest game that gives a few questions in every place */
  const best = x => LENS.find(f => each(Object.assign({}, x, { f }))[1] >= 3) || LENS[2];
  function Card(x, picked) {
    const ok = Clash.on(x.t), [a, b] = ok ? each(x) : [0, 0]; if (!ok || !a) return `<p class="tell">${ok ? "The parts you picked take too long for this one. Pick another topic." : `${esc(Duel.topicName(x))} doesn't work with this game. Pick quick sums, 80 in 8, or another topic.`}</p>`; const calm = Roll.calm();
    return `<ol class="fway">${PLACES.map((p, i) => `<li>${icon("p" + i)}<span><b>${p.n}</b><small>${p.rule}</small></span></li>`).join("")}</ol>${Rules()}
    <h2>3. How long?</h2><p class="chips">${LENS.map(v => `<button class="chip ${x.f === v ? "on" : ""}" data-act="falllen" data-v="${v}" aria-pressed="${x.f === v}">${UI.spell(v)}</button>`).join("")}</p><p class="tell">${b < 2 ? `You'd get about ${plural(Math.max(1, Math.round(b)), "question")} in the last place. ${x.f < 480 ? "Try a longer game, or" : "Try"} a quicker topic.` : `That's about ${Math.round(a)} questions in space, going down to ${Math.round(b)} in the village.`}</p>
    <h2>4. Who's playing?</h2>${Race.on ? `<h3>With friends</h3><p>Up to 8 of you. Computer rocks take the empty spots.</p><p class="chips" role="group" aria-label="How good the computer rocks are">${LVS.map(v => `<button class="chip ${x.lv === v ? "on" : ""}" data-act="falllv" data-v="${v}" aria-pressed="${x.lv === v}">${LV[v].w} computer rocks</button>`).join("")}</p><p class="chips" role="group" aria-label="How you answer">${[[1, "Four choices"], [0, "Type the numbers"]].map(([v, w]) => `<button class="chip ${x.tap === v ? "on" : ""}" data-act="clashtap" data-v="${v}" aria-pressed="${x.tap === v}">${w}</button>`).join("")}</p><p class="row"><button class="go" data-act="racenew">Play with friends <kbd>Enter</kbd></button><span class="tell" id="raceerr" role="status"></span></p>` : ""}<h3>On your own, against 7 computer rocks</h3><div class="bots">${LVS.map(k => `<button data-act="fallbot" data-v="${k}"><b>${LV[k].w}</b><small>${LV[k].s}</small></button>`).join("")}</div>${Race.away ? `<p class="tell">To play with friends, open <a href="${esc(Duel.site())}#challenge" target="_blank" rel="noopener">the website</a>. This version can't connect people.</p>` : ""}
    <h3>Sound</h3><p class="chips" role="group" aria-label="Sound">${[[2, "Music and sounds"], [1, "Sounds only"], [0, "Off"]].map(([v, w]) => `<button class="chip ${Sound.level() === v ? "on" : ""}" data-act="clashvol" data-v="${v}" aria-pressed="${Sound.level() === v}">${w}</button>`).join("")}</p>
    <h3>Animation</h3><p class="chips" id="clashmove" role="group" aria-label="Animation">${[[1, "On"], [0, "Off"]].map(([v, w]) => `<button class="chip ${!calm === !!v ? "on" : ""}" data-act="clashmove" data-v="${v}" aria-pressed="${!calm === !!v}">${w}</button>`).join("")}</p>${calm ? `<p class="tell">With it off, the rocks don't move.</p>` : ""}${picked || ""}`;
  }
  function start(x, lv) { const d = { t: x.t, s: Duel.seed(), n: x.n, u: x.u || null, c: x.f, f: x.f, lv, bot: lv, tap: lv === "hard" ? 0 : 1, by: "", p: [], own: 1, at: Date.now() }; if (!Clash.on(d.t) || each(d)[0] < 1) return; d.h = Duel.sum(d); Duel.put(d); Duel.usual("fall", d); G = null; Runner.start("fall", "practice", Object.assign(Duel.setup(d), { at: Date.now() + 5200 })); }
  const act = { falluse: use, fallbot: (v, d) => start(d || Duel.chosen(), v), fallagain(k) { const d = Duel.get(k); start(d, d.bot); }, fallend() { if (G) { G.shut = 1; finish(); } } };
  /* the space bar uses what you're holding, even while you're typing a number */
  document.addEventListener("keydown", e => { if (e.key !== " " || e.metaKey || e.ctrlKey || e.altKey || !run() || Runner.view !== "session" || $("help").open) return; const t = e.target; if (t.closest && t.closest("button, a, summary") && !t.closest('[data-act="pick"], [data-act="falluse"]')) return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) use(); }, true);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && pic && pic.isBig && G && over(G) && !run()) { e.preventDefault(); e.stopPropagation(); finish(); } }, true);
  document.addEventListener("keyup", e => { if (e.key === " " && run() && Runner.view === "session" && e.target.closest && e.target.closest('[data-act="pick"], [data-act="falluse"]')) e.preventDefault(); }, true);
  setInterval(tick, 100);

  /* ---------- the words on the room page (live.js) ---------- */
  const ROOM = { name: "Avalanche", want: "wants you in the avalanche", fill: "Up to 8 of you can play. Computer rocks take the empty spots when it starts.", ask: d => `Fall from space with me, on ${Duel.topicName(d)}`, lead: "Everyone gets a rock and the same questions, and you all fall from space to the village. Right answers move your rock on. In each of the five places the rocks at the back are out, and the last one left wins.", busy: () => !!G && !!G.code && !over(G) };
  return { ROCKS: NAMES.map((n, i) => [n, LOOKS[i]]), TEST, LENS, LV, LVS, N, PLACES, ROOM, best, Card, Session, answered, place, done, Result, th, act, quit() { const r = run(); if (!r) return; if (r.opt.race) return hand(G, play()); Duel.drop(r.opt.duel); G = null; Runner.run = null; Runner.keep(); Duel.act.playwith("fall"); }, get on() { return !!run(); }, over: () => !!G && over(G), watching: () => !!G && !run(), Room, test: { phase, table, read, write, script, blank, build, step, add, fire, use, order, judge, rest, get G() { return G; } } };
})();
