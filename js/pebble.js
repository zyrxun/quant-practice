/* Pebble, who keeps you company: one drawing with a few moods, the river it lives by and the views along it, the far bank at the end of
   each day's crossing, the stones the tower is built from, and the confetti. */
window.Pebble = (function () {
  "use strict";
  let n = 0;
  const INK = "#26303a";
  const L = (d, w, c) => `<path d="${d}" fill="none" stroke="${c || INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const eyes = (y, dx, dy) => [70, 118].map(x => `<ellipse cx="${x}" cy="${y}" rx="8" ry="10" fill="${INK}"/><circle cx="${x + dx}" cy="${y + dy}" r="3.200" fill="#fff"/><circle cx="${x - dx * .9}" cy="${y - dy * .9}" r="1.500" fill="#fff"/>`).join("");
  const FACE = {
    open: `<g class="blink">${eyes(136, 2.4, -3.8)}</g>${L("M85 151q9 9 18 0", 5)}`,
    happy: `${L("M60 139q10-13 20 0M108 139q10-13 20 0", 5.6)}<path d="M82 148h24q-1 13-12 13t-12-13z" fill="#7c2f3b"/><path d="M87 157.500q7-4.500 14 0-2.500 3.500-7 3.500t-7-3.500z" fill="#ff9c9c"/>`,
    sleep: `${L("M60 136q10 9 20 0M108 136q10 9 20 0", 5.4)}${L("M89 154h10", 4.6)}`,
    think: `${eyes(136, 3, -4.6)}${L("M60 119q9-5 18-2M109 113q10-6 19 0", 4.8)}${L("M88 155q6 3 13-2", 4.8)}`,
    oops: `${eyes(138, 2, -3.4)}${L("M59 122q8-7 18-7M129 122q-8-7-18-7", 4.8)}${L("M84 157q5-6 10 0t10 0", 4.8)}<path d="M150 92q9 12 0 17-9-5 0-17z" fill="#7cc6ec"/>`,
    /* these two are for the rock clash */
    fierce: `${eyes(139, 2.4, -2.6)}<path d="M54 112l34 13v-14l-32-12zM134 112l-34 13v-14l32-12z" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><rect x="76" y="151" width="36" height="15" rx="5" fill="#fff" stroke="${INK}" stroke-width="4"/>${L("M85 152v13M94 152v13M103 152v13M77 158.500h34", 2.6)}`,
    scared: `${[70, 118].map(x => `<ellipse cx="${x}" cy="136" rx="15" ry="17" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="${x + 1}" cy="137" r="5" fill="${INK}"/>`).join("")}${L("M52 113q9-9 19-7M136 113q-9-9-19-7", 4.8)}<ellipse cx="94" cy="163" rx="10" ry="8" fill="#7c2f3b" stroke="${INK}" stroke-width="4"/><path d="M150 88q9 12 0 17-9-5 0-17z" fill="#7cc6ec"/>`
  };
  const PROP = {
    cap: `<g transform="translate(2 28) rotate(-3 110 46)"><path d="M78 36q32-14 64 0v14q-32-13-64 0z" fill="#23495e"/><path d="M110 8l56 20-56 20-56-20z" fill="#33708f"/><path d="M54 28l56 20 56-20v5l-56 20-56-20z" fill="#23495e"/><path d="M110 28l42 10v18" fill="none" stroke="#f3c64f" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/><circle cx="152" cy="59" r="5" fill="#f3c64f"/></g>`,
    phones: `<g><path d="M33 138Q28 56 110 56t79 78" fill="none" stroke="#33708f" stroke-width="8" stroke-linecap="round"/><rect x="21" y="118" width="22" height="42" rx="11" fill="#f09a84"/><rect x="178" y="114" width="22" height="42" rx="11" fill="#f09a84"/></g>`,
    glasses: `<g fill="rgb(255 255 255 / .28)" stroke="#33708f" stroke-width="4.500"><circle cx="70" cy="136" r="17"/><circle cx="118" cy="136" r="17"/><path d="M87 133q7-5 14 0" fill="none"/></g>`,
    zzz: `<g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M160 52h14l-14 17h14"/><path d="M184 22h10l-10 13h10"/></g>`,
    tie: `<g><path d="M84 171l10 4 10-4-3 10H87z" fill="#33708f"/><path d="M90 181h8l7 21-11 8-11-8z" fill="#3f86a8"/><path d="M88.500 189l11 5M86 197l14 6" stroke="#dcecf3" stroke-width="2.600"/></g>`,
    watch: `<g transform="translate(6 -2)"><path d="M22 150h12v10H22z" fill="#cf6f56"/><circle cx="28" cy="181" r="24" fill="#f09a84"/><circle cx="28" cy="181" r="17" fill="#fff"/><path d="M28 171v10l7 5" fill="none" stroke="#26303a" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/></g>`,
    crown: `<g transform="translate(2 40)"><path d="M82 34l-6-26 18 12 16-19 16 19 18-12-6 26q-28-9-56 0z" fill="#f7cf5e"/><path d="M82 34q28-9 56 0l1-7q-29-9-58 0z" fill="#dba62f"/><circle cx="110" cy="18" r="4.500" fill="#f09a84"/></g>`
  };
  const BODY = "M29 148c-3-42 31-76 80-78 51-2 83 32 81 76-2 39-35 57-83 57s-75-18-78-55z";
  /* the plain stone: its stripes, light, shade and speckles */
  const PLAIN = `<path d="M20 150c20 40 160 44 182-14v80H20z" fill="#8c99a9"/><path d="M130 56q28 64-10 156h17q36-88 10-156z" fill="#e2e8ee"/><path d="M157 62q26 62-4 146h7q30-80 4-146z" fill="#e2e8ee"/><path d="M29 148c-3-42 31-76 80-78 20-1 37 4 50 12-60-14-116 14-124 86q-5-9-6-20z" fill="#c3cdd7"/><g fill="#7c8898"><circle cx="92" cy="88" r="3"/><circle cx="110" cy="98" r="2.200"/><circle cx="48" cy="172" r="3"/><circle cx="112" cy="188" r="3"/><circle cx="178" cy="126" r="3.200"/><circle cx="176" cy="164" r="2.400"/></g>`;
  /* a hat takes the place of a cap or headphones, a crown takes the place of a hat, and nothing is drawn twice in the same spot */
  const HEAD = { cap: 1, phones: 1 }, NIGHT = /edge|space|moon|planets|stars/;
  function fits(l, prop) { if (!l) return [l, prop]; if (prop === "crown") return [Object.assign({}, l, { hat: "" }), prop]; if ((HEAD[prop] && l.hat) || (prop === "tie" && (l.coat || l.more.includes("trees"))) || (prop === "watch" && l.more.includes("peaks"))) return [l, ""]; return [l, prop]; }
  /* mood: open, happy, sleep, think, oops, fierce, scared. o: prop, wear (everything from one place in wear.js), look (a mix of pieces, or 0 for none. Left out, it's
     the one you chose), rock (one from rocks.js, or whichever Pebble is now), hid (show only the shape), up (jumping out of the water), cls, on (the
     stones it's standing on, from tower.js) */
  function draw(mood, o) {
    o = o || {}; const id = "pb" + (++n), on = o.on, up = o.up && !on, [look, prop] = fits(o.wear ? Wear.all(o.wear) : o.look === undefined ? Wear.mine() : o.look, o.prop), W = look ? Wear.layers(look) : {}, tall = look ? Wear.tall(look) : "", night = NIGHT.test(o.wear), G = o.rock ? Rocks.get(o.rock) : Rocks.now(), d = G.d || BODY, [c1, c2] = G.cheeks || [50, 136];
    if (on) return `<svg class="peb perched ${tall} ${o.cls || ""} ${mood}" viewBox="0 0 220 ${Math.round(214 + on.h)}" aria-hidden="true"><g class="pile">${on.old}</g><g class="fall">${on.last}${inner(mood, { prop: o.prop, wear: o.wear, look: o.look, rock: o.rock, hid: o.hid })}</g></svg>`;
    /* an umbrella or a tall hat needs more room, so the picture gets bigger round it */
    return `<svg class="peb ${o.cls || ""} ${mood}" viewBox="${o.free || !tall || /mini|face/.test(o.cls) ? "0 0 220 214" : tall === "in-clouds" ? "-30 -80 280 294" : "-26 -58 272 272"}" aria-hidden="true"><defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs>
      <ellipse cx="110" cy="205" rx="${up ? 52 : 76}" ry="7" class="sh"/>
      ${up ? `<g class="splash"><path d="M30 196q-14-12-12-34 16 10 22 30zM190 196q14-12 12-34-16 10-22 30zM58 202q-14-4-20-18 16 0 26 14zM162 202q14-4 20-18-16 0-26 14z"/><circle cx="14" cy="142" r="6"/><circle cx="206" cy="142" r="6"/><circle cx="32" cy="150" r="3.500"/><circle cx="190" cy="126" r="4"/></g>` : ""}
      <g class="bod"${up ? ` transform="translate(0 -16)"` : ""}><g${o.hid ? ` class="hid${night ? " night" : ""}"` : ""}>${W.under || ""}${G.under || ""}<path d="${d}" fill="${G.base || "#aab6c3"}"/><g clip-path="url(#${id})">${G.inside || PLAIN}${W.body || ""}</g>
        ${G.d ? G.shine || "" : L("M52 106q14-17 34-22", 7, "#e6ecf1")}<g fill="${G.cheek || "#ff9d9d"}" opacity=".72"><ellipse cx="${c1}" cy="153" rx="9" ry="6"/><ellipse cx="${c2}" cy="153" rx="9" ry="6"/></g>
        ${FACE[mood] || FACE.open}${o.hid ? "" : G.over || ""}${W.over || ""}</g>${o.hid ? `<text class="q" x="108" y="162">?</text>` : ""}${prop ? (look && look.hat && prop === "zzz" ? `<g transform="translate(66 -34)"${night || o.night ? ` color="#fff"` : ""}>${PROP.zzz}</g>` : PROP[prop]) : ""}</g></svg>`;
  }
  /* just the stone, close up, for the logo and small places */
  const head = (mood, cls) => draw(mood || "open", { look: 0, cls: "face " + (cls || "") }).replace('viewBox="0 0 220 214"', 'viewBox="24 60 172 148"');

  /* ---------- the river: day in the light theme, night in the dark one ---------- */
  const cloud = (x, y, s, c) => `<g class="cloud ${c}"><path transform="translate(${x} ${y}) scale(${s})" d="M14 40a14 14 0 010-28 20 20 0 0137-4 16 16 0 0125 10 11 11 0 01-2 22z"/></g>`;
  const reed = (x, y, h) => `<path d="M${x} ${y}q-3-${h * .6} 2-${h}M${x + 9} ${y}q1-${h * .5} 9-${h * .78}M${x - 8} ${y}q-3-${h * .4}-11-${h * .62}"/>`, tip = (x, y, h) => `<rect x="${x - 2}" y="${y - h - 12}" width="8" height="22" rx="4"/>`;
  const wave = (x, y, w) => `<path d="M${x} ${y}q${w / 8}-6 ${w / 4} 0t${w / 4} 0 ${w / 4} 0 ${w / 4} 0"/>`;

  /* ---------- the far bank, at the end of the day's stepping stones ---------- */
  const inner = (mood, o) => draw(mood, o).replace(/<svg[^>]*>|<\/svg>/g, "").replace(/<ellipse[^>]*class="sh"\/>/, "");
  const shore = across => `<svg class="shore" viewBox="0 0 130 110" aria-hidden="true"><path class="wet" d="M4 88q28-14 61-14t61 14q-14 16-61 16T4 88z"/><path class="bank" d="M14 82q8-20 51-20t51 20q-10 14-51 14T14 82z"/><path class="grass" d="M22 74q16-12 43-12t43 12q-20-5-43-5t-43 5z"/>
      ${across ? `<g transform="translate(26 -2) scale(.36)">${inner("happy")}</g>` : ""}<g class="reeds"><path d="M104 74q-2-20 2-34M110 76q1-14 8-24M98 75q-3-12-8-18"/></g><g class="tips"><rect x="102" y="26" width="8" height="19" rx="4"/></g>${across ? "" : `<g class="flag"><path class="pole" d="M46 72V28"/><path class="cloth" d="M46 28q14-7 28 1-14 5-9 14-10-3-19 2z"/></g>`}</svg>`;

  /* ---------- a stone, and a small stack of them ---------- */
  const STONE = [["#93a1b1", "#75849a"], ["#cdbca8", "#b09d87"], ["#8fb6ab", "#709a8e"], ["#c9a795", "#ab8674"], ["#a9b9cf", "#8798b3"], ["#b7acc6", "#978aab"]];
  const one = (x, y, w, h, c, k) => `<g><path d="M${x - w} ${y}c0-${h * .8} ${w * .5}-${h} ${w}-${h}s${w} ${h * .28} ${w} ${h}-${w * .45} ${h * .8}-${w} ${h * .8}-${w}-${h * .1}-${w}-${h * .8}z" fill="${c[0]}"/><path d="M${x - w} ${y}c0 ${h * .7} ${w * .45} ${h * .8} ${w} ${h * .8}s${w}-${h * .1} ${w}-${h * .8}q-${w * .3} ${h * .46}-${w} ${h * .46}t-${w}-${h * .46}z" fill="${c[1]}"/>${k || ""}</g>`;
  function stack(k, turn) {
    let y = 122, s = ""; const W = [42, 37, 32, 27.5, 23, 19], X = [0, 3, -3, 2, -2, 1]; for (let i = 0; i < k; i++) { const h = 13 - i * .5; s += one(50 + X[i], y, W[i], h, STONE[(i + turn) % 6]); y -= h * 1.66; } return s;
  }

  /* ---------- the same river from six places: the picture across the top of each main page ---------- */
  const pine = (x, y, h) => `<path d="M${x - h * .3} ${y}l${h * .3}-${h * .62} ${h * .3} ${h * .62}zM${x - h * .22} ${y - h * .36}l${h * .22}-${h * .64} ${h * .22} ${h * .64}z"/>`;
  const tower = (x, w, h, c) => `<path class="${c}" d="M${x} 152V${152 - h}h${w}v${h}z"/>${c === "t1" ? "" : `<g class="lit">${Array.from({ length: Math.floor((h - 14) / 13) }, (_, r) => Array.from({ length: Math.floor((w - 6) / 10) }, (_, k) => ((x + r * 3 + k * 5) % 4 ? `<path d="M${x + 6 + k * 10} ${152 - h + 9 + r * 13}h5v6h-5z"/>` : "")).join("")).join("")}</g>`}`;
  const VIEW = {
    tests: `<circle class="sun" cx="610" cy="44" r="21"/>${cloud(660, 26, .7, "a")}<path class="m1" d="M330 152c60-40 120-62 190-40s100 20 160-14 130-34 220 6v60H330z"/><path class="m2" d="M260 156c120-30 240-32 340-14s200 0 300-14v36H260z"/><g class="trees">${pine(560, 142, 34)}${pine(582, 143, 44)}${pine(604, 144, 30)}</g>`,
    firms: `<circle class="sun" cx="560" cy="62" r="26"/>${[[470, 34, 50], [520, 28, 74], [566, 40, 58], [640, 30, 92], [700, 44, 70], [780, 36, 100], [850, 50, 64]].map(b => tower(...b, "t1")).join("")}${[[492, 36, 36], [546, 34, 52], [604, 42, 44], [664, 36, 66], [724, 44, 48], [812, 40, 58]].map(b => tower(...b, "t2")).join("")}<path class="m2" d="M380 154c120-8 330-8 520-3v14H380z"/>`,
    learn: `<circle class="sun" cx="640" cy="50" r="19"/><path class="m1" d="M300 154c90-44 170-60 270-34s210-10 330-30v70H300z"/><g class="far">${[430, 462, 500, 532, 574, 614, 650, 700, 742, 790, 836, 876].map((x, i) => pine(x, 150, 44 + i * 7 % 24)).join("")}</g><g class="trees">${[448, 486, 552, 594, 676, 720, 766, 858].map((x, i) => pine(x, 157, 56 + i * 11 % 30)).join("")}</g><path class="m2" d="M340 160c160-14 360-12 560-6v12H340z"/>`,
    video: `<circle class="sun" cx="560" cy="128" r="40"/>${cloud(390, 30, .6, "a")}${cloud(650, 20, .75, "b")}<path class="m1" d="M380 152c50-34 90-40 140-10zM600 152c60-60 130-76 190-34s80 20 110 10v26H600z"/><path class="m2" d="M260 156c90-20 170-22 240-6 120 10 260-22 400-10v24H260z"/>`,
    results: `${cloud(450, 24, .7, "a")}<path class="m1" d="M400 154l96-84 46 38 86-90 92 88 40-34 140 82z"/><path class="snow" d="M628 18l-30 31 14-4 12 10 12-12 14 8 11-3z"/><path class="m2" d="M280 156c120-26 230-30 330-14s200-6 290-16v36H280z"/>`,
    practice: `<circle class="sun" cx="470" cy="50" r="20"/>${cloud(700, 26, .6, "a")}<path class="m1" d="M330 156c60-46 140-66 220-44s120 18 180-10 120-28 170-4v70H330z"/><path class="m2" d="M270 158c110-32 230-36 330-16s190 2 300-18v42H270z"/><g class="trees">${pine(498, 144, 32)}${pine(518, 146, 42)}</g><path class="pole" d="M640 146V46"/><g class="board"><path class="b1" d="M622 52h50l12 9-12 9h-50z"/><path class="b2" d="M658 76h-50l-12 9 12 9h50z"/><path class="b3" d="M622 100h44l12 9-12 9h-44z"/></g>`,
    prep: `<circle class="sun" cx="560" cy="46" r="20"/>${cloud(660, 22, .65, "b")}<path class="m1" d="M340 154c70-50 150-64 220-36s120 6 180-26 110-20 160 0v70H340z"/><path class="m2" d="M280 158c110-34 220-38 320-18s190 0 300-24v50H280z"/><path class="road" d="M470 160c40-10 90-6 84-18s-60-6-46-16 70 0 84-14"/><path class="pole" d="M592 112V78"/><path class="cloth" d="M592 78q13-7 26 1-13 5-8 13-9-3-18 2z"/>`
  };
  const cairn = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${stack(5, 1)}</g>`;
  function view(place) {
    const steps = place === "tests" ? `<g class="steps"><ellipse cx="668" cy="190" rx="22" ry="7"/><ellipse cx="622" cy="179" rx="17" ry="5.500"/><ellipse cx="584" cy="170" rx="13" ry="4.200"/><ellipse cx="554" cy="163" rx="9" ry="3"/></g>` : place === "video" ? `<g class="glow">${[[560, 161, 62], [560, 172, 44], [560, 183, 28]].map(([x, y, w]) => `<rect x="${x - w / 2}" y="${y}" width="${w}" height="4.500" rx="2.200"/>`).join("")}</g>` : "";
    return `<svg class="river" viewBox="0 0 900 210" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><g class="stars"><circle cx="420" cy="40" r="2"/><circle cx="505" cy="22" r="1.600"/><circle cx="590" cy="16" r="1.600"/><circle cx="720" cy="14" r="2"/><circle cx="846" cy="30" r="1.800"/></g>${VIEW[place]}
      <path class="water" d="M0 158c200-8 420 6 900-6v60H0z"/><path class="deep" d="M0 186c220 14 420-8 900 6v20H0z"/><g class="ripples"><g class="a">${wave(60, 174, 70)}${wave(300, 168, 56)}${wave(470, 178, 60)}</g><g class="b">${wave(170, 196, 70)}${wave(400, 198, 64)}</g></g>${steps}
      <path class="bank" d="M664 212c20-20 50-32 100-35s94-2 136 3v32z"/><path class="bank2" d="M690 212c34-13 70-17 120-17s70 1 90 4v13z"/>${place === "results" ? cairn(652, 118, .72) : ""}<g class="reeds">${reed(884, 196, 44)}</g><g class="tips">${tip(884, 196, 44)}</g></svg>`;
  }
  /* title, a line about the page, and Pebble dressed for it */
  const band = (place, title, lead, mood, prop) => `<header class="page band b-${place}">${view(place)}<div><h1>${title}</h1><p class="lead">${lead}</p></div>${draw(mood || "open", { prop })}</header>`;

  /* ---------- a few words, never the same one twice in a row ---------- */
  const SAY = { good: ["Nice", "Got it", "Solid", "That's it", "Rock solid", "Yes"], bad: ["Not quite", "Close, but no", "Nearly", "Not this time"] };
  const say = (kind, i) => SAY[kind][i % SAY[kind].length];

  /* ---------- confetti for a new best or a strong score: little coloured stones ---------- */
  function party() {
    if (UI.still() || !document.body.animate) return; const box = document.createElement("div"); box.className = "confetti"; box.setAttribute("aria-hidden", "true");
    const C = ["#f3c64f", "#f09a84", "#6fb7e6", "#8fc7b6", "#b09ae8", "#aab6c3"]; for (let i = 0; i < 46; i++) { const b = document.createElement("i"); b.style.cssText = `left:${Math.random() * 100}%;background:${C[i % 6]};width:${9 + i % 4 * 2}px`; box.appendChild(b); }
    document.body.appendChild(box); [...box.children].forEach(b => b.animate([{ transform: "translateY(-20px) rotate(0)" }, { transform: `translate(${Math.random() * 120 - 60}px, 105vh) rotate(${Math.random() * 900 - 450}deg)` }], { duration: 1500 + Math.random() * 1300, delay: Math.random() * 300, easing: "cubic-bezier(.3,.3,.6,1)", fill: "both" }));
    setTimeout(() => box.remove(), 3300);
  }
  return { draw, head, band, shore, one, STONE, say, party };
})();
