/* Rock clash: a game for two. Both players get the same questions and a rock at the top of a mountain. Each right answer makes your rock 10 km/h faster
   (and hotter, and stronger), each wrong one slows it by 5. When the time is up the rocks meet at the bottom and the faster one breaks the other.
   A friend plays through a live race room (live.js), which only works on the website. The computer can play anywhere.
   The run itself is an ordinary set of questions (run.js), so what you miss still goes on your review list. The drawing is in roll.js. */
window.Clash = (function () {
  "use strict";
  const { $, esc, icon, exhibits } = UI, LENS = [60, 120, 180, 300], QUICK = /^(mc|tfc|type)$/, START = 30, UP = 10, D = {}, plural = (n, w) => `${n} ${n === 1 ? w : w + "s"}`, fine = () => matchMedia("(pointer:fine)").matches;
  /* the computer: how long it takes compared with a test's own pace, how often it's right, and how its rock is dressed */
  const BOTS = { easy: { n: "Gravel", w: "Easy", s: "Four choices, slow rock", pace: 1.3, ok: .7, k: "111000" }, mid: { n: "Boulder", w: "Medium", s: "Four choices, faster rock", pace: .85, ok: .82, k: "930000" }, hard: { n: "Bedrock", w: "Hard", s: "Type the numbers, very fast rock", pace: .55, ok: .93, k: "687000" } };

  /* ---------- the questions: only the kinds you can answer with a tap or a number ---------- */
  const on = t => t === "speed" || t === "eighty" || (/^mix-/.test(t) && t !== "mix-excel" && Duel.can(t));
  const words = q => (JSON.stringify([q.q, q.say, q.lead, q.opts, q.ex, q.exs]).match(/[a-z]{2,}/gi) || []).length;
  /* with four choices, every typed number becomes something to tap. The few that can't are left out */
  const deal = (rng, o) => { const l = dealt(rng, o); if (!o.tap) return l; const t = l.map(q => Choices.four(q, rng)).filter(Boolean); return t.length >= Math.min(8, l.length) ? t : l; };
  function dealt(rng, o) {
    if (o.t === "speed") { const l = []; let s = null; for (let i = 0; i < 24; i++) { s = Runner.nextSum(rng, { level: "std", op: "" }, s); l.push({ k: "type", stat: "trade", type: s.op, q: s.q, val: s.a, exact: 1, ans: String(s.a), why: `${s.q} = ${s.a}.`, pace: 5 }); } return l; }
    if (o.t === "eighty") { const m = Runner.testOf("eighty").parts[0].make(rng, () => 1, {}); return (Array.isArray(m) ? m : m.qs).map(q => Object.assign({ stat: "trade", pace: 6 }, q)); }
    const T = Practice.get(o.t.slice(4)), out = [], long = [], seen = new Set(); for (let i = 0; i < 8 && out.length < 14; i++) { const p = Practice.plan(T, { subs: o.subs, all: false, n: 20, real: 1 }, rng), P = Practice.parts({ test: o.t, opt: p })[0], m = P && P.kind === "set" ? P.make(rng) : []; (Array.isArray(m) ? m : m.qs).forEach(q => { const id = JSON.stringify([q.q, q.opts, q.val, q.seq]); if (QUICK.test(q.k) && !q.bank && !seen.has(id)) { seen.add(id); (words(q) > 75 ? long : out).push(P.stat && !q.stat ? Object.assign({ stat: P.stat }, q) : q); } }); }
    /* nobody wants to read a page while the clock runs, so the long ones only fill in where a topic has little else */
    return out.length < 8 ? out.concat(long).slice(0, 14) : out;
  }
  const TEST = { id: "clash", track: "drills", name: "Rock clash", firms: [], src: [], unsure: [], facts: [], parts: [{ kind: "set", name: "Rock clash", stat: "", endless: true, clash: true, skip: true, make: (rng, w, o) => deal(rng, o) }] };
  const more = (P, o) => Store.fair(() => deal(Duel.dice(o.seed, 100 + P.qs.length), o)), pace = l => l.reduce((a, q) => a + (q.pace || 45), 0) / (l.length || 1);
  /* about how many you'd get through, from the pace of the real tests. People go faster than that on slow questions when a rock is coming at them */
  const known = {}, paceOf = d => { const k = (d.tap ? 1 : 0) + d.t + (d.u || []).join(); if (!known[k]) { const l = Store.fair(() => deal(Duel.dice(4242, 0), Duel.setup(Object.assign({ s: 4242 }, d, { c: 60 })))); const p = pace(l); known[k] = l.length ? (p > 20 ? 20 + (p - 20) / 2 : p) : -1; } return known[k]; }, about = d => { const p = paceOf(d); return p < 0 ? 0 : Math.max(1, Math.round(d.c / (p + 1.5))); };

  /* ---------- how fast each rock is going ---------- */
  function tally(P) { let v = 0, r = 0, w = 0; P.ans.forEach(a => { if (!a || !a.over || a.skipped) return; if (a.ok) { v++; r++; } else { v = Math.max(0, v - .5); w++; } }); return { v, r, w }; }
  const kmh = v => Math.round(START + UP * v), need = d => Math.max(2.5, about(d) * .45), heat = (d, v) => v / (v + need(d));
  /* everything the computer will do, worked out from the same number as the questions */
  const plans = {}; function bot(d) {
    const id = [d.s, d.bot, d.t, d.c, d.tap ? 1 : 0].join(); if (plans[id]) return plans[id]; const B = BOTS[d.bot], r = Duel.dice(d.s, 777), p = Math.max(2, paceOf(d)), l = [{ t: 0, v: 0, r: 0, w: 0 }]; let t = 0; for (let i = 0; i < 400 && t < d.c; i++) { const x = l[l.length - 1], ok = r() < B.ok; t += p * B.pace * (.55 + r() * .9); if (t < d.c) l.push(ok ? { t, v: x.v + 1, r: x.r + 1, w: x.w } : { t, v: Math.max(0, x.v - .5), r: x.r, w: x.w + 1 }); t += ok ? .7 : 3; } return (plans[id] = l);
  }
  const botAt = (d, s) => bot(d).filter(x => x.t <= s).pop() || bot(d)[0];

  /* ---------- the clash that's on now: { d, left, total, me, foe }, or null. It can go on after you've stopped, while your friend finishes ---------- */
  const side = (d, n, k, v, off) => ({ n, k, v, kmh: kmh(v), heat: Math.round(heat(d, v) * 100) / 100, off: !!off });
  function game() {
    const r = Runner.run, mine = r && r.opt && r.opt.clash ? r : null, d = mine && Duel.get(mine.opt.duel); if (mine && (mine.opt.fall || mine.opt.sarge)) return null;
    if (mine && d && d.bot) { const gone = (Date.now() - mine.opt.at) / 1000, f = botAt(d, gone); return { d, left: d.c - gone, total: d.c, me: side(d, "You", Wear.code(), tally(mine.parts[0]).v), foe: side(d, BOTS[d.bot].n, BOTS[d.bot].k, f.v) }; }
    const R = Race.room && Race.room(); if (!R || !R.v || !R.v.start || !R.d || !R.d.c || R.d.f || R.d.o || (mine && mine.opt.race !== R.code)) return null; const p = Race.rivals()[0], x = Duel.get(R.k), v = mine ? tally(mine.parts[0]).v : x && x.me ? x.me.s : 0;
    return { d: R.d, left: R.d.c - (Race.now() - R.v.start) / 1000, total: R.d.c, me: side(R.d, "You", Wear.code(), v), foe: p ? side(R.d, p.n, p.k, p.s, !p.on && !p.d) : side(R.d, "Your friend", "", 0, true) };
  }
  /* the picture stays the same one from start to finish, and is put back after each question */
  let pic = null; function place() { if (Fall.place() || Sarge.place()) return; const box = $("rollspot"), g = box && game(); if (!g) return; const key = Duel.keyOf(g.d); if (!pic || pic.key !== key) pic = Object.assign(Roll.scene(game), { key }); pic.into(box);
    /* what happened has to be on the screen, even if you'd scrolled down to a long answer */
    const c = document.querySelector(".clashq.yes, .clashq.nope"); if (c) { const t = c.getBoundingClientRect().top; if (t < box.getBoundingClientRect().bottom - 8 || t > innerHeight - 90) c.scrollIntoView({ block: "start" }); } }

  /* ---------- some devices ask for less movement, and then the rocks are still pictures. It says so, with a way to turn the movement on for this game alone ---------- */
  const TURN = `<button data-act="clashmove" data-v="1">Turn the animation on</button>`, why = () => (Store.get("prefs").move === 0 ? "You turned the animation off" : UI.still() ? "Your device is set to show less movement" : "Movement is switched off in this app");
  const hushed = () => (Roll.calm() ? `<div class="moves"><p>${why()}, so the rocks don't move.</p>${TURN}</div>` : "");

  /* ---------- the page while it's on ---------- */
  const KEYS = ["7", "8", "9", "del", "4", "5", "6", "-", "1", "2", "3", ".", "0", "/", "%", "ok"];
  const pad = () => `<div class="cpad">${KEYS.map(k => (k === "ok" ? `<button class="go" data-act="next">Go</button>` : `<button data-act="clashkey" data-v="${k}" aria-label="${{ del: "Delete", "-": "Minus", ".": "Point", "/": "Over", "%": "Percent" }[k] || k}">${k === "del" ? icon("del") : k === "-" ? "−" : k}</button>`)).join("")}</div>`;
  function Session(r, P) {
    if (r.opt.fall) return Fall.Session(r, P); if (r.opt.sarge) return Sarge.Session(r, P);
    const g = game(), d = Duel.get(r.opt.duel) || {}, begun = g ? g.left <= g.total : !!P.shown, head = `<header class="bar clashbar"><div><p class="mode">Rock clash</p><h1>${esc(Duel.topicName(d))}</h1></div>${Sound.button()}<button data-act="clashout">Stop here</button></header>${begun && Roll.calm() ? `<div class="moves slim">${TURN}</div>` : ""}<div id="rollspot"></div>`;
    if (!begun) return `${head}<div class="solo"><section class="card mid clashready"><h2>Get ready</h2><p class="lead">A right answer makes your rock ${UP} km/h faster. A wrong one slows it by ${UP / 2}.</p><p>You won't see the other rock's speed until they hit. The questions start when the rocks do.</p>${hushed()}</section></div>`;
    const q = P.qs[P.i], a = Runner.cur(), over = !!a.over, show = { open: !over, reveal: over, focus: fine() }, typed = q.k === "type", keys = typed && !over && !fine(), sum = (q.stat || P.stat) === "trade" ? "sum" : "";
    let body = Kinds.body(q, a, show); if (keys) body = body.replace('<input id="ans"', '<input id="ans" inputmode="none"');
    const right = typed ? Kinds.answer(q) || String(q.val) : "", said = !over ? "" : a.ok ? `<p class="cfb ok" role="status">${icon("check")}<span>Right</span><b>+${UP} km/h</b></p>` : `<p class="cfb no" role="status">${icon("cross")}<span>${a.skipped ? "Skipped. " : ""}${typed ? `The answer is <b>${esc(right)}</b>` : "The right one is marked"}</span>${a.skipped ? "" : `<b>${a.slow ? `−${UP / 2} km/h` : "No slower"}</b>`}</p><i class="chold" style="--left:${Math.max(0, (a.hold || 0) - Date.now())}ms"><b></b></i>`;
    const bad = a.bad && !over ? `<p class="say" role="status">${esc(a.bad)}</p>` : "", nav = over || !typed || keys ? "" : `<div class="nav"><button class="go" data-act="next">Check <kbd>Enter</kbd></button></div>`;
    /* what happened goes at the top of the card, so it's never off the bottom of a phone */
    const top = `<div class="ctop">${over ? said : `<p class="count"><span>Question ${P.i + 1}</span></p><button class="quiet" data-act="skip">Skip <kbd>S</kbd></button>`}</div>`;
    const card = `<section class="card q clashq ${over ? (a.ok ? "yes" : "nope") : ""}">${top}${q.say ? `<p class="bubble">${esc(q.say)}</p>` : ""}${q.lead ? `<p class="tell">${esc(q.lead)}</p>` : ""}<div class="ask ${sum}">${q.q.split("\n").filter(Boolean).map(x => `<p>${esc(x)}</p>`).join("")}</div>${Kinds.picture(q, a, show)}${body}${bad}${keys ? pad() : ""}${nav}</section>`, ex = `${q.exs ? exhibits(q.exs) : ""}${q.ex ? exhibits(q.ex) : ""}`;
    return `${head}${ex ? `<div class="two"><div class="side">${ex}</div><div>${card}</div></div>` : `<div class="solo">${card}</div>`}`;
  }
  /* called by run.js as soon as an answer is marked */
  function answered(P, a) { if (Runner.run.opt.fall) return Fall.answered(P, a); if (Runner.run.opt.sarge) return Sarge.answered(P, a); const was = tally({ ans: P.ans.filter(x => x !== a) }).v; a.slow = !a.ok && !a.skipped && was > 0 ? 1 : 0; Sound[a.ok ? "faster" : a.skipped ? "skip" : "slower"](); a.hold = Date.now() + (a.ok ? (Runner.run.opt.tap ? 480 : 650) : 3000); if (Runner.run.opt.race) Race.tell(); }
  function skip() { const P = Runner.part(), a = Runner.cur(); if (a.over || Runner.run.opt.sarge) return; a.skipped = true; a.over = true; a.ok = false; a.s = 0; a.bad = ""; delete a.v; delete a.draft; answered(P, a); Runner.show(); }

  /* ---------- time ---------- */
  let warm = "", spot = null;
  function hand(P) { P.tally = tally(P); P.ans.forEach(a => { if (!a) return; if (a.skipped) a.over = false; delete a.hold; delete a.slow; }); Runner.act.handin(); }
  function tick() {
    const r = Runner.run, P = r && r.opt && r.opt.clash ? Runner.part() : null, g = game(); if (!g) return;
    if (g.left < 9 && g.left > 0 && warm !== Duel.keyOf(g.d) && (P || $("rollspot"))) { warm = Duel.keyOf(g.d); Roll.ready(g.me.k); Roll.ready(g.foe.k); }
    if (g.left < 1 && g.left > 0 && $("rollspot")) spot = $("rollspot").getBoundingClientRect();
    if (P && Runner.view === "session") {
      P.spent = Math.max(0, Math.min(g.total, g.total - g.left));
      if (g.left <= 0) { const race = r.opt.race, key = r.opt.duel; if (race) Race.room().show = 1; hand(P); if (race) return meet(); const d = Duel.get(key), f = d.p[0]; Roll.smash({ from: spot, me: g.me, foe: Object.assign({}, g.foe, side(d, f.n, f.k, f.s)), final: () => Object.assign({ ok: true }, side(d, f.n, f.k, f.s)), done: () => Duel.show(1) }); return; }
      if (g.left <= g.total && !P.shown) { P.shown = 1; P.qspent = 0; return Runner.show(1); }
      const a = P.ans[P.i]; if (P.shown && a && a.over && Date.now() >= (a.hold || 0)) Runner.step();
    } else if (!P) meet();
  }
  /* two friends: the ending waits a moment for the other one's last speed to arrive */
  function meet() {
    const R = Race.room(), g = game(); if (!R || !R.d || R.d.f || R.d.o || !g || g.left > 0) return; if (!R.show || location.hash !== "#r-" + R.code) { if (Race.settled()) Duel.show(); return; } R.show = 0; const from = performance.now();
    Roll.smash({ from: spot, me: g.me, foe: g.foe, done: () => { Race.settled(); Duel.show(1); }, final: () => { const p = Race.rivals()[0], late = (performance.now() - from) / 1000, d = R.d; if (!p) return { ok: true, left: 1, kmh: START, heat: 0 }; const f = side(d, p.n, p.k, p.s); if (!p.d && !p.on) return Object.assign(f, { ok: late > 3, left: 1 }); return Object.assign(f, { ok: p.d || late > 8 }); } });
  }
  setInterval(tick, 100);

  /* ---------- the result ---------- */
  const line = p => `${kmh(p.s)} km/h`, count = p => (p.m + p.t ? `${p.m} right, ${p.t} wrong` : "No answers");
  function Result(d, k) {
    const crumbs = Pages.crumbs([["Challenge a friend", "challenge"], ["Rock clash"]]), me = d.me, f = d.p[0]; if (!me) return `${crumbs}<section class="card mid">${Pebble.draw("think")}<h1>This clash wasn't finished</h1><p>Start a new one and you'll both get new questions.</p><p class="row"><a class="btn go" href="#challenge">Start a new one</a></p></section>`;
    const res = f ? Math.sign(me.s - f.s) : 1, name = esc(f ? f.n : (d.left || [])[0] || "Your friend"), head = res > 0 ? `You smashed ${name}'s rock` : res < 0 ? `${name}'s rock smashed yours` : "It's a draw", lead = !f ? `${name} left before the end.` : res ? `${line(res > 0 ? me : f)} beats ${kmh(res > 0 ? f.s : me.s)}.` : `You both hit ${line(me)}, so both rocks cracked.`;
    const row = (p, n, i, mine) => `<li class="${mine ? "me" : ""}"><i>${i}</i>${Duel.who(mine ? Wear.code() : p.k, n)}<span>${line(p)}</span><em>${count(p)}</em></li>`, rows = [[me, "You", 1, true]].concat(f ? [[f, esc(f.n), 0, false]] : []).sort((a, b) => b[0].s - a[0].s).map(([p, n, , mine], i) => row(p, n, res === 0 ? 1 : i + 1, mine)).join("");
    const again = d.bot ? `<p class="row"><button class="go" data-act="clashagain" data-v="${k}">Clash again</button><button data-act="clashwatch" data-v="${k}">Watch the smash again</button><a class="btn" href="#a-${d.a}">See every answer</a></p>` : Race.next(d, `<button data-act="clashwatch" data-v="${k}">Watch the smash again</button>`);
    return `${crumbs}<section class="card result withpeb"><div><p class="mode">Rock clash${d.bot ? `, against the computer (${BOTS[d.bot].w.toLowerCase()})` : ""}</p><h1>${head}</h1><p class="lead">${lead}</p>${Duel.pills(d)}${again}${hushed()}</div>${Pebble.draw(...(res > 0 ? ["happy", { prop: "crown", up: 1, cls: "hop" }] : ["think", { prop: "glasses" }]))}</section>
    <section class="card"><h2>Final speeds</h2><ol class="board clashboard">${rows}</ol></section>${d.a ? Tower.landed(d.a, Date.now() - d.at < 6e5) : ""}`;
  }

  /* ---------- buttons ---------- */
  function start(x, lv) {
    const d = { t: x.t, s: Duel.seed(), n: x.n, u: x.u || null, c: x.c, bot: lv, tap: lv === "hard" ? 0 : 1, by: "", p: [], own: 1, at: Date.now() }; if (about(d) < 1) return; d.h = Duel.sum(d); Duel.put(d); Runner.start("clash", "practice", Object.assign(Duel.setup(d), { at: Date.now() + 3600 }));
  }
  let sure = 0;
  const act = {
    clashmove(v) { const p = Store.get("prefs"); p.move = +v; Store.set("prefs", p); if ($("clashmove")) return Duel.show(); document.querySelectorAll(".moves").forEach(e => e.remove()); const a = $("ans"); if (a && fine()) a.focus({ preventScroll: true }); },
    clashsnd() { Sound.toggle(); const b = document.querySelector(".clashbar .snd"); if (b) { b.outerHTML = Sound.button(); document.querySelector(".clashbar .snd").focus({ preventScroll: true }); } }, clashvol(v) { Sound.set(+v); if (+v) Sound.faster(); Duel.show(); },
    clashbot: (v, d) => start(d || Duel.chosen(), v), clashagain(k) { const d = Duel.get(k); start(d, d.bot); },
    clashwatch(k) { const d = Duel.get(k), f = d.p[0] || { n: (d.left || [])[0] || "Your friend", k: "", s: 0 }, s = side(d, f.n, f.k, f.s); Roll.smash({ me: side(d, "You", Wear.code(), d.me.s), foe: s, final: () => Object.assign({ ok: true, left: d.p[0] ? 0 : 1 }, s) }); },
    clashkey(v) { const b = $("ans"); if (!b || b.disabled) return; b.value = v === "del" ? b.value.slice(0, -1) : v === "-" ? (b.value.startsWith("-") ? b.value.slice(1) : "-" + b.value) : b.value + v; b.dispatchEvent(new Event("input", { bubbles: true })); },
    /* against the computer, stopping just ends it. Against a friend, your rock rolls on at the speed it has */
    clashout() {
      const b = document.querySelector('[data-act="clashout"]'); if (!sure) { sure = setTimeout(() => { sure = 0; if (b.isConnected) b.textContent = "Stop here"; }, 4000); b.textContent = "Press again to stop"; return; } clearTimeout(sure); sure = 0; const r = Runner.run; if (!r) return; if (r.opt.fall) return Fall.quit(); if (r.opt.sarge) return Sarge.quit();
      if (r.opt.race) { const R = Race.room(); if (R) R.show = 1; return hand(Runner.part()); } Duel.drop(r.opt.duel); Runner.run = null; Runner.keep(); Duel.act.playwith("clash");
    }
  };
  /* the choices on the challenge page, once this game is picked */
  function Card(x) {
    const ok = on(x.t), n = ok ? about(x) : 0; if (!ok || !n) return `<p class="tell">${ok ? "The parts you picked take too long for this one. Pick another topic." : `${esc(Duel.topicName(x))} doesn't work with this game. Pick quick sums, 80 in 8, or another topic.`}</p>`;
    return `<h2>3. How long is the roll?</h2><p class="chips">${LENS.map(v => `<button class="chip ${x.c === v ? "on" : ""}" data-act="clashlen" data-v="${v}" aria-pressed="${x.c === v}">${UI.spell(v)}</button>`).join("")}</p><p class="tell">${n < 4 ? `You'd only get through about ${n} in that time. ${x.c < 300 ? "Try a longer roll, or" : "Try"} a quicker topic.` : `That's about ${n} questions each.`}</p>
    ${Race.on ? `<h3>With a friend</h3><p class="chips" role="group" aria-label="How you answer">${[[1, "Four choices"], [0, "Type the numbers"]].map(([v, w]) => `<button class="chip ${x.tap === v ? "on" : ""}" data-act="clashtap" data-v="${v}" aria-pressed="${x.tap === v}">${w}</button>`).join("")}</p><p class="row"><button class="go" data-act="racenew">Clash with a friend <kbd>Enter</kbd></button><span class="tell" id="raceerr" role="status"></span></p>` : ""}<h3>Against the computer</h3><div class="bots">${Object.entries(BOTS).map(([k, b]) => `<button data-act="clashbot" data-v="${k}"><b>${b.w}</b><small>${b.s}</small></button>`).join("")}</div>${Race.away ? `<p class="tell">To play a friend, open <a href="${esc(Duel.site())}#challenge" target="_blank" rel="noopener">the website</a>. This version can't connect two people at once.</p>` : ""}<h3>Sound</h3><p class="chips" role="group" aria-label="Sound">${[[2, "Music and sounds"], [1, "Sounds only"], [0, "Off"]].map(([v, w]) => `<button class="chip ${Sound.level() === v ? "on" : ""}" data-act="clashvol" data-v="${v}" aria-pressed="${Sound.level() === v}">${w}</button>`).join("")}</p>
    <h3>Animation</h3><p class="chips" id="clashmove" role="group" aria-label="Animation">${[[1, "On"], [0, "Off"]].map(([v, w]) => `<button class="chip ${!Roll.calm() === !!v ? "on" : ""}" data-act="clashmove" data-v="${v}" aria-pressed="${!Roll.calm() === !!v}">${w}</button>`).join("")}</p>${Roll.calm() ? `<p class="tell">${why()}, so the rocks don't move.</p>` : ""}`;
  }
  /* while you wait for a friend who's still going */
  const Wait = d => { const f = Race.rivals()[0]; return `<section class="card mid clashready"><h2>You're rolling at ${line(d.me)}</h2><p>${f ? esc(f.n) : "Your friend"} is still answering. The rocks meet when the time runs out.</p></section>`; };

  return Object.assign(D, { TEST, LENS, BOTS, TURN, on, deal, pad, pace: paceOf, more, tally, game, place, Session, answered, skip, Result, Card, Wait, hushed, act, botAt, kmh, about });
})();
