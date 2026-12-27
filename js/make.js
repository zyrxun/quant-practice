/* More question makers, one for each kind of real test. Every maker returns plain data, like gen.js. */
(function (root) {
  "use strict";
  const { kit, commas } = root.Gen;
  const R = (x, d) => { const p = 10 ** (d || 0); return Math.round((x + (x < 0 ? -1e-9 : 1e-9)) * p) / p; };
  const f = (x, d) => commas(R(Math.abs(x), d).toFixed(d || 0)).replace(/^/, x < 0 ? "−" : "");
  const near = (a, b, t) => Math.abs(a - b) <= t;
  const uniq = a => [...new Set(a)];

  /* turn [topic, question, options, right, why] into a question, with the options in a new order */
  function mix(rng, item) {
    const q = Array.isArray(item) ? { k: "mc", type: item[0], q: item[1], opts: item[2], a: item[3], why: item[4] } : Object.assign({}, item);
    if (q.k && q.k !== "mc" && q.k !== "multi") return q;
    q.k = q.k || "mc";
    const fixed = q.opts.every(o => typeof o === "string" && /^[−$]?[\d.,]+/.test(o)), size = o => parseFloat(String(o).replace(/^−/, "-").replace(/[$,]/g, "")), order = fixed && q.k === "mc" ? q.opts.map((_, i) => i).sort((x, y) => size(q.opts[x]) - size(q.opts[y])) : kit(rng).shuffle(q.opts.map((_, i) => i));
    const old = q.opts; q.opts = order.map(i => old[i]);
    q.a = q.k === "multi" ? q.a.map(i => order.indexOf(i)).sort((a, b) => a - b) : order.indexOf(q.a);
    return q;
  }
  /* n written questions: the weaker types and the ones he hasn't seen for longest come up more */
  const draw = (rng, list, n, w) => {
    const r = kit(rng), text = x => x[1] || x.q, old = window.Seen ? Seen.weights(list, text) : () => 1;
    const got = w ? r.weighted(list, n, x => w(x[0] || x.type) * old(x)) : (window.Seen ? Seen.order(r.shuffle(list), text) : r.shuffle(list)).slice(0, n);
    return got.map(x => Object.assign(mix(rng, x), window.Seen ? { fx: Seen.key(text(x)) } : {}));
  };
  const optsOf = (r, right, wrong, n, show) => {
    const vals = [right]; for (const x of wrong) if (vals.length < n && Number.isFinite(x) && !vals.some(v => show(v) === show(x))) vals.push(x);
    const o = r.shuffle(vals); return { opts: o.map(show), a: o.indexOf(right) };
  };

  /* ---------- trading ---------- */
  const HARDSEQ = {
    pell(r) { const a = r.int(1, 3), b = r.int(2, 6), m = r.pick([2, 3]); return [i => { let x = a, y = b; for (let k = 0; k < i; k++) [x, y] = [y, m * y + x]; return x; }, 5, `Multiply the last number by ${m} and add the one before it.`]; },
    alt(r) { const a = r.int(4, 12), m = r.pick([2, 3]), c = r.int(3, 9); return [i => { let x = a; for (let k = 0; k < i; k++) x = k % 2 ? x - c : x * m; return x; }, 6, `Multiply by ${m}, then take away ${c}, and repeat.`]; },
    gapsq(r) { const a = r.int(1, 20), s = r.int(1, 3); return [i => { let x = a; for (let k = 0; k < i; k++) x += (k + s) ** 2; return x; }, 6, `The gaps are square numbers, starting from ${s}² = ${s * s}.`]; },
    third(r) { const a = r.int(1, 6), b = r.int(1, 4), c = r.int(1, 3); return [i => a + b * i + c * i * (i - 1) + i * (i - 1) * (i - 2) / 3, 7, "Take the gaps, then the gaps of the gaps. Those go up by 2 each time."]; },
    pairs(r) { const a = r.int(2, 9), m = r.pick([2, 3]), b = r.int(40, 90), d = r.int(3, 9); return [i => i % 2 ? b - d * ((i - 1) / 2) : a * m ** (i / 2), 7, `Two lists take turns: one multiplies by ${m}, the other goes down by ${d}.`]; },
    sum3(r) { const s = [r.int(1, 4), r.int(1, 5), r.int(2, 7)]; return [i => { const x = s.slice(); while (x.length <= i) x.push(x[x.length - 1] + x[x.length - 2] + x[x.length - 3]); return x[i]; }, 7, "Each number is the sum of the three before it."]; }
  };
  const HARDNAME = { pell: "Built from the last two", alt: "Two steps in turn", gapsq: "Squares and cubes", third: "Steps that grow", pairs: "Two lists mixed", sum3: "Built from the last three" };
  function seqMC(rng, n, w, hard) {
    const r = kit(rng), out = [];
    const base = root.Gen.sequences(rng, n, w);
    for (let i = 0; i < n; i++) {
      let q = base[i];
      if (hard && i % 2) {
        const key = r.pick(Object.keys(HARDSEQ)), [g, len, rule] = HARDSEQ[key](r), t = Array.from({ length: len + 1 }, (_, j) => g(j));
        q = { type: HARDNAME[key], seq: t.slice(0, len).map(x => String(x).replace("-", "−")), val: t[len], ans: String(t[len]).replace("-", "−"), why: `${rule}\nNext: ${t[len]}.`, hint: "Write the gaps under the numbers. If they don't help, look at every second number." };
      }
      let o;
      if (/\//.test(q.ans)) {
        const [a, b] = q.ans.split("/").map(Number), c = r.shuffle([[a + 1, b], [a, b + 1], [a - 1, b], [a + 1, b + 1], [a, b - 1], [a + 2, b]]).filter(x => x[0] > 0).slice(0, 4).map(x => x.join("/")), all = r.shuffle([q.ans].concat(c));
        o = { opts: all, a: all.indexOf(q.ans) };
      } else {
        const v = q.val, prev = parseFloat(q.seq[q.seq.length - 1].replace("−", "-")), dec = (String(v).split(".")[1] || "").length, u = dec ? 10 ** -dec : 1, gap = Math.abs(v - prev) || 5;
        const c = r.shuffle([v + u, v - u, v + 2 * u, v - 2 * u, v + 10 * u, prev + gap * 0.5, v + gap * 0.25, v - gap * 0.2, v + 3 * u].map(x => R(x, dec)));
        o = optsOf(r, v, c.concat([v + 5 * u, v - 5 * u, v + 7 * u].map(x => R(x, dec))), 5, x => String(x).replace("-", "−"));
      }
      out.push(Object.assign({}, q, { k: "mc", q: "What comes next?", exact: undefined }, o));
    }
    return out;
  }
  function oddsMC(rng, n, w) {
    const r = kit(rng);
    return Array.from({ length: n }, (_, i) => i).reduce(l => { let q; do q = root.Gen.probability(rng, 1, w && (t => w(t) / (1 + 2 * l.filter(x => x.type === t).length)))[0]; while (!(q.val > 0) || l.filter(x => x.type === q.type).length > 2 || l.some(x => x.q === q.q)); return l.concat(q); }, []).map(q => {
      const p = q.val > 0 && q.val < 1, v = q.val, d = p ? 3 : Math.abs(v) < 20 ? 2 : Math.abs(v) < 200 ? 1 : 0, s = Math.abs(v) || 1;
      const c = r.shuffle([v * 0.72, v * 1.32, v * 0.55, p ? 1 - v : v * 1.6, v * 0.86, v * 1.17]).filter(x => (!p || (x > 0 && x < 1)) && Math.abs(x - v) > Math.max(0.06 * s, 0.6 * 10 ** -d)).map(x => R(x, d));
      const extra = [1.45, 0.4, 1.9, 0.25, 2.4].map(m => R(v * m, d)).filter(x => !p || x < 1);
      const o = optsOf(r, R(v, d), c.concat(extra), 5, x => String(x).replace("-", "−")), nums = o.opts.map(x => parseFloat(x.replace("−", "-"))), sorted = nums.slice().sort((a, b) => a - b);
      return Object.assign({}, q, { k: "mc", q: q.q + "\n\nPick the closest.", opts: sorted.map(x => String(x).replace("-", "−")), a: sorted.indexOf(nums[o.a]) });
    });
  }
  /* rank three events */
  const choose = (n, k) => { let x = 1; for (let i = 1; i <= k; i++) x = x * (n - k + i) / i; return x; };
  const EVENTS = [
    r => { const n = r.int(2, 6); return [`At least one 6 in ${n} rolls of a die`, 1 - (5 / 6) ** n]; },
    r => { const s = r.int(4, 11), w = 6 - Math.abs(7 - s); return [`Two dice add up to exactly ${s}`, w / 36]; },
    r => { const s = r.int(6, 10); let c = 0; for (let a = 1; a < 7; a++) for (let b = 1; b < 7; b++) c += a + b >= s; return [`Two dice add up to ${s} or more`, c / 36]; },
    r => { const n = r.int(3, 7), k = r.int(1, n - 1); return [`Exactly ${k} head${k > 1 ? "s" : ""} in ${n} coin tosses`, choose(n, k) / 2 ** n]; },
    r => { const n = r.int(2, 5); return [`All heads in ${n} coin tosses`, 0.5 ** n]; },
    r => { const n = r.int(2, 5); return [`At least one ace in ${n} cards from a full pack`, 1 - choose(48, n) / choose(52, n)]; },
    () => ["Two cards from a full pack are the same suit", 12 / 51],
    () => ["Two cards from a full pack are the same rank", 3 / 51],
    r => { const n = r.int(3, 6); return [`${n} rolls of a die are all different`, [1, 1, 5 / 6, 20 / 36, 60 / 216, 120 / 1296, 120 / 7776][n]]; },
    r => { const m = r.int(2, 5); return [`The highest of two dice is ${m} or less`, m * m / 36]; },
    r => { const a = r.int(2, 6), b = r.int(2, 6); return [`Two balls drawn from ${a} red and ${b} blue are both red`, a * (a - 1) / ((a + b) * (a + b - 1))]; },
    r => { const n = r.int(8, 30); let p = 1; for (let i = 0; i < n; i++) p *= 1 - i / 365; return [`Two people in a group of ${n} share a birthday`, 1 - p]; },
    r => { const p = r.pick([60, 65, 70, 75]), n = r.int(2, 4); return [`A player who scores ${p}% of shots scores ${n} in a row`, (p / 100) ** n]; }
  ];
  function likely(rng, n) {
    const r = kit(rng), out = [];
    while (out.length < n) {
      const e = r.shuffle(EVENTS).slice(0, 3).map(m => m(r)), p = e.map(x => x[1]).sort((a, b) => a - b);
      if (p[1] - p[0] < 0.035 || p[2] - p[1] < 0.035 || p[2] - p[0] > 0.6) continue;
      const a = [0, 1, 2].sort((i, j) => e[j][1] - e[i][1]);
      out.push({ k: "order", type: "Ranking chances", q: "Put these in order, most likely first.", items: e.map(x => x[0]), a, why: a.map(i => `${e[i][0]}: ${f(e[i][1] * 100, 1)}%`).join("\n"), hint: "Turn each one into a rough percentage before you compare." });
    }
    return out;
  }
  /* give a range */
  const isPrime = x => { for (let i = 2; i * i <= x; i++) if (x % i === 0) return false; return x > 1; };
  const RANGE = [
    r => { const a = r.int(130, 980) / 10, b = r.int(130, 980) / 10; return [`${a} × ${b}`, a * b, `Round one up and one down: ${R(a)} × ${R(b)} = ${f(R(a) * R(b))}.`]; },
    r => { const n = r.int(200, 9000); return [`The square root of ${f(n)}`, Math.sqrt(n), `${Math.floor(Math.sqrt(n))}² = ${f(Math.floor(Math.sqrt(n)) ** 2)} and ${Math.ceil(Math.sqrt(n))}² = ${f(Math.ceil(Math.sqrt(n)) ** 2)}.`]; },
    r => { const n = r.int(3, 9) * 50; let c = 0; for (let i = 2; i < n; i++) c += isPrime(i); return [`How many prime numbers are there below ${n}?`, c, `There are 25 below 100, 46 below 200, 62 below 300 and 78 below 400. They thin out slowly.`]; },
    r => { const n = r.int(40, 180); return [`1 + 2 + 3 + … + ${n}`, n * (n + 1) / 2, `Half of ${n} × ${n + 1}.`]; },
    r => { const g = r.int(3, 11), y = r.int(6, 25); return [`$1,000 grows at ${g}% a year for ${y} years. How many dollars is it worth?`, 1000 * (1 + g / 100) ** y, `Money doubles in about 72 ÷ ${g} = ${f(72 / g, 1)} years.`]; },
    r => { const n = r.int(13, 24); return [`2 to the power ${n}`, 2 ** n, `2¹⁰ is about 1,000, so 2^${n} is about ${f(2 ** (n - 10))} × 1,000.`]; },
    r => { const a = r.int(200, 990), b = r.int(13, 79); return [`${f(a * 10)} ÷ ${b}`, a * 10 / b, `Use a nearby easy number for ${b}.`]; },
    r => { const p = r.int(11, 89), n = r.int(1200, 9800); return [`${p}% of ${f(n)}`, p * n / 100, `10% is ${f(n / 10)}. Build up from there.`]; },
    r => { const n = r.pick([50, 80, 120, 150, 200, 300]), s = r.pick([6, 4, 8]); return [`The average number of 1s in ${n} rolls of a${s === 8 ? "n" : ""} ${s}-sided die`, n / s, `${n} ÷ ${s}.`]; },
    r => { const n = r.int(6, 14), k = r.int(3, 5); return [`How many ways can you pick ${k} people from ${n}?`, choose(n, k), `Multiply ${k} numbers down from ${n}, then divide by ${k}!.`]; },
    r => { const d = r.int(30, 400), h = r.int(2, 9); return [`How many seconds are there in ${Math.floor(d / 60)} hour${Math.floor(d / 60) === 1 ? "" : "s"}, ${d % 60} minute${d % 60 === 1 ? "" : "s"} and ${h} seconds?`, d * 60 + h, "An hour is 3,600 seconds."]; }
  ];
  const dp = v => (Number.isInteger(v) || v >= 100 ? 0 : 2);
  function intervals(rng, n) {
    const r = kit(rng), out = []; let pool = [];
    while (out.length < n) { if (!pool.length) pool = r.shuffle(RANGE); const [q, v, why] = pool.pop()(r); out.push({ k: "interval", type: "Quick estimates", q, val: v, ans: f(v, dp(v)), why: `${why}\n${Number.isInteger(v) ? "It's exactly" : "It's about"} ${f(v, dp(v))}.`, hint: "Get a rough number first. Then set the range from how sure you are." }); }
    return out;
  }
  /* order books: is there a sure profit? */
  function books(rng, n) {
    const r = kit(rng), out = [], P = x => x.toFixed(2);
    while (out.length < n) {
      const basket = r.rng() < 0.4, tick = 0.01 * r.pick([1, 5]);
      if (!basket) {
        const mid = r.int(2000, 9000) / 100, v = ["Exchange 1", "Exchange 2", "Exchange 3"], b = v.map(() => { const m = mid + r.int(-2, 2) * tick, w = r.int(1, 3) * tick; return [R(m - w, 2), R(m + w, 2), r.int(1, 9) * 100, r.int(1, 9) * 100]; });
        const all = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== j) all.push([i, j, R(b[j][0] - b[i][1], 2)]);
        const good = all.filter(x => x[2] > 0.001); if (good.length > 1) continue;
        if (!good.length && r.rng() < 0.6) continue;
        const other = r.shuffle(all.filter(x => !(x[2] > 0.001))).slice(0, 3).map(x => `Buy on ${x[0] + 1}, sell on ${x[1] + 1}`), right = good.length ? `Buy on ${good[0][0] + 1}, sell on ${good[0][1] + 1}` : "No sure profit";
        const opts = r.shuffle(uniq((good.length ? [right] : []).concat(other)).slice(0, 4)).concat("No sure profit");
        out.push({ k: "mc", type: "Same share, three exchanges", q: "Which trade makes a sure profit right now?", ex: { kind: "books", rows: v.map((x, i) => [x].concat(b[i])) }, opts, a: opts.indexOf(right), why: good.length ? `Buy at the lowest ask and sell at the highest bid.\nBuy at ${P(b[good[0][0]][1])}, sell at ${P(b[good[0][1]][0])}: $${P(good[0][2])} a share, for up to ${Math.min(b[good[0][0]][3], b[good[0][1]][2])} shares.` : `Highest bid ${P(Math.max(...b.map(x => x[0])))}, lowest ask ${P(Math.min(...b.map(x => x[1])))}. No bid is above an ask, so there's nothing to take.` });
      } else {
        const a = r.int(1000, 5000) / 100, c = r.int(1000, 5000) / 100, w = () => r.int(1, 3) * tick, A = [R(a - w(), 2), R(a + w(), 2)], C = [R(c - w(), 2), R(c + w(), 2)], sh = r.int(-9, 9) * tick, B = [R(a + c + sh - w(), 2), R(a + c + sh + w(), 2)];
        const buyB = R(A[0] + C[0] - B[1], 2), sellB = R(B[0] - A[1] - C[1], 2), right = buyB > 0.001 ? 0 : sellB > 0.001 ? 1 : 2;
        if (right === 2 && r.rng() < 0.5) continue;
        const z = () => r.int(1, 9) * 100;
        out.push({ k: "mc", type: "Fund against its shares", q: "One unit of the fund holds one share of A and one share of B. What makes a sure profit right now?", ex: { kind: "books", rows: [["Share A", A[0], A[1], z(), z()], ["Share B", C[0], C[1], z(), z()], ["Fund (A + B)", B[0], B[1], z(), z()]] }, opts: ["Buy the fund, sell A and B", "Sell the fund, buy A and B", "No sure profit"], a: right, why: `Buying A and B costs ${P(A[1])} + ${P(C[1])} = ${P(A[1] + C[1])}. The fund's bid is ${P(B[0])}.\nSelling A and B brings in ${P(A[0])} + ${P(C[0])} = ${P(A[0] + C[0])}. The fund's ask is ${P(B[1])}.\n${right === 0 ? `Buy the fund and sell the shares: $${P(buyB)} a unit.` : right === 1 ? `Sell the fund and buy the shares: $${P(sellB)} a unit.` : "Neither way leaves a profit."}` });
      }
    }
    return out;
  }

  /* ---------- figures ---------- */
  const pt = (c, rr, a) => `${R(c[0] + rr * Math.cos(a), 1)},${R(c[1] + rr * Math.sin(a), 1)}`;
  const poly = (n, c, rr, turn) => Array.from({ length: n }, (_, i) => pt(c, rr, -Math.PI / 2 + (turn || 0) + i * 2 * Math.PI / n)).join(" ");
  function shape(s, c, z, fill, turn) {
    const cls = ["f0", "f1", "f2"][fill || 0], rot = turn ? ` transform="rotate(${turn} ${c[0]} ${c[1]})"` : "";
    if (s === "circle") return `<circle cx="${c[0]}" cy="${c[1]}" r="${z}" class="${cls}"${rot}/>`;
    if (s === "square") return `<rect x="${c[0] - z * .88}" y="${c[1] - z * .88}" width="${z * 1.76}" height="${z * 1.76}" class="${cls}"${rot}/>`;
    if (s === "plus") { const t = z * .36, x = c[0], y = c[1]; return `<path d="M${x - t} ${y - z}h${2 * t}v${z - t}h${z - t}v${2 * t}h${t - z}v${z - t}h${-2 * t}v${t - z}h${t - z}v${-2 * t}h${z - t}z" class="${cls}"${rot}/>`; }
    if (s === "star") return `<polygon points="${Array.from({ length: 10 }, (_, i) => pt(c, i % 2 ? z * .45 : z * 1.08, -Math.PI / 2 + i * Math.PI / 5)).join(" ")}" class="${cls}"${rot}/>`;
    if (s === "arrow") { const x = c[0], y = c[1]; return `<path d="M${x} ${y - z}l${z * .8} ${z * .85}h${-z * .45}v${z * 1.1}h${-z * .7}v${-z * 1.1}h${-z * .45}z" class="${cls}"${rot}/>`; }
    if (s === "flag") { const x = c[0], y = c[1]; return `<path d="M${x - z * .5} ${y + z}v${-2 * z}l${z * 1.4} ${z * .6}l${-z * 1.4} ${z * .6}" class="${cls}"${rot}/>`; }
    const n = { triangle: 3, diamond: 4, pentagon: 5, hexagon: 6 }[s];
    return `<polygon points="${poly(n, c, z * 1.08, 0)}" class="${cls}"${rot}/>`;
  }
  /* spec: list of [shape, x, y, size, fill, turn] on a 100 by 100 square */
  const fig = list => `<svg viewBox="0 0 100 100" class="fig" aria-hidden="true">${list.map(p => p[0] === "line" ? `<line x1="${p[1]}" y1="${p[2]}" x2="${p[3]}" y2="${p[4]}" class="ln"/>` : shape(p[0], [p[1], p[2]], p[3], p[4], p[5])).join("")}</svg>`;

  const FILLNAME = ["empty", "grey", "black"];
  function matrix(rng, n) {
    const r = kit(rng), out = [];
    while (out.length < n) {
      const level = out.length < n / 3 ? 2 : 3, turning = r.rng() < 0.45;
      const shapes = r.shuffle(turning ? ["arrow", "flag"] : ["circle", "square", "triangle", "diamond", "pentagon", "star"]);
      const attrs = r.shuffle(turning ? ["r", "f", "n"] : ["s", "f", "n"]).slice(0, level), rule = {}, words = [];
      const base = { s: shapes[0], f: r.int(0, 2), n: turning ? 1 : r.int(1, 2), r: 0 };
      attrs.forEach(a => {
        const vals = a === "s" ? shapes.slice(0, 3) : a === "f" ? r.shuffle([0, 1, 2]) : a === "n" ? r.pick([[1, 2, 3], [3, 2, 1]]) : null;
        if (a === "r") { const st = r.pick([45, 90, -45, -90]), rs = r.pick([0, 45, 90]); rule.r = (i, j) => (((i * rs + j * st) % 360) + 360) % 360; words.push(`the shape turns ${Math.abs(st)}° ${st > 0 ? "clockwise" : "anticlockwise"} at each step to the right`); return; }
        const kind = r.pick(a === "n" ? ["col", "row", "latin"] : ["row", "col", "latin", "latin"]), what = { s: "shape", f: "shading", n: "number of shapes" }[a];
        rule[a] = kind === "row" ? i => vals[i] : kind === "col" ? (i, j) => vals[j] : (i, j) => vals[(i + j) % 3];
        words.push(kind === "row" ? `the ${what} stays the same along each row` : kind === "col" ? `the ${what} stays the same down each column` : `each ${what === "number of shapes" ? "number" : what} appears once in every row and column`);
      });
      if (attrs.length < 2) continue;
      const cell = (i, j) => { const c = Object.assign({}, base); attrs.forEach(a => { c[a] = rule[a](i, j); }); return c; };
      const spec = c => { const pos = { 1: [[50, 50]], 2: [[30, 50], [70, 50]], 3: [[50, 27], [28, 68], [72, 68]] }[c.n], z = c.n === 1 ? 28 : 16; return pos.map(p => [c.s, p[0], p[1], z, c.f, c.r]); };
      const grid = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) grid.push(cell(i, j));
      const right = grid[8], key = c => JSON.stringify(spec(c)), opts = [right], tries = [];
      ["f", "n", turning ? "r" : "s"].forEach(a => { (a === "f" ? [0, 1, 2] : a === "n" ? [1, 2, 3] : a === "r" ? [0, 45, 90, 135, 180, 225, 270, 315] : shapes.slice(0, 4)).forEach(v => tries.push(Object.assign({}, right, { [a]: v }))); });
      attrs.forEach(a => attrs.forEach(b => { if (a !== b) tries.push(Object.assign({}, right, { [a]: grid[5][a], [b]: grid[7][b] })); }));
      r.shuffle(tries).forEach(c => { if (opts.length < 6 && !opts.some(o => key(o) === key(c))) opts.push(c); });
      if (opts.length < 6) continue;
      const o = r.shuffle(opts);
      out.push({ k: "mc", figs: 1, type: "Grids of shapes", q: "Which one completes the grid?", mat: grid.slice(0, 8).map(spec), opts: o.map(spec), a: o.indexOf(right), hint: "Follow one thing at a time: shape, then shading, then number or direction.", why: `Two or three things change at once: ${words.join("; ")}.` });
    }
    return out;
  }
  /* nine figures, one breaks the rule */
  const ODD = [
    r => { const d = r.pick([-1, 0, 1]), names = ["triangle", "square", "pentagon", "hexagon"], spot = [[50, 50], [40, 50], [60, 50], [50, 40], [50, 62], [40, 62], [60, 62], [40, 40]]; const g = (s, k) => [[names[s], 50, 50, 42, 0, 0]].concat(spot.slice(1, 1 + k).map(p => ["circle", p[0], p[1] + 2, 3.6, 2, 0])); const mk = () => { const s = r.int(0, 3); return g(s, s + 3 + d); }, bad = () => { const s = r.int(0, 3); return g(s, s + 3 + d + r.pick([-1, 1])); }; return [mk, bad, d === 0 ? "Each shape holds as many dots as it has sides." : `Each shape holds one dot ${d < 0 ? "fewer" : "more"} than it has sides.`]; },
    r => { const k = r.int(2, 4); const g = m => { const idx = r.shuffle([0, 1, 2, 3, 4, 5]); return idx.map((_, i) => ["circle", 25 + (i % 3) * 25, 36 + Math.floor(i / 3) * 28, 9, idx.indexOf(i) < m ? 2 : 0, 0]); }; return [() => g(k), () => g(k + r.pick([-1, 1])), `Every figure has exactly ${k} black circles.`]; },
    r => { const tip = r.rng() < 0.5; const g = ok => { const t = r.pick([0, 90, 180, 270]), a = (t - 90) * Math.PI / 180, s = (ok ? tip : !tip) ? 1 : -1; return [["arrow", 50, 50, 24, r.int(0, 1), t], ["circle", R(50 + s * 38 * Math.cos(a)), R(50 + s * 38 * Math.sin(a)), 6, 2, 0]]; }; return [() => g(true), () => g(false), `The dot is always at the ${tip ? "tip" : "tail"} of the arrow, whichever way it points.`]; },
    r => { const S = r.shuffle(["circle", "square", "triangle", "diamond"]), T = S.slice(0, 3); const g = ok => { const k = r.int(0, 2); let o = [T[k], T[(k + 1) % 3], T[(k + 2) % 3]]; if (!ok) o = [o[0], o[2], o[1]]; return o.map((s, i) => [s, [50, 73, 27][i], [26, 68, 68][i], 13, r.int(0, 1) * 2, 0]); }; return [() => g(true), () => g(false), `Going clockwise, the order is always ${T.join(", ")}.`]; },
    r => { const S = ["circle", "square", "triangle", "diamond", "pentagon"]; const g = ok => { const a = r.pick(S); let b = a; if (!ok) while (b === a) b = r.pick(S); return [[a, 50, 50, 40, 0, 0], [b, 50, a === "triangle" ? 56 : 50, 13, r.pick([1, 2]), 0]]; }; return [() => g(true), () => g(false), "The small shape inside is always the same as the big one."]; },
    r => { const big = r.rng() < 0.5; const g = ok => { const h = r.shuffle([18, 32, 48, 64]), t = h.indexOf(big ? 64 : 18), b = ok ? t : (t + r.int(1, 3)) % 4; return h.map((x, i) => ["square", 20 + i * 20, 84 - x / 2, 0, 0, 0, x]).map((p, i) => ["bar", p[1], h[i], i === b ? 2 : 0]); }; return [() => g(true), () => g(false), `The ${big ? "tallest" : "shortest"} bar is always the black one.`]; },
    r => { const tot = r.int(5, 6); const g = m => { const a = r.int(1, m - 1), left = Array.from({ length: a }, (_, i) => ["circle", 26, 20 + i * 14, 5, 2, 0]), right = Array.from({ length: m - a }, (_, i) => ["circle", 74, 20 + i * 14, 5, 2, 0]); return [["line", 50, 10, 50, 90]].concat(left, right); }; return [() => g(tot), () => g(tot + r.pick([-1, 1])), `The dots on both sides always add up to ${tot}.`]; }
  ];
  function ix(rng, n) {
    const r = kit(rng), out = []; let pool = [];
    while (out.length < n) {
      if (!pool.length) pool = r.shuffle(ODD);
      const [good, bad, why] = pool.pop()(r), at = r.int(0, 8), figs = Array.from({ length: 9 }, (_, i) => (i === at ? bad() : good()));
      out.push({ k: "mc", figs: 1, nine: 1, type: "Odd one out", q: "Eight follow one rule. Which one doesn't?", opts: figs, a: at, why, hint: "Compare two that look very different. What do they still share?" });
    }
    return out;
  }
  const SYM = ["circle", "triangle", "square", "plus", "star"];
  function switcher(rng, n) {
    const r = kit(rng), out = [], perm = () => r.shuffle([1, 2, 3, 4]), use = (row, c) => c.map(k => row[k - 1]), code = c => c.join("");
    while (out.length < n) {
      const i = out.length, lv = i < 5 ? 1 : i < 12 ? 2 : 3, start = r.shuffle(SYM).slice(0, 4), codes = Array.from({ length: lv }, perm);
      if (codes.some(c => code(c) === "1234")) continue;
      const end = codes.reduce(use, start), miss = lv === 1 ? 0 : r.int(0, lv - 1), right = codes[miss], opts = [right];
      while (opts.length < 3) { const c = perm(); if (!opts.some(o => code(o) === code(c))) opts.push(c); }
      const o = r.shuffle(opts), row = codes.slice(0, miss).reduce(use, start);
      let want = end; codes.slice(miss + 1).reverse().forEach(c => { const back = []; c.forEach((k, j) => { back[k - 1] = want[j]; }); want = back; });
      out.push({ k: "mc", type: `Codes, ${lv} step${lv > 1 ? "s" : ""}`, q: "Which code is missing?", sw: { start, end, codes: codes.map((c, j) => (j === miss ? null : code(c))) }, opts: o.map(code), a: o.indexOf(right), hint: "Number the shapes in the row above the gap 1 to 4. Then read off the numbers in the row below.", why: `Above the gap: ${row.join(", ")}. Number them 1 to 4.\nBelow the gap: ${want.join(", ")}. That reads ${code(right)}.${lv > 1 ? "\nTo find the row below the gap, work the later codes backwards from the end." : ""}` });
    }
    return out;
  }
  /* fill the grid so that no symbol repeats in a row or column */
  function solvable(g, N) {
    let best = null, opts = null;
    for (let i = 0; i < N * N; i++) if (g[i] < 0) {
      const used = new Set(); for (let k = 0; k < N; k++) { used.add(g[Math.floor(i / N) * N + k]); used.add(g[k * N + i % N]); }
      const o = []; for (let s = 0; s < N; s++) if (!used.has(s)) o.push(s);
      if (best === null || o.length < opts.length) { best = i; opts = o; }
    }
    if (best === null) return true;
    for (const s of opts) { g[best] = s; const ok = solvable(g, N); g[best] = -1; if (ok) return true; }
    return false;
  }
  function gaps(rng, n) {
    const r = kit(rng), out = [];
    while (out.length < n) {
      const N = out.length < 6 ? 4 : 5, rows = r.shuffle([...Array(N).keys()]), cols = r.shuffle([...Array(N).keys()]), syms = r.shuffle([...Array(N).keys()]);
      const full = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) full.push(syms[(rows[i] + cols[j]) % N]);
      const at = r.int(0, N * N - 1), g = full.slice(); g[at] = -1;
      const only = () => { for (let s = 0; s < N; s++) if (s !== full[at]) { const t = g.slice(), i = Math.floor(at / N), j = at % N; let clash = false; for (let k = 0; k < N; k++) clash = clash || t[i * N + k] === s || t[k * N + j] === s; if (clash) continue; t[at] = s; if (solvable(t, N)) return false; } return true; };
      const target = N === 4 ? r.int(6, 8) : r.int(10, 13); let left = N * N - 1;
      for (const c of r.shuffle([...Array(N * N).keys()])) { if (c === at || left <= target) continue; const was = g[c]; g[c] = -1; if (only()) left--; else g[c] = was; }
      const i = Math.floor(at / N), j = at % N, seen = uniq([...Array(N).keys()].flatMap(k => [g[i * N + k], g[k * N + j]]).filter(x => x >= 0)).map(x => SYM[x]);
      out.push({ k: "mc", figs: 1, type: `Symbol grid, ${N} by ${N}`, q: "Which symbol goes where the question mark is? No symbol repeats in a row or column.", gap: { N, cells: g, at }, opts: [...Array(N).keys()].map(s => [[SYM[s], 50, 50, 30, 1, 0]]), a: full[at], hint: "Cross off what's already in that row and that column. If two are left, fill in a nearby cell first.", why: seen.length >= N - 1 ? `Its row and column already have ${seen.join(", ")}. Only the ${SYM[full[at]]} is left.` : `Its row and column rule out ${seen.length ? seen.join(", ") : "nothing yet"}. Fill in the cells with only one choice first, and the ${SYM[full[at]]} is the only one that works.`, sol: full });
    }
    return out;
  }

  /* ---------- Aon style: true, false or cannot say, from tables in tabs ---------- */
  function aonNum(rng, n) {
    const r = kit(rng), co = r.pick(["Marlow Foods", "Tidewell Paper", "Corvane Tools"]), Y = ["2023", "2024", "2025"], reg = r.shuffle(["North", "South", "East", "West", "Export"]).slice(0, 4);
    const sales = reg.map(() => { const a = r.int(20, 90); return [a, a + r.int(-12, 18), 0].map((x, i, z) => (i < 2 ? x : z[1] + r.int(-12, 20))); });
    const dept = ["Production", "Sales", "Office", "Transport"], staff = dept.map(() => { const a = r.int(30, 220); return [a, Math.max(12, a + r.int(-30, 40))]; });
    const prod = ["Basic", "Classic", "Premium"], pr = prod.map((_, i) => [r.int(12, 60) * 100, r.int(4, 9) + i * r.int(4, 9), 0]).map(x => [x[0], x[1], R(x[1] * r.pick([.45, .5, .6, .7]), 1)]);
    let sh = [r.int(20, 34), r.int(14, 26), r.int(10, 18), 0]; sh[3] = 100 - sh[0] - sh[1] - sh[2]; const cost = ["Materials", "Wages", "Transport", "Other"], total = r.int(8, 24) * 10;
    const site = ["Alder", "Birch", "Cedar"], st = site.map(() => [r.int(4, 24), r.int(200, 900), r.int(1, 12)]);
    const tabs = [
      { name: "Sales", ex: { kind: "table", title: `${co}: sales by region ($m)`, cols: ["Region"].concat(Y), rows: reg.map((x, i) => [x].concat(sales[i].map(String))) } },
      { name: "Staff", ex: { kind: "table", title: "Number of staff at year end", cols: ["Department", "2024", "2025"], rows: dept.map((x, i) => [x].concat(staff[i].map(String))) } },
      { name: "Products", ex: { kind: "table", title: "Products, 2025", cols: ["Product", "Units sold", "Price ($)", "Cost to make ($)"], rows: prod.map((x, i) => [x, f(pr[i][0]), String(pr[i][1]), String(pr[i][2])]) } },
      { name: "Costs", ex: { kind: "bars1", title: `Share of 2025 costs (%). Total: $${total}m`, rows: cost.map((x, i) => [x, sh[i]]) } },
      { name: "Sites", ex: { kind: "table", title: "Factories, 2025", cols: ["Site", "Age (years)", "Tonnes a week", "Days lost to repairs"], rows: site.map((x, i) => [x].concat(st[i].map(String))) } }
    ];
    const out = [], used = new Set(), yes = () => r.rng() < 0.5;
    const add = (tab, type, s, a, why) => { if (used.has(s)) return; used.add(s); out.push({ k: "tfc", type, q: s, tab, a, why }); };
    const sum = (a, j) => a.reduce((x, y) => x + y[j], 0);
    const makers = [
      () => { const i = r.int(0, 3), j = r.int(0, 1), g = (sales[i][j + 1] / sales[i][j] - 1) * 100, t = yes(), lim = Math.max(1, Math.round(Math.abs(g)) + (t ? -2 : 2)); if (Math.abs(g) < 4 || near(Math.abs(g), lim, 0.4)) return; add(0, "Percentage change", `Sales in ${reg[i]} ${g > 0 ? "rose" : "fell"} by more than ${lim}% from ${Y[j]} to ${Y[j + 1]}.`, Math.abs(g) > lim ? "T" : "F", `${sales[i][j]} to ${sales[i][j + 1]} is ${f(Math.abs(g), 1)}%.`); },
      () => { const i = r.int(0, 3), j = r.int(0, 2), t = sum(sales, j), p = sales[i][j] / t * 100, lim = r.pick([20, 25, 30, 33]); if (near(p, lim, 0.7)) return; add(0, "Share of a total", `${reg[i]} made up more than ${lim === 33 ? "a third" : lim + "%"} of total sales in ${Y[j]}.`, p > (lim === 33 ? 33.34 : lim) ? "T" : "F", `${sales[i][j]} ÷ ${t} = ${f(p, 1)}%.`); },
      () => { const [a, b] = r.shuffle([0, 1, 2, 3]), j = r.int(0, 2), d = sales[a][j] - sales[b][j]; if (Math.abs(d) < 3) return; const x = Math.abs(d) + r.pick([0, 0, 3, -2]); add(0, "Comparing", `In ${Y[j]}, ${reg[a]} sold $${x}m ${d > 0 || yes() ? "more" : "less"} than ${reg[b]}.`, null, null); const q = out[out.length - 1]; if (q && q.a === null) { const more = / more than /.test(q.q), ok = more ? d === x : -d === x; q.a = ok ? "T" : "F"; q.why = `${reg[a]} ${sales[a][j]}, ${reg[b]} ${sales[b][j]}.`; } },
      () => { const j = r.int(0, 1), a = sum(sales, j), b = sum(sales, j + 1); if (Math.abs(a - b) < 2) return; const up = yes(); add(0, "Totals", `Total sales ${up ? "rose" : "fell"} between ${Y[j]} and ${Y[j + 1]}.`, (b > a) === up ? "T" : "F", `Total: ${a} to ${b}.`); },
      () => { const i = r.int(0, 3); add(0, "Not given", `Profit in ${reg[i]} was higher in 2025 than in 2024.`, "C", "The tabs give sales by region, not profit."); },
      () => { const i = r.int(0, 3); add(0, "Not given", `Sales in ${reg[i]} will be higher in 2026 than in 2025.`, "C", "Nothing in the tabs covers 2026."); },
      () => { const i = r.int(0, 3), d = staff[i][1] - staff[i][0]; if (!d) return; const x = Math.abs(d) + r.pick([0, 0, 2]); add(1, "Comparing", `${dept[i]} ${d > 0 ? "gained" : "lost"} ${x} staff in total from 2024 to 2025.`, x === Math.abs(d) ? "T" : "F", `${staff[i][0]} to ${staff[i][1]} is ${Math.abs(d)}.`); },
      () => { const i = r.int(0, 3), t = sum(staff, 1), p = staff[i][1] / t * 100, lim = r.pick([10, 20, 25, 40, 50]); if (near(p, lim, 0.8)) return; add(1, "Share of a total", `In 2025, ${dept[i]} had ${yes() ? "more" : "fewer"} than ${lim}% of all staff.`, null, null); const q = out[out.length - 1]; if (q && q.a === null) { q.a = (/ more than /.test(q.q) ? p > lim : p < lim) ? "T" : "F"; q.why = `${staff[i][1]} ÷ ${t} = ${f(p, 1)}%.`; } },
      () => { const t = sum(sales, 2) * 1e6, s = sum(staff, 1), v = t / s / 1000, lim = Math.round(v / 50) * 50 + (yes() ? 50 : -50); if (near(v, lim, 12) || lim <= 0) return; add(1, "Across two tabs", `In 2025, sales for each member of staff were over $${f(lim)},000.`, v > lim ? "T" : "F", `$${sum(sales, 2)}m ÷ ${s} staff = about $${f(v)},000.`); },
      () => { add(1, "Not given", `Office staff are paid more than transport staff on average.`, "C", "Pay for each department isn't shown."); },
      () => { const i = r.int(0, 3); add(1, "Not given", `Some ${dept[i].toLowerCase()} staff work part time.`, "C", "The tab only gives numbers of staff."); },
      () => { const [a, b] = r.shuffle([0, 1, 2]), x = pr[a][0] * pr[a][1], y = pr[b][0] * pr[b][1]; if (near(x / y, 1, 0.05)) return; add(2, "Two steps", `${prod[a]} brought in more money than ${prod[b]} in 2025.`, x > y ? "T" : "F", `${prod[a]}: $${f(x)}. ${prod[b]}: $${f(y)}.`); },
      () => { const i = r.int(0, 2), m = (pr[i][1] - pr[i][2]) / pr[i][1] * 100, lim = r.pick([30, 40, 45, 50, 55]); if (near(m, lim, 1)) return; add(2, "Two steps", `The profit on each ${prod[i]} is over ${lim}% of its price.`, m > lim ? "T" : "F", `(${pr[i][1]} − ${pr[i][2]}) ÷ ${pr[i][1]} = ${f(m, 0)}%.`); },
      () => { const i = r.int(0, 2), v = pr[i][0] * (pr[i][1] - pr[i][2]), lim = Math.round(v / 1000 + (yes() ? 3 : -3)); if (lim < 1) return; add(2, "Two steps", `${prod[i]} made more than $${f(lim)},000 after the cost to make it.`, v > lim * 1000 ? "T" : "F", `${f(pr[i][0])} × (${pr[i][1]} − ${pr[i][2]}) = $${f(v)}.`); },
      () => { add(2, "Not given", `Customers rate Premium higher than Classic.`, "C", "There are no ratings in the tabs."); },
      () => { const i = r.int(0, 2); add(2, "Not given", `More ${prod[i]} units were sold in 2025 than in 2024.`, "C", "Units are given for 2025 only."); },
      () => { const i = r.int(0, 3), v = total * sh[i] / 100, lim = R(v + (yes() ? -1.5 : 1.5), 0); if (near(v, lim, 0.3)) return; add(3, "Percent of a total", `${cost[i]} cost more than $${lim}m in 2025.`, v > lim ? "T" : "F", `${sh[i]}% × $${total}m = $${f(v, 1)}m.`); },
      () => { const [a, b] = r.shuffle([0, 1, 2, 3]), s = sh[a] + sh[b]; if (near(s, 50, 1)) return; add(3, "Share of a total", `${cost[a]} and ${cost[b].toLowerCase()} together make up more than half of costs.`, s > 50 ? "T" : "F", `${sh[a]}% + ${sh[b]}% = ${s}%.`); },
      () => { const s = sum(sales, 2); if (near(s, total, 2)) return; add(3, "Across two tabs", `Total sales were higher than total costs in 2025.`, s > total ? "T" : "F", `Sales $${s}m, costs $${total}m.`); },
      () => { const i = r.int(0, 3); add(3, "Not given", `${cost[i]} costs went up between 2024 and 2025.`, "C", "Costs are shown for 2025 only."); },
      () => { const [a, b] = r.shuffle([0, 1, 2]); if (st[a][0] === st[b][0]) return; add(4, "Comparing", `${site[a]} is older than ${site[b]}.`, st[a][0] > st[b][0] ? "T" : "F", `${site[a]}: ${st[a][0]} years. ${site[b]}: ${st[b][0]} years.`); },
      () => { const i = r.int(0, 2), t = sum(st, 1), p = st[i][1] / t * 100; if (near(p, 33.3, 1)) return; add(4, "Share of a total", `${site[i]} makes over a third of all weekly output.`, p > 33.34 ? "T" : "F", `${st[i][1]} ÷ ${f(t)} = ${f(p, 0)}%.`); },
      () => { const o = [0, 1, 2].sort((a, b) => st[b][0] - st[a][0]), l = [0, 1, 2].sort((a, b) => st[b][2] - st[a][2]); if (st[l[0]][2] === st[l[1]][2] || st[o[0]][0] === st[o[1]][0]) return; add(4, "Comparing", "The oldest site lost the most days to repairs.", o[0] === l[0] ? "T" : "F", `Oldest: ${site[o[0]]}. Most days lost: ${site[l[0]]}, with ${st[l[0]][2]}.`); },
      () => { const i = r.int(0, 2); add(4, "Not given", `${site[i]} has more staff than the other two sites.`, "C", "Staff are split by department, not by site."); },
      () => { add(4, "Not given", "Repairs cost more at the oldest site.", "C", "Days are given, not costs."); }
    ];
    let guard = 0; while (out.length < n && guard++ < 60) for (const m of r.shuffle(makers)) if (out.length < n) m();
    return { tabs, qs: out.map(q => Object.assign(q, { why: q.why + ` (${tabs[q.tab].name} tab)` })) };
  }

  /* ---------- SHL interactive style ---------- */
  const NAMES = ["Amir", "Bella", "Carlos", "Dana", "Eva", "Farid", "Grace", "Hana"];
  const permute = a => (a.length < 2 ? [a] : a.flatMap((x, i) => permute(a.slice(0, i).concat(a.slice(i + 1))).map(p => [x].concat(p))));
  function puzzle(rng, race) {
    const r = kit(rng), N = 5, who = r.shuffle(NAMES).slice(0, N).sort(), days = race ? ["1st", "2nd", "3rd", "4th", "5th"] : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], all = permute([0, 1, 2, 3, 4]), truth = r.pick(all), clues = [];
    const add = (s, t) => { if (t(truth)) clues.push([s, t]); };
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) if (a !== b) {
      add(race ? `${who[a]} finished ahead of ${who[b]}.` : `${who[a]} has an earlier day than ${who[b]}.`, p => p[a] < p[b]);
      add(race ? `${who[b]} came straight after ${who[a]}.` : `${who[b]} is on the day straight after ${who[a]}.`, p => p[b] === p[a] + 1);
      add(race ? `Exactly one person finished between ${who[a]} and ${who[b]}.` : `There is exactly one day between ${who[a]} and ${who[b]}.`, p => Math.abs(p[a] - p[b]) === 2);
    }
    for (let a = 0; a < N; a++) for (let d = 0; d < N; d++) { add(race ? `${who[a]} did not come ${days[d]}.` : `${who[a]} can't do ${days[d]}.`, p => p[a] !== d); if (d < N - 1) add(race ? `${who[a]} came ${days[d]} or ${days[(d + 2) % N]}.` : `${who[a]} is on ${days[d]} or ${days[(d + 2) % N]}.`, p => p[a] === d || p[a] === (d + 2) % N); }
    let left = all, use = [];
    for (const c of r.shuffle(clues)) { const next = left.filter(c[1]); if (next.length < left.length) { left = next; use.push(c); } if (left.length === 1) break; }
    for (const c of use.slice()) { const rest = use.filter(x => x !== c); if (all.filter(p => rest.every(x => x[1](p))).length === 1) use = rest; }
    const order = truth.map((d, i) => [d, i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    return { who, days, truth, order, clues: use.map(c => c[0]) };
  }
  function shlMix(rng) {
    const r = kit(rng), out = [];
    const numRank = () => {
      const kind = r.pick(["margin", "growth", "head"]), nm = r.shuffle(["Aldgate", "Bexley", "Camden", "Dalston", "Ealing", "Fulham"]).slice(0, 4), rows = nm.map(() => { const s = r.int(20, 95) * 10; return kind === "margin" ? [s, R(s * r.int(6, 38) / 100)] : kind === "growth" ? [s, R(s * (1 + r.int(-14, 32) / 100))] : [s, r.int(8, 40)]; }), v = rows.map(x => (kind === "margin" ? x[1] / x[0] : kind === "growth" ? x[1] / x[0] - 1 : x[0] / x[1]));
      const s = v.slice().sort((a, b) => a - b); if (s.some((x, i) => i && Math.abs(x - s[i - 1]) < (kind === "head" ? 1.2 : 0.012))) return numRank();
      const a = [0, 1, 2, 3].sort((i, j) => v[j] - v[i]), lab = { margin: ["Sales ($000)", "Profit ($000)"], growth: ["Sales last year ($000)", "Sales this year ($000)"], head: ["Sales ($000)", "Staff"] }[kind];
      return { k: "order", type: "Rank by a calculation", q: `Rank the shops from highest to lowest by ${{ margin: "profit margin (profit ÷ sales)", growth: "percentage growth in sales", head: "sales for each member of staff" }[kind]}.`, items: nm, a, ex: { kind: "table", title: "Shops", cols: ["Shop"].concat(lab), rows: nm.map((x, i) => [x, String(rows[i][0]), String(rows[i][1])]) }, hint: "Work out one number for each shop before you move anything.", why: a.map(i => `${nm[i]}: ${kind === "head" ? "$" + f(v[i], 1) + "k" : f(v[i] * 100, 1) + "%"}`).join("\n") };
    };
    const numFill = () => {
      const t = r.int(4, 12) * 60, p = r.shuffle([[2, 3, 5], [1, 2, 3], [3, 4, 5], [1, 4, 5], [2, 3, 7]])[0], s = p.reduce((a, b) => a + b, 0), v = p.map(x => t * x / s); if (v.some(x => x % 5)) return numFill();
      const nm = r.shuffle(["Design", "Sales", "Support", "Legal", "Data"]).slice(0, 3);
      return { k: "fields", type: "Set the bars", q: `A budget of $${t}k is split between ${nm[0]}, ${nm[1]} and ${nm[2]} in the ratio ${p.join(" : ")}. Set each bar.`, fields: nm.map((x, i) => ({ l: x, val: v[i], tol: 0.01, min: 0, max: Math.round(t * 0.75 / 10) * 10, step: 5, unit: "k", why: `${p[i]} ÷ ${s} × ${t} = ${v[i]}.` })), why: `There are ${s} parts, so each part is ${f(t / s, t % s ? 1 : 0)}.`, hint: "Add up the parts of the ratio first." };
    };
    const numTable = () => {
      const a = [r.int(12, 40) * 5, r.int(12, 40) * 5, r.int(12, 40) * 5], pr = [r.int(4, 18), r.int(4, 18), r.int(4, 18)], tot = a.reduce((x, y) => x + y, 0), rev = a.map((x, i) => x * pr[i]), rt = rev.reduce((x, y) => x + y, 0);
      return { k: "fields", type: "Complete the table", q: "Fill in the three missing numbers.", ex: { kind: "table", title: "Orders", cols: ["Item", "Units", "Price", "Revenue"], rows: [["Cables", String(a[0]), "$" + pr[0], "A"], ["Mounts", "B", "$" + pr[1], "$" + f(rev[1])], ["Lamps", String(a[2]), "C", "$" + f(rev[2])], ["Total", f(tot), "", "$" + f(rt)]] }, fields: [{ l: "A: revenue from cables ($)", val: rev[0], tol: 0.5, why: `${a[0]} × ${pr[0]} = ${f(rev[0])}.` }, { l: "B: units of mounts", val: a[1], tol: 0.01, why: `${f(rev[1])} ÷ ${pr[1]} = ${a[1]}.` }, { l: "C: price of a lamp ($)", val: pr[2], tol: 0.01, why: `${f(rev[2])} ÷ ${a[2]} = ${pr[2]}.` }], why: "Each missing number needs one step.", hint: "Units × price = revenue. Turn it round for B and C." };
    };
    const ind = () => {
      const L = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", dl = r.int(2, 4), a = r.int(0, 5), b = r.int(2, 12), g = r.pick(["add", "grow", "dbl"]), d = r.int(2, 6), num = i => (g === "add" ? b + d * i : g === "grow" ? b + d * i + i * (i - 1) / 2 : b * 2 ** i), len = 4, term = i => L[a + dl * i] + num(i);
      const right = term(len), w = r.shuffle([L[a + dl * len + 1] + num(len), L[a + dl * len] + (num(len) + 1), L[a + dl * len - 1] + num(len), L[a + dl * len] + (num(len) - 2), L[a + dl * len + 1] + (num(len) + 1)]).filter(x => x !== right).slice(0, 4), o = r.shuffle([right].concat(w));
      return { k: "mc", type: "Letter and number patterns", q: "What comes next?", seq: Array.from({ length: len }, (_, i) => term(i)), opts: o, a: o.indexOf(right), hint: "Follow the letters and the numbers separately.", why: `Letters move on by ${dl}. Numbers: ${g === "add" ? `add ${d} each time` : g === "grow" ? `the gaps start at ${d} and grow by 1` : "double each time"}.\nNext: ${right}.` };
    };
    const ded = i => {
      const race = i % 2 === 0, z = puzzle(rng, race);
      return race ? { k: "order", type: "Put people in order", q: `Five people ran a race.\n${z.clues.join("\n")}\nPut them in finishing order.`, items: z.who, a: z.order, hint: "Start with the clue that leaves the fewest places.", why: "Order: " + z.order.map(x => z.who[x]).join(", ") + "." }
        : { k: "assign", type: "Fill the schedule", q: `Five people each take one shift from Monday to Friday.\n${z.clues.join("\n")}\nWho works on which day?`, who: z.who, slots: ["Mon", "Tue", "Wed", "Thu", "Fri"], a: z.truth, hint: "Start with the clue that leaves the fewest days.", why: z.order.map((x, d) => `${z.days[d]}: ${z.who[x]}`).join("\n") };
    };
    const num = [numRank, numFill, numTable, numRank, numTable, numFill, numRank, numTable];
    for (let i = 0; i < 8; i++) { out.push(num[i]()); out.push(i % 4 === 3 ? matrix(rng, 1)[0] : ind()); out.push(ded(i)); }
    return out;
  }

  /* ---------- banking sums ---------- */
  const T = (type, q, val, tol, ans, hint, why, x) => Object.assign({ k: "type", type, q, val, tol, ans, hint, why }, x);
  const IB = [
    r => { const d = r.int(2, 12) * 10, t = r.pick([20, 25, 30]); return T("Three statements", `Depreciation rises by $${d}m and the tax rate is ${t}%. By how many $ million does cash change?`, d * t / 100, 0.01, `up $${f(d * t / 100, 1)}m`, "Work out the drop in net income, then add back all of the depreciation.", `Net income: −${d} × (1 − ${t}%) = −${f(d * (1 - t / 100), 1)}.\nAdd back ${d}: cash rises by $${f(d * t / 100, 1)}m.`, { signless: 1 }); },
    r => { const sh = r.int(8, 60) * 10, p = r.int(5, 48), debt = r.int(10, 90) * 10, cash = r.int(5, 40) * 10, mi = r.pick([0, 0, 40, 60]); const ev = sh * p + debt + mi - cash; return T("Enterprise value", `A company has ${sh}m shares at $${p}, debt of $${f(debt)}m, cash of $${cash}m${mi ? ` and minority interest of $${mi}m` : ""}. What is its enterprise value, in $ million?`, ev, 1, `$${f(ev)}m`, "Start from the value of the shares. Add what others are owed and take off cash.", `Shares: ${sh} × ${p} = ${f(sh * p)}.\n+ ${f(debt)} debt${mi ? ` + ${mi} minority interest` : ""} − ${cash} cash = $${f(ev)}m.`); },
    r => { const e = r.int(8, 40) * 10, m = r.int(6, 13), debt = r.int(10, 60) * 10, cash = r.int(3, 20) * 10, sh = r.pick([50, 80, 100, 120, 200]), v = (e * m - debt + cash) / sh; if (v < 4) return IB[2](r); return T("Valuation", `Similar companies trade at ${m}x EBITDA. The target has EBITDA of $${e}m, debt of $${debt}m, cash of $${cash}m and ${sh}m shares. What is it worth a share, in dollars?`, v, 0.03, `$${f(v, 2)}`, "Enterprise value first, then equity value, then divide by shares.", `Enterprise value: ${e} × ${m} = ${f(e * m)}.\nEquity: ${f(e * m)} − ${debt} + ${cash} = ${f(e * m - debt + cash)}.\n÷ ${sh} = $${f(v, 2)}.`); },
    r => { const c = r.int(4, 30) * 10, g = r.pick([2, 2.5, 3]), w = r.pick([8, 9, 10, 11]), v = c * (1 + g / 100) / ((w - g) / 100); return T("DCF", `Free cash flow in the final year is $${c}m. It then grows at ${g}% forever, and WACC is ${w}%. What is the terminal value at the end of that year, in $ million?`, v, v * 0.006, `$${f(v)}m`, "Next year's cash flow ÷ (WACC − growth).", `${c} × ${1 + g / 100} = ${f(c * (1 + g / 100), 2)} next year.\n÷ (${w}% − ${g}%) = $${f(v)}m. Leaving out the extra year of growth is the usual mistake.`); },
    r => { const E = r.pick([50, 60, 70, 75, 80]), ke = r.int(9, 13), kd = r.int(4, 8), t = r.pick([25, 30]), v = E / 100 * ke + (100 - E) / 100 * kd * (1 - t / 100); return T("DCF", `A company is ${E}% equity and ${100 - E}% debt. Its cost of equity is ${ke}%, its cost of debt is ${kd}% before tax, and the tax rate is ${t}%. What is WACC, as a percentage with one decimal place?`, v, 0.06, `${f(v, 1)}%`, "Weight each cost by its share. Only debt gets the tax saving.", `Equity: ${E}% × ${ke}% = ${f(E / 100 * ke, 2)}%.\nDebt: ${100 - E}% × ${kd}% × (1 − ${t}%) = ${f((100 - E) / 100 * kd * (1 - t / 100), 2)}%.\nTotal ${f(v, 1)}%.`, { pct100: 1 }); },
    r => { const bn = r.int(10, 40) * 10, bs = r.pick([100, 200, 250]), p = r.pick([20, 25, 40, 50]), tn = r.int(3, 12) * 10, pe = r.int(8, 24), ns = tn * pe / p, e0 = bn / bs, e1 = (bn + tn) / (bs + ns), v = (e1 / e0 - 1) * 100; if (Math.abs(v) < 1) return IB[5](r); return T("M&A", `A buyer earns $${bn}m and has ${bs}m shares at $${p}. It buys a target that earns $${tn}m for ${pe} times earnings, paying with new shares. There are no synergies. By what percentage do earnings per share change? One decimal place.`, v, 0.25, `${v > 0 ? "up" : "down"} ${f(Math.abs(v), 1)}%`, "New shares = price ÷ share price. Then add the profits and divide by all shares.", `Price: ${tn} × ${pe} = ${f(tn * pe)}. New shares: ${f(tn * pe)} ÷ ${p} = ${f(ns, 1)}m.\nEPS before: ${f(e0, 3)}. After: ${bn + tn} ÷ ${f(bs + ns, 1)} = ${f(e1, 3)}.\n${v > 0 ? "Up" : "Down"} ${f(Math.abs(v), 1)}%. The buyer's P/E is ${f(p / e0, 1)} against ${pe} for the target.`, { signless: 1 }); },
    r => { const o = r.int(2, 12), k = r.int(8, 20), p = k + r.int(4, 20), sh = r.pick([80, 100, 150]), v = sh + o - o * k / p; return T("Valuation", `A company has ${sh}m shares at $${p}, and ${o}m options that let holders buy at $${k}. How many diluted shares are there, in millions? Use the treasury stock method, one decimal place.`, v, 0.06, `${f(v, 1)}m`, "The company uses the money from the options to buy shares back at today's price.", `Money in: ${o} × ${k} = ${o * k}. Shares bought back: ${o * k} ÷ ${p} = ${f(o * k / p, 2)}m.\n${sh} + ${o} − ${f(o * k / p, 2)} = ${f(v, 1)}m.`); },
    r => { const e = r.int(20, 60) * 10, d = r.int(3, 12) * 10, cx = r.int(4, 14) * 10, w = r.int(-4, 6) * 5, t = r.pick([25, 30]), v = e * (1 - t / 100) + d - cx - w; return T("DCF", `EBIT is $${e}m, D&A is $${d}m, capex is $${cx}m, working capital ${w < 0 ? "falls" : "rises"} by $${Math.abs(w)}m, and the tax rate is ${t}%. What is unlevered free cash flow, in $ million?`, v, 0.3, `$${f(v, 1)}m`, "Tax the EBIT, add back D&A, take off capex and the rise in working capital.", `${e} × (1 − ${t}%) = ${f(e * (1 - t / 100), 1)}.\n+ ${d} − ${cx} ${w < 0 ? "+" : "−"} ${Math.abs(w)} = $${f(v, 1)}m.`); }
  ];
  const irr = (m, y) => (m ** (1 / y) - 1) * 100;
  const PE = [
    r => { const [m, y] = r.pick([[2, 3], [2, 4], [2, 5], [2.5, 5], [3, 5], [3, 4], [1.5, 3], [2.5, 4], [3, 7], [1.8, 4]]); return T("Returns", `A fund makes ${m}x its money in ${y} years. What is the IRR, as a percentage? Within one point is fine.`, irr(m, y), 1.05, `${f(irr(m, y), 1)}%`, "Doubling takes about 72 ÷ rate years. Tripling takes about 114 ÷ rate.", `${m}^(1/${y}) − 1 = ${f(irr(m, y), 1)}%.`, { pct100: 1 }); },
    r => { const e = r.int(4, 16) * 10, m = r.int(7, 12), l = r.int(3, 6), v = e * m - e * l, eq = v / (e * m) * 100; return T("Structure", `A fund buys a company with EBITDA of $${e}m at ${m}.0x, using debt of ${l}.0x. Leave out fees. What percentage of the price is equity?`, eq, 0.6, `${f(eq, 1)}%`, "You don't need the $: use the multiples.", `(${m} − ${l}) ÷ ${m} = ${f(eq, 1)}%.`, { pct100: 1 }); },
    r => { const e0 = r.int(4, 10) * 10, e1 = e0 + r.int(2, 6) * 10, m = r.int(7, 11), l = r.int(3, 5), pay = r.int(3, 9) * 10, d0 = e0 * l; if (pay >= d0) return PE[2](r); const q0 = e0 * m - d0, q1 = e1 * m - (d0 - pay), v = q1 / q0; return T("Returns", `A fund pays ${m}.0x EBITDA of $${e0}m with ${l}.0x of debt. In five years EBITDA is $${e1}m and $${pay}m of debt has been paid off. It sells at ${m}.0x. What is the MOIC? One decimal place.`, v, 0.06, `${f(v, 1)}x`, "Equity in, equity out, then divide.", `In: ${e0 * m} − ${d0} = ${q0}.\nOut: ${e1 * m} − ${d0 - pay} = ${q1}.\n${q1} ÷ ${q0} = ${f(v, 2)}x, or about ${f(irr(v, 5), 0)}% a year.`); },
    r => { const e0 = r.int(4, 10) * 10, e1 = e0 + r.int(2, 6) * 10, m = r.int(7, 11), pay = r.int(4, 16) * 10, g = (e1 - e0) * m, v = g / (g + pay) * 100; return T("Returns", `EBITDA grew from $${e0}m to $${e1}m, the fund bought and sold at ${m}.0x, and debt fell by $${pay}m. What percentage of the gain came from EBITDA growth?`, v, 0.7, `${f(v, 0)}%`, "Gain from growth = extra EBITDA × multiple. The rest is debt paid off.", `Growth: ${e1 - e0} × ${m} = ${g}. Debt: ${pay}. Same multiple, so nothing from that.\n${g} ÷ ${g + pay} = ${f(v, 0)}%.`, { pct100: 1 }); },
    r => { const p = r.int(5, 20) * 10, i = r.pick([8, 10, 12, 14]), y = r.int(3, 5), v = p * (1 + i / 100) ** y; return T("Structure", `A $${p}m loan charges ${i}% PIK interest. How much is owed after ${y} years, in $ million?`, v, v * 0.008, `$${f(v, 1)}m`, "The interest is added to the loan, so it earns interest too.", `${p} × ${1 + i / 100}^${y} = $${f(v, 1)}m.`); },
    r => { const e = r.int(4, 12) * 10, m = r.int(6, 9), a = r.int(1, 4) * 5, am = r.int(4, 5), M = m + r.int(1, 3); const v = (e + a) * M / ((e * m + a * am)); return T("Screening", `A platform with $${e}m of EBITDA was bought at ${m}.0x. It then buys small firms with $${a}m of EBITDA at ${am}.0x. The group is now valued at ${M}.0x. What is its value divided by everything paid? Two decimal places.`, v, 0.02, `${f(v, 2)}x`, "Add up the EBITDA, apply the new multiple, then divide by the total price paid.", `Value: ${e + a} × ${M} = ${(e + a) * M}. Paid: ${e * m} + ${a * am} = ${e * m + a * am}.\nRatio: ${f(v, 2)}x, before any growth.`); }
  ];
  const calcSet = (rng, makers, n, w) => { const r = kit(rng), out = []; let pool = []; while (out.length < n) { if (!pool.length) pool = r.shuffle(makers); out.push(pool.pop()(r)); } return out; };

  /* paper LBO: the engine, then the question */
  function lboRun(p) {
    const rows = []; let debt = p.e0 * p.lev, e = p.e0;
    for (let y = 1; y <= 5; y++) { e = p.grow ? e * (1 + p.grow / 100) : e + p.add; const int = debt * p.rate / 100, pbt = e - p.da - int, tax = pbt * p.tax / 100, fcf = pbt - tax + p.da - p.capex - p.nwc; debt -= fcf; rows.push({ y, e, int, pbt, tax, fcf, debt }); }
    const price = p.e0 * p.mult, d0 = p.e0 * p.lev, eq = price - d0, exit = e * p.exit, eq1 = exit - debt, moic = eq1 / eq;
    return { rows, price, d0, eq, exit, eq1, moic, irr: irr(moic, 5), debt };
  }
  function paper(rng) {
    const r = kit(rng); let p, z;
    for (;;) {
      const e0 = r.pick([40, 50, 60, 80, 100, 120]), mult = r.int(8, 11), da = Math.round(e0 * r.pick([.1, .15, .2]));
      p = { e0, mult, lev: r.int(4, 6), rate: r.pick([6, 8, 10]), add: Math.round(e0 * r.pick([.05, .1, .15])), da, capex: da + r.pick([0, 0, Math.round(e0 * .05)]), nwc: r.pick([0, 0, Math.max(1, Math.round(e0 * .02))]), tax: r.pick([25, 30]), exit: mult + r.pick([0, 0, 0, -1, 1]) };
      z = lboRun(p); if (z.moic > 1.5 && z.moic < 3.4 && z.debt > 0 && z.rows[0].fcf > 0 && p.lev / mult >= 0.4) break;
    }
    const name = r.pick(["Northfield Packaging", "Calder Pumps", "Osprey Foods", "Linton Paints"]), n1 = x => f(x, 1);
    const q = `A fund buys ${name} for ${p.mult}.0x last year's EBITDA of $${p.e0}m. Debt is ${p.lev}.0x EBITDA at ${p.rate}% interest, and the rest is equity.\nEBITDA grows by $${p.add}m every year. D&A is $${p.da}m and capex is $${p.capex}m a year. Working capital ${p.nwc ? `rises by $${p.nwc}m a year` : "doesn't change"}. Tax is ${p.tax}%.\nAll free cash flow pays down debt at the end of each year, and interest is charged on the debt at the start of the year. The fund sells after year 5 at ${p.exit}.0x. Leave out fees.`;
    const F = (l, val, tol, why) => ({ l, val, tol, why });
    const fields = [
      F("Purchase price ($m)", z.price, 0.5, `${p.e0} × ${p.mult} = ${f(z.price)}.`), F("Debt at the start ($m)", z.d0, 0.5, `${p.e0} × ${p.lev} = ${f(z.d0)}.`), F("Equity at the start ($m)", z.eq, 0.5, `${f(z.price)} − ${f(z.d0)} = ${f(z.eq)}.`),
      F("EBITDA in year 5 ($m)", z.rows[4].e, 0.5, `${p.e0} + 5 × ${p.add} = ${f(z.rows[4].e)}.`), F("Free cash flow in year 1 ($m)", z.rows[0].fcf, Math.max(0.3, z.rows[0].fcf * .02), `Profit before tax: ${f(z.rows[0].e)} − ${p.da} − ${n1(z.rows[0].int)} = ${n1(z.rows[0].pbt)}. After tax: ${n1(z.rows[0].pbt - z.rows[0].tax)}. + ${p.da} − ${p.capex}${p.nwc ? ` − ${p.nwc}` : ""} = ${n1(z.rows[0].fcf)}.`),
      F("Debt left at the sale ($m)", z.debt, Math.max(2, z.debt * .03), `${f(z.d0)} minus five years of free cash flow = ${n1(z.debt)}.`), F("Sale price ($m)", z.exit, 1, `${f(z.rows[4].e)} × ${p.exit} = ${f(z.exit)}.`), F("Equity at the sale ($m)", z.eq1, Math.max(3, z.eq1 * .012), `${f(z.exit)} − ${n1(z.debt)} = ${n1(z.eq1)}.`),
      F("MOIC (times)", z.moic, 0.05, `${n1(z.eq1)} ÷ ${f(z.eq)} = ${f(z.moic, 2)}x.`), F("IRR (%)", z.irr, 1, `${f(z.moic, 2)}^(1/5) − 1 = ${f(z.irr, 1)}%. By hand: 2x is 15%, 2.5x is 20%, 3x is 25%.`)];
    return [{ k: "fields", type: "Paper LBO", q, fields, hint: "Price, debt and equity first. Then one line for each year: EBITDA − D&A − interest, tax, add back D&A, take off capex.", why: `Year by year, in $ million. ${z.irr >= 20 ? "This clears the 20% that most funds look for." : "This is below the 20% that most funds look for, so the price is too high for these assumptions."}`,
      after: { kind: "table", title: "Year by year ($m)", cols: ["", "Year 1", "Year 2", "Year 3", "Year 4", "Year 5"], rows: [["EBITDA", "e"], ["Interest", "int"], ["Profit before tax", "pbt"], ["Tax", "tax"], ["Free cash flow", "fcf"], ["Debt at year end", "debt"]].map(([l, k]) => [l].concat(z.rows.map(x => n1(x[k])))) } }];
  }

  /* ---------- consulting maths, no calculator ---------- */
  const CM = [
    r => { const fx = r.int(3, 12) * 60000, p = r.pick([20, 25, 30, 40]), c = p - r.pick([5, 10, 12, 15]), v = fx / (p - c); if (v % 1) return CM[0](r); return T("Break-even", `Fixed costs are $${f(fx)}. Each unit sells for $${p} and costs $${c} to make. How many units do you need to break even?`, v, v * .005, f(v), "Fixed costs ÷ profit on each unit.", `${p} − ${c} = ${p - c} a unit.\n${f(fx)} ÷ ${p - c} = ${f(v)}.`); },
    r => { const pop = r.pick([5, 10, 25, 27, 60]), sh = r.pick([20, 25, 40, 50]), u = r.pick([2, 4, 6, 12]), p = r.pick([5, 15, 20, 50]), v = pop * sh / 100 * u * p; return T("Market size", `A country has ${pop} million people. ${sh}% of them buy the product, ${u} times a year, at $${p}. How big is the market, in $ million a year?`, v, v * .005, `$${f(v, v % 1 ? 1 : 0)}m`, "People × share × times a year × price.", `${pop}m × ${sh}% = ${f(pop * sh / 100, 2).replace(/\.?0+$/, "")}m buyers.\n× ${u} × $${p} = $${f(v, v % 1 ? 1 : 0)}m.`); },
    r => { const p = r.pick([40, 50, 80, 100, 200]), up = r.pick([5, 10, 20]), c = p * r.pick([.5, .6, .7]), v = (p * up / 100) / (p * (1 + up / 100) - c) * 100; return T("Price or volume", `A product sells for $${p} and costs $${R(c)} to make. The price goes up by ${up}%. What percentage of sales volume could the company lose before profit falls? Nearest whole number.`, v, 0.9, `about ${f(v, 0)}%`, "Compare profit on each unit before and after.", `Profit a unit: ${f(p - c)} before, ${f(p * (1 + up / 100) - c, 1)} after.\nIt can sell ${f((p - c) / (p * (1 + up / 100) - c) * 100, 1)}% as many and earn the same, so it can lose ${f(v, 0)}%.`, { pct100: 1 }); },
    r => { const c = r.int(2, 9) * 100, s = r.int(4, 12) * 20, run = r.int(1, 3) * 20; if (s - run <= 0) return CM[3](r); const v = c / (s - run); return T("Payback", `A machine costs $${c}k. It saves $${s}k a year and costs $${run}k a year to run. How many years until it has paid for itself? One decimal place.`, v, 0.06, `${f(v, 1)} years`, "Use the saving after running costs.", `${s} − ${run} = ${s - run} a year. ${c} ÷ ${s - run} = ${f(v, 1)}.`); },
    r => { const a = r.int(2, 8) * 100, g = r.pick([10, 20, 25, 50]), y = r.int(2, 3), v = a * (1 + g / 100) ** y; return T("Growth", `Sales are $${a}m and grow by ${g}% a year. What are they after ${y} years, in $ million?`, v, v * .012, `$${f(v)}m`, "Do it a year at a time. Growth builds on growth.", Array.from({ length: y }, (_, i) => `Year ${i + 1}: ${f(a * (1 + g / 100) ** (i + 1), 1)}`).join("\n")); },
    r => { const a = r.int(3, 7) * 10, ma = r.pick([10, 15, 20]), mb = ma + r.pick([10, 20, 30]), v = a / 100 * ma + (100 - a) / 100 * mb; return T("Averages", `${a}% of sales come from product A, with a margin of ${ma}%. The rest come from product B, with a margin of ${mb}%. What is the overall margin, as a percentage?`, v, 0.25, `${f(v, 1)}%`, "Weight each margin by its share of sales.", `${a}% × ${ma}% + ${100 - a}% × ${mb}% = ${f(v, 1)}%.`, { pct100: 1 }); },
    r => { const h = r.pick([8, 10, 12]), m = r.pick([4, 5, 6, 8, 10]), n = r.int(2, 6), u = r.pick([50, 60, 75, 80]), v = h * 60 / m * n * u / 100; if (v % 1) return CM[6](r); return T("Capacity", `A bank branch has ${n} counters, each open ${h} hours a day. Each customer takes ${m} minutes, and counters are busy ${u}% of the time. How many customers are served a day?`, v, 0.6, f(v), "How many could one counter serve if it were always busy?", `${h * 60} ÷ ${m} = ${h * 60 / m} for each counter.\n× ${n} × ${u}% = ${f(v)}.`); },
    r => { const t = r.int(3, 9) * 40, a = r.pick([25, 30, 35, 40]), b = a - r.pick([5, 10]), g = r.pick([10, 25]), v = t * (1 + g / 100) * b / 100 - t * a / 100; return T("Market share", `The market is worth $${t}m and your client has ${a}% of it. The market grows by ${g}% and the client's share falls to ${b}%. By how many $ million do the client's sales change? Use a minus sign if they fall.`, v, 0.3, `${v < 0 ? "−" : "+"}$${f(Math.abs(v), 1)}m`, "Work out sales before and after.", `Before: ${a}% × ${t} = ${f(t * a / 100, 1)}.\nAfter: ${b}% × ${f(t * (1 + g / 100), 0)} = ${f(t * (1 + g / 100) * b / 100, 1)}.\nChange: ${v < 0 ? "−" : "+"}${f(Math.abs(v), 1)}.`); }
  ];
  /* ---------- statistics sums ---------- */
  const ST = [
    r => { const n = r.pick([400, 900, 1600, 2500]), p = r.pick([10, 20, 40, 50, 60]), v = 1.96 * Math.sqrt(p * (100 - p) / n); return T("Confidence intervals", `In a sample of ${f(n)} customers, ${p}% said yes. How many percentage points is the 95% margin of error? One decimal place.`, v, 0.09, `±${f(v, 1)} points`, "1.96 × √(p × (1 − p) ÷ n)", `√(${p / 100} × ${(100 - p) / 100} ÷ ${n}) = ${f(Math.sqrt(p * (100 - p) / n) / 100, 4)}.\n× 1.96 = ${f(v, 1)} points.`, { pct100: 1 }); },
    r => { const m = r.int(40, 120), s = r.pick([5, 8, 10, 12, 20]), z = r.pick([1.5, 2, 2.5, -1.5, -2]), x = m + z * s; return T("Spread", `Scores have a mean of ${m} and a standard deviation of ${s}. What is the z-score of ${x}?`, z, 0.02, String(z).replace("-", "−"), "How many standard deviations is it from the mean?", `(${x} − ${m}) ÷ ${s} = ${z}.`); },
    r => { const pr = r.pick([1, 2, 5]), se = r.pick([90, 95, 80]), fp = r.pick([5, 10, 4]), a = pr * se, b = (100 - pr) * fp, v = a / (a + b) * 100; return T("Bayes", `${pr}% of payments are fraud. A model flags ${se}% of fraud, and also flags ${fp}% of normal payments by mistake. If a payment is flagged, what is the chance that it's fraud? Percentage, one decimal place.`, v, 0.35, `${f(v, 1)}%`, "Imagine 10,000 payments and count the flags.", `Out of 10,000: ${pr * 100} fraud, ${f(a)} flagged. ${f((100 - pr) * 100)} normal, ${f(b)} flagged.\n${f(a)} ÷ ${f(a + b)} = ${f(v, 1)}%.`, { pct100: 1 }); },
    r => { const a = r.int(2, 9) * 100, b = r.int(2, 9) * 100, x = r.int(3, 9) * 10, y = r.int(3, 9) * 10; if (a === b || x === y) return ST[3](r); const v = (a * x + b * y) / (a + b); return T("Averages", `${a} customers in Perth spent $${x} each on average, and ${b} in Hobart spent $${y}. What is the average for all of them, in dollars? Two decimal places.`, v, 0.06, `$${f(v, 2)}`, "Total spending ÷ total customers.", `(${a} × ${x} + ${b} × ${y}) ÷ ${a + b} = $${f(v, 2)}.\nThe middle of ${x} and ${y} would be wrong, since the groups aren't the same size.`); },
    r => { const u = r.int(4, 20) * 1000, c = r.pick([2, 3, 4, 5]), l = r.pick([10, 20, 25]), v = u * c / 100 * l / 100; return T("A/B tests", `${f(u)} visitors a day see a page that converts at ${c}%. A new version lifts conversion by ${l}% (relative). How many more orders is that a day?`, v, v * .01 + .3, f(v, v % 1 ? 1 : 0), "Work out orders today, then take the lift.", `${f(u)} × ${c}% = ${f(u * c / 100)} orders. × ${l}% = ${f(v, v % 1 ? 1 : 0)}.\nA relative lift of ${l}% takes ${c}% to ${f(c * (1 + l / 100), 2)}%, not ${c + l}%.`); },
    r => { const sd = r.pick([10, 20, 30, 40]), n = r.pick([25, 100, 400]), v = sd / Math.sqrt(n); return T("Confidence intervals", `Order values have a standard deviation of $${sd}. What is the standard error of the average for a sample of ${n} orders, in dollars?`, v, 0.02, `$${f(v, 2)}`, "Divide by the square root of the sample size.", `${sd} ÷ √${n} = ${sd} ÷ ${Math.sqrt(n)} = $${f(v, 2)}.`); }
  ];

  /* ---------- Sea Wolf style ---------- */
  const ATTR = ["Salt tolerance", "Heat tolerance", "Cell size", "Speed", "Energy use"], TRAIT = ["Breaks down plastic", "Breaks down oil", "Glows", "Makes a toxin", "Forms clumps", "Needs light"];
  const mean = (c, i) => (c[0].v[i] + c[1].v[i] + c[2].v[i]) / 3;
  function seaScore(site, trio) {
    const inR = site.need.map((n, i) => { const m = mean(trio, i); return m >= n[0] - 1e-9 && m <= n[1] + 1e-9; });
    return { inR, want: trio.some(c => c.t === site.want), avoid: !trio.some(c => c.t === site.avoid), means: site.need.map((_, i) => R(mean(trio, i), 1)) };
  }
  const seaPts = s => s.inR.filter(Boolean).length * 20 + (s.want ? 20 : 0) + (s.avoid ? 20 : 0);
  function seaBest(site, pool) { let best = null, top = -1; for (let i = 0; i < pool.length; i++) for (let j = i + 1; j < pool.length; j++) for (let k = j + 1; k < pool.length; k++) { const t = [pool[i], pool[j], pool[k]], p = seaPts(seaScore(site, t)); if (p > top) { top = p; best = t; } } return { trio: best, pts: top }; }
  function sea(rng, sites) {
    const r = kit(rng), out = [];
    while (out.length < sites) {
      const attrs = r.shuffle(ATTR).slice(0, 3), traits = r.shuffle(TRAIT), want = traits[0], avoid = traits[1], need = attrs.map(() => { const lo = r.int(2, 7); return [lo, lo + r.int(1, 2)]; });
      const nm = r.shuffle(["Alba", "Brix", "Cora", "Dune", "Ember", "Fjord", "Gale", "Halo", "Iris", "Juno", "Kelp", "Lumo", "Moss", "Nova", "Opal", "Pike", "Quill", "Reef"]);
      const make = i => ({ n: nm[i], v: attrs.map((_, a) => Math.min(10, Math.max(1, r.int(need[a][0] - 4, need[a][1] + 4)))), t: r.pick([want, avoid, null, traits[2], traits[3], traits[4]]) });
      const all = Array.from({ length: 18 }, (_, i) => make(i)), site = { attrs, need, want, avoid, start: all.slice(0, 6), sets: [0, 1, 2, 3].map(k => all.slice(6 + 3 * k, 9 + 3 * k)) };
      if (seaBest(site, site.start).pts === 100) continue;
      let ok = false; for (let a = 0; a < 81 && !ok; a++) { const pick = [a % 3, Math.floor(a / 3) % 3, Math.floor(a / 9) % 3, Math.floor(a / 27)]; if (seaBest(site, site.start.concat(pick.map((x, k) => site.sets[k][x]))).pts === 100) ok = true; }
      if (ok) out.push(site);
    }
    return out;
  }
  /* bubbles: tap every sum that equals the target */
  function bubbles(rng, n) {
    const r = kit(rng);
    return Array.from({ length: n }, (_, i) => {
      const hard = i > 3, t = r.int(hard ? 12 : 6, hard ? 48 : 20), ex = v => { const k = r.pick(hard ? ["+", "−", "×", "÷", "×"] : ["+", "−", "+", "×"]); if (k === "+") { const a = r.int(1, Math.max(1, v - 1)); return `${a} + ${v - a}`; } if (k === "−") { const a = r.int(2, 30); return `${v + a} − ${a}`; } if (k === "÷") { const a = r.int(2, 6); return `${v * a} ÷ ${a}`; } const d = []; for (let j = 2; j < v; j++) if (v % j === 0) d.push(j); if (!d.length) return `${v + 9} − 9`; const a = r.pick(d); return `${a} × ${v / a}`; };
      const good = r.int(2, 4), list = []; while (list.length < good) { const e = ex(t); if (!list.some(x => x[0] === e)) list.push([e, 1]); }
      while (list.length < 9) { let v = t + r.pick([-3, -2, -1, 1, 2, 3, 10, -10]); if (v < 3) v = t + 2; const e = ex(v); if (!list.some(x => x[0] === e)) list.push([e, 0]); }
      return { target: t, items: r.shuffle(list) };
    });
  }
  root.Make = {
    mix, draw, seqMC, oddsMC, likely, intervals, books, matrix, ix, switcher, gaps, aonNum, shlMix, paper, lboRun, sea, seaScore, seaPts, seaBest, bubbles, fig, puzzle,
    ib: (rng, n) => calcSet(rng, IB, n), pe: (rng, n) => calcSet(rng, PE, n), cm: (rng, n) => calcSet(rng, CM, n), st: (rng, n) => calcSet(rng, ST, n), f
  };
})(typeof window !== "undefined" ? window : globalThis);
