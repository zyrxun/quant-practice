/* The planner: what he's getting ready for, when it's due, how well he knows it, how deep to go and how long he has each day.
   It turns that into a list of things to do, spreads them over the days left, ticks them off as he does them,
   and changes the list when the results say so. What to do for each test is in prep-bank.js.
   A plan keeps its list in order. Which day each thing falls on is worked out fresh, so a missed day just moves things along. */
window.Prep = (function () {
  "use strict";
  const { $, esc, icon, today, addDays, fromIso, shortDate, longDate, DAY } = UI, B = PREP;
  const all = () => Store.get("prep").list || [], put = l => { const x = Store.get("prep"); x.list = l.slice(-30); Store.set("prep", x); }, get = id => all().find(p => p.id === +id);
  const change = (id, f) => { const l = all(), p = l.find(x => x.id === +id); if (p) { f(p); put(l); } return p; };
  const plural = (n, w) => `${n} ${n === 1 ? w : w + "s"}`, between = (a, b) => Math.round((fromIso(b) - fromIso(a)) / 864e5);
  const long = m => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`), about = m => { const h = Math.round(m / 30) / 2; return m < 55 ? `${Math.round(m / 5) * 5} min` : h === 1 ? "1 hour" : `${h} hours`; };

  /* ---------- what each choice covers ---------- */
  const firmOf = k => Firms.find(k), testName = id => TESTS.find(t => t.id === id).name;
  function stages(g) {
    if (g.kind) { const k = B.KINDS.find(x => x.id === g.kind); return [k.tests ? "test" : k.video ? "video" : "live"]; }
    const f = firmOf(g.firm); return [!B.NO_TEST.includes(f.name) && "test", f.video && "video", "live"].filter(Boolean);
  }
  /* tests to sit, skills behind them, and the names to show */
  function scope(g) {
    const f = g.firm && firmOf(g.firm), k = g.kind && B.KINDS.find(x => x.id === g.kind), kind = f ? f.kind : k.live, name = f ? f.name : k.name, uniq = l => [...new Set(l)], bank = kind === "Investment banking" || kind === "Buyout and growth funds";
    if (g.stage === "test") { const tests = f ? f.steps.filter(s => !s.off).map(s => s.id) : k.tests, games = tests.filter(t => /^g-/.test(t)); return { f, name, what: f ? B.STAGE_NAME[name] || "online test" : "", tests, games, skills: uniq(tests.flatMap(t => B.TEST[t] || [])) }; }
    if (g.stage === "video") return { f, name, what: f ? "video interview" : "", video: f ? f.video : "other", tests: [], games: [], skills: uniq(["camera", "stories", "whyfirm"].concat(bank ? ["markets", "tech"] : [])) };
    const L = B.LIVE[kind]; return { f, name, what: f ? "interview" : "", tests: L.runs, games: [], skills: L.skills, live: 1, say: L.say, video: f ? f.video : "" };
  }
  const nameOf = g => { const s = scope(g); return s.what ? `${s.name} ${s.what}` : s.name; };
  /* how well he knows a skill, going by his answers so far: 0 new, 1 some, 2 good. -1 if there's nothing to go on. */
  function guess(k) {
    const T = Store.get("stats").types || {}, on = B.SKILLS[k].on; let n = 0, ok = 0;
    Object.entries(T).forEach(([key, x]) => { if (on.some(o => key === o || key.startsWith(o + ":"))) { n += x.n; ok += x.ok; } });
    if (k === "stories" || k === "whyfirm") return Hire.index().list.length > 1 ? 1 : -1; return n < 5 ? -1 : ok / n >= 0.8 ? 2 : ok / n >= 0.5 ? 1 : 0;
  }

  /* ---------- the list of things to do, in order. pri: 1 essential, 2 normal, 3 extra ---------- */
  const minutes = id => Pages.minutes(Runner.testOf(id));
  function build(g, level, know, had) {
    const S = scope(g), out = [], most = B.LEVELS[level].most, who = S.f ? S.name : "the firm";
    const add = (pri, x, s) => { if (x && pri <= most) out.push(Object.assign({}, x, { t: x.t.replace("{firm}", who), pri, s })); };
    const learn = id => { const l = Learn.lesson(id); return { t: `Lesson: ${l.t}`, m: 6, href: "l-" + id, key: "learn:" + id, more: l.sum, ic: "learn" }; };
    const eg = id => { const x = Learn.example(id); return { t: `Example answer: ${x.t}`, m: 5, href: "x-" + id, key: "eg:" + id, more: "A weak one and a strong one, side by side", ic: "quote" }; };
    const learnt = Learn.done(), read = id => learnt[id] && !(had || []).includes(/^x-/.test(id) ? "eg:" + id.slice(2) : "learn:" + id);      /* already read before this plan: less pressing */
    const real = (id, t, more) => ({ act: "start", v: "real:" + id, key: "real:" + id, t, m: minutes(id) + 3, more: more || "Real time limit, answers at the end", ic: "clock" });
    const K = k => (know[k] === undefined ? 0 : know[k]), order = S.skills.slice().sort((a, b) => K(a) - K(b)), each = f => order.forEach(k => f(B.SKILLS[k], K(k), k));
    const own = S.f && OFFICIAL.find(o => o.name.replace("JP Morgan", "JPMorgan") === S.f.name);
    /* first pass: the lesson, then an easy set */
    each((x, n, k) => {
      x.learn.filter(Learn.lesson).forEach((l, i) => add((n === 0 ? 1 : n === 1 ? 2 + (i ? 1 : 0) : 4) + (read(l) ? 1 : 0), learn(l), k));
      add(n === 2 ? 2 : 1, x.sets[0], k);
    });
    if (own) add(1, { t: `${S.f.name}'s own practice`, m: 20, key: "self:own", more: `${own.what}, on its own site`, link: own.links[0][1], ic: "firms" });
    /* second pass, a while later */
    each((x, n, k) => { (x.eg || []).filter(Learn.example).forEach((e, i) => add((i === 0 ? (n === 0 ? 1 : 2) : i < 3 ? 2 : 3) + (read("x-" + e) ? 1 : 0), eg(e), k)); add(n === 0 ? 2 : n === 1 ? 2 : 3, x.sets[1], k); });
    S.games.forEach(id => add(1, B.run(id, `Game: ${testName(id)}`, 6, "Play it twice")));
    /* with the clock on */
    const video = (t, more) => { const p = VIDEO.presets.find(x => x.id === S.video) || VIDEO.presets.find(x => x.id === "other"); return { act: "hire", v: p.id, key: "video:" + p.id, t, m: Math.round(p.n * (p.prep + p.secs) / 60) + 6, more: more || `${p.n} questions, recorded, with the real countdown`, ic: "video" }; };
    const look = { act: "retryall", key: "do:review", t: "Go over what you got wrong", m: 10, more: "Read the working, then answer them again", ic: "review" }, weak = { act: "weak", key: "do:weak", t: "Your weak spots", m: 15, more: "10 questions of the kinds you miss most", ic: "star" };
    const fix = { t: "Watch it back and fix one thing", m: 8, key: "self:fix", more: "Pick the one that cost you most, and answer that question again", ic: "review" };
    const many = S.tests.length > 1, full = S.f && !S.live && many ? { act: "firm", v: "f-" + g.firm, key: "real:f-" + g.firm, t: `Full ${S.name} run`, m: S.tests.reduce((n, t) => n + minutes(t), 0) + 5, more: "Every part in order, with the real time limits", ic: "firms" } : null;
    const timed = S.tests.filter(t => !/^g-/.test(t));
    if (g.stage === "video") { add(1, video("Practice interview")); add(1, fix); each((x, n, k) => x.sets.slice(2).forEach((y, i) => add(i ? 3 : 2, y, k))); add(2, video("Practice interview again", "New questions, same settings")); add(2, Object.assign({}, fix, { t: "Watch it back once more" })); add(3, video("One last practice interview")); }
    else {
      if (full || many) { timed.forEach(id => add(2, real(id, `${testName(id)}, timed`), (B.TEST[id] || [])[0])); if (timed.length) add(2, look); if (full) add(3, Object.assign({}, full, { t: `Full ${S.name} run, first go` })); }
      else timed.forEach(id => { add(1, real(id, `${testName(id)}, timed`), (B.TEST[id] || [])[0]); add(1, look); });
      each((x, n, k) => { const more = x.sets.slice(2); more.forEach((y, i) => add(n === 0 ? (i ? 3 : 2) : 3, y, k)); if (!more.length && n < 2) add(3, Object.assign({}, x.sets[x.sets.length - 1], { t: `${x.sets[x.sets.length - 1].t}, new questions` }), k); });
      if (many && !S.live) timed.forEach(id => add(3, real(id, `${testName(id)}, timed again`, "New questions, real time limit"), (B.TEST[id] || [])[0]));
      if (S.live) { if (S.video) add(2, video("Practise out loud on camera", "Recorded, so you can hear yourself")); add(1, { t: "One practice interview with a person", m: 40, key: "self:mock", more: "A friend, a mentor or your university's careers team. Ask them to interrupt.", ic: "talk" }); }
      if (timed.length || full) { add(2, weak); if (full) { add(1, full); add(1, look); } else if (timed.length === 1) { add(2, real(timed[0], `${testName(timed[0])}, timed again`, "New questions, real time limit"), (B.TEST[timed[0]] || [])[0]); add(3, look); add(3, real(timed[0], `${testName(timed[0])}, one last time`)); } }
    }
    add(1, Object.assign({ last: 1, ic: "check" }, B.EVE[g.stage]));
    return out.map((t, i) => Object.assign(t, { id: "a" + i }));
  }
  const total = l => l.reduce((n, t) => n + t.m, 0);

  /* ---------- the days ---------- */
  const lastDay = due => (due > today() ? addDays(due, -1) : due);
  /* days he can use, from a given day to the day before it's due */
  function days(due, off, from) { const l = []; for (let d = from || today(), end = lastDay(due), i = 0; d <= end && i < 200; d = addDays(d, 1), i++) if (!off.includes(fromIso(d).getDay())) l.push(d); return l; }
  /* put the list on the days: evenly, in order, not more than the minutes he gave unless one thing is longer than that */
  function spread(tasks, ds, mins) {
    const out = {}, plain = tasks.filter(t => !t.last), last = tasks.filter(t => t.last); if (!ds.length) return out; ds.forEach(d => { out[d] = []; });
    const end = ds[ds.length - 1]; let use = ds.length > 2 && last.length ? ds.slice(0, -1) : ds; const sum = total(plain), want = Math.max(1, Math.ceil(sum / Math.max(mins * 0.75, 15)));
    if (want < use.length) { const n = use.length; use = Array.from({ length: want }, (_, i) => use[want === 1 ? n - 1 : Math.round(i * (n - 1) / (want - 1))]); if (want === 1) use = [ds[0]]; }
    /* the smallest daily limit that still gets everything in. A long test may go over it, on a day of its own. */
    const fill = cap => { const l = [[]]; plain.forEach(t => { const d = l[l.length - 1]; if (d.length && total(d) + t.m > cap) l.push([t]); else d.push(t); }); return l; };
    let cap = 10; while (fill(cap).length > use.length) cap += 1; fill(cap).forEach((l, i) => out[use[i]].push(...l));
    last.forEach(t => out[end].push(t)); return out;
  }
  const todo = p => p.tasks.filter(t => !t.done && !t.skip);
  /* today's list is fixed once a day, so finishing one thing doesn't pull in the next */
  function roll(p) {
    const now = today(); if (p.day && p.day.date === now) return p; const due = p.due < now ? now : p.due, ds = days(due, p.off), on = spread(todo(p), ds.length ? ds : [now], p.mins)[now] || [];
    return change(p.id, x => { x.day = { date: now, ids: on.map(t => t.id) }; if (x.note && x.note.date !== now) delete x.note; });
  }
  const now = p => { p = roll(p); return p.tasks.filter(t => p.day.ids.includes(t.id) && !t.skip); };
  function ahead(p) { const rest = todo(p).filter(t => !p.day.ids.includes(t.id)), from = addDays(today(), 1), ds = p.due > from ? days(p.due, p.off, from) : []; return { by: ds.length ? spread(rest, ds, p.mins) : {}, rest, ds }; }
  const active = () => all().filter(p => p.due >= today() && !p.over).sort((a, b) => a.due.localeCompare(b.due));
  const slots = l => (l.length > 2 ? l.length - 1 : l.length), room = (due, off, mins, from) => slots(days(due, off, from)) * mins;      /* the last day is only for getting set up */
  /* leave out extras, least useful first, until it fits */
  function trim(tasks, space) { const l = tasks.slice(), gone = []; while (total(l.filter(t => !t.done && !t.skip)) > space) { const c = l.filter(t => t.pri > 1 && !t.done && !t.skip).sort((a, b) => b.pri - a.pri || l.indexOf(b) - l.indexOf(a))[0]; if (!c) break; gone.push(c); l.splice(l.indexOf(c), 1); } return { l, gone }; }

  /* ---------- ticking things off, and changing the plan to suit ---------- */
  /* keys: what was just finished, most exact first. info: pct and the number of questions, if it was scored. */
  function saw(keys, info) {
    keys = [].concat(keys); const l = all(); let hit = false;
    l.forEach(p => {
      if (p.over || p.due < addDays(today(), -1)) return; const ids = (p.day || { ids: [] }).ids, open = todo(p), order = open.filter(t => ids.includes(t.id)).concat(open.filter(t => !ids.includes(t.id))), t = order.find(x => keys.includes(x.key)); if (!t) return;
      t.done = { at: Date.now(), pct: info && info.pct }; hit = true; if (!ids.includes(t.id) && p.day) p.day.ids.push(t.id); if (t.s && info && info.pct !== undefined && info.n >= 4) adapt(p, t, info);
    });
    if (hit) put(l);
  }
  function adapt(p, t, info) {
    const sk = B.SKILLS[t.s]; if (!sk) return; const later = todo(p).filter(x => x.s === t.s && /^(only|do):/.test(x.key || "") && x.id !== t.id);
    if (info.pct < 60 && p.tasks.filter(x => x.s === t.s && x.extra).length < 2) {
      const again = sk.sets.find(x => x.key === t.key) || sk.sets[0]; if (!again || !again.act) return; const open = todo(p), at = p.tasks.indexOf(open.filter(x => !((p.day || {}).ids || []).includes(x.id))[1] || open.find(x => x.last) || p.tasks[p.tasks.length - 1]);
      p.n = (p.n || 0) + 1; p.tasks.splice(Math.max(0, at), 0, Object.assign({}, again, { id: "x" + p.n, t: `Another go: ${again.t[0].toLowerCase() === again.t[0] || /^(\d|“|M&A|DCF|SQL|Bayes)/.test(again.t) ? again.t : again.t[0].toLowerCase() + again.t.slice(1)}`, pri: 2, s: t.s, extra: 1 }));
      p.note = { date: today(), text: `You got ${info.pct}% on ${sk.n === "M&A" || sk.n === "SQL" ? sk.n : sk.n.toLowerCase()}, so I've added another go at it in a day or two.` };
    } else if (info.pct >= 90 && later.length > 0 && later[0].pri > 1) { later[0].skip = 1; p.note = { date: today(), text: `You got ${info.pct}%, so I've taken out one of the later sets on ${sk.n === "M&A" || sk.n === "SQL" ? sk.n : sk.n.toLowerCase()}.` }; }
  }
  /* after a test, set, game or answer */
  function finished(r, e) {
    const k = [], o = (r.opt && r.opt.only) || "", types = Array.isArray(o) ? o.join(",") : o;
    if (r.test === "weak" && types) k.push("only:" + types); else if (r.test === "review" || r.test === "retry") k.push("do:review"); else if (r.test === "weak") k.push("do:weak");
    else { if (r.test === "b-talk") k.push("talk:" + (types || (TALK.find(q => q.id === (r.parts[0] || {}).id) || {}).t)); if (r.mode === "real") k.push("real:" + r.test); k.push("do:" + r.test); }
    saw(k, { pct: e.pct, n: e.n || 0 });
    if (r.mode === "real" && r.test.startsWith("f-")) [...new Set(r.parts.map(p => p.from))].forEach(id => saw(["real:" + id], {}));
  }

  /* ---------- setting one up: one question on each screen ---------- */
  const blank = () => ({ step: "goal", goal: {}, due: "", time: "", know: {}, level: "normal", mins: 0, off: [0], edit: 0 }); let W = blank();
  const steps = () => ["goal"].concat(W.goal.firm && stages(W.goal).length > 1 ? ["stage"] : [], "due", "know", "level", "time");
  const lengths = () => { const o = {}; Object.keys(B.LEVELS).forEach(k => { o[k] = total(build(W.goal, k, W.know)); }); return o; };
  const MINS = [20, 30, 45, 60, 90, 120];
  function suggest() { const n = Math.max(1, slots(days(W.due, W.off))), len = lengths(); return ["full", "normal", "quick"].find(k => len[k] / n <= 50) || "quick"; }
  const need = () => { const n = slots(days(W.due, W.off)) || 1, t = lengths()[W.level] / n; return MINS.find(m => m >= t) || 0; };
  const ask = (mood, h, sub, prop) => `<div class="ask1">${Pebble.draw(mood, prop ? { prop } : {})}<div class="talkb"><h2>${h}</h2>${sub ? `<p>${sub}</p>` : ""}</div></div>`;
  const nextBtn = (ok, t) => `<p class="row starts wnav"><button data-act="wback">Back</button><button class="go" data-act="wnext" ${ok ? "" : "disabled"} data-focus>${t || "Continue"}</button></p>`;
  const SCREEN = {
    goal: () => `${ask("happy", "What are you getting ready for?", "Tell me the date and how much time you've got, and I'll plan the rest.", "cap")}
      <h3>A firm</h3><ul class="picks">${Firms.LIST.filter(f => !/^(Private equity|Data analyst)$/.test(f.name)).concat(Firms.LIST.filter(f => /^(Private equity|Data analyst)$/.test(f.name))).map(f => `<li><button data-act="wfirm" data-v="${Firms.slug(f.name)}" aria-pressed="${W.goal.firm === Firms.slug(f.name)}">${Pages.badge(f.name)}<span>${esc(f.name)}</span></button></li>`).join("")}</ul>
      <h3>Or one kind of test</h3><ul class="picks">${B.KINDS.map(k => `<li class="k-${k.k}"><button data-act="wkind" data-v="${k.id}" aria-pressed="${W.goal.kind === k.id}"><i class="mono-b">${icon(k.ic)}</i><span>${k.name}</span></button></li>`).join("")}</ul>`,
    stage: () => { const f = firmOf(W.goal.firm), hv = f.video && VIDEO.presets.find(p => p.id === f.video), T = { test: ["tests", B.STAGE_NAME[f.name] ? B.STAGE_NAME[f.name] : "Online test", scope({ firm: W.goal.firm, stage: "test" }).tests.map(testName).slice(0, 4).join(", ")], video: ["video", "Video interview", hv ? `${hv.n} recorded questions, nobody on the other side` : ""], live: ["talk", "Live interview", B.LIVE[f.kind].say] };
      return `${ask("open", `Which part of ${esc(f.name)}?`, "")}<ul class="bigpicks">${stages(W.goal).map(s => `<li><button data-act="wstage" data-v="${s}" aria-pressed="${W.goal.stage === s}"><i class="badge2">${icon(T[s][0])}</i><span><b>${T[s][1]}</b><small>${esc(T[s][2])}</small></span></button></li>`).join("")}</ul>${W.goal.stage ? nextBtn(1) : `<p class="row starts wnav"><button data-act="wback">Back</button></p>`}`; },
    due() {
      const t = today(), live = W.goal.stage === "live", q = [["In 2 days", 2], ["In 5 days", 5], ["In a week", 7], ["In 2 weeks", 14], ["In a month", 30]], n = W.due ? between(t, W.due) : 0;
      return `${ask("open", live ? "When is it?" : "When is it due?", live ? "I'll have you ready the day before." : "Invites often give you a few days from when the email came. I'll have you ready a day early, so you're not rushing.")}
      <section class="card"><p class="two-in"><label class="sel-box">Date<input type="date" data-w="due" min="${t}" max="${addDays(t, 180)}" value="${W.due}"></label><label class="sel-box">Time, if you know it<input type="time" data-w="time" value="${W.time}"></label></p><p class="chips">${q.map(([s, d]) => `<button class="chip ${n === d ? "on" : ""}" data-act="wdue" data-v="${d}">${s}</button>`).join("")}<button class="chip ${W.nodate ? "on" : ""}" data-act="wdue" data-v="21n">No date yet</button></p>
      <p class="tell" id="wsay">${W.nodate ? "I'll plan for three weeks from now. Change it when the invite comes." : W.due ? `${longDate(W.due)}, ${n ? plural(n, "day") + " away" : "today"}.` : "&nbsp;"}</p></section>${nextBtn(W.due)}`;
    },
    know() {
      const l = scope(W.goal).skills, any = l.some(k => guess(k) >= 0); return `${ask("think", "How well do you know each part?", any ? "I've filled some in from your results. Change anything that's off." : "A rough guess is fine. The plan changes as you go.", "glasses")}
      <section class="card"><div class="know all"><b>All of them</b>${seg("all", l.every(k => W.know[k] === W.know[l[0]]) ? W.know[l[0]] : -1)}</div>${l.map(k => `<div class="know"><b>${esc(B.SKILLS[k].n)}</b>${seg(k, W.know[k])}</div>`).join("")}</section>${nextBtn(1)}`;
    },
    level() {
      const len = lengths(), best = suggest(), n = slots(days(W.due, W.off)); return `${ask("open", "How deep do you want to go?", `You've got ${plural(Math.max(1, days(W.due, W.off).length), "day")} to use${n > 1 ? ", counting today" : ""}.`)}
      <ul class="bigpicks three">${Object.entries(B.LEVELS).map(([k, x]) => `<li><button data-act="wlevel" data-v="${k}" aria-pressed="${W.level === k}">${k === best ? `<em class="rec">Good fit</em>` : ""}<b>${x.n}</b><strong>${about(len[k])}</strong><small>${x.say}</small><small class="per">${n ? `About ${Math.max(5, Math.round(len[k] / n / 5) * 5)} min a day` : ""}</small></button></li>`).join("")}</ul>${nextBtn(1)}`;
    },
    time() {
      const len = lengths()[W.level], ds = days(W.due, W.off), best = need(), D = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], have = slots(ds) * W.mins, cut = trim(build(W.goal, W.level, W.know), have), left = total(cut.l), over = left > have * 1.05;
      const say = !ds.length ? "Those days off leave no days to practise. Give me at least one." : over ? `The essentials take ${about(left)}, and this gives you ${about(have)}. I'll still plan it, but some days will run over.` : cut.gone.length ? `Everything would take ${about(len)}. This gives you ${about(have)}, so I'll keep what matters most and leave out ${plural(cut.gone.length, "extra")}.` : `Everything fits: ${about(len)} over ${plural(ds.length, "day")}.${have > len * 1.6 ? " Some days will be free." : ""}`;
      return `${ask(over ? "think" : "happy", "How long can you give it each day?", "")}
      <section class="card"><p class="chips mins">${MINS.map(m => `<button class="chip ${W.mins === m ? "on" : ""}" data-act="wmins" data-v="${m}" aria-pressed="${W.mins === m}">${m < 60 ? `${m} min` : m === 60 ? "1 hour" : m === 90 ? "1½ hours" : "2 hours"}${m === best ? " <small>fits it all</small>" : ""}</button>`).join("")}</p>
      <h3>Days off</h3><p class="chips dayoff">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button class="chip ${W.off.includes(d) ? "on" : ""}" data-act="woff" data-v="${d}" aria-pressed="${W.off.includes(d)}">${D[d]}</button>`).join("")}</p><p class="hint" role="status">${say}</p></section>${nextBtn(ds.length && W.mins, W.edit ? "Update my plan" : "Make my plan")}`;
    }
  };
  const seg = (k, v) => `<span class="seg" role="group" aria-label="${k === "all" ? "All of them" : esc(B.SKILLS[k].n)}">${B.KNOW.map(([t], i) => `<button data-act="wknow" data-v="${k}:${i}" aria-pressed="${v === i}">${t}</button>`).join("")}</span>`;
  function Wizard() {
    if (W.step !== "goal" && !(W.goal.firm || W.goal.kind)) W.step = "goal"; const l = steps(), i = Math.max(0, l.indexOf(W.step)), n = W.goal.firm || W.goal.kind ? l.length : 6;
    return `<header class="wtop"><h1 class="sr">Make a plan</h1><div class="prog" role="progressbar" aria-label="Step ${i + 1} of ${n}" aria-valuenow="${i + 1}" aria-valuemin="1" aria-valuemax="${n}"><i style="width:${(i + 0.5) / n * 100}%"></i></div><a class="btn quietlink" href="#prep" aria-label="Close">${icon("cross")}</a></header><div class="wiz">${SCREEN[W.step]()}</div>`;
  }
  function start(goal) { W = blank(); if (goal && goal.firm) { W.goal = { firm: goal.firm }; W.step = "stage"; if (goal.stage) { W.goal.stage = goal.stage; W.step = "due"; settle(); } } }
  /* once we know what it is, guess the rest */
  function settle() { scope(W.goal).skills.forEach(k => { if (W.know[k] === undefined) W.know[k] = Math.max(0, guess(k)); }); }
  function step(d) { const l = steps(), i = l.indexOf(W.step) + d; if (i < 0) return R.go("prep"); if (i >= l.length) return finish(); W.step = l[i]; if (W.step === "level" && !W.edit && !W.picked) W.level = suggest(); if (W.step === "time" && (!W.mins || !W.touched)) W.mins = need() || 120; R.go("prep-new"); }      /* the first step can also show on #prep, which starts over each time it's drawn */
  function finish() {
    const list = all(), x = Store.get("prep"), old = W.edit && list.find(p => p.id === W.edit), had = old ? old.tasks.filter(t => t.done) : [], fresh = build(W.goal, W.level, W.know, had.map(t => t.key)), kept = [];
    had.forEach(o => { const t = fresh.find(y => !y.done && y.key === o.key && y.t === o.t) || fresh.find(y => !y.done && y.key === o.key); if (t) t.done = o.done; else kept.push(Object.assign({}, o, { id: "d" + kept.length })); });
    const { l, gone } = trim(kept.concat(fresh), room(W.due, W.off, W.mins));
    const p = { id: old ? old.id : (x.n || 0) + 1, goal: W.goal, due: W.due, time: W.time, nodate: W.nodate ? 1 : 0, know: W.know, level: W.level, mins: W.mins, off: W.off, tasks: l, left: gone.length, made: old ? old.made : today() };
    x.n = Math.max(x.n || 0, p.id); x.list = list.filter(y => y.id !== p.id).concat(p).slice(-30); Store.set("prep", x); W = blank(); R.go("prep-" + p.id);
  }

  /* ---------- showing a plan ---------- */
  const ICON = t => t.ic || (t.act === "speed" ? "bolt" : t.act === "talkone" ? "talk" : t.act === "hire" ? "video" : !t.act && !t.href ? "learn" : (B.SKILLS[t.s] ? { trading: "prob", analytics: "seq", pe: "code", aptitude: "num", banking: "banking", consulting: "case", drills: "maths" }[B.SKILLS[t.s].k] : "tests"));
  const skill = { sql: "analytics", excel: "num", stats: "results", charts: "results", py: "code", lbo: "pe", memo: "pe", shapes: "aptitude", reading: "learn", market: "trading", casemaths: "maths", sjt: "sjt", games: "games" }, iconOf = t => t.ic || (t.act === "start" || t.act === "only-topic" ? skill[t.s] || (/^g-|:g-/.test(t.v) ? "games" : ICON(t)) : ICON(t));
  const colour = t => (B.SKILLS[t.s] || {}).k || (/^real:/.test(t.key) ? "banking" : t.last ? "consulting" : "games"), BEND = [0, 1, 2, 1];
  /* what pressing it does: start it, open it, or (his own jobs) tick it */
  const press = (p, t) => `data-act="ptask" data-v="${p.id}:${t.id}"`, verb = t => (t.act || t.href || t.link ? "Start" : "Tick it off");
  const dueText = p => { const n = between(today(), p.due); return p.due < today() ? "Finished" : n === 0 ? "Today" : n === 1 ? "Tomorrow" : `${n} days to go`; };
  const clock = p => (p.time ? `, ${new Date("2026-01-01T" + p.time).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : "");
  function path(p) {
    const l = now(p), next = l.find(t => !t.done), n = l.length, y = i => i * 100 / n, x = i => BEND[i % 4] * 50; let d = "M0 0"; for (let i = 0; i < n; i++) d += `C${x(i)} ${y(i + .5)} ${x(i + 1)} ${y(i + .5)} ${x(i + 1)} ${y(i + 1)}`;
    if (!n) return ""; const all = !next;
    return `<ol class="blocks path"><svg class="trail" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/><path class="flow" d="${d}"/></svg>${l.map((t, i) => `<li class="${t.done ? "did" : t === next ? "next" : "wait"} k-${colour(t)}" style="--at:${BEND[i % 4]}"><button ${press(p, t)}><i class="node">${icon(iconOf(t))}${t === next ? Pebble.head("open", "perch") : ""}${t.done ? `<span class="tickb">${icon("check")}</span>` : ""}</i><span><b>${esc(t.t)}</b><small>${esc(t.more || "")}</small><em>${t.done ? (t.done.pct === undefined || t.done.pct === null ? "Done" : `${t.done.pct}%`) : t === next || verb(t) !== "Start" ? `${verb(t)}, ${t.m} min` : `${t.m} min`}</em></span></button></li>`).join("")}<li class="last ${all ? "" : "shake"}" style="--at:${BEND[n % 4]}"><div>${Pebble.shore(all)}<span><b>${all ? "You made it across!" : "The other side"}</b><small>${all ? "That's today done." : `Finish ${l.filter(t => !t.done).length === 1 ? "this one" : "these"} to get across.`}</small></span></div></li></ol>`;
  }
  const mark = p => (p.goal.firm ? Pages.badge(firmOf(p.goal.firm).name) : (k => `<i class="mono-b k-${k.k}" aria-hidden="true">${icon(k.ic)}</i>`)(B.KINDS.find(k => k.id === p.goal.kind)));
  const share = p => { const l = p.tasks.filter(t => !t.skip), d = l.filter(t => t.done); return { of: l.length, n: d.length, m: total(l) - total(d) }; };
  function List() {
    const l = active(), past = all().filter(p => !l.some(x => x.id === p.id)).reverse(), row = p => { const s = share(p); return `<li><a href="#prep-${p.id}"><div class="withic">${mark(p)}<span><b>${esc(nameOf(p.goal))}</b><small>${p.nodate ? "No date yet" : shortDate(p.due) + clock(p)}</small></span></div><span class="facts"><i class="meter"><b style="width:${s.n / s.of * 100}%"></b></i></span><em>${dueText(p)}</em>${icon("right")}</a></li>`; };
    if (!l.length && !past.length) { if (W.step !== "goal") W = blank(); return Wizard(); }
    const todayAll = l.map(p => [p, now(p).filter(t => !t.done)]), m = todayAll.reduce((n, [, x]) => n + total(x), 0), first = todayAll.find(([, x]) => x.length);
    return `${Pebble.band("prep", "Test planner", "Each one works back from its date, and changes with your results.")}
    ${Pages.lookout(l.length ? (m ? `<p class="mode">Today</p><h2>${esc(first[1][0].t)}</h2><p>${plural(todayAll.reduce((n, [, x]) => n + x.length, 0), "thing")} left, about ${long(m)}. This one's for ${esc(nameOf(first[0].goal))}.</p><p class="row"><button class="go" ${press(first[0], first[1][0])}>${verb(first[1][0])}</button><button data-act="wnew">New plan</button></p>` : `<p class="mode">Today</p><h2>Nothing left for today</h2><p>Rest is part of the plan too.</p><p class="row"><button class="go" data-act="wnew">New plan</button></p>`) : `<h2>Got another one coming up?</h2><p>Tell me what it is and when, and I'll plan it.</p><p class="row"><button class="go" data-act="wnew">New plan</button></p>`, m ? "open" : "happy", m ? {} : { up: 1 })}
    ${l.length ? `<section class="card tests"><h2>Coming up</h2><ul class="lines plans">${l.map(row).join("")}</ul></section>` : ""}${past.length ? `<section class="card tests"><h2>Finished</h2><ul class="lines plans">${past.map(row).join("")}</ul></section>` : ""}`;
  }
  let whole = 0, sure = 0;
  function One(id) {
    let p = get(id); if (!p) return Pages.Missing(); const over = p.due < today() || p.over; if (!over) p = roll(p); const s = share(p), S = scope(p.goal), l = over ? [] : now(p), next = l.find(t => !t.done), a = over ? null : ahead(p), n = between(today(), p.due), name = esc(nameOf(p.goal));
    const rest = a ? total(a.rest) : 0, space = a ? slots(a.ds) * p.mins : 0, late = a && rest > space * 1.15 && (a.ds.length > 0 || rest > 15), want = a && a.ds.length ? MINS.find(m => m >= rest / slots(a.ds)) : 0, extras = a ? a.rest.filter(t => t.pri > 1).length : 0;
    const hero = over ? Pages.lookout(`<h2>${p.over ? "This plan is finished" : "How did it go?"}</h2><p>You did ${s.n} of ${s.of} things. ${p.over ? "" : "Your scores are all kept in Results."}</p><p class="row"><button class="go" data-act="wnew">Plan the next one</button></p>`, "happy", { up: 1 })
      : next ? Pages.lookout(`<p class="mode">${n === 0 ? "It's today" : dueText(p)}</p><h2>${esc(next.t)}</h2><p>${l.filter(t => !t.done).length > 1 ? `First of ${plural(l.filter(t => !t.done).length, "thing")} today, about ${long(total(l.filter(t => !t.done)))} in all.` : `The last thing for today, about ${next.m} minutes.`}</p><p class="row"><button class="go" ${press(p, next)} data-focus>${verb(next)} <kbd>Enter</kbd></button></p>`, "open")
      : Pages.lookout(`<p class="mode">${dueText(p)}</p><h2>${l.length ? "That's today done" : p.off.includes(fromIso(today()).getDay()) ? "Today is a day off" : "Nothing planned for today"}</h2><p>${a.rest.length ? "You can stop here, or take the next thing from the list." : "You've finished the whole plan. Get some rest before the real one."}</p>${a.rest.length ? `<p class="row"><button data-act="ppull" data-v="${p.id}">Do one more thing</button></p>` : ""}`, l.length ? "happy" : "sleep", l.length ? { up: 1 } : { prop: "zzz" });
    const list = a ? Object.entries(a.by).filter(([, x]) => x.length) : [], shown = whole ? list : list.slice(0, 6);
    return `${Pages.crumbs([["Test planner", "prep"], [nameOf(p.goal)]])}<header class="page"><h1 class="withic">${mark(p)}${name}</h1><p class="lead">${p.nodate ? "No date yet, so this aims for " + longDate(p.due) : `${p.goal.stage === "live" ? "On" : "Due"} ${longDate(p.due)}${clock(p)}`}. ${B.LEVELS[p.level].n} prep, up to ${long(p.mins)} a day.</p></header>${hero}
    ${p.note && p.note.date === today() ? `<p class="hint"><b>Changed today</b> ${esc(p.note.text)}</p>` : ""}
    ${late ? `<section class="card latebox"><h2>You're a bit behind</h2><p>There's ${about(rest)} left, and ${a.ds.length ? `${about(space)} to do it in` : "no more days before it's due"}.</p><p class="row">${want && want > p.mins ? `<button class="go" data-act="pmore" data-v="${p.id}:${want}">Do ${long(want)} a day</button>` : ""}${extras ? `<button data-act="ptrim" data-v="${p.id}">Drop the extras</button>` : ""}</p></section>` : ""}
    <div class="home"><div class="stack">${l.length ? `<section class="card today"><div class="top"><div><h2>Today</h2><p>${plural(l.length, "thing")}, about ${long(total(l))}</p></div>${UI.ring(l.filter(t => t.done).length, l.length, "Done today")}</div>${path(p)}</section>` : ""}
    ${list.length || a ? `<section class="card"><h2>Day by day</h2><ol class="dayby">${shown.map(([d, x]) => `<li><div><b>${d === addDays(today(), 1) ? "Tomorrow" : shortDate(d)}</b><small>${long(total(x))}</small></div><ul>${x.map(t => `<li class="k-${colour(t)}"><i class="dot"></i>${esc(t.t)}<small>${t.m} min</small></li>`).join("")}</ul></li>`).join("")}${whole || list.length <= 6 ? `<li class="big"><div><b>${n ? shortDate(p.due) : "Today"}</b>${p.time ? `<small>${clock(p).slice(2)}</small>` : ""}</div><ul><li><i class="dot"></i>${p.goal.stage === "live" ? "The interview" : p.goal.stage === "video" ? "Record it for real. Don't leave it to the last hour." : "Sit the real one. Don't leave it to the last hour."}</li></ul></li>` : ""}</ol>${list.length > 6 ? `<p class="row"><button data-act="pwhole">${whole ? "Show less" : `Show all ${list.length} days`}</button></p>` : ""}</section>` : ""}</div>
    <div class="stack"><section class="card"><h2>So far</h2><p>${s.n} of ${plural(s.of, "thing")} done${over ? "" : `, about ${s.m ? about(s.m) : "nothing"} left`}.</p><i class="meter"><b style="width:${s.n / s.of * 100}%"></b></i>${p.left ? `<p class="tell">${plural(p.left, "extra")} left out to fit your time.</p>` : ""}</section>
    <section class="card"><h2>By topic</h2><ul class="skills">${S.skills.map(k => { const x = p.tasks.filter(t => t.s === k && !t.skip), d = x.filter(t => t.done), sc = d.filter(t => t.done.pct !== undefined && t.done.pct !== null).pop(); return x.length ? `<li class="k-${B.SKILLS[k].k}"><span>${esc(B.SKILLS[k].n)}<small>${sc ? `Last set ${sc.done.pct}%` : B.KNOW[p.know[k] || 0][0]}</small></span><i class="meter"><b style="width:${d.length / x.length * 100}%"></b></i><em>${d.length}/${x.length}</em></li>` : ""; }).join("")}</ul></section>
    <section class="card"><h2>Need to change it?</h2><p>A new date, more or less time, or a different level. What you've done stays done.</p><p class="row"><button data-act="pedit" data-v="${p.id}">Change the plan</button><button class="quiet" data-act="${sure === p.id ? "pgone" : "psure"}" data-v="${p.id}">${sure === p.id ? "Yes, delete it" : "Delete it"}</button></p></section></div></div>`;
  }

  /* ---------- what Home shows ---------- */
  function home() { const l = active(); for (const p of l) { const x = now(p); if (x.length) { const next = x.find(t => !t.done); return { p: roll(p), l: x, next, name: nameOf(p.goal), due: dueText(p), left: x.filter(t => !t.done) }; } } return null; }
  const goHero = h => ({ kind: `${esc(h.name)}, ${h.due.toLowerCase()}`, h: esc(h.next.t), t: `${h.left.length > 1 ? `First of ${h.left.length} things today, about ${long(total(h.left))} in all.` : `The last thing for today, about ${h.next.m} minutes.`}`, b: `<button class="go" ${press(h.p, h.next)}>${verb(h.next)} <kbd>Enter</kbd></button>` });

  /* the next thing on today's list, for the end of a lesson or a set */
  function onward() { const h = home(); return h ? `<button class="card banner onward" ${h.next ? press(h.p, h.next) : `data-act="pshow" data-v="${h.p.id}"`}>${icon("prep")}<span><b>${h.next ? `Next in your plan: ${esc(h.next.t)}` : "That's today's plan done"}</b><small>${esc(h.name)}${h.next ? `, ${h.next.m} min` : ""}</small></span>${icon("right")}</button>` : ""; }

  /* ---------- clicks ---------- */
  const R = { go: () => {}, show: () => {}, start: () => {} };
  const act = {
    wnew() { start(); R.go("prep-new"); }, planfor(v) { const [f, s] = v.split(":"); start({ firm: f, stage: s }); if (stages({ firm: f }).length === 1) { W.goal.stage = "live"; W.step = "due"; settle(); } R.go("prep-new"); },
    wfirm(v) { if (W.goal.firm !== v) { W.goal = { firm: v }; W.know = {}; } const s = stages(W.goal); if (s.length === 1) W.goal.stage = s[0]; settleIf(); step(1); }, wkind(v) { W.goal = { kind: v }; W.goal.stage = stages(W.goal)[0]; W.know = {}; settle(); step(1); },
    wstage(v) { if (W.goal.stage !== v) { W.goal.stage = v; W.know = {}; } settle(); step(1); }, wback: () => step(-1), wnext: () => step(1),
    wdue(v) { W.nodate = /n$/.test(v); W.due = addDays(today(), parseInt(v, 10)); R.show(); }, wknow(v) { const [k, n] = v.split(":"); (k === "all" ? scope(W.goal).skills : [k]).forEach(x => { W.know[x] = +n; }); R.show(); },
    wlevel(v) { W.level = v; W.picked = 1; R.show(); }, wmins(v) { W.mins = +v; W.touched = 1; R.show(); }, woff(v) { const d = +v; W.off = W.off.includes(d) ? W.off.filter(x => x !== d) : W.off.concat(d); R.show(); },
    ptask(v) { const [id, k] = v.split(":"), p = get(id), t = p && p.tasks.find(x => x.id === k); if (!t) return; if (t.href) return R.go(t.href); if (t.link) visit(t.link); if (t.act && !(t.key === "do:review" && !Study.waiting().length)) return R.start(t.act, t.v); change(id, x => { const y = x.tasks.find(z => z.id === k); if (y.done) delete y.done; else y.done = { at: Date.now() }; }); R.show(); if (!t.done && now(get(id)).every(x => x.done)) Pebble.party(); },
    ppull(v) { const p = get(v), t = todo(p).find(x => !p.day.ids.includes(x.id)); if (t) change(v, x => { x.day.ids.push(t.id); }); R.show(); }, pmore(v) { const [id, m] = v.split(":"); change(id, p => { p.mins = +m; delete p.day; }); R.show(1); },
    ptrim(v) { change(v, p => { const { l, gone } = trim(p.tasks, room(p.due, p.off, p.mins)); p.tasks = l; p.left = (p.left || 0) + gone.length; delete p.day; }); R.show(1); }, pwhole() { whole = whole ? 0 : 1; R.show(); },
    pedit(v) { const p = get(v); W = { step: "due", goal: p.goal, due: p.due < today() ? "" : p.due, time: p.time || "", nodate: p.nodate, know: Object.assign({}, p.know), level: p.level, mins: p.mins, off: p.off.slice(), edit: p.id, picked: 1, touched: 1 }; R.go("prep-new"); },
    pshow: v => R.go("prep-" + v), psure(v) { sure = +v; R.show(); }, pgone(v) { put(all().filter(p => p.id !== +v)); sure = 0; R.go("prep"); }
  };
  const settleIf = () => { if (W.goal.stage) settle(); };
  const visit = u => { const a = document.createElement("a"); a.href = u; a.target = "_blank"; a.rel = "noopener"; document.body.append(a); a.click(); a.remove(); };
  function input(t) { if (!t.dataset.w) return false; W[t.dataset.w] = t.value; if (t.dataset.w === "due") { W.nodate = 0; if (t.value && t.value < today()) W.due = ""; const b = document.querySelector('[data-act="wnext"]'); if (b) b.disabled = !W.due; $("wsay").textContent = W.due ? `${longDate(W.due)}, ${between(today(), W.due) ? plural(between(today(), W.due), "day") + " away" : "today"}.` : t.value ? "That date has passed." : ""; document.querySelectorAll('[data-act="wdue"]').forEach(x => x.classList.remove("on")); } return true; }
  const Page = r => (r === "prep" ? List() : r === "prep-new" ? Wizard() : One(r.slice(5)));
  return Object.assign(R, { Page, act, input, saw, finished, home, goHero, onward, path, active, nameOf, build, spread, trim, days, total, long, scope, stages, get: id => get(id) });
})();
