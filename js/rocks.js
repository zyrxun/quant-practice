/* The rocks Pebble can turn into. One turns up inside a stone at certain heights of the tower, and once found you can choose it on the "Dress up Pebble" page.
   Each is drawn in Pebble's own space, 220 across, and fills roughly the same room as the plain stone (29 to 190 and 70 to 203) so that every
   outfit in wear.js still fits. The face sits a little to the left, so the flat front of each cut stone does too. */
window.Rocks = (function () {
  "use strict";
  const r1 = v => Math.round(v * 10) / 10, poly = p => `M${p.map(q => q.map(r1).join(" ")).join("L")}z`;
  /* a shape with its corners rounded off */
  const soft = (p, r) => p.map((b, i) => { const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length], cut = q => { const d = Math.hypot(q[0] - b[0], q[1] - b[1]), k = Math.min(r / d, .45); return `${r1(b[0] + (q[0] - b[0]) * k)} ${r1(b[1] + (q[1] - b[1]) * k)}`; }; return `${i ? "L" : "M"}${cut(a)}Q${b.map(r1).join(" ")} ${cut(c)}`; }).join("") + "z";
  /* the same shape, smaller, round a point */
  const into = (p, k, x, y, ky) => p.map(q => [x + (q[0] - x) * k, y + (q[1] - y) * (ky || k)]);
  /* the sloping faces between two rings of points, lit from the top left. c runs from darkest to lightest */
  const faces = (out, inn, c) => { const turn = out.reduce((s, a, i) => { const b = out[(i + 1) % out.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) < 0 ? -1 : 1; return out.map((a, i) => { const j = (i + 1) % out.length, b = out[j], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, lit = turn * ((dy / d) * -.55 + (-dx / d) * -.83); return `<path d="${poly([a, b, inn[j], inn[i]])}" fill="${c[Math.max(0, Math.min(c.length - 1, Math.round((lit + 1) / 2 * (c.length - 1))))]}"/>`; }).join(""); };
  const spark = (x, y, r, more) => `<g class="w-tw ${more || ""}"><path d="M${x} ${y - r}q${r * .14} ${r * .86} ${r} ${r}-${r * .86} ${r * .14}-${r} ${r}-${r * .14}-${r * .86}-${r}-${r} ${r * .86}-${r * .14} ${r}-${r}z" fill="#fff"/></g>`;
  /* light sliding across a polished stone */
  const sweep = o => `<g class="g-sweep"><path d="M-60 220L30 40h26L-34 220zM-18 220L72 40h9L-9 220z" fill="#fff" opacity="${o || .4}"/></g>`;

  const EMERALD = [[66, 70], [156, 70], [192, 106], [192, 168], [156, 204], [66, 204], [28, 168], [28, 106]];
  const RUBY = [[108, 92], [88, 74], [60, 68], [36, 82], [25, 110], [34, 144], [62, 176], [98, 205], [122, 205], [158, 176], [186, 144], [195, 110], [184, 82], [160, 68], [130, 74]];
  const SAPPHIRE = [[66, 70], [154, 70], [198, 136], [156, 204], [64, 204], [22, 136]];
  const DIAMOND = [[60, 70], [160, 70], [201, 115], [140, 206], [80, 206], [19, 115]];
  const METEOR = [[52, 82], [92, 68], [136, 72], [174, 92], [192, 130], [184, 172], [150, 200], [100, 206], [54, 196], [28, 162], [28, 116]];
  const GEODE = [[60, 80], [98, 68], [142, 72], [178, 94], [194, 132], [184, 174], [150, 200], [104, 206], [58, 198], [30, 168], [24, 126], [38, 96]];

  /* id, the height it's found at, its name, what to call one, the shape, and what's drawn: behind it, inside its edge, and on top of it. low and
     high are the two colours of its stone in the tower */
  const LIST = [
    { id: "pebble", from: 0, name: "Pebble", one: "a pebble", low: "#8c99a9", high: "#aab6c3" },
    { id: "amber", from: 5, name: "Amber", one: "some amber", low: "#cf7f1e", high: "#f4b244", cheek: "#ee7d4a",
      d: "M26 162c-5-28 12-42 24-62 9-16 24-31 50-31 30 0 40 20 56 34 22 18 40 34 38 62-3 30-42 40-86 40-46 0-77-11-82-43z", base: "#f3ad3d",
      inside: `<path d="M14 168c26 30 144 34 190-22v70H14z" fill="#dc8f27"/><path d="M128 60c34 40 38 104 6 156h70V100z" fill="#e39a2e"/><path d="M26 162c-5-28 12-42 24-62 9-16 24-31 50-31 10 0 18 2 25 6-54 0-84 44-92 108z" fill="#fbcf74"/><g fill="#ffe3a3" opacity=".9"><circle cx="152" cy="116" r="5"/><circle cx="164" cy="130" r="3"/><circle cx="146" cy="180" r="4"/><circle cx="44" cy="180" r="3.500"/></g>
        <g transform="rotate(-24 164 156)"><path d="M144 156q20-18 42 0-22 18-42 0z" fill="#b3741c"/><path d="M144 156q20-18 42 0z" fill="#c98a2a"/><path d="M137 157l46-1M156 156l5-6M156 156l5 6M166 156l5-6M166 156l5 6" stroke="#8a5212" stroke-width="2.200" stroke-linecap="round" fill="none"/></g>${sweep(.34)}`,
      shine: `<path d="M56 112q14-24 38-30" fill="none" stroke="#fff1cf" stroke-width="8" stroke-linecap="round"/>` },
    { id: "quartz", from: 12, name: "Rose quartz", one: "a rose quartz", low: "#d9799c", high: "#f5afc8", cheek: "#ef6f96",
      d: soft([[76, 74], [106, 54], [138, 72], [148, 96], [172, 92], [196, 126], [186, 178], [156, 204], [62, 204], [32, 178], [18, 124], [42, 88], [66, 98]], 7), base: "#f6b4cb",
      inside: `<path d="M66 98L76 74 106 54 110 88 100 206H60z" fill="#fbd0df"/><path d="M106 54L138 72 152 110 146 206H98L110 88z" fill="#f7bcd1"/><path d="M148 96L172 92 176 130 160 206H142L152 110z" fill="#ea97b5"/><path d="M172 92L196 126 186 178 156 204 176 130z" fill="#d9799c"/><path d="M42 88L66 98 60 206 32 178 40 128z" fill="#f7bcd1"/><path d="M18 124L42 88 40 128 34 182z" fill="#fde3ec"/><path d="M14 176q90 34 190-6v40H14z" fill="#d9799c" opacity=".42"/>${sweep(.42)}`,
      shine: `<path d="M84 84l16-12" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>` },
    { id: "emerald", from: 30, name: "Emerald", one: "an emerald", low: "#1f8f60", high: "#55cf9b", cheek: "#f59a94",
      d: soft(EMERALD, 8), base: "#3dbd87",
      inside: `${faces(EMERALD, into(EMERALD, .86, 104, 137), ["#176b48", "#1f8f60", "#2fae78", "#7fe0b6", "#b5f2d6"])}${faces(into(EMERALD, .86, 104, 137), into(EMERALD, .7, 99, 137), ["#1f8f60", "#29a06e", "#3dbd87", "#66d3a6", "#8fe6c1"])}<path d="${poly(into(EMERALD, .7, 99, 137))}" fill="#52cc98"/>${sweep(.36)}`,
      shine: `<path d="M56 108l20-18M54 124l8-8" fill="none" stroke="#dffbef" stroke-width="6" stroke-linecap="round"/>` },
    { id: "ruby", from: 50, name: "Ruby", one: "a ruby", low: "#b92747", high: "#f2657f", cheek: "#ffc0c0",
      d: soft(RUBY, 10), base: "#e84c69",
      inside: `${faces(RUBY, into(RUBY, .68, 97, 136, .72), ["#8f1733", "#b92747", "#d63a58", "#f58297", "#ffb3bf"])}<path d="${poly(into(RUBY, .68, 97, 136, .72))}" fill="#f0627c"/>${sweep(.36)}`,
      shine: `<path d="M42 112q0-18 16-26" fill="none" stroke="#ffe1e5" stroke-width="7" stroke-linecap="round"/>` },
    { id: "sapphire", from: 80, name: "Sapphire", one: "a sapphire", low: "#2a62bd", high: "#74b0f5", cheek: "#f6a3b4",
      d: soft(SAPPHIRE, 10), base: "#4f92e6",
      inside: `${faces(SAPPHIRE, into(SAPPHIRE, .74, 99, 137), ["#1d4a96", "#2a62bd", "#3b7bd6", "#83bbf8", "#bcdcff"])}<path d="${poly(into(SAPPHIRE, .74, 99, 137))}" fill="#66a6f2"/><path d="M64 88l-26 47h30l22-47zM100 88h14l-22 47H78z" fill="#fff" opacity=".16"/>${sweep(.36)}`,
      shine: `<path d="M48 120l18-28" fill="none" stroke="#e8f4ff" stroke-width="7" stroke-linecap="round"/>` },
    { id: "diamond", from: 125, name: "Diamond", one: "a diamond", low: "#8ccbe8", high: "#dcf4fd", cheek: "#f7a1ad", cheeks: [58, 130],
      d: soft(DIAMOND, 7), base: "#cdeefb",
      inside: `<path d="M60 70L19 115H70z" fill="#f3fcff"/><path d="M60 70h50L70 115z" fill="#c3e9f8"/><path d="M110 70L70 115h80z" fill="#e9f9ff"/><path d="M110 70h50l-10 45z" fill="#a9dcf2"/><path d="M160 70l41 45h-51z" fill="#8ccbe8"/><path d="M19 115h30l38 92h-9z" fill="#a9dcf2"/><path d="M49 115h107l-28 92H87z" fill="#dff5fe"/><path d="M156 115h45l-61 92h-12z" fill="#7fc0e0"/><path d="M156 115h24l-46 92h-6z" fill="#a3d8ef"/><path d="M19 115h182" stroke="#fff" stroke-width="3" opacity=".9"/>${sweep(.75)}`,
      over: `${spark(188, 84, 13)}${spark(30, 88, 9, "d2")}${spark(170, 176, 8, "d3")}` },
    { id: "gold", from: 185, name: "Gold nugget", one: "a gold nugget", low: "#c8901f", high: "#ffd95e", cheek: "#ef8a55",
      d: "M34 170c-15-10-12-30-2-38-8-21 5-42 27-44 8-17 34-24 52-13 19-9 44-1 50 17 21 3 34 23 27 42 12 12 9 34-6 40-4 20-28 32-46 26-14 9-34 11-48 2-20 7-44-2-47-20-1-5-3-9-7-12z", base: "#f8cb4b",
      inside: `<path d="M20 172q20 6 32-4 10 16 30 10 12 12 30 2 18 8 32-6 18 4 26-12 14-2 18-16l12 6v60H20z" fill="#dba02a"/><path d="M160 92q16 22 6 42 16 14 4 36l34-8V96z" fill="#e6b037"/><path d="M34 132c-8-21 5-42 27-44 8-17 34-24 52-13-22 4-34 10-40 22-22 4-32 16-30 34-6 6-8 12-7 20q-6-10-2-19z" fill="#ffea9c"/><g fill="none" stroke="#c8901f" stroke-width="3" stroke-linecap="round" opacity=".7"><path d="M150 108q8 4 10 12M152 176q10-2 14-10M60 184q8 4 16 0M44 166q-4-4-4-10"/></g>${sweep(.55)}`,
      shine: `<path d="M50 118q4-14 18-18M90 88q8-6 16-4" fill="none" stroke="#fffbe6" stroke-width="7" stroke-linecap="round"/>`, over: `${spark(176, 90, 12)}${spark(36, 92, 8, "d2")}` },
    { id: "meteor", from: 265, name: "Meteorite", one: "a meteorite", low: "#6c5f7d", high: "#ff9a4a", cheek: "#ff9d7a",
      d: soft(METEOR, 9), base: "#a294b4",
      under: `<g class="g-flame"><path d="M110 70C150 62 196 30 232-20c4 26 2 44-6 62 10-4 18-6 28-6-10 40-30 70-52 92 8 0 14-2 22-4-12 26-30 42-56 56z" fill="#f2703a"/><path d="M120 78C158 70 190 46 216 14c0 22-6 38-14 52 8-2 14-2 22-2-10 30-26 52-46 70 6 0 10 0 16-2-8 18-20 30-38 38z" fill="#fbb84a"/></g>`,
      inside: `<path d="M20 160q90 50 186-18v74H20z" fill="#7c6e90"/><path d="M144 66q34 60 0 144h66V80z" fill="#8a7c9e"/><path d="M52 82L92 68l22 1c-40 12-68 42-76 92l-10 1V116z" fill="#bdb1cc"/><g fill="#7c6e90"><ellipse cx="156" cy="112" rx="13" ry="11"/><ellipse cx="168" cy="150" rx="9" ry="8"/><ellipse cx="60" cy="184" rx="10" ry="7"/><ellipse cx="96" cy="90" rx="9" ry="6"/></g><g fill="#65587a"><path d="M144 110a13 11 0 0124-5q-14-4-24 5zM160 148a9 8 0 0116-3q-9-3-16 3z"/></g><g class="g-ember" fill="none" stroke="#ffb35c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M192 126l-16 6-6 14M150 200l-4-16 10-10M176 92l-10 6 2 10M36 170l12-4"/></g>` },
    { id: "geode", from: 365, name: "Geode", one: "a geode", low: "#7d5bb8", high: "#c9a8f2", cheek: "#ee8fbd",
      d: soft(GEODE, 10), base: "#8a6f5c",
      inside: `<path d="M20 160q90 60 186-18v74H20z" fill="#705846"/><path d="M60 80L98 68l24 2c-46 10-78 40-86 92l-10-30 12-36z" fill="#a78b75"/><path d="${soft(into(GEODE, .89, 106, 138), 14)}" fill="#efe3f7"/><path d="${soft(into(GEODE, .83, 105, 138), 14)}" fill="#8d63cf"/>${Array.from({ length: 22 }, (_, i) => { const a = i / 22 * Math.PI * 2, b = a + .16, c = a - .16, k = i % 2 ? .74 : .66, X = (t, q) => r1(103 + Math.cos(t) * 74 * q), Y = (t, q) => r1(138 + Math.sin(t) * 60 * q); return `<path d="M${X(c, .98)} ${Y(c, .98)}L${X(a, k)} ${Y(a, k)} ${X(b, .98)} ${Y(b, .98)}z" fill="${["#b48eea", "#7447b8", "#cdb0f5"][i % 3]}"/>`; }).join("")}<ellipse cx="96" cy="140" rx="57" ry="43" fill="#dcc6fa"/><ellipse cx="90" cy="134" rx="46" ry="33" fill="#ebdcff"/>${sweep(.45)}`,
      over: `${spark(160, 104, 10)}${spark(150, 178, 8, "d2")}` },
    { id: "opal", from: 500, name: "Rainbow opal", one: "a rainbow opal", low: "#9fb8ea", high: "#fbd3ea", cheek: "#f58bab",
      d: "M22 138c0-40 38-69 88-69s88 27 88 67-36 68-88 68-88-24-88-66z", base: "#eef0fb",
      inside: `<g class="g-opal"><path d="M-10 90Q40 40 120 50q14 30-20 44-40 6-62 40-30 10-48-44z" fill="#ff9fc4"/><path d="M112 50q60 0 100 50-24 26-56 14-10-22-38-22-18-20-6-42z" fill="#7fd0fa"/><path d="M212 96q20 60-24 112-30-10-26-40-18-16-8-46 30-16 58-26z" fill="#ab95f5"/><path d="M190 208q-60 30-116 6 8-28 38-28 26-24 52-16 20 14 26 38z" fill="#7fe3b8"/><path d="M80 216q-76 0-92-70 16-28 48-18 10 34 34 44 22 16 10 44z" fill="#ffd36b"/><path d="M60 72q18-10 34 0-10 16-34 18zM168 122q16-6 24 8-10 14-24 8zM128 190q14-10 28 0-10 12-28 8zM34 150q12-10 22 2-6 14-20 12z" fill="#fff" opacity=".55"/></g><ellipse cx="96" cy="140" rx="62" ry="43" fill="#fff" opacity=".38"/><ellipse cx="95" cy="141" rx="52" ry="33" fill="#fff" opacity=".5"/><path d="M22 160q88 54 176-10v60H22z" fill="#6f7fd8" opacity=".16"/>${sweep(.6)}`,
      shine: `<path d="M44 114q14-22 38-28" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`, over: `${spark(186, 82, 12)}${spark(34, 86, 9, "d2")}${spark(188, 184, 9, "d3")}` }
  ];
  const get = id => LIST.find(r => r.id === id) || LIST[0], at = n => LIST.find(r => r.from && r.from === n), nextOf = n => LIST.find(r => r.from > n);
  /* the one Pebble is now. Anything not found yet falls back to the plain stone */
  const now = () => { const r = get(Store.look("prefs").rock); return r.from <= Tower.count() ? r : LIST[0]; };
  const pick = id => { const p = Store.get("prefs"); p.rock = id; Store.set("prefs", p); };
  /* a flat stone of the tower with something in it */
  const inTower = (r, x, y, w, h) => `<path d="${soft([[x - w, y], [x - w * .72, y - h], [x + w * .72, y - h], [x + w, y], [x + w * .66, y + h * .8], [x - w * .66, y + h * .8]], 4)}" fill="${r.high}"/><path d="${soft([[x - w, y], [x + w, y], [x + w * .66, y + h * .8], [x - w * .66, y + h * .8]], 4)}" fill="${r.low}"/><path d="M${x - w * .66} ${y - h * .9}L${x - w * .36} ${y}M${x + w * .66} ${y - h * .9}L${x + w * .36} ${y}M${x - w * .36} ${y}L${x} ${y - h * .9} ${x + w * .36} ${y}" fill="none" stroke="#fff" stroke-width="1.600" opacity=".6"/>${spark(x + w * .7, y - h * .7, h * .62)}`;
  return { LIST, get, at, nextOf, now, pick, inTower };
})();
