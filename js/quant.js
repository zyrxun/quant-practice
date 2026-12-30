/* This version is for quant trading only. The tests, topics, lessons and firms for banking, consulting, the Big 4 and
   general aptitude tests are taken off the lists here, before any page reads them.  */
(function () {
  "use strict";
  const keep = (l, f) => { for (let i = l.length - 1; i >= 0; i--) if (!f(l[i])) l.splice(i, 1); return l; };
  const GONE = /^(b-num|b-sjt|b-case|mock-bank|g-bubbles|g-proof|g-arrows|g-stop)$/, STAY = /^(statstest)$/;
  TESTS.forEach(t => { if (STAY.test(t.id)) { t.track = "trading"; t.like = "Trader and researcher interviews"; } });
  TESTS.forEach(t => { if (t.id === "shlg") { t.hidden = 1; t.track = "trading"; t.unsure = []; } });   /* only its number patterns are used */
  keep(TESTS, t => /^(trading|drills|games)$/.test(t.track) && !GONE.test(t.id) && (MATQ.length || !/^(b-mat|matset)$/.test(t.id)));
  TESTS.forEach(t => { t.firms = t.firms.filter(f => /Optiver|SIG|IMC|Jane Street|Flow Traders/.test(f)); if (t.track === "games") t.like = t.like.replace(/^Pymetrics.*Optiver.*$/, "Optiver's Zap-N"); });
  const odd = TESTS.find(t => t.id === "tradecode"); if (odd) { odd.like = "SIG, IMC, Optiver"; }
  TESTS.forEach(t => { if (/^g-(digits|balloon|towers)$/.test(t.id)) { t.like = "Games like these turn up in online tests"; t.unsure = ["Which games a trading firm would give you. The set changes.", "How they're scored."]; t.src = t.src.filter(k => !/^(ctJpm|pym)$/.test(k)); } });
  keep(TRACKS, t => /^(trading|drills|games)$/.test(t.id));
  Object.assign(TRACKS.find(t => t.id === "games"), { firms: "Optiver Zap-N", short: "Short games for focus, memory and risk" });
  keep(Firms.LIST, f => f.kind === "Quant trading");
  keep(LESSONS, l => l.group === "Trading and maths" || /^(ab|parse|star|whyfirm|shapes)$/.test(l.id));
  LESSONS.splice(LESSONS.findIndex(l => l.id === "waits"), 0,
    { id: "linear", on: "prob:linear", k: "trading", ic: "prob", t: "Adding averages", sum: "Break it into small yes-or-no pieces, and add up their chances.", group: "Trading and maths",
      steps: [["Look for “how many, on average?”", "How many people, floors, matches or runs. That's the sign for this trick."], ["Cut it into pieces", "Make one piece for each person or place. Each piece counts 1 if it happens and 0 if it doesn't."], ["Find one piece's chance", "The average of a 1-or-0 piece is just its chance."], ["Add them all up", "You can always add averages, even when the pieces affect each other. That's what makes it so useful."]],
      eg: { q: "12 people throw their hats in a pile and each takes one back at random. How many get their own hat, on average?", work: ["One piece for each person: 1 if they get their own hat.", "Each person is equally likely to hold any of the 12 hats, so the chance is 1/12.", "Add 12 pieces: 12 × 1/12 = 1.", "It's 1 for any number of people."], a: "1 person" },
      rule: ["Average count = number of places × the chance in one place."], traps: ["Working out the chance of exactly 0, 1, 2 and so on. It's slow, and you don't need it.", "Stopping because the pieces are linked. That matters for variance, not for averages."], go: ["only-topic", "prob:linear", "Practise expected counts"] },
    { id: "vars", on: "chance2:Spread,chance2:Linked", k: "trading", ic: "results", t: "Variance of sums", sum: "Variances add, plus twice what they share.", group: "Trading and maths",
      steps: [["Work in variance, not standard deviation", "Standard deviation is the square root of variance. You can't add standard deviations, but you can add variances."], ["Turn correlation into covariance", "Covariance = correlation × one standard deviation × the other."], ["Adding: plus twice the covariance", "Var(X + Y) = Var(X) + Var(Y) + 2 × Cov. Things that move together make a sum swing more."], ["Subtracting: minus twice the covariance", "Var(X − Y) = Var(X) + Var(Y) − 2 × Cov. The two variances still add. Only the shared part changes sign."]],
      eg: { q: "A has standard deviation 5, B has standard deviation 4, and their correlation is 0.25. You own A and are short B. What's the variance of your position?", work: ["Variances: 25 and 16.", "Covariance: 0.25 × 5 × 4 = 5.", "You hold A − B: 25 + 16 − 2 × 5 = 31."], a: "31, so a standard deviation of about 5.6" },
      rule: ["Var(X ± Y) = Var(X) + Var(Y) ± 2 × Cov(X, Y). If they're independent, the last part is 0."], traps: ["Subtracting the variances for X − Y. Taking away something random still adds risk.", "Using the correlation where the covariance goes."], go: ["only-topic", "chance2:Spread,chance2:Linked", "Practise variance"] });
  LESSONS.forEach(l => { l.see = (l.see || []).filter(x => /^(about|team|fail|deadlines|lead|improve|think)$/.test(x)); });
  /* "Why this firm?" with a trading firm in place of a consulting one */
  Object.assign(EXAMPLES.find(x => x.id === "whyus") || {}, { note: "Harrow Lane is a made-up firm. Swap in a real fact from the firm's own site or from someone who works there.",
    weak: ["I want to join Harrow Lane because {{it's one of the best trading firms in the world|1}} and the people are really smart. {{I've always been interested in markets|2}}, and I think it would be {{the perfect place to start my career|3}}.", ["True of every competitor. It fails the swap test.", "About trading, not about this firm.", "Says what they'd get, not what the firm would get."]],
    strong: ["Two reasons.\nFirst, {{your interns run a mock options book from the second week, and each day ends with a review of every bad quote|1}}. {{I liked that because reviewing is how I've got better|2}}. I keep a log of the odds I give in a weekly poker game, and {{after 200 hands I found I was calling 70% on things that happened half the time|3}}. I've since brought that gap down to about 5 points.\nSecond, I spoke to one of your first-year traders, who told me that {{traders write their own small tools, and researchers sit at the same desk|4}}. I study data science and maths, and I'd rather use both than pick one.\nIn my first year I'd love to be on the index options desk, because that's where both of those meet.", ["A fact you can check, and one that only fits this firm.", "Why it matters to this person.", "Proof, with a number.", "Shows that they talked to someone, and says what they learned."]] });
  keep(EXAMPLES, x => GUIDES.some(g => g.x === x.id || g.id === x.id) || /^(about|team|fail|deadlines|lead|improve|think)$/.test(x.id));
  keep(FORMULAS, f => /^(Probability|Statistics)$/.test(f[0]));
  keep(TALK, q => !/consult|bank|audit|client|DCF|EBITDA|buyout|statements|a deal|spreadsheet/i.test(q.q));
  Object.keys(TALK_TYPES).forEach(k => { if (!TALK.some(q => q.t === k)) delete TALK_TYPES[k]; });
  if (TALK_TYPES.tech) TALK_TYPES.tech.name = "Trading, out loud";
  TALK.push({ id: "qt1", t: "tech", q: "You sold at 12 and fair value is now 13. Talk me through your next quote." }, { id: "qt2", t: "tech", q: "You have $100 and a coin that lands heads 60% of the time, paying even money. How much do you bet, and why?" }, { id: "qt3", t: "tech", q: "Explain what an option's gamma is to someone who only knows what a share is." }, { id: "qt4", t: "tech", q: "How many tennis balls fit in this room? Give me a 90% range, then make me a market." }, { id: "qt5", t: "hard", q: "Tell me about a good decision that turned out badly." }, { id: "qt6", t: "why", q: "Why trading rather than research or software?" });
  keep(VIDEO.presets, p => p.id === "other"); VIDEO.presets[0].roles = ["Quantitative trader"];
  keep(OFFICIAL, o => /^(Optiver|IMC|Flow Traders)$/.test(o.name));
  const was = window.TOPICS;
  window.TOPICS = K => {
    const L = was(K).filter(t => /^(maths|seq|prob|trading|logic|stats|code|talk)$/.test(t.id));
    L.forEach(t => { t.tests = t.tests.filter(x => TESTS.some(y => y.id === x)); if (t.id === "games") t.subs = t.subs.filter(x => !/^(bubbles|proof|arrows|stop)$/.test(x.id)); });
    const lg = L.find(t => t.id === "logic"); if (lg) { lg.name = "Pattern reasoning"; lg.s = "Shapes and number patterns, for IMC's new test."; lg.subs = lg.subs.filter(x => /^(grids|next|odd|letters)$/.test(x.id)); lg.tests = ["imcshl"]; }
    const s = L.find(t => t.id === "stats"); if (s) { s.name = "Statistics"; s.s = "Averages, spread, testing, correlation and regression."; s.subs = s.subs.filter(x => !/^(metric|miss|ab)$/.test(x.id)); }
    const talk = L.find(t => t.id === "talk"); if (talk) talk.s = "Say your answers out loud, then check them.";
    if (MATQ.length) L.splice(1, 0, K.topic("mat", "Trading and maths", "consulting", "mixed", "MAT question bank", "Real interview questions from Michigan Algorithmic Traders, with full solutions.",
      Mat.CATS.filter(c => c.daily).map(c => K.sub(c.id, c.name, c.s, "mat", [c.name], 300, (r, n) => Mat.draw(r.rng, n, [c.name]), { max: Mat.count(c.name) })), { counts: [1, 3, 5, 10, 15], n: 5, calc: false, tests: ["odds", "sig", "janest"], note: "You work each one out on paper, look at the solution, and say honestly if you got it." }));
    return L;
  };
})();
