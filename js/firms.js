/* Firm presets: what each firm sends, in order. A full run puts the parts together under one timer,
   each with its own real time limit. "off" steps are only ticked if he wants them. */
window.Firms = (function () {
  "use strict";
  const s = (id, note, o) => Object.assign({ id, note }, o);
  const LIST = [
    { name: "Optiver", kind: "Quant trading", how: "The online test comes first, often within days of applying. It has sequences and probability, plus three newer parts, then short games. Interviews after that include making a market.",
      steps: [s("numberlogic", "26 sequences"), s("odds", "Probability, 90 seconds each"), s("likelihood", "New for 2026"), s("intervals", "New for 2026"), s("books", "New for 2026"), s("g-numberbox", "One of the Zap-N style games"), s("g-codes", "One of the Zap-N style games"), s("g-shapes", "One of the Zap-N style games"), s("eighty", "Only on some invites", { off: 1 })], later: ["market", "speed"],
      src: ["tradermaths", "atpOptiver", "qvOptiver", "qvCensus", "gdOptiver"], unsure: ["Which parts you'd get. Reports from 2026 name sequences and probability every time, and the others only sometimes.", "Whether 80 in 8 is still used. One 2026 source says it's gone, another says it's still there."] },
    { name: "SIG", kind: "Quant trading", how: "One timed test with maths and one coding question. You can move around, and a calculator and paper are allowed. Phone and on-site interviews follow, with betting and market questions.",
      steps: [s("sig", "Maths, 60 minutes"), s("tradecode", "1 coding problem", { parts: [1] })], later: ["market", "b-code"], src: ["own", "tiSig", "qvSig", "qvCensus"], unsure: ["The exact mix. Reports range from 16 questions in 20 minutes to 17 in 60, and some versions add a coding question."] },
    { name: "IMC", kind: "Quant trading", how: "A number sequence test or a HackerRank probability test, depending on the role. Interviews after that use probability and market games.",
      steps: [s("imcseq", "24 sequences"), s("imchr", "15 probability questions")], later: ["market", "speed"], src: ["qvImc", "qvMaths", "qvCensus"], unsure: ["IMC changes its tests by role and year, so you may only get one of these.", "A forum thread about the 2026 round needed a login, so I couldn't read it."] },
    { name: "Jane Street", kind: "Quant trading", how: "Most candidates go straight to a phone interview. If there is an online test, it's a few long questions where you explain your thinking.",
      steps: [s("janest", "4 questions, explain each one")], later: ["market", "odds"], src: ["qvJs", "datainterview", "qvCensus"], unsure: ["Whether you'd get an online test at all. Reports disagree."] },
    { name: "Flow Traders", kind: "Quant trading", how: "Two maths tests in one go, straight after you apply. No calculator. Interviews follow.",
      steps: [s("flow", "Sums, then sequences")], later: ["speed", "market"], src: ["flow", "qvMaths", "qvCensus"], unsure: ["The exact split. One 2027 list says about 7 multiple choice questions and 3 coding tasks for some roles."] },
    { name: "Goldman Sachs", kind: "Investment banking", how: "Banking, markets and asset management use a HireVue video interview and no number test. Final interviews are a mix of technical and “tell me about a time” questions.",
      video: "goldman-sachs", steps: [s("ibtech", "To get ready for the final interviews")], later: ["tradecode"], src: ["rtoGs", "igGsHv", "wsoGs", "igIb"], unsure: ["Quant strategist roles are different: 30 minutes of coding and 22 minutes of maths on HackerRank, by one report.", "Older guides describe number and verbal tests. A December 2026 check of Goldman's own pages didn't find any."] },
    { name: "JPMorgan", kind: "Investment banking", how: "Some roles start with Pymetrics games. Then a HireVue video. Markets roles may also get a number test.",
      video: "jpmorgan", steps: [s("g-balloon", "Pymetrics style"), s("g-digits", "Pymetrics style"), s("g-arrows", "Pymetrics style"), s("g-stop", "Pymetrics style"), s("g-towers", "Pymetrics style"), s("shlnum", "Mostly for markets roles", { off: 1 })], later: ["ibtech"], src: ["ctJpm", "igJpmHv", "wsoJpm", "pym"], unsure: ["Whether your role gets the games. Some 2026 candidates report only a video.", "How the games are scored."] },
    { name: "Morgan Stanley", kind: "Investment banking", how: "Short Aon tests with numbers and patterns, and sometimes work situations. A HireVue video comes with them or straight after.",
      video: "morgan-stanley", steps: [s("aonnum", "37 statements in 12 minutes"), s("switch", "Shapes and codes, 6 minutes"), s("scenarios", "Some roles", { off: 1 }), s("shlnum", "Older version, some roles", { off: 1 })], later: ["ibtech"], src: ["rtoMs", "wsoMs", "ibHv"], unsure: ["The mix changes by region and team."] },
    { name: "Macquarie", kind: "Investment banking", how: "Korn Ferry tests that get harder as you do better, then recorded video questions made for that team, then an assessment centre.",
      video: "macquarie", steps: [s("macnum", "Numbers"), s("macverbal", "Reading"), s("maclogic", "Patterns")], later: ["ibtech"], src: ["mac", "macProc", "jtpMac", "testsolve", "gdMac"], unsure: ["How many questions each part has. Macquarie doesn't publish it."] },
    { name: "Nomura", kind: "Investment banking", how: "A set of short Aon tests, usually due within a few days. Interviews follow, and Nomura asks you to use PARLA: problem, action, result, learning, application.",
      steps: [s("aonnum", "Numbers in tabs"), s("aonverbal", "Texts in tabs"), s("switch", "Shapes and codes"), s("gridsym", "Fill the gap"), s("oddone", "Nine figures")], later: ["ibtech"], src: ["gfAon", "aonNotes", "logik", "mcpAon"], unsure: ["Which of the Aon tests you'd get."] },
    { name: "BCG", kind: "Consulting", how: "In Australia and New Zealand: an online case first, then a number test if you pass, then a case workshop and final interviews about a week later.",
      video: "bcg", steps: [s("casey", "One case, one direction"), s("shlnum", "The number test, for people who pass the case")], later: ["casemaths"], src: ["bcgAnz", "scBcg", "mcHq", "mccBcg", "casey"], unsure: ["The length of the number test. BCG doesn't say.", "Whether you're sent a separate video. The online case ends with a one-minute one."] },
    { name: "Bain", kind: "Consulting", how: "One online test of 30 to 40 minutes. Some offices also ask for a short recorded video. Then case interviews.",
      video: "bain", steps: [s("bainmix", "Four short parts")], later: ["casemaths"], src: ["bain", "rtoBain"], unsure: ["Which offices use the video.", "How many questions each part has."] },
    { name: "McKinsey", kind: "Consulting", how: "Solve: the Redrock study and Sea Wolf, about 65 minutes together. Then case and personal experience interviews. McKinsey doesn't normally use a recorded video.",
      steps: [s("redrock", "The study and six short cases"), s("seawolf", "Microbe sites")], later: ["casemaths"], src: ["mck", "solve", "solve2", "hciHv"], unsure: ["The scoring. McKinsey doesn't publish it."] },
    { name: "Deloitte", kind: "Big 4", how: "An online assessment that's mostly untimed, then three quick recorded questions. You can record each one again once. An assessment day follows in Australia.",
      video: "deloitte", steps: [s("deloitte", "Situations and data", { parts: [0, 1] })], later: ["scenarios"], src: ["delAu", "scDel", "rto4", "rtoBig4"], unsure: ["The number of questions in the assessment. Deloitte says one part is timed.", "New Zealand skips the assessment day in some years."] },
    { name: "PwC", kind: "Big 4", how: "Four short tests in one sitting, about 50 minutes, due within 48 hours. Then a recorded video or an assessment day.",
      video: "pwc", steps: [s("pwcmix", "Numbers, reading, patterns, situations")], later: ["scenarios"], src: ["rto4", "pwcVid", "rtoBig4"], unsure: ["That the tests are made by SHL comes from candidates, not PwC."] },
    { name: "EY", kind: "Big 4", how: "A job simulation with work situations and small data tasks, then a recorded video or a live interview.",
      video: "ey", steps: [s("scenarios", "Work situations"), s("exceltest", "Small data tasks")], later: ["pytest"], src: ["rto4", "rtoBig4"], unsure: ["The simulation's length and tasks. EY calls it immersive and gives no numbers."] },
    { name: "KPMG", kind: "Big 4", how: "Two or three short Criteria games within 48 hours of the invite, then a recorded video, then an assessment centre.",
      video: "kpmg", steps: [s("g-proof", "Spot the difference in details"), s("g-bubbles", "Quick number order")], later: ["scenarios"], src: ["cognify", "rto4", "rtoBig4"], unsure: ["A third game, Grid Lock, isn't in the app."] },
    { name: "Private equity", kind: "Buyout and growth funds", how: "Technical questions and a paper LBO early on. Later rounds have a modelling test and a case study with a memo.",
      video: "blackstone", steps: [s("paperlbo", "By hand, no spreadsheet"), s("petech", "15 questions"), s("pecase", "Case and one-page memo"), s("lbomodel", "90 minutes on its own", { off: 1 })], later: ["ibtech"], src: ["pepath", "wsp", "soreno", "sorenoCase", "lboFast"], unsure: ["Every fund runs its own process, so treat this as the common shape."] },
    { name: "Data analyst", kind: "Data and business analysts", how: "Usually one timed SQL or data test, then questions on statistics and past projects. Final rounds often have a take-home case.",
      steps: [s("sqltest", "5 SQL tasks"), s("exceltest", "10 formulas"), s("pytest", "Reading code"), s("statstest", "15 questions"), s("dalong", "CodeSignal style, 70 minutes", { off: 1 })], later: ["dashtest", "dacase"], src: ["codesignal", "sqlquest", "autoda", "testgorilla"], unsure: ["Employers mix and match these."] }
  ];
  const slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, "-"), find = k => LIST.find(f => slug(f.name) === k), made = {};
  /* one test made of all the firm's parts, so the timer, saving and results work like any other */
  function testOf(id) {
    if (!/^f-/.test(id)) return undefined; if (made[id]) return made[id]; const f = find(id.slice(2)); if (!f) return undefined;
    const parts = f.steps.flatMap(x => { const t = TESTS.find(y => y.id === x.id); return (x.parts ? x.parts.map(i => t.parts[i]) : t.parts).map((p, i, l) => Object.assign({}, p, { from: x.id, name: l.length > 1 ? `${t.name}: ${p.name}` : t.name })); });
    return made[id] = { id, slug: id.slice(2), track: "firms", firm: 1, name: `${f.name} full run`, like: f.kind, facts: [], parts, firms: [f.name], src: f.src, unsure: f.unsure };
  }
  return { LIST, find, slug, testOf };
})();
