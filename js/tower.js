/* The tower: one stone for everything you finish, coloured by what it was. It never falls down. It climbs through the places in sky.js, and
   Pebble rides on top, dressed for wherever it has got to (wear.js) and as whichever rock you've picked (rocks.js). Outfits and rocks you
   haven't got to yet only show as shapes. The count is the same running number that every attempt gets, so nothing extra is saved. */
window.Tower = (function () {
  "use strict";
  const { $, esc, icon, dayOf, today, shortDate, whenIn } = UI, { PLACES, placeOf, nextOf } = Sky;
  const STEP = 24, BASE = 46, SHORT = 34, plural = (n, w) => `${n} ${n === 1 ? w : w + "s"}`;
  let whole = false;
  const doc = () => Store.get("attempts"), list = () => (doc().list || []).filter(a => !a.in), count = () => Math.max(doc().n || 0, list().length);
  /* whichever comes first, the next place or the next hidden rock */
  const left = n => { const x = nextOf(n), r = Rocks.nextOf(n); if (r && !(x && x.from < r.from)) return `${r.from - n} more to a hidden rock`; return x ? `${x.from - n} more to ${x.name.toLowerCase()}` : "The stars go on for ever"; };

  /* ---------- one stone. Its colour is the kind of thing you did, or plain stone if that was too long ago to know ---------- */
  const kindOf = a => (!a ? "" : a.video ? "aptitude" : a.block ? Pages.LOOK[a.block][1] : (Runner.testOf(a.test) || {}).track || "drills");
  const rnd = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const wide = i => 38 + rnd(i, 1) * 9, lean = i => Math.sin(i * .83) * 4 + Math.sin(i * .13) * 7 * Math.min(1, i / 12);
  const stone = (i, a, x, y, k, more) => { const t = kindOf(a), r = Rocks.at(i); if (r) return `<g class="st gem" ${more || ""}>${Rocks.inTower(r, x, y, wide(i) * k * 1.04, 14.6 * k)}</g>`; return `<g class="st ${t ? "k-" + t : ""}" ${more || ""}>${Pebble.one(x, y, wide(i) * k, 14.6 * k, Pebble.STONE[i % 6])}</g>`; };
  /* a colour stands for a kind of test and for the daily block that shares it */
  const NAME = { trading: "Trading and probability", banking: "Banking and numerical", pe: "Private equity and coding", analytics: "Data and sequences", aptitude: "Reasoning and interviews", consulting: "Consulting and work scenarios", drills: "Drills and mental maths", games: "Games and cases" };
  /* what stone i was for */
  const nameOf = a => (a.video ? `Video interview, ${a.firm}` : a.block ? Plan.BLOCK[a.block].name : (Runner.testOf(a.test) || { name: "Old test" }).name);
  const byId = () => { const m = {}; list().forEach(a => { m[Math.round(a.id)] = a; }); return m; };

  /* ---------- the top of the tower with Pebble on it, for Home and for the result page ---------- */
  /* drop: the last stone falls into place, with Pebble riding on it */
  function top(n, mood, o) {
    o = Object.assign({ wear: placeOf(n).id }, o); if (!n) return Pebble.draw(mood, Object.assign({}, o, { up: 0 })); const by = byId(), show = Math.min(n, o.show || 3), k = 1.72, s = STEP * k; let old = "", last = "";
    for (let j = show - 1; j >= 0; j--) { const i = n - j, g = stone(i, by[i], 108 + lean(i) * .7, 214 + j * s, k); if (j) old += g; else last = g; }
    return Pebble.draw(mood, Object.assign({}, o, { cls: `${o.cls || ""} ${n > show ? "" : "base"}`, on: { h: (show - 1) * s + (n > show ? 4 : 28), old, last } }));
  }

  /* ---------- a card with a window on to the tower: on a result it's the stone you just earned ---------- */
  const view = (n, mood, o) => `<a class="look" href="#tower" style="${Sky.back(n)}" aria-label="See your tower">${Sky.scene(n)}${top(n, mood, o)}</a>`;
  function card() {
    const n = count(), p = placeOf(n), st = Study.streak(); return `<section class="card mytower">${view(n, "happy")}<div><h2>Your tower</h2><p>${n ? `${plural(n, "stone")}, ${p.at}. ${left(n)}.` : "Finish anything and your first stone goes down."}</p>${st.now > 1 ? `<p>${st.now} days in a row${st.today ? "" : ". Do anything today to keep it going"}.</p>` : ""}<p class="row"><a class="btn" href="#tower">See it</a></p></div></section>`;
  }
  /* i: which stone. fresh: it has only just been earned */
  function landed(i, fresh) {
    i = Math.round(i); if (!i) return ""; const p = placeOf(i), got = p.from === i, r = Rocks.at(i), is = r && Rocks.now() === r;
    return `<section class="card mytower landed" ${(got || r) && fresh ? "data-party" : ""}>${view(i, "happy", { cls: fresh ? "drop" : "" })}<div><p class="mode">${fresh ? `Stone ${i}` : "Your tower"}</p><h2>${!fresh ? `This was stone ${i}` : got ? `You've reached ${p.name.toLowerCase()}!` : r ? `You found ${r.one}!` : i === 1 ? "Your first stone is down" : "Another stone on your tower"}</h2><p>${fresh ? `${plural(i, "stone")} high, ${p.at}. ${got ? `Pebble has something new to wear: ${Wear[p.id].name.toLowerCase()}.` : r ? `It was hidden in this stone, and Pebble can turn into it now.` : `${left(i)}.`}` : `You were ${p.at} when you laid it${r ? `, and it had ${r.one} in it` : ""}. The tower is ${plural(count(), "stone")} high now.`}</p><p class="row">${r ? (is ? `<b class="nowis">Pebble is ${r.one} now</b>` : `<button class="go" data-act="rock" data-v="${r.id}">Turn into it</button>`) : ""}<a class="btn" href="#tower">See your tower</a></p></div></section>`;
  }
  /* a video interview's stone. Marking takes a while, so it counts as new for longer */
  const video = id => { const a = list().find(x => x.video === id); return a ? landed(a.id, Date.now() - a.at < 3e5) : ""; };
  /* the line at the bottom of what Pebble says on Home */
  const line = () => { const n = count(); return `<a class="high" href="#tower">${icon("tower")}<span><b>${n ? `${plural(n, "stone")} high` : "No stones yet"}.</b> ${n ? left(n) : "Finish anything to lay the first"}.</span>${icon("right")}</a>`; };

  /* ---------- the whole tower ---------- */
  /* after each page is drawn: hold everything still if they've asked for that, and rest the parts of the tower that are off the screen */
  let eye;
  let drawn = "pebble";
  function calm() {
    const r = Rocks.now().id; if (r !== drawn) { drawn = r; $("logo").innerHTML = Pebble.head("open"); }
    document.documentElement.classList.toggle("still", !!Store.get("prefs").still); if (eye) eye.disconnect(); if (!window.IntersectionObserver) return;
    eye = new IntersectionObserver(l => l.forEach(e => e.target.parentNode.classList.toggle("away", !e.isIntersecting)), { rootMargin: "200px 0px" }); document.querySelectorAll(".part > .zone").forEach(z => eye.observe(z));
  }
  const words = () => (Store.get("prefs").still ? "Start the movement" : "Stop the movement");
  function Page() {
    const n = count(), by = byId(), here = placeOf(n), next = nextOf(n), cut = !whole && n > SHORT + 6, tall = BASE + n * STEP, room = next ? Math.min((next.from - n) * STEP, 170) + 150 : 280, high = tall + room, S = Sky.column(STEP, BASE, high), seen = cut ? room + SHORT * STEP : high;
    let st = ""; for (let i = n; i > (cut ? n - SHORT - 3 : 0); i--) st += stone(i, by[i], 80 + lean(i), high - BASE - (i - 1) * STEP - 11, 1, `data-act="stone" data-v="${i}"`);
    /* a sign at the start of each place, and the date beside the first stone of each day */
    const when = i => (by[i] ? shortDate(dayOf(by[i].at)).replace(/^\w+ /, "") : ""), low = high - seen;
    const signs = PLACES.filter(p => p.from <= n && (!p.i || n >= p.from) && S.y(p) >= low).map(p => `<p class="sign ${p === here ? "here" : ""}" style="bottom:${p.i ? S.y(p) : 8}px"><b>${p.name}</b>${p.i && when(p.from) ? `<small>${when(p.from)}</small>` : ""}</p>`).join("");
    const up = next ? `<p class="sign next" style="bottom:${Math.min(S.y(next), high - 70)}px"><b>${next.name}</b><small>${plural(next.from - n, "more stone")}</small></p>` : "";
    let day = "", last = -9; const days = Array.from({ length: n }, (_, k) => k + 1).map(i => { const a = by[i]; if (!a) return ""; const d = dayOf(a.at); if (d === day) return ""; day = d; if (i - last < 7) return ""; last = i; const y = BASE + (i - 1) * STEP; return y < low + 60 ? "" : `<small class="day" style="bottom:${y}px">${d === today() ? "Today" : when(i)}</small>`; }).join("");
    const kinds = {}; list().forEach(a => { const k = kindOf(a); kinds[k] = (kinds[k] || 0) + 1; });
    const legend = Object.entries(kinds).filter(([k]) => NAME[k]).sort((a, b) => b[1] - a[1]);
    return `${Pages.crumbs([["Your tower"]])}<header class="page"><h1>Your tower</h1><p class="lead">${n ? `${plural(n, "stone")} high, ${here.at}. Everything you finish adds another one, and it never falls down.` : "Everything you finish adds a stone. Start on the grass and see how high you can get."}</p><p class="row tools">${UI.still() ? "" : `<button class="quiet" id="stillb" data-act="still">${words()}</button>`}<button class="quiet torocks" data-act="torocks">Change Pebble</button></p></header>
    <div class="towers"><section class="climb" style="height:${seen}px;--ink:${n}" aria-label="Your tower, ${plural(n, "stone")} high"><div class="col-in" style="height:${high}px;${S.sky}">${S.bits}
      ${next ? `<i class="up" style="bottom:${tall + 96}px;height:${Math.max(0, Math.min(S.y(next), high - 70) - tall - 96)}px"></i>` : ""}
      <svg class="stones-in" viewBox="0 0 160 ${high}" style="height:${high}px" aria-hidden="true">${st}</svg>
      <div class="rider" style="bottom:${tall - 9}px;--x:${n ? lean(n).toFixed(1) : 0}px">${Pebble.draw("happy", { cls: "hop", wear: here.id })}</div>${signs}${up}${days}<div id="what" class="what" data-low="${low + (cut ? 214 : 120)}" hidden></div></div>
      ${cut ? `<div class="below"><button data-act="towerall">${icon("down")}See all ${n} stones, down to the grass</button></div>` : ""}</section>
    ${rocks(n)}<div class="stack"><section class="card way"><h2>The way up</h2><p class="tell">Press a place to have a look around. Pebble gets something new to wear in each one.</p><ol>${PLACES.slice().reverse().map(p => `<li class="${p === here ? "here" : p.from <= n ? "did" : "wait"}"><button data-act="peek" data-v="${p.i}"><i style="${Sky.back(p.from)}">${Pebble.draw("happy", { wear: p.id, cls: "mini", hid: p.from > n })}</i><span><b>${p.name}</b><small>${p === here ? "You're here" : p.from <= n ? `Reached${when(p.from) ? ` ${when(p.from)}` : ""}` : `${p.from} stones${p === next ? `, ${p.from - n} to go` : ""}`}</small></span>${p.from <= n && p !== here ? icon("check") : icon("right")}</button></li>`).join("")}</ol></section>
    ${legend.length ? `<section class="card"><h2>What it's made of</h2><ul class="made">${legend.map(([k, m]) => `<li class="k-${k}"><svg viewBox="0 0 100 40" aria-hidden="true"><g class="st k-${k}">${Pebble.one(50, 22, 44, 17, Pebble.STONE[0])}</g></svg><b>${esc(NAME[k])}</b><span>${m}</span></li>`).join("")}</ul><p class="tell">Press a stone to see what it was for.</p></section>` : ""}</div></div><dialog id="peek" aria-labelledby="peekh"></dialog>`;
  }

  /* ---------- the rocks Pebble can turn into. The ones still to find are only shapes ---------- */
  function rocks(n) {
    const now = Rocks.now(), next = Rocks.nextOf(n), found = Rocks.LIST.filter(r => r.from <= n).length - 1, all = Rocks.LIST.length - 1;
    return `<section class="card rocks" id="rocks"><h2>Pebble's rocks</h2><p class="tell">${found ? "Press a rock to turn Pebble into it." : "Some stones have a rock hidden in them. Find one and Pebble can turn into it."} ${next ? `${found ? `You've found ${found} of ${all}. ` : ""}The next one is ${plural(next.from - n, "stone")} away.` : "You've found them all."}</p>
      <ul>${Rocks.LIST.map(r => (r.from <= n ? `<li><button data-act="rock" data-v="${r.id}" aria-pressed="${r === now}">${Pebble.draw("happy", { rock: r.id, cls: "mini" })}<b>${r.name}</b></button></li>` : `<li class="lost">${Pebble.draw("happy", { rock: r.id, cls: "mini", hid: 1 })}<span><span class="sr">Not found yet. Hidden at </span>${r.from} stones</span></li>`)).join("")}</ul></section>`;
  }

  /* ---------- a look at one of the places, whether or not you've got there yet ---------- */
  let at = 0;
  function look(i) {
    at = (i + PLACES.length) % PLACES.length; const p = PLACES[at], n = count(), togo = p.from - n;
    $("peek").innerHTML = `<div class="view" style="${Sky.back(p.from)}">${Sky.scene(p.from)}${top(p.from, "happy", { cls: "hop", show: p.i ? 3 : 0, hid: togo > 0 })}</div><h2 id="peekh">${p.name}</h2><p>${togo > 0 ? `You get here at ${p.from} stones, ${togo} to go. Then you'll see what Pebble wears.` : `${Wear[p.id].name}. ${p.i ? `You got here at ${p.from} stones.` : "Where every tower starts."}`}</p>
      <p class="row"><button data-act="peekby" data-v="-1" aria-label="The place below">${icon("left")}</button><button data-act="peekby" data-v="1" aria-label="The place above">${icon("right")}</button><button class="go" data-act="peekoff">Close</button></p>`;
  }
  /* the arrow keys, while it's open */
  const key = k => { const d = $("peek"); if (!d || !d.open) return false; if (/^Arrow(Left|Down)$/.test(k)) look(at - 1); else if (/^Arrow(Right|Up)$/.test(k)) look(at + 1); return true; };

  const act = {
    peek(v) { look(+v); $("peek").showModal(); }, peekby(v) { look(at + +v); const b = document.querySelector(`#peek [data-v="${v}"]`); if (b) b.focus(); }, peekoff() { $("peek").close(); },
    /* hold everything still, for anyone who finds it distracting */
    still() { const p = Store.get("prefs"); p.still = p.still ? 0 : 1; Store.set("prefs", p); calm(); const b = $("stillb"); if (b) b.textContent = words(); },
    rock(v) { Rocks.pick(v); Tower.show(); }, torocks() { $("rocks").scrollIntoView({ behavior: UI.still() || Store.get("prefs").still ? "auto" : "smooth" }); },
    towerall() { whole = true; Tower.show(); },
    /* press a stone: what it was for, and a way back to it */
    stone(v) {
      const i = +v, a = byId()[i], r = Rocks.at(i), box = $("what"), was = box.dataset.v === v && !box.hidden; document.querySelectorAll(".st.on").forEach(g => g.classList.remove("on")); if (was) { box.hidden = true; return; }
      box.innerHTML = `<b>${a ? esc(nameOf(a)) : `Stone ${i}`}</b><span>${a ? `${esc(a.text)}. ${whenIn(a.at)[0].toUpperCase() + whenIn(a.at).slice(1)}.` : "This one is older than the results the app keeps."}${r ? ` It had ${r.one} in it.` : ""}</span>${a ? `<a href="#${a.video ? "v-" + a.video : "a-" + a.id}">See the result</a>` : ""}`;
      box.dataset.v = v; box.style.bottom = `${Math.max(BASE + (i - 1) * STEP - 8, +box.dataset.low)}px`; box.hidden = false; const g = document.querySelector(`.st[data-v="${i}"]`); if (g) g.classList.add("on");
    }
  };
  return { count, top, card, landed, video, line, Page, act, key, calm, reset: () => { whole = false; }, show: () => {} };
})();
