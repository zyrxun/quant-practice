/* Puts the modules in js/deep/ into the app: their lessons, questions and parts of practice.
   Each module is one roadmap topic. js/deep/extras.js adds to older topics, and js/deep/existing.js holds their key points. */
window.Deep = (function () {
  "use strict";
  const ALL = window.DEEP || [], MOD = ALL.filter(d => d.id !== "extras"), X = ALL.find(d => d.id === "extras"), NAME = {}, BY = Object.fromEntries(MOD.map(d => [d.id, d]));
  /* where a topic's questions sit under practice by topic */
  const HOME = { infer: "data", regress: "data", linalg: "maths2", calc: "maths2", brownian: "maths2", folio: "maths2" };
  EXTRA.deep = []; FRESH.deep = {};
  ALL.forEach(d => { Object.assign(FRESH.deep, d.fresh); EXTRA.deep.push(...d.fixed); Object.entries(d.types).forEach(([k, v]) => { NAME[k] = v[0]; });
    d.lessons.forEach(l => { LESSONS.push({ k: "trading", ic: d.ic || "prob", group: d === X ? "More for the main topics" : d.n, id: l.id, on: l.types.map(t => "deep:" + t).join(","), t: l.t, sum: l.sum, steps: l.steps, eg: l.eg, rule: l.rule, traps: l.traps, go: ["only-topic", l.types.map(t => "deep:" + t).join(","), "Practise this"] }); }); });
  const was = window.TOPICS;
  window.TOPICS = K => {
    const L = was(K), subs = d => Object.entries(d.types).map(([k, [n, s, pace]], i) => K.ex(`${d.id}${i + 1}`, n, s, "deep", [k], pace)), at = L.findIndex(t => t.id === "prob") + 1;
    const mk = (id, ic, name, s, l) => K.topic(id, "Trading and maths", "consulting", ic, name, s, l.flatMap(subs), { counts: [5, 10, 15, 20], n: 10, calc: true, tests: ["odds", "sig", "janest"] });
    const main = MOD.filter(d => !HOME[d.id]).concat(X ? [X] : []), of = k => MOD.filter(d => HOME[d.id] === k);
    const add = [["prob2", "prob", "Harder probability and puzzles", "Counting, chains, arrivals, densities and games.", main], ["data", "results", "Reading data", "Estimates, luck and regression.", of("data")], ["maths2", "analytics", "Going deeper", "Linear algebra, calculus, Brownian motion and portfolios.", of("maths2")]].filter(x => x[4].length).map(x => mk(...x));
    L.splice(at, 0, ...add); return L.filter(t => t.id !== "stats" || !BY.infer);
  };
  return { MOD, X, NAME, BY };
})();
