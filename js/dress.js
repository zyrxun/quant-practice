/* "Dress up Pebble": pick a rock, a hat, some clothes and any extras from the ones the tower has reached. What's still to come only shows as
   shapes. The pieces are in wear.js and the rocks in rocks.js. The choice is saved with your settings. */
window.Dress = (function () {
  "use strict";
  const { icon } = UI, KINDS = [["rock", "Rock"], ["hat", "Hat"], ["coat", "Clothes"], ["more", "Extras"]], D = { show: () => {} };
  let tab = "rock";
  const plural = (n, w) => `${n} ${n === 1 ? w : w + "s"}`, places = n => Sky.PLACES.filter(p => p.from <= n);
  const found = (k, n) => (k === "rock" ? Rocks.LIST.filter(r => r.from <= n) : places(n)).length, outOf = k => (k === "rock" ? Rocks.LIST : Sky.PLACES).length;
  /* how many stones until something new turns up */
  const next = n => Math.min(...Rocks.LIST.concat(Sky.PLACES).map(x => x.from).filter(x => x > n));

  /* ---------- in words ---------- */
  function words() {
    const r = Rocks.now(), l = Wear.now(), on = Wear.list(Object.assign({}, l, { more: [] })), more = Wear.list({ hat: "", coat: "", more: l.more });
    return `Pebble is ${r.from ? r.one : "a plain pebble"}${on ? `, wearing ${on}` : ""}${more ? `${on ? "," : ""} with ${more}` : ""}${on || more ? "" : " with nothing on"}.`;
  }

  /* ---------- the page ---------- */
  /* one thing to pick, or its shape if it's still to come */
  function tile(k, v, name, from, n, on, o) {
    const pic = hid => Pebble.draw("happy", Object.assign({ cls: "mini", hid }, o));
    return from <= n ? `<li><button data-act="dress" data-v="${k}:${v}" aria-pressed="${on}">${pic()}<b>${name}</b></button></li>` : `<li class="lost">${pic(1)}<span><span class="sr">Not found yet. Comes at </span>${from} stones</span></li>`;
  }
  function tiles(k, n) {
    if (k === "rock") { const now = Rocks.now(); return Rocks.LIST.map(r => tile(k, r.id, r.name, r.from, n, r === now, { rock: r.id, look: 0 })).join(""); }
    const l = Wear.now(), only = v => Wear.tidy(k === "more" ? { more: [v] } : { [k]: v });
    return tile(k, "", "Nothing", 0, n, k === "more" ? !l.more.length : !l[k], { look: 0 }) + Sky.PLACES.map(p => tile(k, p.id, Wear.SET[p.id][k].name, p.from, n, k === "more" ? l.more.includes(p.id) : l[k] === p.id, { look: only(p.id) })).join("");
  }
  const TELL = { rock: "Rocks turn up inside some of the stones in your tower.", hat: "Each new place your tower reaches has a hat in it.", coat: "Each new place your tower reaches has some clothes in it.", more: "Put on as many of these as you like." };
  function Page() {
    const n = Tower.count(), own = Wear.mine(), more = next(n);
    return `${Pages.crumbs([["Your tower", "tower"], ["Dress up Pebble"]])}<header class="page"><h1>Dress up Pebble</h1><p class="lead">Mix anything you've unlocked. ${more < 1e9 ? `The next new thing is ${plural(more - n, "stone")} away, and you get a stone for everything you finish.` : "You've unlocked all of it."}</p></header>
    <div class="dress"><section class="card fitting"><div class="mirror" style="${Sky.back(n)}">${Sky.scene(n)}${Tower.top(n, "happy", { show: 1 })}</div><p role="status">${words()}</p><p class="row"><button data-act="dressany">Surprise me</button><button data-act="dressauto" aria-pressed="${!own}">Match the tower</button></p><p class="tell">${own ? "This is your own mix. It stays on until you change it." : "Pebble changes clothes by itself each time the tower reaches a new place."}</p></section>
    <section class="card rocks wardrobe t-${tab}"><div class="tabs" role="group" aria-label="What to change">${KINDS.map(([k, t]) => `<button data-act="dresstab" data-v="${k}" aria-pressed="${k === tab}">${t} <small>${found(k, n)} of ${outOf(k)}</small></button>`).join("")}</div><p class="tell">${TELL[tab]}</p><ul>${tiles(tab, n)}</ul></section></div>`;
  }

  /* the card on the tower's page, with the shapes of what's coming up */
  function card(n) {
    const got = places(n).length * 3, r = Rocks.nextOf(n), p = Sky.nextOf(n), soon = [r && [r.from, { rock: r.id, look: 0 }], p && [p.from, { wear: p.id }]].filter(Boolean).sort((a, b) => a[0] - b[0]);
    return `<section class="card todress"><div><h2>Dress up Pebble</h2><p>You've found ${found("rock", n) - 1} of ${outOf("rock") - 1} rocks and ${got} of ${outOf("hat") * 3} things to wear.</p><p class="row"><a class="btn go" href="#dress">${icon("dress")}Change Pebble</a></p></div>${soon.length ? `<ul class="soon" aria-label="Coming up">${soon.map(([from, o]) => `<li>${Pebble.draw("happy", Object.assign({ cls: "mini", hid: 1 }, o, o.wear ? { wear: "", look: Wear.all(o.wear) } : {}))}<span>${plural(from - n, "stone")} away</span></li>`).join("")}</ul>` : ""}</section>`;
  }

  /* ---------- buttons ---------- */
  const any = l => l[Math.floor(Math.random() * l.length)];
  function pick(k, v) {
    if (k === "rock") return Rocks.pick(v); const l = Wear.now();
    if (k !== "more") l[k] = l[k] === v ? "" : v;
    else if (!v) l.more = []; else if (l.more.includes(v)) l.more = l.more.filter(x => x !== v); else l.more = l.more.filter(x => !Wear.CLASH.some(c => c.includes(x) && c.includes(v))).concat(v);
    Wear.choose(l);
  }
  const act = {
    dresstab(v) { tab = v; D.show(); }, dressauto() { Wear.choose(null); D.show(); },
    dress(v) { const [k, x] = v.split(":"); pick(k, x); D.show(); },
    /* everything from one place, from a result or a look round the tower */
    dressall(v) { Wear.choose(Wear.all(v)); Runner.go("dress"); },
    dressany() {
      const n = Tower.count(), was = words(), l = places(n).map(p => p.id), some = l.concat(l, "");
      for (let i = 0; i < 20 && words() === was; i++) { Rocks.pick(any(Rocks.LIST.filter(r => r.from <= n)).id); Wear.choose({ hat: any(some), coat: any(some), more: [] }); [any(some), any(some)].forEach(x => { if (x && !Wear.now().more.includes(x)) pick("more", x); }); }
      D.show();
    }
  };
  return Object.assign(D, { Page, card, act, words });
})();
