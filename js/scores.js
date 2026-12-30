/* Games and scores: play anything, and see your best, your last few and whether you're getting better.
   It reads the same list of attempts as every other page. */
window.Scores = (function () {
  "use strict";
  const { esc, icon } = UI, runs = () => Store.get("attempts").list || [];
  /* [id, how to start it, name, one line, what the number means] */
  const SETS = [
    ["Speed", "maths", [["speed", "practice", "Mental maths", "Two minutes of sums. Type each answer.", " a minute"], ["eighty", "real", "80 in 8", "80 sums in 8 minutes. A wrong one costs a point, like Optiver's test.", ""], ["numberlogic", "real", "Number sequences", "What comes next? 26 of them against the clock.", "%"], ["flow", "real", "Sums and patterns", "Flow Traders style.", "%"]]],
    ["Trading", "trading", [["market", "practice", "Make a market", "Quote a price to buy and one to sell. Some traders know more than you.", "%"], ["marketwarm", "practice", "Make a market, easy", "The same idea with no clock.", "%"], ["horse", "practice", "Horse race", "Turn strength into chances, then find the good bet.", "%"], ["hilo", "practice", "Higher or lower", "Pick a side, then decide how much to bet.", "%"], ["auction", "practice", "Sealed bids", "Win the auction without paying too much.", "%"], ["books", "real", "Order books", "Spot the free money before time runs out.", "%"], ["intervals", "real", "Estimates", "Give a range that's tight and still right.", "%"], ["likelihood", "real", "Rank the chances", "Put events in order, from least to most likely.", "%"]]],
    ["Focus and memory", "games", [["g-numberbox", "practice", "Hit the target", "Use all four numbers to make the target.", ""], ["g-digits", "practice", "Remember the digits", "One more digit each time you're right.", ""], ["g-codes", "practice", "Match the code", "Find the one that's exactly the same.", ""], ["g-shapes", "practice", "Circle or square", "Fast, until the rule swaps.", ""], ["g-towers", "practice", "Towers", "Match the picture in as few moves as you can.", ""], ["g-balloon", "practice", "Balloons", "Bank the money before it bursts.", "$"]]]
  ];
  const ALL = SETS.flatMap(s => s[2]), of = id => ALL.find(g => g[0] === id);
  /* 80 in 8 is known by its marks, not a percentage */
  const num = a => { if (a.test === "eighty") { const x = String(a.text).replace("−", "-").match(/^-?\d+(\.\d+)?/); return x ? +x[0] : undefined; } return a.count !== undefined ? a.count : a.pct; };
  const plays = id => { const g = of(id); return runs().filter(a => (a.test === id || (id === "market" && a.test === "b-mkt")) && !a.part && num(a) !== undefined && (g[1] !== "real" || a.mode === "real") && (id !== "speed" || ((a.len || 120) === 120 && !a.op && (a.level || "std") === "std"))); };
  /* after a game: how it compares with the ones before it */
  const before = e => { const l = plays(e.test).filter(a => a.id < e.id).map(num), v = num(e); if (e.part || v === undefined) return ""; if (!l.length) return "That's your first score. Play again to beat it."; const b = Math.max(...l); return `${v > b ? `Your old best was ${show(e.test, b)}.` : `Your best is ${show(e.test, b)}.`} Last time: ${show(e.test, l[l.length - 1])}.`; };
  const show = (id, v) => { const u = of(id)[4], n = Math.round(v * 100) / 100; return id === "eighty" ? `${n} of 80` : u === "$" ? `$${v.toFixed(2)}` : `${n}${u}`; };
  /* the latest three against the first three, once there are enough of each */
  function change(id) {
    const v = plays(id).map(num), mean = l => l.reduce((a, b) => a + b, 0) / l.length; if (v.length < 2) return null; const k = Math.min(3, Math.floor(v.length / 2)), d = mean(v.slice(-k)) - mean(v.slice(0, k)), big = Math.max(...v.map(Math.abs), 1); return Math.abs(d) < big * .02 ? { d: 0, w: "Steady" } : { d, w: `${d > 0 ? "Up" : "Down"} ${show(id, Math.abs(d)).replace(" of 80", " marks")}` };
  }
  function card([id, mode, n, s]) {
    const l = plays(id), v = l.map(num), t = TESTS.find(x => x.id === id), c = change(id), best = v.length ? Math.max(...v) : 0; if (!t) return "";
    return `<li class="card gcard"><div class="top"><div><h3>${esc(n)}</h3><p>${esc(s)}</p></div><button class="${l.length ? "" : "go"}" data-act="start" data-v="${mode}:${id}" aria-label="Play ${esc(n)}">${Runner.parked[`${mode}:${id}`] ? "Carry on" : "Play"}</button></div>
      ${l.length ? `<dl class="gstats"><div><dt>Best</dt><dd>${show(id, best)}</dd></div><div><dt>Last</dt><dd>${show(id, v[v.length - 1])}</dd></div><div><dt>Played</dt><dd>${l.length}</dd></div></dl>${v.length > 1 ? `<p class="gtrend">${UI.spark(v.slice(-12).map(x => Math.max(0, x)), Math.max(best, 1))}<b class="${c && c.d > 0 ? "good" : ""}">${c ? c.w : ""}</b></p>` : `<p class="tell">Play once more to see if you're improving.</p>`}<p><a href="#t-${id}">Rules and every score</a></p>` : `<p><a href="#t-${id}">Rules</a></p>`}</li>`;
  }
  /* the two games against computer players. The number that counts is the place you came */
  const RIVALS = [["sarge", "Drill Sergeant", "Answer before the drill reaches you. A slow or wrong one costs a heart, and the last one left wins."], ["fall", "Avalanche", "Race down five places against seven others. Right answers move you on, and the ones at the back are out."]];
  function rival([id, n, s]) {
    const l = Store.get("places")[id] || [], x = l[l.length - 1], wins = l.filter(y => y.p === 1).length;
    return `<li class="card gcard"><div class="top"><div><h3>${n}</h3><p>${s}</p></div><button class="${l.length ? "" : "go"}" data-act="rival" data-v="${id}" aria-label="Play ${n}">Play</button></div>${l.length ? `<dl class="gstats"><div><dt>Best</dt><dd>${Fall.th(Math.min(...l.map(y => y.p)))}</dd></div><div><dt>Last</dt><dd>${Fall.th(x.p)}</dd></div><div><dt>Wins</dt><dd>${wins} of ${l.length}</dd></div></dl><p class="tell">Last time: ${x.r} right, ${x.w} wrong.</p>` : ""}<p><button class="quiet" data-act="playwith" data-v="${id}">Choose the topic and level</button></p></li>`;
  }
  const total = () => { const p = ALL.map(g => plays(g[0]).length), c = ALL.map(g => change(g[0])).filter(Boolean); return { plays: p.reduce((a, b) => a + b, 0), tried: p.filter(Boolean).length, up: c.filter(x => x.d > 0).length, of: c.length }; };
  function Page() {
    const t = total();
    return `${Pages.crumbs([["Games"]])}<header class="page"><h1>Games</h1><p class="lead">Just play. Every score is kept, and all that matters is that yours goes up.</p></header>
      ${t.plays ? `<section class="card pathtop"><div class="top"><h2>${t.of ? `Improving at ${t.up} of ${t.of}` : `${t.plays} game${t.plays === 1 ? "" : "s"} played`}</h2><b class="pct">${icon("star")}</b></div><p class="tell">${t.of ? `${t.plays} games played. It compares your latest scores with your first ones.` : "Play the same one twice to see if you're improving."}</p></section>` : ""}
      <section class="stagep"><div class="top"><h2>Beat the others</h2></div><ul class="glist">${RIVALS.map(rival).join("")}<li class="card gcard"><div class="top"><div><h3>Challenge a friend</h3><p>You both get the same questions. The link you send carries your score.</p></div><button data-act="playwith" data-v="link" aria-label="Challenge a friend">Set up</button></div></li></ul></section>
      ${SETS.map(([h, , l]) => `<section class="stagep"><div class="top"><h2>${h}</h2></div><ul class="glist">${l.map(card).join("")}</ul></section>`).join("")}`;
  }
  return { Page, before, total, of, plays, show, change, num };
})();
