/* Question makers. Every maker returns plain data, so a set can be saved and reopened.
   Mental maths, numerical reasoning, probability and number sequences. */
(function (root) {
  "use strict";

  /* ---------- helpers ---------- */
  function rngFrom(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function kit(rng) {
    const int = (a, b) => a + Math.floor(rng() * (b - a + 1));
    const pick = arr => arr[int(0, arr.length - 1)];
    const shuffle = arr => {
      const x = arr.slice();
      for (let i = x.length - 1; i > 0; i--) { const j = int(0, i); [x[i], x[j]] = [x[j], x[i]]; }
      return x;
    };
    /* pick n different items, more often the ones with a bigger weight */
    const weighted = (arr, n, w) => {
      const pool = arr.slice(), out = [];
      while (out.length < n && pool.length) {
        const ws = pool.map(x => Math.max(0.05, w(x)));
        let r = rng() * ws.reduce((a, b) => a + b, 0), i = 0;
        while (i < pool.length - 1 && (r -= ws[i]) > 0) i++;
        out.push(pool.splice(i, 1)[0]);
      }
      return out;
    };
    return { sample: (l, n) => shuffle(l).slice(0, n), int, pick, shuffle, weighted, rng };
  }
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  const clean = x => Math.round(x * 1e9) / 1e9;
  const commas = x => {
    const [i, d] = String(x).split(".");
    return i.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (d ? "." + d : "");
  };
  const fix = (x, d) => commas((Math.round((Math.abs(x) + 1e-9) * 10 ** d) / 10 ** d * (x < 0 ? -1 : 1)).toFixed(d));
  const frac = (n, d) => { const g = gcd(n, d); n /= g; d /= g; return d === 1 ? commas(n) : `${commas(n)}/${commas(d)}`; };
  const dec = x => String(Math.round(x * 1e4) / 1e4);
  const fracDec = (n, d) => {
    const f = frac(n, d).replace("-", "−"), x = n / d;
    if (Number.isInteger(x)) return f;
    return `${f} ${Math.abs(x - Math.round(x * 1e4) / 1e4) < 1e-9 ? "=" : "≈"} ${dec(x).replace("-", "−")}`;
  };
  const choose = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); };
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

  /* Turns what the person typed into a number: 5/12, 0.42, 42%, $1,200, -3 */
  function parseAnswer(text) {
    let s = String(text).trim().replace(/[−–]/g, "-").replace(/[$,\s]/g, "");
    if (!s) return NaN;
    let pct = false;
    if (s.endsWith("%")) { pct = true; s = s.slice(0, -1); }
    const m = s.match(/^(-?\d*\.?\d+)(?:\/(-?\d*\.?\d+))?$/);
    if (!m) return NaN;
    let v = parseFloat(m[1]);
    if (m[2] !== undefined) v = v / parseFloat(m[2]);
    return pct ? v / 100 : v;
  }
  function isRight(q, text) {
    const v = parseAnswer(text);
    if (!Number.isFinite(v)) return false;
    const tol = q.exact ? 1e-6 : Math.max(0.0015, Math.abs(q.val) * 0.004);
    return Math.abs(v - q.val) <= tol;
  }

  /* A small calculator: + - * / ^ ( ) and % (as "divide by 100") */
  function calc(text) {
    const s = String(text).replace(/[,\s$]/g, "").replace(/×/g, "*").replace(/÷/g, "/").replace(/[−–]/g, "-");
    let i = 0;
    const fail = () => { throw new Error("bad sum"); };
    function num() {
      if (s[i] === "(") { i++; const v = add(); if (s[i] !== ")") fail(); i++; return post(v); }
      if (s[i] === "-") { i++; return -pow(); }
      if (s[i] === "+") { i++; return pow(); }
      const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i)); if (!m) fail();
      i += m[0].length; return post(parseFloat(m[0]));
    }
    function post(v) { while (s[i] === "%") { v /= 100; i++; } return v; }
    function pow() { const b = num(); if (s[i] === "^") { i++; return Math.pow(b, pow()); } return b; }
    function mul() { let v = pow(); while (s[i] === "*" || s[i] === "/") { const o = s[i++], w = pow(); v = o === "*" ? v * w : v / w; } return v; }
    function add() { let v = mul(); while (s[i] === "+" || s[i] === "-") { const o = s[i++], w = mul(); v = o === "+" ? v + w : v - w; } return v; }
    if (!s) return null;
    try { const v = add(); return i === s.length && Number.isFinite(v) ? v : null; } catch (e) { return null; }
  }

  /* ---------- mental maths ---------- */
  const OPS = { add: "Adding", sub: "Subtracting", mul: "Multiplying", div: "Dividing", dec: "Decimals", pct: "Percentages", frc: "Fractions" };
  /* only: one kind of sum, for practice by topic */
  function sprintQ(rng, level, only) {
    const { int, pick } = kit(rng);
    if (level === "hard" || /^(dec|pct|frc)$/.test(only)) {
      const op = only || pick(["dec", "dec", "pct", "frc", "mul", "div", "add", "sub"]);
      if (op === "dec") {
        const a = int(11, 99), b = int(11, 99);
        if (rng() < 0.5) return { op, q: `${dec(a / 10)} + ${dec(b / 10)}`, a: clean((a + b) / 10) };
        const x = int(2, 9), y = int(11, 89);
        return { op, q: `${x} × ${dec(y / 10)}`, a: clean(x * y / 10) };
      }
      if (op === "pct") { const p = pick([5, 10, 15, 20, 25, 30, 40, 60, 75]), b = int(2, 30) * 20; return { op, q: `${p}% of ${b}`, a: clean(p * b / 100) }; }
      if (op === "frc") { const d = pick([3, 4, 5, 6, 8]), n = int(2, d - 1), k = int(3, 25); return { op, q: `${n}/${d} of ${d * k}`, a: n * k }; }
      if (op === "mul") { const a = int(11, 29), b = int(11, 29); return { op, q: `${a} × ${b}`, a: a * b }; }
      if (op === "div") { const a = int(6, 19), b = int(11, 60); return { op, q: `${a * b} ÷ ${a}`, a: b }; }
      const a = int(120, 980), b = int(120, 980);
      if (op === "add") return { op, q: `${a} + ${b}`, a: a + b };
      return a === b ? sprintQ(rng, level, only) : { op, q: `${Math.max(a, b)} − ${Math.min(a, b)}`, a: Math.abs(a - b) };
    }
    const op = only || pick(["add", "sub", "mul", "div"]);
    if (op === "add") { const a = int(2, 100), b = int(2, 100); return { op, q: `${a} + ${b}`, a: a + b }; }
    if (op === "sub") { const a = int(2, 100), b = int(2, 100); return { op, q: `${a + b} − ${a}`, a: b }; }
    const x = int(2, 12), y = int(2, 100);
    if (op === "mul") return rng() < 0.5 ? { op, q: `${x} × ${y}`, a: x * y } : { op, q: `${y} × ${x}`, a: x * y };
    return { op, q: `${x * y} ÷ ${x}`, a: y };
  }

  /* 80 quick sums, four options each, as in trading firm tests */
  function tradeMath(rng, n) {
    const { int, pick, shuffle } = kit(rng);
    const out = [];
    while (out.length < n) {
      const kind = pick(["add", "sub", "mul", "div", "dec", "dec", "pct", "frc", "gap"]);
      let q, a, step = 1;
      if (kind === "gap") {
        const x = int(3, 19), y = int(4, 29);
        if (rng() < 0.3) { const u = int(12, 66), v = int(11, 49); if (u * v % 10 === 0) continue; q = `${u} × ? = ${dec(u * v / 10)}`; a = clean(v / 10); }
        else if (rng() < 0.5) { q = `${x} × ? = ${x * y}`; a = y; } else { const t = int(60, 400), u = int(21, 59); q = `? − ${u} = ${t}`; a = t + u; }
      } else if (kind === "frc" && rng() < 0.35) {
        const d1 = pick([4, 8]), d2 = pick([2, 4, 8]), n1 = pick([1, 3, 5, 7].filter(n => n < d1)), n2 = pick([1, 3, 5, 7].filter(n => n < d2)); if (d1 === d2 && n1 === n2) continue;
        q = `${n1}/${d1} + ${n2}/${d2}`; a = n1 / d1 + n2 / d2; step = 0.125;
      } else {
        const s = sprintQ(rng, "hard");
        if (s.op !== kind) continue;
        q = s.q; a = s.a;
      }
      const places = (String(a).split(".")[1] || "").length;
      if (step === 1) step = 10 ** -places;
      const near = step === 0.125 ? [a + step, a - step, a + 2 * step, a - 2 * step, a + 4 * step] : [a + step, a - step, a + 10 * step, a - 10 * step, a + 2 * step, a - 2 * step, a * 10, a / 10];
      const cands = shuffle(near.map(clean))
        .filter(x => x > 0 && x !== a && (String(x).split(".")[1] || "").length <= Math.max(places + 1, step === 0.125 ? 3 : 0));
      const vals = [a]; for (const c of cands) if (!vals.includes(c) && vals.length < 4) vals.push(c);
      while (vals.length < 4) vals.push(clean(a + step * (vals.length + 3)));
      const opts = shuffle(vals);
      out.push({ k: "mc", type: "m:" + kind, q, opts: opts.map(String), a: opts.indexOf(a), why: q.includes("?") ? `${q.replace("?", a)}.` : `${q} = ${a}.` });
    }
    return out;
  }

  /* ---------- numerical reasoning ---------- */
  const NUM = {
    change: "Percentage change", margin: "Profit margin", best: "Pick the best after a calculation", perhead: "Per-person figures",
    forecast: "Growth forecast", points: "Percentage points", share: "Share of a total", ratio: "Ratios", net: "Return after fees",
    units: "$bn to $m", weighted: "Weighted average", fx: "Currency conversion", cross: "Cross rates", breakeven: "Break-even", whatif: "What-if profit", people: "Percent of a group"
  };
  function options(r, right, wrongs, fmt, count) {
    const seen = [fmt(right)], vals = [right];
    const tryAdd = w => {
      if (!Number.isFinite(w) || vals.length >= (count || 5)) return;
      if ((right > 0 && w <= 0) || (right < 0 && w >= 0)) return;
      if (vals.some(v => Math.abs(w - v) < Math.abs(right) * 0.012)) return;
      const s = fmt(w); if (seen.includes(s)) return;
      seen.push(s); vals.push(w);
    };
    r.shuffle(wrongs).forEach(tryAdd);
    r.shuffle([0.08, -0.08, 0.15, -0.15, 0.24, -0.24, 0.35, -0.35, 0.5]).forEach(s => tryAdd(right * (1 + s)));
    const order = vals.map((v, i) => i).sort((a, b) => vals[a] - vals[b]);
    return { opts: order.map(i => seen[i]), a: order.indexOf(0) };
  }
  const p1 = x => fix(x, 1) + "%";
  const m1 = x => "$" + fix(x, 1) + "m";

  function setCompany(r) {
    const name = r.pick(["Harlow Foods", "Kea Logistics", "Tidewater Energy", "Northgate Retail", "Pohutukawa Health", "Lintel Software"]);
    const y0 = 2022, years = [0, 1, 2, 3].map(i => String(y0 + i));
    let rev = r.int(220, 780); const R = [], C = [], S = [];
    let staff = r.int(60, 420) * 10;
    for (let i = 0; i < 4; i++) {
      R.push(rev); C.push(Math.round(rev * r.int(70, 93) / 100)); S.push(staff);
      rev = Math.round(rev * (1 + r.pick([-11, -7, -4, 5, 8, 12, 15, 19]) / 100));
      staff = Math.max(200, Math.round(staff * (1 + r.int(-6, 11) / 100) / 10) * 10);
    }
    const ex = { kind: "table", title: `${name}: yearly results`, cols: ["Year", "Revenue ($m)", "Costs ($m)", "Staff"], rows: years.map((y, i) => [y, commas(R[i]), commas(C[i]), commas(S[i])]) };
    const make = {
      change() {
        const i = r.int(0, 2), j = r.int(i + 1, 3), v = (R[j] / R[i] - 1) * 100;
        const up = v >= 0, a = Math.abs(v);
        if (a < 1.5) return null;
        return q("change", `By what percentage did revenue ${up ? "rise" : "fall"} from ${years[i]} to ${years[j]}?`,
          options(r, a, [Math.abs(R[j] - R[i]) / R[j] * 100, a / 2, a * 10 > 100 ? a + 10 : a * 10, a + 10, Math.abs(C[j] / C[i] - 1) * 100], p1),
          [`Change = ${R[j]} − ${R[i]} = ${R[j] - R[i]}.`, `Divide by the starting year: ${Math.abs(R[j] - R[i])} ÷ ${R[i]} = ${p1(a)}.`, `Trap: dividing by the ${years[j]} figure instead of ${years[i]}.`]);
      },
      margin() {
        const i = r.int(0, 3), pr = R[i] - C[i], v = pr / R[i] * 100;
        return q("margin", `What was the profit margin in ${years[i]}? (Profit as a percentage of revenue.)`,
          options(r, v, [pr / C[i] * 100, C[i] / R[i] * 100, v / 2, v + 5], p1),
          [`Profit = ${R[i]} − ${C[i]} = ${pr}.`, `Margin = ${pr} ÷ ${R[i]} = ${p1(v)}.`, "Trap: dividing by costs instead of revenue."]);
      },
      best() {
        const pr = R.map((x, i) => x - C[i]), max = Math.max(...pr), i = pr.indexOf(max);
        const sorted = pr.slice().sort((a, b) => b - a);
        if (sorted[0] - sorted[1] < 2) return null;
        return q("best", "In which year was profit in dollars highest?", { opts: years, a: i },
          [`Work out revenue minus costs for every year: ${years.map((y, k) => `${y}: ${pr[k]}`).join(", ")}.`, `${years[i]} is highest at $${max}m. Don't stop at the year with the biggest revenue.`]);
      },
      perhead() {
        const i = r.int(0, 3), v = R[i] * 1000 / S[i];
        return q("perhead", `What was revenue per staff member in ${years[i]}?`,
          options(r, v, [v * 10, v / 10, C[i] * 1000 / S[i], (R[i] - C[i]) * 1000 / S[i]], x => "$" + fix(x, 0) + ",000"),
          [`Revenue is $${R[i]}m, which is $${commas(R[i] * 1000)},000.`, `Divide by ${commas(S[i])} staff: about $${fix(v, 0)},000 each.`, "Check the size: tens or hundreds of thousands per person makes sense."]);
      },
      forecast() {
        const g = r.pick([4, 5, 6, 8, 10]), n = r.pick([2, 3]), v = R[3] * (1 + g / 100) ** n;
        return q("forecast", `Revenue grows ${g}% a year after ${years[3]}. What is it in ${y0 + 3 + n}?`,
          options(r, v, [R[3] * (1 + g * n / 100), R[3] * (1 + g / 100), R[3] * (1 + g / 100) ** (n + 1)], m1),
          [`Growth builds on itself, so multiply each year: ${R[3]} × ${dec(1 + g / 100)}${n > 1 ? `^${n}` : ""} = ${m1(v)}.`, `Trap: adding ${g}% × ${n} = ${g * n}% in one go gives ${m1(R[3] * (1 + g * n / 100))}.`]);
      },
      points() {
        const i = r.int(0, 2), j = i + 1, a = (R[i] - C[i]) / R[i] * 100, b = (R[j] - C[j]) / R[j] * 100, d = Math.abs(b - a);
        if (d < 1) return null;
        const pp = x => fix(x, 1) + " points";
        return q("points", `By how many percentage points did the profit margin change from ${years[i]} to ${years[j]}?`,
          options(r, d, [d / a * 100, d * 2, d + 5, Math.abs(R[j] / R[i] - 1) * 100], pp),
          [`${years[i]} margin = ${R[i] - C[i]} ÷ ${R[i]} = ${p1(a)}. ${years[j]} margin = ${R[j] - C[j]} ÷ ${R[j]} = ${p1(b)}.`, `Percentage points is a plain subtraction: ${pp(d)}.`, `Trap: ${p1(d / a * 100)} is the percentage change in the margin, which is a different question.`]);
      }
    };
    return { ex, make };
  }
  const q = (type, text, o, why) => ({ k: "mc", type, q: text, opts: o.opts, a: o.a, why: why.join("\n") });

  function setRegions(r) {
    const what = r.pick([["Laptop sales by region", "000 units"], ["Ticket sales by city", "000 tickets"], ["Online orders by region", "000 orders"]]);
    const names = r.shuffle(["Auckland", "Melbourne", "Sydney", "Singapore", "Perth", "Brisbane"]).slice(0, 5);
    const A = names.map(() => r.int(18, 96)), B = A.map(x => Math.max(10, Math.round(x * (1 + r.int(-22, 48) / 100))));
    const ta = A.reduce((x, y) => x + y, 0), tb = B.reduce((x, y) => x + y, 0), ys = ["2024", "2025"];
    const ex = { kind: "bars", title: what[0], unit: what[1], series: ys, rows: names.map((n, i) => [n, A[i], B[i]]) };
    const make = {
      share() {
        const i = r.int(0, 4), late = r.rng() < 0.6, x = late ? B[i] : A[i], t = late ? tb : ta, v = x / t * 100;
        return q("share", `What share of all ${ys[+late]} sales came from ${names[i]}?`,
          options(r, v, [x / (late ? ta : tb) * 100, x / (t - x) * 100, 100 / 5, v + 4], p1),
          [`Total for ${ys[+late]} = ${(late ? B : A).join(" + ")} = ${t}.`, `${names[i]}: ${x} ÷ ${t} = ${p1(v)}.`]);
      },
      best() {
        const g = A.map((x, i) => B[i] / x - 1), s = g.slice().sort((a, b) => b - a), i = g.indexOf(s[0]);
        if (s[0] - s[1] < 0.015) return null;
        return q("best", "Which place had the fastest percentage growth from 2024 to 2025?", { opts: names, a: i },
          [`Growth = 2025 ÷ 2024 − 1. ${names.map((n, k) => `${n} ${fix(g[k] * 100, 0)}%`).join(", ")}.`, `${names[i]} wins. The biggest jump in units isn't always the biggest in percent.`]);
      },
      points() {
        const i = r.int(0, 4), a = A[i] / ta * 100, b = B[i] / tb * 100, d = Math.abs(b - a);
        if (d < 0.6) return null;
        const pp = x => fix(x, 1) + " points";
        return q("points", `By how many percentage points did ${names[i]}'s share of total sales change?`,
          options(r, d, [Math.abs(B[i] / A[i] - 1) * 100, d / a * 100, d * 2, d + 1.5], pp),
          [`2024 share: ${A[i]} ÷ ${ta} = ${p1(a)}. 2025 share: ${B[i]} ÷ ${tb} = ${p1(b)}.`, `Subtract the shares: ${pp(d)}.`]);
      },
      change() {
        const v = (tb / ta - 1) * 100, a = Math.abs(v);
        if (a < 1.5) return null;
        const avg = Math.abs(A.reduce((s, x, i) => s + (B[i] / x - 1), 0) / 5 * 100);
        return q("change", `By what percentage did total sales ${v > 0 ? "rise" : "fall"} from 2024 to 2025?`,
          options(r, a, [avg, Math.abs(tb - ta) / tb * 100, a * 2, a + 5], p1),
          [`Totals: ${ta} in 2024 and ${tb} in 2025.`, `(${tb} − ${ta}) ÷ ${ta} = ${v > 0 ? "" : "−"}${p1(a)}.`, "Trap: averaging the five growth rates. Add up first, then compare."]);
      },
      ratio() {
        const [i, j] = r.shuffle([0, 1, 2, 3, 4]).slice(0, 2), hi = B[i] >= B[j] ? i : j, lo = hi === i ? j : i, v = B[hi] / B[lo];
        if (v < 1.1) return null;
        const f = x => fix(x, 2) + " times";
        return q("ratio", `In 2025, ${names[hi]} sold how many times as much as ${names[lo]}?`,
          options(r, v, [A[hi] / A[lo] > 1 ? A[hi] / A[lo] : v + 0.3, v - 1, v + 1, B[lo] / B[hi]], f),
          [`${B[hi]} ÷ ${B[lo]} = ${f(v)}.`, `Check you read the 2025 bars, not the 2024 ones.`]);
      }
    };
    return { ex, make };
  }

  function setFunds(r) {
    const names = r.shuffle(["Alpine", "Breaker", "Cascade", "Delta", "Everest", "Foreshore"]).slice(0, 4);
    const F = names.map(n => ({ n, aum: r.int(5, 92) / 10, g: r.int(42, 128) / 10, f: r.pick([0.25, 0.4, 0.65, 0.75, 0.9, 1.1, 1.35, 1.6, 1.95]) }));
    const ex = { kind: "table", title: "Four funds last year", cols: ["Fund", "Size ($bn)", "Return before fees", "Fee"], rows: F.map(x => [x.n, x.aum.toFixed(1), x.g.toFixed(1) + "%", x.f.toFixed(2) + "%"]) };
    const make = {
      net() {
        const x = r.pick(F), v = x.aum * 1000 * (x.g - x.f) / 100;
        return q("net", `How much did the ${x.n} fund earn for its investors after fees?`,
          options(r, v, [x.aum * 10 * x.g, v * 10, v / 10, x.aum * 10 * (x.g + x.f)], m1),
          [`Return after fees = ${x.g.toFixed(1)}% − ${x.f.toFixed(2)}% = ${fix(x.g - x.f, 2)}%.`, `$${x.aum.toFixed(1)}bn is $${commas(Math.round(x.aum * 1000))}m, so ${commas(Math.round(x.aum * 1000))} × ${fix(x.g - x.f, 2)}% = ${m1(v)}.`, `Trap: using ${x.g.toFixed(1)}% and forgetting the fee gives ${m1(x.aum * 10 * x.g)}.`]);
      },
      units() {
        const x = r.pick(F), v = x.aum * 1000 * x.f / 100;
        return q("units", `How much did the ${x.n} fund charge in fees, in $ millions?`,
          options(r, v, [v * 10, v / 10, v * 100, v * 1.5], x2 => "$" + fix(x2, 2) + "m"),
          [`$${x.aum.toFixed(1)}bn = $${commas(Math.round(x.aum * 1000))}m.`, `1% of that is $${fix(x.aum * 10, 1)}m. ${x.f.toFixed(2)}% is $${fix(v, 2)}m.`, "Finding 1% first stops the decimal point slipping."]);
      },
      best() {
        const n = F.map(x => clean(x.g - x.f)), s = n.slice().sort((a, b) => b - a), i = n.indexOf(s[0]);
        if (s[0] - s[1] < 0.05) return null;
        return q("best", "Which fund had the highest return after fees?", { opts: names, a: i },
          [`Take the fee off each one: ${F.map((x, k) => `${x.n} ${fix(n[k], 2)}%`).join(", ")}.`, `${names[i]} is highest. Use both columns, not just the return column.`]);
      },
      weighted() {
        const [a, b] = r.shuffle(F).slice(0, 2), v = (a.aum * a.g + b.aum * b.g) / (a.aum + b.aum), s = (a.g + b.g) / 2;
        if (Math.abs(v - s) < 0.25) return null;
        const p2 = x => fix(x, 2) + "%";
        return q("weighted", `The ${a.n} and ${b.n} funds merge. What was their combined return before fees?`,
          options(r, v, [s, (a.aum * b.g + b.aum * a.g) / (a.aum + b.aum), a.g + b.g], p2),
          [`Bigger funds count for more: (${a.aum.toFixed(1)} × ${a.g.toFixed(1)}% + ${b.aum.toFixed(1)} × ${b.g.toFixed(1)}%) ÷ ${fix(a.aum + b.aum, 1)} = ${p2(v)}.`, `Trap: the plain average of the two returns, ${p2(s)}.`]);
      }
    };
    return { ex, make };
  }

  function setFx(r) {
    const base = { AUD: 0.91, USD: 0.59, SGD: 0.77, EUR: 0.51, GBP: 0.44 };
    const cur = r.shuffle(Object.keys(base)).slice(0, 4), rate = {};
    cur.forEach(c => { rate[c] = Math.round(base[c] * (1 + r.int(-40, 40) / 1000) * 1e4) / 1e4; });
    const ex = { kind: "table", title: "What 1 New Zealand dollar buys (example rates)", cols: ["Currency", "Per NZ$1"], rows: cur.map(c => [c, rate[c].toFixed(4)]) };
    const money = (c, x) => `${c} ${fix(x, 0)}`;
    const make = {
      fx() {
        const c = r.pick(cur), amt = r.int(12, 95) * 100;
        if (r.rng() < 0.5) {
          const v = amt * rate[c];
          return q("fx", `You change NZ$${commas(amt)} into ${c}. How much do you get?`, options(r, v, [amt / rate[c], v * 10, v * 1.1], x => money(c, x)),
            [`Each NZ$1 buys ${rate[c].toFixed(4)}, so multiply: ${commas(amt)} × ${rate[c].toFixed(4)} = ${money(c, v)}.`]);
        }
        const v = amt / rate[c];
        return q("fx", `How many New Zealand dollars does it take to buy ${c} ${commas(amt)}?`, options(r, v, [amt * rate[c], v / 10, v * 1.1], x => money("NZ$", x).replace("NZ$ ", "NZ$")),
          [`Each NZ$1 only buys ${rate[c].toFixed(4)}, so you need more NZD than ${c}: divide.`, `${commas(amt)} ÷ ${rate[c].toFixed(4)} = NZ$${fix(v, 0)}.`]);
      },
      cross() {
        const [a, b] = r.shuffle(cur).slice(0, 2), amt = r.int(10, 80) * 100, v = amt / rate[a] * rate[b];
        return q("cross", `You change ${a} ${commas(amt)} into ${b} at these rates. How much do you get?`,
          options(r, v, [amt * rate[a] / rate[b], amt * rate[a] * rate[b], amt * rate[b], amt / rate[a]], x => money(b, x)),
          [`Go through NZD. ${commas(amt)} ÷ ${rate[a].toFixed(4)} = NZ$${fix(amt / rate[a], 0)}.`, `Then × ${rate[b].toFixed(4)} = ${money(b, v)}.`]);
      },
      net() {
        const c = r.pick(cur), amt = r.int(20, 95) * 100, fee = r.pick([0.5, 1.2, 1.5, 2.5, 3]), v = amt * (1 - fee / 100) * rate[c];
        return q("net", `A bank takes a ${fee}% fee first, then converts NZ$${commas(amt)} into ${c}. How much do you get?`,
          options(r, v, [amt * rate[c], amt * (1 + fee / 100) * rate[c], amt * (1 - fee / 100) / rate[c]], x => money(c, x)),
          [`After the fee: ${commas(amt)} × ${dec(1 - fee / 100)} = NZ$${fix(amt * (1 - fee / 100), 2)}.`, `× ${rate[c].toFixed(4)} = ${money(c, v)}.`]);
      }
    };
    return { ex, make };
  }

  function setProducts(r) {
    const names = r.shuffle(["Desk lamp", "Backpack", "Kettle", "Headset", "Water bottle"]).slice(0, 3);
    const P = names.map(n => {
      const vc = r.int(8, 40), c = r.int(6, 30), be = r.int(8, 40) * 100;
      return { n, price: vc + c, vc, fixed: c * be, be, units: Math.round(be * r.int(115, 210) / 100 / 100) * 100 };
    });
    const ex = { kind: "table", title: "Three products", cols: ["Product", "Price", "Cost per unit", "Fixed costs", "Units sold"], rows: P.map(x => [x.n, "$" + x.price, "$" + x.vc, "$" + commas(x.fixed), commas(x.units)]) };
    const d0 = x => (x < 0 ? "−$" : "$") + fix(Math.abs(x), 0);
    const make = {
      breakeven() {
        const x = r.pick(P);
        return q("breakeven", `How many units of the ${x.n.toLowerCase()} must sell to break even?`,
          options(r, x.be, [Math.round(x.fixed / x.price), Math.round(x.fixed / x.vc), x.be * 2, x.units], y => fix(y, 0)),
          [`Each unit adds $${x.price} − $${x.vc} = $${x.price - x.vc} towards fixed costs.`, `$${commas(x.fixed)} ÷ $${x.price - x.vc} = ${commas(x.be)} units.`, "Trap: dividing by the full price."]);
      },
      best() {
        const pr = P.map(x => x.units * (x.price - x.vc) - x.fixed), s = pr.slice().sort((a, b) => b - a), i = pr.indexOf(s[0]);
        if (s[0] - s[1] < Math.abs(s[0]) * 0.04) return null;
        return q("best", "Which product made the most profit?", { opts: names, a: i },
          [`Profit = units × (price − cost) − fixed costs. ${P.map((x, k) => `${x.n}: ${d0(pr[k])}`).join(", ")}.`]);
      },
      whatif() {
        const x = r.pick(P), cut = r.pick([1, 2, 3]), up = r.pick([10, 15, 20, 25]);
        const v = x.units * (1 + up / 100) * (x.price - cut - x.vc) - x.fixed;
        if (v < 2000) return null;
        return q("whatif", `The ${x.n.toLowerCase()} price drops by $${cut} and units sold rise ${up}%. What is the new profit?`,
          options(r, v, [x.units * (x.price - cut - x.vc) - x.fixed, x.units * (1 + up / 100) * (x.price - x.vc) - x.fixed, x.units * (1 + up / 100) * (x.price - cut - x.vc)], d0),
          [`New units: ${commas(x.units)} × ${dec(1 + up / 100)} = ${commas(clean(x.units * (1 + up / 100)))}. New gain per unit: $${x.price - cut - x.vc}.`, `Profit = ${commas(clean(x.units * (1 + up / 100)))} × $${x.price - cut - x.vc} − $${commas(x.fixed)} = ${d0(v)}.`]);
      },
      margin() {
        const x = r.pick(P), rev = x.units * x.price, pr = x.units * (x.price - x.vc) - x.fixed, v = pr / rev * 100;
        if (v < 2) return null;
        return q("margin", `What was the ${x.n.toLowerCase()}'s profit as a percentage of its revenue?`,
          options(r, v, [(x.price - x.vc) / x.price * 100, pr / (rev - pr) * 100, v + 6, v / 2], p1),
          [`Revenue = ${commas(x.units)} × $${x.price} = $${commas(rev)}. Profit = ${commas(x.units)} × $${x.price - x.vc} − $${commas(x.fixed)} = $${commas(pr)}.`, `${commas(pr)} ÷ ${commas(rev)} = ${p1(v)}.`, `Trap: leaving out fixed costs gives ${p1((x.price - x.vc) / x.price * 100)}.`]);
      }
    };
    return { ex, make };
  }

  function setSurvey(r) {
    const apps = r.pick([["Bus", "Train", "Bike"], ["Email", "Chat", "Phone"], ["Card", "Cash", "App"]]);
    const G = ["18 to 24", "25 to 39", "40 to 59", "60 and over"].map(n => ({ n, base: r.int(3, 19) * 100, p: apps.map(() => r.int(12, 78)) }));
    const ex = { kind: "table", title: "Survey: who uses what (people could pick more than one)", cols: ["Age group", "People asked", ...apps], rows: G.map(g => [g.n, commas(g.base), ...g.p.map(x => x + "%")]) };
    const f0 = x => fix(x, 0);
    const make = {
      people() {
        const g = r.pick(G), k = r.int(0, 2), v = g.base * g.p[k] / 100;
        return q("people", `How many people aged ${g.n} picked ${apps[k]}?`,
          options(r, v, [v * 10, g.base * (100 - g.p[k]) / 100, g.base * g.p[(k + 1) % 3] / 100, v + 50], f0),
          [`${g.p[k]}% of ${commas(g.base)} = ${f0(v)}.`]);
      },
      weighted() {
        const k = r.int(0, 2), t = G.reduce((s, g) => s + g.base, 0), n = G.reduce((s, g) => s + g.base * g.p[k] / 100, 0), v = n / t * 100, s = G.reduce((a, g) => a + g.p[k], 0) / 4;
        if (Math.abs(v - s) < 0.8) return null;
        return q("weighted", `What percentage of everyone asked picked ${apps[k]}?`,
          options(r, v, [s, v + 5, v - 5, n / 4 / t * 100], p1),
          [`Count people first: ${G.map(g => f0(g.base * g.p[k] / 100)).join(" + ")} = ${f0(n)}.`, `Out of ${commas(t)} people: ${p1(v)}.`, `Trap: averaging the four percentages gives ${p1(s)}, but the groups aren't the same size.`]);
      },
      ratio() {
        const k = r.int(0, 2), [a, b] = r.shuffle(G).slice(0, 2), x = a.base * a.p[k] / 100, y = b.base * b.p[k] / 100, d = Math.abs(x - y);
        if (d < 20) return null;
        const hi = x > y ? a : b, lo = x > y ? b : a;
        return q("ratio", `How many more people aged ${hi.n} than aged ${lo.n} picked ${apps[k]}?`,
          options(r, d, [Math.abs(a.base - b.base), x + y, d * 2, d + 40, Math.max(x, y)], f0),
          [`${hi.n}: ${hi.p[k]}% of ${commas(hi.base)} = ${f0(Math.max(x, y))}. ${lo.n}: ${lo.p[k]}% of ${commas(lo.base)} = ${f0(Math.min(x, y))}.`, `Difference = ${f0(d)}.`]);
      }
    };
    return { ex, make };
  }

  const SETS = [setCompany, setRegions, setFunds, setFx, setProducts, setSurvey];
  function numerical(rng, n, weight) {
    const r = kit(rng), w = weight || (() => 1), out = [];
    let makers = r.shuffle(SETS);
    while (out.length < n) {
      if (!makers.length) makers = r.shuffle(SETS);
      const s = makers.pop()(r), want = Math.min(n - out.length, n - out.length === 4 ? 2 : 3);
      let got = 0;
      for (const t of r.weighted(Object.keys(s.make), 9, k => w(k))) {
        if (got >= want) break;
        const item = s.make[t](); if (!item) continue;
        item.ex = s.ex; out.push(item); got++;
      }
    }
    return out;
  }

  /* ---------- probability ---------- */
  const PROB = {
    atleast: "At least one", bayes: "Bayes (work backwards)", noreplace: "Without replacement", waits: "Expected waiting time", extremes: "Highest or lowest dice",
    bets: "Value of a bet", reroll: "Re-roll or stop", race: "Which comes first", turns: "Taking turns", ruin: "Gambler's ruin",
    linear: "Expected count", counting: "Counting ways", states: "Runs in a row", market: "Fair price and edge"
  };
  const HINT = {
    atleast: "Work out the chance it never happens, then take that away from 1.",
    bayes: "Imagine a round number of people or tries. Count everyone who fits what you saw, then ask how many of those are the group you want.",
    noreplace: "After the first pick there is one fewer in the bag, so the second fraction is out of one less. If order can go two ways, count both.",
    waits: "Expected tries = 1 ÷ chance. When one wait has to finish before the next starts, add the waits.",
    extremes: "Highest is exactly k = (all are k or less) minus (all are k − 1 or less). For lowest, flip it.",
    bets: "Chance of winning × what you gain, minus chance of losing × what you lose. Write down both sides.",
    reroll: "Find the average of a fresh roll first. Keep anything above it, re-roll anything below it.",
    race: "Ignore every roll where neither thing happens. Only compare the two that end the game.",
    turns: "If everyone misses once, you are back at the start. Chance = (win on your first go) ÷ (someone hits in a full round).",
    ruin: "Fair game: your money ÷ total money. Unfair game: r = lose ÷ win, then (1 − r^start) ÷ (1 − r^target).",
    linear: "Look at one spot or one pair, find its chance, then multiply by how many spots or pairs there are.",
    counting: "Does order matter? If not, use n choose k. For repeated letters, divide by the ways to swap the repeats.",
    states: "Let E be the answer from the start and A the answer when you already have one. Write an equation for each.",
    market: "Work out the fair value first. Buy if they sell below it, sell if they buy above it."
  };
  function pq(type, text, n, d, why, extra) {
    const o = Object.assign({ k: "type", type, q: text, val: n / d, ans: fracDec(n, d), why: why.join("\n"), hint: HINT[type] }, extra || {});
    return o;
  }
  const grid = (label, hit) => {
    const cells = [];
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) cells.push([label(a, b), hit(a, b) ? 1 : 0]);
    return cells;
  };
  const DOT = { 2: "a two-sided", 4: "a 4-sided", 6: "a normal", 8: "an 8-sided", 10: "a 10-sided", 12: "a 12-sided", 20: "a 20-sided" };

  const PROBMAKE = {
    atleast(r) {
      const v = r.int(0, 2);
      if (v === 0) {
        const n = r.int(2, 5), d = 6 ** n, m = 5 ** n;
        return pq("atleast", `You roll a normal die ${n} times. What is the chance of at least one 6?`, d - m, d,
          [`No 6 in one roll = 5/6. No 6 in ${n} rolls = (5/6)^${n} = ${frac(m, d)}.`, `1 − ${frac(m, d)} = ${fracDec(d - m, d)}.`],
          n === 2 ? { grid: grid((a, b) => `${a},${b}`, (a, b) => a === 6 || b === 6), cap: "Two rolls: the marked squares have at least one 6." } : null);
      }
      if (v === 1) {
        const n = r.int(2, 4), d = 3 ** n, m = 2 ** n;
        return pq("atleast", `You roll ${n} normal dice together. What is the chance that at least one shows a 5 or a 6?`, d - m, d,
          [`One die is not a 5 or 6 with chance 4/6 = 2/3.`, `All ${n} miss: (2/3)^${n} = ${frac(m, d)}. So 1 − ${frac(m, d)} = ${fracDec(d - m, d)}.`]);
      }
      const n = r.int(2, 3), w = r.pick([["ace", 4], ["heart", 13], ["face card (J, Q, K)", 12]]), o = 52 - w[1];
      const d = n === 2 ? 52 * 51 : 52 * 51 * 50, m = n === 2 ? o * (o - 1) : o * (o - 1) * (o - 2);
      return pq("atleast", `You are dealt ${n} cards from a normal 52-card deck. What is the chance of at least one ${w[0]}?`, d - m, d,
        [`${o} cards are not a ${w[0]}. None of them: ${Array.from({ length: n }, (_, i) => `${o - i}/${52 - i}`).join(" × ")} = ${dec(m / d)}.`, `1 − ${dec(m / d)} = ${fracDec(d - m, d)}.`]);
    },
    bayes(r) {
      const v = r.int(0, 3);
      if (v === 0) {
        const N = r.int(4, 12), k = r.int(1, 4), t = 2 ** k;
        return pq("bayes", `A bag has ${N} coins. One has heads on both sides and the rest are fair. You pick one at random, flip it ${k === 1 ? "once and see heads" : `${k} times and see heads every time`}. What is the chance you picked the double-headed coin?`, t, t + N - 1,
          [`Do it ${N * t} times, so each coin is picked ${t} times.`, `Double-headed coin: all ${t} give ${k === 1 ? "heads" : "all heads"}. Each fair coin: 1 of its ${t}, so ${N - 1} in total.`, `${t} out of ${t + N - 1} = ${fracDec(t, t + N - 1)}.`]);
      }
      if (v === 1) {
        const pr = r.pick([1, 2, 4, 5]), se = r.pick([80, 90, 95]), fp = r.pick([2, 5, 10]);
        const sick = pr * 100, tp = sick * se / 100, f = (10000 - sick) * fp / 100;
        return pq("bayes", `${pr}% of people have a condition. A test is positive for ${se}% of people who have it, and for ${fp}% of people who don't. Someone tests positive. What is the chance they have it?`, tp, tp + f,
          [`Take 10,000 people. ${commas(sick)} have it and ${commas(tp)} of them test positive.`, `${commas(10000 - sick)} don't have it and ${commas(f)} of them test positive anyway.`, `${commas(tp)} out of ${commas(tp + f)} positives = ${fracDec(tp, tp + f)}.`]);
      }
      if (v === 2) {
        const a = r.pick([30, 40, 60, 70]), x = r.int(1, 5), y = r.int(1, 6), da = a * x, db = (100 - a) * y;
        return pq("bayes", `Machine A makes ${a}% of all parts and ${x}% of its parts are faulty. Machine B makes the rest and ${y}% of its parts are faulty. A part is faulty. What is the chance it came from machine A?`, da, da + db,
          [`Take 10,000 parts. A makes ${commas(a * 100)}, with ${da} faulty. B makes ${commas((100 - a) * 100)}, with ${db} faulty.`, `${da} out of ${da + db} faulty parts = ${fracDec(da, da + db)}.`]);
      }
      const n1 = r.int(4, 8), n2 = r.int(4, 8), r1 = r.int(1, n1 - 1), r2 = r.int(1, n2 - 1), a = r1 * n2, b = r2 * n1;
      return pq("bayes", `Bag 1 has ${r1} red and ${n1 - r1} blue balls. Bag 2 has ${r2} red and ${n2 - r2} blue. You pick a bag at random and pull out a red ball. What is the chance it was bag 1?`, a, a + b,
        [`Use each bag ${n1 * n2} times. Bag 1 gives red ${r1}/${n1} of the time: ${a} reds. Bag 2 gives red ${r2}/${n2} of the time: ${b} reds.`, `${a} out of ${a + b} reds = ${fracDec(a, a + b)}.`]);
    },
    noreplace(r) {
      const R = r.int(3, 8), B = r.int(3, 8), n = R + B, d = n * (n - 1), v = r.int(0, 2);
      if (v === 0) return pq("noreplace", `A bag has ${R} red and ${B} blue balls. You take out 2 without putting any back. What is the chance they are the same colour?`, R * (R - 1) + B * (B - 1), d,
        [`Both red: ${R}/${n} × ${R - 1}/${n - 1}. Both blue: ${B}/${n} × ${B - 1}/${n - 1}.`, `Add them: (${R * (R - 1)} + ${B * (B - 1)}) ÷ ${d} = ${fracDec(R * (R - 1) + B * (B - 1), d)}.`]);
      if (v === 1) return pq("noreplace", `A bag has ${R} red and ${B} blue balls. You take out 2 without putting any back. What is the chance of exactly one red?`, 2 * R * B, d,
        [`Red then blue: ${R}/${n} × ${B}/${n - 1}. Blue then red has the same chance.`, `2 × ${R * B} ÷ ${d} = ${fracDec(2 * R * B, d)}.`]);
      const tot = choose(n, 3), w = choose(R, 2) * B;
      return pq("noreplace", `A bag has ${R} red and ${B} blue balls. You take out 3 without putting any back. What is the chance of exactly 2 red?`, w, tot,
        [`Ways to pick any 3: ${n} choose 3 = ${tot}.`, `Ways to get 2 red and 1 blue: (${R} choose 2) × ${B} = ${choose(R, 2)} × ${B} = ${w}.`, `${w} ÷ ${tot} = ${fracDec(w, tot)}.`]);
    },
    waits(r) {
      const v = r.int(0, 3);
      if (v === 0) { const s = r.pick([4, 6, 8, 10, 12, 20]); return pq("waits", `You roll ${DOT[s]} die until the number from your first roll comes up again. How many rolls do you expect to make in total, counting the first?`, s + 1, 1,
        [`The first roll just sets the target, and it counts as 1 roll.`, `After that each roll matches with chance 1/${s}, so you wait ${s} rolls.`, `1 + ${s} = ${s + 1}.`]); }
      if (v === 1) {
        const A = r.pick([["an even number", 3], ["a 5 or a 6", 2], ["a 6", 1], ["a number under 5", 4]]), B = r.pick([["a 1", 1], ["a 3 or a 4", 2], ["an odd number", 3]]);
        return pq("waits", `You roll a normal die until you get ${A[0]}. Then you keep rolling until you get ${B[0]}. How many rolls do you expect in total?`, 6 * B[1] + 6 * A[1], A[1] * B[1],
          [`First wait: chance ${frac(A[1], 6)}, so ${frac(6, A[1])} rolls. Second wait: chance ${frac(B[1], 6)}, so ${frac(6, B[1])} rolls.`, `One finishes before the other starts, so add: ${fracDec(6 * B[1] + 6 * A[1], A[1] * B[1])}.`]);
      }
      if (v === 2) {
        const s = r.int(3, 6); let n = 0, d = 1; for (let i = 1; i <= s; i++) { n = n * i + s * d; d *= i; const g = gcd(n, d); n /= g; d /= g; }
        return pq("waits", `Cereal boxes each hold one of ${s} toys at random. How many boxes do you expect to buy to get all ${s}?`, n, d,
          [`With some toys already found, the chance of a new one is (toys left) ÷ ${s}.`, `The waits are ${Array.from({ length: s }, (_, i) => `${s}/${s - i}`).join(" + ")}.`, `They add up to ${fracDec(n, d)}.`]);
      }
      const p = r.pick([[1, 2], [2, 3], [3, 4], [3, 5], [4, 5]]);
      return pq("waits", `A coin lands heads with chance ${p[0]}/${p[1]}. You flip until the first tail. How many heads do you expect to see?`, p[0], p[1] - p[0],
        [`Flips until the first tail = 1 ÷ ${frac(p[1] - p[0], p[1])} = ${frac(p[1], p[1] - p[0])}.`, `The last flip is the tail, so take 1 away: ${fracDec(p[0], p[1] - p[0])}.`]);
    },
    extremes(r) {
      const v = r.int(0, 2);
      if (v === 2) {
        const s = r.pick([4, 6, 8]); let t = 0; for (let k = 1; k <= s; k++) t += k * (2 * k - 1);
        return pq("extremes", `You roll two ${s === 6 ? "normal" : s + "-sided"} dice and keep the higher number. What do you expect it to be?`, t, s * s,
          [`Out of ${s * s} squares in the grid, the highest is k in 2k − 1 of them.`, `Add k × (2k − 1) for k = 1 to ${s}: ${t}.`, `${t} ÷ ${s * s} = ${fracDec(t, s * s)}.`],
          s === 6 ? { grid: grid((a, b) => String(Math.max(a, b)), (a, b) => Math.max(a, b) === 6), cap: "The higher number for every pair of rolls. The 6s are marked: 11 squares." } : null);
      }
      const n = r.int(2, 4), k = r.int(2, 5), d = 6 ** n, hi = v === 0;
      const a = hi ? k : 7 - k, m = a ** n - (a - 1) ** n;
      return pq("extremes", `You roll ${n} normal dice. What is the chance that the ${hi ? "highest" : "lowest"} number is exactly ${k}?`, m, d,
        hi ? [`All ${n} are ${k} or less: (${k}/6)^${n}. All are ${k - 1} or less: (${k - 1}/6)^${n}.`, `Take one from the other: (${k ** n} − ${(k - 1) ** n}) ÷ ${d} = ${fracDec(m, d)}.`]
          : [`All ${n} are ${k} or more: (${a}/6)^${n}. All are ${k + 1} or more: (${a - 1}/6)^${n}.`, `Take one from the other: (${a ** n} − ${(a - 1) ** n}) ÷ ${d} = ${fracDec(m, d)}.`],
        n === 2 ? { grid: grid((x, y) => String(hi ? Math.max(x, y) : Math.min(x, y)), (x, y) => (hi ? Math.max(x, y) : Math.min(x, y)) === k), cap: `The ${hi ? "higher" : "lower"} number for every pair of rolls. The ${k}s are marked, corner included.` } : null);
    },
    bets(r) {
      const v = r.int(0, 2), E = r.pick([["a 6", 1], ["a 5 or a 6", 2], ["an even number", 3], ["anything but a 1", 5]]);
      if (v === 0) {
        const w = r.int(3, 20), l = r.int(1, 8), n = E[1] * w - (6 - E[1]) * l;
        return pq("bets", `You win $${w} if a normal die shows ${E[0]} and lose $${l} if it doesn't. What is the bet worth to you on average, in dollars? (Use a minus sign for a loss.)`, n, 6,
          [`Win: ${E[1]}/6 × $${w} = ${dec(E[1] * w / 6)}. Lose: ${6 - E[1]}/6 × $${l} = ${dec((6 - E[1]) * l / 6)}.`, `Win side minus lose side = ${fracDec(n, 6)}.`]);
      }
      if (v === 1) {
        const c = r.int(2, 12);
        return pq("bets", `It costs $${c} to play. If a normal die shows ${E[0]}, you are paid a prize; otherwise you get nothing. What prize makes the game fair, in dollars?`, c * 6, E[1],
          [`Fair means chance × prize = cost.`, `Prize = $${c} ÷ ${frac(E[1], 6)} = ${fracDec(c * 6, E[1])}.`]);
      }
      const o = r.int(2, 6), b = r.pick([5, 10, 20]), n = E[1] * o * b - (6 - E[1]) * b;
      return pq("bets", `You bet $${b} at ${o} to 1 that a normal die shows ${E[0]}. (Win: you gain $${o * b}. Lose: you lose your $${b}.) What is your average profit in dollars?`, n, 6,
        [`Win: ${E[1]}/6 × ${o * b} = ${dec(E[1] * o * b / 6)}. Lose: ${6 - E[1]}/6 × ${b} = ${dec((6 - E[1]) * b / 6)}.`, `Difference = ${fracDec(n, 6)}. Always write the lose side too.`]);
    },
    reroll(r) {
      const s = r.pick([4, 6, 8, 10, 12, 20]), v = r.int(0, 2), avg = (s + 1) / 2;
      const val = c => { let t = 0; for (let k = 1; k <= s; k++) t += Math.max(k, c); return t / s; };
      if (v === 0) { const x = val(avg); return pq("reroll", `You roll ${DOT[s]} die and are paid the number in dollars. You may re-roll once, but then you must take the second number. What is the game worth with best play?`, Math.round(x * 2 * s), 2 * s,
        [`A fresh roll is worth ${avg} on average, so keep ${Math.floor(avg) + 1} or more and re-roll ${Math.floor(avg)} or less.`, `Half the time you keep (average ${(Math.floor(avg) + 1 + s) / 2}), half the time you re-roll (average ${avg}).`, `Average of those two = ${dec(x)}.`]); }
      if (v === 1) { const c = avg - 1, x = val(c), keep = Math.ceil(c), kn = s - keep + 1; return pq("reroll", `You roll ${DOT[s]} die and are paid the number in dollars. You may pay $1 to re-roll once and take the second number. What is the game worth with best play?`, Math.round(x * 2 * s), 2 * s,
        [`A re-roll is worth ${avg} − 1 = ${c}, so keep ${keep} or more.`, `Keep: ${kn}/${s} of the time, average ${(keep + s) / 2}. Re-roll: ${s - kn}/${s} of the time, worth ${c}.`, `${kn}/${s} × ${(keep + s) / 2} + ${s - kn}/${s} × ${c} = ${dec(x)}.`]); }
      const two = val(avg), x = val(two), keep = Math.ceil(two), kn = s - keep + 1;
      const num = Math.round(x * 2 * s * s);
      return pq("reroll", `You roll ${DOT[s]} die up to 3 times and can stop whenever you like. You are paid your last roll in dollars. What is the game worth with best play?`, num, 2 * s * s,
        [`Work backwards. With 1 roll left it's worth ${avg}. With 2 rolls left it's worth ${dec(two)}.`, `So on roll 1, stop on ${keep} or more: ${kn}/${s} of the time, average ${(keep + s) / 2}.`, `${kn}/${s} × ${(keep + s) / 2} + ${s - kn}/${s} × ${dec(two)} = ${dec(x)}.`]);
    },
    race(r) {
      if (r.rng() < 0.65) {
        const ways = t => 6 - Math.abs(7 - t); let a = r.int(3, 11), b; do b = r.int(3, 11); while (b === a);
        const x = ways(a), y = ways(b);
        return pq("race", `You keep rolling two normal dice and adding them. What is the chance that a total of ${a} comes up before a total of ${b}?`, x, x + y,
          [`Out of 36: ${a} has ${plural(x, "way")} and ${b} has ${plural(y, "way")}.`, `Every other total just means roll again. So ${x} ÷ (${x} + ${y}) = ${fracDec(x, x + y)}.`],
          { grid: grid((p, q2) => String(p + q2), (p, q2) => p + q2 === a || p + q2 === b), cap: `Only the ${a}s and ${b}s end the game.` });
      }
      const A = r.pick([["a 6", 1, [6]], ["a 5 or a 6", 2, [5, 6]]]), B = r.pick([["an odd number under 5", 2], ["a number under 5", 4], ["a 2", 1]]);
      return pq("race", `You keep rolling one normal die. What is the chance that ${A[0]} comes up before ${B[0]}?`, A[1], A[1] + B[1],
        [`${A[0]}: ${plural(A[1], "face")}. ${B[0]}: ${plural(B[1], "face")}. Ignore the rest.`, `${A[1]} ÷ ${A[1] + B[1]} = ${fracDec(A[1], A[1] + B[1])}.`]);
    },
    turns(r) {
      const v = r.int(0, 2), P = [["flipping a fair coin, and the first to get heads wins", 1, 2], ["rolling a normal die, and the first to get a 6 wins", 1, 6], ["rolling a normal die, and the first to get a 5 or 6 wins", 1, 3]];
      if (v === 0) { const [t, n, d] = r.pick(P);
        return pq("turns", `You and a friend take turns ${t}. You go first. What is the chance you win?`, d, 2 * d - n,
          [`You win now: ${n}/${d}. Both miss: (${d - n}/${d})² = ${frac((d - n) ** 2, d * d)}, and you start again.`, `${n}/${d} ÷ (1 − ${frac((d - n) ** 2, d * d)}) = ${fracDec(d, 2 * d - n)}.`]); }
      if (v === 1) { const [t, n, d] = r.pick(P), N = n * d * d, D = d ** 3 - (d - n) ** 3;
        return pq("turns", `Three players take turns ${t}. What is the chance the first player wins?`, N, D,
          [`First player wins now: ${n}/${d}. All three miss: (${d - n}/${d})³ = ${frac((d - n) ** 3, d ** 3)}.`, `${n}/${d} ÷ (1 − ${frac((d - n) ** 3, d ** 3)}) = ${fracDec(N, D)}.`]); }
      const a = r.pick([[1, 2], [1, 3], [2, 3], [1, 4]]), b = r.pick([[1, 2], [1, 3], [3, 4], [2, 5]]);
      const D = a[1] * b[1] - (a[1] - a[0]) * (b[1] - b[0]), N = a[0] * b[1];
      return pq("turns", `You and a friend take turns shooting at a target and you go first. You hit ${a[0]}/${a[1]} of the time and your friend hits ${b[0]}/${b[1]}. What is the chance you hit first?`, N, D,
        [`Both miss: ${a[1] - a[0]}/${a[1]} × ${b[1] - b[0]}/${b[1]} = ${frac((a[1] - a[0]) * (b[1] - b[0]), a[1] * b[1])}. Then it starts again.`, `${a[0]}/${a[1]} ÷ (1 − ${frac((a[1] - a[0]) * (b[1] - b[0]), a[1] * b[1])}) = ${fracDec(N, D)}.`]);
    },
    ruin(r) {
      if (r.rng() < 0.4) { const N = r.int(5, 20), i = r.int(2, N - 2);
        return pq("ruin", `You have $${i}. You bet $1 at a time on a fair coin and stop when you reach $${N} or run out. What is the chance you reach $${N}?`, i, N,
          [`In a fair game your average money never changes, so chance × $${N} = $${i}.`, `${i} ÷ ${N} = ${fracDec(i, N)}.`]); }
      const p = r.pick([[2, 3], [1, 3], [3, 5], [2, 5]]), N = r.int(3, 5), i = r.int(1, N - 1), win = p[0], lose = p[1] - p[0];
      const n = (win ** i - lose ** i) * win ** (N - i), d = win ** N - lose ** N, g = d < 0 ? -1 : 1;
      return pq("ruin", `You have $${i}. Each round you win $1 with chance ${p[0]}/${p[1]} and lose $1 otherwise. You stop at $${N} or $0. What is the chance you reach $${N}?`, n * g, d * g,
        [`r = lose ÷ win = ${frac(lose, win)}.`, `(1 − r^${i}) ÷ (1 − r^${N}) = ${fracDec(n * g, d * g)}.`]);
    },
    linear(r) {
      const v = r.int(0, 3);
      if (v === 0) { const n = r.int(6, 21), t = r.pick(["heads then tails", "two heads"]);
        return pq("linear", `You flip a fair coin ${n} times. How many times do you expect to see ${t} on neighbouring flips? (Overlaps count.)`, n - 1, 4,
          [`There are ${n - 1} neighbouring pairs, not ${n}.`, `Each pair is ${t} with chance 1/4. ${n - 1} × 1/4 = ${fracDec(n - 1, 4)}.`]); }
      if (v === 1) { const n = r.int(5, 19);
        return pq("linear", `You roll a normal die ${n} times. How many neighbouring pairs of rolls do you expect to match?`, n - 1, 6,
          [`${n - 1} neighbouring pairs, each matching with chance 1/6.`, `${n - 1} ÷ 6 = ${fracDec(n - 1, 6)}.`]); }
      if (v === 2) { const n = r.int(5, 14), c = choose(n, 2);
        return pq("linear", `${n} people are in a room and each is equally likely to be born in any of 12 months. How many pairs do you expect to share a birth month?`, c, 12,
          [`Pairs: ${n} choose 2 = ${n} × ${n - 1} ÷ 2 = ${c}.`, `Each pair matches with chance 1/12. ${c} ÷ 12 = ${fracDec(c, 12)}.`]); }
      const n = r.int(3, 8), d = 6 ** n, m = 5 ** n;
      return pq("linear", `You roll a normal die ${n} times. How many different faces do you expect to see?`, 6 * (d - m), d,
        [`One face shows up at least once with chance 1 − (5/6)^${n} = ${dec(1 - m / d)}.`, `Six faces, so 6 × ${dec(1 - m / d)} = ${dec(6 * (1 - m / d))}.`]);
    },
    counting(r) {
      const v = r.int(0, 4);
      if (v === 0) { const n = r.int(6, 20); return pq("counting", `${n} people each shake hands once with everyone else. How many handshakes?`, choose(n, 2), 1,
        [`Each handshake is a pair and order doesn't matter: ${n} × ${n - 1} ÷ 2 = ${choose(n, 2)}.`], { exact: true }); }
      if (v === 1) { const m = r.int(4, 7), w = r.int(4, 7), k = r.int(3, 4), j = r.int(1, k - 1), x = choose(w, j) * choose(m, k - j);
        return pq("counting", `A team of ${k} is picked from ${m} men and ${w} women. How many teams have exactly ${plural(j, "woman").replace("womans", "women")}?`, x, 1,
          [`Pick the women: ${w} choose ${j} = ${choose(w, j)}. Pick the men: ${m} choose ${k - j} = ${choose(m, k - j)}.`, `You do both, so multiply: ${x}.`], { exact: true }); }
      if (v === 2) { const W = r.pick([["BANANA", "3! × 2!", 60, 720, 12], ["LEVEL", "2! × 2!", 30, 120, 4], ["COFFEE", "2! × 2!", 180, 720, 4], ["TRADER", "2!", 360, 720, 2], ["PEPPER", "3! × 2!", 60, 720, 12], ["ASSESS", "4!", 30, 720, 24], ["PROFIT", "1", 720, 720, 1]]);
        return pq("counting", `How many different ways can you arrange the letters of ${W[0]}?`, W[2], 1,
          W[4] === 1 ? [`${W[0].length} different letters: ${W[0].length}! = 720.`] : [`${W[0].length} letters: ${W[0].length}! = ${W[3]}.`, `Swapping repeated letters changes nothing, so divide by ${W[1]} = ${W[4]}: ${W[2]}.`], { exact: true }); }
      if (v === 3) { const n = r.int(5, 12); return pq("counting", `${n} people sit at random around a round table. What is the chance that two friends sit next to each other?`, 2, n - 1,
        [`Seat one friend anywhere. There are ${n - 1} seats left and 2 of them are next to that friend.`, `2 ÷ ${n - 1} = ${fracDec(2, n - 1)}.`]); }
      const m = r.int(4, 7), w = r.int(3, 5), k = 3, t = choose(m + w, k), z = choose(m, k);
      return pq("counting", `A team of ${k} is picked from ${m} men and ${w} women. How many teams have at least one woman?`, t - z, 1,
        [`All teams: ${m + w} choose 3 = ${t}. Teams with no women: ${m} choose 3 = ${z}.`, `${t} − ${z} = ${t - z}.`], { exact: true });
    },
    states(r) {
      const v = r.int(0, 2);
      if (v === 0) { const p = r.pick([[1, 2], [1, 3], [2, 3], [3, 4], [2, 5]]), n = (p[0] + p[1]) * p[1], d = p[0] ** 2, m = p[1] - p[0];
        return pq("states", `A coin lands heads with chance ${p[0]}/${p[1]}. How many flips do you expect until you get two heads in a row?`, n, d,
          [`E = 1 + ${p[0]}/${p[1]} × A + ${m}/${p[1]} × E, where A means you already have one head.`, `A = 1 + ${m}/${p[1]} × E, because a tail sends you back to the start.`, `Solve them: E = ${fracDec(n, d)}.`]); }
      if (v === 1) { const s = r.pick([4, 6, 8, 10]);
        return pq("states", `You roll ${DOT[s]} die. How many rolls do you expect until you get two ${s}s in a row?`, s * s + s, 1,
          [`Getting your first ${s} takes ${s} rolls. Then the next roll is another ${s} with chance 1/${s}, otherwise you start over.`, `E = ${s} + 1 + ${s - 1}/${s} × E, so E ÷ ${s} = ${s + 1} and E = ${s * s + s}.`]); }
      const p = r.pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4]]), n = p[1] * p[1], d = p[0] * (p[1] - p[0]);
      return pq("states", `A coin lands heads with chance ${p[0]}/${p[1]}. How many flips do you expect until you see heads followed straight away by tails?`, n, d,
        [`Wait for a head: ${frac(p[1], p[0])} flips. After that, extra heads don't hurt you.`, `So just wait for a tail: ${frac(p[1], p[1] - p[0])} flips. Add them: ${fracDec(n, d)}.`]);
    },
    market(r) {
      const v = r.int(0, 2);
      if (v === 0) {
        const n = r.int(2, 6), f = 3.5 * n, e = r.pick([0.5, 1, 1.5, 2]), buy = r.rng() < 0.5, w = r.pick([1, 2]);
        const ask = buy ? f - e : f + e + w, bid = buy ? ask - w : f + e;
        return pq("market", `A contract pays the total of ${n} normal dice in dollars. A trader will buy it from you at $${bid} or sell it to you at $${ask}. You make the better trade once. What is your average profit?`, e * 2, 2,
          [`Fair value = ${n} × 3.5 = ${f}.`, buy ? `They sell at $${ask}, which is under ${f}, so buy: ${f} − ${ask} = ${e}.` : `They buy at $${bid}, which is over ${f}, so sell: ${bid} − ${f} = ${e}.`, "The gap between their two prices is not your profit. Your edge is measured from fair value."]);
      }
      if (v === 1) { const a = r.pick([4, 6, 8, 10]), b = r.pick([4, 6, 8]);
        return pq("market", `A contract pays the product of ${DOT[a]} die and ${DOT[b]} die in dollars. What is its fair price?`, (a + 1) * (b + 1), 4,
          [`The dice don't affect each other, so multiply the averages: ${(a + 1) / 2} × ${(b + 1) / 2} = ${dec((a + 1) * (b + 1) / 4)}.`]); }
      const n = r.int(4, 12), h = r.int(2, 6), c = r.int(1, 3), N = n * (h - c);
      return pq("market", `You flip a fair coin ${n} times. A contract pays you $${h} for every head and costs you $${c} for every tail. What is its fair price in dollars?`, N, 2,
        [`One flip is worth ½ × ${h} − ½ × ${c} = ${dec((h - c) / 2)}.`, `${n} flips: ${n} × ${dec((h - c) / 2)} = ${dec(N / 2)}.`]);
    }
  };
  function probability(rng, n, weight, only) {
    const r = kit(rng), w = weight || (() => 1), keys = only ? [only] : Object.keys(PROB), out = [];
    while (out.length < n) for (const k of r.weighted(keys, n - out.length, w)) out.push(PROBMAKE[k](r));
    return out;
  }

  /* ---------- number sequences ---------- */
  const SEQ = {
    step: "Same step", times: "Same multiple", grow: "Steps that grow", twoops: "Two steps in turn", prev: "Built from the last two", mixed: "Two lists mixed",
    timesplus: "Times then add", powers: "Squares and cubes", primes: "Prime steps", counter: "Times 2, 3, 4", double: "Steps that double", parts: "Fractions"
  };
  const SHINT = {
    step: "Take each number away from the next.", times: "Divide each number by the one before.", grow: "Write the gaps under the numbers, then look at the gaps between the gaps.",
    twoops: "Look at every second jump. Two rules take turns.", prev: "Try adding the two numbers before.", mixed: "Read every second number as its own list.",
    timesplus: "The gaps grow by the same multiple. Try × something, then + or − something.", powers: "How far is each number from 1, 4, 9, 16 or 1, 8, 27, 64?",
    primes: "Write the gaps. Do 2, 3, 5, 7, 11 look familiar?", counter: "Divide each number by the one before. The multiple changes each time.",
    double: "Write the gaps. Each gap is twice the last.", parts: "Read the tops as one list and the bottoms as another."
  };
  const SEQMAKE = {
    step(r) { const d = r.pick([-13, -9, -7, 6, 7, 8, 11, 13, 17, 1.5, 2.5, -0.75]), a = d < 0 ? r.int(60, 120) : r.int(3, 40); return [i => clean(a + d * i), 5, `${d > 0 ? "Add" : "Take away"} ${Math.abs(d)} each time.`]; },
    times(r) { const m = r.pick([2, 3, 4, -2, -3, 0.5, 1.5]), a = m === 0.5 ? r.pick([96, 160, 224, 320]) : m === 1.5 ? r.pick([16, 32, 48]) : r.int(2, 7); return [i => clean(a * m ** i), 5, `Multiply by ${m} each time.`]; },
    grow(r) { const a = r.int(1, 30), d = r.int(2, 9), c = r.pick([2, 3, 4, 5, -2]); return [i => a + d * i + c * i * (i - 1) / 2, 6, `The gaps start at ${d} and change by ${c} each time.`]; },
    twoops(r) { const p = r.int(2, 9), m = r.pick([2, 3]), a = r.int(1, 6), sub = r.rng() < 0.4; return [i => { let x = a; for (let k = 0; k < i; k++) x = k % 2 ? x * m : x + (sub ? -1 : 1) * p; return x; }, 6, `${sub ? "Take away" : "Add"} ${p}, then multiply by ${m}, and repeat.`]; },
    prev(r) { const a = r.int(1, 7), b = r.int(2, 9), c = r.pick([0, 0, 1, 2]); return [i => { let x = a, y = b; for (let k = 0; k < i; k++) [x, y] = [y, x + y + c]; return x; }, 6, `Add the two numbers before${c ? `, then add ${c}` : ""}.`]; },
    mixed(r) { const a = r.int(2, 20), b = r.int(30, 70), d = r.int(2, 7), e = -r.int(2, 8); return [i => i % 2 ? b + e * ((i - 1) / 2) : a + d * (i / 2), 7, `Two lists take turns: one goes up by ${d}, the other goes down by ${-e}.`]; },
    timesplus(r) { const m = r.pick([2, 3]), c = r.pick([-3, -2, -1, 1, 2, 3, 5]), a = r.int(3, 8); return [i => { let x = a; for (let k = 0; k < i; k++) x = x * m + c; return x; }, 5, `Multiply by ${m}, then ${c > 0 ? "add" : "take away"} ${Math.abs(c)}.`]; },
    powers(r) { const p = r.pick([2, 2, 3]), c = r.pick([-3, -1, 1, 2, 4, 5]), s = p === 2 ? r.int(1, 5) : r.int(1, 2); return [i => (i + s) ** p + c, 5, `${p === 2 ? "Square" : "Cube"} numbers from ${s}${p === 2 ? "²" : "³"}, ${c > 0 ? "plus" : "minus"} ${Math.abs(c)}.`]; },
    primes(r) { const a = r.int(1, 25), P = [2, 3, 5, 7, 11, 13, 17]; return [i => a + P.slice(0, i).reduce((x, y) => x + y, 0), 6, "The gaps are the prime numbers: 2, 3, 5, 7, 11, 13."]; },
    counter(r) { const a = r.int(1, 5), s = r.pick([2, 3]); return [i => { let x = a; for (let k = 0; k < i; k++) x *= k + s; return x; }, 5, `Multiply by ${s}, then ${s + 1}, then ${s + 2}, and so on.`]; },
    double(r) { const a = r.int(1, 30), d = r.int(2, 6); return [i => a + d * (2 ** i - 1), 6, `The gaps start at ${d} and double each time.`]; },
    parts(r) { const a = r.int(1, 5), b = r.int(6, 12), d = r.int(1, 3), e = r.int(2, 5); return [i => ({ n: a + d * i, d: b + e * i }), 5, `The top goes up by ${d} and the bottom goes up by ${e}.`]; }
  };
  function sequences(rng, n, weight) {
    const r = kit(rng), w = weight || (() => 1), out = [];
    while (out.length < n) for (const k of r.weighted(Object.keys(SEQ), n - out.length, w)) {
      const [f, len, rule] = SEQMAKE[k](r), show = x => typeof x === "object" ? `${x.n}/${x.d}` : String(x).replace("-", "−");
      const terms = Array.from({ length: len + 1 }, (_, i) => f(i)), last = terms[len];
      if (terms.some(x => typeof x === "number" && Math.abs(x) > 99999)) continue;
      out.push({ k: "type", type: k, seq: terms.slice(0, len).map(show), q: "What comes next?", val: typeof last === "object" ? last.n / last.d : last, exact: true, ans: show(last), hint: SHINT[k], why: `${rule}\nNext: ${show(last)}.` });
    }
    return out;
  }

  root.Gen = { rngFrom, kit, parseAnswer, isRight, calc, sprintQ, tradeMath, numerical, probability, sequences, OPS, NUM, PROB, SEQ, PROBMAKE, SEQMAKE, SETS, commas };
})(typeof window !== "undefined" ? window : globalThis);
