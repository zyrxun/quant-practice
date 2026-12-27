/* The MAT question bank: 1,071 interview questions, kept as short rows in mat/index.js and full text in mat/<set>.json, which load when first needed.
   In a set each one is a question of kind "bank". One with a single number as its answer is marked by the app. For the rest he compares and marks himself.
   Text marks: \u0002 to \u0003 is maths in a line, \u0004 to \u0005 is maths on its own line, \u0001 is a dollar sign. */
window.Mat = (function () {
  "use strict";
  const { esc, icon } = UI, NEW = {}, ROWS = ((window.DEEP || []).forEach(d => d.id !== "extras" && (d.mat || []).forEach(m => { const x = m.replace(":", "-"); [x, x.replace(/^qa/, "qg"), x.replace(/^qb/, "qh")].forEach(i => { NEW[i] = d.n; }); })), MATQ).map(([id, name, cat, level, firms, val, hint]) => ({ id, name, cat: NEW[id] || cat, level, firms, val: val === null ? undefined : val, hint })), BY = Object.fromEntries(ROWS.map(r => [r.id, r]));
  const LEVEL = ["", "Easy", "Medium", "Hard"], KATEX = "https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min";
  const CATS = [["count", "Counting", "Orders, groups, hands and paths", 1], ["bayes", "Bayes and conditional chance", "What a clue changes", 1], ["ev", "Expected value and variance", "Fair prices, averages and spread", 1], ["walks", "Waiting times and random walks", "States, patterns and gambler's ruin", 1], ["games", "Stopping and strategy games", "When to stop, and perfect play", 1], ["dist", "Distributions", "Normal, Poisson and friends", 1], ["geo", "Continuous and geometry", "Sticks, circles and uniforms", 1], ["mkt", "Making a market and finance", "Quotes, odds, Kelly and arbitrage", 1], ["opt", "Options", "Payoffs, parity and Greeks", 1], ["brain", "Brainteasers", "Weighing, hats, eggs and logic", 1], ["stat", "Statistics and regression", "OLS, tests and intervals", 0], ["alg", "Linear algebra and calculus", "More for research roles", 0], ["proof", "Proof level", "The hardest set", 0]].concat((window.DEEP || []).filter(d => d.id !== "extras").map(d => ["d-" + d.id, d.n, d.why, /^(linalg|calc|brownian|folio)$/.test(d.id) ? 0 : 1])).map(([id, name, s, daily]) => ({ id, name, s, daily })).filter(c => ROWS.some(r => r.cat === c.name));
  const FIRMS = Object.entries(ROWS.flatMap(r => r.firms).reduce((m, f) => (m[f] = (m[f] || 0) + 1, m), {})).filter(x => x[1] >= 5).sort((a, b) => b[1] - a[1]).map(x => x[0]);

  /* ---------- the full text ---------- */
  const TEXT = {}, loading = {}; let katex = null;
  const setOf = id => id[1];
  function load(k) { return loading[k] || (loading[k] = fetch(new URL(`mat/${k}.json`, document.baseURI)).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(l => { l.forEach(x => { TEXT[x.id] = x; }); }).catch(e => { delete loading[k]; throw e; })); }
  function maths() {
    if (window.katex) return Promise.resolve(); if (katex) return katex;
    const css = document.createElement("link"); css.rel = "stylesheet"; css.href = KATEX + ".css"; document.head.appendChild(css);
    return katex = new Promise(ok => { const s = document.createElement("script"); s.src = KATEX + ".js"; s.onload = s.onerror = () => ok(); document.head.appendChild(s); });
  }
  const tex = (t, big) => { try { if (window.katex) return window.katex.renderToString(t, { displayMode: big, throwOnError: false, strict: false }); } catch (e) { /* shown as typed */ } return `<code>${esc(t)}</code>`; };
  function dress(s) {
    const box = [], put = h => `\uE000${box.push(h) - 1}\uE001`;
    s = s.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, l, c) => `\n\n${put(`<pre><code>${esc(c.replace(/\s+$/, "")).replace(/\u0001/g, "$")}</code></pre>`)}\n\n`).replace(/\u0004([^\u0005]*)\u0005/g, (_, t) => put(`<span class="bigmath">${tex(t, true)}</span>`)).replace(/\u0002([^\u0003]*)\u0003/g, (_, t) => put(tex(t, false))).replace(/`([^`\n]+)`/g, (_, c) => put(`<code>${esc(c)}</code>`));
    const line = t => esc(t).replace(/\*\*([\s\S]+?)\*\*/g, "<b>$1</b>").replace(/(^|\s)\*([^*\s][^*]*)\*(?=[\s.,;:]|$)/g, "$1<i>$2</i>");
    const html = s.split(/\n\s*\n/).map(b => b.replace(/^\n+|\s+$/g, "")).filter(Boolean).map(b => {
      const l = b.split("\n"), item = /^\s*([-*•]|\d+[.)])\s+/;
      if (l.length > 1 && l.every(x => /^\s*\|.*\|\s*$/.test(x))) { const c = l.filter(x => !/^[\s|:-]+$/.test(x)).map(x => x.trim().slice(1, -1).split("|")); return `<div class="scroll"><table>${c.map((r, i) => `<tr>${r.map(y => (i ? `<td>${line(y.trim())}</td>` : `<th>${line(y.trim())}</th>`)).join("")}</tr>`).join("")}</table></div>`; }
      const out = []; let ls = null; l.forEach(x => { if (item.test(x)) { if (!ls) out.push(ls = { n: /^\s*\d/.test(x), start: parseInt(x, 10) || 1, l: [] }); ls.l.push(x.replace(item, "")); } else if (ls && /^\s{2,}/.test(x)) ls.l[ls.l.length - 1] += "\n" + x.trim(); else { ls = null; const h = x.match(/^#{1,5}\s+(.*)/); if (h) out.push({ h: h[1] }); else if (typeof out[out.length - 1] === "string") out[out.length - 1] += "\n" + x; else out.push(x); } });
      return out.map(x => (typeof x === "string" ? (/^\uE000\d+\uE001$/.test(x) && /^<pre/.test(box[+x.slice(1, -1)]) ? x : `<p>${line(x).replace(/\n/g, "<br>")}</p>`) : x.h ? `<h4>${line(x.h)}</h4>` : `<${x.n ? `ol start="${x.start}"` : "ul"}>${x.l.map(y => `<li>${line(y)}</li>`).join("")}</${x.n ? "ol" : "ul"}>`)).join("");
    }).join("");
    return html.replace(/\uE000(\d+)\uE001/g, (_, i) => box[+i]).replace(/\uE000(\d+)\uE001/g, (_, i) => box[+i]).replace(/\u0001/g, "$");
  }
  /* the question (q), solution (s) or hint (h). If it hasn't loaded yet, it fills itself in when it has. */
  function html(id, part) {
    const x = TEXT[id]; if (x && window.katex) return `<div class="mat">${dress(x[part] || "")}</div>`;
    Promise.all([load(setOf(id)), maths()]).then(() => { document.querySelectorAll(`[data-mat="${id}:${part}"]`).forEach(b => { b.innerHTML = dress(TEXT[id][part] || ""); b.removeAttribute("data-mat"); }); }, () => { document.querySelectorAll(`[data-mat="${id}:${part}"]`).forEach(b => { b.innerHTML = `<p class="tell">This question couldn't load. Check your connection and open it again.</p>`; }); });
    return `<div class="mat" data-mat="${id}:${part}"><p class="tell">Loading the question…</p></div>`;
  }

  /* ---------- questions for a set ---------- */
  const key = id => Seen.key(id), done = () => Store.get("mat").d || {};
  const ask = r => Object.assign({ k: "bank", q: r.name, sol: r.id, type: r.cat, stat: "mat", fx: Seen.key(r.id), pace: [0, 180, 300, 480][r.level] }, r.val === undefined ? {} : { val: r.val, ans: String(r.val) }, r.hint ? { hint: 1 } : {});
  const prefs = () => Object.assign({ cat: "", levels: [1, 2], firm: "", find: "", left: false }, Store.get("prefs").mat);
  const setPrefs = o => { const p = Store.get("prefs"); p.mat = Object.assign(prefs(), o); Store.set("prefs", p); };
  /* never done first, then the ones he missed, then the rest */
  function order(rng, l) { const d = done(), w = r => { const x = d[key(r.id)]; return x === undefined ? 0 : x ? 2 : 1; }; return Gen.kit(rng).shuffle(l).sort((a, b) => w(a) - w(b)); }
  const draw = (rng, n, cats) => { const L = prefs().levels, all = ROWS.filter(r => cats.includes(r.cat)), l = all.filter(r => L.includes(r.level)); return order(rng, l.length >= n ? l : all).slice(0, n).map(ask); };
  /* today's three: two on this week's topic and one older one */
  function daily(rng, n) { const f = Focus(UI.today()), core = CATS.filter(c => c.daily).map(c => c.name), a = f.mat.length ? f.mat : core, b = f.before.length ? f.before : a, k = Math.max(1, n - 1), x = draw(rng, k, a), y = draw(rng, n * 3, b).filter(q => !x.some(p => p.sol === q.sol)).slice(0, n - x.length); return x.concat(y); }
  function did(id, ok) { const m = Store.get("mat"); m.d = m.d || {}; m.d[key(id)] = ok ? 1 : 0; Store.set("mat", m); }
  /* he still has to say whether he got it */
  const open = (q, a) => q.k === "bank" && q.val === undefined && a.v === undefined && !a.gave;
  const marks = (a, i) => `<div class="selfmark" role="group" aria-label="Did you get it?"><b>Did you get it?</b><button data-act="selfmark" data-v="${i}:1" aria-pressed="${a.v === 1}">${icon("check")}I got it</button><button data-act="selfmark" data-v="${i}:0" aria-pressed="${a.v === 0}">${icon("cross")}I missed it</button></div>`;

  /* ---------- the bank's own page ---------- */
  let shown = 30;
  const match = () => { const p = prefs(), d = done(), s = p.find.trim().toLowerCase(); return ROWS.filter(r => (!p.cat || r.cat === p.cat) && p.levels.includes(r.level) && (!p.firm || r.firms.includes(p.firm)) && (!p.left || !d[key(r.id)]) && (!s || `${r.name} ${r.cat} ${r.firms.join(" ")}`.toLowerCase().includes(s))); };
  function rows(l) {
    const d = done(); if (!l.length) return `<section class="card mid"><p class="lead">No question matches that.</p><button data-act="matclear">Clear the filters</button></section>`;
    return `<ul class="matlist">${l.slice(0, shown).map(r => { const x = d[key(r.id)]; return `<li><button data-act="matone" data-v="${r.id}"><span class="st ${x === undefined ? "" : x ? "ok" : "no"}">${x === undefined ? "" : icon(x ? "check" : "cross")}<span class="sr">${x === undefined ? "Not done" : x ? "Got it" : "Missed"}</span></span><span><b>${esc(r.name)}</b><small>${LEVEL[r.level]}, ${esc(r.cat.toLowerCase())}${r.firms.length ? `. ${esc(r.firms.slice(0, 3).join(", "))}` : ""}</small></span>${icon("right")}</button></li>`; }).join("")}</ul>${l.length > shown ? `<p class="row"><button data-act="matmore">Show more</button></p>` : ""}`;
  }
  const head = l => `<b>${Gen.commas(l.length)} question${l.length === 1 ? "" : "s"}</b>`;
  function Page() {
    const p = prefs(), l = match(), d = Object.values(done()), chip = (on, act, v, t) => `<button class="chip ${on ? "on" : ""}" data-act="${act}" data-v="${esc(v)}" aria-pressed="${!!on}">${esc(t)}</button>`;
    return `${Pages.crumbs([["MAT bank"]])}${Pages.flat("k-consulting", icon("mixed"), "MAT question bank", `${Gen.commas(ROWS.length)} interview questions from Michigan Algorithmic Traders.${d.length ? ` You've done ${d.length} and got ${d.filter(Boolean).length}.` : ""}`)}
    <section class="card matbar"><label class="find">${icon("search")}<input id="matfind" type="search" placeholder="Search by name or firm" aria-label="Search the bank" value="${esc(p.find)}" autocomplete="off"></label>
      <div class="matpick"><label class="sel-box">Topic<select id="matcat"><option value="">All topics</option>${CATS.map(c => `<option ${c.name === p.cat ? "selected" : ""} value="${esc(c.name)}">${esc(c.name)} (${count(c.name)})</option>`).join("")}</select></label><label class="sel-box">Asked at<select id="matfirm"><option value="">Any firm</option>${FIRMS.map(f => `<option ${f === p.firm ? "selected" : ""}>${esc(f)}</option>`).join("")}</select></label></div>
      <p class="chips" role="group" aria-label="Level">${[1, 2, 3].map(n => chip(p.levels.includes(n), "matlevel", n, LEVEL[n])).join("")}${chip(p.left, "matleft", "1", "Not solved yet")}</p>
      <p class="row matgo"><span id="matn">${head(l)}</span><button class="go" data-act="matquiz" data-v="5" ${l.length ? "" : "disabled"}>Quiz me on 5</button></p></section>
    <div id="matrows">${rows(l)}</div>`;
  }
  const paint = () => { const l = match(), b = document.getElementById("matrows"); if (!b) return; b.innerHTML = rows(l); document.getElementById("matn").innerHTML = head(l); document.querySelector(".matgo .go").disabled = !l.length; };
  const count = c => ROWS.filter(r => r.cat === c).length;
  document.addEventListener("input", e => { if (e.target.id === "matfind") { setPrefs({ find: e.target.value }); shown = 30; paint(); } });
  document.addEventListener("change", e => { const k = { matcat: "cat", matfirm: "firm" }[e.target.id]; if (k) { setPrefs({ [k]: e.target.value }); shown = 30; paint(); } });
  const act = {
    matlevel(v) { const n = +v, L = prefs().levels, l = L.includes(n) ? L.filter(x => x !== n) : L.concat(n); if (l.length) setPrefs({ levels: l.sort() }); shown = 30; Runner.show(); },
    matleft() { setPrefs({ left: !prefs().left }); shown = 30; Runner.show(); }, matmore() { shown += 60; paint(); }, matclear() { setPrefs({ cat: "", firm: "", find: "", left: false, levels: [1, 2, 3] }); Runner.show(); },
    matone(v) { Runner.start("matset", "practice", { fresh: 1, ids: [v] }); }, matquiz(v) { Runner.start("matset", "practice", { fresh: 1, ids: order(Math.random, match()).slice(0, +v).map(r => r.id) }); }
  };
  const pick = ids => (ids || []).map(i => BY[i]).filter(Boolean).map(ask);
  const filter = cat => { setPrefs({ cat, firm: "", find: "", left: false }); shown = 30; Runner.show(); };
  return { filter, CATS, count, html, ask, draw, daily, did, open, marks, Page, act, pick, row: id => BY[id], load, maths, TEXT, dress };
})();
