/* The Learn pages: short lessons, example answers and the formula sheet. The words are in lessons.js. */
window.Learn = (function () {
  "use strict";
  const { esc, icon, exhibits, today } = UI;
  const lesson = id => LESSONS.find(l => l.id === id), example = id => EXAMPLES.find(x => x.id === id);
  const done = () => Store.get("learn").done || {};
  const paras = s => String(s).split("\n").filter(Boolean).map(x => `<p>${esc(x)}</p>`).join("");

  /* ---------- small drawings ---------- */
  const FIG = {
    /* people or emails as dots: a solid dot shows the sign, a hollow one doesn't */
    dots(f) {
      const all = f.groups.flatMap(([n, c]) => Array(n).fill(c));
      return `<figure class="ex dotsfig"><figcaption>${esc(f.title)}</figcaption><div class="dots" role="img" aria-label="${esc(f.groups.map(g => g[2]).join(", "))}">${all.map(c => `<i class="${c}"></i>`).join("")}</div><ul class="key">${f.groups.map(g => `<li><i class="${g[1]}"></i>${esc(g[2])}</li>`).join("")}</ul></figure>`;
    },
    tree: f => `<figure class="ex treefig"><p class="root">${esc(f.root)}</p><ul>${f.kids.map(([t, l]) => `<li><b>${esc(t)}</b><ul>${l.map(x => `<li>${esc(x)}</li>`).join("")}</ul></li>`).join("")}</ul></figure>`,
    split(f) {
      const sum = f.parts.reduce((n, p) => n + p[1], 0);
      return `<figure class="ex splitfig"><div class="split">${f.parts.map(([t, s], i) => `<span class="p${i + 1}" style="flex:${s}" title="${esc(t)}: ${s} seconds">${s / sum > 0.2 ? esc(t) : ""}</span>`).join("")}</div><ol class="key">${f.parts.map(([t, s], i) => `<li><i class="p${i + 1}"></i>${esc(t)}, ${s} seconds</li>`).join("")}</ol></figure>`;
    },
    matrix(f) {
      const one = ([s, c]) => Make.fig([[s, 50, 50, 28, c, 0]]);
      return `<figure class="ex"><div class="matrix">${f.cells.map(c => `<span>${one(c)}</span>`).join("")}<span class="gap">?</span></div><div class="choices">${f.opts.map((c, i) => `<span><b>${"ABCD"[i]}</b>${one(c)}</span>`).join("")}</div></figure>`;
    }
  };
  const figure = f => (f ? (FIG[f.kind] ? FIG[f.kind](f) : exhibits(f)) : "");
  const code = c => (c ? `<pre><code>${esc(c)}</code></pre>` : "");

  /* ---------- buttons that lead to practice ---------- */
  const button = ([act, v, t], cls) => `<button class="${cls || ""}" data-act="${act}" data-v="${esc(v)}">${esc(t || (act === "talkone" ? "Answer one out loud" : "Try one yourself"))}</button>`;
  /* the lesson that explains a kind of question, for the link after a wrong answer */
  function forType(stat, type) {
    const k = `${stat}:${String(type || "").replace(/^m:/, "")}`, has = (l, x) => (l.on || "").split(/,(?! )/).includes(x);
    return LESSONS.find(l => has(l, k)) || LESSONS.find(l => has(l, stat + ":*"));
  }

  /* ---------- lists ---------- */
  const TABS = [["learn", "Lessons"], ["examples", "Example answers"], ["formulas", "Formulas"]];
  const tabs = on => `<nav class="subnav" aria-label="Learn">${TABS.map(([h, t]) => `<a href="#${h}" ${h === on ? 'aria-current="page"' : ""}>${t}</a>`).join("")}</nav>`;
  const card = (h, x, sub, d) => `<li><a href="#${h}"><span class="badge k-${x.k}">${icon(x.ic || "quote")}</span><span><b>${esc(x.t)}</b><small>${esc(sub)}</small></span>${d ? `<span class="tickb">${icon("check")}<span class="sr">Done</span></span>` : ""}</a></li>`;
  /* what to read next: the lesson for the weakest type, or the first one not done */
  function next() {
    const d = done(), w = Runner.weak().map(x => [forType(x.b, x.t), x]).find(([l]) => l && !d[l.id]);
    if (w) return { l: w[0], why: `You got ${w[1].ok} of your last ${w[1].of} right on this.` };
    const l = LESSONS.find(x => !d[x.id]); return l ? { l, why: l.sum } : null;
  }
  function Lessons() {
    const d = done(), n = LESSONS.filter(l => d[l.id]).length, up = next(), groups = [...new Set(LESSONS.map(l => l.group))];
    return `${Pebble.band("learn", "Learn", "Short lessons, about four minutes each. Every one has a worked example, the usual traps, and practice to try straight after.", "happy", "cap")}${tabs("learn")}
    <section class="card upnext">${Pebble.draw(up ? "happy" : "open", { prop: "cap" })}<div><p class="mode">${n ? `${n} of ${LESSONS.length} lessons done` : "Start here"}</p>${up ? `<h2>${esc(up.l.t)}</h2><p>${esc(up.why)}</p><p class="row"><a class="btn go" href="#l-${up.l.id}">Start the lesson</a></p>` : `<h2>You've done them all</h2><p>Come back to any of them before a test.</p>`}${n ? `<i class="meter"><b style="width:${n / LESSONS.length * 100}%"></b></i>` : ""}</div></section>
    ${groups.map(g => `<section class="lot-l"><h2>${esc(g)}</h2><ul class="lessons">${LESSONS.filter(l => l.group === g).map(l => card("l-" + l.id, l, l.sum, d[l.id])).join("")}</ul></section>`).join("")}`;
  }
  function Examples() {
    const kinds = [...new Set(EXAMPLES.map(x => x.kind))], d = done();
    return `${Pebble.band("learn", "Learn", "A weak answer and a strong one, side by side, with notes on what makes the difference. The people, firms and figures are made up, so borrow the shape and use your own stories.", "happy", "cap")}${tabs("examples")}
    ${kinds.map(k => `<section class="lot-l"><h2>${esc(k)}</h2><ul class="lessons">${EXAMPLES.filter(x => x.kind === k).map(x => card("x-" + x.id, x, x.len, d["x-" + x.id])).join("")}</ul></section>`).join("")}`;
  }
  const Formulas = () => `${Pebble.band("learn", "Learn", "The formulas that come up most, when to use each one, and a small example to check it against.", "happy", "cap")}${tabs("formulas")}
    ${FORMULAS.map(([t, k, l]) => `<section class="card forms k-${k}"><h2 class="withic">${icon(k)}${esc(t)}</h2><dl>${l.map(([n, f, w, e]) => `<div><dt>${esc(n)}</dt><dd class="f">${esc(f)}</dd><dd>${esc(w)}</dd><dd class="e">${esc(e)}</dd></div>`).join("")}</dl></section>`).join("")}`;

  /* ---------- one lesson ---------- */
  const crumbs = l => Pages.crumbs(l), after = (l, id) => l[(l.findIndex(x => x.id === id) + 1) % l.length];
  function Lesson(id) {
    const l = lesson(id); if (!l) return Pages.Missing(); const e = l.eg, d = done()[id], nx = after(LESSONS, id), see = (l.see || []).map(example).filter(Boolean);
    return `${crumbs([["Learn", "learn"], [l.t]])}${Pages.flat("k-" + l.k, icon(l.ic), esc(l.t), esc(l.sum))}
    <div class="lesson k-${l.k}"><section class="card"><ol class="steps-l">${l.steps.map(([h, t, f, c], i) => `<li class="step"><i aria-hidden="true">${i + 1}</i><div><h3>${esc(h)}</h3>${paras(t)}${figure(f)}${code(c)}</div></li>`).join("")}</ol></section>
    <section class="card"><h2>Worked example</h2><p class="ask">${esc(e.q)}</p>${figure(e.fig)}${e.work.length ? `<details class="qa work"><summary><span>Have a go, then see the working</span></summary><div class="inside">${code(e.code)}<ol class="working">${e.work.map(w => `<li>${esc(w)}</li>`).join("")}</ol>${e.a ? `<p class="answer">${esc(e.a)}</p>` : ""}</div></details>` : code(e.code)}</section>
    ${l.fig ? figure(l.fig) : ""}
    <section class="rule"><h2>Remember</h2>${l.rule.map(r => `<p>${esc(r)}</p>`).join("")}</section>
    <section class="card"><h2>Easy to get wrong</h2><ul class="traps">${l.traps.map(t => `<li>${icon("cross")}<span>${esc(t)}</span></li>`).join("")}</ul></section>
    ${see.length ? `<section class="lot-l"><h2>See it done well</h2><ul class="lessons">${see.map(x => card("x-" + x.id, x, `Example answer, ${x.len}`)).join("")}</ul></section>` : ""}
    ${(u => (u ? `<p class="row"><a class="btn" href="#u-${u.id}">${icon("left")}Back to the topic: ${esc(u.n)}</a></p>` : ""))(Coach.U.find(u => u.L.includes(id)))}<p class="row starts">${(u => (u ? `<button class="go" data-act="unit" data-v="${u.id}">Practise 10 questions</button>` : button(l.go, "go")))(Coach.U.find(u => u.L.includes(id)))}<button class="${d ? "did" : ""}" data-act="learnt" data-v="${id}" aria-pressed="${!!d}">${icon("check")}${d ? "Learnt" : "Mark as learnt"}</button><a class="btn" href="#l-${nx.id}">Next: ${esc(nx.t)}</a></p>${d ? Prep.onward() : ""}</div>`;
  }

  /* ---------- one example answer ---------- */
  const marked = s => String(s).split("\n").map(p => `<p>${esc(p).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\{\{(.+?)\|(\d)\}\}/g, '<mark>$1<sup>$2</sup></mark>')}</p>`).join("");
  const side = (kind, [text, notes]) => `<section class="ans ${kind}"><h2>${icon(kind === "weak" ? "cross" : "check")}${kind === "weak" ? "Weaker" : "Stronger"}</h2>${marked(text)}<ol class="notes">${notes.map(n => `<li>${esc(n)}</li>`).join("")}</ol></section>`;
  function Example(id) {
    const x = example(id); if (!x) return Pages.Missing(); const nx = after(EXAMPLES, id), d = done()["x-" + id], from = LESSONS.filter(l => (l.see || []).includes(id));
    return `${crumbs([["Learn", "learn"], ["Example answers", "examples"], [x.t]])}${Pages.flat("k-" + x.k, icon("quote"), esc(x.t), `${esc(x.len[0].toUpperCase() + x.len.slice(1))}. ${esc(x.note || "The person and the numbers are made up. Borrow the shape, not the story.")}`)}
    <div class="vs">${side("weak", x.weak)}${side("strong", x.strong)}</div>
    ${from.length ? `<section class="lot-l"><h2>The lesson behind it</h2><ul class="lessons">${from.map(l => card("l-" + l.id, l, l.sum, done()[l.id])).join("")}</ul></section>` : ""}
    <p class="row starts">${button(x.go, "go")}<button class="${d ? "did" : ""}" data-act="learnt" data-v="x-${id}" aria-pressed="${!!d}">${icon("check")}${d ? "Read" : "Mark as read"}</button>${Stories.from(id)}<a class="btn" href="#x-${nx.id}">Next: ${esc(nx.t)}</a></p>${d ? Prep.onward() : ""}`;
  }

  /* ticking one off. Starting its practice ticks it too. */
  function tick(id, on) { const L = Store.get("learn"); L.done = L.done || {}; if (on === undefined) on = !L.done[id]; if (on) L.done[id] = L.done[id] || today(); else delete L.done[id]; Store.set("learn", L); if (on) Prep.saw(/^x-/.test(id) ? "eg:" + id.slice(2) : "learn:" + id); return on; }
  const spots = () => [["learn", "Lessons", "Learn"], ["examples", "Example answers", "Learn"], ["formulas", "Formula sheet", "Learn"]].concat(LESSONS.map(l => ["l-" + l.id, l.t, "Lesson", l.sum]), EXAMPLES.map(x => ["x-" + x.id, x.t, "Example answer", x.kind]));
  function Page(route) {
    if (route === "learn") return Lessons(); if (route === "examples") return Examples(); if (route === "formulas") return Formulas();
    return route.startsWith("l-") ? Lesson(route.slice(2)) : Example(route.slice(2));
  }
  const mine = r => /^(learn|examples|formulas)$|^[lx]-/.test(r);
  return { Page, mine, forType, lesson, example, tick, done, spots, card, marked };
})();
