/* Every kind of question: how it looks, when it counts as answered, how it's marked, and how it reads in a review.
   q is the question, a is what the person did. show.open = can still answer, show.reveal = show what was right. */
window.Kinds = (function () {
  "use strict";
  const { esc, icon, exhibits } = UI;
  const TFC = { T: "True", F: "False", C: "Cannot say" }, fig = s => Make.fig(s), sym = (s, f) => fig([[s, 50, 50, 32, f === undefined ? 1 : f, 0]]);
  const num = v => String(Math.round(v * 100) / 100).replace("-", "−");

  /* a typed number: 12, 12.5, 5/12, 42%, $1.2m, 2.4x and 450 km all work */
  function numbers(text) {
    let s = String(text || "").trim().replace(/^(about|day) /i, ""), k = 1;
    const unit = s.match(/(x|times|years?|points?|pts|people|km\/h|km|kg|cm|metres?|hours?|minutes?|mins?|seconds?|secs?|days?|cents?|degrees?|°|bn|b|m|k)\.?$/i);
    if (unit && !/%$/.test(s)) { s = s.slice(0, unit.index); k = { k: 1e3, m: 1e6, bn: 1e9, b: 1e9 }[unit[1].toLowerCase()] || 1; }
    const v = Gen.parseAnswer(s); return Number.isFinite(v) ? (k === 1 ? [v] : [v, v * k]) : [];
  }
  function near(q, text) {
    const pct = /%/.test(text), whole = Number.isInteger(q.val) && !q.pct, tol = q.tol !== undefined ? q.tol + 1e-9 : q.exact ? 1e-6 : Math.min(whole ? 0.45 : Infinity, Math.max(0.0015, Math.abs(q.val) * 0.004, Math.abs(q.val) < 1 && !q.pct ? Math.min(0.00501, Math.abs(q.val) * .05) : 0));
    return numbers(text).some(v => {
      const l = [v]; if (q.pct && !pct) l.push(v / 100); if (q.pct100 && pct) { l.length = 0; l.push(v * 100); } if (!q.pct && !q.pct100 && pct && Math.abs(q.val) > 1) l.push(v * 100);
      return l.some(x => Math.abs((q.signless ? Math.abs(x) : x) - (q.signless ? Math.abs(q.val) : q.val)) <= tol);
    });
  }
  const fieldOk = (f, t) => near({ val: f.val, tol: f.tol === undefined ? Math.max(0.0015, Math.abs(f.val) * 0.004) : f.tol, pct100: /%/.test(f.l) }, t);

  /* ---------- drawing the answer area ---------- */
  const tag = (q, a, i, show) => (!show.reveal ? "" : i === q.a ? "<em>Right answer</em>" : i === a.v ? "<em>Your pick</em>" : "");
  const cls = (q, a, i, show) => (show.reveal ? (i === q.a ? "right" : i === a.v ? "wrong" : "") : i === a.v ? "sel" : "");
  const seqRow = q => (q.seq ? `<div class="terms">${q.seq.map(t => `<span>${esc(t)}</span>`).join("")}<span class="gap">?</span></div>` : "");
  function picture(q, a, show) {
    if (q.bank) return Mat.ask(q);
    let h = "";
    if (q.mat) h += `<div class="matrix">${q.mat.map(c => `<span>${fig(c)}</span>`).join("")}<span class="gap">${show && show.reveal ? fig(q.opts[q.a]) : "?"}</span></div>`;
    if (q.row) h += `<div class="matrix five">${q.row.map(c => `<span>${fig(c)}</span>`).join("")}<span class="gap">${show && show.reveal ? fig(q.opts[q.a]) : "?"}</span></div>`;
    if (q.sw) h += `<div class="switch"><div>${q.sw.start.map(s => sym(s)).join("")}</div>${q.sw.codes.map(c => `<div class="code ${c ? "" : "gap"}">${c ? [...c].map(d => `<span>${d}</span>`).join("") : show && show.reveal ? [...q.opts[q.a]].map(d => `<span>${d}</span>`).join("") : "<span>?</span>"}</div>`).join("")}<div>${q.sw.end.map(s => sym(s)).join("")}</div></div>`;
    if (q.gap) { const names = ["circle", "triangle", "square", "plus", "star"], N = q.gap.N; h += `<div class="latin" style="--n:${N}">${q.gap.cells.map((c, i) => `<span class="${i === q.gap.at ? "gap" : ""}">${i === q.gap.at ? (show && show.reveal ? sym(names[q.a]) : "?") : c < 0 ? (show && show.reveal && q.sol ? sym(names[q.sol[i]], 0) : "") : sym(names[c])}</span>`).join("")}</div>`; }
    return h + seqRow(q);
  }
  const DRAW = {
    mc(q, a, show) {
      const short = !q.figs && q.opts.every(o => String(o).length <= 14);
      return `<div class="opts ${q.figs ? (q.nine ? "nine" : "figs") : short && !q.side ? `short ${q.opts.length === 5 && q.opts.some(o => String(o).length > 6) ? "long" : ""}` : ""}">${q.opts.map((o, i) => `<button data-act="pick" data-v="${i}" ${show.open ? "" : "disabled"} aria-pressed="${a.v === i}" class="${cls(q, a, i, show)}"><kbd>${i + 1}</kbd>${q.figs ? fig(o) : `<span>${esc(o)}</span>`}${tag(q, a, i, show)}</button>`).join("")}</div>`;
    },
    tfc: (q, a, show) => `<div class="opts three">${["T", "F", "C"].map((k, i) => `<button data-act="pick" data-v="${k}" ${show.open ? "" : "disabled"} aria-pressed="${a.v === k}" class="${cls(q, a, k, show)}"><kbd>${i + 1}</kbd><span>${TFC[k]}</span>${tag(q, a, k, show)}</button>`).join("")}</div>`,
    multi(q, a, show) {
      const v = a.v || [];
      return `<p class="tell">Pick ${q.n}. ${show.open ? `${v.length} picked.` : ""}</p><div class="opts">${q.opts.map((o, i) => { const on = v.includes(i), r = q.a.includes(i); return `<button data-act="pick" data-v="${i}" ${show.open ? "" : "disabled"} aria-pressed="${on}" class="${show.reveal ? (r ? "right" : on ? "wrong" : "") : on ? "sel" : ""}"><kbd>${i + 1}</kbd><span>${esc(o)}</span>${show.reveal ? (r ? `<em>${on ? "Right" : "Right, you missed it"}</em>` : on ? "<em>Your pick</em>" : "") : ""}</button>`; }).join("")}</div>`;
    },
    order(q, a, show) {
      const v = a.v || [];
      return `<p class="tell">${show.open ? "Tap them in order. Tap again to take one back." : "Your order is on the left, the right order is on the right."}</p><div class="opts rank">${q.items.map((o, i) => { const at = v.indexOf(i), r = q.a.indexOf(i); return `<button data-act="pick" data-v="${i}" ${show.open ? "" : "disabled"} aria-pressed="${at >= 0}" class="${show.reveal ? (at === r ? "right" : "wrong") : at >= 0 ? "sel" : ""}"><b class="place">${at >= 0 ? at + 1 : ""}</b><span>${esc(o)}</span>${show.reveal ? `<em>Should be ${r + 1}</em>` : `<kbd>${i + 1}</kbd>`}</button>`; }).join("")}</div>`;
    },
    assign(q, a, show) {
      const v = a.v || [];
      return `<div class="scroll"><table class="assign"><thead><tr><th></th>${q.slots.map(s => `<th scope="col">${esc(s)}</th>`).join("")}</tr></thead><tbody>${q.who.map((w, i) => `<tr><th scope="row">${esc(w)}</th>${q.slots.map((s, j) => { const on = v[i] === j, r = q.a[i] === j; return `<td><button data-act="slot" data-v="${i},${j}" ${show.open ? "" : "disabled"} aria-pressed="${on}" aria-label="${esc(w)} on ${esc(s)}" class="${show.reveal ? (r ? "right" : on ? "wrong" : "") : on ? "sel" : ""}">${on || (show.reveal && r) ? icon("check") : ""}</button></td>`; }).join("")}</tr>`).join("")}</tbody></table></div>`;
    },
    type: (q, a, show) => (show.open || String(a.draft || "").trim() ? `<div class="type"><label for="ans">Your answer</label>${CodeKeys.digits("ans", `<input id="ans" data-in="draft" ${show.open ? "" : "disabled"} ${show.open && show.focus ? "data-focus" : ""} autocomplete="off" autocapitalize="off" value="${esc(a.draft || "")}" placeholder="${q.bank ? "A number, or a fraction like 5/12" : q.pct || q.pct100 ? "Such as 12.5%" : q.val > 0 && q.val < 1 && !q.tol ? "Fraction or decimal" : ""}">`, !!show.open)}</div>` : ""),
    /* worked out on paper, then compared with a solution. He says how he went. */
    self: (q, a, show) => (show.open || String(a.draft || "").trim() ? `<div class="type"><label for="ans">Your answer, if you'd like to write it down</label><input id="ans" data-in="draft" ${show.open ? "" : "disabled"} autocomplete="off" value="${esc(a.draft || "")}"></div>` : ""),
    interval(q, a, show) {
      const v = a.v || [];
      return `<div class="pair"><div class="type"><label for="lo">Lowest it could be</label>${CodeKeys.digits("lo", `<input id="lo" data-in="v" data-i="0" ${show.focus && show.open ? "data-focus" : ""} ${show.open ? "" : "disabled"} inputmode="decimal" autocomplete="off" value="${esc(v[0] || "")}">`, !!show.open)}</div><div class="type"><label for="hi">Highest it could be</label>${CodeKeys.digits("hi", `<input id="hi" data-in="v" data-i="1" ${show.open ? "" : "disabled"} inputmode="decimal" autocomplete="off" value="${esc(v[1] || "")}">`, !!show.open)}</div></div>`;
    },
    fields(q, a, show) {
      const v = a.v || [];
      return `<div class="fields">${q.fields.map((f, i) => {
        const ok = show.reveal && fieldOk(f, v[i]), end = show.reveal ? `<p class="${ok ? "good" : "bad"}">${icon(ok ? "check" : "cross")}<span>${ok ? "Right. " : `It's ${num(f.val)}. `}${esc(f.why || "")}</span></p>` : "";
        if (f.min !== undefined) return `<div><label for="f${i}">${esc(f.l)}</label><div class="slide"><input type="range" id="f${i}" data-in="v" data-i="${i}" min="${f.min}" max="${f.max}" step="${f.step}" value="${v[i] === undefined ? f.min : v[i]}" ${show.open ? "" : "disabled"}><output>${v[i] === undefined ? f.min : esc(v[i])}${f.unit || ""}</output></div>${end}</div>`;
        if (f.opts) return `<div class="fourbox"><b id="fl${i}">${esc(f.l)}</b><div class="opts" role="group" aria-labelledby="fl${i}">${f.opts.map((o, j) => { const hit = String(v[i] || "") === o, r = show.reveal && fieldOk(f, o); return `<button data-act="fpick" data-v="${i}:${j}" ${show.open ? "" : "disabled"} aria-pressed="${hit}" class="${show.reveal ? (r ? "right" : hit ? "wrong" : "") : hit ? "sel" : ""}"><span>${esc(o)}</span></button>`; }).join("")}</div>${end}</div>`;
        return `<div><label for="f${i}">${esc(f.l)}</label>${CodeKeys.digits("f" + i, `<input id="f${i}" data-in="v" data-i="${i}" ${i === 0 && show.focus && show.open ? "data-focus" : ""} ${show.open ? "" : "disabled"} autocomplete="off" value="${esc(v[i] || "")}">`, !!show.open)}${end}</div>`;
      }).join("")}</div>`;
    },
    /* a question from the MAT bank: work on paper, look at the solution, then say if he got it */
    bank: (q, a, show) => (show.open || String(a.draft || "").trim() ? `<div class="type"><label for="ans">${q.val === undefined ? "Your answer, if you want to note it" : "Your answer"}</label>${q.val === undefined ? `<input id="ans" data-in="draft" ${show.open ? "" : "disabled"} autocomplete="off" autocapitalize="off" value="${esc(a.draft || "")}">` : CodeKeys.digits("ans", `<input id="ans" data-in="draft" ${show.open ? "" : "disabled"} autocomplete="off" autocapitalize="off" value="${esc(a.draft || "")}">`, !!show.open)}</div>` : ""),
    write(q, a, show) {
      return `${q.val !== undefined ? `<div class="type"><label for="ans">Your number</label>${CodeKeys.digits("ans", `<input id="ans" data-in="draft" ${show.focus ? "data-focus" : ""} ${show.open ? "" : "disabled"} autocomplete="off" value="${esc(a.draft || "")}">`, !!show.open)}</div>` : ""}<label for="said">${q.speak ? "What you say, or your main points" : q.val !== undefined ? "How you got there" : "Your answer"}</label><textarea id="said" data-in="text" rows="${q.rows || 6}" ${show.open ? "" : "disabled"}>${esc(a.text || "")}</textarea>${q.speak && show.open ? `<p class="row"><button type="button" data-act="say">${a.saying ? "Stop" : "Speak it: 60 seconds"}</button><span id="saying" class="tell">${a.saying ? "" : "Say it out loud as if you're on camera."}</span></p>${a.saying ? Ears.box(false) : ""}` : ""}`;
    },
    sjt(q, a, show) {
      return `<ul class="sjt">${q.o.map((o, i) => `<li><p>${esc(o)}</p><div>${["best", "worst"].map(k => `<button data-act="${k}" data-v="${i}" aria-pressed="${a[k] === i}" ${show.open ? "" : "disabled"} class="${show.reveal ? (i === q[k] ? "right" : a[k] === i ? "wrong" : "") : a[k] === i ? "sel" : ""}">${k === "best" ? "Best" : "Worst"}</button>`).join("")}</div></li>`).join("")}</ul>`;
    },
    sql: (q, a, show) => pad(q.db, a.sql, "sql", show.open, a.out),
    sheet(q, a, show) {
      const C = DATA.sheet.cells, L = C[0].map((_, j) => Sheet.letter(j + 1)), r = a.f ? value(a.f) : null;
      return `<div class="fx"><label for="fx">${icon("right")}<span>Formula</span></label>${CodeKeys.digits("fx", `<input id="fx" data-in="f" ${show.open ? "data-focus" : "disabled"} spellcheck="false" autocomplete="off" autocapitalize="off" value="${esc(a.f || "")}" placeholder="=SUM(E2:E13)">`, !!show.open)}</div><p id="fxout" class="tell" aria-live="polite">${r ? said(r) : "Type a formula. Click a cell to put it in."}</p><div class="scroll"><table class="grid"><thead><tr><th></th>${L.map(l => `<th scope="col">${l}</th>`).join("")}</tr></thead><tbody>${C.map((row, i) => `<tr><th scope="row">${i + 1}</th>${L.map((l, j) => `<td class="${i === 0 || (i === 6 && j > 7) ? "hd" : ""} ${typeof row[j] === "number" ? "n" : ""}" data-ref="${l}${i + 1}">${esc(row[j])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    },
    model: (q, a, show) => model(q, a, show)
  };

  /* ---------- SQL ---------- */
  const shown = r => (!r ? "" : r.error ? `<p class="bad">${icon("cross")}<span>${esc(r.error)}</span></p>` : !r.rows.length ? `<p class="tell">It ran, but no rows came back.</p>` : `${UI.table(r.cols, r.rows.slice(0, 30).map(x => x.map(v => (v === null ? "NULL" : v))))}<p class="tell">${r.rows.length} row${r.rows.length === 1 ? "" : "s"}${r.rows.length > 30 ? ", first 30 shown" : ""}</p>`);
  function schema(db) {
    if (!Sql.ready()) return `<p class="tell">Getting the database ready…</p>`;
    return `<details class="schema" ${matchMedia("(max-width:860px)").matches ? "" : "open"}><summary>Tables: ${Sql.tables(db).map(t => t.name).join(", ")}</summary>${Sql.tables(db).map(t => `<div><h4>${t.name} <small>${t.n} rows</small></h4>${UI.table(t.cols, t.rows.map(r => r.map(v => (v === null ? "NULL" : v))))}</div>`).join("")}</details>`;
  }
  const pad = (db, text, key, open, out) => `<div class="sqlpad"><label for="sql">Your query</label><textarea id="sql" class="mono" data-in="${key}" data-db="${db}" rows="7" spellcheck="false" autocapitalize="off" autocomplete="off" ${open ? "" : "disabled"} placeholder="SELECT …">${esc(text || "")}</textarea>${open ? `${CodeKeys.html("sql")}<p class="row"><button type="button" data-act="runsql" data-v="${db}" ${Sql.ready() ? "" : "disabled"}>${Sql.ready() ? "Run it" : "Getting ready…"} <kbd>⌘ Enter</kbd></button></p>` : ""}<div id="sqlout" aria-live="polite">${shown(out)}</div></div>`;

  /* ---------- the sheet and the LBO model ---------- */
  const cells = () => { const c = {}; DATA.sheet.cells.forEach((r, i) => r.forEach((v, j) => { c[Sheet.letter(j + 1) + (i + 1)] = v; })); return c; };
  const value = f => { const c = cells(); return Sheet.calc(f, k => (c[k] === undefined ? "" : c[k])); };
  const said = r => (r.err ? `<b>${r.err}</b> ${esc(r.say || "")}` : `Result: <b>${typeof r.v === "number" ? Gen.commas(Math.round(r.v * 1e4) / 1e4) : typeof r.v === "boolean" ? String(r.v).toUpperCase() : esc(r.v === "" ? "(empty)" : r.v)}</b>`);
  const equal = (x, y) => (typeof x === "number" && typeof y === "number" ? Math.abs(x - y) <= Math.max(1e-6, Math.abs(y) * 0.0005) : String(x).trim().toLowerCase() === String(y).trim().toLowerCase());
  const sheetOk = (q, a) => { if (!a.f || !String(a.f).trim().startsWith("=") || !/[A-Z]{1,2}\$?\d|[A-Z]+\(/i.test(a.f)) return false; const x = value(a.f), y = value(q.sol); return !x.err && equal(x.v, y.v); };
  const LBO = {
    COLS: ["B", "C", "D", "E", "F", "G"],
    given() { const m = {}; FINANCE.lbo.rows.forEach((r, i) => (r.v || []).forEach((v, j) => { m[LBO.COLS[j] + (i + 1)] = v; })); return m; },
    solved() { const m = LBO.given(); FINANCE.lbo.rows.forEach((r, i) => { (r.f || []).forEach((v, j) => { if (v) m[LBO.COLS[j] + (i + 1)] = v; }); if (r.fill) for (let j = 2; j < 6; j++) m[LBO.COLS[j] + (i + 1)] = Sheet.shift(r.f[1], j - 1); }); return m; },
    blanks() { const g = LBO.given(); return Object.keys(LBO.solved()).filter(k => !(k in g)); },
    /* a cell is right if its formula gives the right number when every other cell is right */
    ok(ref, f) { if (!f) return false; const get = Sheet.book(LBO.solved()), want = get(ref).v, x = Sheet.calc(f, k => { const r = get(k); return r.v === undefined ? "" : r.v; }); return !x.err && typeof x.v === "number" && Math.abs(x.v - want) <= Math.max(0.001, Math.abs(want) * 0.002); }
  };
  function model(q, a, show) {
    const m = Object.assign(LBO.given(), a.cells || {}), get = Sheet.book(m), sol = LBO.solved(), blank = new Set(LBO.blanks()), sel = a.sel || LBO.blanks()[0], reveal = show.reveal || a.marked;
    const text = (ref, r) => { const c = m[ref]; if (c === undefined || c === "") return ""; const x = get(ref); if (x.err) return x.err; if (typeof x.v !== "number") return esc(x.v); return r.pct || /%$/.test(String(c)) ? `${Math.round(x.v * 1000) / 10}%` : /x EBITDA|times/.test(r.l) ? `${Math.round(x.v * 100) / 100}x` : (Math.round(x.v * 10) / 10).toFixed(1).replace(/\B(?=(\d{3})+(?!\d))/g, ","); };
    const row = +sel.replace(/\D/g, ""), R = FINANCE.lbo.rows[row - 1], can = R && R.fill && sel[0] === "C" && (a.cells || {})[sel];
    return `<div class="fx"><label for="fx">${icon("right")}<span>${sel}</span></label>${CodeKeys.digits("fx", `<input id="fx" data-in="cell" data-ref="${sel}" ${show.open ? "data-focus" : "disabled"} spellcheck="false" autocomplete="off" autocapitalize="off" value="${esc((a.cells || {})[sel] || "")}" placeholder="${blank.has(sel) ? "=" : ""}">`, !!show.open)}</div>
      <p class="row" id="fxrow"><span class="tell" id="fxout">${esc(R ? R.l : "")}. Enter saves and moves down.</span>${show.open ? `<button type="button" data-act="fillright" ${can ? "" : "disabled"}>Copy across to Year 5</button>${show.help ? `<button type="button" data-act="markcells">Check my cells</button><button type="button" class="quiet" data-act="cellhelp">Show this formula</button>` : ""}` : ""}</p>${a.help ? `<p class="hint">${sel}: <code>${esc(sol[sel] || "")}</code></p>` : ""}
      <div class="scroll tall"><table class="grid lbo"><thead><tr><th></th><th scope="col">A</th>${LBO.COLS.map((c, i) => `<th scope="col">${c}<small>${FINANCE.lbo.cols[i + 1]}</small></th>`).join("")}</tr></thead><tbody>${FINANCE.lbo.rows.map((r, i) => `<tr class="${r.h ? "head" : ""} ${r.b ? "bold" : ""}"><th scope="row">${i + 1}</th><td class="lab">${esc(r.h || r.l)}</td>${LBO.COLS.map(c => { const ref = c + (i + 1); if (r.h) return "<td></td>"; if (!blank.has(ref)) return `<td class="n" data-ref="${ref}">${text(ref, r)}</td>`; const f = (a.cells || {})[ref], ok = reveal && f ? LBO.ok(ref, f) : null; return `<td class="n in ${ref === sel && show.open ? "sel" : ""} ${ok === null ? "" : ok ? "right" : "wrong"}" data-ref="${ref}" data-blank="1" title="${ok === null ? ref : ok ? "Right" : "Not right yet"}">${text(ref, r)}${ok === null ? "" : `<small>${ok ? "Right" : "Fix"}</small>`}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>`;
  }

  /* ---------- answered? right? ---------- */
  const filled = l => (l || []).filter(x => x !== undefined && x !== null && String(x).trim() !== "").length;
  function given(q, a) {
    switch (q.k) {
      case "multi": return (a.v || []).length > 0;
      case "order": return (a.v || []).length === q.items.length;
      case "assign": return filled(a.v) > 0;
      case "fields": return filled(a.v) > 0;
      case "interval": return filled(a.v) === 2;
      case "type": return !!String(a.draft || "").trim();
      case "bank": return a.v !== undefined || !!String(a.draft || "").trim();
      case "write": return !!(String(a.text || "").trim() || String(a.draft || "").trim());
      case "sjt": return a.best !== undefined && a.worst !== undefined;
      case "sql": return !!String(a.sql || "").trim();
      case "sheet": return !!String(a.f || "").trim();
      case "model": return Object.keys(a.cells || {}).length > 0;
      default: return a.v !== undefined;
    }
  }
  /* s is the share of the mark, from 0 to 1 */
  function grade(q, a) {
    if (!given(q, a)) return { s: 0, ok: false, blank: true };
    let s = 0;
    switch (q.k) {
      case "multi": s = a.v.length === q.a.length && q.a.every(i => a.v.includes(i)) ? 1 : 0; break;
      case "order": s = q.a.every((x, i) => a.v[i] === x) ? 1 : 0; break;
      case "assign": s = q.a.every((x, i) => a.v[i] === x) ? 1 : 0; break;
      case "fields": s = q.fields.filter((f, i) => fieldOk(f, a.v[i])).length / q.fields.length; break;
      case "interval": { const [lo, hi] = a.v.map(x => numbers(x)[0]); s = lo <= q.val && hi >= q.val && hi > 0 ? Math.max(0, lo / hi) : 0; return { s, ok: s > 0 }; }
      case "type": s = near(q, a.draft) ? 1 : 0; break;
      case "bank": s = q.val === undefined ? (a.v === 1 ? 1 : 0) : near({ val: q.val, tol: Number.isInteger(q.val) ? 1e-6 : Math.max(6e-6, Math.abs(q.val) * 0.004) }, a.draft) ? 1 : 0; break;
      case "write": { const t = (a.ticks || []).length / q.ticks.length; s = q.val === undefined ? t : (near(q, a.draft) ? 0.5 : 0) + t / 2; return { s, ok: s >= 0.75 }; }
      case "sjt": s = ((a.best === q.best) + (a.worst === q.worst)) / 2; break;
      case "self": s = a.v ? 1 : 0; break;
      case "sql": s = a.good ? 1 : 0; break;
      case "sheet": s = sheetOk(q, a) ? 1 : 0; break;
      case "model": { const b = LBO.blanks(); s = b.filter(r => LBO.ok(r, (a.cells || {})[r])).length / b.length; break; }
      default: s = a.v === q.a ? 1 : 0;
    }
    return { s, ok: s > 0.999 };
  }
  /* what's missing before it can be marked */
  function problem(q, a) {
    if (q.k === "self") return "";
    if (q.k === "type" && !numbers(a.draft).length) return "Type a number, such as 5/12, 0.42 or 42%.";
    if (q.k === "multi" && (a.v || []).length !== q.n) return `Pick ${q.n}.`;
    if (q.k === "order" && !given(q, a)) return "Tap every one of them first.";
    if (q.k === "interval") { const [lo, hi] = (a.v || []).map(x => numbers(x)[0]); if (lo === undefined || hi === undefined) return "Type both numbers."; if (lo > hi) return "The first number has to be the lower one."; }
    if (q.k === "bank" && q.val === undefined) return "";
    if (q.k === "bank" && !numbers(a.draft).length) return "Type a number, such as 5/12 or 0.42. Or press “Show the answer”.";
    if (!given(q, a)) return q.k === "sjt" ? "Pick a best and a worst." : "Answer first, or press “Show the answer”.";
    return "";
  }

  /* ---------- words for the review ---------- */
  function answer(q) {
    if (q.k === "tfc") return TFC[q.a];
    if (q.k === "mc") return q.figs ? "" : q.opts[q.a];
    if (q.k === "sjt") return `Best: ${q.o[q.best]}\nWorst: ${q.o[q.worst]}`;
    if (q.k === "sql" || q.k === "sheet") return "";
    return q.ans || "";
  }
  function after(q, a) {      /* shown under the working */
    let h = q.bank ? Mat.work(q) : "";
    if (q.k === "sql" || q.k === "sheet") h += `<pre>${esc(q.sol)}</pre>`;
    if (q.k === "bank" && q.val === undefined) h += `<div class="solved">${Mat.html(q.sol, "s")}</div>`;
    if (q.k === "write") h += `<p><b>One good answer</b></p>${UI.paras(q.model)}`;
    if (q.after) h += exhibits(q.after);
    if (q.grid) h += `<figure class="dice"><div aria-hidden="true">${q.grid.map(c => `<span class="${c[1] ? "hit" : ""}">${esc(c[0])}</span>`).join("")}</div><figcaption>${esc(q.cap)}</figcaption></figure>`;
    return h;
  }
  const ticks = (q, a, i) => `<fieldset class="pick col"><legend>Tick what your answer has</legend>${q.ticks.map((t, j) => `<label class="tick"><input type="checkbox" data-tick="${j}" data-q="${i}" ${(a.ticks || []).includes(j) ? "checked" : ""}> <span>${esc(t)}</span></label>`).join("")}</fieldset>`;
  const title = q => (q.seq ? q.seq.join(", ") + ", ?" : q.q.split("\n")[0]);

  return {
    body: (q, a, show) => (DRAW[q.k] || DRAW.mc)(q, a, show), picture, given, grade, problem, answer, after, ticks, title, pad, schema, shown, said, value, LBO, near,
    TFC, fieldOk, needsCheck: q => !["mc", "tfc"].includes(q.k), text: q => ["type", "bank", "interval", "fields", "write", "sql", "sheet", "model"].includes(q.k)
  };
})();
