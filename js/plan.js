/* The daily routine: which blocks belong to a date, and how their results are saved and read back. */
window.Plan = (function () {
  "use strict";
  const { fromIso, addDays, today, clockText } = UI;
  const BLOCK = {
    maths: { name: "Mental maths sprint", what: "3 rounds of 2 minutes", mins: 10, test: "b-maths", opt: { rounds: 3 } },
    prob: { name: "Probability", what: "3 questions on this week's topic", mins: 10, test: "b-prob", opt: { n: 3 } },
    seq: { name: "Number sequences", what: "10 of “what comes next?”", mins: 10, test: "b-seq", opt: {} },
    mat: { name: "MAT questions", what: "3 real interview questions", mins: 15, test: "b-mat", opt: { n: 3 } },
    mkt: { name: "Market game", what: "3 games against the clock", mins: 8, test: "b-mkt", opt: {} },
    chain: { name: "Interview chain", what: "4 linked questions, out loud", mins: 10, test: "b-chain", opt: {} },
    code: { name: "Coding", what: "1 Python problem", mins: 10, test: "b-code", opt: {} },
    talk: { name: "Interview answer", what: "1 question, 2 minutes to speak", mins: 10, test: "b-talk", opt: {} }
  };
  const caseNo = () => 0;
  /* Monday to Friday follows the roadmap: sums, probability or sequences, MAT questions, then a game, a chain, an answer or code.
     25 minutes a day keeps the two that matter most, and 75 adds an interview chain. Saturday is a timed test, Sunday is off, and busy weeks are light. */
  function planFor(date) {
    const w = fromIso(date).getDay(), f = Focus(date), mon = [1, 3, 5].includes(w), late = /firm|super|season/.test(f.kind), last = late ? (mon ? "mkt" : "chain") : mon ? "mkt" : w === 2 ? "talk" : "code", long = f.mins >= 75;
    const rows = f.light ? ["maths", "prob"] : f.mins <= 25 ? ["maths", w === 5 ? "mkt" : "mat"] : ["maths", mon ? "prob" : "seq", "mat", last].concat(long ? [last === "chain" ? "talk" : "chain"] : []), wk = f.week ? `Week ${f.week} of ${f.of}: ${f.name}. ` : `${f.name}. `, test = f.kind === "super" ? "superday" : f.kind === "firm" ? ["sig", "numberlogic", "odds", "imcshl"][f.week % 4] : "mock-trading", name = (TESTS.find(t => t.id === test) || {}).name || "";
    if (!MATQ.length) rows.forEach((b, i) => { if (b === "mat") rows[i] = "chain"; else if (b === "chain") rows[i] = "talk"; }); const once = [...new Set(rows)]; rows.length = 0; rows.push(...once);
    if (w === 0) return { kind: "rest", rows, note: `${wk}Sunday is your day off. If you feel like it, the blocks are here anyway.` };
    if (w === 6) return { kind: "mock", test, rows, short: `${name.toLowerCase().replace(/^sig/, "SIG")}, with the clock on`, note: `${wk}A timed test today, or the usual blocks. Either one counts.` };
    return { kind: "week", rows, note: `${wk}About ${rows.reduce((s, b) => s + BLOCK[b].mins, 0)} minutes. Got a test invite? Do that firm's test instead.` };
  }
  const dayDoc = d => { const x = Store.get("day-" + d); x.blocks = x.blocks || {}; x.log = x.log || []; return x; };
  function save(date, id, result, daily) {
    const d = dayDoc(date); result.at = Date.now(); if (daily) d.blocks[id] = result;
    d.log.push(Object.assign({ k: id, mode: daily ? "plan" : "free" }, ["score", "right", "total", "level"].reduce((o, k) => (result[k] !== undefined && (o[k] = result[k]), o), {})));
    d.log = d.log.slice(-80); Store.set("day-" + date, d);
  }
  const text = (id, x) => {
    if (!x) return "";
    if (id === "maths") return `Best ${x.score}`;
    if (id === "code") return x.right ? (x.tries === 1 ? "Solved first try" : `Solved in ${x.tries} tries`) : "Not solved yet";
    if (id === "talk") return x.said ? `Spoke for ${clockText(x.said)}` : "Done";
    return `${x.right} of ${x.total}`;
  };
  const left = (date, p) => { const d = dayDoc(date); return (p || planFor(date)).rows.filter(b => !d.blocks[b]); };
  const done = (date, p) => ((p || planFor(date)).kind === "mock" && !!dayDoc(date).blocks.mock) || !left(date, p).length;
  return { BLOCK, caseNo, planFor, dayDoc, save, text, left, done, today };
})();
