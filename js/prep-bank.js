/* What the planner knows: the skills behind each test, what to do for each one, and what an interview at each kind of firm needs.
   A thing to do: t (title), m (minutes), act and v (what its button starts), key (what ticks it off), more (a line of detail).
   No act means that he ticks it off himself. */
window.PREP = (function () {
  "use strict";
  const run = (id, t, m, more) => ({ act: "start", v: "practice:" + id, key: "do:" + id, t, m, more });
  const only = (types, t, m) => ({ act: "only-topic", v: types, key: "only:" + types, t, m: m || 15, more: "10 questions with hints" });
  const speed = (len, t) => ({ act: "speed", v: String(len), key: "do:speed", t, m: Math.round(len / 60) + 2, more: "Quick sums against the clock" });
  const say = (kind, t) => ({ act: "talkone", v: kind, key: "talk:" + kind, t, m: 8, more: "One question, two minutes to speak" });
  const self = (t, m, more) => ({ t, m, more, key: "self:" + t });

  /* n name, k colour, on (question types that show how good he is at it), learn (lessons), eg (example answers), sets (practice, easiest first) */
  const SKILLS = {
    sums: { n: "Quick sums", k: "drills", on: ["trade"], learn: ["sums"], sets: [speed(120, "Speed round, 2 minutes"), speed(300, "Speed round, 5 minutes"), speed(120, "Speed round, 2 minutes"), speed(300, "Speed round, 5 minutes"), speed(480, "Speed round, 8 minutes")] },
    seq: { n: "Number sequences", k: "analytics", on: ["seq"], learn: ["seq"], sets: [run("b-seq", "10 sequences", 12, "With hints"), only("seq:twoops,seq:mixed,seq:grow,seq:timesplus", "Harder sequences"), run("b-seq", "10 more sequences", 12, "With hints")] },
    chance: { n: "Probability", k: "trading", on: ["prob:atleast", "prob:noreplace", "prob:counting", "prob:bayes", "prob:extremes", "prob:linear"], learn: ["atleast", "bayes"], sets: [only("prob:atleast,prob:noreplace,prob:counting", "“At least one” and counting", 20), only("prob:bayes", "Bayes questions", 20), only("prob:extremes,prob:linear,prob:counting", "Highest, lowest and counting", 20)] },
    bets: { n: "Bets and expected value", k: "trading", on: ["prob:bets", "prob:reroll"], learn: ["bets"], sets: [only("prob:bets,prob:reroll", "Bets and re-rolls", 20), only("prob:reroll,prob:linear,prob:bets", "Harder bets", 20)] },
    waits: { n: "Waiting times and races", k: "trading", on: ["prob:waits", "prob:race", "prob:states", "prob:turns", "prob:ruin"], learn: ["waits"], sets: [only("prob:waits,prob:race", "Waiting times and races", 20), only("prob:states,prob:turns,prob:ruin", "States, turns and gambler's ruin", 20)] },
    market: { n: "Making a market", k: "trading", on: ["trading:Markets"], learn: ["market"], sets: [run("marketwarm", "The market game, warm-up", 10), run("market", "The market game", 12), run("market", "The market game again", 12, "Try to beat your last profit")] },
    explain: { n: "Explaining your thinking", k: "trading", on: ["trading"], learn: [], eg: ["think"], sets: [run("janest", "4 questions where you show your thinking", 30)] },
    code: { n: "Python", k: "pe", on: ["code"], learn: ["parse"], sets: [run("b-code", "A Python problem", 15), run("b-code", "Another Python problem", 15), run("b-code", "One more Python problem", 15)] },
    tables: { n: "Tables and percentages", k: "aptitude", on: ["num"], learn: ["tables"], sets: [only("num:change,num:share,num:points,num:best", "Percentages and shares"), only("num:ratio,num:fx,num:weighted,num:units", "Ratios, currency and averages"), run("b-num", "10 mixed questions", 12, "With hints")] },
    reading: { n: "Reading carefully", k: "aptitude", on: ["verbal"], learn: ["tfc"], sets: [run("shlverbal", "6 texts, with hints", 20), run("macverbal", "5 longer texts, with hints", 18)] },
    watson: { n: "Watson Glaser", k: "banking", on: ["watson"], learn: ["watson"], sets: [only("watson:Inference,watson:Assumptions", "Inference and assumptions"), only("watson:Deduction,watson:Interpretation,watson:Arguments", "Deduction and arguments")] },
    shapes: { n: "Shape patterns", k: "aptitude", on: ["logic"], learn: ["shapes"], sets: [run("maclogic", "12 grids, with hints", 15), run("oddone", "Odd one out, with hints", 12)] },
    sjt: { n: "Work scenarios", k: "consulting", on: ["sjt"], learn: ["sjt"], sets: [run("b-sjt", "4 situations", 8), run("scenarios", "8 situations", 15)] },
    accounts: { n: "Accounting", k: "banking", on: ["ib:Three statements", "ib:Accounting"], learn: ["three"], sets: [only("ib:Three statements,ib:Accounting", "Accounting questions")] },
    value: { n: "Valuation", k: "banking", on: ["ib:Enterprise value", "ib:Valuation", "ib:DCF"], learn: ["ev", "dcf"], eg: ["dcfsay"], sets: [only("ib:Enterprise value,ib:Valuation", "Valuation questions"), only("ib:DCF", "DCF questions")] },
    deals: { n: "M&A", k: "banking", on: ["ib:M&A"], learn: ["merger"], sets: [only("ib:M&A,ib:LBO", "M&A questions")] },
    lbo: { n: "LBOs and returns", k: "pe", on: ["pe"], learn: ["lbo"], sets: [run("paperlbo", "A paper LBO, with hints", 25), run("petech", "15 private equity questions", 20), run("paperlbo", "Another paper LBO", 25)] },
    memo: { n: "Case study and memo", k: "pe", on: [], learn: [], eg: ["memo"], sets: [run("pecase", "A company pack and a memo", 60)] },
    sql: { n: "SQL", k: "analytics", on: ["sql"], learn: ["sql", "window"], sets: [run("sqltest", "5 SQL tasks, with hints", 40), run("sqltest", "5 more SQL tasks", 40)] },
    excel: { n: "Excel", k: "analytics", on: ["excel"], learn: ["excel"], sets: [run("exceltest", "10 Excel tasks, with hints", 15)] },
    py: { n: "Reading pandas and R", k: "analytics", on: ["py"], learn: [], sets: [run("pytest", "10 questions on code", 14)] },
    stats: { n: "Statistics", k: "analytics", on: ["stats"], learn: ["ab"], sets: [run("statstest", "15 questions, with hints", 20)] },
    charts: { n: "Charts and recommendations", k: "analytics", on: ["da"], learn: [], eg: ["reply"], sets: [run("dashtest", "3 dashboards", 18)] },
    case: { n: "Cases", k: "consulting", on: ["case"], learn: ["case", "online"], eg: ["opening", "minute"], sets: [run("casey", "An online case, no clock", 40), run("b-case", "A case from a firm's own site", 30)] },
    casemaths: { n: "Case maths and market sizing", k: "consulting", on: ["cm"], learn: ["sizing"], sets: [run("casemaths", "10 case sums", 12, "No calculator"), run("casemaths", "10 more case sums", 12, "No calculator")] },
    seawolf: { n: "Sea Wolf", k: "games", on: [], learn: [], sets: [run("seawolf", "Build a pool and pick three", 30)] },
    camera: { n: "Talking to a camera", k: "aptitude", on: [], learn: ["video"], sets: [] },
    stories: { n: "Your stories", k: "aptitude", on: [], learn: ["star"], eg: ["team", "fail", "deadlines", "lead", "about", "improve"], sets: [self("Write down six stories", 25, "Teamwork, a failure, a hard choice, leading, a deadline, and one you're proud of. Three words for each part."), say("team", "Tell a teamwork story out loud"), say("hard", "Tell a story about a setback"), say("lead", "Tell a leadership story"), say("you", "Tell me about yourself, out loud")] },
    whyfirm: { n: "Why this firm", k: "aptitude", on: [], learn: ["whyfirm"], eg: ["whyus"], sets: [self("Find two facts about {firm}", 15, "From its own site or someone who works there. They shouldn't fit a competitor."), say("why", "Answer “why us?” out loud")] },
    markets: { n: "Markets and the news", k: "banking", on: [], learn: [], eg: ["pitch"], sets: [self("Pick one deal and one market story", 15, "Know what happened, why it matters, and what you think."), say("world", "Give your view on a market, out loud")] },
    tech: { n: "Technical answers out loud", k: "banking", on: [], learn: [], eg: ["dcfsay"], sets: [say("tech", "Answer a technical question out loud")] }
  };

  /* which skills each test needs */
  const TEST = {
    numberlogic: ["seq"], odds: ["chance", "bets", "waits"], likelihood: ["chance"], intervals: ["chance"], books: ["market"], eighty: ["sums"], flow: ["sums", "seq"], imcseq: ["seq"], imchr: ["chance", "waits"], sig: ["chance", "bets", "waits"], janest: ["bets", "explain"], tradecode: ["code"],
    shlnum: ["tables"], macnum: ["tables"], aonnum: ["tables"], shlverbal: ["reading"], macverbal: ["reading"], aonverbal: ["reading"], maclogic: ["shapes"], switch: ["shapes"], gridsym: ["shapes"], oddone: ["shapes"], shlg: ["tables", "shapes"], watson: ["watson"], scenarios: ["sjt"],
    ibtech: ["accounts", "value", "deals"], paperlbo: ["lbo"], petech: ["lbo", "accounts"], pecase: ["memo"], lbomodel: ["lbo"], sqltest: ["sql"], exceltest: ["excel"], pytest: ["py"], statstest: ["stats"], dashtest: ["charts"], dacase: ["charts"],
    casey: ["case", "casemaths"], redrock: ["case", "tables"], seawolf: ["seawolf"], casemaths: ["casemaths"], bainmix: ["tables", "reading", "shapes", "sjt"], pwcmix: ["tables", "reading", "shapes", "sjt"], deloitte: ["sjt", "tables"]
  };

  /* what a live interview needs, by kind of firm. runs = tests to take with the clock on. */
  const LIVE = {
    "Quant trading": { say: "Probability, betting and market games, out loud", skills: ["chance", "bets", "waits", "market", "explain", "whyfirm"], runs: ["odds"] },
    "Investment banking": { say: "Technical questions, your stories and why this firm", skills: ["accounts", "value", "deals", "stories", "whyfirm", "markets", "tech"], runs: ["ibtech"] },
    Consulting: { say: "Cases, case maths, your stories and why this firm", skills: ["case", "casemaths", "stories", "whyfirm"], runs: ["casemaths"] },
    "Big 4": { say: "Your stories, why this firm and work situations", skills: ["stories", "whyfirm", "sjt"], runs: [] },
    "Buyout and growth funds": { say: "LBOs, picking companies, your stories", skills: ["lbo", "accounts", "value", "memo", "stories"], runs: ["petech"] },
    "Data and business analysts": { say: "SQL, statistics and explaining what the data says", skills: ["sql", "stats", "charts", "stories"], runs: ["sqltest"] }
  };

  /* what he can plan for without naming a firm */
  const KINDS = [
    { id: "numerical", name: "Numerical test", ic: "num", k: "banking", tests: ["shlnum"] }, { id: "verbal", name: "Verbal test", ic: "learn", k: "aptitude", tests: ["shlverbal"] }, { id: "logical", name: "Logical test", ic: "aptitude", k: "analytics", tests: ["maclogic", "oddone"] },
    { id: "watson", name: "Watson Glaser", ic: "banking", k: "pe", tests: ["watson"] }, { id: "shl", name: "SHL general ability", ic: "tests", k: "drills", tests: ["shlg"] }, { id: "sjt", name: "Work scenarios", ic: "sjt", k: "consulting", tests: ["scenarios"] },
    { id: "sums", name: "Mental maths test", ic: "maths", k: "drills", tests: ["eighty"] }, { id: "coding", name: "Coding test", ic: "code", k: "pe", tests: ["tradecode"] }, { id: "data", name: "SQL and data test", ic: "analytics", k: "analytics", tests: ["sqltest", "exceltest", "statstest"] },
    { id: "video", name: "Video interview", ic: "video", k: "aptitude", video: "other" }, { id: "case-interview", name: "Case interview", ic: "consulting", k: "consulting", live: "Consulting" }, { id: "bank-interview", name: "Banking interview", ic: "banking", k: "banking", live: "Investment banking" }
  ];

  for (let i = KINDS.length - 1; i >= 0; i--) if (!KINDS[i].tests || !KINDS[i].tests.every(t => TESTS.some(x => x.id === t))) KINDS.splice(i, 1);

  /* firms whose list of tests isn't an online test they send */
  const NO_TEST = ["Goldman Sachs"], STAGE_NAME = { "Private equity": "LBO and case tests", "Data analyst": "Data tests" };
  const LEVELS = {
    quick: { n: "Quick", say: "The essentials, and one run with the clock on.", most: 1 },
    normal: { n: "Normal", say: "Lessons, practice on each topic, each test on its own, then a full run.", most: 2 },
    full: { n: "Comprehensive", say: "Everything in Normal, with harder sets, more example answers and a second full run.", most: 3 }
  };
  const KNOW = [["New to me", "Starts with the lesson"], ["Seen it", "Straight to practice"], ["Confident", "Just a check"]];
  const EVE = {
    test: self("Get set up for the real thing", 10, "Read the invite again: how long, how many parts, calculator or not. Charge your laptop, plug it in, close other apps, find paper and a quiet room."),
    video: self("Get set up for the real thing", 10, "Camera at eye level, light in front of you, a plain wall behind. Test the microphone. Put three words for each story on a sticky note by the lens."),
    live: self("Get set up for the real thing", 10, "Check the time, the place or the link, and who you're meeting. Have two questions ready for them. Lay out what you'll wear.")
  };
  return { SKILLS, TEST, LIVE, KINDS, NO_TEST, STAGE_NAME, LEVELS, KNOW, EVE, run, only, self, say, speed };
})();
