/* A small spreadsheet engine: enough of Excel's formulas for the practice tasks and the LBO model.
   Sheet.calc(formula, get) works out a formula. get("B4") returns the value of a cell. */
window.Sheet = (function () {
  "use strict";
  class Err extends Error { constructor(code, say) { super(say || code); this.code = code; } }
  const col = s => [...s].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0), letter = n => { let s = ""; while (n > 0) { s = String.fromCharCode(65 + (n - 1) % 26) + s; n = Math.floor((n - 1) / 26); } return s; };
  const TOKEN = /\s*(?:("(?:[^"]|"")*")|(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)|(\$?[A-Za-z]{1,2}\$?\d+)(?![\w(])|([A-Za-z_][\w.]*)|(<>|<=|>=|[-+*/^&=<>(),:;%{}]))/y;
  function lex(text) {
    const out = []; TOKEN.lastIndex = 0; let at = 0; text = text.replace(/[“”]/g, '"').replace(/[−–]/g, "-").replace(/×/g, "*").replace(/÷/g, "/").trimEnd();
    while (at < text.length) { TOKEN.lastIndex = at; const m = TOKEN.exec(text); if (!m) throw new Err("#ERROR!", `I can't read “${text.slice(at, at + 8)}”`); at = TOKEN.lastIndex; out.push(m[1] !== undefined ? { t: "s", v: m[1].slice(1, -1).replace(/""/g, '"') } : m[2] ? { t: "n", v: +m[2] } : m[3] ? { t: "r", v: m[3].replace(/\$/g, "").toUpperCase() } : m[4] ? { t: "f", v: m[4].toUpperCase() } : { t: "o", v: m[5] }); }
    return out;
  }
  /* values are single things or grids (arrays of rows) */
  const grid = x => (Array.isArray(x) ? x : [[x]]), one = x => (Array.isArray(x) ? x[0][0] : x), flat = x => grid(x).flat();
  const isDate = s => typeof s === "string" && /^\d{4}-\d\d-\d\d$/.test(s), serial = s => Math.round(Date.parse(s + "T00:00:00Z") / 864e5) + 25569;
  const num = x => { x = one(x); if (x === "" || x === null || x === undefined) return 0; if (typeof x === "boolean") return x ? 1 : 0; if (typeof x === "number") return x; if (isDate(x)) return serial(x); const p = /^\s*[$]?(-?[\d,]*\.?\d+)\s*(%?)\s*$/.exec(x); if (!p) throw new Err("#VALUE!", `“${x}” isn't a number`); return parseFloat(p[1].replace(/,/g, "")) / (p[2] ? 100 : 1); };
  const str = x => { x = one(x); return x === null || x === undefined ? "" : typeof x === "boolean" ? (x ? "TRUE" : "FALSE") : typeof x === "number" ? String(Math.round(x * 1e10) / 1e10) : String(x); };
  const nums = args => args.flatMap(a => (Array.isArray(a) ? flat(a).filter(x => typeof x === "number" || isDate(x)).map(num) : [num(a)]));
  const cmp = (a, b) => { const na = typeof a === "number" || isDate(a), nb = typeof b === "number" || isDate(b); if (na && nb) return num(a) - num(b); if (typeof a === "string" && typeof b === "string") return a.toLowerCase() < b.toLowerCase() ? -1 : a.toLowerCase() > b.toLowerCase() ? 1 : 0; if (a === "" || b === "") return (a === b || a === 0 || b === 0) ? 0 : a === "" ? -1 : 1; return typeof a === "number" ? -1 : 1; };
  const each = (a, b, f) => { if (!Array.isArray(a) && !Array.isArray(b)) return f(a, b); const A = grid(a), B = grid(b), r = Math.max(A.length, B.length), c = Math.max(A[0].length, B[0].length); return Array.from({ length: r }, (_, i) => Array.from({ length: c }, (_, j) => f(A[A.length > 1 ? i : 0][A[0].length > 1 ? j : 0], B[B.length > 1 ? i : 0][B[0].length > 1 ? j : 0]))); };
  function test(crit) {
    crit = one(crit); if (typeof crit !== "string") return x => cmp(x, crit) === 0 && x !== "";
    const m = /^(<>|<=|>=|<|>|=)?(.*)$/s.exec(crit), op = m[1] || "="; let v = m[2]; if (v !== "" && !isDate(v) && !isNaN(v)) v = +v; else if (/^\d+(\.\d+)?%$/.test(v)) v = parseFloat(v) / 100;
    if (typeof v === "string" && /[*?]/.test(v)) { const re = new RegExp("^" + v.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$", "i"); return x => re.test(str(x)) === (op !== "<>"); }
    const typed = x => typeof v === "string" && !isDate(v) || typeof x === "number" || isDate(x);
    return { "=": x => typed(x) && cmp(x, v) === 0, "<>": x => cmp(x, v) !== 0, "<": x => typed(x) && x !== "" && cmp(x, v) < 0, ">": x => typed(x) && x !== "" && cmp(x, v) > 0, "<=": x => typed(x) && x !== "" && cmp(x, v) <= 0, ">=": x => typed(x) && x !== "" && cmp(x, v) >= 0 }[op];
  }
  const same = (a, b) => { if (flat(a).length !== flat(b).length) throw new Err("#VALUE!", "The ranges must be the same size"); };
  function mask(pairs, size) { const ok = Array(size).fill(true); for (let i = 0; i + 1 < pairs.length; i += 2) { const c = flat(pairs[i]); if (c.length !== size) throw new Err("#VALUE!", "The ranges must be the same size"); const t = test(pairs[i + 1]); c.forEach((x, k) => { ok[k] = ok[k] && t(x); }); } return ok; }
  const need = (a, n, name) => { if (a.length < n) throw new Err("#N/A", `${name} needs ${n} inputs`); };
  const avg = l => { if (!l.length) throw new Err("#DIV/0!", "There's nothing to average"); return l.reduce((a, b) => a + b, 0) / l.length; };
  const find = (v, list, mode) => { v = one(v); if (!mode) return list.findIndex(x => (typeof v === "string" && /[*?]/.test(v) ? test(v)(x) : cmp(x, v) === 0 && x !== "")); let at = -1; list.forEach((x, i) => { if (x !== "" && (mode > 0 ? cmp(x, v) <= 0 : cmp(x, v) >= 0)) at = i; }); return at; };
  const NA = () => new Err("#N/A", "It wasn't found");
  const F = {
    SUM: a => nums(a).reduce((x, y) => x + y, 0), AVERAGE: a => avg(nums(a)), MIN: a => Math.min(...nums(a)), MAX: a => Math.max(...nums(a)), COUNT: a => nums(a.filter(Array.isArray)).length + a.filter(x => typeof x === "number").length,
    COUNTA: a => a.flatMap(flat).filter(x => x !== "" && x !== null && x !== undefined).length, COUNTBLANK: a => a.flatMap(flat).filter(x => x === "" || x === null || x === undefined).length,
    MEDIAN: a => { const s = nums(a).sort((x, y) => x - y), m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; },
    ROUND: a => { const p = 10 ** num(a[1] || 0), x = num(a[0]); return Math.sign(x) * Math.round(Math.abs(x) * p + 1e-9) / p; }, ROUNDUP: a => { const p = 10 ** num(a[1] || 0), x = num(a[0]); return Math.sign(x) * Math.ceil(Math.abs(x) * p - 1e-9) / p; }, ROUNDDOWN: a => { const p = 10 ** num(a[1] || 0), x = num(a[0]); return Math.sign(x) * Math.floor(Math.abs(x) * p + 1e-9) / p; },
    ABS: a => Math.abs(num(a[0])), INT: a => Math.floor(num(a[0])), MOD: a => { const n = num(a[0]), d = num(a[1]); return n - d * Math.floor(n / d); }, SQRT: a => Math.sqrt(num(a[0])), POWER: a => num(a[0]) ** num(a[1]), EXP: a => Math.exp(num(a[0])), LN: a => Math.log(num(a[0])),
    SUMIF: a => { need(a, 2, "SUMIF"); const s = a[2] || a[0]; same(a[0], s); const m = mask([a[0], a[1]], flat(a[0]).length); return flat(s).reduce((t, x, i) => t + (m[i] && typeof x === "number" ? x : 0), 0); },
    SUMIFS: a => { need(a, 3, "SUMIFS"); const s = flat(a[0]), m = mask(a.slice(1), s.length); return s.reduce((t, x, i) => t + (m[i] && typeof x === "number" ? x : 0), 0); },
    COUNTIF: a => { need(a, 2, "COUNTIF"); return mask(a, flat(a[0]).length).filter(Boolean).length; }, COUNTIFS: a => { need(a, 2, "COUNTIFS"); return mask(a, flat(a[0]).length).filter(Boolean).length; },
    AVERAGEIF: a => { need(a, 2, "AVERAGEIF"); const s = flat(a[2] || a[0]), m = mask([a[0], a[1]], s.length); return avg(s.filter((x, i) => m[i] && typeof x === "number")); }, AVERAGEIFS: a => { const s = flat(a[0]), m = mask(a.slice(1), s.length); return avg(s.filter((x, i) => m[i] && typeof x === "number")); },
    MAXIFS: a => { const s = flat(a[0]), m = mask(a.slice(1), s.length); return Math.max(0, ...s.filter((x, i) => m[i] && typeof x === "number")); }, MINIFS: a => { const s = flat(a[0]), m = mask(a.slice(1), s.length), l = s.filter((x, i) => m[i] && typeof x === "number"); return l.length ? Math.min(...l) : 0; },
    SUMPRODUCT: a => { const g = a.map(flat); g.forEach(x => { if (x.length !== g[0].length) throw new Err("#VALUE!", "The ranges must be the same size"); }); return g[0].reduce((t, _, i) => t + g.reduce((p, x) => p * (typeof x[i] === "number" ? x[i] : typeof x[i] === "boolean" && a.length === 1 ? +x[i] : 0), 1), 0); },
    INDEX: a => { const g = grid(a[0]); let r = num(a[1] === undefined ? 1 : a[1]), c = a[2] === undefined ? 1 : num(a[2]); if (g.length === 1 && a[2] === undefined) { c = r; r = 1; } if (r === 0) return g.map(x => [x[c - 1]]); if (!g[r - 1] || g[r - 1][c - 1] === undefined) throw new Err("#REF!", "That row or column is outside the range"); return g[r - 1][c - 1]; },
    MATCH: a => { need(a, 2, "MATCH"); const i = find(a[0], flat(a[1]), a[2] === undefined ? 1 : num(a[2])); if (i < 0) throw NA(); return i + 1; },
    XLOOKUP: a => { need(a, 3, "XLOOKUP"); same(a[1], a[2]); const i = find(a[0], flat(a[1]), 0); if (i < 0) { if (a[3] !== undefined) return one(a[3]); throw NA(); } return flat(a[2])[i]; },
    VLOOKUP: a => { need(a, 3, "VLOOKUP"); const g = grid(a[1]), c = num(a[2]), i = find(a[0], g.map(r => r[0]), a[3] === undefined || num(a[3]) ? 1 : 0); if (i < 0) throw NA(); if (c < 1 || c > g[0].length) throw new Err("#REF!", "That column is outside the table"); return g[i][c - 1]; },
    HLOOKUP: a => { const g = grid(a[1]), i = find(a[0], g[0], a[3] === undefined || num(a[3]) ? 1 : 0); if (i < 0) throw NA(); return g[num(a[2]) - 1][i]; },
    LARGE: a => { const s = nums([a[0]]).sort((x, y) => y - x), k = num(a[1]); if (k < 1 || k > s.length) throw new Err("#NUM!"); return s[k - 1]; }, SMALL: a => { const s = nums([a[0]]).sort((x, y) => x - y), k = num(a[1]); if (k < 1 || k > s.length) throw new Err("#NUM!"); return s[k - 1]; },
    RANK: a => { const v = num(a[0]), up = a[2] !== undefined && num(a[2]); return nums([a[1]]).filter(x => (up ? x < v : x > v)).length + 1; },
    AND: a => a.flatMap(flat).every(x => !!num(x)), OR: a => a.flatMap(flat).some(x => !!num(x)), NOT: a => !num(a[0]),
    LEFT: a => str(a[0]).slice(0, a[1] === undefined ? 1 : num(a[1])), RIGHT: a => { const s = str(a[0]), n = a[1] === undefined ? 1 : num(a[1]); return n ? s.slice(-n) : ""; }, MID: a => str(a[0]).substr(num(a[1]) - 1, num(a[2])), LEN: a => str(a[0]).length, TRIM: a => str(a[0]).trim().replace(/ +/g, " "), UPPER: a => str(a[0]).toUpperCase(), LOWER: a => str(a[0]).toLowerCase(), PROPER: a => str(a[0]).toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()),
    VALUE: a => num(str(a[0])), CONCAT: a => a.flatMap(flat).map(str).join(""), TEXTJOIN: a => a.slice(2).flatMap(flat).map(str).filter(x => x !== "" || !num(a[1])).join(str(a[0])), SUBSTITUTE: a => str(a[0]).split(str(a[1])).join(str(a[2])),
    FIND: a => { const i = str(a[1]).indexOf(str(a[0]), a[2] === undefined ? 0 : num(a[2]) - 1); if (i < 0) throw new Err("#VALUE!", "That text isn't there"); return i + 1; }, SEARCH: a => { const i = str(a[1]).toLowerCase().indexOf(str(a[0]).toLowerCase()); if (i < 0) throw new Err("#VALUE!", "That text isn't there"); return i + 1; },
    DATE: a => new Date(Date.UTC(num(a[0]), num(a[1]) - 1, num(a[2]))).toISOString().slice(0, 10), YEAR: a => when(a[0]).getUTCFullYear(), MONTH: a => when(a[0]).getUTCMonth() + 1, DAY: a => when(a[0]).getUTCDate(), DATEVALUE: a => num(a[0]), TRUE: () => true, FALSE: () => false,
    "STDEV.S": a => { const l = nums(a), m = avg(l); return Math.sqrt(l.reduce((t, x) => t + (x - m) ** 2, 0) / (l.length - 1)); }, "STDEV.P": a => { const l = nums(a), m = avg(l); return Math.sqrt(l.reduce((t, x) => t + (x - m) ** 2, 0) / l.length); },
    CORREL: a => { const x = nums([a[0]]), y = nums([a[1]]), mx = avg(x), my = avg(y); let p = 0, q = 0, r = 0; x.forEach((v, i) => { p += (v - mx) * (y[i] - my); q += (v - mx) ** 2; r += (y[i] - my) ** 2; }); return p / Math.sqrt(q * r); },
    NPV: a => nums(a.slice(1)).reduce((t, x, i) => t + x / (1 + num(a[0])) ** (i + 1), 0), IRR: a => { const c = nums([a[0]]); if (c.length < 2) throw new Err("#NUM!"); let lo = -0.99, hi = 10; const v = r => c.reduce((t, x, i) => t + x / (1 + r) ** i, 0); if (v(lo) * v(hi) > 0) throw new Err("#NUM!"); for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (v(lo) * v(m) <= 0) hi = m; else lo = m; } return (lo + hi) / 2; }
  };
  const when = x => { x = one(x); return isDate(x) ? new Date(x + "T00:00:00Z") : new Date((num(x) - 25569) * 864e5); };
  Object.assign(F, { CONCATENATE: F.CONCAT, STDEV: F["STDEV.S"], "RANK.EQ": F.RANK });
  const LAZY = {
    IF: (a, ev) => { need(a, 2, "IF"); const c = ev(a[0]); if (Array.isArray(c) && c.length * c[0].length > 1) { const y = ev(a[1]), n = a[2] ? ev(a[2]) : false; return c.map((r, i) => r.map((x, j) => { const p = num(x) ? y : n; return Array.isArray(p) ? p[p.length > 1 ? i : 0][p[0].length > 1 ? j : 0] : p; })); } return num(c) ? ev(a[1]) : a[2] ? ev(a[2]) : false; },
    IFS: (a, ev) => { for (let i = 0; i + 1 < a.length; i += 2) if (num(ev(a[i]))) return ev(a[i + 1]); throw NA(); },
    IFERROR: (a, ev) => { need(a, 2, "IFERROR"); try { const v = ev(a[0]); if (typeof one(v) === "number" && !isFinite(one(v))) throw new Err("#DIV/0!"); return v; } catch (e) { if (!(e instanceof Err) || e.code === "#ERROR!" || e.code === "#NAME?") throw e; return ev(a[1]); } },
    IFNA: (a, ev) => { try { return ev(a[0]); } catch (e) { if (e.code !== "#N/A") throw e; return ev(a[1]); } }
  };
  function parse(tokens) {
    let i = 0; const peek = v => tokens[i] && tokens[i].t === "o" && tokens[i].v === v, eat = v => { if (!peek(v)) throw new Err("#ERROR!", v === ")" ? "A bracket is missing" : `Expected “${v}”`); i++; }, bin = (next, ops) => () => { let l = next(); while (tokens[i] && tokens[i].t === "o" && ops.includes(tokens[i].v)) { const o = tokens[i++].v; l = { o, l, r: next() }; } return l; };
    const atom = () => {
      const t = tokens[i++]; if (!t) throw new Err("#ERROR!", "The formula stops too early");
      if (t.t === "n" || t.t === "s") return { v: t.v };
      if (t.t === "r") { if (peek(":")) { i++; const e = tokens[i++]; if (!e || e.t !== "r") throw new Err("#ERROR!", "A range needs two cells, such as B2:B13"); return { range: [t.v, e.v] }; } return { ref: t.v }; }
      if (t.t === "f") { if (!peek("(")) { if (t.v === "TRUE" || t.v === "FALSE") return { v: t.v === "TRUE" }; throw new Err("#NAME?", `“${t.v}” isn't a function I know. Text needs quotes around it.`); } i++; const a = []; while (!peek(")")) { a.push(tokens[i] && tokens[i].t === "o" && (tokens[i].v === "," || tokens[i].v === ";") ? { v: "" } : expr()); if (peek(",") || peek(";")) i++; else if (!peek(")")) throw new Err("#ERROR!", "A comma or a bracket is missing"); } i++; return { f: t.v, a }; }
      if (t.v === "(") { const e = expr(); eat(")"); return e; }
      throw new Err("#ERROR!", `“${t.v}” is in an odd place`);
    };
    const post = () => { let e = atom(); while (peek("%")) { i++; e = { o: "/", l: e, r: { v: 100 } }; } return e; };
    const unary = () => { if (peek("-")) { i++; return { neg: unary() }; } if (peek("+")) { i++; return unary(); } return post(); };
    const pow = bin(unary, ["^"]), mul = bin(pow, ["*", "/"]), add = bin(mul, ["+", "-"]), cat = bin(add, ["&"]), expr = bin(cat, ["=", "<>", "<", ">", "<=", ">="]);
    const e = expr(); if (i < tokens.length) throw new Err("#ERROR!", `“${tokens[i].v}” is in an odd place`); return e;
  }
  const split = ref => { const m = /^([A-Z]+)(\d+)$/.exec(ref); return [col(m[1]), +m[2]]; };
  const OP = { "+": (a, b) => num(a) + num(b), "-": (a, b) => num(a) - num(b), "*": (a, b) => num(a) * num(b), "/": (a, b) => { const d = num(b); if (d === 0) throw new Err("#DIV/0!", "You can't divide by zero or an empty cell"); return num(a) / d; }, "^": (a, b) => num(a) ** num(b), "&": (a, b) => str(a) + str(b), "=": (a, b) => cmp(a, b) === 0, "<>": (a, b) => cmp(a, b) !== 0, "<": (a, b) => cmp(a, b) < 0, ">": (a, b) => cmp(a, b) > 0, "<=": (a, b) => cmp(a, b) <= 0, ">=": (a, b) => cmp(a, b) >= 0 };
  function evaluate(n, get) {
    const ev = x => evaluate(x, get);
    if ("v" in n) return n.v; if (n.ref) return get(n.ref);
    if (n.range) { const [a, b] = n.range.map(split), c0 = Math.min(a[0], b[0]), c1 = Math.max(a[0], b[0]), r0 = Math.min(a[1], b[1]), r1 = Math.max(a[1], b[1]); if ((c1 - c0 + 1) * (r1 - r0 + 1) > 5000) throw new Err("#REF!", "That range is too big"); return Array.from({ length: r1 - r0 + 1 }, (_, i) => Array.from({ length: c1 - c0 + 1 }, (_, j) => get(letter(c0 + j) + (r0 + i)))); }
    if (n.neg) return each(ev(n.neg), 0, a => -num(a));
    if (n.o) return each(ev(n.l), ev(n.r), OP[n.o]);
    if (LAZY[n.f]) return LAZY[n.f](n.a, ev);
    if (!Object.prototype.hasOwnProperty.call(F, n.f)) throw new Err("#NAME?", `“${n.f}” isn't a function this sheet has`);
    return F[n.f](n.a.map(ev));
  }
  function calc(text, get) {
    const s = String(text).trim(); if (!s) return { v: "" };
    if (s[0] !== "=") { try { return { v: num(s) }; } catch (e) { return { v: s }; } }
    try { let v = one(evaluate(parse(lex(s.slice(1))), get)); if (v === undefined || v === null) v = ""; if (typeof v === "number" && !isFinite(v)) throw new Err("#NUM!", "The answer isn't a normal number"); return { v }; }
    catch (e) { if (e instanceof Err) return { err: e.code, say: e.message === e.code ? "" : e.message }; if (e instanceof RangeError) return { err: "#REF!", say: "The formula points back at itself" }; throw e; }
  }
  /* a whole sheet of formulas: cells is {A1: "text or =formula"} */
  function book(cells) {
    const done = {}, busy = new Set();
    const get = ref => { if (ref in done) return done[ref]; if (busy.has(ref)) throw new Err("#REF!", "The formula points back at itself"); busy.add(ref); const c = cells[ref]; const r = calc(c === undefined || c === null ? "" : c, get); busy.delete(ref); if (r.err) throw new Err(r.err, `${ref} has an error`); return (done[ref] = r.v); };
    return ref => { const c = cells[ref]; if (c === undefined || c === "") return { v: "" }; busy.clear(); busy.add(ref); const r = calc(c, get); busy.clear(); return r; };
  }
  /* move a formula across, the way Excel does when you fill right */
  const shift = (formula, dc, dr) => String(formula).replace(/"[^"]*"|(\$?)([A-Za-z]{1,2})(\$?)(\d+)(?![\w(])/g, (m, a, c, b, r) => (c === undefined ? m : (a || "") + (a ? c.toUpperCase() : letter(Math.max(1, col(c.toUpperCase()) + dc))) + (b || "") + (b ? r : Math.max(1, +r + (dr || 0)))));
  return { calc, book, shift, letter, col, serial, isDate };
})();
