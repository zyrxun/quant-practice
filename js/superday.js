/* The final round: three more trading games, interview chains, a full superday run, and the page that lists the stations.
   Loaded after quant.js, so these tests stay on the lists. Nothing here is locked. */
(function () {
  "use strict";
  const n1 = x => String(Math.round(x * 10) / 10).replace("-", "−"), usd = x => (x < 0 ? "−$" : "$") + Math.abs(Math.round(x)).toLocaleString("en-US");
  const top = (l, r) => `<div class="gbar"><span>${l}</span><span class="gclock">${r || ""}</span></div><div class="timebar"><i style="width:100%"></i></div>`;
  function countdown(g, box, secs, over) { const end = performance.now() + secs * 1000; g.every(200, () => { const l = Math.max(0, (end - performance.now()) / 1000), c = box.querySelector(".gclock"), t = box.querySelector(".timebar"); if (c) c.textContent = `0:${String(Math.ceil(l)).padStart(2, "0")}`; if (t) { t.firstChild.style.width = `${l / secs * 100}%`; t.classList.toggle("late", l < 8); } if (l <= 0) over(); }); }
  const go = (g, box, f) => { const b = box.querySelector("[data-x]"); g.keys = k => { if (k !== "Enter") return false; g.keys = null; f(); }; b.addEventListener("click", () => { g.keys = null; f(); }); };

  /* ---------- horse race: turn strength into chances, then find the bet ---------- */
  function raceOf(K) {
    for (;;) {
      const n = K.int(4, 6), a = Array.from({ length: n }, () => K.int(1, 9)), S = a.reduce((x, y) => x + y, 0), arb = Math.random() < 0.4, cut = arb ? 0.9 + Math.random() * 0.06 : 1.05 + Math.random() * 0.12;
      const w = a.map(x => x / S * (0.72 + Math.random() * 0.56)), W = w.reduce((x, y) => x + y, 0), pay = w.map(x => Math.max(1.1, Math.round(W / x / cut * 10) / 10)), ev = a.map((x, i) => x / S * pay[i] - 1), book = pay.reduce((s, x) => s + 1 / x, 0), o = ev.map((e, i) => [e, i]).sort((x, y) => y[0] - x[0]);
      if (Math.abs(book - 1) < 0.025 || (book < 1) !== arb || Math.abs(o[0][0]) < 0.05 || (o[0][0] > 0 && o[0][0] - o[1][0] < 0.08)) continue;
      return { a, S, pay, ev, book, best: o[0][0] > 0 ? o[0][1] : -1 };
    }
  }
  window.RaceOf = raceOf;
  Games.list.horse = {
    name: "Horse race", like: "Reported in Optiver's game day", mins: 6,
    how: "Each horse has a strength, and its chance of winning is its strength ÷ the total. A bookmaker shows what it pays for each $1, stake included. Pick the best bet, or no bet. Then say if backing every horse locks in a profit. 6 races, 50 seconds each.",
    about: "Two sums. A bet is good if chance × payout is above 1. Backing them all is a sure profit if the 1 ÷ payouts add up to less than 1.",
    play(box, done) {
      const g = Games.begin(box, done), K = Gen.kit(Math.random), N = 6; let n = 0, pts = 0; const notes = [];
      function race() {
        if (n >= N) return g.end({ score: pts, max: N * 2, text: `${pts} of ${N * 2} points`, notes }); n++; const r = raceOf(K); let bet = null, arb = null;
        const draw = shown => {
          box.innerHTML = `<div class="mk">${top(`Race ${n} of ${N}`)}<ul class="horses">${r.a.map((x, i) => `<li><button type="button" data-h="${i}" aria-pressed="${bet === i}" class="${shown ? i === r.best ? "right" : bet === i ? "wrong" : "" : ""}" ${shown ? "disabled" : ""}><b>${"ABCDEF"[i]}</b><span>Strength ${x}</span><span>Pays <b>${r.pay[i].toFixed(1)}</b></span>${shown ? `<small>${Math.round(x / r.S * 100)}% to win, worth ${(1 + r.ev[i]).toFixed(2)} for each $1</small>` : ""}</button></li>`).join("")}<li><button type="button" data-h="-1" aria-pressed="${bet === -1}" class="${shown ? r.best === -1 ? "right" : bet === -1 ? "wrong" : "" : ""}" ${shown ? "disabled" : ""}><b>No bet</b></button></li></ul>
            <div class="yesno"><p>Does backing every horse lock in a profit?</p>${["Yes", "No"].map((t, i) => `<button type="button" data-y="${i ? 0 : 1}" class="${shown ? ((r.book < 1 ? 1 : 0) === (i ? 0 : 1) ? "right" : arb === (i ? 0 : 1) ? "wrong" : "") : ""}" aria-pressed="${arb === (i ? 0 : 1)}" ${shown ? "disabled" : ""}>${t}</button>`).join("")}</div>
            ${shown ? `<div class="tape"><p>${shown}</p></div><button class="go" data-x>${n < N ? "Next race" : "Finish"}</button>` : `<button class="go" data-x ${bet === null || arb === null ? "disabled" : ""}>Lock it in</button>`}</div>`;
          if (shown) { go(g, box, race); const b = box.querySelector("[data-x]"); if (b && b.getBoundingClientRect().bottom > innerHeight - 8) b.scrollIntoView({ block: "end" }); return; }
          box.querySelectorAll("[data-h]").forEach(b => b.addEventListener("click", () => { bet = +b.dataset.h; paint(); })); box.querySelectorAll("[data-y]").forEach(b => b.addEventListener("click", () => { arb = +b.dataset.y; paint(); })); box.querySelector("[data-x]").addEventListener("click", mark);
        };
        const paint = () => { box.querySelectorAll("[data-h]").forEach(b => b.setAttribute("aria-pressed", bet === +b.dataset.h)); box.querySelectorAll("[data-y]").forEach(b => b.setAttribute("aria-pressed", arb === +b.dataset.y)); box.querySelector("[data-x]").disabled = bet === null || arb === null; };
        const mark = () => { g.clear(); const a = bet === r.best, b = arb === (r.book < 1 ? 1 : 0), nm = r.best < 0 ? "no bet" : "horse " + "ABCDEF"[r.best]; pts += a + b; const say = `${a ? "Right bet" : `The best choice was ${nm}`}${r.best >= 0 ? `, worth ${(1 + r.ev[r.best]).toFixed(2)} for each $1` : ", since every horse is worth less than $1"}. The 1 ÷ payouts add up to ${r.book.toFixed(2)}, so backing them all ${r.book < 1 ? "is a sure profit" : "loses money"}${b ? "." : ", and you said the opposite."}`; notes.push(`Race ${n}: ${say}`); draw(say); };
        draw(""); countdown(g, box, 50, mark);
      }
      race();
    }
  };

  /* ---------- higher or lower: the side is easy, the size is the test ---------- */
  const PAYS = [1, 1, 1, 1, 0.8, 1.2, 0.8, 1.5, 0.8, 1.2];
  const kelly = (c, b) => { const up = (13 - c) / 13, dn = (c - 1) / 13, p = Math.max(up, dn), f = Math.max(0, p - (1 - p) / b); return { p, f, side: up === dn ? 0 : up > dn ? 1 : -1 }; };
  window.HiLo = { kelly, PAYS };
  Games.list.hilo = {
    name: "Higher or lower", like: "Betting games reported at IMC, SIG and Optiver", mins: 5,
    how: "A card from 1 to 13 shows, and you bet on whether the next one is higher or lower. The next card is random each time, and a tie loses. Choose a side and how much of your money to bet. What a win pays changes, so read it. You start with $1,000 and get 10 rounds.",
    about: "Your marks are for the side and the size, not for luck. The right size is Kelly: chance of winning minus chance of losing ÷ what a win pays.",
    play(box, done) {
      const g = Games.begin(box, done), K = Gen.kit(Math.random), N = 10; let n = 0, pts = 0, cash = 1000, over = 0, under = 0; const notes = [];
      function round() {
        if (n >= N || cash < 1) return fin(); const c = K.int(1, 13), b = PAYS[n], k = kelly(c, b); n++; let side = 0, f = null;
        box.innerHTML = `<div class="mk">${top(`Round ${n} of ${N}`)}<div class="cards"><span class="pcard">${c}</span><span class="pcard back">?</span></div><div class="state two2"><div><small>Your money</small><b>${usd(cash)}</b></div><div><small>A win pays</small><b>${b} to 1</b></div></div>
          <div class="yesno"><button type="button" data-s="1" aria-pressed="false">Higher</button><button type="button" data-s="-1" aria-pressed="false">Lower</button></div><p class="gsay">How much of your money?</p><div class="sizes">${[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map(x => `<button type="button" data-f="${x}" aria-pressed="false">${x}%</button>`).join("")}</div><button class="go" data-x disabled>Bet</button></div>`;
        const paint = () => { box.querySelectorAll("[data-s]").forEach(e => e.setAttribute("aria-pressed", side === +e.dataset.s)); box.querySelectorAll("[data-f]").forEach(e => e.setAttribute("aria-pressed", f === +e.dataset.f)); box.querySelector("[data-x]").disabled = f === null || (f > 0 && !side); };
        box.querySelectorAll("[data-s]").forEach(e => e.addEventListener("click", () => { side = +e.dataset.s; paint(); })); box.querySelectorAll("[data-f]").forEach(e => e.addEventListener("click", () => { f = +e.dataset.f; paint(); }));
        const mark = late => {
          g.clear(); const x = K.int(1, 13), want = k.f * 100, good = f === 0 || !k.side || side === k.side, gapp = Math.abs((f || 0) - want), got = late || !good ? 0 : gapp <= 10.5 ? 2 : gapp <= 21 ? 1 : 0; pts += got; const stake = cash * (late ? 0 : f || 0) / 100, win = side > 0 ? x > c : x < c; if (f > want + 10.5) over++; if (!late && good && f < want - 10.5) under++;
          if (stake) cash += win ? stake * b : -stake; const say = `${late ? "Out of time. " : ""}The card was ${x}${stake ? `: you ${win ? "won " + usd(stake * b) : "lost " + usd(stake)}` : ""}. ${k.f > 0 ? `${k.side > 0 ? "Higher" : "Lower"} wins ${Math.round(k.p * 100)}% of the time, so bet about ${Math.round(want)}%` : "Neither side is worth a bet at that price, so bet nothing"}. ${got} of 2.`; notes.push(`Round ${n}, card ${c}, pays ${b}: ${say}`);
          box.innerHTML = `<div class="mk"><div class="gbar"><span>Round ${n} of ${N}</span><span>${pts} points</span></div><div class="cards"><span class="pcard">${c}</span><span class="pcard">${x}</span></div><div class="state two2"><div><small>Your money</small><b>${usd(cash)}</b></div><div><small>Right size</small><b>${Math.round(want)}%</b></div></div><div class="tape"><p>${say}</p></div><button class="go" data-x>${n < N && cash >= 1 ? "Next" : "Finish"}</button></div>`; go(g, box, round);
        };
        box.querySelector("[data-x]").addEventListener("click", () => mark(false)); countdown(g, box, 30, () => mark(true));
      }
      const fin = () => g.end({ score: pts, max: N * 2, text: `${pts} of ${N * 2} points`, notes: [`You finished with ${usd(cash)}. That part is luck; the marks are for your choices.`].concat(over > 2 ? ["You bet too much too often. Twice the right size has no long-run growth at all, and more than that loses."] : [], under > 2 ? ["You were too careful with good bets. Say your edge out loud, then size it."] : [], notes) });
      round();
    }
  };

  /* ---------- sealed-bid auction: winning is bad news ---------- */
  const NOISE = 30, SHADE = [20, 28];
  Games.list.auction = {
    name: "Sealed bids", like: "SIG's group auction game, by one guide", mins: 4,
    how: "Five people bid for the same prize. Nobody knows its value. Each of you gets your own estimate, which is off by up to 30 either way. The highest bid wins and pays what they bid. Bid for profit, not to win. 8 auctions, 30 seconds each.",
    about: "If you win, your estimate was probably the highest of the five, so it was probably too high. Bid well under it. That's the winner's curse.",
    play(box, done) {
      const g = Games.begin(box, done), U = (a, b) => a + Math.random() * (b - a), N = 8; let n = 0, pts = 0, cash = 0, high = 0, won = 0; const notes = [];
      function round() {
        if (n >= N) return g.end({ score: pts, max: N * 2, text: `${pts} of ${N * 2} points`, notes: [`You won ${won} of ${N} and made ${n1(cash)} in total. Part of that is luck.`].concat(high > 2 ? ["You bid too close to your estimate. Before you bid, ask what it would mean if you won."] : [], notes) });
        n++; const V = Math.round(U(100, 400)), s = Math.round(V + U(-NOISE, NOISE)), others = Array.from({ length: 4 }, () => Math.round(V + U(-NOISE, NOISE) - U(...SHADE)));
        box.innerHTML = `<div class="mk">${top(`Auction ${n} of ${N}`)}<div class="state two2"><div><small>Your estimate</small><b>${s}</b></div><div><small>Off by up to</small><b>${NOISE}</b></div></div><form class="mform"><div class="type"><label for="bid">Your bid</label>${CodeKeys.digits("bid", `<input id="bid" inputmode="decimal" autocomplete="off">`)}</div><button class="go">Send the bid</button></form></div>`;
        const f = box.querySelector("form"); if (matchMedia("(pointer:fine)").matches) f.querySelector("#bid").focus({ preventScroll: true });
        const mark = b => {
          g.clear(); const under = b === null ? null : s - b, got = b === null ? 0 : under >= 24 && under <= 38 ? 2 : under >= 18 && under <= 46 ? 1 : 0, best = Math.max(...others), win = b !== null && b > best; pts += got; if (b !== null && under < 18) high++; if (win) { won++; cash += V - b; }
          const say = `${b === null ? "Out of time. " : win ? `You won at ${n1(b)} and it was worth ${V}: ${V - b >= 0 ? "+" : "−"}${n1(Math.abs(V - b))}. ` : `Someone else won at ${best}. It was worth ${V}. `}${b === null ? "" : under < 18 ? `You bid only ${n1(under)} under your estimate. About 30 under is best here.` : under > 46 ? `You bid ${n1(under)} under your estimate, so you'd hardly ever win. About 30 under is best here.` : `${n1(under)} under your estimate is ${got === 2 ? "about right" : "close to right"}.`} ${got} of 2.`; notes.push(`Auction ${n}, estimate ${s}: ${say}`);
          box.innerHTML = `<div class="mk"><div class="gbar"><span>Auction ${n} of ${N}</span><span>${pts} points</span></div><div class="state two2"><div><small>Worth</small><b>${V}</b></div><div><small>Your profit so far</small><b>${n1(cash)}</b></div></div><div class="tape"><p>${say}</p><p>The other bids: ${others.slice().sort((x, y) => y - x).join(", ")}.</p></div><button class="go" data-x>${n < N ? "Next auction" : "Finish"}</button></div>`; go(g, box, round);
        };
        f.addEventListener("submit", e => { e.preventDefault(); e.stopPropagation(); const b = Gen.parseAnswer(f.querySelector("#bid").value); if (Number.isFinite(b)) mark(b); }); countdown(g, box, 30, () => mark(null));
      }
      round();
    }
  };

  /* ---------- the tests ---------- */
  const set = (name, n, make, o) => Object.assign({ kind: "set", name, n, make, back: true, skip: true }, o), game = id => ({ kind: "game", name: Games.list[id].name, game: id }), talk = (name, only) => ({ kind: "talk", name, only }), mins = m => m * 60, base = window.TESTS.slice();
  Object.assign(SOURCES, { tmImc: ["TraderMath: IMC interview guide, December 2026", "https://tradermath.org/knowledge-base/everything-you-need-to-know-about-the-imc-interview"], tmSig: ["TraderMath: SIG interview guide, December 2026", "https://tradermath.org/knowledge-base/sig-interview-guide"], qvOpt2: ["QuantVault: Optiver interview guide, December 2026", "https://quantvault.org/optiver-interview-guide.html"], citsec: ["Citadel Securities: quantitative trading interview process, November 2026", "https://www.citadelsecurities.com/?p=46103"], jsInt: ["Jane Street: trading interviews", "https://www.janestreet.com/trading-interviews"] });
  TRACKS.push({ id: "pe", name: "Superday", firms: "Final rounds at trading firms", short: "Trading games, interview chains and a full final round" });
  const add = (id, name, like, facts, parts, more) => TESTS.push(Object.assign({ id, track: "pe", name, like, facts, parts, firms: [], src: [], unsure: [] }, more)), chain = (nm, o) => set(nm || "Interview chain", 4, (r, w, opt) => Chains.pick(r, opt), Object.assign({ secs: mins(8), stat: "chain", calc: false }, o));
  add("superday", "Full superday", "A whole final round, in order", ["9 stations", "About an hour", "The clock stops between stations"], [game("market"), chain("Technical round 1"), game("horse"), set("Estimates", 8, r => Make.intervals(r, 8), { per: 45, back: false, stat: "trading" }), chain("Technical round 2"), game("hilo"), game("auction"), talk("Fit: why trading", "why"), talk("Fit: under pressure", "hard")], { wide: true, src: ["tmImc", "tmSig", "qvOpt2", "jsInt"], tip: "Talk the whole time, even here on your own. At the real thing, quiet thinking looks like being stuck.", unsure: ["No firm runs exactly this. It joins stations that guides report from IMC, SIG and Optiver.", "How each station is weighed. The marks here are my own."] });
  add("horse", "Horse race", "Reported in Optiver's game day", ["6 races", "50 seconds each", "Find the best bet, then the sure profit"], [game("horse")], { src: ["qvOpt2"], unsure: ["One guide describes it, with 4 to 8 horses. The time limit and the marks are mine."] });
  add("hilo", "Higher or lower", "Betting games, by reports from IMC, SIG and Optiver", ["10 rounds", "30 seconds each", "Marked on side and size"], [game("hilo")], { src: ["tmImc"], unsure: ["Firms change the rules each time. The idea that carries over is sizing by your edge."] });
  add("auction", "Sealed bids", "Like the group auction game one guide reports at SIG", ["8 auctions", "30 seconds each", "4 computer bidders"], [game("auction")], { src: ["tmSig"], unsure: ["The real one is a board game with other candidates, and they also watch how you treat people."] });
  add("chain", "Interview chain", "Technical rounds at every trading firm", ["4 linked questions", "8 minutes", "Each one builds on the last"], [chain()], { src: ["jsInt", "tmSig"], tip: "Say what you'd check before you calculate. The follow-up is often a small twist on the same idea." });
  add("baseline", "Starting check", "See where you stand before you plan", ["4 parts", "About 25 minutes", "It fills in your roadmap"], [set("Quick sums", 40, r => Gen.tradeMath(r, 40), { secs: mins(4), back: false, skip: false, quick: true, mark: -1, stat: "trade", nocalc: true }), set("Sequences", 6, (r, w) => Gen.sequences(r, 6, w), { secs: mins(6), stat: "seq" }), set("Probability", 6, (r, w) => Gen.probability(r, 6, w), { secs: mins(12), stat: "prob" }), chain("Interview chain", { secs: mins(6) })], { src: ["own"], tip: "Don't prepare. A low score today is useful, and nobody else sees it." });
  TESTS.push(Object.assign({}, base.find(t => t.id === "b-code"), { id: "b-chain", name: "Interview chain", like: "Part of the daily session", facts: ["4 linked questions", "About 8 minutes"], parts: [chain()], drill: "chain", tip: "Out loud, before you type." }));
  const pat = r => { const k = Gen.kit(r), nf = [].concat((window.FRESH && FRESH.logic2 || {})["Next figure"] || []), nx = nf.length ? Array.from({ length: 5 }, () => nf[0](k)) : []; return Make.matrix(r, 9).concat(nx.map(q => Object.assign({ stat: "logic2" }, q)), Gen.sequences(r, 4, () => 1).map(q => Object.assign({ stat: "seq" }, q))); };
  TESTS.push({ id: "imcshl", track: "trading", name: "Pattern reasoning", like: "IMC's 2027 test, by one report", facts: ["18 questions", "20 minutes", "Shapes, then number patterns"], firms: ["IMC"], src: ["tmImc"], parts: [set("Patterns", 18, pat, { secs: mins(20), stat: "logic" })], tip: "Follow one thing at a time: shape, shading, number, direction. Then check it against every square.", unsure: ["One guide says IMC now uses SHL's interactive inductive test, about 40 minutes with a personality questionnaire. SHL's own version has you move and draw shapes, so do its free example too.", "The number of questions isn't reported. I've set 18 in 20 minutes."] });

  /* ---------- firms, brought up to date ---------- */
  const F = n => Firms.LIST.find(f => f.name === n), st = (id, note, o) => Object.assign({ id, note }, o);
  Object.assign(F("IMC"), { how: "Reported for the 2027 cycle: an SHL pattern test, a 30-minute recruiter call, a technical interview with a trader, then a superday of stations: trading simulator, quantitative, behavioural and time on a desk.", steps: [st("imcshl", "Shapes and number patterns"), st("imchr", "Short HackerRank test, some roles"), st("imcseq", "Older version", { off: 1 })], later: ["superday", "chain", "market", "hilo"], src: ["tmImc"].concat(F("IMC").src), unsure: ["The test has changed three times in a few years. Your invite is the only sure guide.", "Whether you'd get the HackerRank part. It's reported for Amsterdam interns."] });
  Object.assign(F("SIG"), { how: "Reported in December 2026: a maths test with exact answers, a recruiter call with a probability question in it, one or two technical interviews of about an hour, then a superday with a technical round, a group auction game and an HR chat.", later: ["superday", "chain", "auction", "market"], src: ["tmSig"].concat(F("SIG").src), unsure: ["Which test you'd get: 17 questions in 60 minutes with no going back limits, or a 20-minute version where you can't go back.", "The platform. One guide says that it moved to HackerRank in summer 2026."] });
  F("SIG").unsure[0] = "Which test you'd get: 17 questions in 60 minutes, or a 20-minute version where you can't go back.";
  F("Optiver").later = ["superday", "market", "horse", "intervals"]; F("Optiver").src = ["qvOpt2"].concat(F("Optiver").src); F("Optiver").how = "The online test comes first, often within days of applying: sequences, probability, ranking chances, ranges, order books and short games. Then a call, a betting game, a day of market-making games, and a last talk about you. Scores are said to carry over for eight months, so don't sit it cold.";
  F("Jane Street").later = ["chain", "superday", "market", "odds"]; F("Jane Street").src = ["jsInt"].concat(F("Jane Street").src); F("Jane Street").how = "Phone interviews, then a final in person. The firm says it may cover problem solving, probability, statistics, coding in any language and data analysis, and that it doesn't test finance. If you don't get in, it suggests waiting about a year to try again.";
  F("Flow Traders").later = ["market", "chain"];
  Firms.LIST.push({ name: "Citadel Securities", kind: "Quant trading", how: "The firm describes video interviews of about 45 minutes: a short talk about your background, then problems in probability, maths and statistics. Interns usually do two before the onsite. A later one can mix trading sense with research skills.", steps: [st("chain", "Probability, step by step"), st("odds", "Probability at speed"), st("statstest", "Statistics")], later: ["superday", "market"], src: ["citsec"], unsure: ["Whether there's an online test first. The parts I could read don't say.", "I read a summary of the firm's page, not all of it, so open it yourself."] });
  TESTS.forEach(t => { if (/^(superday|chain)$/.test(t.id)) t.firms = ["Optiver", "SIG", "IMC", "Jane Street"]; });

  /* ---------- the page ---------- */
  const best = id => { const l = (Store.get("attempts").list || []).filter(a => a.test === id && a.pct !== undefined); return l.length ? Math.max(...l.map(a => a.pct)) : null; };
  const STATIONS = [["market", "Make a market", "Quote both sides, learn from each trade, and cut your position.", "Optiver, SIG, IMC"], ["horse", "Horse race", "Turn strength into chances, then find the bet and the sure profit.", "Optiver"], ["hilo", "Higher or lower", "The side is easy. Sizing the bet is the test.", "IMC, SIG, Optiver"], ["auction", "Sealed bids", "Why winning an auction can be bad news.", "SIG"], ["intervals", "Estimates", "Give a range that's tight and still right.", "Optiver"], ["books", "Order books", "Spot the free money before the clock runs out.", "Optiver"], ["janest", "Explain your thinking", "Longer questions, marked on how you got there.", "Jane Street"], ["b-talk", "Fit questions", "Say it out loud in two minutes.", "Everyone"]];
  window.Superday = {
    Page() {
      const { esc, icon } = UI, b = best("superday"), park = Runner.parked["real:superday"];
      return `${Pages.crumbs([["Superday"]])}${Pages.flat("k-pe", icon("trading"), "Superday", "The last round, when a day of interviews decides it. Everything here is open from day one.")}
      <section class="card"><h2>The full run</h2><p>Nine stations in the order a firm might use, about an hour. The clock stops between them, so you can take a breath.${b === null ? "" : ` Your best is ${b}%.`}</p><p class="row starts"><button class="go" data-act="start" data-v="real:superday">${park ? "Carry on with your superday" : "Start a full superday"}</button></p></section>
      <section class="pick-track"><h2>One station at a time</h2><ul class="stations">${STATIONS.map(([id, t, s, f]) => { const x = best(id); return `<li><a class="card" href="#t-${id}"><b>${t}</b><span>${s}</span><small>${f}${x === null ? "" : `. Best ${x}%`}</small></a></li>`; }).join("")}</ul></section>
      <section class="card"><h2>Interview chains</h2><p>One setup, four questions, each a step harder. This is how a trader finds out where your thinking stops.</p><ul class="chainlist">${CHAINS.map(c => `<li><button data-act="chain" data-v="${c.id}"><b>${esc(c.t)}</b><small>${esc(c.on)}</small></button></li>`).join("")}</ul></section>
      <section class="card"><h2>How the day is judged</h2><ul class="plain"><li><b>Say your plan first.</b> “I'll find fair value, then set a width.” A wrong number with a clear plan beats a right one from nowhere.</li><li><b>Fix your own mistakes out loud.</b> Jane Street's own advice is to correct yourself when you spot an error.</li><li><b>Say how sure you are.</b> “About 60, and I'd be surprised above 80” is a better answer than “60”.</li><li><b>Take the hint.</b> An interviewer who asks “are you sure?” is often helping you.</li><li><b>Don't let one bad station follow you.</b> Each room starts fresh.</li><li><b>Be good to be around.</b> Guides report group games and lunch with traders, and you're still being assessed.</li></ul></section>
      <section class="card"><h2>The night before</h2><ul class="plain"><li>One warm-up: a market game and one chain. Then stop.</li><li>Three stories ready: a good decision that went badly, a mistake you fixed, and why trading.</li><li>Two questions for them that their website doesn't answer.</li><li>Sleep. Tiredness costs you more in mental maths than a last hour of practice gives.</li></ul></section>`;
    },
    act: { chain(v) { Runner.start("chain", "practice", { fresh: 1, chain: v }); } }
  };
})();
