/* Live races: two or more people start the same questions at the same moment and see how far along the others are.
   It needs an online database (Firebase), because the players' progress has to pass from one to the other. js/race-config.js says which one.
   A race is a "room" with a code that can't be guessed. The room holds the set (the same text as a challenge link), when it starts,
   and for each player a nickname, how many they've done, and the score at the end. firebase/rules.json is what keeps it safe:
   you can only read a room if you know its code, and only write your own line in it.
   The files in firebase/ load only when someone opens a race. Nothing here runs inside Claude, where pages can't connect to other sites. */
window.Race = (function () {
  "use strict";
  const { $, esc, icon, clockText } = UI, C = window.RACE && window.RACE.databaseURL ? window.RACE : null, D = { show: () => {}, on: !!C && !window.claude, away: !!C && !!window.claude };
  const ABC = "abcdefghjkmnpqrstuvwxyz23456789", DAY = 864e5, WAIT = 5000, CODE = /^[a-z2-9]{8}$/;
  let net = null, opening = null, gap = 0, up = true, room = null, sent = -1, sure = 0, making = 0;
  /* the games for a whole group, which look after themselves: Avalanche and Drill Sergeant */
  const group = d => (d && d.f ? Fall : d && d.o ? Sarge : null);
  const now = () => Date.now() + gap, most = () => (room && room.d && room.d.c && !group(room.d) ? 2 : 8);

  /* ---------- the connection ---------- */
  function connect() {
    if (net) return Promise.resolve(net); if (opening) return opening; const at = n => new URL(`firebase/${n}.js`, document.baseURI).href;
    opening = (async () => {
      const [A, U, B] = await Promise.all(["firebase-app", "firebase-auth", "firebase-database"].map(n => import(at(n)))), app = A.initializeApp(C), auth = U.initializeAuth(app, { persistence: U.browserSessionPersistence }), db = B.getDatabase(app);
      if (C.practice) { U.connectAuthEmulator(auth, C.practice.auth, { disableWarnings: true }); B.connectDatabaseEmulator(db, ...C.practice.db); }
      await auth.authStateReady(); const who = auth.currentUser || (await U.signInAnonymously(auth)).user; net = { B, db, uid: who.uid };
      B.onValue(B.ref(db, ".info/serverTimeOffset"), s => { gap = s.val() || 0; }); B.onValue(B.ref(db, ".info/connected"), s => { const was = up; up = !!s.val(); if (up && mine()) here(); if (was !== up) changed(); });
      tidy(); return net;
    })(); opening.catch(() => { opening = null; }); return opening;
  }
  const ref = p => net.B.ref(net.db, p), put = (p, v) => net.B.set(ref(p), v).catch(() => { /* the room has gone, or the rules said no */ }), of = (...p) => ["rooms", room.code, ...p].join("/");
  const mine = () => (room && room.v && net && (room.v.players || {})[net.uid]) || null, host = () => !!(room && room.v && net && room.v.host === net.uid);
  /* tell the others I'm here, and have the database tell them if I drop out */
  function here() { net.B.onDisconnect(ref(of("players", net.uid, "on"))).set(false); put(of("players", net.uid, "on"), true); }
  /* rooms are cleared a day later, the next time one of the players opens a race */
  const remember = code => { const S = Store.get("races"); S.l = (S.l || []).filter(x => x[0] !== code).concat([[code, Date.now()]]).slice(-60); Store.set("races", S); };
  function tidy() { const S = Store.get("races"), old = (S.l || []).filter(x => Date.now() - x[1] > DAY + 6e5); if (!old.length) return; old.forEach(([c]) => { if (CODE.test(c)) net.B.remove(ref("rooms/" + c)).catch(() => { /* already gone */ }); }); S.l = S.l.filter(x => !old.includes(x)); Store.set("races", S); }

  /* ---------- being in a room ---------- */
  function enter(code) {
    if (room && room.code === code) return; leave(); const me = room = { code, v: undefined, bad: "" }; sent = -1;
    const lost = () => { if (room === me) { me.bad = "net"; changed(); } };
    connect().then(() => { if (room !== me) return; me.stop = net.B.onValue(ref("rooms/" + code), s => { if (room !== me) return; const first = me.v === undefined; me.v = s.val(); read(); if (first && mine()) here(); changed(); }, lost); }, lost);
    setTimeout(() => { if (room === me && me.v === undefined) lost(); }, 12000);
  }
  function leave() { if (!room) return; const r = room; if (r.stop) r.stop(); if (net && mine()) { net.B.onDisconnect(ref(of("players", net.uid, "on"))).cancel(); put(of("players", net.uid, "on"), false); } room = null; }
  /* the set comes from someone else, so it is checked like any link */
  function read() {
    const v = room.v; if (!v) return; if (!room.d) { const d = typeof v.set === "string" && Duel.unpack(v.set); let same = false; try { same = !!d && ok(d.t) && Duel.sum(d) === d.h; } catch (e) { /* another version of the app */ } if (!same) { room.bad = "old"; return; } d.p = []; room.d = d; room.k = Duel.keyOf(d); }
    const x = Duel.get(room.k), me = mine(); if (x && x.me && me && !me.d) finished(room.code, room.k); if (over()) settle();
  }
  /* a player's b is how their Pebble looks (six letters and digits, from wear.js), then which questions they got right */
  const players = () => Object.entries((room && room.v && room.v.players) || {}).slice(0, 40).map(([id, p]) => ({ id, me: !!net && id === net.uid, n: Duel.clean(p.n, 20) || "A friend", on: p.on === true, d: p.d === true, i: +p.i || 0, s: +p.s || 0, m: +p.m || 0, t: +p.t || 0, k: String(p.b || "").slice(0, 6), b: String(p.b || "").slice(6) })), rivals = () => players().filter(p => !p.me);
  const begun = () => !!room && (!!room.done || [Runner.run].concat(Object.values(Runner.parked)).some(r => r && r.opt && r.opt.race === room.code) || !!(Duel.get(room.k) || {}).me);
  /* everyone has finished or gone */
  const late = () => !!room.d.c && gone() > room.d.c + 8, over = () => { const me = mine(); if (group(room.d)) return !!me && me.d && group(room.d).over(); return !!me && me.d && rivals().every(p => p.d || !p.on || late()); };
  function settle() { const d = Duel.get(room.k); if (!d || !d.me || group(d)) return; const done = x => x.d || (x.on && late()), l = rivals(), p = l.filter(done).map(x => ({ id: Duel.hash(x.id), n: x.n, s: x.s, m: x.m, t: x.t, b: x.b, k: x.k })), left = l.filter(x => !done(x)).map(x => x.n); if (JSON.stringify([p, left]) === JSON.stringify([d.p, d.left || []])) return; d.p = p; d.left = left; Duel.put(d); room.top = 1; }
  /* a rock clash whose friend never sent a last speed: once it's decided, this says so once */
  function settled() { if (!room || !room.d || !room.d.c || group(room.d) || room.told || !over()) return false; room.told = 1; settle(); return true; }
  const at = () => location.hash === "#r-" + (room ? room.code : "");
  function changed() {
    if ($("rivals")) $("rivals").innerHTML = Bars(); if (!room || !at() || (group(room.d) && group(room.d).watching())) return;
    if (document.activeElement && document.activeElement.id === "duelname" && $("racers")) { $("racers").innerHTML = Who(); $("racego").innerHTML = Go(); return; }      /* he is typing his name: leave the box alone */
    const top = room.top; room.top = 0; D.show(top);
  }

  /* ---------- the race itself ---------- */
  function go() { const d = Object.assign({}, room.d, { p: [], own: host() ? 1 : 0, live: room.code, at: Date.now() }); Duel.put(d); room.n = 0; Runner.start(Duel.testFor(d), Duel.modeOf(d), Object.assign(Duel.setup(d), { race: room.code })); if (d.t === "speed" && !d.c) Runner.act.sprint(); }
  /* seconds since the start, which is the same moment for everyone */
  const gone = () => (room && room.v && room.v.start ? Math.max(0, (now() - room.v.start) / 1000) : 0);
  const did = () => { const P = Runner.part(), l = Runner.live(); if (!P) return 0; return P.kind === "sprint" ? (l && l.n) || 0 : P.qs.filter((q, i) => P.ans[i] && (P.ans[i].gone || Kinds.given(q, P.ans[i]))).length; };
  function finished(code, key) { const d = Duel.get(key), m = d && d.me; if (!m || !room || room.code !== code) return; room.done = 1; if (!net) return; if (group(d)) return send({ d: true }); net.B.update(ref(of("players", net.uid)), { i: Math.min(999, d.c ? m.m + m.t : d.q || Math.max(0, Math.round(m.s))), d: true, s: m.s, m: m.m, t: m.t, b: (Wear.code() + m.b).slice(0, 40) }).catch(() => { /* tried again when the room is read */ }); }
  const send = x => { if (net && mine()) net.B.update(ref(of("players", net.uid)), x).catch(() => { /* sent again with the next one */ }); };
  /* in a rock clash your friend's picture of your rock changes the moment your speed does. The number stays hidden until the end */
  function tell() { const P = Runner.part(), me = mine(); if (!P || !P.clash || !me || me.d || group(room.d)) return; const x = Clash.tally(P), k = JSON.stringify(x); if (k === sent) return; sent = k; net.B.update(ref(of("players", net.uid)), { i: Math.min(999, x.r + x.w), s: x.v, m: x.r, t: x.w }).catch(() => { /* sent again at the end */ }); }
  function tick() {
    const r = Runner.run, code = r && r.opt && r.opt.race; if (!D.on) return; if (code && (!room || room.code !== code)) enter(code);      /* the page was reloaded in the middle */
    if (!room || !room.v || !room.d) return; const me = mine(), left = (room.v.start || 0) - now();
    if (room.v.start && me && !me.d && !begun()) { if (left <= 0 || room.d.c) return go(); const c = $("racecount"), s = String(Math.ceil(left / 1000)); if (!c) { if (at()) D.show(1); } else if (c.textContent !== s) { c.textContent = s; UI.pop(c); } return; }
    if (!code || !me || !room.v.start) return; const P = Runner.part(), g = gone(); if (P && P.clash) return tell();
    if (Runner.view === "session" && P) { if (P.kind === "sprint") { if (P.stage === "ready") Runner.act.sprint(); } else if (g - P.spent > 3) { const x = g - P.spent; P.spent += x; P.qspent += x; } }      /* the clock doesn't stop if you leave the page */
    const i = did(); if (i !== sent && Date.now() - (room.last || 0) > 700) { sent = i; room.last = Date.now(); put(of("players", net.uid, "i"), i); }
  }
  setInterval(tick, 250);

  /* ---------- what it looks like ---------- */
  const many = () => { const P = Runner.part(); return P && P.kind === "set" && !P.endless ? P.qs.length : (Duel.get(room.k) || {}).q || 0; };
  const how = (p, n) => (p.d ? "Finished" : !p.on ? "Left" : n ? `${p.i} of ${n}` : `${p.i} done`);
  function Bars() { if (!room || !room.v) return `<p class="tell">Connecting to the race…</p>`; const n = many(), l = players().sort((a, b) => b.me - a.me).slice(0, most()), top = Math.max(10, ...l.map(p => p.i)); return `${l.map(p => { const i = p.me ? Math.max(p.i, sent) : p.i; return `<div class="${p.me ? "me" : ""} ${p.d ? "did" : !p.on ? "off" : ""}"><b>${p.me ? "You" : esc(p.n)}</b><i class="meter"><b style="width:${p.d ? 100 : Math.min(100, i / (n || top) * 100)}%"></b></i><em>${how(Object.assign({}, p, { i }), n)}</em></div>`; }).join("")}${up ? "" : `<p class="tell">You've lost connection. Keep going, and your score will be sent when it's back.</p>`}`; }
  const Strip = () => `<section class="rivals" id="rivals" aria-label="Everyone's progress">${Bars()}</section>`;
  const card = (mood, h, p, more) => `<section class="card mid">${Pebble.draw(...mood)}<h1>${h}</h1><p>${p}</p><p class="row">${more}</p></section>`, crumbs = t => Pages.crumbs([["Challenge a friend", "challenge"], [t || (room && group(room.d) ? group(room.d).ROOM.name : room && room.d && room.d.c ? "Rock clash" : "Live race")]]), fresh = `<a class="btn go" href="#challenge">Start a new one</a>`;
  const Who = () => { const l = players().filter(p => p.on || p.me).slice(0, most()); return `<ul class="racers">${l.map(p => `<li>${Duel.who(p.k, p.me ? "You" : esc(p.n))}${room.v.host === p.id ? "<small>Made the room</small>" : ""}</li>`).join("")}</ul>`; };
  const boss = () => { const p = players().find(x => x.id === room.v.host); return p ? esc(p.n) : "your friend"; };
  const Go = () => { const l = rivals().filter(p => p.on).length; return !mine() ? (players().length >= most() ? `<p class="tell">This ${word()} is full.</p>` : `<button class="go" data-act="racejoin">I'm in <kbd>Enter</kbd></button>`) : host() ? (l ? `<button class="go" data-act="racestart">Start the ${word()} <kbd>Enter</kbd></button>` : `<p class="tell">You can start as soon as someone joins.</p>`) : `<p class="tell">Waiting for ${boss()} to press start. Keep this page open.</p>`; };
  const word = () => (room && group(room.d) ? "game" : room && room.d && room.d.c ? "clash" : "race"), url = () => `${Duel.site()}#r-${room.code}`;
  function Lobby() {
    const d = room.d, me = mine(), h = host(), G = group(d) && group(d).ROOM;
    return `${crumbs()}<section class="card result withpeb"><div><p class="mode">${G ? G.name : d.c ? "Rock clash" : "Live race"}</p><h1>${h ? `Your ${word()} is ready` : me ? "You're in" : G ? `${boss()} ${G.want}` : d.c ? `${boss()} wants to smash your rock` : `${boss()} wants to race you`}</h1><p class="lead">${G ? G.lead : d.c ? "You each get a rock on top of a mountain, and the same questions. Every right answer makes your rock faster, and every wrong one slows it down. They meet at the bottom, and the faster one breaks the other. You won't know how fast the other rock is until they hit." : "Everyone gets the same questions and starts at the same moment. You'll see how far along the others are."}</p>${d.c ? "" : `<p class="racewhat"><b>${esc(Duel.title(d))}</b></p>`}${Duel.pills(d)}<label for="duelname">Your name</label><input id="duelname" maxlength="20" autocomplete="off" value="${esc(Duel.name())}" placeholder="First name or nickname">${d.c ? Clash.hushed() : ""}<div id="racego" class="row">${Go()}</div></div>${Pebble.draw("happy", { up: 1 })}</section>
    ${h ? `<section class="card share"><h2>Send this to your friend${G ? "s" : ""}</h2><label class="sr" for="dueltext">Your message</label><textarea id="dueltext" rows="3" readonly>${esc(`${G ? G.ask(d) : d.c ? `My rock against yours, on ${Duel.topicName(d)}` : `Race me live on ${Duel.title(d)}`}. Open this and press "I'm in":\n${url()}`)}</textarea><p class="row"><button class="${rivals().some(p => p.on) ? "" : "go"}" data-act="duelcopy">Copy the message</button>${navigator.share ? `<button data-act="duelshare">Share</button>` : ""}<span class="tell" id="duelsaid" role="status"></span></p></section>` : ""}
    <section class="card"><h2>Who's here</h2><div id="racers">${Who()}</div>${G ? `<p>${G.fill}</p>` : ""}<p class="tell">Use a nickname. It's kept online with your score, where people with this link and whoever runs this site can see it. It's cleared the next time one of you races, once a day has passed.</p></section>`;
  }
  function Page(code) {
    if (D.away) return `${crumbs()}${card(["think", { prop: "glasses" }], "Live races are on the website", "This version can't connect two people at once. Open the race in your browser instead.", `<a class="btn go" href="${esc(Duel.site())}#r-${esc(CODE.test(code) ? code : "")}" target="_blank" rel="noopener">Open it on the website</a>`)}`;
    if (!D.on || !CODE.test(code)) return Pages.Missing(); enter(code);
    if (room.bad === "net") return `${crumbs()}${card(["think"], "Can't reach the race", "Check your connection, then try again.", `<button class="go" data-act="raceretry" data-v="${code}">Try again</button>`)}`;
    if (room.bad === "old") return `${crumbs()}${card(["think"], "Your apps don't match", "One of you has an older version of this page, so you'd get different questions. Both refresh the page, then make a new race.", fresh)}`;
    if (room.v === undefined) return `${crumbs()}${card(["open"], "Finding the race…", "This takes a few seconds.", "")}`; if (!room.v) return `${crumbs()}${card(["sleep"], "This race has gone", "Races are cleared after about a day. Ask your friend for a new link.", fresh)}`;
    const me = mine(), v = room.v, d = Duel.get(room.k);
    if (d && d.me && me) return Done(d); if (begun()) return `${crumbs()}${card(["open"], `You're in the middle of this ${word()}`, "The clock is still running.", `<button class="go" data-act="raceback">Carry on <kbd>Enter</kbd></button>`)}`;
    if (v.start && !me) return `${crumbs()}${card(["think"], `This ${word()} has already started`, group(room.d) ? "You can play against computer rocks instead." : room.d.c ? "It's only for two. You can play the computer instead." : "You can still play the same questions on your own, and see how you'd have done.", `<button class="go" data-act="racealone">${room.d.c ? "Play the computer" : "Play them yourself"}</button>`)}`;
    if (v.start) return `${crumbs()}<section class="card mid countdown" aria-live="assertive"><p class="lead">${esc(Duel.title(room.d))}</p><p class="score" id="racecount">${Math.max(1, Math.ceil((v.start - now()) / 1000))}</p><p>Get ready.</p></section>`;
    return Lobby();
  }
  /* finished: everyone's line, live until the last one is in, then who won */
  function Done(d) {
    if (group(d)) return group(d).Room(d, room.k); if (over()) return Duel.One(room.k); if (d.c) return `${crumbs("Rock clash")}<div id="rollspot"></div>${Clash.Wait(d)}`; const n = d.q || 0, l = players().sort((a, b) => b.d - a.d || b.s - a.s || a.t - b.t), still = rivals().filter(p => !p.d && p.on).map(p => esc(p.n));
    return `${crumbs(Duel.title(d))}<section class="card result withpeb"><div><p class="mode">Live race</p><h1>You got ${Duel.score(d, d.me)}</h1><p class="lead">Waiting for ${still.length > 1 ? `${still.slice(0, -1).join(", ")} and ${still[still.length - 1]}` : still[0] || "the others"} to finish.</p></div>${Pebble.draw("happy", { up: 1 })}</section>
    <section class="card"><h2>Live</h2><ol class="board">${l.map(p => `<li class="${p.me ? "me" : ""}"><i>${p.d ? icon("check") : ""}</i>${Duel.who(p.k, p.me ? "You" : esc(p.n))}<span>${p.me ? Duel.score(d, d.me) : p.d ? Duel.score(d, p) : how(p, n)}</span><em>${p.d && d.t !== "speed" ? clockText(p.t) : ""}</em></li>`).join("")}</ol></section>`;
  }
  /* the buttons after a race, used by Duel.One */
  function next(d, more) {
    const see = `${more || ""}<a class="btn" href="#a-${d.a}">See every answer</a>`, w = group(d) ? "game" : d.c ? "clash" : "race"; if (!room || room.code !== d.live || !room.v) return `<p class="row"><a class="btn go" href="#challenge">Start another</a>${see}</p>`;
    return `<p class="row">${CODE.test(room.v.next || "") ? `<a class="btn go" href="#r-${room.v.next}">Go to the next ${w}</a>` : host() ? `<button class="go" data-act="raceagain">${group(d) ? "Play" : d.c ? "Clash" : "Race"} again with new questions</button>` : ""}${see}</p>${!host() && !room.v.next && players().some(p => p.id === room.v.host && p.on) ? `<p class="tell">If ${boss()} starts another, a button for it shows here.</p>` : ""}<p class="tell" id="raceerr" role="status"></p>`;
  }

  /* ---------- buttons ---------- */
  /* tests with several parts stop the clock in between, so they can't be raced */
  const ok = t => Duel.can(t) && (t === "speed" || /^mix-/.test(t) || Runner.testOf(t).parts.length === 1);
  async function create(x, old) {
    if (making || !(x.c ? Clash.on(x.t) : ok(x.t))) return; making = 1; if ($("raceerr")) $("raceerr").textContent = "Making the room…";
    try {
      const d = { t: x.t, s: Duel.seed(), n: x.n, u: x.u || null, c: x.c || 0, f: x.f || 0, o: x.o || 0, lv: x.lv, tap: x.tap ? 1 : 0, by: Duel.name(), p: [] }; d.h = Duel.sum(d); await connect(); const code = [...crypto.getRandomValues(new Uint32Array(8))].map(v => ABC[v % ABC.length]).join("");
      await net.B.set(ref("rooms/" + code), { host: net.uid, set: Duel.pack(d), at: net.B.serverTimestamp(), players: { [net.uid]: { n: Duel.name() || "A friend", on: true, i: 0, d: false, b: Wear.code() } } }); remember(code); if (old) await put(`rooms/${old}/next`, code); Runner.go("r-" + code);
    } catch (e) { if ($("raceerr")) $("raceerr").textContent = "That didn't work. Check your connection and try again."; } making = 0;
  }
  const act = {
    racenew: () => create(Duel.chosen()), raceagain: () => create(room.d, room.code),
    racejoin() { if (!room || !room.v || mine() || players().length >= most()) return; remember(room.code); net.B.set(ref(of("players", net.uid)), { n: Duel.name() || "A friend", on: true, i: 0, d: false, b: Wear.code() }).then(here, () => { room.bad = "net"; changed(); }); },
    racestart() { if (host() && !room.v.start && rivals().some(p => p.on)) put(of("start"), Math.round(now() + WAIT)); },
    raceretry(code) { room = null; opening = null; enter(code); D.show(); }, raceback() { const k = Object.keys(Runner.parked).find(x => Runner.parked[x].opt.race === room.code); if (k) Runner.resume(k); else Runner.go("session"); },
    racealone() { if (room.d.f) return Fall.act.fallbot("mid", room.d); if (room.d.o) return Sarge.act.sargebot("mid", room.d); if (room.d.c) return Clash.act.clashbot("mid", room.d); Duel.put(Object.assign({}, room.d, { p: [], at: Date.now() })); Runner.go("d-" + room.k); },
    /* stop early: asks once more first */
    raceout() { const b = document.querySelector('[data-act="raceout"]'); if (!sure) { sure = setTimeout(() => { sure = 0; if (b.isConnected) b.textContent = "Stop here"; }, 4000); b.textContent = "Press again to stop"; return; } clearTimeout(sure); sure = 0; const l = Runner.live(); if (l && l.kind === "sprint") l.end = 0; else Runner.act.handin(); }
  };
  let typing = 0; function input(t) { if (t.id === "duelname" && mine() && !room.v.start) { clearTimeout(typing); typing = setTimeout(() => { if (mine()) put(of("players", net.uid, "n"), Duel.name() || "A friend"); }, 500); } }
  /* the part of the challenge page about racing */
  const Card = t => (D.on ? `${ok(t) ? "" : `<p>This test has more than one part, so it can't be raced. Pick another one.</p>`}${ok(t) ? `<p class="row"><button class="go" data-act="racenew">Make a live race <kbd>Enter</kbd></button><span class="tell" id="raceerr" role="status"></span></p>` : ""}` : D.away ? `<p>Live races are on <a href="${esc(Duel.site())}#challenge" target="_blank" rel="noopener">the website</a>, because this version can't connect two people at once.</p>` : "");
  return Object.assign(D, { Page, Strip, Card, next, act, input, leave, finished, gone, now, tell, send, players, rivals, settled, room: () => room });
})();
