/* Practice by topic. He picks a topic, the parts of it he wants, how many questions, and with hints or against the clock.
   A part ("sub") knows: id, n (name), s (what it covers), on (the "stat:type" keys its scores are kept under), pace (seconds for each),
   and make(r, n), which gives n questions. Parts with "part" run as their own step: Python problems, spoken answers and games.
   Questions come from the same makers as the tests, from EXTRA (written) and from FRESH (new numbers each time). */
window.Practice = (function () {
  "use strict";
  const { esc, icon } = UI, P = { show: () => {} }, W = Sets, kit = Gen.kit, plural = (n, w) => `${n} ${n === 1 ? w : w + "s"}`;
  /* two questions are the same if everything he sees is the same, whatever order the options are in */
  const key = q => { if (q.k === "sjt") return q.id; const c = Object.assign({}, q); ["a", "why", "hint", "stat", "pace", "best", "worst", "model"].forEach(x => delete c[x]); ["opts", "items"].forEach(x => { if (Array.isArray(c[x])) c[x] = c[x].map(o => JSON.stringify(o)).sort(); }); return JSON.stringify(c); };
  const plain = q => String(q.type || "").replace(/^m:/, "");

  /* ---------- where questions come from ---------- */
  /* keep asking a maker until there are enough different questions */
  function gather(n, once) { const out = [], seen = new Set(); for (let dry = 0; out.length < n && dry < 40;) { const was = out.length; once(n - out.length).forEach(q => { const k = key(q); if (q && out.length < n && !seen.has(k)) { seen.add(k); out.push(q); } }); dry = out.length > was ? 0 : dry + 1; } return out; }
  const kinds = (stat, types) => types.map(t => `${stat}:${t}`);
  /* the right kinds out of a whole test */
  const from = (test, stat, types) => (r, n) => { const parts = TESTS.find(t => t.id === test).parts.filter(p => p.kind === "set" && p.stat === stat); return gather(n, () => parts.flatMap(p => { const m = p.make(r.rng, k => (types.includes(String(k).replace(/^m:/, "")) ? 1000 : 1), {}), o = Array.isArray(m) ? { qs: m } : m; return o.qs.filter(q => types.includes(plain(q))).map(q => { const c = Object.assign({}, q); if (o.tabs && q.tab !== undefined) { c.ex = o.tabs[q.tab].ex; delete c.tab; } if (p.sqlpad) c.pad = p.sqlpad; return c; }); })); };
  /* written questions, and makers that use new numbers each time */
  const list = (stat, types) => (window.EXTRA && EXTRA[stat] || []).filter(x => types.includes(x[0] || x.type)), fresh = (stat, types) => types.flatMap(t => [].concat((window.FRESH && FRESH[stat] || {})[t] || []));
  const bank = (stat, types) => (r, n) => { const L = list(stat, types), F = fresh(stat, types), a = Math.min(L.length, F.length ? Math.round(n * L.length / (L.length + F.length * 6)) || (r.rng() < .3 ? 1 : 0) : n); let pool = []; return Make.draw(r.rng, L, Math.min(a, n), null).concat(F.length ? gather(n - Math.min(a, n), () => { if (!pool.length) pool = r.shuffle(F); return [pool.pop()(r)]; }) : []); };

  /* written questions first come from the ones he hasn't seen, and a maker fills up to about half with new numbers */
  const both = (L, maker, types) => (r, n) => { const W = L.filter(x => types.includes(x[0] || x.type)), m = maker ? gather(n, () => maker(r.rng, 16).filter(q => types.includes(q.type))) : [], a = Math.min(W.length, n, Math.max(n - m.length, Math.floor(n / 2))); return r.shuffle(Make.draw(r.rng, W, a, null).concat(m.slice(0, n - a))); };

  /* short ways to write a part */
  const sub = (id, n, s, stat, types, pace, make, more) => Object.assign({ id, n, s, stat, on: kinds(stat, types), pace, make }, more);
  const ex = (id, n, s, stat, types, pace, more) => sub(id, n, s, stat, types, pace, bank(stat, types), Object.assign({ max: fresh(stat, types).length ? 0 : list(stat, types).length }, more));
  const step = (id, n, s, part, v, pace, more) => Object.assign({ id, n, s, part, v, pace, on: [], max: 0 }, more);

  /* ---------- the topics ---------- */
  const sum = (id, n, s) => sub(id, n, s, "trade", ["m:" + id], id === "mul" || id === "frc" ? 12 : 9, (r, k) => gather(k, () => [Gen.sprintQ(r.rng, r.rng() < .5 ? "hard" : "std", id)].map(q => ({ k: "type", type: "m:" + id, q: q.q, val: q.a, exact: true, ans: String(q.a), why: `${q.q} = ${q.a}.` }))));
  const typed = q => ({ k: "type", type: "m:gap", q: q.q, val: +q.opts[q.a], exact: true, ans: q.opts[q.a], why: q.why });
  const HARD = { grow: "Steps that grow", twoops: "Two steps in turn", prev: "Built from the last two", mixed: "Two lists mixed", powers: "Squares and cubes" };
  const seq = (id, n, s) => sub(id, n, s, "seq", [id].concat(HARD[id] || []), 55, (r, k) => { const h = HARD[id] ? Math.floor(k / 3) : 0; return gather(k - h, () => Gen.sequences(r.rng, 3, t => (t === id ? 1000 : 0)).filter(q => q.type === id)).concat(h ? hardSeq([HARD[id]])(r, h) : []); });
  const hardSeq = t => (r, k) => gather(k, () => Make.seqMC(r.rng, 20, () => 1, true).filter(q => t.includes(q.type)));
  const chance = (id, s) => sub(id, Gen.PROB[id], s, "prob", [id], 150, (r, k) => gather(k, m => Gen.probability(r.rng, m, null, id)));
  const sig = types => (r, k) => W.fresh(r.rng, SIGQ.filter(q => types.includes(q.type)), q => q.q).slice(0, k).map(q => W.tag(Object.assign({ k: "type" }, q), q.q));
  const puzzle = (id, n, s, types) => sub(id, n, s, "prob", types, 210, sig(types), { max: SIGQ.filter(q => types.includes(q.type)).length });
  /* one table can carry up to three of the kinds he picked */
  const tables = types => (r, k) => { const out = []; let S = []; for (let i = 0; out.length < k && i < 900; i++) { if (!S.length) S = r.shuffle(Gen.SETS); const s = S.pop()(r), t = r.shuffle(Object.keys(s.make).filter(x => types.includes(x))); let got = 0; for (const x of t) { if (got >= 3 || out.length >= k) break; const q = s.make[x](); if (q) { q.ex = s.ex; out.push(q); got++; } } } return out; };
  const num = (id, s) => sub(id, Gen.NUM[id], s, "num", [id], 75, tables([id]), { join: "num" });
  const read = (id, n, s, type, l, pace) => sub(id, n, s, "verbal", [type], pace, (r, k) => W.passages(l, Math.ceil(k / 2))(r.rng).slice(0, k), { max: l.reduce((a, p) => a + p.qs.length, 0) });
  const watson = (id, n, s) => sub(id, n, s, "watson", [{ assumptions: "Assumptions", arguments: "Arguments", inference: "Inference", deduction: "Deduction", interpretation: "Interpretation" }[id]], 45, (r, k) => W.fresh(r.rng, WG.flatMap(w => W.watsonQs(w, id)), q => q.q).slice(0, k).map(q => W.tag(q, q.q)), { max: WG.reduce((a, w) => a + W.watsonQs(w, id).length, 0) });
  const make = (id, n, s, stat, types, pace, f, more) => sub(id, n, s, stat, types, pace, (r, k) => gather(k, m => { const o = f(r.rng, Math.max(m, 4)); return (Array.isArray(o) ? o : o.qs).filter(q => types.includes(plain(q))); }), more);
  const mine = (id, n, s, stat, types, pace, L, maker) => sub(id, n, s, stat, types, pace, both(L, maker, types), { max: maker ? undefined : L.filter(x => types.includes(x[0] || x.type)).length });
  const test = (id, n, s, t, stat, types, pace, more) => sub(id, n, s, stat, types, pace, from(t, stat, types), more);
  const sqlOf = (id, n, s, types) => sub(id, n, s, "sql", types, 420, (r, k) => W.fresh(r.rng, DATA.sql.filter(q => types.includes(q.t)), q => q.id).slice(0, k).map(W.sql), { max: DATA.sql.filter(q => types.includes(q.t)).length });
  const excel = (id, n, s, types) => test(id, n, s, "exceltest", "excel", types, 60, { max: DATA.sheet.tasks.filter(t => types.includes(t.type)).length });
  const SJTS = { own: ["Owning mistakes", "s1 s17 s23 s10 s20 s18".split(" ")], time: ["Too much to do", "s2 s19 s15 s22".split(" ")], people: ["Working with people", "s3 s7 s8 s16 s25 s26 s13".split(" ")], client: ["Clients and customers", "s4 s12 s21".split(" ")], right: ["Doing the right thing", "s6 s11 s24 s5 s9 s14".split(" ")] };
  const themeOf = q => q.th || Object.keys(SJTS).find(k => SJTS[k][1].includes(q.id)) || "people";
  const work = (id, s) => { const T = SJTS[id][0], L = () => SJT.filter(q => themeOf(q) === id); return sub(id, T, s, "sjt", [T], 80, (r, k) => { const seen = Store.get("talk").sjt || {}; return r.shuffle(L()).sort((a, b) => (seen[a.id] || "").localeCompare(seen[b.id] || "")).slice(0, k).map(q => Object.assign({ k: "sjt", q: q.s }, q, { type: T })); }, { max: L().length }); };
  const code = (id, n, s, l) => step(id, n, s, "code", l, 900, { max: l.length });
  const talk = (id, s) => step(id, TALK_TYPES[id].name, s, "talk", id, 170, { max: TALK.filter(q => q.t === id).length });
  const game = id => step(id, Games.list[id].name, Games.list[id].about || "", "game", id, Games.list[id].mins * 60, { max: 3 });

  /* parts with new numbers each time can still run out of different questions. Counted by tests/x2.mjs */
  const CAP = { "prob.kelly": 40, "seq.times": 30, "seq.counter": 10, "seq.powers": 50, "seq.primes": 18, "prob.atleast": 13, "prob.reroll": 18, "prob.extremes": 26, "prob.waits": 26, "prob.linear": 55, "prob.turns": 22, "prob.states": 14, "bank.three": 34, "stats.ci": 30, "stats.bayes": 24 };
  const topic = (id, group, k, ic, name, s, subs, more) => Object.assign({ id, group, k, ic, name, s, subs: subs.map(x => (CAP[`${id}.${x.id}`] ? Object.assign(x, { max: CAP[`${id}.${x.id}`] }) : x)).filter(x => x.part || x.max !== 0 || !x.stat || x.make && !(x.max === 0 && !fresh(x.stat, x.on.map(o => o.split(":")[1])).length)), counts: [5, 10, 15, 20, 30], n: 10, calc: true, tests: [], word: "question" }, more);
  const LIST = (window.TOPICS || (() => []))({ sum, seq, chance, puzzle, num, read, watson, make, test, sqlOf, excel, work, code, talk, game, sub, ex, step, topic, mine, typed, gather, hardSeq, W, kit }).filter(t => t.subs.length);
  /* everything at once: each part is a whole topic */
  const MIX = { id: "mix", group: "", k: "games", ic: "mixed", name: "A mix of topics", s: "Pick the topics, and get a bit of each.", counts: [10, 15, 20, 30, 40], n: 15, calc: true, tests: [], word: "question", subs: LIST.filter(t => t.subs.some(x => !x.part)).map(t => { const S = t.subs.filter(x => !x.part); return { id: t.id, n: t.name, s: t.s, on: S.flatMap(x => x.on), pace: S.reduce((a, x) => a + x.pace, 0) / S.length, make: (r, n) => { const l = r.rng.fair ? S.filter(x => !x.hand) : S; return build({ subs: l }, share(l, n, r), r); } }; }) };
  const get = id => (id === "mix" ? MIX : LIST.find(t => t.id === id)), OF = {}; LIST.forEach(t => t.subs.forEach(x => x.on.forEach(o => { OF[o] = OF[o] || x; })));
  /* for the weak-spots set: more of one kind */
  const has = (b, t) => !!OF[`${b}:${t}`] && !OF[`${b}:${t}`].part, more = (b, t, n) => (has(b, t) ? put(OF[`${b}:${t}`], kit(Math.random), n) : []);

  /* ---------- making a set ---------- */
  const put = (x, r, n) => x.make(r, n).map(q => Object.assign({}, q, { stat: q.stat || x.stat, pace: q.pace || x.pace }));
  function rate(x) { const T = Store.look("stats").types || {}; let ok = 0, of = 0; x.on.forEach(o => { const t = T[o]; if (t) { ok += t.last.reduce((a, b) => a + b, 0); of += t.last.length; } }); return of ? { ok, of, pct: Math.round(ok / of * 100) } : null; }
  /* spread n over the chosen parts evenly. Leftovers, or all of them when there are more parts than questions, go to the weaker ones first */
  function share(subs, n, r) {
    const q = {}, w = x => { const a = rate(x); return a ? 1 + 3 * (1 - a.ok / a.of) : 1.8; }, base = Math.floor(n / subs.length); subs.forEach(x => { q[x.id] = base; }); r.weighted(subs, n - base * subs.length, w).forEach(x => { q[x.id]++; });
    for (let i = 0; i < 6; i++) { let over = 0; subs.forEach(x => { if (x.max && q[x.id] > x.max) { over += q[x.id] - x.max; q[x.id] = x.max; } }); const room = subs.filter(x => !x.max || q[x.id] < x.max); if (!over || !room.length) break; for (let j = 0; over > 0; j++, over--) q[room[j % room.length].id]++; }
    return q;
  }
  function build(T, q, r) {
    const on = T.subs.filter(x => !x.part && q[x.id]), done = new Set(), out = [];
    on.forEach(x => { if (done.has(x.id)) return; const mates = x.join ? on.filter(y => y.join === x.join) : [x], n = mates.reduce((a, y) => a + q[y.id], 0); mates.forEach(y => done.add(y.id)); out.push(...(mates.length > 1 ? put(Object.assign({}, x, { make: tables(mates.map(y => y.id)) }), r, n) : put(x, r, n))); });
    /* questions on the same text or table stay together */
    const sets = []; out.forEach(o => { const e = o.ex || o.exs ? JSON.stringify(o.ex || o.exs) : ""; const g = e && sets.find(s => s.e === e); if (g) g.l.push(o); else sets.push({ e, l: [o] }); });
    return r.shuffle(sets).flatMap(s => s.l);
  }
  /* the run: one set of questions, then any problems, spoken answers or games one by one */
  const testOf = id => { const T = /^mix-/.test(id) && get(id.slice(4)); return T ? { id, mix: 1, topic: T.id, track: T.k, name: T.name, parts: [], firms: [], src: [], unsure: [], facts: [] } : null; };
  function parts(run) {
    const T = get(run.test.slice(4)), o = run.opt, q = o.share, stats = [...new Set(T.subs.filter(x => q[x.id] && !x.part).map(x => x.stat || ""))], l = [];
    if (T.subs.some(x => !x.part && q[x.id])) l.push({ kind: "set", name: T.name, stat: stats.length === 1 ? stats[0] : "", calc: T.calc, back: true, skip: true, make: rng => { const qs = build(T, q, kit(rng)); return { qs, secs: qs.reduce((a, x) => a + (x.pace || 60), 0) }; } });
    (o.steps || []).forEach(([kind, v, name]) => l.push(kind === "code" ? { kind, name, id: v, secs: 900 } : kind === "talk" ? { kind, name, only: v } : { kind: "game", name, game: v })); return l;
  }
  function plan(T, S, dice) {
    const r = kit(dice || Math.random), subs = T.subs.filter(x => S.subs.includes(x.id)), q = share(subs, S.n, r), solved = Store.get("code").solved || {}, steps = [];
    subs.filter(x => x.part).forEach(x => { const l = x.part === "code" ? r.shuffle(x.v).sort((a, b) => !!solved[a] - !!solved[b]) : null; for (let i = 0; i < q[x.id]; i++) steps.push([x.part, l ? l[i] : x.v, l ? Runner.problem(l[i]).title : x.n]); });
    const mixed = r.shuffle(steps); return { subs: S.all ? null : S.subs, n: S.n, real: S.real ? 1 : 0, share: q, steps: mixed, fresh: 1 };
  }

  /* ---------- what he picked last time, for each topic ---------- */
  function state(id) { const T = get(id), x = (Store.get("prefs").pick || {})[id] || {}, ids = T.subs.map(s => s.id), some = (x.subs || []).filter(s => ids.includes(s)), all = !x.subs; return { subs: all ? ids : some, all, n: x.n || T.n, real: !!x.real }; }
  function save(id, s) { const p = Store.get("prefs"), T = get(id); p.pick = p.pick || {}; p.pick[id] = { n: s.n, real: s.real ? 1 : 0 }; if (s.subs.length < T.subs.length) p.pick[id].subs = s.subs; Store.set("prefs", p); }
  const again = (id, o) => { const T = get(id); return plan(T, { subs: o.subs || T.subs.map(s => s.id), all: !o.subs, n: o.n, real: o.real }); };
  function secs(T, S) { const l = T.subs.filter(x => S.subs.includes(x.id)); return l.length ? l.reduce((a, x) => a + x.pace, 0) / l.length * S.n : 0; }
  const most = (T, S) => { const l = T.subs.filter(x => S.subs.includes(x.id)); return l.some(x => !x.max) ? 60 : l.reduce((a, x) => a + x.max, 0); };

  /* ---------- pages ---------- */
  const GROUPS = ["Trading and maths", "Aptitude tests", "Finance", "Consulting and business", "Data and coding", "Interviews and games"];
  const overall = T => { const l = T.subs.map(rate).filter(Boolean); return l.length ? Math.round(l.reduce((a, x) => a + x.ok, 0) / l.reduce((a, x) => a + x.of, 0) * 100) : null; };
  let look = "";
  const hits = () => { const w = look.toLowerCase().split(/\s+/).filter(Boolean); return LIST.flatMap(T => T.subs.filter(x => w.every(y => `${T.name} ${x.n} ${x.s}`.toLowerCase().includes(y))).map(x => ({ T, x }))).slice(0, 24); };
  const card = T => { const a = overall(T); return `<li><a class="tcard k-${T.k}" href="#p-${T.id}"><i class="tic">${icon(T.ic)}</i><span><b>${esc(T.name)}</b><small>${esc(T.s)}</small></span><span class="bits"><span>${icon("tests")}${plural(T.subs.length, "part")}</span>${a === null ? "" : `<em class="${a < 60 ? "low" : ""}">${a}% right lately</em>`}</span></a></li>`; };
  function found() {
    if (!look.trim()) return `${GROUPS.map(g => { const l = LIST.filter(T => T.group === g); return l.length ? `<section class="kind"><h2>${g}</h2><ul class="tcards">${l.map(card).join("")}</ul></section>` : ""; }).join("")}`;
    const l = hits(); return l.length ? `<section class="kind"><h2>${plural(l.length, "part")} to practise</h2><ul class="lessons">${l.map(({ T, x }) => `<li><a href="#p-${T.id}" data-act="pone" data-v="${T.id}:${x.id}"><i class="badge k-${T.k}">${icon(T.ic)}</i><span><b>${esc(x.n)}</b><small>${esc(T.name)}</small></span>${icon("right")}</a></li>`).join("")}</ul></section>` : `<section class="card mid">${Pebble.draw("think", { prop: "glasses" })}<p class="lead">Nothing matches that. Try a shorter word.</p></section>`;
  }
  function All() {
    return `${Pages.crumbs([["Practice by topic"]])}${Pebble.band("practice", "Practice by topic", "Pick a topic, choose the parts you want, and say how many questions.", "happy")}
    <div class="filter"><p class="two-in"><label class="find">${icon("search")}<input id="pfind" type="search" placeholder="Find a part, like Bayes or bonds" aria-label="Find a part to practise" value="${esc(look)}"></label></p></div>
    <ul class="quicks wide"><li class="k-games"><a class="btn" href="#p-mix">${icon("mixed")}<span><b>A mix of topics</b><small>Pick the topics, get a bit of each</small></span></a></li><li class="k-analytics"><button data-act="weak">${icon("star")}<span><b>Your weak spots</b><small>10 questions of the kinds you miss most</small></span></button></li><li class="k-banking"><a class="btn" href="#tests">${icon("tests")}<span><b>Whole tests</b><small>Modelled on the real format and timing</small></span></a></li></ul>
    <div id="pfound">${found()}</div>`;
  }
  const time = s => { const m = Math.max(1, Math.round(s / 60)); return m < 90 ? plural(m, "minute") : `${Math.round(m / 30) / 2} hours`; };
  const say = (T, S) => { const max = most(T, S), n = Math.min(S.n, max); return !S.subs.length ? "Pick at least one part." : `${plural(n, T.word)} from ${S.subs.length === T.subs.length ? (T.subs.length === 1 ? "this topic" : `all ${T.subs.length} parts`) : plural(S.subs.length, "part")}, ${S.real ? "with" : "about"} ${time(secs(T, Object.assign({}, S, { n })) * (S.real || T.nohint ? 1 : 1.15))}.${S.n > max ? ` That's every one there is in ${S.subs.length === 1 ? "it" : "them"}.` : ""}`; };
  const go = (T, S) => `<button class="go" data-act="pgo" data-v="${T.id}" ${S.subs.length ? "" : "disabled"}>Start <span>${plural(Math.min(S.n, most(T, S) || 1), T.word)}</span> <kbd>Enter</kbd></button>`;
  function Page(id) {
    const T = get(id); if (!T) return Pages.Missing(); const S = state(id), weak = T.subs.filter(x => { const a = rate(x); return a && a.of > 1 && a.pct < 75; }), park = ["practice", "real"].map(m => `${m}:mix-${id}`).filter(k => Runner.parked[k]), past = (Store.get("attempts").list || []).filter(a => a.test === "mix-" + id).slice(-5).reverse();
    const L = [...new Set(T.subs.flatMap(x => x.on).map(o => { const i = o.indexOf(":"), l = Learn.forType(o.slice(0, i), o.slice(i + 1)); return l && l.id; }).concat(T.learn || []).filter(Boolean))].map(l => LESSONS.find(x => x.id === l)).filter(Boolean).slice(0, 7), same = (a, b) => a.length === b.length && a.every(x => b.some(y => y.id === x));
    return `${Pages.crumbs([["Practice by topic", "practice"], [T.name]])}${Pages.flat("k-" + T.k, icon(T.ic), esc(T.name), esc(T.s))}
    ${park.length ? `<section class="card carry"><h2>You have one of these paused</h2><ul>${park.map(k => { const r = Runner.parked[k], q = r.parts[r.p]; return `<li><div><b>${q && q.qs ? `Question ${q.i + 1} of ${q.qs.length}` : `Step ${r.p + 1} of ${parts(r).length}`}</b><small>${r.mode === "real" ? "Against the clock, which is paused" : "With hints"}</small></div><button data-act="resume" data-v="${k}">Continue</button><button class="quiet" data-act="discard" data-v="${k}">Throw away</button></li>`; }).join("")}</ul></section>` : ""}
    <div class="chooser"><section class="card"><div class="top"><div><h2>1. What do you want to practise?</h2><p>${S.subs.length === T.subs.length ? `All ${T.subs.length} are on. Tap one to take it out.` : `${S.subs.length} of ${T.subs.length} picked.`}</p></div></div>
      <p class="chips small" role="group" aria-label="Pick quickly"><button class="chip ${S.subs.length === T.subs.length ? "on" : ""}" data-act="pset" data-v="${id}:all" aria-pressed="${S.subs.length === T.subs.length}">All</button><button class="chip ${S.subs.length ? "" : "on"}" data-act="pset" data-v="${id}:none" aria-pressed="${!S.subs.length}">None</button>${weak.length ? `<button class="chip ${same(S.subs, weak) ? "on" : ""}" data-act="pset" data-v="${id}:weak" aria-pressed="${same(S.subs, weak)}">Just my weak ones (${weak.length})</button>` : ""}</p>
      <ul class="subs k-${T.k}">${T.subs.map(x => { const on = S.subs.includes(x.id), a = rate(x); return `<li><button data-act="psub" data-v="${id}:${x.id}" aria-pressed="${on}"><i>${icon("check")}</i><span><b>${esc(x.n)}</b>${x.s ? `<small>${esc(x.s)}</small>` : ""}</span>${a ? `<em class="${a.pct < 60 ? "low" : ""}" title="${a.ok} of your last ${a.of}">${a.pct}%</em>` : ""}</button></li>`; }).join("")}</ul></section>
    <section class="card howmany"><h2>2. How many?</h2><p class="chips mins" role="group" aria-label="How many">${T.counts.map(n => `<button class="chip ${S.n === n ? "on" : ""}" data-act="pcount" data-v="${id}:${n}" aria-pressed="${S.n === n}">${n}</button>`).join("")}<label class="own-n">or type a number <input id="pcount" data-topic="${id}" inputmode="numeric" autocomplete="off" maxlength="2" value="${T.counts.includes(S.n) ? "" : S.n}" aria-label="How many, your own number"></label></p>
      ${T.nohint ? "" : `<h2>3. How?</h2><ul class="bigpicks two-up"><li><button data-act="preal" data-v="${id}:0" aria-pressed="${!S.real}"><i class="badge2">${icon("learn")}</i><span><b>Learn as I go</b><small>Hints when you're stuck, and the working after each one.</small></span></button></li><li><button data-act="preal" data-v="${id}:1" aria-pressed="${S.real}"><i class="badge2">${icon("clock")}</i><span><b>Against the clock</b><small>Test speed, no hints. Answers at the end.</small></span></button></li></ul>`}
</section>
    <div class="card gobar"><p id="psay">${say(T, S)}</p><div id="pgo">${go(T, S)}</div></div></div>
    <div class="under">${past.length ? `<section class="card"><h2>Your last sets</h2><ul class="recent">${past.map(a => `<li><a href="#a-${a.id}"><span><b>${esc(a.text)}</b><small>${UI.when(a.at)}, ${a.mode === "real" ? "against the clock" : "with hints"}</small></span>${icon("right")}</a></li>`).join("")}</ul></section>` : ""}
    ${L.length ? `<section class="card"><h2>Read first, if it's new</h2><ul class="links">${L.map(l => `<li><a href="#l-${l.id}"><b>${esc(l.t)}</b><small>${esc(l.sum)}</small></a></li>`).join("")}</ul></section>` : ""}
    ${T.tests.length ? `<section class="card"><h2>Whole tests on this</h2><ul class="links">${T.tests.map(x => { const t = TESTS.find(y => y.id === x); return t ? `<li><a href="#t-${x}"><b>${esc(t.name)}</b><small>${esc(t.like)}</small></a></li>` : `<li><a href="#video"><b>Video interview</b><small>On camera, with marks from Claude</small></a></li>`; }).join("")}</ul></section>` : ""}
    ${T.note ? `<section class="card"><h2>Good to know</h2><p>${esc(T.note)}</p></section>` : ""}</div>`;
  }

  /* ---------- buttons ---------- */
  const two = v => { const i = v.indexOf(":"); return [v.slice(0, i), v.slice(i + 1)]; }, change = (id, f) => { const S = state(id); f(S); save(id, S); P.show(); };
  const act = {
    psub(v) { const [id, x] = two(v); change(id, S => { S.subs = S.subs.includes(x) ? S.subs.filter(y => y !== x) : get(id).subs.map(y => y.id).filter(y => y === x || S.subs.includes(y)); }); },
    pset(v) { const [id, x] = two(v), T = get(id); change(id, S => { S.subs = x === "all" ? T.subs.map(y => y.id) : x === "none" ? [] : T.subs.filter(y => { const a = rate(y); return a && a.of > 1 && a.pct < 75; }).map(y => y.id); }); },
    pcount(v) { const [id, n] = two(v); change(id, S => { S.n = +n; }); }, preal(v) { const [id, n] = two(v); change(id, S => { S.real = n === "1"; }); },
    pone(v) { const [id, x] = two(v); const S = state(id); S.subs = [x]; save(id, S); look = ""; Runner.go("p-" + id); },
    pgo(id) { const T = get(id), S = state(id); if (!S.subs.length) return; S.n = Math.min(S.n, most(T, S)); Runner.start("mix-" + id, S.real && !T.nohint ? "real" : "practice", plan(T, S)); }
  };
  function input(t) {
    if (t.id === "pfind") { look = t.value; document.getElementById("pfound").innerHTML = found(); return true; }
    if (t.id !== "pcount") return false; const id = t.dataset.topic, T = get(id), S = state(id), n = parseInt(t.value.replace(/\D/g, ""), 10); S.n = n ? Math.min(60, n) : T.n; save(id, S);
    document.querySelectorAll('[data-act="pcount"]').forEach(b => { const on = +b.dataset.v.split(":")[1] === S.n; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); document.getElementById("psay").textContent = say(T, S); document.getElementById("pgo").innerHTML = go(T, S); return true;
  }
  return Object.assign(P, { LIST, MIX, get, All, Page, act, input, testOf, parts, has, more, rate, again, plan, secs, build, share, put });
})();
