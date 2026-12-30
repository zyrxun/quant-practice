/* Running a test: opening its parts, keeping time, moving between questions, marking and saving.
   The unfinished run is kept in this browser, so a closed tab loses nothing. */
window.Runner = (function () {
  "use strict";
  const { $, esc, paras, clockText, icon, exhibit, exhibits, today } = UI;
  const KEY = "daily-practice:run2", TARGET = 40, rng = Math.random, SLOTS = 40;
  const R = { run: null, parked: {}, caps: {}, show: () => {}, go: () => {} };
  let live = null;
  const testOf = id => SPECIAL[id] || TESTS.find(t => t.id === id) || Practice.testOf(id) || Firms.testOf(id), partsOf = r => (/^mix-/.test(r.test) ? Practice.parts(r) : testOf(r.test).parts).filter(p => !p.from || !(r.opt.leave || []).includes(p.from)), part = () => R.run && R.run.parts[R.run.p], cur = () => { const P = part(); return P.ans[P.i] || (P.ans[P.i] = {}); }, real = () => R.run.mode === "real";
  const keyOf = r => (r.mode === "daily" ? `daily:${r.block}` : `${r.mode}:${r.test}${r.opt && r.opt.duel ? ":" + r.opt.duel : ""}${r.test === "b-talk" && r.opt && r.opt.id ? ":" + r.opt.id : ""}`);
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ run: R.run, parked: R.parked })); } catch (e) { /* private window or full */ } };
  const fine = () => matchMedia("(pointer:fine)").matches;

  /* question types missed lately come up more often */
  const weightFor = stat => { const t = Store.get("stats").types || {}; return k => { const x = t[stat + ":" + String(k).replace(/^m:/, "")]; if (!x) return 1.5; return 1 + 3 * (1 - x.last.reduce((a, b) => a + b, 0) / x.last.length); }; };
  function note(stat, list) {
    if (!stat || !list.length) return; const s = Store.get("stats"); s.types = s.types || {};
    list.forEach(([t, ok]) => { const k = stat + ":" + String(t).replace(/^m:/, ""), x = s.types[k] || { n: 0, ok: 0, last: [] }; x.n++; x.ok += ok ? 1 : 0; x.last = x.last.concat(ok ? 1 : 0).slice(-8); s.types[k] = x; });
    Store.set("stats", s);
  }
  const typeName = (stat, t) => ({ num: Gen.NUM[t], prob: Gen.PROB[t], seq: Gen.SEQ[t], trade: Gen.OPS[String(t).replace("m:", "")] || (/^(m:|gap$)/.test(t) ? "Missing number" : ""), deep: window.Deep && Deep.NAME[t] }[stat] || t);

  /* ---------- starting, leaving, coming back ---------- */
  function park() { if (R.run) { const P = part(); if (P) calm(P); R.last = keyOf(R.run); delete R.run.sure; R.parked[R.last] = R.run; } stopLive(); R.run = null; keep(); }
  /* a clock that was tied to this moment can't be picked up later */
  function calm(P) { if (P.stage === "play") P.stage = P.kind === "game" ? "how" : "ready"; if (P.stage === "speak" || P.stage === "mic") P.stage = "prep"; P.prepAt = P.spent; P.ans.forEach(a => { if (a) delete a.saying; }); }
  function start(id, mode, opt) {
    opt = opt || {}; if (!testOf(id)) return;
    park(); const key = keyOf({ test: id, mode, block: opt.block, opt }); let old = R.parked[key]; if (old && mode === "daily" && old.date !== today()) old = null;
    if (old && !opt.fresh) { delete R.parked[key]; R.run = reopen(old); return R.go("session"); }
    delete R.parked[key];
    R.run = { v: 2, test: id, mode, block: opt.block, date: today(), at: Date.now(), opt, p: -1, parts: [], results: [], stage: "" };
    nextPart(); const P = part(); if (P && P.kind === "set" && !P.qs.length) { R.run = null; return R.go("review"); } R.go("session");
  }
  const resume = key => { const r = R.parked[key]; if (!r) return R.go("home"); park(); delete R.parked[key]; R.run = reopen(r); R.go("session"); };
  const discard = key => { delete R.parked[key]; keep(); R.show(); };
  const away = r => (r.opt.duel ? "d-" + r.opt.duel : r.mode === "daily" ? "daily" : r.opt.unit ? "u-" + r.opt.unit : r.test === "baseline" ? "road" : Scores.of(r.test) ? "games" : homeOf(r.test)), oneGo = r => r.parts.length === 1 && /^(game|sprint)$/.test(r.parts[0].kind);
  /* a game or a sprint can't be picked up half way, so leaving one ends it */
  const leave = () => { const r = R.run, to = away(r); if (oneGo(r) && !r.opt.duel) { stopLive(); R.run = null; keep(); } else park(); R.go(to); };
  const homeOf = id => ({ matset: "mat", weak: "weak", review: "review", retry: "review", video: "video", clash: "challenge", fall: "challenge", sarge: "challenge" }[id] || (id.startsWith("f-") ? "firm-" + id.slice(2) : id.startsWith("mix-") ? "p-" + id.slice(4) : "t-" + id));
  function startBlock(b, fresh) { const B = Plan.BLOCK[b]; start(B.test, "daily", Object.assign({ block: b, fresh }, B.opt)); }

  /* the questions for part k. In a challenge everyone gets the same ones, whatever they have done before */
  const deal = (s, k, opt) => (opt.seed ? Store.fair(() => s.make(Duel.dice(opt.seed, k), () => 1, s.clash ? opt : opt.mem || (opt.mem = {}))) : s.make(rng, weightFor(s.stat), opt));
  /* four choices in place of typing? Whoever made the challenge picks for everyone, and daily practice always asks each question the way it was written */
  const fourWays = r => (r.opt.seed ? !!r.opt.tap : r.mode !== "daily" && Choices.on());
  const swapTo = (P, to) => { P.tap = to; if (P.kind === "set") P.qs = P.qs.map((q, i) => { const a = P.ans[i] || {}; if (a.over || !(Choices.typed(q) || Choices.turned(q)) || !!to === Choices.turned(q)) return q; ["v", "draft", "bad"].forEach(k => { delete a[k]; }); return to ? Choices.turn(q, rng) : Choices.back(q); }); };
  const reopen = r => { const P = r.parts[r.p]; if (r.mode === "daily" && P && P.tap) swapTo(P, 0); return r; };
  function nextPart() {
    const r = R.run, specs = partsOf(r); r.p++;
    if (r.p >= specs.length) return finishRun();
    const s = specs[r.p], P = r.parts[r.p] = { ans: [], i: 0, spent: 0, qspent: 0, stage: "go" };
    ["kind", "name", "secs", "per", "first", "rest", "back", "skip", "mark", "quick", "endless", "clash", "stat", "calc", "nocalc", "chat", "sqlpad", "game", "rounds", "from"].forEach(k => { if (s[k] !== undefined) P[k] = s[k]; });
    if (P.kind === "set") {
      const m = deal(s, r.p, r.opt), g = r.opt.seed ? Duel.dice(r.opt.seed, 50 + r.p) : rng, o = Array.isArray(m) ? { qs: m } : m; P.qs = o.qs.map(Choices.back); P.tap = !s.clash && fourWays(r) ? 1 : 0; if (P.tap) P.qs = P.qs.map(q => Choices.turn(q, r.opt.seed ? P.dice || (P.dice = Duel.dice(r.opt.seed, 60 + r.p)) : rng)); delete P.dice; if (o.secs) P.secs = o.secs; ["tabs", "exs", "title", "intro"].forEach(k => { if (o[k]) P[k] = o[k]; });
      P.qs.forEach(q => { if (q.k === "order" && q.a.every((x, i) => x === i)) { const mix = Gen.kit(g).shuffle(q.items.map((_, i) => i)), was = q.items; q.items = mix.map(i => was[i]); q.a = q.a.map(x => mix.indexOf(x)); } });
      P.pace = paceOf(P);
      if (o.pick) { const A = Store.get("attempts"); A.seen = A.seen || {}; A.seen[o.pick] = (A.seen[o.pick] || 0) + 1; Store.set("attempts", A); }
      if (P.sqlpad || P.qs.some(q => q.k === "sql" || q.pad)) needSql(P);
    }
    if (P.kind === "sprint") { P.stage = "ready"; P.tap = fourWays(r) ? 1 : 0; P.done = []; P.count = r.opt.rounds || P.rounds || 1; P.level = r.opt.level || Store.get("prefs").level || "std"; P.op = r.opt.op || ""; P.len = +r.opt.len || 120; }
    if (P.kind === "code") { P.id = s.id || r.opt.id || pickProblem(s.pool, r.opt.redo, r.date, r.parts.map(x => x.id)); P.tries = 0; if (r.opt.trail) P.trail = r.opt.trail.slice(); if (r.opt.redo) P.text = problem(P.id).starter; }
    if (P.kind === "talk") { P.id = !r.p && talkOf(r.opt.id) ? r.opt.id : pickTalk(s.only || r.opt.only, r.parts.map(x => x.id)); P.stage = r.p && r.parts[r.p - 1].kind === "talk" ? "prep" : "ready"; P.film = r.p ? r.parts[r.p - 1].film : !window.claude; P.notes = (!r.p && r.opt.notes) || ""; P.text = ""; P.ticks = []; P.said = 0; P.tries = !r.p && r.opt.prior ? [r.opt.prior] : []; P.fix = P.tries.length ? P.tries[0].fix : ""; P.story = (!r.p && r.opt.mine) || ""; }
    if (P.kind === "game") P.stage = "how";
    if (P.kind === "case") P.id = Plan.caseNo(r.date) % CASES.length;
    if (r.mode === "real" && r.p > 0 && !["game", "talk"].includes(P.kind)) P.wait = true;
    keep();
  }
  /* seconds for each question in the real test */
  const paceOf = P => (P.per === "table" ? (P.first + 2 * P.rest) / 3 : P.per || (P.secs && P.qs.length ? P.secs / P.qs.length : 0));
  /* questions about data get their options from the real tables */
  function needSql(P) {
    const build = () => { P.qs.forEach(q => {
      if (q.find) { q.a = q.opts.indexOf(String(Sql.run(q.db, q.find).rows[0][0])); delete q.find; }
      if (q.near) { const [sql, unit, spread] = q.near, v = Sql.run(q.db, sql).rows[0][0], d = Math.max((String(v).split(".")[1] || "").length, unit === "%" ? 1 : 0), l = [v].concat(spread.map(x => v + x)).sort((a, b) => a - b); q.opts = l.map(x => Gen.commas(x.toFixed(d)) + unit); q.a = l.indexOf(v); delete q.near; }
    }); P.stage = P.stage === "loading" ? "go" : P.stage; };
    if (P.qs.some(q => q.find || q.near)) P.stage = "loading";
    if (Sql.ready()) return build();
    Sql.start().then(() => { build(); if (part() === P) { keep(); R.show(); } }, () => { if (part() === P) { P.stage = "nosql"; R.show(); } });
  }

  /* ---------- the clock ---------- */
  const limitFor = P => { if (P.per !== "table") return P.per; const q = P.qs[P.i], b = P.qs[P.i - 1]; return b && JSON.stringify(b.ex) === JSON.stringify(q.ex) ? P.rest : P.first; };
  function time() {          /* {left, soft} in seconds, or null when there's no clock */
    const P = part(); if (!P || P.wait || P.stage === "loading" || P.stage === "self") return null;
    if (live && live.kind === "sprint") return { left: (live.end - performance.now()) / 1000 };
    if (P.kind === "talk") { if (P.stage === "prep") return { left: 30 - (P.spent - (P.prepAt || 0)), per: 1, word: "left" }; if (P.stage === "speak" && live && live.start) return { left: 120 - (performance.now() - live.start) / 1000 }; return null; }
    if (P.kind === "game" || P.kind === "sprint") return null;
    if (real()) return P.per ? { left: limitFor(P) - P.qspent, per: 1 } : { left: P.secs - P.spent };
    if (R.run.mode === "daily") return { left: Plan.BLOCK[R.run.block].mins * 60 - P.spent, soft: 1 };
    const a = P.kind === "set" && P.stage === "go" && P.ans[P.i], lim = P.kind === "set" && P.stage === "go" ? P.qs[P.i].pace || P.pace : 0;
    return lim ? { up: a && a.over ? a.t || 0 : (a && a.t) || 0, lim } : { up: P.spent };
  }
  function paintClock() {
    const c = $("clock"); if (!c) return; const t = R.run && time();
    c.parentElement.hidden = !t; if (!t) return;
    if (t.up !== undefined) c.textContent = clockText(t.up); else c.textContent = t.left < 0 && t.soft ? `${clockText(-t.left)} over` : clockText(t.left);
    c.parentElement.classList.toggle("late", t.left !== undefined && t.left <= (t.per ? 10 : 30)); const w = t.word || (t.lim ? `of ${clockText(t.lim)}` : t.up !== undefined ? "so far" : t.soft && t.left < 0 ? "" : t.per ? "" : "left"), one = !t.word && (t.lim || t.per); if (c.dataset.w !== w + one) { c.dataset.w = w + one; $("clockword").innerHTML = `${w}${one ? `<span class="wide"> for this one</span>` : ""}`; }
  }
  let last = performance.now(), since = 0;
  /* time spent on the question itself, not on reading the working afterwards */
  function onIt(P, dt) { if (P.kind !== "set" || P.stage !== "go") return; const a = P.ans[P.i] || (P.ans[P.i] = {}); if (!a.over || real()) a.t = (a.t || 0) + dt; }
  /* called before the question changes, so a quick answer still gets its share of the clock */
  function stamp() { const P = part(), now = performance.now(), dt = Math.min(2, (now - last) / 1000); if (!P || P.wait || R.view !== "session" || dt <= 0) return; last = now; P.spent += dt; P.qspent += dt; onIt(P, dt); }
  setInterval(() => {
    const now = performance.now(), P = part(), hard = P && real(), dt = Math.min(hard ? 3600 : 2, (now - last) / 1000); last = now;
    if (!P || R.view !== "session" || P.wait || ["loading", "self", "nosql"].includes(P.stage)) return;
    if (document.visibilityState === "visible" || hard) { P.spent += dt; P.qspent += dt; onIt(P, dt); }
    paintClock();
    if (live && live.kind === "sprint" && now >= live.end) return sprintEnd();
    if (live && live.kind === "talk" && live.start && P.stage === "speak" && now - live.start >= 120000) return stopSpeak();
    if (live && live.ears && live.start) Ears.watch(live.ears, live.level ? live.level() : undefined);
    if (live && live.kind === "say" && live.start) { const l = 60 - (now - live.start) / 1000; if (l <= 0) return act.say(); if ($("saying")) $("saying").textContent = `${clockText(l)} left`; }
    if (hard && P.kind === "set") { if (P.per ? P.qspent >= limitFor(P) && P.stage === "go" : P.spent >= P.secs) return P.per ? step(true) : endPart(); }
    if (hard && P.kind === "code" && P.spent >= P.secs) return act.codestop();
    if ((since += dt) > 5) { since = 0; keep(); }
  }, 250);

  /* ---------- moving through a set ---------- */
  /* he's seen the solution but hasn't said how he went */
  const unsaid = (q, a) => q.k === "self" && a.v === undefined && !a.gave;
  /* in a timed set, moving on from one of these counts as answering it: the working is on paper */
  const dealt = (q, a) => Kinds.given(q, a) || (q.k === "self" && !!a.gone && !a.skipped);
  const locked = (P, a) => a.over || (real() && !P.back && a.gone);
  function mark(q, a) { const g = Kinds.grade(q, a); a.s = g.s; a.ok = g.ok; return g; }
  function jump(i) { const P = part(); if (P.kind !== "set" || P.clash || (real() && !P.back) || i < 0 || i >= P.qs.length) return; if (P.stage === "go") stamp(); delete P.tour; P.i = i; P.qspent = 0; P.stage = "go"; R.show(1); }
  function step(timeout) {
    const P = part(), a = cur(); stamp(); a.gone = true; if (timeout) a.late = true;
    if (P.clash && P.i >= P.qs.length - 3) P.qs = P.qs.concat(Clash.more(P, R.run.opt));
    else if (P.endless && P.i >= P.qs.length - 3) { const z = R.run.opt.seed, m = testOf(R.run.test).parts[R.run.p].make(z ? Duel.dice(z, 100 + P.qs.length) : rng, () => 1), g = z ? Duel.dice(z, 9000 + P.qs.length) : rng; P.qs = P.qs.concat(P.tap ? m.map(q => Choices.turn(q, g)) : m); }
    P.qspent = 0;
    if (P.tour) { const n = P.tour.find(i => i > P.i); if (n !== undefined) { P.i = n; return R.show(1); } delete P.tour; P.stage = "check"; return R.show(1); }
    if (P.i + 1 < P.qs.length) { P.i++; return R.show(1); }
    if ((real() && P.back) || (!real() && P.qs.some((q, i) => { const x = P.ans[i]; return !x || x.flag || !(x.over || x.skipped); }))) { P.stage = "check"; return R.show(1); }
    endPart();
  }
  function forward() {
    const P = part(), q = P.qs[P.i], a = cur(); if (P.clash) { if (!a.over && P.shown) check(); return; }
    if (!real()) return a.over ? (Mat.open(q, a) ? undefined : step()) : check();
    const some = Kinds.given(q, a) || (Array.isArray(a.v) && a.v.length > 0), bad = some && Kinds.problem(q, a);
    if (bad) { a.bad = bad; return R.show(); }
    if (!some && P.skip === false) { a.bad = "This test doesn't let you leave a question. Answer it to go on."; return R.show(); }
    a.bad = ""; if (!some) a.passed = 1; if (q.k === "sql") sqlGood(q, a); step();
  }
  function check() {
    const P = part(), q = P.qs[P.i], a = cur(); if (a.over) return; stamp(); a.bad = Kinds.problem(q, a); if (a.bad) return R.show();
    if (q.k === "sql") { if (!Sql.ready()) { a.bad = "The database is still loading. Try again in a moment."; return R.show(); } sqlGood(q, a); }
    const g = mark(q, a); if (P.clash) { a.over = true; R.fresh = true; Clash.answered(P, a); return R.show(); }
    if (!g.ok && ["type", "sheet", "sql"].includes(q.k) && (q.k !== "type" || !a.tries)) {
      a.tries = (a.tries || 0) + 1; if (q.hint) a.hint = a.hint || true;
      a.bad = q.k === "sql" ? sqlDiff(q, a) : q.k === "sheet" ? `Not yet. The result should be ${Kinds.said(Kinds.value(q.sol)).replace(/<[^>]+>/g, "").replace("Result: ", "")}.` : q.hint ? "Not quite. Have another go with the hint." : "Not quite. Have another go.";
      R.show(); const i = $("ans") || $("fx"); if (i && i.select && fine()) i.select(); return;
    }
    a.over = true; R.fresh = true; R.show();
  }
  const sqlGood = (q, a) => { if (!Sql.ready()) return; a.out = trim(Sql.run(q.db, a.sql || "")); a.good = Sql.same(Sql.run(q.db, a.sql || ""), Sql.run(q.db, q.sol), q.sort); };
  const trim = r => (r.rows && r.rows.length > 60 ? { cols: r.cols, rows: r.rows.slice(0, 60) } : r);
  function sqlDiff(q, a) { const x = Sql.run(q.db, a.sql), y = Sql.run(q.db, q.sol); if (x.error) return "It didn't run. Read the error under your query."; const w = r => (r.rows[0] || r.cols).length; return x.rows.length !== y.rows.length ? `Not yet. Yours has ${x.rows.length} row${x.rows.length === 1 ? "" : "s"}, the answer has ${y.rows.length}.` : w(x) !== w(y) ? `Not yet. Yours has ${w(x)} column${w(x) === 1 ? "" : "s"}, the answer has ${w(y)}.` : q.sort && Sql.same(x, y) ? "The rows are right but the order isn't." : "Not yet. The shape is right but some values are different."; }

  /* ---------- marking and saving ---------- */
  const toMark = (q, a) => (q.k === "write" ? Kinds.given(q, a) : q.k === "self" && dealt(q, a));
  function endPart() {
    const P = part(); stopLive(true);
    if (P.kind === "set") {
      if (real() && !P.selfed && P.qs.some((q, i) => (q.k === "write" || (q.k === "bank" && q.val === undefined)) && Kinds.given(q, P.ans[i] || {}))) { P.stage = "self"; return R.show(1); }
      R.run.results.push(scoreSet(P));
    }
    nextPart(); if (R.run) R.show(1);
  }
  function scoreSet(P) {
    const hard = real(), seen = P.qs.map((q, i) => ({ q, a: P.ans[i] || {} })).map(x => { if (hard || !x.a.over || x.q.k === "write" || x.q.k === "bank") mark(x.q, x.a); if (x.a.gave) { x.a.ok = false; x.a.s = 0; } if (!hard && !x.a.over) { x.a.s = 0; x.a.ok = false; x.a.v = undefined; } return x; });
    const tried = seen.filter(x => (hard ? Kinds.given(x.q, x.a) : x.a.over && !Mat.open(x.q, x.a))), list = P.endless ? seen.filter(x => x.a.gone || Kinds.given(x.q, x.a)) : hard ? seen : tried;
    const right = tried.filter(x => x.a.ok).length, wrong = tried.length - right, two = P.qs.every(q => q.k === "sjt"), iv = P.qs.some(q => q.k === "interval"), sum = tried.reduce((n, x) => n + x.a.s, 0);
    let score = P.mark && hard ? right - wrong : two ? sum * 2 : sum, max = two ? list.length * 2 : list.length; score = Math.round(score * 10) / 10;
    const blank = list.length - tried.length, text = P.mark && hard ? `${score} mark${score === 1 ? "" : "s"} (${right} right, ${wrong} wrong)` : iv ? `${sum.toFixed(1)} of ${max}` : P.endless ? `${right} right, ${wrong} wrong` : `${String(score)} of ${max}`;
    [...new Set(tried.map(x => x.q.stat || P.stat))].forEach(st => note(st, tried.filter(x => (x.q.stat || P.stat) === st).map(x => [x.q.type, x.a.ok && !x.a.hint])));
    tried.forEach(({ q, a }) => { if (q.k === "bank") Mat.did(q.sol, a.ok); });
    seen.forEach(({ q, a }) => {
      const wrong = (Kinds.given(q, a) && !a.ok && !(a.s >= 0.5)) || a.gave || (a.late && !a.ok) || (a.tries && (q.k === "type" || q.typed)); if (!tried.some(x => x.a === a) && !a.late) return;
      if (q.rid) Study.mark(q.rid, a.ok && !a.hint && !a.tries); else if (wrong) Study.add(whole(P, q), { test: P.from || R.run.test, stat: P.stat });
    });
    const tq = tried.reduce((o, x) => { const lim = x.q.pace || P.pace; if (lim) { o.n++; o.t += x.a.t || 0; o.lim += lim; } return o; }, { n: 0, t: 0, lim: 0 });
    Seen.mark([...new Set(tried.map(x => x.q.fx).filter(Boolean))]);
    if (tried.some(x => x.q.k === "sjt")) { const t = Store.get("talk"); t.sjt = t.sjt || {}; tried.forEach(x => { if (x.q.k === "sjt") t.sjt[x.q.id] = R.run.date; }); Store.set("talk", t); }
    return { name: P.name, kind: "set", right, wrong, blank, total: list.length, score, max, text, early: hard && P.ended && seen.some(x => !(x.a.t > 0)) ? 1 : undefined, secs: Math.round(P.spent), of: P.endless ? 0 : P.qs.length, count: P.endless && !P.clash ? right : undefined, tq: tq.n ? { n: tq.n, t: Math.round(tq.t * 10) / 10, lim: Math.round(tq.lim * 10) / 10 } : undefined };
  }
  /* a question that can be asked again on its own, with the tables it needs */
  function whole(P, q) {
    q = Choices.back(q); const c = Object.assign({}, q), ex = [].concat(P.exs || [], P.tabs && q.tab !== undefined ? [P.tabs[q.tab].ex] : [], q.exs || [], q.ex || []); delete c.exs; delete c.tab; delete c.ex;
    if (ex.length) c.ex = ex; if (P.sqlpad) c.pad = P.sqlpad; if (!c.pace && P.pace) c.pace = Math.round(P.pace); return c;
  }
  /* what's kept for looking back: questions, answers, and each table or text only once */
  function detail(P, res) {
    const pool = [], at = e => { const s = JSON.stringify(e); let i = pool.indexOf(s); if (i < 0) i = pool.push(s) - 1; return i; };
    const o = { name: P.name, kind: P.kind, res }; if (P.from) o.from = P.from; if (P.pace) o.pace = Math.round(P.pace * 10) / 10;
    if (P.kind === "set") {
      const n = P.endless ? res.total : P.qs.length; o.stat = P.stat; o.tabs = P.tabs; o.exs = P.exs; o.title = P.title;
      o.qs = P.qs.slice(0, n).map(q => { const c = Object.assign({}, q); if (c.ex) { c.x = [].concat(c.ex).map(at); delete c.ex; } if (c.exs) { c.x = c.exs.map(at); delete c.exs; } return c; });
      o.ans = o.qs.map((_, i) => { const a = Object.assign({}, P.ans[i] || {}); ["bad", "gone", "saying", "sel", "help"].forEach(k => delete a[k]); if (a.out) delete a.out; if (a.t) a.t = Math.round(a.t * 10) / 10; return a; }); o.pool = pool.map(s => JSON.parse(s));
    }
    ["done", "tap", "id", "text", "said", "deaf", "reply", "ticks", "notes", "level", "mark", "fix", "story"].forEach(k => { if (P[k] !== undefined && P.kind !== "set") o[k] = P[k]; }); if (P.kind === "talk" && (P.tries || []).length) o.tries = keepTries(P);
    return JSON.parse(JSON.stringify(o));
  }
  /* was any of it answered from four choices that are normally typed? */
  const tapped = P => (P.kind === "sprint" ? !!P.tap : (P.qs || []).some(Choices.turned));
  const addUp = l => { const x = l.filter(o => o.tq).reduce((o, y) => ({ n: o.n + y.tq.n, t: o.t + y.tq.t, lim: o.lim + y.tq.lim }), { n: 0, t: 0, lim: 0 }); return x.n ? { n: x.n, t: Math.round(x.t * 10) / 10, lim: Math.round(x.lim * 10) / 10 } : undefined; };
  function finishRun() {
    { const r = R.run; if (r.test !== "baseline" && r.results.length && r.results.every(x => x.kind === "set" && !(x.right + x.wrong))) { const to = away(r); R.run = null; keep(); return R.go(to); } }      /* nothing answered, so nothing to keep */
    const r = R.run, t = testOf(r.test), res = r.results, A = Store.get("attempts"); A.n = (A.n || 0) + 1; A.list = A.list || [];
    const sc = res.filter(x => x.max), score = sc.reduce((n, x) => n + x.score, 0), max = sc.reduce((n, x) => n + x.max, 0), secs = r.parts.reduce((n, p) => n + p.spent, 0), pct = max ? Math.max(0, Math.round(score / max * 100)) : undefined;
    const e = { id: A.n, slot: "att-" + (A.n % SLOTS), test: r.test, mode: r.mode, at: Date.now(), secs: Math.round(secs), text: res.length === 1 ? res[0].text : max ? `${pct}% overall` : "Done", pct };
    if (res.length === 1 && res[0].count !== undefined) e.count = res[0].count; if (r.block) e.block = r.block; if (res.some(x => x.early || (x.of && x.total < x.of))) e.part = 1; const sp = r.parts[0]; if (sp && sp.kind === "sprint") { e.len = sp.len; if (sp.op) e.op = sp.op; e.level = sp.level; } if (r.opt.chain) e.chain = r.opt.chain;
    const sets = res.filter(x => x.kind === "set"); if (sets.length) { e.n = sets.reduce((n, x) => n + x.right + x.wrong, 0); e.ok = sets.reduce((n, x) => n + x.right, 0); }
    const tq = addUp(res); if (tq) e.tq = tq; if (r.parts.some(tapped)) e.tap = 1; if (r.opt.mine) e.mine = r.opt.mine; if (r.opt.duel) e.duel = r.opt.duel; if (r.opt.from) e.from = r.opt.from; if (r.opt.unit) e.unit = r.opt.unit; if (r.test === "baseline") Coach.placed(r); if (r.test === "matset") e.ids = r.opt.ids; if (/^mix-/.test(r.test)) e.opt = { subs: r.opt.subs, n: r.opt.n, real: r.opt.real };
    /* a firm's full run also counts as an attempt at each test inside it */
    const inner = t.firm ? [...new Set(r.parts.map(p => p.from))].map((from, k) => { const l = res.filter((x, i) => r.parts[i].from === from), m = l.filter(x => x.max), mx = m.reduce((n, x) => n + x.max, 0), p = mx ? Math.max(0, Math.round(m.reduce((n, x) => n + x.score, 0) / mx * 100)) : undefined, o = { id: e.id + (k + 1) / 100, in: e.id, slot: e.slot, test: from, mode: r.mode, at: e.at, secs: Math.round(r.parts.filter(x => x.from === from).reduce((n, x) => n + x.spent, 0)), text: l.length === 1 ? l[0].text : mx ? `${p}% overall` : "Done", pct: p }, q = addUp(l); if (l.length === 1 && l[0].count !== undefined) o.count = l[0].count; if (q) o.tq = q; if (r.parts.some(x => x.from === from && tapped(x))) o.tap = 1; if (l.some(x => x.of && x.total < x.of)) o.part = 1; return o; }) : [];
    A.list = A.list.concat(inner, e).slice(-500); Store.set("attempts", A);
    Store.set(e.slot, { id: e.id, test: r.test, mode: r.mode, at: e.at, parts: r.parts.map((p, i) => detail(p, res[i])) });
    if (t.mock) { const d = Plan.dayDoc(r.date); if (UI.fromIso(r.date).getDay() === 6 || !d.blocks.mock) d.blocks.mock = { kind: t.mock, parts: res.map(x => x.text), at: Date.now() }; Store.set("day-" + r.date, d); }
    if (t.drill) { const P = r.parts[0], x = res[0], id = r.block || t.drill; Plan.save(r.date, id, P.kind === "sprint" ? { score: x.score, rounds: P.done.map(y => y.n), slow: x.slow, level: P.level, tap: P.tap || undefined } : P.kind === "code" ? { id: P.id, right: P.solved ? 1 : 0, total: 1, tries: P.tries, secs: Math.round(P.spent) } : P.kind === "talk" ? { id: P.id, said: Math.round(P.said), text: (P.text || "").slice(0, 6000), reply: (P.reply || "").slice(0, 3000), ticks: P.ticks, mark: P.mark || undefined, tries: (P.tries || []).length ? keepTries(P) : undefined, story: P.story || undefined } : P.kind === "case" ? { id: P.id } : { right: x.score, total: x.max, secs: x.secs }, r.mode === "daily"); }
    r.parts.forEach((P, i) => { if (P.kind !== "talk") return; const k = { slot: e.slot, id: e.id, i, day: t.drill ? r.date : "", block: r.mode === "daily" }; if (judging && judging.P === P) judging.saved = k; if (P.story) Stories.tell(`a${e.id}:${i}`, P.story, P.id, P.mark && P.mark.score); });
    Prep.finished(r, e); if (r.opt.duel) Duel.done(r, e, res); if (r.opt.race) Race.finished(r.opt.race, r.opt.duel); R.run = null; keep(); R.go(r.opt.race ? "r-" + r.opt.race : r.opt.duel ? "d-" + r.opt.duel : "a-" + e.id);
  }

  /* ---------- the session screen ---------- */
  function Session() {
    const r = R.run, t = testOf(r.test), P = part(), specs = partsOf(r), n = specs.length; if (P.clash) return Clash.Session(r, P);
    const mode = { real: "Timed test", practice: "Practice", daily: "Daily session" }[r.opt.duel ? "duel" : r.mode] || (r.opt.race ? "Live race" : "Challenge");
    let steps = "";
    if (r.mode === "daily") { const d = Plan.dayDoc(r.date).blocks, rows = Plan.planFor(r.date).rows; if (rows.length > 1) steps = `<ol class="steps">${rows.map(b => `<li class="${b === r.block ? "on" : d[b] ? "did" : ""}">${b === r.block || d[b] ? `<span ${b === r.block ? 'aria-current="step"' : ""}>${d[b] ? icon("check") : ""}${Plan.BLOCK[b].name}</span>` : `<button data-act="block" data-v="${b}">${Plan.BLOCK[b].name}</button>`}</li>`).join("")}</ol>`; }
    else if (n > 1) steps = `<ol class="steps">${specs.map((p, i) => `<li class="${i === r.p ? "on" : i < r.p ? "did" : ""}"><span>${i < r.p ? icon("check") : ""}${esc(p.name)}</span></li>`).join("")}</ol>`;
    const body = P.wait ? Wait(P, n) : { set: Questions, sprint: Sprint, code: Code, talk: Talk, game: Game, case: Case }[P.kind](P);
    const set = P.kind === "set" && !P.wait && P.stage === "go", done = set ? (P.endless ? 0 : (P.i + (P.ans[P.i] && P.ans[P.i].over ? 1 : 0)) / P.qs.length) : 0;
    return `<header class="bar"><div><p class="mode">${mode}</p><h1>${esc(r.mode === "daily" ? Plan.BLOCK[r.block].name : chosen(r) || t.name)}</h1></div><p class="clock" hidden>${icon("clock")}<b id="clock"></b> <span id="clockword"></span></p><button data-act="leave">${oneGo(r) ? "Quit" : `<span class="wide">Save and leave</span><span class="slim">Leave</span>`}</button></header>${r.opt.race ? Race.Strip() : ""}${steps}${set ? `<div class="prog" role="progressbar" aria-label="Progress" aria-valuenow="${Math.round(done * 100)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${done * 100}%"></i></div>` : ""}${body}`;
  }
  /* a set made of kinds you picked yourself is named after them, not "Your weak spots" */
  function chosen(r) { if (r.opt && r.opt.unit) return Coach.unit(r.opt.unit).n; const o = r.test === "weak" && r.opt && r.opt.only; if (!o || !o.length) return ""; const at = o[0].indexOf(":"), b = o[0].slice(0, at), t = o[0].slice(at + 1); if (o.length === 1) return typeName(b, t); const l = Learn.forType(b, t); return l ? l.t : ""; }
  const Wait = (P, n) => `<section class="card mid">${Pebble.draw("sleep")}<h2>Part ${R.run.p + 1} of ${n}: ${esc(P.name)}</h2><p>${P.qs ? `${P.endless ? "As many as you can" : `${P.qs.length} questions`}${P.secs ? ` in ${UI.spell(P.secs)}` : ""}.` : P.secs ? UI.spell(P.secs) + "." : ""} ${P.nocalc ? "No calculator." : P.calc ? "You can use a calculator." : ""}${P.mark ? " A wrong answer costs a mark." : ""}</p><p>The clock is stopped. Take a breath.</p><button class="go" data-act="begin" data-focus>Start this part <kbd>Enter</kbd></button></section>`;

  function palette(P) {
    if (P.endless || P.qs.length < 2 || P.qs.length > 60 || (real() && !P.back)) return "";
    return `<nav class="map" aria-label="Questions">${P.qs.map((q, i) => { const a = P.ans[i] || {}, got = !real() && a.over ? (unsaid(q, a) ? "has" : a.ok ? "right" : "wrong") : dealt(q, a) ? "has" : ""; return `<button data-act="jump" data-v="${i}" class="${got} ${i === P.i && P.stage === "go" ? "now" : ""} ${a.flag ? "flag" : ""}" aria-label="Question ${i + 1}${a.flag ? ", flagged" : ""}${got === "right" ? ", right" : got === "wrong" ? ", wrong" : got ? ", answered" : ""}" ${i === P.i && P.stage === "go" ? 'aria-current="true"' : ""}>${i + 1}</button>`; }).join("")}</nav>`;
  }
  /* has this one been dealt with? In practice that means its answer has been shown. */
  const done1 = (P, i) => { const a = P.ans[i] || {}; return real() ? dealt(P.qs[i], a) : !!a.over && !unsaid(P.qs[i], a); };
  const tourList = (P, v) => P.qs.map((q, i) => i).filter(i => (v === "flag" ? (P.ans[i] || {}).flag : !done1(P, i)));
  function Questions(P) {
    if (P.stage === "loading") return `<section class="card mid"><p class="lead">Getting the data ready…</p></section>`;
    if (P.stage === "nosql") return `<section class="card mid"><h2>The database didn't load</h2><p>Check your connection and reload the page. Your place is saved.</p></section>`;
    if (P.stage === "check") {
      const got = P.qs.filter((q, i) => done1(P, i)).length, fl = P.ans.filter(a => a && a.flag).length, open = P.qs.length - got;
      return `<section class="card mid"><h2>${open ? `${open} still blank` : "Everything has an answer"}</h2><p>${got} of ${P.qs.length} answered${fl ? `, ${fl} flagged` : ""}. Pick a number to go back to it.</p>${palette(P)}<p class="row"><button class="go" data-act="handin">${real() ? "Hand it in" : "Finish and see results"} <kbd>Enter</kbd></button>${open ? `<button data-act="tour" data-v="blank">Go through the ${open === 1 ? "blank one" : `${open} blank ones`}</button>` : ""}${fl ? `<button data-act="tour" data-v="flag">Go through the ${fl === 1 ? "flagged one" : `${fl} flagged ones`}</button>` : ""}</p></section>`;
    }
    if (P.stage === "self") return `<section class="card"><h2>Mark your written answers</h2><p>The clock has stopped. Compare each one with the model answer and be honest with the ticks.</p>${P.qs.map((q, i) => (q.k === "bank" && q.val === undefined && Kinds.given(q, P.ans[i] || {}) ? `<div class="self"><h3>${esc(q.q)}</h3>${Mat.html(q.sol, "q")}<p>You said <b>${esc(P.ans[i].draft || "")}</b></p><div class="solved">${Mat.html(q.sol, "s")}</div>${Mat.marks(P.ans[i], i)}</div>` : q.k === "write" && Kinds.given(q, P.ans[i] || {}) ? `<div class="self"><h3>${esc(q.q)}</h3><div class="two even"><div><h4>Yours</h4><p class="pre">${esc((P.ans[i].draft ? P.ans[i].draft + "\n" : "") + (P.ans[i].text || ""))}</p></div><div><h4>One good answer</h4>${q.ans ? `<p><b>${esc(q.ans)}</b></p>` : ""}${paras(q.model)}</div></div>${Kinds.ticks(q, P.ans[i], i)}</div>` : "")).join("")}<p class="row"><button class="go" data-act="selfdone">Finish <kbd>Enter</kbd></button></p></section>`;

    const q = P.qs[P.i], a = cur(), prac = !real(), over = locked(P, a), show = { open: !over, reveal: prac && a.over, focus: fine(), help: prac };
    const head = `<p class="count"><span>Question ${P.i + 1}${P.endless ? "" : ` of ${P.qs.length}`}</span>${prac && a.over ? `<b>Type: ${esc(typeName(q.stat || P.stat, q.type))}</b>` : ""}</p>`;
    const sum = (q.stat || P.stat) === "trade" ? "sum" : "", say = q.say ? `<p class="bubble">${esc(q.say)}</p>` : "";
    const ask = q.k === "bank" ? `<p class="bankname">${esc(q.q)}</p>${Mat.html(q.sol, "q")}` : `${q.lead ? `<p class="tell">${esc(q.lead)}</p>` : ""}<div class="ask ${sum}">${q.q.split("\n").filter(Boolean).map(x => `<p>${esc(x)}</p>`).join("")}</div>`;
    const bad = a.bad && !a.over ? `<p class="say" role="status">${esc(a.bad)}</p>` : "", hint = prac && a.hint && !a.over && q.hint ? `<div class="hint"><b>Hint</b>${q.k === "bank" ? Mat.html(q.sol, "h") : paras(q.hint)}</div>` : "";
    const fb = show.reveal ? feedback(P, q, a) : "", calc = P.calc && !a.over ? `<div class="calc"><label for="calc">Calculator</label>${CodeKeys.digits("calc", `<input id="calc" autocomplete="off" placeholder="480 / 520 - 1">`)}<output id="calcout"></output></div>` : "";
    const lastOne = P.i + 1 >= P.qs.length, auto = q.k === "mc" || q.k === "tfc";
    const stuck = prac && !a.over ? `<p class="row stuck"><span class="tell">Stuck?</span>${q.hint && !a.hint ? `<button data-act="hint">Hint <kbd>H</kbd></button>` : ""}${q.k === "bank" && q.val === undefined ? "" : `<button class="${q.hint && !a.hint ? "quiet" : ""}" data-act="giveup">Show the answer</button>`}</p>`.replace(/^<p class="row stuck"><span class="tell">Stuck\?<\/span><\/p>$/, "") : "";
    const nav = `<div class="nav">${prac || P.back ? `<button data-act="back" aria-label="Back" ${P.i ? "" : "disabled"}>${icon("left")}<span class="wide">Back</span></button>` : ""}${prac || P.back ? `<button data-act="flag" aria-label="${a.flag ? "Flagged" : "Flag"}" aria-pressed="${!!a.flag}">${icon("flag")}<span class="wide">${a.flag ? "Flagged" : "Flag"}</span> <kbd>F</kbd></button>` : ""}${!over && (prac || P.skip !== false) ? `<button data-act="skip">Skip <kbd>S</kbd></button>` : ""}${prac ? (Mat.open(q, a) && a.over ? "" : a.over ? `<button class="go" data-act="next" data-focus>${lastOne ? "Finish" : "Next"} <kbd>Enter</kbd></button>` : auto ? "" : `<button class="go" data-act="next">${q.k === "bank" && q.val === undefined ? "Show the solution" : "Check"} <kbd>Enter</kbd></button>`) : P.quick ? "" : `<button class="go" data-act="next">${lastOne ? "Finish" : "Next"} <kbd>Enter</kbd></button>`}</div>`;
    const card = `<section class="card q ${R.fresh ? "fresh" : ""}">${head}${say}${ask}${Kinds.picture(q, a, show)}${Kinds.body(q, a, show)}${bad}${hint}${stuck}${fb}${nav}${calc}</section>`;
    const tabs = P.tabs ? tabbed(P, q, a) : "", side = `${P.i === 0 && P.intro ? `<div class="card soft">${paras(P.intro)}</div>` : ""}${tabs}${P.exs ? exhibits(P.exs) : ""}${q.exs ? exhibits(q.exs) : ""}${q.ex ? exhibits(q.ex) : ""}${q.k === "sql" || P.sqlpad || q.pad ? Kinds.schema(q.db || P.sqlpad || q.pad) : ""}`;
    const scratch = (P.sqlpad || q.pad) && q.k !== "sql" ? `<section class="card scratch"><h3>Try a query</h3>${Kinds.pad(P.sqlpad || q.pad, P.padtext, "pad", true, P.padout)}</section>` : "";
    const inner = q.k === "model" || (q.k === "sheet" && !side) ? card : side ? `<div class="two"><div class="side">${side}</div><div>${card}${scratch}</div></div>` : `<div class="solo">${card}</div>`;
    const end = `<p class="row end">${R.run.sure ? `<span>End it here and mark what you've done?</span><button data-act="endnow">Yes, end it</button><button class="quiet" data-act="endno">Keep going</button>` : `<button class="quiet" data-act="endask">End ${R.run.mode === "real" ? "this part" : "here"} and see results</button>`}${P.nocalc && real() ? `<span class="tell">No calculator in this one.</span>` : ""}</p>`;
    const fl = tourList(P, "flag").filter(i => i !== P.i), again = fl.length && (prac || P.back) && !P.endless ? `<button class="quiet" data-act="tour" data-v="flag">${icon("flag")}Go through ${fl.length} flagged</button>` : "";
    return `${inner}<footer class="under qmap">${palette(P)}${end.replace('<p class="row end">', `<p class="row end">${R.run.sure ? "" : again}`)}</footer>`;
  }
  const tabbed = (P, q, a) => { const on = P.tab || 0, hit = a.over && !real() ? q.tab : -1; return `<div class="tabs" role="tablist">${P.tabs.map((t, i) => `<button role="tab" data-act="tab" data-v="${i}" aria-selected="${i === on}" class="${i === hit ? "hit" : ""}">${esc(t.name)}</button>`).join("")}</div>${exhibit(P.tabs[on].ex)}`; };
  const fastest = (q, stat) => { const f = Fast.how(q, stat); return f ? `<p class="fast">${icon("bolt")}<span><b>Fastest way</b> ${esc(f)}</span></p>` : ""; };
  const lessonLink = (stat, type) => { const l = real() ? null : Learn.forType(stat, type); return l ? `<p class="tolesson"><a href="#l-${l.id}">${icon("learn")}Read the lesson: ${esc(l.t)}</a></p>` : ""; };
  /* how long it took against the time the real test gives */
  function took(P, q, a) { const lim = q.pace || P.pace, t = a.t || 0; if (!lim || t < 1 || a.gave) return ""; const over = t > lim * 1.05; return `<p class="tell took ${over ? "slow" : ""}">${icon("clock")}You took ${clockText(t)}. ${q.k === "bank" || q.k !== "bank" && (!real() && /^(weak|review|retry|b-|baseline|chain)/.test(R.run.test)) ? "Aim for" : "The real test gives"} about ${clockText(lim)}.</p>`; }
  function feedback(P, q, a) {
    const g = Kinds.grade(q, a), part = q.k === "fields" ? q.fields.length : q.k === "sjt" ? 2 : 0;
    let run = 0; for (let i = P.i; i >= 0 && P.ans[i] && P.ans[i].ok && !P.ans[i].hint; i--) run++;
    let h = a.gave ? "Here's how it works" : a.ok ? (a.hint ? "Right, with a hint" : run > 2 ? `${Pebble.say("good", P.i)}! ${run} in a row` : `${Pebble.say("good", P.i)}!`) : Pebble.say("bad", P.i);
    if (part && !a.gave) h = `${Math.round(g.s * part)} of ${part} right`;
    if (q.k === "interval" && !a.gave) h = g.ok ? `Inside. That scores ${g.s.toFixed(2)}` : "Outside, so 0";
    if (q.k === "write") h = "Compare it with this one";
    if (q.k === "self" && a.v === undefined) h = "Compare yours with this";
    if (q.k === "model") h = `${Math.round(g.s * 100)}% of the cells are right`;
    if (Mat.open(q, a)) h = "Compare it with yours";
    const good = a.ok || (part && g.s >= 0.75), ans = Kinds.answer(q), listed = ["mc", "tfc", "multi", "order", "assign", "fields", "model", "sjt"].includes(q.k);
    return `<div class="fb ${q.k === "write" || a.gave || Mat.open(q, a) ? "" : good ? "ok" : "no"}" role="status"><h3>${q.k === "write" || a.gave || Mat.open(q, a) ? "" : Pebble.head(good ? "happy" : "oops")}${h}</h3>${ans && !listed ? `<p class="answer">${esc(ans)}</p>` : ""}${q.why ? paras(q.why) : ""}${Kinds.after(q, a)}${q.k === "bank" ? q.val === undefined ? Mat.marks(a, P.i) : `<p class="tell">The bank only has the final answer for this one, with no working.</p>` : ""}${fastest(q, q.stat || P.stat)}${good || q.k === "write" ? "" : lessonLink(q.stat || P.stat, q.type)}${took(P, q, a)}${q.k === "write" ? Kinds.ticks(q, a, P.i) : ""}${helper("Explain it another way", "What part doesn't make sense? (optional)")}</div>`;
  }

  /* ---------- mental maths sprint ---------- */
  function Sprint(P) {
    if (P.stage === "ready") {
      const n = P.done.length, l = P.done[n - 1];
      const fast = testOf(R.run.test).speed, way = "";
      if (fast) return `<section class="card mid">${Pebble.draw("open")}<h2>${UI.spell(P.len)}${P.op ? `, ${Gen.OPS[P.op].toLowerCase()} only` : ""}</h2><p class="lead">${P.tap ? "Pick the right answer. A wrong one takes one off your score." : "Type the answer. It moves on by itself as soon as you're right."} No calculator, no paper.</p>${way}<button class="go" data-act="sprint" data-focus>Start <kbd>Enter</kbd></button></section>`;
      return `<section class="card mid">${Pebble.draw(l ? "happy" : "open", { up: !!l })}${l ? `<p class="score">${l.n}</p><p class="lead">Round ${n} of ${P.count}.${l.slow ? ` Slowest: ${Gen.OPS[l.slow].toLowerCase()}, ${l.secs.toFixed(1)} seconds each.` : ""}</p>` : `<p class="lead">${P.tap ? "Pick the right answer. A wrong one takes one off your score." : "Type the answer. It moves on by itself as soon as you're right."} Aim for ${TARGET} in 2 minutes.</p>${way}<fieldset class="pick"><legend>Level</legend>${[["std", "Whole numbers"], ["hard", "Decimals, percentages, fractions"]].map(([v, x]) => `<label><input type="radio" name="level" value="${v}" ${P.level === v ? "checked" : ""}> ${x}</label>`).join("")}</fieldset>`}<button class="go" data-act="sprint" data-focus>Start round ${n + 1} <kbd>Enter</kbd></button></section>`;
    }
    return `<section class="card mid sprint"><p class="count"><span>${P.count > 1 ? `Round ${P.done.length + 1} of ${P.count}` : UI.spell(P.len || 120)}</span><b><span id="sn">0</span> done</b></p><p class="sum" id="sq"></p>${P.tap ? `<div class="opts short" id="sopts" role="group" aria-label="Answers"></div>` : CodeKeys.digits("sa", `<input id="sa" data-focus autocomplete="off" inputmode="decimal" aria-label="Answer">`)}</section>`;
  }
  function sprintStart() {
    const P = part(); P.stage = "play"; R.show(); live = { kind: "sprint", end: performance.now() + ((P.len || 120) - (R.run.opt.race ? Race.gone() : 0)) * 1000, n: 0, times: {}, t: performance.now(), dice: R.run.opt.seed ? Duel.dice(R.run.opt.seed, 0) : rng, mix: R.run.opt.seed ? Duel.dice(R.run.opt.seed, 61) : rng }; sprintNext(P); paintClock(); if (P.tap) return; $("sa").focus();
    $("sa").addEventListener("input", e => {
      if (!live || live.kind !== "sprint" || Math.abs(Gen.parseAnswer(e.target.value) - live.q.a) > 1e-9 || Number.isNaN(Gen.parseAnswer(e.target.value))) return;
      e.target.value = ""; sprintRight(P);
    });
  }
  function sprintRight(P) { const now = performance.now(), x = live.times[live.q.op] || [0, 0]; live.times[live.q.op] = [x[0] + (now - live.t) / 1000, x[1] + 1]; live.t = now; live.n++; $("sn").textContent = live.n; UI.pop($("sq")); sprintNext(P); }
  /* four choices: a wrong one takes one off and shows the right answer for a moment, so guessing doesn't pay */
  function sprintPick(i) {
    const P = part(), me = live; if (!me || me.kind !== "sprint" || me.held || !me.opts) return; if (i === me.at) return sprintRight(P);
    me.held = 1; me.n = Math.max(0, me.n - 1); $("sn").textContent = me.n; [...$("sopts").children].forEach((b, k) => { b.disabled = true; b.className = k === me.at ? "right" : k === i ? "wrong" : ""; });
    setTimeout(() => { if (live !== me || P.stage !== "play" || !$("sopts")) return; me.held = 0; me.t = performance.now(); sprintNext(P); }, 1300);
  }
  /* the next sum: not the same one twice in a row, and only the kind he picked */
  function nextSum(dice, P, last) { let q, k = 0; do q = Gen.sprintQ(dice, /^(dec|pct|frc)$/.test(P.op) ? "hard" : P.level); while (k++ < 400 && ((last && q.q === last.q) || (P.op && q.op !== P.op))); return q; }
  function sprintNext(P) {
    live.q = nextSum(live.dice, P, live.q); $("sq").textContent = live.q.q; if (!P.tap) return;
    const val = Math.round(live.q.a * 1e6) / 1e6, c = Choices.four({ k: "type", q: "", val, exact: 1, ans: String(val).replace("-", "−") }, live.mix); live.opts = c.opts; live.at = c.a;
    $("sopts").innerHTML = c.opts.map((o, i) => `<button data-act="spick" data-v="${i}"><kbd>${i + 1}</kbd><span>${esc(o)}</span></button>`).join("");
  }
  function sprintEnd() {
    const P = part(), slow = Object.entries(live.times).filter(([, x]) => x[1] > 1).map(([k, x]) => [k, x[0] / x[1]]).sort((a, b) => b[1] - a[1])[0];
    P.spent = Math.max(P.spent, P.len || 120); P.done.push({ n: live.n, slow: slow ? slow[0] : "", secs: slow ? slow[1] : 0 }); live = null; P.stage = "ready";
    if (P.done.length < P.count) return R.show();
    const best = P.done.reduce((a, b) => (b.n > a.n ? b : a));
    if (testOf(R.run.test).speed) { R.run.results.push({ name: P.name, kind: "sprint", score: best.n, text: `${best.n} in ${UI.spell(P.len)}`, slow: best.slow, count: Math.round(best.n / P.len * 600) / 10 }); nextPart(); if (R.run) R.show(1); return; }
    R.run.results.push({ name: P.name, kind: "sprint", score: best.n, text: `Best ${best.n}`, slow: P.done[P.done.length - 1].slow || best.slow, count: best.n }); nextPart(); if (R.run) R.show(1);
  }

  /* ---------- coding ---------- */
  const problem = id => PROBLEMS.find(p => p.id === id) || PROBLEMS.find(p => p.was === id), nextProblem = () => { const s = Store.get("code").solved || {}, back = Steps.ready(); return back ? back.id : CODE_ORDER.find(id => !s[id] && !Steps.flagged(id)) || CODE_ORDER.find(id => !s[id]) || CODE_ORDER[Math.floor(rng() * CODE_ORDER.length)]; };
  function pickProblem(pool, redo, date, used) {
    if (pool) { const s = Store.get("code").solved || {}, l = Gen.kit(rng).shuffle(PROBLEMS.filter(p => (pool === "easy" ? !/Parsing|Classic|Warm-up/.test(p.level) : p.level === "Parsing") && !used.includes(p.id))); return (l.find(p => !s[p.id]) || l[0]).id; }
    if (redo) { const mon = UI.addDays(date, -((UI.fromIso(date).getDay() + 6) % 7)), done = Store.days().filter(d => d.date >= mon && d.date < date && d.blocks && d.blocks.code && d.blocks.code.id).map(d => d.blocks.code); done.sort((a, b) => (a.right - b.right) || (b.tries - a.tries)); if (done.length) return done[0].id; }
    return nextProblem();
  }
  /* a flag, for any problem you want to come back to */
  const flagBtn = id => { const on = Steps.flagged(id); return `<button data-act="codeflag" class="flagb" aria-pressed="${on}" title="${on ? "Take the flag off" : "Flag this one to come back to"}" aria-label="${on ? "Flagged. Take the flag off" : "Flag this one to come back to"}">${icon("flag")}</button>`; };
  const ordered = id => (Steps.ORDER.includes(id) ? Steps.ORDER : CODE_ORDER);
  /* the easier ones that lead up to a problem, in order */
  function stuck(P, p) {
    const l = Steps.of(p.id), on = Steps.flagged(p.id), open = on || (P.tries > 1 && !P.solved) || P.lead;
    if (!l.length) return open ? `<div class="hint"><b>This is one of the smallest ones</b><p>Read the hint first. If it still won't come, press Show an answer, clear your code and write it again without looking.</p></div>` : "";
    const n = l.filter(x => x.done).length;
    return `<details class="qa lead" ${open ? "open" : ""}><summary><span>Can't do it yet? Easier ones first</span><em>${n ? `${n} of ${l.length} done` : `${l.length} to try`}</em></summary><div class="inside">${Steps.rows(p.id, "codestep")}${n === l.length ? `<p class="tell">You've done all of them, so you have every piece you need. Try this one again.</p>` : ""}</div></details>`;
  }
  /* under the check: where to go after getting it right, or what to try first after two misses */
  function solvedNow(P, p) {
    const fin = main => `<button class="${main ? "go" : "quiet"}" data-act="codestop">${real() ? "Hand it in" : "Finish"}</button>`, off = Steps.flagged(p.id) && !real() ? `<p class="flagask">You flagged this one. <button data-act="codeflag">Take the flag off</button></p>` : ""; Steps.got(p.id);
    const up = !real() && P.trail && P.trail.length ? problem(P.trail[P.trail.length - 1]) : null; if (!up) return fin(1) + off;
    const n = Steps.next(up.id); return `<p class="row">${n && n.id !== p.id ? `<button class="go" data-act="codenext" data-v="${n.id}">Next easier one: ${esc(n.title)}</button><button data-act="codeback">Back to ${esc(up.title)}</button>` : `<button class="go" data-act="codeback">Now try ${esc(up.title)} again</button>`}${fin()}</p>${off}`;
  }
  function stuckNow(P, p) {
    if (P.tries < 2) return ""; const x = Steps.of(p.id).find(s => !s.done), flag = Steps.flagged(p.id) ? "" : `<button data-act="codeflag">${icon("flag")}Flag it for later</button>`; if (!x) return flag ? `<p class="flagask">${flag}</p>` : "";
    return `<div class="hint"><p><b>Stuck? Try “${esc(x.p.title)}” first.</b> It's one piece of this one: ${esc(x.why[0].toLowerCase() + x.why.slice(1))}.</p><div class="row"><button data-act="codestep" data-v="${x.p.id}">Open it</button>${flag ? `<span class="flagask">${flag}</span>` : ""}</div></div>`;
  }
  /* move this page to another problem, and keep the code typed so far */
  function turnTo(P, id) { if ($("code")) saveCode(P.id, $("code").value); Object.assign(P, { id, text: undefined, shown: "", out: "", tries: 0, solved: false, good: 0, lead: 0 }); keep(); }
  const pyShow = v => (v === true ? "True" : v === false ? "False" : v === null ? "None" : Array.isArray(v) ? `[${v.map(pyShow).join(", ")}]` : typeof v === "object" ? `{${Object.entries(v).map(([k, x]) => `"${k}": ${pyShow(x)}`).join(", ")}}` : typeof v === "string" ? JSON.stringify(v) : Number.isInteger(v) ? String(v) : String(Math.round(v * 1e6) / 1e6));
  function Code(P) {
    const p = problem(P.id), prac = !real(), order = ordered(p.id), up = prac && P.trail && P.trail.length ? problem(P.trail[P.trail.length - 1]) : null, codes = Store.get("code").codes || {}, text = P.text !== undefined ? P.text : (prac && codes[p.id]) || p.starter; P.text = text;
    return `<div class="two even"><div class="side"><section class="card">${up ? `<p class="upto"><button class="quiet" data-act="codeback">${icon("left")}Back to ${esc(up.title)}</button></p>` : ""}<p class="count"><span>${p.level}${prac ? `, ${order === Steps.ORDER ? "number" : "problem"} ${order.indexOf(p.id) + 1} of ${order.length}` : ""}</span></p>${prac ? `<div class="phead"><h2>${esc(p.title)}</h2>${flagBtn(p.id)}<button data-act="codego" data-v="-1" aria-label="Previous problem" title="Previous problem">${icon("left")}</button><button data-act="codego" data-v="1" aria-label="Next problem" title="Next problem">${icon("right")}</button></div>` : `<div class="phead"><h2>${esc(p.title)}</h2>${flagBtn(p.id)}</div>`}${p.desc}<div class="egs">${p.tests.slice(0, 2).map(t => `<p><code>${esc(`${p.fn}(${t.args.map(pyShow).join(", ")})`)}</code> ${p.mode === "print" ? `prints <code>${esc(t.expected.replace(/\n/g, ", "))}</code>` : `gives <code>${esc(pyShow(t.expected))}</code>`}</p>`).join("")}</div>
      ${P.shown === "hint" ? `<div class="hint"><b>${esc(p.pattern)}</b><div>${p.hint}</div></div>` : P.shown === "answer" ? `<div class="hint"><p>One way to do it. Read it, clear yours, then write it again without looking.</p><pre>${esc(p.solution)}</pre></div>` : ""}
      ${prac ? `${stuck(P, p)}<p class="row"><button data-act="codehint">${P.shown === "hint" ? "Hide hint" : "Hint"}</button><button data-act="codeanswer">${P.shown === "answer" ? "Hide answer" : "Show an answer"}</button><button class="quiet" data-act="codeknown">I've done this one, next please</button></p>` : `<p class="tell">Hints are off in the timed test.</p>`}</section></div>
      <section class="card edit"><label for="code">Your code</label><div class="pad"><pre id="gut" aria-hidden="true"></pre><textarea id="code" class="mono" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" wrap="off">${esc(text)}</textarea></div>${CodeKeys.html("code")}
      <p class="row"><button class="go" data-act="check" id="check" disabled>Getting Python ready…</button><button data-act="try" id="try" disabled>Run it</button><button class="quiet" data-act="wipe">Start over</button><button class="quiet" data-act="codestop">${real() ? "Hand it in" : "Finish"}</button></p><div id="out" aria-live="polite">${P.out || ""}</div>${prac ? helper("Ask Claude for a hint", "What are you stuck on? (optional)") : ""}</section></div>`;
  }
  function codeReady(P) {
    const box = $("code"), gut = $("gut"), lines = () => { const on = CodeKeys.row(box); gut.innerHTML = box.value.split("\n").map((_, i) => (i + 1 === on ? `<b>${i + 1}</b>` : i + 1)).join("\n"); };
    lines(); box.addEventListener("scroll", () => { gut.scrollTop = box.scrollTop; }); ["cursor", "keyup", "click", "focus"].forEach(n => box.addEventListener(n, () => { lines(); gut.scrollTop = box.scrollTop; }));
    let t; const changed = () => { P.text = box.value; lines(); clearTimeout(t); const id = P.id; t = setTimeout(() => { keep(); saveCode(id, box.value); }, 1500); };
    box.addEventListener("input", changed);
    box.addEventListener("keydown", e => {
      const v = box.value, s = box.selectionStart, n = box.selectionEnd, ls = v.lastIndexOf("\n", s - 1) + 1;
      const put = x => { if (!document.execCommand("insertText", false, x)) { box.setRangeText(x, box.selectionStart, box.selectionEnd, "end"); changed(); } };
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); act.check(); }
      else if (e.key === "Tab") {
        e.preventDefault(); if (!e.shiftKey && !v.slice(s, n).includes("\n")) return put("    ");
        let end = v.indexOf("\n", n); if (end < 0) end = v.length; const out = v.slice(ls, end).split("\n").map(l => (e.shiftKey ? l.replace(/^ {1,4}/, "") : "    " + l)).join("\n"); box.setSelectionRange(ls, end); put(out); box.setSelectionRange(ls, ls + out.length);
      } else if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault(); const line = v.slice(ls, s); let ind = line.match(/^ */)[0]; if (/:\s*(#.*)?$/.test(line)) ind += "    "; else if (/^\s+(return|break|continue|pass)\b/.test(line)) ind = ind.slice(4); put("\n" + ind);
      }
    });
    const on = () => { if ($("check")) { $("check").disabled = $("try").disabled = false; $("check").textContent = "Check my code"; } };
    if (Py.ready()) on(); else Py.start().then(on, e => { if ($("check")) { $("check").textContent = "Python didn't load"; $("out").innerHTML = `<p class="say">Reload the page to try again. Your code is saved. (${esc(e.message)})</p>`; } });
  }
  function saveCode(id, text) { const c = Store.get("code"); c.codes = c.codes || {}; c.codes[id] = text; Store.set("code", c); }

  /* ---------- interview answers ----------
     After the marks: one thing to fix, and the same question again, with the tries side by side.
     P is the newest try. P.tries holds the ones before it, and P.fix is what this one is meant to fix. */
  const talkOf = id => TALK.find(q => q.id === id), LIMIT = 120, FEW = 15;
  function pickTalk(only, used) { const seen = Store.get("talk").asked || {}, l = TALK.filter(q => (!only || q.t === only) && !used.includes(q.id)); return (l.length ? l : TALK).map((q, i) => [q, i]).sort((a, b) => (seen[a[0].id] || "").localeCompare(seen[b[0].id] || "") || a[1] - b[1])[0][0].id; }
  const inRun = () => R.run.parts.slice(0, R.run.p).map(x => x.story).filter(Boolean);      /* the stories already told in this one */
  const tryOf = P => ({ text: (P.text || "").slice(0, 6000), said: Math.round(P.said || 0), mark: P.mark || undefined, reply: P.reply || undefined, story: P.story || undefined, at: Date.now() });
  const keepTries = P => (P.tries.length > 4 ? [P.tries[0]].concat(P.tries.slice(-3)) : P.tries);
  /* a try as the table wants it */
  const side = t => ({ score: t.score || (t.mark && t.mark.score), said: t.said, text: t.text, fixed: t.mark && t.mark.fixed, change: t.mark && t.mark.change, fix: t.fix, redone: t.redone });
  const fixOf = (P, q) => (P.mark ? P.mark.fix : Marks.count(P.text).words >= FEW ? Marks.guess(q, P.text, P.said, LIMIT) : null);
  function Talk(P) {
    const q = talkOf(P.id), type = TALK_TYPES[q.t], n = (P.tries || []).length;
    if (P.stage === "ready") return `<section class="card mid">${R.run.opt.id ? `<h2>${esc(q.q)}</h2>` : ""}<p class="lead">You get 30 seconds to think, then up to 2 minutes to speak, like a recorded video interview. ${R.run.opt.id ? "The clock starts when you press the button." : "The question shows when you start."}</p>${n ? Marks.box({ do: P.fix }, "This time, fix one thing") : ""}<label class="tick"><input type="checkbox" id="film" ${P.film ? "checked" : ""}> <span>Film me so I can watch it back. The video stays on this page and isn't saved.</span></label><button class="go" data-act="prep" data-focus>${R.run.opt.id ? "Start the clock" : "Show me the question"} <kbd>Enter</kbd></button></section>`;
    const head = `<p class="count"><span>${type.name}</span>${n ? `<b>Try ${n + 1}</b>` : ""}</p><div class="ask"><p>${esc(q.q)}</p></div>`, aim = n && P.fix ? `<p class="aimed">${icon("practice")}<span>${esc(P.fix)}</span></p>` : "";
    if (P.stage === "prep") return `<div class="solo"><section class="card q">${head}${n ? Marks.box({ do: P.fix }, "This time, fix one thing") : ""}${R.run.opt.blind || (R.run.opt.mine && P.notes) ? "" : Stories.hint(q, inRun())}<label for="notes">Quick notes: ${Marks.F(q).jot}</label><textarea id="notes" rows="4" ${fine() ? "data-focus" : ""}>${esc(P.notes)}</textarea><p class="row"><button class="go" data-act="speak">Start speaking</button>${n && !R.run.opt.prior ? `<button class="quiet" data-act="talkback">Keep my last answer instead</button>` : ""}</p></section></div>`;
    if (P.stage === "mic") return `<div class="solo"><section class="card q">${head}<p class="lead">Checking that I can hear you. The clock starts after this.</p>${Ears.box(false, "speakon|Carry on in this window")}<p class="row"><button class="quiet" data-act="prep">Back to my notes</button></p></section></div>`;
    if (P.stage === "speak") return `<div class="solo"><section class="card q">${head}${aim}${live && live.stream ? `<video id="cam" muted autoplay playsinline></video>` : ""}${P.notes ? `<div class="hint">${paras(P.notes)}</div>` : ""}${live && live.nocam ? `<p class="tell">The camera isn't available here, so this one is without video.</p>` : ""}${live && live.deaf ? Ears.own() : Ears.box(true)}<p class="row"><button class="go" data-act="stopspeak" data-focus>I've finished</button></p></section></div>`;
    return `<div id="verdict">${Verdict(P)}</div><div class="two even"><section class="card q">${P.deaf ? `<div class="say">${icon("cross")}<div><b>I didn't get any words from that one</b><p>${esc(P.deaf)} Add your main points below and Claude can still mark it.</p></div></div>` : ""}<label for="mine">What you said (${clockText(P.said)}). Fix anything it misheard, or type the main points.</label><textarea id="mine" rows="9">${esc(P.text)}</textarea>${Ears.mic("mine")}<div id="quick">${quick(P.text, P.said, q)}</div><p class="row needs-claude"><button data-act="feedback">${P.mark ? "Mark it again" : "Mark it"}</button><span class="tell">If you've changed any words, get it marked again.</span></p></section>
      <div class="side"><section class="card q">${head}<p><b>What they look for:</b> ${type.look}</p>${q.pts ? `<p><b>A good answer covers:</b> ${esc(q.pts)}</p>` : ""}${live && live.clip ? `<video controls playsinline src="${live.clip}"></video>` : ""}<fieldset class="pick col"><legend>Be honest</legend>${Marks.F(q).checks.map((c, i) => `<label class="tick"><input type="checkbox" data-said="${i}" ${P.ticks.includes(i) ? "checked" : ""}> <span>${c}</span></label>`).join("")}</fieldset></section></div></div>`;
  }
  /* the top of the page after an answer: the score, the one thing to fix, and what to do next */
  function Verdict(P) {
    const q = talkOf(P.id), m = P.mark, tries = P.tries || [], all = tries.map(side).concat(side(P)), last = R.run.p + 1 >= partsOf(R.run).length, words = Marks.count(P.text).words, wait = judging && judging.P === P, f = fixOf(P, q);
    const enough = real() || !words || (m && m.score === 5) || tries.length >= 4, done = `<button class="${enough || !f ? "go" : ""}" data-act="talkdone">${last ? "Save and finish" : "Next question"}</button>`, more = real() ? "" : `<button class="${enough || !f ? "" : "go"}" data-act="talkagain">${icon("review")}Answer it again</button>`;
    const row = `<p class="row starts">${more}${done}</p>`, story = `${Stories.chooser(q, P.story)}<div id="toldtwice">${Stories.warn(P.story, q, inRun())}</div>`, table = Marks.compare(all, { fam: Marks.family(q) });
    if (wait) return `<section class="card marked"><p class="lead waiting">${icon("clock")}Claude is marking it. This takes a few seconds.</p><p class="row">${done}</p></section>`;
    if (m) return `<section class="card marked"><div class="top"><p><b class="n">${m.score}<small> of 5</small></b>${Marks.chip(m.score)}</p></div>${table}${m.note ? `<p>${esc(m.note)}</p>` : ""}${m.worked ? `<p><b>What worked</b> ${esc(m.worked)}</p>` : ""}${Marks.box(f, m.score === 5 ? "One more thing you could add" : "Fix this one thing")}${m.opening ? `<details class="qa"><summary><span>A stronger way to start</span></summary><p>${esc(m.opening)}</p></details>` : ""}${story}${row}${tries.length >= 4 ? `<p class="tell">That's enough for one day. Come back to this question tomorrow.</p>` : ""}</section>`;
    const why = { few: "Add what you said first, even just the main points. Then get it marked.", wait: "Claude is busy. Try again in a minute.", off: "Claude isn't allowed on this page yet, so there's no score. Open the page's Permissions menu in Claude to allow it.", error: "Claude couldn't mark it just now. Press Mark it to try again." }[P.miss] || (R.caps.sample ? (words < FEW ? "Add what you said below, then press Mark it." : "Not marked yet. Press Mark it below.") : "There's no score in this window, because Claude can't be reached. Open this page in Claude, signed in, to get one.");
    return `<section class="card marked"><p class="lead">${why}</p>${table}${f && (!R.caps.sample || P.miss) ? Marks.box(f, "One thing to work on, from what the app can count") : ""}${story}${row}</section>`;
  }
  const paintVerdict = P => { if (part() === P && P.stage === "review" && $("verdict") && R.view === "session") $("verdict").innerHTML = Verdict(P); };
  /* the answer Claude is marking right now. It isn't kept: after a reload it can be marked again */
  let judging = null;
  async function judge(P) {
    const q = talkOf(P.id), sample = R.caps.sample, tries = P.tries || (P.tries = []); if (judging && judging.P === P) return;
    if (Marks.count(P.text).words < FEW) { P.miss = "few"; return paintVerdict(P); } if (!sample) { P.miss = ""; return paintVerdict(P); }
    const job = judging = { P, n: tries.length }, b = tries[tries.length - 1], l = Stories.brief(), o = { text: P.text, said: P.said, limit: LIMIT, stories: l, before: b && Marks.count(b.text || "").words >= 8 ? { text: b.text, score: b.score || (b.mark && b.mark.score), fix: b.fix, redo: b.redo } : null };
    P.miss = ""; paintVerdict(P); let m = null, bad = "error";
    try { for (let i = 0; i < 2 && !m; i++) m = Marks.clean(await sample.json(Marks.ask(q, o), { cache: false }), l); } catch (e) { bad = e && e.code === "rate_limited" ? "wait" : e && e.code === "not_granted" ? "off" : "error"; if (bad === "off") document.body.classList.remove("claude"); }
    if (judging === job) judging = null; const to = job.n < P.tries.length ? P.tries[job.n] : P;
    if (m) { if (b && b.redo && m.before) { b.score = m.before; b.redone = 1; delete b.redo; } to.mark = m; to.reply = Marks.plain(m); if (m.story && !to.story) to.story = m.story; } else to.miss = bad;
    if (job.saved) return m ? patch(job.saved, P) : undefined; keep(); paintVerdict(P); const k = document.querySelector('#verdict ~ .two [data-act="feedback"]'); if (k && part() === P) k.textContent = P.mark ? "Mark it again" : "Mark it";
  }
  /* the mark came back after the answer was saved: add it to what was saved */
  function patch(k, P) {
    const more = { mark: P.mark, reply: P.reply, story: P.story || undefined, tries: P.tries.length ? keepTries(P) : undefined }, text = talkText(P), d = Store.get(k.slot);
    if (d.id === k.id && d.parts[k.i]) { Object.assign(d.parts[k.i], more); d.parts[k.i].res.text = text; Store.set(k.slot, d); const A = Store.get("attempts"), e = (A.list || []).find(x => x.id === k.id); if (e && d.parts.length === 1) { e.text = text; Store.set("attempts", A); } }
    if (k.day && k.block) { const y = Plan.dayDoc(k.day), b = y.blocks.talk; if (b && b.id === P.id) { Object.assign(b, more); Store.set("day-" + k.day, y); } }
    if (P.story) Stories.tell(`a${k.id}:${k.i}`, P.story, P.id, P.mark.score); if (location.hash === "#a-" + k.id || location.hash === "#daily") R.show();
  }
  function talkText(P) { const s = P.mark && P.mark.score, was = (P.tries || []).map(t => t.score || (t.mark && t.mark.score)).filter(Boolean)[0]; return s ? `${s} of 5${was ? (s > was ? `, up from ${was}` : s < was ? `, down from ${was}` : `, same as before`) : ""}` : P.said ? `Spoke for ${clockText(P.said)}` : "Done"; }
  function quick(t, said, q) {
    const c = Marks.count(t), w = c.words, f = Marks.family(q); if (w < FEW) return ""; const li = (ok, x) => `<li class="${ok ? "yes" : "nope"}">${x}</li>`, own = ["story", "self"].includes(f), num = ["story", "you", "why", "view"].includes(f), i = c.i, we = c.we;
    return `<ul class="checks">${own ? li(i >= we, `“I” ${i}, “we” or “our” ${we}${i < we ? ". Say what you did yourself." : ""}`) : ""}${num ? li(c.nums > 0, c.nums ? `${c.nums} number${c.nums > 1 ? "s" : ""} in it` : f === "view" ? "No numbers. Add one fact with a figure." : "No numbers. Add one result you can count.") : ""}${li(c.fill < 3, `${c.fill} filler word${c.fill === 1 ? "" : "s"}`)}${said > 20 ? li(w / said * 60 > 100 && w / said * 60 < 175, `${Math.round(w / said * 60)} words a minute (130 to 160 is easy to follow)`) : ""}</ul>`;
  }
  /* listening has to start straight from the click, and nothing is recorded until it can hear him */
  function speak() {
    const P = part(); if ($("notes")) P.notes = $("notes").value; const me = live = { kind: "talk", start: 0 }; P.stage = "mic"; P.deaf = "";
    me.ears = Ears.start({ go: ok => { if (ok && live === me && P.stage === "mic") roll(); } }); R.show(1);
  }
  async function roll(deaf) {
    const P = part(), me = live; if (!me || me.kind !== "talk" || me.rolling) return; me.rolling = 1; me.deaf = deaf; Ears.fresh();
    if (P.film) {
      try {
        me.stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true }); if (live !== me) { me.stream.getTracks().forEach(t => t.stop()); return; }
        const bits = []; me.rec = new MediaRecorder(me.stream); me.rec.ondataavailable = e => e.data.size && bits.push(e.data); me.rec.onstop = () => { if (!bits.length || !bits.some(x => x.size)) return; me.clip = URL.createObjectURL(new Blob(bits, { type: me.rec.mimeType })); if (live === me && part() === P && P.stage === "review") R.show(); }; me.rec.start(1000);
        try { me.ctx = new AudioContext(); const a = me.ctx.createAnalyser(), v = new Float32Array(1024); a.fftSize = 1024; me.ctx.createMediaStreamSource(me.stream).connect(a); me.level = () => { a.getFloatTimeDomainData(v); return Math.sqrt(v.reduce((n, x) => n + x * x, 0) / v.length); }; } catch (e) { /* no level */ }
      } catch (e) { P.film = false; me.nocam = true; }
    }
    if (live !== me) return; me.start = me.ears.t0 = performance.now(); P.stage = "speak"; R.show();
  }
  /* a video that has just been on the page may still be loading */
  const letGo = clip => { if (clip) setTimeout(() => URL.revokeObjectURL(clip), 4000); };
  const quietly = me => { if (me.stream) me.stream.getTracks().forEach(t => t.stop()); me.stream = null; if (me.ctx) me.ctx.close().catch(() => {}); me.ctx = me.level = null; };
  async function stopSpeak() {
    const me = live, P = part(); if (!me || me.kind !== "talk" || me.stopping) return; me.stopping = true; P.said = me.start ? Math.min(120, (performance.now() - me.start) / 1000) : 0;
    if (me.rec && me.rec.state !== "inactive") me.rec.stop();
    const own = me.deaf ? Ears.mine() : ""; P.text = me.put = (await Ears.stop(me.ears)) || own; P.deaf = P.text || me.deaf ? "" : Ears.why(me.ears) || "Listening was on, but no words came back."; quietly(me); if (part() !== P) return;
    /* the last few words can land a moment later */
    me.ears.on = s => { const b = $("mine"); if (b && part() === P && b.value === me.put && Ears.words(s)) { P.text = me.put = b.value = Ears.words(s); } }; P.stage = "review"; R.show(1);
    /* mark it straight away, the way the real one is marked, so there is no button to miss. The video lands a moment later and redraws the page, so wait for that first */
    const mark = n => { if (me.rec && !me.clip && n < 20) return setTimeout(mark, 100, n + 1); if (live === me && part() === P && P.stage === "review" && !P.mark && $("mine")) act.feedback(); };
    if (R.caps.sample && Ears.count(P.text) >= FEW) setTimeout(mark, 0, 0);
  }

  /* ---------- games and cases ---------- */
  function Game(P) {
    const g = Games.list[P.game];
    return P.stage === "how" ? `<section class="card mid"><h2>${g.name}</h2><p class="lead">${g.how}</p><p class="tell">${g.about}</p><button class="go" data-act="play" data-focus>Start <kbd>Enter</kbd></button></section>` : `<section class="card game" id="game"></section>`;
  }
  const Case = P => { const c = CASES[P.id]; return `<section class="card mid left"><h2>${c.name}</h2><p>${c.by}</p><p class="row"><a class="btn go" href="${c.url}" target="_blank" rel="noopener">Open the case</a></p><ul class="plain"><li>Before you read on, write the question in your own words.</li><li>Draw 3 or 4 things you'd look at, and say why out loud.</li><li>Do the sums on paper. No calculator in the real interview.</li><li>Finish with one clear recommendation, two reasons and one risk.</li></ul><button data-act="casedone">I've finished the case</button></section>`; };

  function stopLive(soft) {
    Games.stop(); if (!live) return; const me = live;
    quietly(me); if (me.ears) Ears.drop(me.ears);
    letGo(me.clip); live = null; if (!soft && part()) calm(part());
  }

  /* ---------- asking Claude ---------- */
  const helper = (label, ph) => `<div class="help needs-claude"><input id="askq" placeholder="${ph}" aria-label="${ph}" autocomplete="off"><button data-act="ask">${label}</button><div class="reply" id="helped" aria-live="polite"></div></div>`;
  const VOICE = "You are a friendly practice tutor for a university student getting ready for graduate job tests and interviews. Use simple, everyday words and short sentences. Plain text only: no markdown, no bullet symbols, no emoji.";
  async function askClaude(box, prompt, done) {
    if (!R.caps.sample || box.dataset.busy) return; box.dataset.busy = "1"; box.textContent = "Thinking…";
    try { const r = await R.caps.sample(VOICE + "\n\n" + prompt, { onText: ({ text }) => { box.textContent = text; } }); box.textContent = r.text; if (done) done(r.text); }
    catch (e) { box.textContent = e && e.code === "rate_limited" ? "Claude is busy. Try again in a minute." : "Claude couldn't answer just now."; if (e && e.code === "not_granted") document.body.classList.remove("claude"); }
    delete box.dataset.busy;
  }

  /* ---------- buttons ---------- */
  const act = {
    leave, begin() { const P = part(); P.wait = false; P.spent = 0; P.qspent = 0; R.show(1); },
    next: forward, back: () => jump(part().i - 1), jump: v => jump(+v),
    flag() { const a = cur(); a.flag = !a.flag; R.show(); },
    skip() { const P = part(), a = cur(); if (P.clash) return Clash.skip(); if (locked(P, a) || (real() && P.skip === false)) return; if (!P.back || !real()) { delete a.v; delete a.draft; } a.skipped = true; a.bad = ""; step(); },
    hint() { cur().hint = true; R.show(); },
    selfmark(v) { const [i, x] = v.split(":").map(Number), P = part(), q = P.qs[i], a = P.ans[i] || (P.ans[i] = {}); a.v = x; mark(q, a); R.show(); },
    giveup() { const a = cur(); a.over = true; a.gave = true; a.ok = false; a.s = 0; R.show(); },
    tour(v) { const P = part(), l = tourList(P, v); if (!l.length) return; P.tour = l; P.i = l[0]; P.qspent = 0; P.stage = "go"; R.show(1); },
    handin: endPart, selfdone() { part().selfed = true; endPart(); },
    endask() { R.run.sure = 1; R.show(); }, endno() { delete R.run.sure; R.show(); }, endnow() { delete R.run.sure; part().ended = 1; endPart(); },
    tab(v) { part().tab = +v; R.show(); },
    spick: v => sprintPick(+v),
    fpick(v) { const [i, j] = v.split(":").map(Number), P = part(), a = cur(); if (locked(P, a)) return; a.v = a.v || []; a.v[i] = P.qs[P.i].fields[i].opts[j]; a.bad = ""; delete a.skipped; R.show(); },
    /* change how you answer in the middle of a set: this question and every one you haven't answered yet */
    tapflip(v) {
      const P = part(), to = +v ? 1 : 0; if (!P || real() || R.run.opt.seed || R.run.mode === "daily") return; Choices.set(to); swapTo(P, to); keep(); R.show();
    },
    pick(v) {
      const P = part(), q = P.qs[P.i], a = cur(); if (q.k === "self" && a.over && !real()) { a.v = +v; a.bad = ""; mark(q, a); return R.show(); } if (locked(P, a)) return; a.bad = "";
      if (q.k === "multi" || q.k === "order") {
        const l = a.v || [], i = +v; a.v = l.includes(i) ? l.filter(x => x !== i) : q.k === "multi" && l.length >= q.n ? l : l.concat(i);
        return R.show();
      }
      a.v = q.k === "tfc" ? v : +v; delete a.skipped;
      if (!real()) { stamp(); mark(q, a); a.over = true; R.fresh = true; if (P.clash) Clash.answered(P, a); return R.show(); }
      if (P.quick) { a.over = !P.back; return step(); } R.show();
    },
    slot(v) { const a = cur(), [w, d] = v.split(",").map(Number); if (locked(part(), a)) return; a.v = a.v || []; if (a.v[w] === d) a.v[w] = null; else { a.v = Array.from({ length: 5 }, (_, i) => (a.v[i] === d ? null : a.v[i] === undefined ? null : a.v[i])); a.v[w] = d; } R.show(); },
    best(v) { const a = cur(); a.best = +v; if (a.worst === +v) delete a.worst; a.bad = ""; R.show(); }, worst(v) { const a = cur(); a.worst = +v; if (a.best === +v) delete a.best; a.bad = ""; R.show(); },
    runsql(db) { const P = part(), q = P.qs[P.i], out = trim(Sql.run(db, $("sql").value)); if (q.k === "sql") { cur().sql = $("sql").value; cur().out = out; } else { P.padtext = $("sql").value; P.padout = out; } $("sqlout").innerHTML = Kinds.shown(out); keep(); },
    fillright() { const a = cur(), row = a.sel.slice(1), f = a.cells[a.sel]; ["D", "E", "F", "G"].forEach((c, i) => { a.cells[c + row] = Sheet.shift(f, i + 1); }); nextCell(a, 1); R.show(); },
    markcells() { const a = cur(); a.marked = !a.marked; R.show(); }, cellhelp() { const a = cur(); a.help = !a.help; a.hint = true; if (!a.sel) a.sel = Kinds.LBO.blanks()[0]; R.show(); },
    say() {
      const a = cur(), P = part(); if (live && live.kind === "say") { const me = live; me.kind = "said"; Ears.stop(me.ears).then(() => { if (live === me) live = null; }); delete a.saying; return R.show(); }
      const me = live = { kind: "say", start: 0 }; a.saying = true; me.ears = Ears.start({ text: a.text || "", go: () => { if (live === me) me.start = performance.now(); }, on: s => { const b = $("said"), t = Ears.words(s); if (t && cur() === a) { a.text = t; P.touched = 1; if (b) b.value = t; } } }); R.show();
    },
    sprint: sprintStart,
    prep() { const P = part(); if ($("film")) P.film = $("film").checked; letGo(live && live.clip); if (live && live.ears) Ears.drop(live.ears); live = null; P.stage = "prep"; P.prepAt = P.spent; P.mark = null; P.reply = P.deaf = P.miss = ""; R.show(1); },
    speak, speakon: () => roll(1), stopspeak: stopSpeak,
    feedback() { const P = part(); if ($("mine")) P.text = $("mine").value; judge(P); },
    /* the same question again. What was said and marked is kept, to compare with */
    talkagain() {
      const P = part(), q = talkOf(P.id); if (real()) return; if ($("mine")) P.text = $("mine").value; const f = fixOf(P, q), words = Marks.count(P.text).words;
      if (words >= 5) { P.tries = (P.tries || []).concat(Object.assign(tryOf(P), { fix: f ? f.do : "" })); P.fix = f ? f.do : ""; } P.text = ""; P.said = 0; P.ticks = []; act.prep();
    },
    talkback() { const P = part(), t = P.tries.pop(); if (!t) return; if (live && live.ears) Ears.drop(live.ears); live = null; Object.assign(P, { text: t.text, said: t.said, mark: t.mark || null, reply: t.reply || "", story: t.story || "", stage: "review" }); P.fix = P.tries.length ? P.tries[P.tries.length - 1].fix : ""; R.show(1); },
    talkdone() { const P = part(); if ($("mine")) P.text = $("mine").value; const t = Store.get("talk"); t.asked = t.asked || {}; t.asked[P.id] = R.run.date; Store.set("talk", t); R.run.results.push({ name: P.name, kind: "talk", text: talkText(P) }); stopLive(true); nextPart(); if (R.run) R.show(1); },
    casedone() { R.run.results.push({ name: "Case", kind: "case", text: "Done" }); nextPart(); },
    play() { const P = part(); P.stage = "play"; R.show(1); Games.play(P.game, $("game"), r => { if (part() !== P) return; R.run.results.push({ name: P.name, kind: "game", score: r.score, max: r.max, text: r.text, notes: r.notes, count: r.max ? undefined : r.score }); nextPart(); if (R.run) R.show(1); }); },
    codehint() { const P = part(); P.shown = P.shown === "hint" ? "" : "hint"; R.show(); }, codeanswer() { const P = part(); P.shown = P.shown === "answer" ? "" : "answer"; R.show(); },
    codego(d) { const P = part(), l = ordered(P.id); turnTo(P, l[(l.indexOf(P.id) + +d + l.length) % l.length]); P.trail = null; R.show(); const b = document.querySelector(`[data-act="codego"][data-v="${d}"]`); if (b) b.focus({ preventScroll: true }); },
    codeknown() { const P = part(), c = Store.get("code"), up = P.trail && P.trail.pop(); c.solved = c.solved || {}; c.solved[P.id] = c.solved[P.id] || "before"; Store.set("code", c); const l = ordered(P.id); turnTo(P, up || (l === Steps.ORDER ? l[(l.indexOf(P.id) + 1) % l.length] : nextProblem())); R.show(); },
    codeflag() { const P = part(); if ($("code")) P.text = $("code").value; Steps.flag(P.id); if (/data-act="codeflag"/.test(P.out || "")) P.out = P.out.replace(/<(p|span) class="flagask">.*?<\/\1>/, ""); R.show(); const b = document.querySelector(".flagb"); if (b) b.focus({ preventScroll: true }); },
    /* an easier one first, then back to the one you were on */
    codestep(id) { const P = part(); P.trail = (P.trail || []).filter(x => x !== id).concat(P.id); turnTo(P, id); R.show(1); },
    codenext(id) { const P = part(); turnTo(P, id); R.show(1); },
    codeback() { const P = part(), up = P.trail && P.trail.pop(); if (!up) return; turnTo(P, up); P.lead = 1; R.show(1); },
    wipe() { const P = part(), b = $("code"); if (b.value === problem(P.id).starter) return; P.old = b.value; b.value = problem(P.id).starter; b.dispatchEvent(new Event("input")); $("out").innerHTML = `<p class="say">Cleared. <button class="quiet" data-act="unwipe">Undo</button></p>`; },
    unwipe() { const b = $("code"); b.value = part().old; b.dispatchEvent(new Event("input")); $("out").innerHTML = ""; },
    check() {
      if (!Py.ready() || !$("code")) return; const P = part(), p = problem(P.id); P.text = $("code").value; P.tries++;
      let r; try { r = Py.check(P.text, p); } catch (e) { r = { error: "Something went wrong running that. " + e.message, results: [] }; }
      const good = r.results.filter(x => x.ok).length, all = !r.error && good === p.tests.length, bad = r.results.filter(x => !x.ok)[0]; P.good = good;
      if (r.error) P.out = `<div class="fb no"><h3>${icon("cross")}It didn't run</h3><pre>${esc(r.error)}</pre></div>`;
      else P.out = `<div class="fb ${all ? "ok" : "no"}"><h3>${Pebble.head(all ? "happy" : "oops")}${all ? "All tests pass" : `${good} of ${p.tests.length} tests pass`}</h3>${bad && !real() ? `<div class="test"><code>${esc(bad.call)}</code><p>Should be <code>${esc(bad.expected)}</code></p><p>${bad.error ? "Error" : "Yours gave"} <code>${esc(bad.got)}</code></p>${bad.note ? `<p><b>${esc(bad.note)}</b></p>` : ""}</div>` : ""}${p.tests.length - good > 1 && !real() ? "<p>Fix this one first, then check again.</p>" : ""}</div>`;
      const c = Store.get("code"); c.codes = c.codes || {}; c.codes[p.id] = P.text; if (all) { P.solved = true; c.solved = c.solved || {}; c.solved[p.id] = R.run.date; }
      Store.set("code", c); P.out += all ? solvedNow(P, p) : real() ? "" : stuckNow(P, p); $("out").innerHTML = P.out; keep();
    },
    try() {
      if (!Py.ready()) return; const P = part(); let r; P.text = $("code").value; try { r = Py.scratch(P.text); } catch (e) { r = { error: e.message, out: "" }; }
      P.out = `<div class="fb ${r.error ? "no" : ""}">${r.error ? `<h3>${icon("cross")}It didn't run</h3><pre>${esc(r.error)}</pre>` : ""}${r.out ? `<p>It printed:</p><pre>${esc(r.out)}</pre>` : r.error ? "" : `<p>It ran, but printed nothing. Add a line at the bottom such as <code>print(${esc(problem(P.id).fn)}(…))</code> to see what comes back.</p>`}</div>`; $("out").innerHTML = P.out; keep();
    },
    codestop() { const P = part(), p = problem(P.id); P.text = $("code") ? $("code").value : P.text; saveCode(P.id, P.text); const s = P.solved ? 1 : (P.good || 0) / p.tests.length; R.run.results.push({ name: p.title, kind: "code", score: Math.round(s * 100) / 100, max: 1, text: P.solved ? `Solved${P.tries > 1 ? ` in ${P.tries} tries` : " first try"}` : P.good ? `${P.good} of ${p.tests.length} tests pass` : "Not solved yet" }); nextPart(); if (R.run) R.show(1); },
    ask() {
      const P = part(), x = $("askq").value.trim(), say = x ? `The student asks: "${x.slice(0, 500)}"` : "";
      if (P.kind === "code") { const p = problem(P.id); return askClaude($("helped"), `The student is new to Python and stuck on this practice problem.\nProblem: ${p.desc.replace(/<[^>]+>/g, " ")}\nTheir code:\n${($("code") ? $("code").value : "").slice(0, 4000)}\nLast test result: ${(P.out || "not run yet").replace(/<[^>]+>/g, " ").slice(0, 1200)}\n${say}\n\nGive one hint about the next thing to fix, in under 80 words. Point at the exact line. Do not write the full solution.`); }
      const q = P.qs[P.i], a = cur(), data = q.ex || q.exs || P.exs || (P.tabs && P.tabs[q.tab] && P.tabs[q.tab].ex), mine = q.k === "mc" && !q.figs ? q.opts[a.v] : q.k === "tfc" ? Kinds.TFC[a.v] : JSON.stringify(a.draft || a.v || a.text || a.sql || a.f || "none");
      if (q.bank) { const t = Mat.raw(q); return askClaude($("helped"), `Practice question: ${t.q}\nThe solution they were shown: ${t.a}\nThe student's answer: ${a.draft || "worked out on paper"}\n${say}\n\nExplain it a different way in under 150 words. Write any maths in plain text, such as 5/36. Use a concrete picture or a small example with easy numbers first. If the solution looks wrong, say so.`); }
      askClaude($("helped"), `Practice question: ${q.seq ? q.seq.join(", ") + ", ?" : q.q}\n${data ? "Data: " + JSON.stringify(data).slice(0, 5000) + "\n" : ""}${q.opts && !q.figs ? "Options: " + q.opts.join(" | ") + "\n" : ""}Correct answer: ${Kinds.answer(q) || q.sol || "see the working"}\nWorking they were shown: ${q.why || q.model || ""}\nThe student's answer: ${a.gave ? "none" : mine}\n${say}\n\nExplain it a different way in under 130 words. Use a concrete picture, such as counting out of 100 people or listing the squares of a dice grid. If their answer shows a common slip, name it.`);
    }
  };

  /* put another question straight after this one, and go to it */
  function slip(q) {
    const P = part(); if (!P || real()) return; let i = P.qs.findIndex(x => x.bank === q.bank);
    if (i < 0) { i = P.i + 1; const A = Array.from({ length: P.qs.length }, (_, k) => P.ans[k] || {}); P.qs.splice(i, 0, q); A.splice(i, 0, {}); P.ans = A; } jump(i);
  }

  /* ---------- typing ---------- */
  function nextCell(a, n) { const b = Kinds.LBO.blanks(), i = b.indexOf(a.sel || b[0]), row = r => +r.slice(1); let j = i + n; if (n > 0) { const c = (a.sel || b[0])[0], down = b.find(r => r[0] === c && row(r) > row(a.sel || b[0])); if (down) { a.sel = down; return; } } a.sel = b[(j + b.length) % b.length]; }
  function input(t) {
    const P = part(); if (!P) return false;
    if (t.id === "calc") { const v = Gen.calc(t.value); $("calcout").textContent = v === null ? "" : "= " + Gen.commas(Math.round(v * 1e6) / 1e6); return true; }
    if (t.id === "notes") P.notes = t.value; else if (t.id === "mine") { P.text = t.value; $("quick").innerHTML = quick(t.value, P.said, TALK.find(x => x.id === P.id)); }
    else if (t.dataset.told !== undefined) { P.story = t.value; $("toldtwice").innerHTML = Stories.warn(P.story, talkOf(P.id), inRun()); }
    else if (t.name === "level") { P.level = t.value; const p = Store.get("prefs"); p.level = t.value; Store.set("prefs", p); }
    else if (t.dataset.said) { const i = +t.dataset.said; P.ticks = P.ticks.filter(x => x !== i).concat(t.checked ? i : []); }
    else if (t.dataset.tick) { const a = P.ans[+t.dataset.q], i = +t.dataset.tick; a.ticks = (a.ticks || []).filter(x => x !== i).concat(t.checked ? i : []); mark(P.qs[+t.dataset.q], a); }
    else if (t.dataset.in) {
      const a = cur(), k = t.dataset.in;
      if (k === "v") { a.v = a.v || []; a.v[+t.dataset.i] = t.value; if (t.type === "range") t.parentElement.querySelector("output").textContent = t.value + (P.qs[P.i].fields[+t.dataset.i].unit || ""); }
      else if (k === "pad") P.padtext = t.value;
      else if (k === "cell") { a.cells = a.cells || {}; a.sel = t.dataset.ref; if (!Kinds.LBO.blanks().includes(a.sel)) return true; if (t.value.trim()) a.cells[a.sel] = t.value; else delete a.cells[a.sel]; const r = Sheet.calc(t.value, x => { const v = Sheet.book(Object.assign(Kinds.LBO.given(), a.cells))(x).v; return v === undefined ? "" : v; }); $("fxout").innerHTML = t.value.trim() ? Kinds.said(r) : ""; const c = document.querySelector("[data-act=fillright]"); if (c) c.disabled = !(a.sel[0] === "C" && t.value.trim() && FINANCE.lbo.rows[+a.sel.slice(1) - 1].fill); }
      else { a[k] = t.value; if (k === "f") $("fxout").innerHTML = t.value.trim() ? Kinds.said(Kinds.value(t.value)) : "Type a formula. Click a cell to put it in."; }
    } else return false;
    keep(); return true;
  }
  /* clicking a cell while writing a formula puts the cell into it, like Excel */
  function cellClick(td, shift) {
    const P = part(), q = P && P.kind === "set" && P.qs[P.i], a = q && cur(), box = $("fx"); if (!q || !box || box.disabled) return; const ref = td.dataset.ref, s = box.selectionStart || 0, before = box.value.slice(0, s);
    const put = x => { box.setRangeText(x, s, box.selectionEnd, "end"); box.focus(); box.dispatchEvent(new Event("input", { bubbles: true })); };
    if (/^=/.test(box.value) && /[=+\-*/^(,:<>&]\s*$/.test(before) && !(q.k === "model" && ref === a.sel)) return put(ref);
    if (/^=/.test(box.value) && shift && /[A-Z]+\$?\d+$/.test(before)) return put(":" + ref);
    if (q.k === "sheet") { if (!box.value) { box.value = "="; box.setSelectionRange(1, 1); return cellClick(td); } return box.focus(); }
    if (td.dataset.blank) { a.sel = ref; a.help = false; R.show(); }
  }
  function enter(t, e) {      /* Enter inside a box. True when it was used. */
    const P = part(); if (!P) return false;
    if (t.id === "askq") { act.ask(); return true; } if (t.id === "calc") return true;
    if (P.kind !== "set" || P.stage !== "go") return false; const q = P.qs[P.i], a = cur();
    if (q.k === "model" && t.id === "fx") { nextCell(a, e.shiftKey ? -1 : 1); a.help = false; R.show(); return true; }
    if ((q.k === "fields" || q.k === "interval") && t.dataset.i !== undefined) { const l = [...document.querySelectorAll(".q input[data-i]")], n = l[l.indexOf(t) + 1]; if (n && !a.over) { n.focus(); if (n.select) n.select(); return true; } }
    if (t.tagName === "INPUT") { forward(); return true; } return false;
  }
  let shown = 0;
  function after() {
    R.fresh = false; const b = document.querySelector("main .prog i"); if (b) { const to = parseFloat(b.style.width) || 0; if (to > shown && !UI.still()) { b.style.width = shown + "%"; b.getBoundingClientRect(); b.style.width = to + "%"; } shown = to; } else shown = 0;
    paintClock(); const P = part(); if (!P) return; if (P.kind === "code" && !P.wait) codeReady(P); if (live && live.stream && $("cam")) $("cam").srcObject = live.stream;
    if (P.kind === "set" && P.stage === "go" && P.qs[P.i].k === "sql" && !Sql.ready()) Sql.start().then(() => { if (part() === P) R.show(); }, () => {});
  }

  /* ---------- coming back after a reload ---------- */
  function restore(saved) {
    let was = saved; if (!was) { try { was = JSON.parse(localStorage.getItem(KEY)); } catch (e) { was = null; } } if (!was) return;
    const okay = r => r && r.v === 2 && r.parts && r.parts[r.p] && testOf(r.test) && (r.mode === "daily" ? r.date === today() : Date.now() - r.at < 14 * 864e5);
    Object.entries(was.parked || {}).forEach(([k, r]) => { if (okay(r)) R.parked[k] = r; }); if (okay(was.run)) { R.run = was.run; calm(part()); }
    [R.run].concat(Object.values(R.parked)).forEach(r => { const P = r && r.parts[r.p]; if (P && (P.stage === "loading" || P.stage === "nosql")) { P.stage = "loading"; if (R.run === r) needSql(P); } });
  }
  const resumeSafe = key => { resume(key); const P = part(); if (P && P.qs && P.qs.some(q => q.find || q.near)) { needSql(P); R.show(); } };

  /* ten questions of the kinds missed most, taken from every test that has them */
  const WEAK = { id: "weak", track: "drills", name: "Your weak spots", parts: [{ kind: "set", name: "Your weak spots", stat: "", make: (r, w, o) => weakSet(o && o.only), back: true, skip: true, calc: true }] };
  const REVIEW = { id: "review", track: "drills", name: "Spaced review", parts: [{ kind: "set", name: "Spaced review", stat: "", make: () => Study.load(Study.due()).slice(0, 15), back: true, skip: true, calc: true }] };
  /* the same questions again: the wrong ones or the flagged ones from one attempt, or everything on the review list */
  const RETRY = { id: "retry", track: "drills", name: "Try again", parts: [{ kind: "set", name: "Try again", stat: "", make: (r, w, o) => again(o || {}), back: true, skip: true, calc: true }] };
  const SPECIAL = { weak: WEAK, review: REVIEW, retry: RETRY }; Object.defineProperty(SPECIAL, "video", { enumerable: true, get: () => Hire.TEST }); Object.defineProperty(SPECIAL, "clash", { enumerable: true, get: () => Clash.TEST }); Object.defineProperty(SPECIAL, "fall", { enumerable: true, get: () => Fall.TEST }); Object.defineProperty(SPECIAL, "sarge", { enumerable: true, get: () => Sarge.TEST });
  const missed = (e, q, a) => ((e.mode === "real" && (a.late || a.passed || a.t > 0)) || a.over || a.gave || Kinds.given(q, a)) && !a.ok;
  function again(o) {
    if (!o.from) return Study.load(Study.waiting()).slice(0, 20);
    const e = (Store.get("attempts").list || []).find(a => a.id === o.from), d = e && Store.get(e.slot); if (!d || d.id !== e.id) return [];
    const on = Study.items(); return d.parts.flatMap(p => (p.qs || []).map((q, i) => ({ q, a: p.ans[i] || {}, p })).filter(({ q, a }) => q.k !== "model" && (o.flag ? a.flag : missed(e, q, a))).map(({ q, p }) => { const c = Object.assign({}, q, { ex: (q.x || []).map(k => p.pool[k]) }); delete c.x; if (!c.ex.length) delete c.ex; const w = whole({ exs: p.exs, tabs: p.tabs, pace: p.pace }, c), id = Study.keyOf(Choices.back(q)); w.stat = q.stat || p.stat; if (on[id]) w.rid = id; return w; }));
  }
  const CASEY = ["casey", "pecase", "dacase", "redrock", "dalong"];      /* these questions only make sense inside their own case */
  function weakSet(only) {
    const list = only && only.length ? pickTypes(only) : weak().slice(0, 6), out = [], pools = {}, spare = [], plain = q => String(q.type).replace(/^m:/, ""), has = (l, q) => l.some(o => JSON.stringify(o) === JSON.stringify(q));
    list.forEach(w => {
      const l = pools[w.b + ":" + w.t] = [], own = Practice.more(w.b, w.t, 10); if (own.length) return l.push(...own); const from = TESTS.filter(t => !t.mock && !CASEY.includes(t.id)).flatMap(t => t.parts.filter(p => p.kind === "set" && !p.sqlpad && p.stat === w.b).map(p => ({ p, t })));
      for (let n = 0; n < 12 && l.length < 10; n++) from.forEach(({ p }) => { const m = p.make(rng, k => (String(k).replace(/^m:/, "") === w.t ? 40 : 1), {}), o = Array.isArray(m) ? { qs: m } : m; o.qs.forEach(q => { if (plain(q) === w.t && (q.stat || p.stat) === w.b && l.length < 12) { const c = Object.assign({ stat: w.b, pace: Math.round(paceOf(Object.assign({}, p, { qs: o.qs }))) }, o.tabs ? Object.assign({}, q, { ex: o.tabs[q.tab].ex }) : q); if (!has(l, c)) l.push(c); } else if (plain(q) !== w.t && !o.tabs && spare.length < 40 && q.k !== "model" && q.k !== "write") spare.push(Object.assign({ stat: w.b, pace: Math.round(paceOf(Object.assign({}, p, { qs: o.qs }))) }, q)); }); });
    });
    for (let i = 0; out.length < 10 && i < 80 && list.length; i++) { const w = list[i % list.length], q = pools[w.b + ":" + w.t].pop(); if (q && !has(out, q)) out.push(q); }
    Gen.kit(rng).shuffle(spare).forEach(q => { if (out.length < 5 && !has(out, q)) out.push(q); });      /* few of that kind: add others from the same subject */
    if (!out.length) out.push(...Gen.numerical(rng, 5, () => 1).map(q => Object.assign({ stat: "num" }, q)));
    return Gen.kit(rng).shuffle(out);
  }
  /* "prob" means every kind in that subject, "prob:bayes" just the one */
  function pickTypes(only) {
    const l = only.flatMap(k => { const i = k.indexOf(":"); if (i > 0) return [{ b: k.slice(0, i), t: k.slice(i + 1) }]; const all = Study.topics().find(x => x.b === k); return all ? all.types.map(x => ({ b: k, t: x.t })) : []; });
    return l.slice(0, 8);
  }
  function weak() { return Object.entries(Store.get("stats").types || {}).filter(([, x]) => x.n >= 2).map(([k, x]) => { const i = k.indexOf(":"), b = k.slice(0, i), t = k.slice(i + 1); return { b, t, n: x.n, ok: x.last.reduce((a, c) => a + c, 0), of: x.last.length }; }).filter(w => w.ok < w.of && w.b !== "sjt" && (TESTS.some(t => !CASEY.includes(t.id) && t.parts.some(p => p.stat === w.b)) || Practice.has(w.b, w.t))).sort((a, b) => a.ok / a.of - b.ok / b.of || b.n - a.n); }

  return Object.assign(R, { start, deal, step, nextSum, slip, startBlock, resume: resumeSafe, discard, park, act, Session, after, input, enter, cellClick, restore, keep, part, cur, jump, weak, WEAK, SPECIAL, homeOf, partsOf, missed, typeName, fastest, testOf, problem, live: () => live, TARGET, SLOTS });
})();
