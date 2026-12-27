/* Questions for practice by topic that the tests don't have.
   EXTRA holds written ones: EXTRA.stat = [[kind, question, options, position of the right one, working], …] or a whole question object.
   FRESH holds makers with new numbers each time: FRESH.stat[kind] = [r => question, …], where r is Gen.kit.
   Everything is made up. Numbers are worked out in code, and tests/y1.mjs works them out a second way. */
window.EXTRA = {};
window.FRESH = {};
window.XT = (function () {
  "use strict";
  const { commas } = Gen;
  const R = (x, d) => { const p = 10 ** (d || 0); return Math.round((x + (x < 0 ? -1e-9 : 1e-9)) * p) / p; };
  /* a number for reading: commas, a real minus sign, and no more than d decimal places */
  const f = (x, d) => { const v = R(Math.abs(x), d === undefined ? 2 : d), s = String(v).split("."); return (x < 0 && v ? "−" : "") + commas(s[0]) + (s[1] ? "." + s[1] : ""); };
  /* dollars and cents: $4 or $4.50 */
  const m = x => { const v = R(Math.abs(x), 2); return (x < 0 && v ? "−" : "") + "$" + (Number.isInteger(v) ? commas(String(v)) : commas(String(Math.floor(v + 1e-9))) + v.toFixed(2).slice(-3)); };
  const gcd = (a, b) => (b ? gcd(b, a % b) : a), frac = (n, d) => { const g = gcd(n, d); return d / g === 1 ? String(n / g) : `${n / g}/${d / g}`; };
  /* a typed answer */
  const T = (type, q, val, tol, ans, hint, why, more) => Object.assign({ k: "type", type, q, val, tol, ans, hint, why }, more);
  /* options to pick from: the right one, then wrong ones */
  const M = (r, type, q, right, wrong, hint, why, more) => { const o = r.shuffle([right].concat([...new Set(wrong)].filter(x => x !== right).slice(0, 3))); return Object.assign({ k: "mc", type, q, opts: o, a: o.indexOf(right), hint, why }, more); };
  const add = (stat, l) => { EXTRA[stat] = (EXTRA[stat] || []).concat(l); }, make = (stat, o) => { FRESH[stat] = Object.assign(FRESH[stat] || {}, o); };
  return { R, f, m, frac, T, M, add, make };
})();
