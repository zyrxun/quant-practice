/* Looking after progress: streak, personal bests, time per question, accuracy by topic,
   and the review list that brings wrong questions back 1, 3, 7 and 16 days later. */
window.Study = (function () {
  "use strict";
  const { dayOf, fromIso, addDays, today } = UI;
  const GAPS = [1, 3, 7, 16], SLOTS = 80, BIG = 14000;
  const runs = () => Store.get("attempts").list || [];

  /* ---------- streak: a day counts once anything is finished. Sundays off don't break it. ---------- */
  function daysOn() {
    const on = {}; runs().forEach(a => { const d = dayOf(a.at); on[d] = (on[d] || 0) + 1; });
    Store.days().forEach(d => { const n = (d.log || []).length + Object.keys(d.blocks || {}).length; if (n) on[d.date] = Math.max(on[d.date] || 0, n); });
    return on;
  }
  function streak() {
    const on = daysOn(), t = today(), days = Object.keys(on).sort(); let now = 0, best = 0, run = 0;
    if (days.length) for (let d = days[0]; d <= t; d = addDays(d, 1)) { if (on[d]) best = Math.max(best, ++run); else if (fromIso(d).getDay() !== 0 && d !== t) run = 0; }
    now = run; return { now, best, today: !!on[t], on };
  }

  /* ---------- scores ---------- */
  const val = a => (a.count !== undefined ? a.count : a.pct);
  const like = (a, b) => (a.len || 0) === (b.len || 0) && (a.op || "") === (b.op || "") && (a.level || "") === (b.level || ""), play = t => t.parts.every(p => p.kind === "game");
  const history = id => runs().filter(a => a.test === id && val(a) !== undefined);
  function bests() {
    const by = {}; runs().forEach(a => { if (val(a) === undefined || a.part || /^mix-|^weak$/.test(a.test) || a.test === "review" || a.test === "retry") return; const t = Runner.testOf(a.test); if (!t || (a.mode !== "real" && !t.drill && !t.speed && t.track !== "games" && !play(t))) return; const b = by[a.test]; if (!b || val(a) > val(b)) by[a.test] = a; });
    return Object.values(by).sort((a, b) => b.at - a.at);
  }
  /* was this attempt the best so far for its test? */
  const isBest = a => { if (/^mix-/.test(a.test)) return false; const l = history(a.test).filter(x => x.id !== a.id && x.id < a.id && x.mode === a.mode && !x.part && like(x, a)); return l.length > 0 && !a.part && val(a) !== undefined && val(a) > Math.max(...l.map(val)); };

  /* ---------- time per question against the real limit ---------- */
  function pace(id) {
    const l = runs().filter(a => a.test === id && a.tq && a.tq.n).slice(-5); if (!l.length) return null;
    const s = l.reduce((o, a) => ({ n: o.n + a.tq.n, t: o.t + a.tq.t, lim: o.lim + a.tq.lim }), { n: 0, t: 0, lim: 0 }); return { n: s.n, avg: s.t / s.n, lim: s.lim / s.n };
  }
  const paces = () => [...new Set(runs().map(a => a.test))].filter(id => !/^(weak|review|retry|mix-.*)$/.test(id) && Runner.testOf(id)).map(id => Object.assign({ id }, pace(id))).filter(p => p.n);

  /* ---------- topics ---------- */
  function topics() {
    const m = {}; Object.entries(Store.get("stats").types || {}).forEach(([k, x]) => { const i = k.indexOf(":"), b = k.slice(0, i); if (b === "sjt" || !x.n) return; const o = m[b] || (m[b] = { b, n: 0, ok: 0, types: [] }); o.n += x.n; o.ok += x.ok; o.types.push({ b, t: k.slice(i + 1), n: x.n, ok: x.ok, last: x.last }); });
    const l = Object.values(m); l.forEach(o => { o.rate = o.ok / o.n; o.types.sort((a, b) => a.ok / a.n - b.ok / b.n || b.n - a.n); }); return l.sort((a, b) => a.rate - b.rate);
  }

  /* ---------- the review list. "review" holds the dates, "rq-0" to "rq-79" hold one question each. ---------- */
  const keyOf = q => { const s = `${q.q}|${JSON.stringify(q.seq || "")}|${JSON.stringify(q.a === undefined ? q.sol || "" : q.a)}|${JSON.stringify(q.opts || "")}`; let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
  const items = () => Store.get("review").items || {};
  const alone = q => !["model", "write"].includes(q.k) && !q.find && !q.near;
  function add(q, meta) {
    if (!alone(q)) return; const body = Object.assign({}, q, { stat: q.stat || meta.stat }); delete body.rid; if (JSON.stringify(body).length > BIG) return;
    const R = Store.get("review"), id = keyOf(q); R.items = R.items || {}; const old = R.items[id];
    if (old) { old.box = 0; old.due = addDays(today(), 1); old.miss = (old.miss || 1) + 1; Store.set("review", R); return; }
    const used = new Set(Object.values(R.items).map(x => x.slot)); let slot = 0; while (used.has(slot)) slot++;
    if (slot >= SLOTS) { const [gone, x] = Object.entries(R.items).sort((a, b) => b[1].box - a[1].box || b[1].due.localeCompare(a[1].due))[0]; slot = x.slot; delete R.items[gone]; }
    R.items[id] = { slot, box: 0, due: addDays(today(), 1), at: Date.now(), test: meta.test, stat: q.stat || meta.stat, type: String(q.type || "").replace(/^m:/, ""), miss: 1 };
    Store.set("rq-" + slot, { id, q: body }); Store.set("review", R);
  }
  /* right on or after its day: wait longer. Wrong: start again tomorrow. */
  function mark(id, ok) {
    const R = Store.get("review"), x = (R.items || {})[id]; if (!x) return "";
    if (!ok) { x.box = 0; x.due = addDays(today(), 1); x.miss = (x.miss || 0) + 1; }
    else if (x.due <= today()) { x.box++; if (x.box >= GAPS.length) { delete R.items[id]; R.done = (R.done || 0) + 1; } else x.due = addDays(today(), GAPS[x.box]); }
    Store.set("review", R);
  }
  const load = l => l.map(([id, x]) => { const d = Store.get("rq-" + x.slot); return d.id === id ? Object.assign({}, d.q, { rid: id }) : null; }).filter(Boolean);
  const due = () => Object.entries(items()).filter(([, x]) => x.due <= today()).sort((a, b) => a[1].box - b[1].box || a[1].due.localeCompare(b[1].due));
  const waiting = () => Object.entries(items()).sort((a, b) => a[1].due.localeCompare(b[1].due));
  return { streak, val, history, bests, isBest, pace, paces, topics, add, mark, keyOf, due, waiting, load, items, GAPS };
})();
