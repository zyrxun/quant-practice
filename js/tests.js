/* The list of tests. Each one has the facts about the real test, the parts to run, and where the facts came from.
   Part settings: secs = time for the part, per = seconds for each question, back = can move around,
   skip = can leave a question, mark = what a wrong answer costs, quick = picking an answer moves on. */
window.TOPIC_SRC = ["tBainCase", "tBainSova", "tBainTg", "tBainCb", "tCapp", "tPs", "tKpmg", "tShl", "tKf", "tLq", "tTm", "tAk", "tJs", "tOp", "tImc", "tSt", "tIb", "tCam", "tGs", "tB4", "tAc", "tHk", "tDa", "tRto"];
window.SOURCES = {
  tradermaths: ["TraderMaths: Optiver test guide", "https://tradermaths.com/trading-firms-prep/optiver"],
  atpOptiver: ["Aptitude Test Prep: Optiver assessment", "https://www.aptitude-test-prep.com/employers/trading-assessments/optiver-assessment/"],
  qvOptiver: ["QuantVault: Optiver online assessment", "https://quantvault.org/optiver-online-assessment.html"],
  gdOptiver: ["Glassdoor: Optiver trading intern interviews", "https://www.glassdoor.co.nz/Interview/Optiver-Quantitative-Trading-Intern-Interview-Questions-EI_IE243355.0,7_KO8,35.htm"],
  datainterview: ["DataInterview: nine trading firms compared", "https://www.datainterview.com/blog/quantitative-trader-interview-prep"],
  qvMaths: ["QuantVault: mental maths tests by firm", "https://quantvault.org/quant-mental-math-practice.html"],
  flow: ["Aptitude Test Prep: Flow Traders maths test", "https://aptitude-test-prep.com/employers/trading-assessments/flow-traders-math-test/"],
  qvImc: ["QuantVault: IMC interview process", "https://quantvault.org/imc-interview-process.html"],
  tiSig: ["Trading Interview: SIG quantitative evaluation", "https://www.tradinginterview.com/the-sig-quantitative-evaluation/"],
  qvSig: ["QuantVault: SIG online assessment", "https://quantvault.org/sig-online-assessment-practice.html"],
  qvJs: ["QuantVault: Jane Street online assessment", "https://quantvault.org/jane-street-online-assessment.html"],
  qvMarket: ["QuantVault: making a market", "https://quantvault.org/make-market.html"],
  tiGame: ["Tech Interview: Optiver's trading game rounds", "https://www.techinterview.org/post/3233476019/optiver-trading-game-rounds/"],
  quantt: ["Quantt: online assessments guide", "https://www.quantt.co.uk/resources/quant-online-assessments-guide"],
  shlG: ["SHL fact sheet: Verify Interactive G+", "https://service.shl.com/docs/Verify%20Interactive%20G%20plus%20Factsheet.pdf"],
  shlNum: ["SHL fact sheet: Interactive numerical", "https://www.shl.com/assets/documents/rebranded-assets/product-factsheet-verify-interactive-numerical-reasoning.pdf"],
  shlInd: ["SHL fact sheet: Interactive inductive", "https://www.shl.com/assets/documents/rebranded-assets/product-factsheet-verify-interactive-inductive.pdf"],
  gapShl: ["Game Assessment Prep: SHL general ability", "https://www.gameassessmentprep.com/shl/general-ability"],
  cohesyve: ["Cohesyve: SHL test guide", "https://www.cohesyve.com/blog/shl-test"],
  aonNotes: ["Aon cut-e study notes (GitHub)", "https://github.com/mkhalid1/aon-cut-e-study-notes"],
  gfAon: ["GraduatesFirst: Aon assessments", "https://www.graduatesfirst.com/aon-cut-e-practice-assessments"],
  logik: ["Logiktester: Aon tests", "https://logiktester.se/en/aon-test/"],
  mcpAon: ["MConsultingPrep: Aon assessments", "https://mconsultingprep.com/aon-assessments"],
  ctGs: ["CareerTestPrep: Goldman Sachs tests", "https://www.careertestprep.com/blog/goldman-sachs-aptitude-test-guide"],
  ctJpm: ["CareerTestPrep: JPMorgan assessment", "https://www.careertestprep.com/blog/jp-morgan-online-assessment-guide"],
  igHv: ["IGotAnOffer: banking HireVue interviews", "https://igotanoffer.com/en/advice/investment-banking-hirevue-interviews"],
  igIb: ["IGotAnOffer: banking interview questions", "https://igotanoffer.com/en/advice/investment-banking-interview-questions"],
  rtoMs: ["Road to Offer: Morgan Stanley assessment", "https://www.roadtooffer.com/blog/morgan-stanley-online-assessment"],
  wsoGs: ["Wall Street Oasis: Goldman Sachs interviews", "https://www.wallstreetoasis.com/company/goldman-sachs/interview"],
  wsoJpm: ["Wall Street Oasis: JPMorgan interviews", "https://www.wallstreetoasis.com/company/jpmorgan-chase/interview"],
  wsoMs: ["Wall Street Oasis: Morgan Stanley assessment thread", "https://www.wallstreetoasis.com/forum/investment-banking/ms-online-assessment"],
  wsoCib: ["Wall Street Oasis: JPMorgan markets internship thread", "https://www.wallstreetoasis.com/forum/trading/jpm-cib-markets-internship-2026-ldn"],
  jtpMac: ["JobTestPrep: Macquarie assessment", "https://www.jobtestprep.co.uk/macquarie-assessment"],
  mac: ["Macquarie: moments that matter in the recruitment process", "https://www.macquarie.com/au/en/careers/our-people/moments-that-matter-in-the-recruitment-process.html"],
  gdMac: ["Glassdoor: Macquarie analyst interviews", "https://www.glassdoor.com.au/Interview/Macquarie-Group-Analyst-Interview-Questions-EI_IE12088.0,15_KO16,23.htm"],
  testsolve: ["TestSolve: Korn Ferry Elements and Aspects", "https://www.testsolve.ai/tests/korn-ferry/"],
  prospects: ["Prospects: psychometric tests", "https://www.prospects.ac.uk/careers-advice/interview-tips/psychometric-tests"],
  wg: ["PrepTerminal: Watson Glaser practice", "https://www.prepterminal.com/watson-glaser-practice-test"],
  wsp: ["Wall Street Prep: 25 private equity questions", "https://www.wallstreetprep.com/knowledge/25-private-equity-interview-questions-you-must-know/"],
  pepath: ["PE Path: modelling tests", "https://pepath.net/blog/pe-modeling-test.html"],
  fe: ["Financial Edge: 90-minute LBO test", "https://www.fe.training/free-resources/lbo/90-minute-lbo-modeling-test/"],
  soreno: ["Soreno: private equity analyst interview", "https://soreno.ai/articles/private-equity-analyst-interview"],
  sorenoCase: ["Soreno: private equity case study", "https://soreno.ai/articles/private-equity-case-study"],
  wspb: ["Wall Street Playbook: case study examples", "https://www.wallstreetplaybook.org/blog/pe-case-study-examples-2026"],
  rtoPe: ["Road to Offer: private equity case guide", "https://www.roadtooffer.com/blog/private-equity-case-interview-guide"],
  lboWalk: ["IB Interview Questions: walk me through an LBO", "https://ibinterviewquestions.com/blog/how-to-answer-walk-me-through-lbo"],
  codesignal: ["CodeSignal: Data Analytics Assessment", "https://support.codesignal.com/"],
  sqlquest: ["SQLQuest: Capital One data analyst test", "https://sqlquest.app/blog/capital-one-codesignal-data-analyst-assessment/"],
  autoda: ["Auto Interview AI: reported data analyst questions", "https://www.autointerviewai.com/data-analyst"],
  testgorilla: ["TestGorilla: Excel test", "https://www.testgorilla.com/"],
  casey: ["Hacking the Case Interview: BCG Casey", "https://www.hackingthecaseinterview.com/pages/bcg-casey"],
  casey2: ["Hacking the Case Interview: Casey examples", "https://www.hackingthecaseinterview.com/pages/bcg-online-case-chatbot-interview"],
  mccBcg: ["MyConsultingCoach: BCG tests in 2026", "https://www.myconsultingcoach.com/bcg-online-assessment-2026"],
  mcBcg: ["Management Consulted: BCG online case", "https://managementconsulted.com/bcg-online-case/"],
  solve: ["Hacking the Case Interview: McKinsey Solve", "https://www.hackingthecaseinterview.com/pages/mckinsey-digital-assessment"],
  solve2: ["Case Prep: McKinsey Solve guide", "https://www.case-prep.com/mckinsey-solve/guide"],
  mck: ["McKinsey: official Solve questions and answers (August 2025)", "https://www.mckinsey.com/~/media/mckinsey/careers%20redesign/interviewing/getting%20ready%20for%20your%20interviews/faqs-solve-aug-2025.pdf"],
  pym: ["Game Assessment Prep: Pymetrics games", "https://www.gameassessmentprep.com/pymetrics"],
  cognify: ["Criteria: Cognify information sheet", "https://www.criteriacorp.com/files/Criteria-InfoBrief-Cognify.pdf"],
  rto4: ["Road to Offer: Big 4 assessments in Australia", "https://www.roadtooffer.com/blog/big-4-consulting-graduate-assessment-australia"],
  scDel: ["Strategy Case: Deloitte online assessment", "https://strategycase.com/deloitte-online-assessment/"],
  bain: ["Bain: digital assessment", "https://www.bain.com/careers/hiring-process/digital-assessment/"],
  bcgAnz: ["BCG: associate recruitment in Australia and New Zealand", "https://careers.bcg.com/global/en/locations/australia-new-zealand/associate-recruitment"],
  scBcg: ["Strategy Case: BCG online assessment", "https://strategycase.com/bcg-online-assessment"],
  mcHq: ["Management Consulted: BCG on HireQuotient", "https://managementconsulted.com/bcg-hirequotient-online-assessment"],
  delAu: ["Deloitte Australia: how we hire", "https://www.deloitte.com/au/en/careers/students/how-we-hire"],
  rtoGs: ["Road to Offer: Goldman Sachs assessments", "https://www.roadtooffer.com/blog/goldman-sachs-online-assessment-guide"],
  qvEighty: ["QuantVault: Optiver 80 in 8", "https://quantvault.org/optiver-80-in-8.html"],
  eqEighty: ["Everything Quant: Optiver 80 in 8", "https://everythingquant.com/online-assessments/optiver-80-in-8/"],
  qvCensus: ["QuantVault: which test each trading firm uses, 2027", "https://quantvault.org/quant-oa-census-2027.html"],
  lboFast: ["IB Interview Questions: paper LBO in five minutes", "https://ibinterviewquestions.com/blog/paper-lbo-how-to-do-one-in-five-minutes"],
  pctShort: ["JobCannon: percentage shortcuts", "https://jobcannon.io/blog/numerical-reasoning-percentage-shortcuts"],
  hvFaq: ["HireVue: candidate questions and answers", "https://www.hirevue.com/candidates/faq"],
  hvAi: ["HireVue: AI Explainability Statement, 2025 (PDF)", ""],
  rtoHv: ["Road to Offer: banking HireVue questions", "https://www.roadtooffer.com/blog/investment-banking-hirevue-questions"],
  rtoHvg: ["Road to Offer: HireVue guide", "https://www.roadtooffer.com/blog/hirevue-interview-guide"],
  rtoBain: ["Road to Offer: Bain one-way video", "https://www.roadtooffer.com/blog/bain-one-way-video-hirevue-guide"],
  rtoBcg: ["Road to Offer: BCG one-way video", "https://www.roadtooffer.com/blog/bcg-one-way-video-interview"],
  rtoBig4: ["Road to Offer: Big 4 video interviews", "https://www.roadtooffer.com/blog/big-4-video-interview-guide"],
  igGsHv: ["IGotAnOffer: Goldman Sachs HireVue", "https://igotanoffer.com/en/advice/goldman-sachs-hirevue-interview"],
  igJpmHv: ["IGotAnOffer: JPMorgan HireVue", "https://igotanoffer.com/blogs/finance/jpm-hirevue-interview"],
  ibHv: ["IB Interview Questions: HireVue guide", "https://ibinterviewquestions.com/blog/hirevue-video-interview-investment-banking-guide"],
  efHv: ["eFinancialCareers: how long to answer", "https://www.efinancialcareers.com/news/how-long-to-answer-hirevue-interview"],
  hciHv: ["Hacking the Case Interview: consulting HireVue", "https://www.hackingthecaseinterview.com/pages/consulting-hirevue"],
  macProc: ["Macquarie: graduate recruitment process", "https://www.macquarie.com/uk/en/careers/graduates-and-interns/recruitment-process.html"],
  pwcVid: ["PwC UK: video interview", "https://www.pwc.co.uk/careers/early-careers/apply/video-interview.html"],
  own: ["Reports from candidates", ""],
  /* read for the practice topics, not for one test */
  tBainCase: ["Bain: case interviews", "https://bain.com/careers/hiring-process/case-interview"],
  tBainSova: ["StrategyCase: Bain's Sova test", "https://strategycase.com/bain-sova-test/"],
  tBainTg: ["Prepmatter: Bain's TestGorilla test", "https://prepmatter.com/blog/bain-testgorilla"],
  tBainCb: ["CaseBasix: Bain aptitude test", "https://www.casebasix.com/pages/bain-aptitude-test-sova-ultimate-guide"],
  tCapp: ["StrategyCase: Cappfinity assessments", "https://strategycase.com/cappfinity-assessment/"],
  tPs: ["LifeScore: professional services assessments", "https://lifescoretest.com/assessments/guides/professional-services-assessments"],
  tKpmg: ["Game Assessment Prep: KPMG Australia", "https://www.gameassessmentprep.com/criteria/kpmg-australia"],
  tShl: ["AssessmentDay: SHL tests", "https://www.assessmentday.co.uk/shl.htm"],
  tKf: ["Graduates First: Korn Ferry Talent Q", "https://www.graduatesfirst.com/aptitude-tests-publishers/korn-ferry-talent-q"],
  tLq: ["LeetQuant: quant interview questions", "https://www.leetquant.tech/guides/quant-interview-questions"],
  tTm: ["TraderMath: quant trading interviews", "https://www.tradermath.org/knowledge-base/the-ultimate-guide-to-quant-trading-interviews"],
  tAk: ["QuantVault: Akuna online assessment", "https://quantvault.org/akuna-capital-online-assessment.html"],
  tJs: ["Jane Street: trading interviews", "https://janestreet.com/trading-interviews"],
  tOp: ["Optiver: campus recruiting questions", "https://optiver.com/working-at-optiver/career-hub/optiver-eu-campus-recruiting-qa/"],
  tImc: ["ExtraBrain: IMC HackerRank questions", "https://extrabrain.app/interview-questions/imc-hackerrank-questions-extrabrain/"],
  tSt: ["Mergers & Inquisitions: sales and trading questions", "https://mergersandinquisitions.com/sales-and-trading-interview-questions/"],
  tIb: ["IGotAnOffer: investment banking technicals", "https://igotanoffer.com/blogs/finance/investment-banking-interview-technical-questions"],
  tCam: ["Cambridge careers: banking and markets questions", "https://www.careers.cam.ac.uk/files/example_interview_questions_for_banking_and_financial_markets.pdf"],
  tGs: ["Intervyo: Goldman Sachs HireVue", "https://www.useintervyo.com/firms/goldman-sachs/hirevue"],
  tB4: ["Prosple: Big 4 grads on their interviews", "https://au.prosple.com/interviews/big-4-grads-share-the-interview-questions-they-were-asked"],
  tAc: ["Sheffield careers: assessment centre activities", "https://sheffield.ac.uk/careers/support/apply/interviews/assessment-centre-activities"],
  tHk: ["Hacking the Case Interview: case types", "https://www.hackingthecaseinterview.com/pages/case-interview-types"],
  tDa: ["Aced: data analyst interview questions", "https://www.aced.io/blog/top-data-analyst-interview-questions"],
  tRto: ["Road to Offer: case interviews in Australia", "https://www.roadtooffer.com/blog/consulting-case-interview-australia"]
};

window.TRACKS = [
  { id: "trading", name: "Quant trading", firms: "Optiver, SIG, IMC, Jane Street, Flow Traders", short: "Sums, sequences, probability and making markets" },
  { id: "banking", name: "Investment banking", firms: "Goldman Sachs, JPMorgan, Morgan Stanley, Macquarie", short: "Numerical, verbal, Watson Glaser, video and technicals" },
  { id: "pe", name: "Private equity", firms: "Buyout and growth funds", short: "LBOs, case studies and investment memos" },
  { id: "analytics", name: "Business analytics", firms: "Data and business analyst jobs", short: "SQL, Excel, Python, statistics and take-home cases" },
  { id: "aptitude", name: "Numerical and logical", firms: "SHL, Aon (cut-e)", short: "The fast aptitude tests that many firms share" },
  { id: "consulting", name: "Consulting", firms: "BCG, McKinsey, Bain, Deloitte, PwC, EY", short: "Casey, Solve, case maths and mixed tests" },
  { id: "drills", name: "Short drills", firms: "The blocks of your daily session", short: "Sprints, 5 to 10 questions, Python problems, one interview answer" },
  { id: "games", name: "Game-style tests", firms: "Pymetrics, Optiver Zap-N, KPMG", short: "Short games for focus, memory and risk" }
];

window.TESTS = (function () {
  "use strict";
  /* put the options of hand-written questions in a new order */
  const mixed = (r, l) => l.map(q => (q.opts && !q.near && !q.find && !q.figs && (!q.k || q.k === "mc" || q.k === "multi") ? Make.mix(r, q) : q));
  const set = (name, n, make, o) => Object.assign({ kind: "set", name, n, make, back: true, skip: true }, o);
  const mins = m => m * 60;
  /* written questions, the ones he hasn't had for longest first. fx lets Seen remember them */
  const fresh = (r, list, text) => Seen.order(Gen.kit(r).shuffle(list), text), tag = (x, t) => Object.assign(x, { fx: Seen.key(t) });
  /* passages: whole ones, shown beside their questions */
  const passages = (list, n) => r => fresh(r, list, p => p.title).slice(0, n).flatMap(p => mixed(r, p.qs).map(q => Object.assign({ fx: Seen.key(p.title), k: q.opts ? "mc" : "tfc", type: q.opts ? "Reading for meaning" : "True, false or cannot say", ex: { kind: "text", title: p.title, text: p.text } }, q)));
  const sjt = n => r => { const seen = Store.get("talk").sjt || {}; return Gen.kit(r).shuffle(SJT).sort((a, b) => (seen[a.id] || "").localeCompare(seen[b.id] || "")).slice(0, n).map(s => Object.assign({ k: "sjt", type: "Work scenarios", q: s.s }, s)); };
  /* Watson Glaser: s is one part, W one full test */
  const YN = { assumptions: ["Assumption made", "Assumption not made"], deduction: ["Conclusion follows", "Conclusion does not follow"], interpretation: ["Conclusion follows", "Conclusion does not follow"], arguments: ["Strong argument", "Weak argument"], inference: ["True", "Probably true", "Insufficient data", "Probably false", "False"] };
  const HOWTO = { assumptions: "Is this assumption made in the statement?", arguments: "Is this argument strong or weak?", inference: "How likely is this, based only on the facts in the text?", deduction: "Does this follow for certain? Take the statements as true.", interpretation: "Does this follow beyond reasonable doubt?" }, PART = { assumptions: "Assumptions", arguments: "Arguments", inference: "Inference", deduction: "Deduction", interpretation: "Interpretation" };
  const watsonQs = (W, s) => W[s].flatMap(p => p.qs.map(([t, a, why]) => ({ k: "mc", type: PART[s], q: t, lead: HOWTO[s], opts: YN[s], a, why, ex: { kind: "text", title: PART[s], text: p.text } })));
  const watson = r => { const W = least(r, WG, "watson"); return { pick: "watson:" + W.name, title: W.name, qs: Object.keys(PART).flatMap(s => watsonQs(W, s)) }; };
  /* the case or full test he has had least often. In a challenge it is picked by the shared dice. OLD: tests with one set before December 2026 didn't write down which one it was */
  const OLD = { watson: ["Test 1", "watson"], redrock: ["Shorebirds at four beaches", "redrock"], aon: ["Kestrel Ferries", "aonverbal"] };
  const least = (r, list, key) => { if (r.fair) return list[Math.floor(r() * list.length)]; const A = Store.get("attempts"), seen = A.seen || {}, was = OLD[key]; if (was && !Object.keys(seen).some(k => k.startsWith(key + ":")) && (A.list || []).some(e => e.test === was[1])) seen[key + ":" + was[0]] = 1; return list.map((c, i) => [c, seen[key + ":" + c.name] || 0, i]).sort((a, b) => a[1] - b[1] || a[2] - b[2])[0][0]; };
  const casey = r => { const c = least(r, CASEY, "casey"); let last; const qs = c.qs.map(q => { const x = Object.assign({}, q); if (q.keep) x.ex = last; if (x.ex) last = x.ex; return x; }); return { pick: "casey:" + c.name, title: c.name, intro: c.intro, qs: mixed(r, qs) }; };
  const pack = (list, key) => r => { const c = least(r, list, key); return { pick: key + ":" + c.name, title: c.name, exs: c.ex, qs: mixed(r, c.qs) }; };
  const quiz = l => l.map(q => { const x = { k: "mc", type: q.type, q: q.q, why: q.why, db: "parcels" }; if (q.near) x.near = [q.near, q.unit, q.spread]; else if (q.find) Object.assign(x, { opts: q.opts, find: q.find }); else Object.assign(x, { opts: q.opts, a: q.a }); return x; });
  const sql = q => ({ k: "sql", type: q.t, q: q.q, id: q.id, db: q.db, sol: q.sol, sort: q.sort, hint: q.hint, level: q.level, why: "One way to write it:", fx: Seen.key(q.id) });
  const sqlSet = r => { const f = l => fresh(r, DATA.sql.filter(q => q.level === l), q => q.id); return [f("Warm-up")[0]].concat(f("Middle").slice(0, 2), f("Harder").slice(0, 2)).map(sql); };
  const talk = (n, only, o) => Array.from({ length: n }, (_, i) => Object.assign({ kind: "talk", name: `Video question ${i + 1}`, only: only && only[i % only.length] }, o));
  window.Sets = { passages, watsonQs, sjt, quiz, sql, mixed, fresh, tag };      /* the practice pages use the same makers */
  const game = id => ({ kind: "game", name: Games.list[id].name, game: id });
  const T = [];
  const add = (id, track, name, like, facts, parts, more) => T.push(Object.assign({ id, track, name, like, facts, parts, firms: [], src: [], unsure: [] }, more));

  /* ---------- short drills: the blocks of the daily session ---------- */
  const LEVELS = { std: "Whole numbers", hard: "Decimals, percentages and fractions" };
  add("b-maths", "drills", "Mental maths sprint", "Block 1 of the daily session", ["2 minutes a round", "Moves on by itself when you're right", "No calculator", "Aim for 40 in a round"], [{ kind: "sprint", name: "Mental maths sprint", rounds: 1 }], { drill: "maths", options: () => ({ level: ["Level", LEVELS] }), tip: "Say the answer in your head before your fingers move. Round first, then fix it.", src: ["qvMaths"] });
  add("b-num", "drills", "Numerical, 10 questions", "Block 2 of the daily session", ["10 questions", "About 10 minutes", "Tables and charts", "Calculator allowed"], [set("Numerical reasoning", 10, (r, w, o) => (o && o.n ? { qs: Gen.numerical(r, o.n, w), secs: o.n * 60 } : Gen.numerical(r, 10, w)), { secs: mins(10), stat: "num", calc: true })], { drill: "num", src: ["ctGs"] });
  add("b-prob", "drills", "Probability, 5 questions", "Block 3 on Monday, Wednesday and Friday", ["5 questions", "About 15 minutes", "Type a fraction or a decimal", "Pick one kind, or let your weak spots choose"], [set("Probability", 5, (r, w, o) => Gen.probability(r, o.n || 5, k => w(k) * (Focus(UI.today()).prob.includes(k) ? 6 : 1), o.only || undefined), { secs: mins(15), stat: "prob", calc: true })], { drill: "prob", options: () => ({ only: ["Kind of question", Object.assign({ "": "My weak spots" }, Gen.PROB)] }), src: ["tiSig"] });
  add("b-seq", "drills", "Sequences, 10 questions", "Block 3 on Tuesday and Thursday", ["10 sequences", "About 10 minutes", "Type the next number"], [set("Number sequences", 10, (r, w, o) => (o && o.n ? { qs: Gen.sequences(r, o.n, w), secs: o.n * 60 } : Gen.sequences(r, 10, w)), { secs: mins(10), stat: "seq" })], { drill: "seq", src: ["tradermaths"] });
  add("b-code", "drills", "Python problems", "Block 4 of the daily session", [`${CODE_ORDER.length} problems, from easy to parsing text, and ${Steps.ORDER.length} warm-ups`, "Real Python runs in the page", "Hints and answers when you want them"], [{ kind: "code", name: "Python problem", secs: mins(15) }], { drill: "code", src: ["own"] });
  add("b-talk", "drills", "Interview answer", "Block 5 of the daily session", ["1 question", "30 seconds to think", "2 minutes to speak"], [{ kind: "talk", name: "Interview answer" }], { drill: "talk", video: true, options: () => ({ only: ["Kind of question", Object.assign({ "": "Any kind" }, Object.fromEntries(Object.entries(TALK_TYPES).map(([k, v]) => [k, v.name])))] }), src: ["igHv"] });
  add("b-sjt", "drills", "Work scenarios, 4 situations", "Block 5 on Thursday", ["4 situations", "About 6 minutes", "Pick the best and the worst response"], [set("Work scenarios", 4, (r, w, o) => sjt(o.n || 4)(r), { secs: mins(6), stat: "sjt" })], { drill: "sjt", src: ["rto4"] });
  add("b-case", "drills", "Case practice", "Mondays and Thursdays, 18 January to 14 February", ["1 case from a firm's own site", "30 minutes"], [{ kind: "case", name: "Case practice", secs: mins(30) }], { drill: "case", src: ["bain"] });

  add("b-mat", "drills", "MAT questions", "Part of the daily session", ["3 questions", "About 15 minutes", "Two on this week's topic and one older one"], [set("MAT questions", 3, (r, w, o) => Mat.daily(r, o.n || 3), { secs: mins(15), stat: "mat" })], { drill: "mat", src: ["own"] });
  add("b-mkt", "drills", "Market game", "Part of the daily session", ["3 games of 5 quotes", "About 7 minutes"], [game("market")], { drill: "mkt", src: ["qvMarket"] });

  add("speed", "drills", "Speed rounds", "Quick sums against the clock, any length", ["1, 2, 5 or 8 minutes", "All sums, or one kind", "Moves on by itself when you're right", "Scored in sums a minute"], [{ kind: "sprint", name: "Speed round", rounds: 1 }], { speed: 1, options: () => ({ len: ["Length", { 120: "2 minutes", 60: "1 minute", 300: "5 minutes", 480: "8 minutes" }], op: ["Kind of sum", Object.assign({ "": "All of them" }, Gen.OPS)], level: ["Level", LEVELS] }), tip: "Pick your slowest kind and do three one-minute rounds. That moves your speed more than one long round.", good: "20 a minute is quick. Optiver's 80 in 8 needs 10 a minute with no mistakes.", src: ["qvMaths", "qvEighty"] });

  /* ---------- trading ---------- */
  add("odds", "trading", "Beat the odds", "Optiver", ["20 questions", "90 seconds each", "Five options, pick the closest", "+1 right, −1 wrong, 0 if skipped", "No going back"],
    [set("Probability at speed", 20, (r, w) => Make.oddsMC(r, 20, w), { per: 90, back: false, mark: -1, stat: "prob", calc: true })],
    { firms: ["Optiver"], tip: "A rough answer is enough, because you pick the closest of five. Skip when you can't rule out at least two options.", src: ["atpOptiver", "tradermaths", "qvOptiver", "gdOptiver"], unsure: ["The number of questions. Reports say 20 or about 30.", "Whether a calculator is allowed in this part."] });
  add("numberlogic", "trading", "Number logic", "Optiver", ["26 sequences", "25 minutes", "Five options", "+1 right, −1 wrong, 0 if skipped", "You can skip and come back"],
    [set("Sequences", 26, (r, w) => Make.seqMC(r, 26, w, true), { secs: mins(25), mark: -1, stat: "seq", calc: true })],
    { firms: ["Optiver"], tip: "About 57 seconds each. Leave any sequence that hasn't clicked after a minute and come back.", good: "Candidates say about 15 marks is a safe score.", src: ["atpOptiver", "tradermaths", "qvOptiver"], unsure: ["The pass mark. Optiver doesn't publish it.", "One guide says 15 questions in 25 minutes, not 26."] });
  add("likelihood", "trading", "Likelihood list", "Optiver, new for 2026 and 2027", ["15 questions", "90 seconds each", "Rank three events by how likely they are", "No going back"],
    [set("Rank the chances", 15, r => Make.likely(r, 15), { per: 90, back: false, stat: "trading" })],
    { firms: ["Optiver"], tip: "Turn each event into a rough percentage first. You often only need to know which side of 50% it is on.", src: ["atpOptiver", "qvOptiver"], unsure: ["How it's scored, and whether part marks are given. Here the whole order has to be right.", "The real one is said to use charts as well as words."] });
  add("intervals", "trading", "Intervals", "Optiver, new for 2026 and 2027", ["20 questions", "45 seconds each", "Give a lower and an upper number", "A tighter range scores more, a miss scores 0"],
    [set("Give a range", 20, r => Make.intervals(r, 20), { per: 45, back: false, stat: "trading" })],
    { firms: ["Optiver"], tip: "Your score is the lower number divided by the upper one. 90 to 100 scores 0.90, but only if the answer is inside. Being a little wide costs much less than missing.", src: ["atpOptiver", "qvOptiver"], unsure: ["The number of questions and the exact score formula. One guide reports lower ÷ upper, and that's what I've used."] });
  add("books", "trading", "Order books", "Optiver, new for 2026 and 2027", ["20 questions", "8 minutes", "Read bids and asks, find the sure profit"],
    [set("Order books", 20, r => Make.books(r, 20), { secs: mins(8), back: false, quick: true, mark: -1, stat: "trading" })],
    { firms: ["Optiver"], tip: "Look for the highest bid and the lowest ask. If the bid is higher than the ask, that's your trade.", src: ["atpOptiver", "qvOptiver"], unsure: ["The layout of the real boards and the cost of a wrong answer. I've used −1, like the other parts."] });
  add("eighty", "trading", "80 in 8", "Optiver, on some invites", ["80 sums", "8 minutes", "Four options", "+1 right, −1 wrong", "No calculator, no going back"],
    [set("Quick sums", 80, r => Gen.tradeMath(r, 80), { secs: mins(8), back: false, skip: false, quick: true, mark: -1, stat: "trade", nocalc: true })],
    { firms: ["Optiver"], tip: "Check the last digit first. It often rules out two options at once.", good: "Candidates name about 55 marks as a pass, and 70 or more as strong.", src: ["qvEighty", "eqEighty", "tradermaths", "atpOptiver", "datainterview", "gdOptiver"], unsure: ["Whether you'll get it. One 2026 source says Optiver has dropped it, another says it was still used this cycle.", "Whether you can skip a question. Sites disagree, so here you can't."] });
  add("flow", "trading", "Flow Traders maths", "Flow Traders", ["60 sums in 6 minutes", "Then 25 sequences in 26 minutes", "+1 right, −1 wrong, 0 if left", "No calculator"],
    [set("Mental maths", 60, r => Gen.tradeMath(r, 60), { secs: mins(6), back: false, skip: false, quick: true, mark: -1, stat: "trade", nocalc: true }), set("Sequences", 25, (r, w) => Make.seqMC(r, 25, w, true), { secs: mins(26), mark: -1, stat: "seq", nocalc: true })],
    { firms: ["Flow Traders"], tip: "Six seconds a sum. Don't stop to check. Move on.", src: ["flow", "qvMaths"], unsure: ["The exact split. Another source gives about 8 minutes of sums."] });
  add("imcseq", "trading", "IMC sequences", "IMC", ["24 sequences", "18 minutes", "No calculator"],
    [set("Sequences", 24, (r, w) => Make.seqMC(r, 24, w, true), { secs: mins(18), stat: "seq", nocalc: true })],
    { firms: ["IMC"], tip: "45 seconds each. That's faster than Optiver's, so get used to skipping.", good: "Candidates say you need roughly 60% to 70%.", src: ["qvMaths", "qvImc"], unsure: ["IMC changes its tests by role and year. Some 2026 candidates got a matrix test and a personality test instead."] });
  add("imchr", "trading", "IMC probability test", "IMC and other HackerRank tests", ["15 questions", "Type in or pick the answer", "Probability, averages and counting"],
    [set("Probability", 15, (r, w) => { const typed = fresh(r, SIGQ.filter(q => q.lv === 1), q => q.q).slice(0, 5).map(q => tag(Object.assign({ k: "type" }, q), q.q)); return Gen.kit(r).shuffle(Gen.probability(r, 6, w).concat(Make.oddsMC(r, 4, w), typed)); }, { secs: mins(45), stat: "prob", calc: true })],
    { firms: ["IMC"], tip: "Do the quick ones first. Fractions are safer than rounded decimals.", src: ["qvImc"], unsure: ["The time limit isn't public. I've set 45 minutes, or 3 minutes a question."] });
  add("sig", "trading", "SIG problem solving", "Susquehanna (SIG)", ["17 questions", "60 minutes", "Type exact numbers or fractions", "Calculator and paper allowed", "Move around freely"],
    [set("Problem solving", 17, (r, w) => { const k = Gen.kit(r), gen = Gen.probability(r, 7, w), sig = (lv, n) => fresh(r, SIGQ.filter(q => q.lv === lv), q => q.q).slice(0, n).map(q => tag(Object.assign({}, q), q.q)); return sig(1, 6).concat(gen.slice(0, 3)).concat(sig(2, 5), gen.slice(3, 6)).map(q => Object.assign({ k: "type" }, q)); }, { secs: mins(60), stat: "prob", calc: true })],
    { firms: ["SIG"], tip: "The first nine are quicker. Try to finish them in 20 minutes, flag anything stuck, and use the rest on the longer ones.", src: ["tiSig", "qvSig", "own"], unsure: ["The version. Reports range from 16 questions in 20 minutes to 17 in 60, and some versions add a coding question."] });
  add("janest", "trading", "Jane Street reasoning", "Jane Street", ["4 questions", "30 minutes", "Give a number and explain how you got it"],
    [set("Explain your thinking", 4, r => fresh(r, JSQ, q => q.q).slice(0, 4).map(q => tag(Object.assign({ k: "write", rows: 7 }, q), q.q)), { secs: mins(30), stat: "trading", calc: false })],
    { firms: ["Jane Street"], tip: "Write the simplest version of the game first, then add the twist. They care about the path more than the last decimal.", src: ["qvJs", "datainterview"], unsure: ["Whether you'll get an online test at all. Reports disagree, and many candidates go straight to a phone interview."] });
  add("market", "trading", "Make a market", "Optiver, SIG, IMC, Jane Street interviews", ["3 games of 5 quotes", "30 seconds for each quote", "About 3 in 10 traders know the answer", "Keep your position and cash in your head by game 3"], [game("market")],
    { firms: ["Optiver", "SIG", "IMC", "Jane Street"], src: ["qvMarket", "tiGame", "qvImc"], unsure: ["The rules change with each interviewer. The common part is a hidden total, a two-way price, and new information after each trade."] });
  add("marketwarm", "trading", "Make a market, warm-up", "An easier start, with no clock", ["4 games of 3 quotes", "Quote a bid and an ask on hidden cards", "Work out your profit at the end"], [game("marketwarm")],
    { firms: [], src: ["qvMarket", "tiGame"], tip: "Fair value is the cards you can see plus 7 for each hidden one." });
  add("matset", "trading", "MAT questions", "Michigan Algorithmic Traders", ["Chosen from the bank"], [set("MAT questions", 5, (r, w, o) => Mat.pick(o.ids), { secs: mins(25), stat: "mat" })], { hidden: 1, src: ["own"] });
  add("tradecode", "trading", "HackerRank coding", "SIG, IMC, Goldman Sachs strategists, Optiver", ["2 Python problems", "20 minutes each", "Hidden tests check your code"],
    [{ kind: "code", name: "Problem 1", secs: mins(20), pool: "easy" }, { kind: "code", name: "Problem 2", secs: mins(20), pool: "hard" }],
    { firms: ["SIG", "IMC", "Goldman Sachs", "Optiver"], tip: "Read the example input first and say what the function gives back. Then write the loop.", src: ["own", "wsoGs", "wsoJpm"], unsure: ["Timing changes a lot by firm: from one problem inside a longer test to three in 90 minutes."] });
  add("mock-trading", "trading", "Trading firm mock", "Saturday mock", ["80 sums in 8 minutes", "10 sequences in 10 minutes", "5 probability in 15 minutes"],
    [set("Quick sums", 80, r => Gen.tradeMath(r, 80), { secs: mins(8), back: false, skip: false, quick: true, mark: -1, stat: "trade", nocalc: true }), set("Number sequences", 10, (r, w) => Gen.sequences(r, 10, w), { secs: mins(10), stat: "seq" }), set("Probability", 5, (r, w) => Gen.probability(r, 5, w), { secs: mins(15), stat: "prob", calc: true })], { firms: [], mock: "trading", src: ["tradermaths", "tiSig"] });

  /* ---------- banking ---------- */
  add("shlnum", "banking", "Numerical reasoning", "JPMorgan markets roles, some Morgan Stanley roles, BCG in Australia", ["18 questions", "25 minutes", "Tables and charts", "Calculator allowed"],
    [set("Numerical reasoning", 18, (r, w) => Gen.numerical(r, 18, w), { secs: mins(25), stat: "num", calc: true })],
    { firms: ["Morgan Stanley", "JPMorgan", "BCG"], tip: "Read the question before the table. Check the units ($m or $bn) before you type.", src: ["ctGs", "ctJpm", "rtoMs", "wsoMs", "rtoGs", "bcgAnz", "pctShort"], unsure: ["The exact numbers. Prep sites give 18 to 25 questions in 25 to 35 minutes.", "Whether your role gets one. Many recent candidates report only a video interview, and Goldman Sachs doesn't seem to use one for banking or markets.", "BCG in Australia confirms a number test, but not its length."] });
  add("shlverbal", "banking", "Verbal reasoning", "SHL verbal tests, used by many banks and Big 4 firms", ["18 statements on 6 texts", "15 minutes", "True, false or cannot say"],
    [set("Verbal reasoning", 18, passages(VERBAL.shl, 6), { secs: mins(15), stat: "verbal" })],
    { firms: ["PwC"], tip: "“False” means that the text says the opposite. If it just doesn't say, it's “cannot say”.", src: ["cohesyve", "gapShl", "ctGs"], unsure: ["Some versions are longer: 24 to 30 questions in 17 to 25 minutes, which is a little faster."] });
  add("macnum", "banking", "Macquarie numerical", "Macquarie (Korn Ferry Elements)", ["12 questions on 4 tables", "90 seconds for the first on each table, then 75", "Calculator allowed", "No going back"],
    [set("Numerical", 12, (r, w) => Gen.numerical(r, 12, w), { per: "table", first: 90, rest: 75, back: false, stat: "num", calc: true })],
    { firms: ["Macquarie"], tip: "Use the extra 15 seconds on the first question to read the whole table.", src: ["jtpMac", "testsolve", "mac", "gdMac"], unsure: ["Macquarie says there's no pass or fail, and that only its recruiters send real practice links.", "The real test gets harder when you do well. This one mixes levels.", "One prep site gives 60 to 75 seconds a question."] });
  add("macverbal", "banking", "Macquarie verbal", "Macquarie (Korn Ferry Elements)", ["15 questions on 5 texts", "75 seconds for the first on each text, then 60", "No going back"],
    [set("Verbal", 15, passages(VERBAL.kf, 5), { per: "table", first: 75, rest: 60, back: false, stat: "verbal" })],
    { firms: ["Macquarie"], tip: "Watch for answers that are true in real life but aren't in the text.", src: ["jtpMac", "testsolve", "mac"], unsure: ["The answer style. One source says four options, another says true, false or cannot say. The verbal reasoning test covers the second."] });
  add("maclogic", "banking", "Macquarie logical", "Macquarie (Korn Ferry Elements)", ["12 grids of shapes", "75 seconds each", "No going back"],
    [set("Logical", 12, r => Make.matrix(r, 12), { per: 75, back: false, stat: "logic" })],
    { firms: ["Macquarie"], tip: "Check rows, then columns. Follow one thing at a time: shape, shading, number, direction.", src: ["jtpMac", "testsolve"], unsure: ["Reports differ on whether you see 3 by 3 grids or rows of shapes."] });
  add("watson", "banking", "Watson Glaser", "Banks, law firms and some Big 4 roles", ["40 questions", "30 minutes", "Five parts", "Move around freely"],
    [set("Critical thinking", 40, watson, { secs: mins(30), stat: "watson" })],
    { firms: [], tip: "Each part has its own rule. In Deduction, take the statements as true even if they sound wrong. In Arguments, a strong one is both important and about the question.", good: "Prep sites call 32 or more a competitive score. There's no official pass mark.", src: ["wg", "prospects"], unsure: ["Which bank uses it this year. It's more common at law firms.", "There are three full tests of 40 here. The app gives you the one you've had least often."] });
  add("scenarios", "banking", "Situational judgement", "Morgan Stanley, JPMorgan, Deloitte, EY", ["8 situations", "12 minutes", "Pick the best and the worst response"],
    [set("Work scenarios", 8, sjt(8), { secs: mins(12), stat: "sjt" })],
    { firms: ["Morgan Stanley", "JPMorgan", "Deloitte", "EY"], tip: "Good answers tell the right person early and take some action yourself. Bad ones hide the problem or jump over people.", src: ["wsoMs", "rtoMs", "rto4"], unsure: ["Firms score against their own values, so there's no single right key. Read the firm's values page first."] });
  add("hirevue", "banking", "Video answers without recording", "A lighter version of the video interview", ["5 questions", "30 seconds to think", "2 minutes to speak", "One try each"],
    talk(5, ["why", "team", "tech", "hard", "world"]), { firms: [], video: true, hidden: 1, tip: "Look at the camera, not at yourself. Start with the answer, then the example, then the result.", src: ["igHv", "ctJpm", "wsoGs", "wsoJpm", "wsoCib"], unsure: ["Retakes. Some JPMorgan candidates get one or two, and a November 2026 Goldman report says none.", "Answer time. It's 60 to 90 seconds at some banks and up to 3 minutes at others."] });
  add("ibtech", "banking", "Banking technicals", "Goldman Sachs, JPMorgan, Morgan Stanley, Macquarie interviews", ["20 questions", "20 minutes", "Accounting, valuation, DCF and M&A", "Some to pick, some to work out"],
    [set("Technical questions", 20, (r, w) => { const k = Gen.kit(r), a = Make.draw(r, FINANCE.ib, 13, w), b = Make.ib(r, 7); return k.shuffle(a.concat(b)); }, { secs: mins(20), stat: "ib", calc: true })],
    { firms: ["Goldman Sachs", "JPMorgan", "Morgan Stanley", "Macquarie"], tip: "In an interview you'd say these out loud. After you check an answer, explain it in one sentence without looking.", src: ["igIb", "wsoGs", "wsoJpm"], unsure: ["Banks mostly ask these live, not as a timed test. The clock here is my choice, to make you quick."] });
  add("mock-bank", "banking", "Bank and consulting mock", "Saturday mock", ["20 numerical in 20 minutes", "4 situations in 6 minutes", "1 video answer"],
    [set("Numerical reasoning", 20, (r, w) => Gen.numerical(r, 20, w), { secs: mins(20), stat: "num", calc: true }), set("Work scenarios", 4, sjt(4), { secs: mins(6), stat: "sjt" })].concat(talk(1)), { firms: [], mock: "bank", video: true, src: ["ctGs", "rtoMs"] });

  /* ---------- private equity ---------- */
  add("paperlbo", "pe", "Paper LBO", "First and second round interviews", ["1 deal", "20 minutes", "Pen, paper and no spreadsheet", "Ends with MOIC and IRR"],
    [set("Paper LBO", 1, r => Make.paper(r), { secs: mins(20), stat: "pe", nocalc: true })],
    { firms: ["Private equity"], tip: "Learn five numbers by heart. In five years 2x is 15%, 2.5x is 20%, 3x is 25%, 3.7x is 30% and 1.6x is 10%.", src: ["pepath", "rtoPe", "soreno", "lboWalk", "lboFast"], unsure: ["Time allowed. Sources give anything from 5 to 30 minutes, and 5 to 10 is common in a live interview.", "Some interviewers let you charge interest on the starting debt every year, which is easier. This one uses the debt at the start of each year."] });
  add("lbomodel", "pe", "LBO modelling test", "Second round and final interviews", ["1 model", "90 minutes", "Sources and uses, five-year forecast, debt, returns", "Formulas, not typed numbers"],
    [set("LBO model", 1, () => [{ k: "model", type: "LBO model", q: FINANCE.lbo.brief, model: "lbo", why: "Every cell and its formula." }], { secs: mins(90), stat: "pe" })],
    { firms: ["Private equity"], wide: true, tip: "Fill in Year 1, check it, then use “Copy across” for years 2 to 5. Use $ to fix the input cells.", src: ["fe", "pepath", "sorenoCase", "wspb"], unsure: ["The real test starts from an empty Excel file and may take 1 to 3 hours. Once this feels easy, build it again in Excel from nothing."] });
  add("petech", "pe", "Private equity technicals", "All rounds", ["15 questions", "15 minutes", "Returns, debt, structure and picking targets"],
    [set("Technical questions", 15, (r, w) => Gen.kit(r).shuffle(Make.draw(r, FINANCE.pe, 10, w).concat(Make.pe(r, 5))), { secs: mins(15), stat: "pe", calc: true })],
    { firms: ["Private equity"], tip: "Have one real company ready that you'd buy, and why.", src: ["wsp", "soreno", "lboWalk"], unsure: ["These are asked live, not as a timed test. The clock is my choice."] });
  add("pecase", "pe", "Case study and memo", "Final rounds and take-homes", ["1 short company pack", "Quick numbers, then risks", "Ends with a one-page memo", "60 minutes here"],
    [set("Case study", 5, pack(FINANCE.peCases, "pecase"), { secs: mins(60), stat: "pe", calc: true })],
    { firms: ["Private equity"], wide: true, tip: "Put the decision and the price in the first line. Everything after that is support.", src: ["wspb", "sorenoCase", "rtoPe", "pepath"], unsure: ["Take-homes run from 3 hours to a week with a 40-page pack. This is a short version. There are four companies here, and you get a new one each time until they run out."] });

  /* ---------- analytics ---------- */
  add("dalong", "analytics", "Data analyst assessment", "CodeSignal, used by Capital One and others", ["6 questions on one table", "1 SQL task", "8 questions on several tables and statistics", "70 minutes in total"],
    [set("Data assessment", 15, r => mixed(r, quiz(DATA.quiz1).concat([sql(DATA.sql.find(q => q.id === "q14"))], quiz(DATA.quiz2))), { secs: mins(70), stat: "da", calc: true, sqlpad: "parcels" })],
    { firms: ["Data analyst"], wide: true, tip: "Run queries for every question. Keep an eye on time: about 15 minutes, then 25, then 30.", src: ["codesignal", "sqlquest"], unsure: ["The real one lets you use your own tools on CSV files. Here you use SQL on the same kind of data.", "There's one data set, so the second try will be easier."] });
  add("sqltest", "analytics", "SQL tasks", "Data and business analyst interviews", ["5 tasks, from easy to hard", "40 minutes", "Your query runs on real tables"],
    [set("SQL", 5, sqlSet, { secs: mins(40), stat: "sql" })],
    { firms: ["Data analyst", "Deloitte"], wide: true, tip: "Say what one row of the answer should look like. Then write the GROUP BY to match.", src: ["autoda", "sqlquest"], unsure: ["The database. This runs SQLite, where a few date functions have different names from MySQL or Postgres."] });
  add("exceltest", "analytics", "Excel tasks", "TestGorilla style, EY and analyst jobs", ["10 tasks", "10 minutes", "Type a formula, see the result"],
    [set("Excel", 10, r => fresh(r, DATA.sheet.tasks, t => t.q).slice(0, 10).map(t => ({ fx: Seen.key(t.q), k: "sheet", type: t.type, q: t.q, sol: t.sol, hint: t.hint, why: "One formula that works:" })), { secs: mins(10), stat: "excel" })],
    { firms: ["Data analyst", "EY"], wide: true, tip: "Know these without looking: SUMIFS, COUNTIFS, XLOOKUP or INDEX with MATCH, IF, IFERROR.", src: ["testgorilla", "autoda"], unsure: ["Pivot tables and charts can't be tested here. Practise those in Excel itself."] });
  add("pytest", "analytics", "Python and R for data", "Data analyst and data science tests", ["10 questions", "12 minutes", "Read pandas, Python and R code and say what it does"],
    [set("Reading code", 10, r => Make.draw(r, DATA.code, 10), { secs: mins(12), stat: "py" })],
    { firms: ["Data analyst", "EY"], tip: "Ask two things of every line: what happens to missing values, and how many rows come out?", src: ["autoda", "sqlquest"], unsure: ["pandas can't run inside this app, so these are read-the-code questions. The Python problems page runs real Python."] });
  add("statstest", "analytics", "Statistics", "Data analyst interviews", ["15 questions", "18 minutes", "Averages, tests, samples and metrics"],
    [set("Statistics", 15, (r, w) => Gen.kit(r).shuffle(Make.draw(r, DATA.stats, 10, w).concat(Make.st(r, 5))), { secs: mins(18), stat: "stats", calc: true })],
    { firms: ["Data analyst"], tip: "Practise saying what a p-value means in plain words. It comes up a lot.", src: ["autoda", "sqlquest", "wsoJpm"], unsure: ["The timing is my choice. In interviews these are usually asked out loud."] });
  add("dashtest", "analytics", "Charts and dashboards", "Business analyst tests and interviews", ["3 dashboards", "12 questions", "15 minutes"],
    [set("Dashboards", 12, r => fresh(r, DATA.dash, d => d.title).slice(0, 3).flatMap(d => mixed(r, d.qs).map(q => tag(Object.assign({ k: "mc", type: "Reading dashboards", exs: d.ex }, q), d.title))), { secs: mins(15), stat: "da", calc: true })],
    { firms: ["Data analyst"], wide: true, tip: "Say what changed, where, and since when, before you guess why.", src: ["autoda"], unsure: ["The format is my own. Reports describe the type of question, not a standard test."] });
  add("dacase", "analytics", "Take-home analytics case", "Business analyst final rounds", ["1 brief with data", "Numbers first, then a written answer", "90 minutes here"],
    [set("Analytics case", 4, pack(DATA.cases, "dacase"), { secs: mins(90), stat: "da", calc: true })],
    { firms: ["Data analyst"], wide: true, tip: "The reader wants a decision. Put it in the first sentence, then two numbers that support it.", src: ["autoda"], unsure: ["Real take-homes usually give you a file and a few days. There are four cases here."] });

  /* ---------- aptitude ---------- */
  add("shlg", "aptitude", "SHL general ability", "SHL Verify Interactive G+: PwC, Deloitte and others", ["24 questions", "36 minutes", "Numerical, inductive and deductive mixed", "Move, rank and fill in answers"],
    [set("General ability", 24, r => Make.shlMix(r), { secs: mins(36), back: false, stat: "shl", calc: true })],
    { firms: ["PwC", "Deloitte"], tip: "90 seconds each. For the people puzzles, draw five boxes and start with the clue that leaves the fewest places.", src: ["shlG", "shlNum", "shlInd", "gapShl", "cohesyve"], unsure: ["SHL confirms 24 questions and 36 minutes. The kinds of task come from prep sites.", "The real test adjusts to how you're doing. This one doesn't."] });
  add("aonnum", "aptitude", "Aon numerical", "Morgan Stanley, Nomura and others (Aon scales)", ["37 statements", "12 minutes", "True, false or cannot say", "The data is spread over tabs"],
    [set("Numerical", 37, r => Make.aonNum(r, 37), { secs: mins(12), quick: true, mark: -1, stat: "aon", calc: true })],
    { firms: ["Morgan Stanley", "Nomura"], tip: "Read the statement, choose the tab, then look for the number. You aren't expected to finish.", src: ["aonNotes", "gfAon", "rtoMs"], unsure: ["How wrong answers are scored. Prep sites say they usually cost marks, and Aon doesn't say."] });
  add("aonverbal", "aptitude", "Aon verbal", "Nomura and others (Aon scales)", ["Real test: 49 statements in 12 minutes", "Here: 25 in 6 minutes, at the same speed", "True, false or cannot say", "Texts in tabs"],
    [set("Verbal", 25, r => { const v = least(r, VERBAL.aons.map(a => Object.assign({ name: a.company }, a)), "aon"), l = Gen.kit(r).shuffle(v.st).slice(0, 25); return { pick: "aon:" + v.name, tabs: v.tabs.map(t => ({ name: t.name, ex: { kind: "text", title: v.company + ": " + t.name, text: t.text } })), qs: l.map(([q, a, tab, why]) => ({ k: "tfc", type: "Statements across tabs", q, a, tab, why: `${why} (${v.tabs[tab].name} tab)` })) }; }, { secs: mins(6), quick: true, mark: -1, stat: "verbal" })],
    { firms: ["Nomura"], tip: "About 15 seconds each. The tab name usually tells you where to look.", src: ["aonNotes", "gfAon"], unsure: ["How wrong answers are scored.", "There are two companies here, so it gets easier from the third time."] });
  add("switch", "aptitude", "Switch challenge", "Morgan Stanley, Nomura and others (Aon)", ["As many as you can", "6 minutes", "Find the code that reorders the shapes"],
    [set("Switch challenge", 40, r => Make.switcher(r, 40), { secs: mins(6), back: false, quick: true, endless: true, stat: "logic" })],
    { firms: ["Morgan Stanley", "Nomura"], tip: "Number the shapes above the gap 1 to 4. Then just read the numbers off the row below.", src: ["mcpAon", "logik", "rtoMs"], unsure: ["Aon's own practice papers couldn't be opened, so the layout follows two prep sites."] });
  add("gridsym", "aptitude", "Gap challenge", "Aon", ["As many as you can", "6 minutes", "No symbol repeats in a row or column"],
    [set("Gap challenge", 30, r => Make.gaps(r, 30), { secs: mins(6), back: false, quick: true, endless: true, stat: "logic" })],
    { firms: ["Nomura"], tip: "Look at the question mark's row and column first. Only fill in other cells if you have to.", src: ["logik", "aonNotes"], unsure: ["The size of the real grids at each level."] });
  add("oddone", "aptitude", "Odd one out", "Aon scales ix", ["20 questions", "5 minutes", "Nine figures, one breaks the rule"],
    [set("Odd one out", 20, r => Make.ix(r, 20), { secs: mins(5), back: false, quick: true, stat: "logic" })],
    { firms: ["Nomura"], tip: "15 seconds each. Count things first: sides, dots, black shapes. Then look at positions.", src: ["mcpAon", "logik", "aonNotes"], unsure: ["The real rules are secret. These use the seven kinds that practice sets show most."] });

  /* ---------- consulting ---------- */
  add("casey", "consulting", "BCG Casey case", "BCG", ["8 to 10 questions on one case", "35 minutes", "No going back", "Ends with a one-minute video", "Calculator allowed"],
    [set("Online case", 10, casey, { secs: mins(35), back: false, skip: false, stat: "case", calc: true, chat: true })],
    { firms: ["BCG"], wide: true, tip: "Write down every number you work out. Later questions use them, and you can't go back to look.", src: ["bcgAnz", "scBcg", "mcHq", "casey", "casey2", "mccBcg", "mcBcg"], unsure: ["BCG confirms an online case for Australia and New Zealand. That it runs on HireQuotient for about 35 minutes comes from prep sites.", "Whether a calculator is allowed. Most guides say yes.", "Time to prepare for the video: 60 seconds or 5 minutes, depending on the source."] });
  add("redrock", "consulting", "Redrock study", "McKinsey Solve", ["35 minutes", "Investigate, analyse, write the report", "Then six short cases", "No going back"],
    [set("Study", 6, (r, w, o) => { const c = least(r, REDROCKS, "redrock"); if (o) o.study = c.name; return { pick: "redrock:" + c.name, exs: [c.text, c.table], title: c.name, qs: mixed(r, c.qs) }; }, { secs: mins(23), back: false, skip: false, stat: "case", calc: true }), set("Short cases", 6, (r, w, o) => ({ title: "Six short cases", qs: mixed(r, (REDROCKS.find(c => o && c.name === o.study) || least(r, REDROCKS, "redrock")).minis) }), { secs: mins(12), back: false, stat: "case", calc: true })],
    { firms: ["McKinsey"], wide: true, tip: "Collect only what the question needs. In the real one you drag numbers into a journal, so label them.", src: ["solve", "solve2", "mck"], unsure: ["McKinsey doesn't publish the content or the scoring. It says no preparation is needed and that outside tools aren't allowed.", "The split between the two halves is my estimate.", "There are three studies here, so each one works best the first time."] });
  add("seawolf", "consulting", "Microbe sites", "Sea Wolf in McKinsey Solve", ["3 sites", "30 minutes", "Build a pool, then choose three microbes"], [game("seawolf")],
    { firms: ["McKinsey"], wide: true, src: ["solve", "solve2", "mck"], unsure: ["The real game has two more steps: choosing filters and sorting microbes between sites. I've left them out, since reports say most marks come from the final three.", "Scoring. Prep sites say 20% for each of five checks."] });
  add("casemaths", "consulting", "Case maths", "BCG, Bain, McKinsey case interviews", ["10 questions", "10 minutes", "No calculator"],
    [set("Case maths", 10, r => Make.cm(r, 10), { secs: mins(10), stat: "cm", nocalc: true })],
    { firms: ["BCG", "Bain", "McKinsey"], tip: "Round, say what you rounded, and check that the size makes sense.", src: ["casey2", "bain"], unsure: ["The time is my choice. In a live case you'd have about a minute for each."] });
  add("bainmix", "consulting", "Bain style mix", "Bain (Sova or TestGorilla)", ["4 parts", "About 30 minutes", "Numbers, reading, logic and situations", "Calculator allowed"],
    [set("Numbers", 8, (r, w) => Gen.numerical(r, 8, w), { secs: mins(10), stat: "num", calc: true }), set("Reading", 6, passages(VERBAL.kf, 2), { secs: mins(6), stat: "verbal" }), set("Logic", 6, r => Make.matrix(r, 6), { secs: mins(7), stat: "logic" }), set("Situations", 4, sjt(4), { secs: mins(7), stat: "sjt" })],
    { firms: ["Bain"], tip: "Do Bain's own sample questions first. They're linked on the Sources page.", src: ["bain"], unsure: ["The number of questions in each part isn't published. Bain says 30 to 40 minutes in total."] });
  add("pwcmix", "consulting", "PwC style mix", "PwC (SHL)", ["4 parts", "About 50 minutes"],
    [set("Numerical", 10, (r, w) => Gen.numerical(r, 10, w), { secs: mins(14), stat: "num", calc: true }), set("Verbal", 12, passages(VERBAL.shl, 4), { secs: mins(10), stat: "verbal" }), set("Patterns", 10, r => Make.matrix(r, 10), { secs: mins(12), stat: "logic" }), set("Situations", 6, sjt(6), { secs: mins(10), stat: "sjt" })],
    { firms: ["PwC"], tip: "You get 48 hours from the invite. Pick a time when you're fresh and do all four in one go.", src: ["rto4"], unsure: ["PwC confirms four assessments of about 50 minutes. That they're made by SHL comes from candidates."] });
  add("deloitte", "consulting", "Deloitte style mix", "Deloitte, and close to EY's job simulation", ["Situations and data", "Then a 3-question video interview"],
    [set("Situations", 5, sjt(5), { secs: mins(10), stat: "sjt" }), set("Data", 6, (r, w) => Gen.numerical(r, 6, w), { secs: mins(9), stat: "num", calc: true })].concat(talk(3, ["why", "team", "think"])), { firms: ["Deloitte", "EY"], video: true, tip: "Deloitte's own test is mostly untimed, so read carefully. The clock here is only to keep you moving.", src: ["delAu", "scDel", "rto4"], unsure: ["Deloitte Australia says its test is mostly untimed with one timed part, and gives no number of questions. The timing is mine."] });

  /* ---------- games ---------- */
  ["balloon", "digits", "arrows", "stop", "towers", "numberbox", "codes", "shapes", "bubbles", "proof"].forEach(id => {
    const g = Games.list[id], kpmg = id === "bubbles" || id === "proof", opt = ["numberbox", "codes", "shapes"].includes(id);
    add("g-" + id, "games", g.name, g.like, [`About ${g.mins} minute${g.mins > 1 ? "s" : ""}`], [game(id)], { firms: kpmg ? ["KPMG"] : opt ? ["Optiver"] : ["JPMorgan", "Optiver"], src: kpmg ? ["cognify", "rto4"] : opt ? ["tradermaths", "atpOptiver", "qvOptiver"] : ["pym", "ctJpm", "tradermaths"], unsure: kpmg ? ["The Criteria test has a third game, Grid Lock (fitting shapes into a grid), that isn't here."] : opt ? ["Which three or so games you'd get. The set changes."] : ["Whether JPMorgan still uses these. Some 2026 candidates report only a video.", "How the games are scored. Pymetrics doesn't say."] });
  });
  return T;
})();
window.FIRMS = [...new Set(TESTS.flatMap(t => t.firms))].sort();
