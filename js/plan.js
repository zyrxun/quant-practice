/* The daily routine: which blocks belong to a date, and how their results are saved and read back. */
window.Plan = (function () {
  "use strict";
  const { fromIso, addDays, today, clockText } = UI;
  const BLOCK = {
    maths: { name: "Quick sums", what: "3 rounds of 2 minutes", mins: 10, test: "b-maths", opt: { rounds: 3 } },
    prob: { name: "Today's topic", what: "8 questions, mostly on your next roadmap topic", mins: 15, test: "b-prob", opt: { n: 8 } },
    seq: { name: "Number sequences", what: "10 of “what comes next?”", mins: 10, test: "b-seq", opt: {} },
    mat: { name: "MAT questions", what: "3 real interview questions", mins: 15, test: "b-mat", opt: { n: 3 } },
    mkt: { name: "Market game", what: "3 games against the clock", mins: 8, test: "b-mkt", opt: {} },
    chain: { name: "Interview chain", what: "4 linked questions, out loud", mins: 10, test: "b-chain", opt: {} },
    code: { name: "Coding", what: "1 Python problem", mins: 10, test: "b-code", opt: {} },
    talk: { name: "Interview answer", what: "1 question, 2 minutes to speak", mins: 10, test: "b-talk", opt: {} }
  };
  if (!MATQ.length) Object.assign(BLOCK.prob, { what: "12 questions, mostly on your next roadmap topic", mins: 20, opt: { n: 12 } });
  const caseNo = () => 0;
  /* The roadmap topic comes first. Then interview questions, a quick warm-up (sums or sequences), and something different each day.
     25 minutes a day keeps the first two, and 75 adds an interview chain or an answer out loud. Sunday is off, and busy weeks are light.
     Saturday is for playing and catching up, and turns into a timed test once the first two stages are done. */
  function planFor(date) {
    const w = fromIso(date).getDay(), f = Focus(date), odd = [1, 3, 5].includes(w), last = odd ? "mkt" : w === 2 ? "talk" : "code", ready = f.done >= 4, ask = MATQ.length ? "mat" : ready && !odd ? "chain" : "", more = ready && ask !== "chain" ? "chain" : "talk";      /* chains mix topics, so they wait for the first four */
    let rows = f.light ? ["prob", "maths"] : f.mins <= 25 ? ["prob", odd ? "maths" : ask || "seq"] : ["prob", ask, odd ? "maths" : "seq", last]; if (f.mins >= 75 && !f.light) rows.splice(2, 0, rows.includes(more) ? "maths" : more); if (w === 6) rows = ["prob", "mkt"]; rows = [...new Set(rows)].filter(Boolean);
    const wk = f.week ? `Week ${f.week} of ${f.of}. ` : "", test = f.kind === "super" ? "superday" : f.kind === "firm" ? ["sig", "numberlogic", "odds", "imcshl"][f.week % 4] : "mock-trading", name = (TESTS.find(t => t.id === test) || {}).name || "";
    if (w === 0) return { kind: "rest", rows, note: `${wk}Sunday is your day off. If you feel like it, the blocks are here anyway.` };
    if (w === 6 && (f.done >= 9 || /firm|super|season/.test(f.kind))) return { kind: "mock", test, rows, short: `${name.toLowerCase().replace(/^sig/, "SIG")}, with the clock on`, note: `${wk}A timed test today, or the usual blocks. Either one counts.` };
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
