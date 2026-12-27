/* The hard market game, close to a trading interview. Five hidden cards from 1 to 13, five quotes, and a clock on each one.
   About 3 in 10 of the people who trade know the exact total and only trade when it pays them. The rest pick a side at random.
   Fair value here is the average total given the cards shown AND every trade so far, worked out exactly (Bayes on the total). */
(function () {
  "use strict";
  const CARDS = 5, INFORMED = 0.3, NOISE = { buy: 0.35, sell: 0.35, none: 0.3 }, SIZE = [0, 0.6, 0.3, 0.1];
  const lots = edge => (edge > 7 ? 3 : edge > 3 ? 2 : 1);
  /* chance of each total of n cards */
  const WAYS = [[1]]; for (let n = 1; n <= CARDS; n++) { const p = WAYS[n - 1], q = Array(n * 13 + 1).fill(0); p.forEach((x, s) => { for (let c = 1; c <= 13; c++) q[s + c] += x / 13; }); WAYS.push(q); }
  const informed = (T, b, a) => (T > a ? { side: 1, n: lots(T - a) } : T < b ? { side: -1, n: lots(b - T) } : { side: 0, n: 0 });
  /* how likely this trade was if the total is T */
  function like(T, x) {
    const i = informed(T, x.b, x.a), hit = i.side === x.side && i.n === x.n ? 1 : 0, noise = x.side === 0 ? NOISE.none : (x.side > 0 ? NOISE.buy : NOISE.sell) * SIZE[x.n];
    return INFORMED * hit + (1 - INFORMED) * noise;
  }
  function belief(seen, trades) {
    const base = seen.reduce((s, c) => s + c, 0); let w = 0, m = 0, v = 0; const l = [];
    WAYS[CARDS - seen.length].forEach((p, s) => { if (!p) return; const T = base + s, q = trades.reduce((k, x) => k * like(T, x), p); l.push([T, q]); w += q; m += q * T; }); m /= w; l.forEach(([T, q]) => { v += q * (T - m) * (T - m); }); return { fair: m, sd: Math.sqrt(v / w) };
  }
  /* marks for one quote. pos is what he already holds: long may sit lower, short may sit higher */
  function judge(b, a, B, pos, c1 = 2, c2 = 4) {
    const mid = (a + b) / 2, off = mid - B.fair, room = Math.min(2.5, Math.abs(pos) * 0.5), low = pos > 0 ? room : 0, high = pos < 0 ? room : 0, out = off < 0 ? Math.max(0, -off - low) : Math.max(0, off - high);
    const centre = out <= c1 ? 2 : out <= c2 ? 1 : 0, tight = Math.max(3, Math.round(B.sd * 0.9)), narrow = a - b <= tight && centre ? 1 : 0, need = Math.abs(pos) >= 2, lean = need && centre && (pos > 0 ? off <= -0.25 : off >= 0.25) ? 1 : 0;
    return { centre, narrow, lean, need, tight, off, got: centre + narrow + lean, max: 3 + (need ? 1 : 0) };
  }
  const widest = B => Math.max(5, Math.round(B.sd * 1.6));
  window.MarketModel = { belief, judge, informed, like, widest, WAYS, CARDS, INFORMED, NOISE, SIZE, lots };

  const n1 = x => String(Math.round(x * 10) / 10).replace("-", "−"), sgn = x => (x > 0 ? "+" : "") + n1(x), hold = p => (p > 0 ? `long ${p}` : p < 0 ? `short ${-p}` : "flat");
  Games.list.market = {
    name: "Make a market", like: "Trader interviews at Optiver, SIG, IMC and Jane Street", mins: 7,
    how: "Five hidden cards, each worth 1 to 13. Quote a price to buy (bid) and a price to sell (ask) on their total. You get five quotes, and a card turns over after each one. About 3 in 10 traders know the exact total and only trade when you're wrong. The rest pick a side at random. 3 games.",
    about: "You score for a middle close to fair value, a tight spread, and leaning your prices to cut a big position. Fair value counts what each trade tells you, not only the cards.",
    play(box, done) {
      const g = Games.begin(box, done), K = Gen.kit(Math.random), GAMES = 3; let n = 0, got = 0, max = 0, total$ = 0; const notes = [], tally = { centre: 0, wide: 0, lean: 0, needs: 0, late: 0, quotes: 0, sums: 0 };
      const face = (cards, k) => cards.map((c, i) => `<span class="pcard ${i < k ? "" : "back"}">${i < k ? c : "?"}</span>`).join("");
      function game() {
        if (n >= GAMES) return finish();
        n++; const cards = Array.from({ length: CARDS }, () => K.int(1, 13)), T = cards.reduce((a, b) => a + b, 0), trades = [], tape = []; let k = 0, pos = 0, cash = 0, last = ["", ""];
        function quote() {
          g.clear(); const seen = cards.slice(0, k), B = belief(seen, trades), secs = k === 0 ? 40 : 30, wide = widest(B), showPos = n < 3, showCash = n === 1;
          box.innerHTML = `<div class="mk"><div class="gbar"><span>Game ${n} of ${GAMES}, quote ${k + 1} of ${CARDS}</span><span class="gclock"></span></div><div class="timebar"><i style="width:100%"></i></div><div class="cards">${face(cards, k)}</div>
            <div class="state"><div><small>Position</small><b>${showPos ? hold(pos) : "In your head"}</b></div><div><small>Cash</small><b>${showCash ? n1(cash) : "In your head"}</b></div><div><small>Widest</small><b>${wide}</b></div></div>
            ${tape.length ? `<div class="tape" aria-live="polite">${tape.slice(-1)[0].map(x => `<p>${x}</p>`).join("")}</div>` : `<p class="gsay">What's the total of all five cards worth?</p>`}
            <form class="mform"><div class="ladder">${[["qb", "You buy at", 0], ["qa", "You sell at", 1]].map(([id, t, i]) => `<div class="side1"><label for="${id}">${t}</label><div class="step"><button type="button" data-v="${id}:-1" aria-label="Lower">−</button><input id="${id}" inputmode="decimal" autocomplete="off" value="${last[i]}"><button type="button" data-v="${id}:1" aria-label="Higher">+</button></div></div>`).join("")}</div><p class="say" id="mbad" role="status" hidden></p><button class="go">Quote</button></form></div>`;
          const f = box.querySelector("form"), I = id => box.querySelector("#" + id), end = performance.now() + secs * 1000;
          box.querySelectorAll(".step button").forEach(b => b.addEventListener("click", () => { const [id, d] = b.dataset.v.split(":"), i = I(id), v = parseFloat(i.value); i.value = Number.isFinite(v) ? Math.round((v + +d) * 10) / 10 : 30; }));
          if (matchMedia("(pointer:fine)").matches) I("qb").focus({ preventScroll: true });
          f.addEventListener("submit", e => {
            e.preventDefault(); e.stopPropagation(); const b = Gen.parseAnswer(I("qb").value), a = Gen.parseAnswer(I("qa").value), bad = t => { const p = I("mbad"); p.textContent = t; p.hidden = false; };
            if (!Number.isFinite(a) || !Number.isFinite(b)) return bad("Type both prices."); if (a <= b) return bad("Your sell price has to be above your buy price."); if (a - b > wide + 1e-9) return bad(`Too wide. At most ${wide} apart.`); deal(b, a, B);
          });
          g.every(200, () => { const l = Math.max(0, (end - performance.now()) / 1000), c = box.querySelector(".gclock"), t = box.querySelector(".timebar"); if (c) c.textContent = `0:${String(Math.ceil(l)).padStart(2, "0")}`; if (t) { t.firstChild.style.width = `${l / secs * 100}%`; t.classList.toggle("late", l < 8); } if (l <= 0) deal(null, null, B); });
        }
        function deal(b, a, B) {
          g.clear(); tally.quotes++; const at = `Game ${n}, quote ${k + 1}`;
          if (b === null) { max += 3; tally.late++; tape.push(["<b>Out of time.</b> No quote, no points."]); notes.push(`${at}: out of time. Fair value was ${n1(B.fair)}.`); }
          else {
            const J = judge(b, a, B, pos), i = Math.random() < INFORMED, r = Math.random(), x = i ? informed(T, b, a) : (r < NOISE.none ? { side: 0, n: 0 } : { side: r < NOISE.none + NOISE.buy ? 1 : -1, n: (s => (s < SIZE[1] ? 1 : s < SIZE[1] + SIZE[2] ? 2 : 3))(Math.random()) }), was = pos;
            got += J.got; max += J.max; tally.centre += J.centre === 2; tally.wide += !!J.centre && !J.narrow; tally.lean += J.lean; tally.needs += J.need;
            trades.push({ b, a, side: x.side, n: x.n }); pos -= x.side * x.n; cash += x.side > 0 ? x.n * a : x.side < 0 ? -x.n * b : 0; last = [b, a];
            const what = x.side > 0 ? `They <b>bought ${x.n}</b> from you at ${a}.` : x.side < 0 ? `They <b>sold ${x.n}</b> to you at ${b}.` : "<b>No trade.</b>", mid = Math.abs(J.off) < 0.75 ? "Your middle was spot on" : `Your middle was ${n1(Math.abs(J.off))} ${J.off > 0 ? "above" : "below"} fair value`;
            tape.push([what, `${mid}${J.need ? (J.lean ? ", and you leaned the right way" : `. You were ${hold(was)}, so lean ${was > 0 ? "lower" : "higher"}`) : ""}${J.centre && !J.narrow ? `. ${J.tight} wide or less would score more` : ""}.`]);
            const after = belief(cards.slice(0, k), trades); notes.push(`${at}: you made it ${b} at ${a}. Fair value was ${n1(B.fair)}. ${x.side ? `They ${x.side > 0 ? "bought" : "sold"} ${x.n}, which moved fair value to ${n1(after.fair)}` : `No trade, so fair value ${Math.abs(after.fair - B.fair) < 0.3 ? "hardly moved" : `moved to ${n1(after.fair)}`}`}. ${J.got} of ${J.max}.`);
          }
          k++; if (k < CARDS) quote(); else settle();
        }
        function settle() {
          const pnl = cash + pos * T, log = trades.map(t => `<p>${t.side > 0 ? `Sold ${t.n} at ${t.a}` : t.side < 0 ? `Bought ${t.n} at ${t.b}` : "No trade"}</p>`).join("");
          box.innerHTML = `<div class="mk"><div class="gbar"><span>Game ${n} of ${GAMES}</span><span></span></div><div class="cards">${face(cards, CARDS)}</div><p class="gsay">The total is <b>${T}</b>. What's your profit or loss? Use a minus sign for a loss.</p>${n < 3 ? `<div class="tape">${log}</div>` : ""}<form class="type mid"><label for="pl">Profit or loss</label>${CodeKeys.digits("pl", `<input id="pl" autocomplete="off">`)}<button class="go">Check</button></form></div>`;
          const f = box.querySelector("form"); if (matchMedia("(pointer:fine)").matches) f.querySelector("#pl").focus({ preventScroll: true });
          f.addEventListener("submit", e => {
            e.preventDefault(); e.stopPropagation(); const v = Gen.parseAnswer(f.querySelector("#pl").value); if (!Number.isFinite(v)) return; const ok = Math.abs(v - pnl) < 0.01; max += 2; if (ok) { got += 2; tally.sums++; } total$ += pnl;
            notes.push(`Game ${n}: total ${T}, you ended ${hold(pos)}, profit ${sgn(pnl)}.`);
            box.innerHTML = `<div class="mk"><div class="gbar"><span>Game ${n} of ${GAMES}</span><span>${got} of ${max} points</span></div><div class="cards">${face(cards, CARDS)}</div><div class="fb ${ok ? "ok" : "no"}"><h2>${ok ? "Right" : `It's ${n1(pnl)}`}</h2>${trades.map(t => `<p>${t.side > 0 ? `Sold ${t.n} at ${t.a}, worth ${T}: ${sgn(t.n * (t.a - T))}` : t.side < 0 ? `Bought ${t.n} at ${t.b}, worth ${T}: ${sgn(t.n * (T - t.b))}` : "No trade: 0"}</p>`).join("")}<p>You ended ${hold(pos)}.</p></div><button class="go" data-x>${n < GAMES ? "Next game" : "Finish"}</button></div>`;
            const b = box.querySelector("[data-x]"); g.keys = key => { if (key !== "Enter") return false; g.keys = null; game(); }; b.addEventListener("click", () => { g.keys = null; game(); });
          });
        }
        quote();
      }
      function finish() {
        const q = tally.quotes, tips = [];
        if (tally.centre < q * 0.6) tips.push("Work on the middle first: cards you can see, plus 7 for each hidden one, then move it after each trade. A buyer who takes 3 is telling you much more than one who takes 1.");
        if (tally.wide > q * 0.3) tips.push("Your middle was fine but your prices were too far apart. As cards turn over, bring them closer.");
        if (tally.needs && tally.lean < tally.needs * 0.6) tips.push("When you hold a lot, lean. Long means move both prices down, and short means move both up.");
        if (tally.late) tips.push("Say a rough quote in the first ten seconds, then fix it. A late quote scores nothing.");
        g.end({ score: got, max, text: `${got} of ${max} points`, notes: [`Middle within 2 of fair value: ${tally.centre} of ${q}. Leaned when you should: ${tally.lean} of ${tally.needs}. Profit worked out right: ${tally.sums} of ${GAMES}. Total profit ${sgn(total$)}, which is partly luck.`].concat(tips, notes) });
      }
      game();
    }
  };
})();
