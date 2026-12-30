/* Drill Sergeant: a turn-based game for up to eight. The rocks sit in a circle with a drill in the middle, and the drill points at whoever's turn it is.
   You get one question and a limited time. Right, and it swings round to somebody else. Wrong or too slow, and it drills you: that's a heart gone. No hearts
   left and you're out, and the last rock left wins. The time gets shorter as the game goes on.
   What makes it a contest: answer quickly and you pick who's next, three right in a row (on anyone's turn, because you can answer along while you wait) gets you
   a hard hat that takes one hit, and every rock you outlast counts towards your next army rank.
   What makes it stick: every miss says why, the first one you miss comes back later and getting it right wins the heart back, and the result lists what to learn.
   Computer rocks fill the circle. Friends play through a live room (live.js), which only works on the website. The answers go through run.js like any other
   set of questions, so what you miss still goes on your review list. The drawing is in drill.js, and what everybody says is in jokes.js.

   How a game with friends stays the same for everyone: only one rock is ever on the spot, so only that person's own app says how their turn went. It writes that,
   with everybody's hearts, in their line in the room (write and read, below). What the computer rocks do is worked out from the same number as the questions. */
window.Sarge = (function () {
  "use strict";
  const { $, esc, icon, exhibits, paras } = UI, HEARTS = [1, 2, 3], MOST = 8, FULL = 5, SWING = 1, REST = 1.5, PICK = 3.4, QUICK = .45, WORD = 2.2, HAT = 3, NOBODY = 15, HOLD = 2.4, PARTY = 4.4;
  const lim = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = v => Math.round(v * 10) / 10, fine = () => matchMedia("(pointer:fine)").matches, hex = (v, n) => Math.max(0, Math.round(v)).toString(16).padStart(n, "0").slice(-n), plural = (n, w) => `${n} ${n === 1 ? w : w + "s"}`, th = n => Fall.th(n), eight = f => Array.from({ length: MOST }, (_, i) => f(i));
  /* the computer: how often it's right with plenty of time, how much of the time it takes, how often it answers along, and how much time everybody gets */
  const LV = { easy: { w: "Easy", s: "Four choices, more time, rocks that panic", ok: .7, t: [.35, 1.08], along: .08, time: 1.25 }, mid: { w: "Medium", s: "Four choices, steadier rocks", ok: .8, t: [.25, 1.05], along: .12, time: 1 }, hard: { w: "Hard", s: "Type the numbers, very sharp rocks", ok: .92, t: [.15, 1.01], along: .16, time: 1 } }, LVS = Object.keys(LV);
  /* how a turn went: right, wrong, out of time, or its owner has gone. 4 more when a hard hat took the hit */
  const OK = 0, WRONG = 1, LATE = 2, LEFT = 3, SAVED = 4;

  /* ---------- the questions, and how long you get. One list for everyone, and turn n is question n ---------- */
  const fresh = d => Store.fair(() => Clash.deal(Duel.dice(d.s, 0), Duel.setup(d))).map(Choices.back);
  function grow(g, n) { while (g.qs.length < n + 3) { const l = Clash.more({ qs: g.qs }, Duel.setup(g.d)); g.qs = g.qs.concat(l.length ? l : g.qs.slice(0, 8)); } }
  const askOf = (g, n) => { grow(g, n); return g.qs[n]; }, last = g => g.st.two ? .88 : 1;      /* a little less time once there are only two left */
  const speed = n => Math.max(.5, 1 - .03 * n), given = q => { const p = q.pace || 45; return lim(4 + .7 * (p > 20 ? 20 + (p - 20) / 2 : p), 7.5, 25) + (q.k === "type" ? 1.5 : 0); }, squeeze = (g, n) => Math.min(.42, .008 * n * Math.sqrt(given(askOf(g, n)) / 8));
  const limit = (g, n) => r1(Math.max(4, given(askOf(g, n)) * speed(n) * last(g) * (LV[g.d.lv] || LV.mid).time));
  /* after a miss there's time to read why */
  const pause = (g, r) => r === OK ? REST : lim(2.6 + ((g.qs[g.st.n] || {}).why || "").length / 34, 3.4, 6);

  /* ---------- the game that's on now. st is the part that's saved with the run ---------- */
  let G = null;
  const zero = n => Array(n).fill(0), blank = (d, n) => ({ n: 0, who: -1, at: SWING, res: null, nx: 0, two: 0, again: 0, h: Array(n).fill(d.o), out: zero(n), hat: zero(n), row: zero(n), by: Array(n).fill(-1), miss: Array(n).fill(-1), was: null, hold: 0, pub: null, fun: { hit: zero(n), late: zero(n), hat: zero(n), quick: zero(n), did: zero(n), got: zero(n), back: zero(n), ok: zero(n) } });
  /* everyone who joined, in an order that all their apps agree on, then computer rocks up to five, then the lot shuffled round the circle */
  function seats(d, people) {
    const l = people.slice(0, MOST), dice = Duel.dice(d.s, 499), names = Fall.ROCKS.map(([n, k]) => [n, k, dice()]).sort((a, b) => a[2] - b[2]).filter(x => !l.some(p => p.n === x[0])); let at = 0; while (l.length < FULL) { const x = names[at++]; l.push({ bot: 1, n: x[0], k: x[1], q: dice() }); }
    return l.map(p => [dice(), p]).sort((a, b) => a[0] - b[0]).map(([, p], i) => Object.assign({}, p, { i }));
  }
  function build(d, people, st, more) {
    const l = seats(d, people), g = Object.assign({ d, key: Duel.keyOf(d), seats: l, me: l.findIndex(s => s.me), qs: [], log: [] }, more); if (!g.qs.length) g.qs = fresh(d); g.st = st || blank(d, l.length);
    if (g.st.who < 0) begin(g, Math.floor(Duel.dice(d.s, 497)() * l.length), 0); return g;
  }
  const alive = g => g.seats.filter(s => !g.st.out[s.i]).map(s => s.i), over = g => g.st.out.includes(1), after = (g, i) => { for (let k = 1; k <= g.seats.length; k++) { const j = (i + k) % g.seats.length; if (!g.st.out[j]) return j; } return i; };
  /* on your own, the clock waits while you read why you missed one */
  const clock = g => { const t = ((g.solo ? Date.now() : Race.now()) - g.start) / 1000; return g.st.hold && g.st.res ? Math.min(t, g.st.res.t + HOLD) : t; };
  const note = (g, k, i, t, more) => { g.log.push(Object.assign({ k, i, t, id: `${k}${g.st.n}.${i}` }, more)); if (g.log.length > 80) { g.log.shift(); g.cut = (g.cut || 0) + 1; } };

  /* ---------- turns ---------- */
  /* rock i is on the spot from t. The first question you ever missed comes back once a few others have been by, and getting it right wins the heart back */
  function begin(g, i, t) {
    const st = g.st, m = st.miss[i]; st.who = i; st.at = r1(t + SWING); st.res = null; st.again = 0; st.two = alive(g).length === 2 ? 1 : 0; grow(g, st.n);
    if (m >= 0 && st.n - m >= 4 && st.h[i] < g.d.o) { g.qs[st.n] = Object.assign({}, g.qs[m]); st.miss[i] = -2; st.again = 1; }
  }
  /* what a computer rock does on turn n. The longer the game goes on, the more they slip up, so it always ends. On a long question they answer sooner than they need to, so you're not left waiting */
  function plan(g, n, i) { const L = LV[g.d.lv] || LV.mid, r = Duel.dice(g.d.s, 1000 + n), len = limit(g, n), skill = (g.seats[i].q - .5) * .16, x = (L.t[0] + (L.t[1] - L.t[0]) * r()) * (1 + .2 * (1 - speed(n))), ok = r() < L.ok + skill - squeeze(g, n), most = Math.min(len, 7 + len * .12); return x >= 1 && len < 14 ? { r: LATE, t: len } : { r: ok && x < 1 ? OK : WRONG, t: r1(Math.min(x, .97) * most) }; }
  /* who a computer rock points at: whoever picked on it, or the weakest, or the strongest, or just anyone */
  function choose(g, i) { const st = g.st, r = Duel.dice(g.d.s, 9000 + st.n), l = alive(g).filter(j => j !== i), x = r(), y = r(); if (l.includes(st.by[i]) && x < .5) return st.by[i]; const v = l.map(j => st.h[j] + st.hat[j]), want = x > .85 ? -1 : (x < .5 ? x < .25 : x < .68) ? Math.min(...v) : Math.max(...v), best = want < 0 ? l : l.filter((j, k) => v[k] === want); return best[Math.floor(y * best.length)]; }
  /* the ones who aren't on the spot answer along now and then */
  function along(g, who) { const L = LV[g.d.lv] || LV.mid, st = g.st; g.seats.forEach(s => { if (!s.bot || s.i === who || st.out[s.i]) return; const r = Duel.dice(g.d.s, 20000 + st.n * 8 + s.i); if (r() < L.along) streak(g, s.i, r() < L.ok); }); }
  function streak(g, i, ok) { const st = g.st; st.row[i] = ok ? st.row[i] + 1 : 0; if (st.row[i] < HAT) return false; st.row[i] = 0; if (st.hat[i]) return false; st.hat[i] = 1; note(g, "hat", i, clock(g)); return true; }
  function point(g, j, t) { const st = g.st, i = st.res.who; st.res.pick = 0; st.res.go = j; note(g, "aim", i, t, { to: j, back: st.by[i] === j ? 1 : 0 }); st.by[j] = i; st.fun.did[i]++; st.fun.got[j]++; }

  /* how a turn ends. guess: that person's app never said, so it's taken as out of time */
  function settle(g, r, t, guess) {
    const st = g.st, i = st.who, F = st.fun; if (st.res || over(g)) return; t = r1(t); const quick = r === OK && !st.two && t - st.at <= QUICK * limit(g, st.n), rest = pause(g, r); if ((r === WRONG || r === LATE) && st.hat[i]) { st.hat[i] = 0; r += SAVED; F.hat[i]++; }
    st.res = { n: st.n, who: i, r, t, go: -1, pick: 0, guess: guess ? 1 : 0, quick: quick ? 1 : 0, back: 0 }; st.nx = r1(t + rest); if (quick) F.quick[i]++; if ((r & 3) === LATE) F.late[i]++;
    if (r === OK) { F.ok[i]++; if (st.again && st.h[i] < g.d.o) { st.h[i]++; st.res.back = 1; F.back[i]++; } } else { if (st.miss[i] === -1) st.miss[i] = st.n; if (r === LEFT) st.h[i] = 0; else if (r < SAVED) { st.h[i]--; F.hit[i]++; } }
    if (g.seats[i].bot) streak(g, i, r === OK); along(g, i);
    if (st.h[i] <= 0 && !st.out[i]) { st.h[i] = 0; st.out[i] = alive(g).length; const l = alive(g); if (l.length === 1) st.out[l[0]] = 1; if (i === g.me) st.gone = t; }
    note(g, r === OK ? "ok" : r === LEFT ? "left" : r >= SAVED ? "clang" : "hit", i, t, { r, out: st.out[i], back: st.res.back, end: over(g) ? 1 : 0 });
    if (quick) { note(g, "quick", i, t); if (g.seats[i].bot) { point(g, choose(g, i), r1(t + .9)); st.nx = r1(t + 2.4); } else { st.res.pick = 1; st.nx = r1(t + PICK); } }
    if (i === g.me) { if (g.solo) st.hold = r === OK ? 0 : 1; else st.pub = write(g); }
  }
  /* one thing at a time, so the same things happen in the same order however slow a device is. Gives true while there's more to do */
  function advance(g, t) {
    const st = g.st; if (st.res) { if (over(g) || st.hold || t < st.nx) return false; const { who, go } = st.res, to = go >= 0 && !st.out[go] ? go : after(g, who); st.was = { n: st.n, who, go }; st.n++; begin(g, to, st.nx); note(g, "turn", to, st.nx, { two: st.two, again: st.again, first: st.two && !st.pair ? 1 : 0 }); if (st.two) st.pair = 1; return true; }
    const s = g.seats[st.who], len = limit(g, st.n); if (s.bot) { const x = plan(g, st.n, st.who); if (t < st.at + x.t) return false; settle(g, x.r, st.at + x.t); return true; }
    if (s.i === g.me) { if (t < st.at + len) return false; settle(g, LATE, st.at + len); return true; }
    if (s.on === false && t >= st.at + Math.min(len, 5)) { settle(g, LEFT, st.at + Math.min(len, 5), 1); return true; } if (t < st.at + len + WORD) return false; settle(g, LATE, st.at + len, 1); return true;
  }
  /* against the computer the rest can be played out at once, so the result is known as soon as you're out */
  function rest(g) { const x = Object.assign({}, g, { st: JSON.parse(JSON.stringify(g.st)), qs: g.qs.slice(), log: [] }); x.st.hold = 0; for (let i = 0, t = clock(g); i < 20000 && !over(x); i++) if (!advance(x, t)) t += .5; return x.st; }

  /* ---------- with friends: what goes in each player's line, after the six letters and digits of their look ----------
     1 when you're wearing a hard hat, then how your last turn went: which turn, how, whose, when (in tenths of a second), everyone's hearts, what place anyone out came, who has a hat, who you picked, and when the next turn begins */
  const write = g => { const st = g.st, r = st.res; return hex(r.n, 3) + r.r + r.who + hex(r.t * 10, 4) + hex(eight(i => i).reduce((v, i) => v | ((st.h[i] || 0) << (2 * i)), 0), 4) + eight(i => st.out[i] || 0).join("") + hex(eight(i => i).reduce((v, i) => v | ((st.hat[i] || 0) << i), 0), 2) + hex(r.go < 0 ? NOBODY : r.go, 1) + hex(st.nx * 10, 4); };
  function read(b) {
    if (!/^[01]([0-9a-f]{3}[0-7][0-7][0-9a-f]{4}[0-9a-f]{4}[0-8]{8}[0-9a-f]{2}[0-7f][0-9a-f]{4})?$/.test(b)) return null; const v = (a, n) => parseInt(b.slice(a, a + n), 16), x = { hat: +b[0], ev: null };
    if (b.length > 1) { const go = v(24, 1); x.ev = { n: v(1, 3), r: +b[4], who: +b[5], t: v(6, 4) / 10, h: eight(i => (v(10, 4) >> (2 * i)) & 3), out: [...b.slice(14, 22)].map(Number), hats: v(22, 2), go: go === NOBODY ? -1 : go, nx: v(25, 4) / 10 }; } return x;
  }
  /* what the others say. A turn only counts from the person whose turn it was. If this app has fallen behind, it catches up from whoever is furthest on */
  function listen(g) {
    const st = g.st, by = Object.fromEntries(Race.players().map(p => [p.id, p])), l = [], n = g.seats.length;
    g.seats.forEach(s => { if (s.bot || s.i === g.me) return; const p = by[s.id]; if (!p) return; const x = read(p.b), e = x && x.ev && x.ev.who === s.i ? x.ev : null; s.on = p.on && !(p.d && !p.s && !st.out[s.i]); if (!x) return; if (st.who !== s.i || !st.res) st.hat[s.i] = x.hat; if (e && e.h.length >= n && e.go < n) l.push(e); });
    l.sort((a, b) => a.n - b.n).forEach(e => {
      const take = () => { st.h = e.h.slice(0, n); st.out = e.out.slice(0, n); }, pick = () => { const r = st.res; r.pick = e.go < 0 && e.r === OK && e.nx - e.t > 2.5 ? 1 : 0; r.quick = r.pick || e.go >= 0 ? 1 : 0; if (e.go >= 0 && r.go !== e.go) point(g, e.go, Math.max(clock(g), e.t + .3)); st.nx = e.nx; };
      if (over(g)) return; if (e.n === st.n && e.who === st.who) { if (!st.res) { settle(g, e.r >= SAVED ? e.r - SAVED : e.r, e.t); take(); st.res.r = e.r; pick(); } else if (st.res.guess) { st.res = { n: e.n, who: e.who, r: e.r, t: e.t, go: -1, pick: 0, guess: 0, quick: 0, back: 0 }; take(); pick(); } else if (e.go >= 0 && st.res.go < 0) pick(); return; }
      /* somebody picked at the very last moment, and this app had already gone on to the next rock */
      if (e.n === st.n - 1 && st.was && st.was.n === e.n && st.was.who === e.who && e.go >= 0 && st.was.go !== e.go && !st.res && !st.out[e.go]) { st.was.go = e.go; begin(g, e.go, e.nx); return; }
      if (e.n > st.n) { st.n = e.n; grow(g, e.n); st.who = e.who; st.at = e.t - 1; st.two = 0; st.again = 0; st.res = { n: e.n, who: e.who, r: e.r, t: e.t, go: -1, pick: 0, guess: 0, quick: 0, back: 0 }; take(); g.seats.forEach(s => { if (s.bot) st.hat[s.i] = (e.hats >> s.i) & 1; }); pick(); }
    });
  }
  let sent = "", when = 0;
  function tell(g) { const P = play(), st = g.st, x = { s: st.out[g.me] ? 9 - st.out[g.me] : 0, b: Wear.code() + (st.hat[g.me] ? 1 : 0) + (st.pub || "") }; if (P) { const n = Clash.tally(P); Object.assign(x, { i: Math.min(999, n.r + n.w), m: n.r, t: n.w }); } const k = JSON.stringify(x), now = Date.now(); if (k === sent || now - when < 150) return; sent = k; when = now; Race.send(x); }

  /* ---------- finding the game ---------- */
  const run = () => (Runner.run && Runner.run.opt && Runner.run.opt.sarge ? Runner.run : null), play = () => (run() ? run().parts[0] : null);
  function find() {
    const r = run(), R = Race.room && Race.room(), P = play(), same = g => { if (P && P.sarge !== g.st) P.sarge = g.st; if (P && P.qs !== g.qs) P.qs = g.qs; return g; };
    if (R && R.v && R.v.start && R.d && R.d.o && (!r || r.opt.race === R.code)) {
      if (G && G.code === R.code) return same(G); const l = Race.players().sort((a, b) => (a.id < b.id ? -1 : 1)).slice(0, MOST); if (!l.some(p => p.me)) return null;
      G = build(R.d, l.map(p => ({ id: p.id, me: p.me ? 1 : 0, n: p.me ? "You" : p.n, k: p.me ? Wear.code() : p.k, on: p.on })), P && P.sarge, { code: R.code, start: R.v.start, qs: P ? P.qs : [] }); if (!P && clock(G) > 30) G.old = 1; return same(G);
    }
    if (r && !r.opt.race) { if (G && G.key === r.opt.duel) return same(G); const d = Duel.get(r.opt.duel); if (!d) return null; G = build(d, [{ me: 1, n: "You", k: Wear.code() }], P.sarge, { solo: 1, start: r.opt.at, qs: P.qs }); return same(G); }
    return r ? null : G && (G.solo ? location.hash === "#d-" + G.key : R && R.code === G.code) ? G : (G = null);
  }

  /* ---------- every tenth of a second ---------- */
  let pic = null; const here = g => (run() ? Runner.view === "session" : location.hash === "#d-" + g.key || location.hash === "#r-" + g.code);
  /* the page is only drawn again when one of these changes, so nothing jumps while you're typing */
  const state = g => { const st = g.st, r = st.res; return [st.n, st.who, r ? r.r : "", r ? r.pick : "", r ? r.go : "", st.hold, alive(g).length].join(); };
  function tick() {
    if (/^#[dr]-/.test(location.hash)) Drill.paint(document); const g = find(); if (!g) { pic = null; return; } const now = Date.now(), r = run(), P = play(), st = g.st, wait = st.hold && st.res;
    if (g.solo) { if (st.seen && now - st.seen > 2500) g.start += now - st.seen; if (wait) g.start = Math.max(g.start, now - (st.res.t + HOLD) * 1000); if (r) r.opt.at = g.start; st.seen = now; }      /* against the computer, closing the page stops the clock */
    const t = clock(g); if (!g.solo) listen(g); for (let i = 0; i < 400 && advance(g, t); i++); if (!g.solo && t > 0) tell(g); if (over(g) && !g.kept) keepResult(g); if (!here(g)) return; const s = state(g);
    if (P && r) {
      P.spent = Math.max(0, t); if (t < 0) return; const n = st.n, a = P.ans[n] || (P.ans[n] = {});
      if (!P.shown || P.i !== n) { P.shown = 1; P.i = n; P.qspent = 0; g.drawn = s; if (st.who === g.me && !st.res) Sound.whistle(); return Runner.show(1); }
      if (st.res && !a.shut) { reveal(g, a); g.drawn = s; Runner.show(); } else if (g.drawn !== s) { g.drawn = s; Runner.show(); }
      if (st.out[g.me] === 1 ? st.res && t > st.res.t + PARTY : st.out[g.me] && !st.hold && (g.solo || t > (st.gone || 0) + 3.4)) return hand(P);
    } else if (g.drawn !== s) { g.drawn = s; const e = $("sargewatch"); if (e) e.innerHTML = Watching(g); }
    if (!r && over(g) && !g.seen && st.res && t > st.res.t + PARTY) finish();
  }
  /* the turn is over, so your answer counts now: on your own turn it already has, and on somebody else's it goes towards a hard hat */
  function reveal(g, a) {
    const mine = g.st.res.who === g.me; a.shut = 1; if (!a.over) { a.over = true; a.ok = false; a.s = 0; if (mine) { a.late = true; streak(g, g.me, false); } else a.skipped = true; } else if (!mine && !a.skipped) { a.won = streak(g, g.me, a.ok) ? 1 : 0; if (a.won) Sound.prize(0); else if (a.ok) Sound.faster(); } a.at = g.st.row[g.me];
  }
  /* the run is over for you: keep the questions you answered, then watch */
  function hand(P) { const l = P.qs.map((q, i) => [q, P.ans[i]]).filter(x => x[1] && x[1].over && !x[1].skipped); P.tally = Clash.tally(P); P.qs = l.map(x => x[0]); P.ans = l.map(x => { const a = Object.assign({}, x[1], { gone: true }); ["shut", "won", "at"].forEach(k => delete a[k]); return a; }); P.i = 0; delete P.sarge; Runner.act.handin(); }
  function finish() { if (!G) return; const g = G; g.seen = 1; if (!over(g) && !g.solo) return; if (g.solo) { G = null; pic = null; } Duel.show(1); }

  /* ---------- the result. Called by duel.js when the run is handed in ---------- */
  function done(d, r, e) {
    const P = r.parts[0], x = P.tally || Clash.tally(P), g = G && G.key === Duel.keyOf(d) ? G : null, st = g && (g.solo ? rest(g) : g.st), o = g ? st.out[g.me] : 0; d.me = { id: Math.floor(Math.random() * 1679616).toString(36), n: Duel.name() || "A friend", s: o ? 9 - o : 0, m: x.r, t: x.w, b: "", k: Wear.code() }; d.a = e.id; d.miss = missed(P);
    if (g && g.solo) { d.p = others(g, st); d.fun = prizes(g, st); } if (o) { const S = Store.get("sarge"), was = S.p || 0, up = g.seats.length - o; S.p = was + up; S.g = (S.g || 0) + 1; S.w = (S.w || 0) + (o === 1 ? 1 : 0); Store.set("sarge", S); d.up = [was, S.p]; } Duel.put(d);
  }
  const others = (g, st) => g.seats.filter(s => s.i !== g.me).map(s => ({ id: s.bot ? "bot" + s.i : Duel.hash(s.id), n: s.n, s: st.out[s.i] ? 9 - st.out[s.i] : 0, m: st.fun.ok[s.i], t: st.fun.hit[s.i], b: "", k: s.k, bot: s.bot ? 1 : 0 }));
  const prizes = (g, st) => Jokes.medals(st.fun).map(([a, i, v]) => ({ a, v, me: i === g.me ? 1 : 0, n: g.seats[i].n, k: i === g.me ? Wear.code() : g.seats[i].k }));
  function keepResult(g) { const d = Duel.get(g.key); if (!d || !d.me) return; g.kept = 1; if (g.solo) return; if (!d.p.length || !d.p.concat(d.me).some(p => p.s === 8)) { d.p = others(g, g.st); d.me.s = 9 - g.st.out[g.me]; d.fun = prizes(g, g.st); Duel.put(d); } if (g.old) Duel.show(1); }
  /* what you got wrong, with the answer, why, the quickest way to do it, and the lesson about it */
  const clip = (s, n) => { s = String(s || "").replace(/\s*\n+\s*/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; }, rightOf = q => (q.k === "type" ? Kinds.answer(q) || String(q.val) : Kinds.answer(q) || "");
  function missed(P) { const seen = new Set(), l = []; P.qs.forEach((q, i) => { const a = P.ans[i], id = q.q + JSON.stringify(q.seq || q.opts || ""); if (!a || a.ok || seen.has(id)) return; seen.add(id); const s = q.stat || P.stat, L = Learn.forType(s, q.type); l.push({ q: clip(q.q, 200) + (q.seq ? ` ${q.seq.join(", ")}, ?` : ""), a: clip(rightOf(q), 120), w: clip(q.why, 320), f: clip(Fast.how(q, s), 260), l: L ? [L.id, L.t] : 0, n: q.type || "" }); }); return l.slice(0, 5); }

  /* army ranks: one point for every rock you outlast */
  const RANKS = [["Recruit", 0], ["Private", 3], ["Corporal", 10], ["Sergeant", 22], ["Lieutenant", 40], ["Captain", 65], ["Major", 95], ["Colonel", 135], ["General", 185]], rank = p => { let i = 0; while (RANKS[i + 1] && p >= RANKS[i + 1][1]) i++; const x = RANKS[i + 1]; return { i, n: RANKS[i][0], next: x ? x[0] : "", need: x ? x[1] - p : 0, f: x ? (p - RANKS[i][1]) / (x[1] - RANKS[i][1]) : 1 }; };
  const toGo = k => (k.next ? `${plural(k.need, "more rock")} to outlast before you're a ${k.next.toLowerCase()}.` : "There's nothing above you.");

  /* ---------- answering. On your turn it settles things. On someone else's, it's kept to yourself until they've answered ---------- */
  function answered(P, a) {
    const g = find(); if (!g) return; const st = g.st, t = clock(g); delete a.skipped; a.t = r1(lim(t - st.at, .1, limit(g, st.n))); if (st.res) { a.skipped = true; return; }
    if (st.who !== g.me) { Sound.skip(); return; } a.won = streak(g, g.me, a.ok) ? 1 : 0; settle(g, a.ok ? OK : WRONG, lim(t, st.at, st.at + limit(g, st.n))); a.shut = 1; a.at = st.row[g.me]; if (a.ok) { if (a.won || st.res.back) Sound.prize(st.res.back); else Sound.faster(); } if (!g.solo) { when = 0; tell(g); } g.drawn = state(g);
  }
  /* you were quick: this rock is next */
  function aim(j) { const g = find(), st = g && g.st; if (!st || !st.res || !st.res.pick || st.who !== g.me || st.out[j] || +j === g.me) return; const t = clock(g); point(g, +j, t); st.nx = r1(Math.max(t, st.res.t + .4) + .7); Sound.aim(); if (!g.solo) { st.pub = write(g); when = 0; tell(g); } g.drawn = state(g); Runner.show(); }
  function carryOn() { const g = find(); if (!g || !g.st.hold) return; const t = clock(g); g.st.hold = 0; g.st.nx = Math.min(g.st.nx, r1(t + .4)); g.drawn = state(g); if (!g.st.out[g.me]) Runner.show(); }
  document.addEventListener("keydown", e => { if (!/^[1-9]$/.test(e.key) || e.metaKey || e.ctrlKey || e.altKey || !run() || Runner.view !== "session" || $("help").open) return; const l = document.querySelectorAll('[data-act="sargeaim"]'); if (!l.length) return; e.preventDefault(); e.stopPropagation(); if (l[e.key - 1]) l[e.key - 1].click(); }, true);

  /* ---------- what the picture needs to know ---------- */
  function view() {
    const g = G; if (!g) return null; const st = g.st, t = clock(g), len = limit(g, st.n), r = st.res;
    return { key: g.code || g.key, n: st.n, t, me: g.me, who: st.who, len, left: r ? 0 : lim(st.at + len - t, 0, len), p: r ? 0 : lim((t - st.at) / len, 0, 1), swing: r ? 1 : lim((t - st.at + SWING) / SWING, 0, 1), wait: t < 0 ? -t : 0, quick: QUICK, two: st.two, again: st.again, res: r ? { r: r.r, who: r.who, u: t - r.t, id: `${r.n}.${r.who}`, go: r.go, pick: r.pick } : null, over: over(g), log: g.log, cut: g.cut || 0,
      say: m => Jokes.drill(m, `${g.key},${m.id}`, i => (i === g.me ? "you" : (g.seats[i] || {}).n || "someone")), rocks: g.seats.map(s => ({ i: s.i, n: s.n, k: s.k, me: s.i === g.me, h: st.h[s.i], max: g.d.o, hat: st.hat[s.i], out: st.out[s.i], off: !s.bot && s.i !== g.me && s.on === false })) };
  }
  function place() { const box = $("rollspot"), g = box && find(); if (!g || !here(g)) return false; const key = g.code || g.key; if (!pic || pic.key !== key) pic = Object.assign(Drill.scene(view), { key }); pic.into(box); const c = document.querySelector(".clashq.yes, .clashq.nope"), top = c && c.querySelector(".dtop"); if (top && (c.getBoundingClientRect().top < box.getBoundingClientRect().bottom - 8 || top.getBoundingClientRect().bottom > innerHeight - 8)) c.scrollIntoView({ block: "start" }); return true; }

  /* ---------- the page while you're in it ---------- */
  const NAME = "Drill Sergeant", Head = d => `<header class="bar clashbar"><div><p class="mode">${NAME}</p><h1>${esc(Duel.topicName(d))}</h1></div>${Sound.button()}<button data-act="clashout">Stop here</button></header>`;
  const Rules = o => `<ul class="frules"><li>${icon("clock")}<span>When the drill points at you, answer before it reaches you. Wrong or too slow and you lose a heart.${o > 1 ? ` You have ${o}.` : " You only have one."}</span></li><li>${icon("bolt")}<span>Answer quickly and you pick who's next.</span></li><li>${icon("hat")}<span>Answer along while you wait. ${HAT} right in a row gets you a hard hat, which takes one hit for you.</span></li>${o > 1 ? `<li>${icon("heart")}<span>The first one you miss comes back later. Get it right and you win the heart back.</span></li>` : ""}</ul>`;
  const pips = (st, i) => (st.hat[i] ? `<span class="hatted">${icon("hat")}Hard hat on</span>` : `<span class="fpips" role="img" aria-label="${st.row[i]} of ${HAT} right in a row for a hard hat">${Array.from({ length: HAT }, (_, k) => `<i class="${k < st.row[i] ? "on" : ""}"></i>`).join("")}${icon("hat")}</span>`), hearts = (n, all) => `<span class="hearts" role="img" aria-label="${plural(n, "heart")}">${Array.from({ length: all }, (_, i) => `<s class="${i < n ? "on" : ""}">${icon("heart")}</s>`).join("")}</span>`;
  const bar = (from, left, wait, mark) => `<i class="dtime" style="--from:${from.toFixed(3)};--left:${Math.round(left * 1000)}ms;--wait:${Math.round(wait * 1000)}ms"><b></b>${mark ? `<u style="left:${Math.round((1 - QUICK) * 100)}%"></u>` : ""}</i>`;
  const Aim = (g, t) => { const st = g.st, l = []; for (let k = 1; k < g.seats.length; k++) { const s = g.seats[(g.me + k) % g.seats.length]; if (!st.out[s.i]) l.push(s); } return `<div class="daim"><p><b>Quick!</b> Who's next?</p><div>${l.map((s, k) => `<button data-act="sargeaim" data-v="${s.i}">${Duel.who(s.k, esc(s.n))}<span>${hearts(st.h[s.i], g.d.o)}${st.hat[s.i] ? icon("hat") : ""}</span><kbd>${k + 1}</kbd></button>`).join("")}</div>${bar(lim((st.nx - t) / PICK, 0, 1), Math.max(0, st.nx - t), 0)}</div>`; };
  function Session(r, P) {
    const g = find(), d = Duel.get(r.opt.duel) || {}, t = g ? clock(g) : -1, slim = t >= 0 && Roll.calm() ? `<div class="moves slim">${Clash.TURN}</div>` : "", head = `${Head(d)}${slim}<div id="rollspot" class="drillspot"></div>`; if (!g || t < 0 || !P.shown) return `${head}<div class="solo"><section class="card mid clashready fallready"><h2>Fall in!</h2>${Rules(d.o)}${Clash.hushed()}</section></div>`;
    const st = g.st, res = st.res && st.res.n === P.i ? st.res : null, q = P.qs[P.i], a = Runner.cur(), mine = st.who === g.me, name = mine ? "You" : esc(g.seats[st.who].n), shut = !!res, open = !shut && !a.over, typed = q.k === "type", show = { open, reveal: shut, focus: fine() }, keys = typed && open && !fine(), sum = (q.stat || P.stat) === "trade" ? "sum" : "", did = a.over && !a.skipped;
    let body = Kinds.body(q, a, show); if (keys) body = body.replace('<input id="ans"', '<input id="ans" inputmode="none"'); const right = typed ? esc(rightOf(q)) : "", how = res ? res.r & 3 : 0, saved = res && res.r >= SAVED, tell = right ? `The answer is <b>${right}</b>. ` : "";
    const bad = shut && did && !a.ok, why = bad && q.why ? `<div class="dwhy"><p><b>Why:</b> ${esc(clip(q.why, 340))}</p>${mine && st.hold ? Runner.fastest(q, q.stat || P.stat) : ""}</div>` : "", lost = saved ? "Hat gone" : "−1 heart";
    const said = !shut ? "" : mine ? (how ? `<p class="cfb no" role="status">${icon("cross")}<span>${how === LATE ? "Too slow. " : typed ? "" : "Wrong. "}${tell || "The right one is marked."}</span><b>${lost}</b></p>` : `<p class="cfb ok" role="status">${icon("check")}<span>Right${res.back ? ", and you win your heart back" : a.won ? ", and you've got a hard hat" : ""}</span>${res.back ? "<b>+1 heart</b>" : ""}</p>`) : `<p class="cfb ${!did ? "" : a.ok ? "ok" : "no"}" role="status">${did ? icon(a.ok ? "check" : "cross") : ""}<span>${name} ${how === OK ? "got it right" : how === LEFT ? "left the game" : how === LATE ? "ran out of time" : "got it wrong"}${saved ? ", but the hard hat took it" : ""}.${did ? (a.ok ? " You had it right." : " You had it wrong.") : ""}${a.won ? " That's a hard hat for you." : typed ? ` ${tell}` : ""}</span></p>`;
    const next = !shut || over(g) ? "" : mine && res.pick ? Aim(g, t) : !mine && res.pick ? `<p class="dnext">${name} was quick, and is picking who's next…</p>` : res.go >= 0 ? `<p class="dnext ${res.go === g.me ? "me" : ""}">${icon("right")}${mine ? "You" : name} picked ${res.go === g.me ? "you" : esc(g.seats[res.go].n)}!</p>` : "";
    const hold = mine && st.hold ? `<div class="nav"><button class="go" data-act="sargeon">${st.out[g.me] ? "See how it ends" : "Got it, carry on"} <kbd>Enter</kbd></button></div>` : "", err = a.bad && open ? `<p class="say" role="status">${esc(a.bad)}</p>` : "", nav = !open || !typed || keys ? "" : `<div class="nav"><button class="${mine ? "go" : ""}" data-act="next">${mine ? "Answer" : "Answer along"} <kbd>Enter</kbd></button></div>`;
    const len = limit(g, st.n), left = st.at + len - t, top = shut ? `<div class="ctop dtop">${said}${why}${next}${hold}</div>` : `<div class="ctop dtop"><p class="dwho">${mine ? "Your turn!" : `${name}'s turn`}</p>${a.over ? `<p class="tell">Locked in. Now wait.</p>` : `${mine ? "" : `<p class="tell">Answer along</p>`}${pips(st, g.me)}`}${bar(lim(left / len, 0, 1), Math.min(left, len), Math.max(0, left - len), mine && !st.two)}${mine && st.again ? `<p class="dagain">${icon("heart")}You missed this one before. Get it right and you win a heart back.</p>` : ""}</div>`;
    const card = `<section class="card q clashq drillq ${shut && did ? (a.ok ? "yes" : "nope") : ""} ${shut ? "shut" : mine ? "urgent" : "dwait"} ${!shut && a.over ? "locked" : ""}">${top}${q.say ? `<p class="bubble">${esc(q.say)}</p>` : ""}${q.lead ? `<p class="tell">${esc(q.lead)}</p>` : ""}<div class="ask ${sum}">${q.q.split("\n").filter(Boolean).map(x => `<p>${esc(x)}</p>`).join("")}</div>${Kinds.picture(q, a, show)}${body}${err}${keys ? Clash.pad() : ""}${nav}</section>`, ex = `${q.exs ? exhibits(q.exs) : ""}${q.ex ? exhibits(q.ex) : ""}`;
    return `${head}${ex ? `<div class="two"><div class="side">${shut ? "" : `<p class="askfirst" aria-hidden="true">${esc(q.q.split("\n").filter(Boolean).join(" "))}</p>`}${ex}</div><div>${card}</div></div>` : `<div class="solo">${card}</div>`}`;
  }

  /* ---------- once you're out: watch, with every question and its answer on the screen ---------- */
  const Row = (o, k, n, mine, more) => `<li class="${mine ? "me" : ""} ${o ? "" : "still"}"><i>${o || ""}</i>${Duel.who(k, n)}<span>${more}</span></li>`;
  function Watching(g) {
    const st = g.st, o = st.out[g.me], q = askOf(g, st.n), s = g.seats[st.who], l = g.seats.slice().sort((a, b) => (st.out[a.i] || 0) - (st.out[b.i] || 0) || a.i - b.i), right = rightOf(q), short = q.q.length < 190 && !q.ex && !q.exs && !q.figs, r = st.res, how = r ? r.r & 3 : 0;
    return `<h2>${o === 1 ? "You won!" : o ? `You're out. You came ${th(o)} of ${g.seats.length}` : "You've stopped"}</h2>${over(g) ? `<p class="lead">${esc(g.seats[st.out.indexOf(1)].n)} won.</p>` : `<p class="lead">${esc(s.n)}'s turn${!r ? "" : how === OK ? ", and it's right" : how === LATE ? ", and it's too slow" : how === LEFT ? ", but they've gone" : ", and it's wrong"}.</p>${short ? `<div class="dask"><p>${esc(q.q.replace(/\n+/g, " "))}${q.seq ? ` ${esc(q.seq.join(", "))}, ?` : ""}</p>${right ? `<b>${r ? esc(right) : "?"}</b>` : ""}</div>` : ""}`}<p class="row">${g.solo ? `<button class="go" data-act="sargeend">Skip to the result</button>` : `<a class="btn" href="#challenge">Leave</a>`}</p><ol class="board fallboard dboard">${l.map(s => Row(st.out[s.i], s.i === g.me ? Wear.code() : s.k, s.i === g.me ? "You" : esc(s.n), s.i === g.me, st.out[s.i] === 1 ? "Last rock left" : st.out[s.i] ? "Out" : s.on === false ? "Left" : hearts(st.h[s.i], g.d.o))).join("")}</ol>`;
  }
  const Watch = (g, crumbs) => `${crumbs}${Roll.calm() ? `<div class="moves slim">${Clash.TURN}</div>` : ""}<div id="rollspot" class="drillspot watch"></div><section class="card mid" id="sargewatch">${Watching(g)}</section>`;

  /* ---------- the result page ---------- */
  const Crumbs = () => Pages.crumbs([["Games", "games"], [NAME]]);
  const Medals = l => (l && l.length ? `<section class="card"><h2>Medals from the sergeant</h2><ul class="fawards">${l.map(x => { const p = Jokes.medal(x.a); return p ? `<li class="${x.me ? "me" : ""}">${Drill.portrait(x.a, x.me ? Wear.code() : x.k)}<b>${p.n}</b><span>${x.me ? "You" : esc(x.n)}</span><small>${p.say(x.v)}</small></li>` : ""; }).join("")}</ul></section>` : "");
  const Rank = d => { if (!d.up) return ""; const a = rank(d.up[0]), b = rank(d.up[1]), won = d.up[1] - d.up[0]; return `<section class="card drank"><div class="top"><h2>${b.i > a.i ? `You've been promoted to ${b.n.toLowerCase()}` : `Your rank: ${b.n.toLowerCase()}`}</h2><span class="stripes" aria-hidden="true">${Drill.badge(b.i)}</span></div><i class="meter"><b style="width:${Math.round(b.f * 100)}%"></b></i><p>${won ? `You outlasted ${plural(won, "rock")}. ` : "You were first out, so no points this time. "}${b.i > a.i && b.i === 4 ? "You outrank the drill now, and he hates it. " : ""}${toGo(b)}</p></section>`; };
  const Learnt = d => (d.miss && d.miss.length ? `<section class="card"><h2>What to learn from this one</h2><ol class="dlearn">${d.miss.slice(0, 3).map(x => `<li><p class="dq">${esc(x.q)}</p>${x.a ? `<p>Answer: <b>${esc(x.a)}</b></p>` : ""}${x.w ? `<p>${esc(x.w)}</p>` : ""}${x.f ? `<p class="fast">${icon("bolt")}<span><b>Fastest way</b> ${esc(x.f)}</span></p>` : ""}${x.l ? `<p class="tolesson"><a href="#l-${esc(x.l[0])}">${icon("learn")}Read the lesson: ${esc(x.l[1])}</a></p>` : ""}</li>`).join("")}</ol><p class="tell">Everything you missed is in <a href="#review">Mistakes</a> too, and it comes back over the next days.</p></section>` : d.me && d.me.m ? `<section class="card"><h2>What to learn from this one</h2><p>Nothing. You didn't get a single one wrong.</p></section>` : "");
  function Result(d, k) {
    const crumbs = Crumbs(), me = d.me, g = G && G.key === k && !run() ? G : null; if (g && !g.seen) return Watch(g, crumbs); if (!me) return `${crumbs}<section class="card mid">${Pebble.draw("think")}<h1>This game wasn't finished</h1><p>Start a new one and you'll get new questions.</p><p class="row"><a class="btn go" href="#challenge">Start a new one</a></p></section>`;
    const o = me.s ? 9 - me.s : 0, l = [[me, 1]].concat(d.p.map(p => [p, 0])).filter(x => x[0].s).sort((a, b) => b[0].s - a[0].s), top = l[0] && !l[0][1] && l[0][0].s === 8 ? l[0][0] : null, N = l.length;
    const head = o === 1 ? "You won!" : o ? `You came ${th(o)} of ${N}` : "You left before the end", lead = o === 1 ? "Everyone else got drilled. The sergeant is lost for words." : top ? `${esc(top.n)} won${o ? " this one" : ""}.` : "";
    const again = d.bot ? `<p class="row"><button class="go" data-act="sargeagain" data-v="${k}">Play again <kbd>Enter</kbd></button><a class="btn" href="#a-${d.a}">See every answer</a></p>` : Race.next(d);
    return `${crumbs}<section class="card result withpeb" ${o === 1 && Date.now() - d.at < 9e5 ? "data-party" : ""}><div><p class="mode">${NAME}${d.bot ? `, against the computer (${LV[d.bot].w.toLowerCase()})` : ""}</p><h1>${head}</h1><p class="lead">${lead}</p><p>${me.m + me.t ? `${me.m} right, ${me.t} wrong, counting the ones you answered along with.` : "You didn't answer anything."}</p>${Duel.pills(d)}${again}</div>${Pebble.draw(...(o === 1 ? ["happy", { prop: "crown", up: 1, cls: "hop" }] : ["think", { prop: "glasses" }]))}</section>
    ${Rank(d)}${Learnt(d)}${Medals(d.fun)}${N > 1 ? `<section class="card"><h2>Who lasted longest</h2><ol class="board fallboard dboard">${l.map(([p, mine]) => Row(9 - p.s, mine ? Wear.code() : p.k, mine ? "You" : esc(p.n), mine, p.s === 8 ? "Last rock left" : 9 - p.s === N ? "First one out" : "")).join("")}</ol></section>` : ""}${d.a ? Tower.landed(d.a, Date.now() - d.at < 9e5) : ""}`;
  }
  /* the page of a game with friends, once you've handed in */
  function Room(d, k) { const g = find(); if (d.p.concat(d.me).some(p => p.s === 8) && (!g || g.seen || g.old)) return Result(d, k); return g && !g.old ? Watch(g, Crumbs()) : `${Crumbs()}<section class="card mid">${Pebble.draw("open")}<h1>Finding out who won…</h1><p>This takes a few seconds.</p></section>`; }

  /* ---------- choosing it, and the buttons ---------- */
  const TEST = { id: "sarge", track: "drills", name: NAME, firms: [], src: [], unsure: [], facts: [], parts: [{ kind: "set", name: NAME, stat: "", endless: true, clash: true, skip: false, make: (rng, w, o) => Clash.deal(rng, o) }] };
  const chips = (l, on, act, more) => `<p class="chips" ${more || ""}>${l.map(([v, w]) => `<button class="chip ${on === v ? "on" : ""}" data-act="${act}" data-v="${v}" aria-pressed="${on === v}">${w}</button>`).join("")}</p>`;
  function Card(x) {
    const calm = Roll.calm(), S = Store.get("sarge"), k = rank(S.p || 0); if (!Clash.on(x.t) || Clash.pace(x) < 0) return `<p class="tell">${Clash.on(x.t) ? "The parts you picked don't work with this game. Pick another topic." : `${esc(Duel.topicName(x))} doesn't work with this game. Pick quick sums, 80 in 8, or another topic.`}</p>`;
    return `${Rules(x.o)}<p class="drec"><span class="stripes" aria-hidden="true">${Drill.badge(k.i)}</span><span><b>${k.n}</b>${S.g ? `${plural(S.w || 0, "win")} in ${plural(S.g, "game")}. ` : ""}${toGo(k)}</span></p><h2>3. How many hearts?</h2>${chips(HEARTS.map(v => [v, v]), x.o, "sargehearts", `role="group" aria-label="How many hearts"`)}<p class="tell">${["", "One mistake and you're out. A short game.", "A good length for most games.", "A longer game, with more questions each."][x.o]}</p>
    <h2>4. Who's playing?</h2>${Race.on ? `<h3>With friends</h3><p>Up to ${MOST} of you. With fewer than ${FULL}, computer rocks fill the circle.</p>${chips(LVS.map(v => [v, `${LV[v].w} computer rocks`]), x.lv, "falllv", `role="group" aria-label="How good the computer rocks are"`)}${chips([[1, "Four choices"], [0, "Type the numbers"]], x.tap, "clashtap", `role="group" aria-label="How you answer"`)}<p class="row"><button class="go" data-act="racenew">Play with friends <kbd>Enter</kbd></button><span class="tell" id="raceerr" role="status"></span></p>` : ""}<h3>On your own, against ${FULL - 1} computer rocks</h3><div class="bots">${LVS.map(k => `<button data-act="sargebot" data-v="${k}"><b>${LV[k].w}</b><small>${LV[k].s}</small></button>`).join("")}</div>${Race.away ? `<p class="tell">To play with friends, open <a href="${esc(Duel.site())}#challenge" target="_blank" rel="noopener">the website</a>. This version can't connect people.</p>` : ""}
    <h3>Sound</h3>${chips([[2, "Music and sounds"], [1, "Sounds only"], [0, "Off"]], Sound.level(), "clashvol", `role="group" aria-label="Sound"`)}<h3>Animation</h3>${chips([[1, "On"], [0, "Off"]], calm ? 0 : 1, "clashmove", `id="clashmove" role="group" aria-label="Animation"`)}${calm ? `<p class="tell">With it off, the drill doesn't move.</p>` : ""}`;
  }
  function start(x, lv) { const d = { t: x.t, s: Duel.seed(), n: x.n, u: x.u || null, c: 1, f: 0, o: x.o || 2, lv, bot: lv, tap: lv === "hard" ? 0 : 1, by: "", p: [], own: 1, at: Date.now() }; if (!Clash.on(d.t) || Clash.pace(d) < 0) return; d.h = Duel.sum(d); Duel.put(d); Duel.usual("sarge", d); G = null; Runner.start("sarge", "practice", Object.assign(Duel.setup(d), { at: Date.now() + 5200 })); }
  const act = { sargebot: (v, d) => start(d || Duel.chosen(), v), sargeagain(k) { const d = Duel.get(k); start(d, d.bot); }, sargeend() { if (G) finish(); }, sargeaim: aim, sargeon: carryOn };
  setInterval(tick, 100);

  /* ---------- the words on the room page (live.js) ---------- */
  const ROOM = { name: NAME, lead: "Everyone stands in a circle round a drill. When it points at you, answer before it reaches you. Wrong or too slow and you lose a heart, and the last one left wins.", want: "wants you in the circle", fill: `Up to ${MOST} of you can play. With fewer than ${FULL}, computer rocks fill the circle when it starts.`, ask: d => `Get in the circle with me, on ${Duel.topicName(d)}` };
  return { TEST, HEARTS, LV, LVS, ROOM, NAME, Card, Session, answered, place, done, Result, act, Room, quit() { const r = run(); if (!r) return; if (r.opt.race) return hand(play()); Duel.drop(r.opt.duel); G = null; Runner.run = null; Runner.keep(); Duel.act.playwith("sarge"); }, over: () => !!G && over(G), watching: () => !!G && !run(), rank, RANKS, get on() { return !!run(); }, test: { blank, build, advance, streak, point, settle, rest, read, write, limit, plan, over, listen, view, clock, get G() { return G; } } };
})();
