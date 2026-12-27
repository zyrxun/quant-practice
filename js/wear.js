/* Pebble's outfits, one for each place the tower climbs through. Each has up to four layers: what goes behind Pebble, what it wears on its body
   (cut to the shape of the stone), what goes on top, and the outfit's name. Drawn in Pebble's own space, 220 across, where the stone fills
   29 to 190 and 70 to 203, the eyes are at 136 and the mouth ends at 161. Parts that move carry a class that starts with w-. */
window.Wear = (function () {
  "use strict";
  const star = (x, y, r, c, more) => `<path ${more || ""} fill="${c}" d="M${x} ${y - r}${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .46 : r; return `L${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; }).join("")}z"/>`;
  /* clothes: everything below a curve that runs just under the mouth */
  const suit = (c, more, y) => `<path d="M14 ${(y || 0) + 152}Q96 ${(y || 0) + 190} 206 ${(y || 0) + 144}V222H14z" fill="${c}"/>${more || ""}`;
  const collar = (c, w, y) => `<path d="M27 ${(y || 0) + 156}Q96 ${(y || 0) + 189} 192 ${(y || 0) + 150}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const line = (d, c, w, more) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more || ""}/>`;
  const shine = "#fff";

  return {
    /* a straw hat with a daisy, and a red neckerchief */
    grass: {
      name: "Straw hat and neckerchief",
      body: `<path d="M14 158Q96 192 206 150V174Q100 208 14 178z" fill="#d9604c"/><g fill="#fff" opacity=".9"><circle cx="46" cy="178" r="3"/><circle cx="66" cy="186" r="3"/><circle cx="122" cy="187" r="3"/><circle cx="144" cy="182" r="3"/><circle cx="166" cy="175" r="3"/><circle cx="184" cy="166" r="3"/><circle cx="34" cy="170" r="3"/></g>`,
      over: `<path d="M92 184l-14 22 15-4 5 11 9-26z" fill="#c24f3d"/><path d="M96 184l17 20-15-1-3 11-10-26z" fill="#d9604c"/><ellipse cx="95" cy="184" rx="9" ry="7" fill="#e8796a"/>
        <path d="M22 98Q110 116 200 82q-6 16-30 24Q108 124 46 112 26 108 22 98z" fill="#7a5a26" opacity=".28"/>
        <path d="M12 92C6 76 40 74 62 74c40 4 70-2 92-12 26-6 58-10 58 4 0 20-52 36-100 38-52 2-96 0-100-12z" fill="#e9c46f"/>
        <path d="M12 92c4 12 48 14 100 12 48-2 100-18 100-38 2 26-50 46-100 48-54 2-98-6-100-22z" fill="#c99a41"/>
        <path d="M58 82C54 44 74 22 104 20c32-2 54 16 56 48-22 14-76 22-102 14z" fill="#f2d387"/>
        <path d="M124 22c22 6 35 22 36 46-8 5-20 9-34 12 8-22 8-42-2-58z" fill="#dcb45c"/>
        <g fill="none" stroke="#c99a41" stroke-width="2" opacity=".75"><path d="M62 58q44 10 94-8M68 42q38 8 80-6M82 29q24 4 50-4M84 24q-10 24-6 58M104 20q-2 34 0 63M126 23q8 24 6 54"/><path d="M30 88q80 14 166-18M40 97q74 8 146-16"/></g>
        <path d="M58 82c-1-6-1-12 0-17 30 8 74 2 100-12 2 5 2 10 2 15-22 14-76 22-102 14z" fill="#d9604c"/>
        <g><g fill="#fff"><circle cx="76" cy="62" r="7"/><circle cx="87" cy="67" r="7"/><circle cx="87" cy="79" r="7"/><circle cx="76" cy="84" r="7"/><circle cx="66" cy="78" r="7"/><circle cx="66" cy="67" r="7"/></g><circle cx="76.500" cy="73" r="7" fill="#f6b352"/></g>
        <g class="w-fly"><g transform="translate(168 30)"><g class="w-wing"><path d="M0 8c-4-14-20-16-20-5 0 8 10 12 20 5zM0 8c-12 0-18 12-9 15 6 2 10-6 9-15z" fill="#6fb7e6"/><path d="M0 8C4-6 20-8 20 3 20 11 10 15 0 8zM0 8c12 0 18 12 9 15-6 2-10-6-9-15z" fill="#93cbee"/></g><path d="M0 2v17" stroke="#26303a" stroke-width="3" stroke-linecap="round"/></g></g>`
    },
    /* an explorer's hat with a feather, and binoculars */
    trees: {
      name: "Explorer's hat and binoculars",
      body: `${line("M30 150Q58 186 94 190M192 146Q160 184 112 190", "#7a4d2c", 6)}`,
      over: `<g><path d="M66 172h26v28q-13 7-26 0z" fill="#3a4650"/><path d="M98 172h26v28q-13 7-26 0z" fill="#3a4650"/><path d="M90 176h10v13H90z" fill="#26303a"/><path d="M66 172h8v31q-5-1-8-3zM98 172h8v31q-5-1-8-3z" fill="#5d6c78"/><ellipse cx="79" cy="200" rx="14" ry="7" fill="#26303a"/><ellipse cx="111" cy="200" rx="14" ry="7" fill="#26303a"/><ellipse cx="79" cy="200" rx="10" ry="4.600" fill="#8fd0ea"/><ellipse cx="111" cy="200" rx="10" ry="4.600" fill="#8fd0ea"/><path d="M73 199q3-3 7-3M105 199q3-3 7-3" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M64 169h30v7H64zM96 169h30v7H96z" fill="#7a4d2c"/></g>
        <path d="M24 100Q110 116 198 84q-8 16-30 23-60 17-122 5-18-3-22-12z" fill="#1f3a28" opacity=".26"/>
        <g class="w-feather"><path d="M150 62C158 26 178 4 204-6c4 26-10 54-48 74z" fill="#e2604b"/><path d="M204-6c4 26-10 54-48 74 6-28 22-54 48-74z" fill="#c24f3d"/><path d="M152 70Q172 24 202-3" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/></g>
        <path d="M10 88c2-10 28-10 50-8 40 2 74-4 98-16 26-8 56-6 54 6-4 20-52 34-100 37-52 3-104-3-102-19z" fill="#6f8f4e"/>
        <path d="M10 88c6 14 52 14 102 12 46-2 92-14 100-30-2 22-50 38-100 41-54 3-104-5-102-23z" fill="#547038"/>
        <path d="M54 84C54 48 62 28 84 26c10-1 14 6 24 5 12-1 16-9 28-7 20 4 26 20 28 42-24 16-82 26-110 18z" fill="#88a862"/>
        <path d="M136 24c20 4 26 20 28 42-10 7-24 12-40 16 10-20 16-40 12-58z" fill="#6f8f4e"/><path d="M84 30q10 12 26 10t24-12" fill="none" stroke="#547038" stroke-width="4" stroke-linecap="round"/>
        <path d="M54 84c0-5 0-10 1-15 34 7 78 1 107-16 1 4 2 8 2 13-24 16-82 26-110 18z" fill="#7a4d2c"/><path d="M100 68l16-3 2 15-16 3z" fill="#f3c64f"/><path d="M105 72l7-1 1 6-7 1z" fill="#7a4d2c"/>`
    },
    /* a bobble hat, ski goggles and a long scarf */
    peaks: {
      name: "Bobble hat, goggles and scarf",
      body: `<path d="M14 156Q96 192 206 148V172Q100 212 14 180z" fill="#2f8f9d"/><g stroke="#f4f7f9" stroke-width="6" opacity=".92"><path d="M44 164l-6 22M74 172l-4 24M106 174l0 24M138 170l4 24M168 160l8 22"/></g>`,
      over: `<g class="w-tail"><path d="M148 172c10 4 16 4 24 0 8 16 20 20 34 40l-24 12c-6-16-26-28-34-52z" fill="#2f8f9d"/><path d="M165 186l17-9 5 7-17 10zM179 204l19-10 5 7-19 11z" fill="#f4f7f9"/><path d="M184 222l4 10M192 218l5 10M200 214l6 9" stroke="#24727d" stroke-width="4" stroke-linecap="round"/></g>
        <path d="M150 164q12 8 25 2 6 10-2 16-14 6-24-3-4-9 1-15z" fill="#24727d"/>
        <circle cx="106" cy="12" r="19" fill="#fff"/><g fill="#dce6ee"><circle cx="112" cy="20" r="7"/><circle cx="98" cy="20" r="5"/><circle cx="118" cy="9" r="5"/><circle cx="102" cy="3" r="4"/></g>
        <path d="M44 100C38 52 66 26 106 24c42-2 72 22 74 62-34 20-96 26-136 14z" fill="#f08a72"/><path d="M128 27c32 6 50 26 52 59-14 8-32 14-52 17 14-26 14-52 0-76z" fill="#d96f58"/>
        <g fill="none" stroke="#fff" stroke-width="7" opacity=".92"><path d="M52 62q10 9 20 1t20 2 20-3 20-1 20-6 18-3" stroke-linejoin="round"/></g>
        <path d="M40 104c-3-8-3-16 2-23 42 9 100 3 137-17 5 7 6 15 4 23-36 22-104 28-143 17z" fill="#fff"/><g stroke="#d3dde6" stroke-width="3" stroke-linecap="round"><path d="M56 87l-1 17M72 89v18M88 90l1 18M104 89l2 18M120 87l3 17M136 83l4 16M152 77l5 16M167 71l5 14"/></g>
        <g transform="rotate(-6 100 74)"><path d="M46 58h108q12 0 12 12v10q0 14-14 14h-32q-8 0-12-6t-8-6-8 6-12 6H50q-14 0-14-14V70q0-12 10-12z" fill="#26303a"/><path d="M50 64h100q9 0 9 8v7q0 9-10 9h-27q-5 0-9-6t-13-6-13 6-9 6H51q-9 0-9-9v-7q0-8 8-8z" fill="#f6b352"/><path d="M50 64h100q9 0 9 8v3q-60 8-117 0v-3q0-8 8-8z" fill="#f39d87"/><path class="w-glint" d="M58 67l-8 16M68 67l-9 19M136 66l-8 12" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"/></g>`
    },
    /* a yellow raincoat and an umbrella */
    clouds: {
      name: "Raincoat and umbrella",
      under: `<g class="w-brolly"><path d="M176 190L146-26" stroke="#7a4d2c" stroke-width="6" stroke-linecap="round"/><path d="M40-2C52-52 96-78 140-74c46 4 80 34 86 78-10-10-24-12-34-2-8-12-26-14-36-4-10-12-28-13-38-2-10-10-28-10-38 2-10-10-28-10-40 0z" fill="#e2604b"/><path d="M118-4c10-11 28-10 38 2C154-34 150-58 140-74c-16 16-24 42-22 70zM80-2c10-12 28-12 38-2-2-28 6-54 22-70-34 6-56 34-60 72z" fill="#fff"/><path d="M118-4c10-11 28-10 38 2C154-34 150-58 140-74c-16 16-24 42-22 70z" fill="#f08a72"/><path d="M192 2c10-10 24-8 34 2-6-44-40-74-86-78 30 14 48 42 52 76z" fill="#c24f3d"/><path d="M140-74l-1.500-11" stroke="#7a4d2c" stroke-width="5" stroke-linecap="round"/></g>`,
      body: suit("#f7c948", `<path d="M130 176q38-8 76-32v78h-70q6-22-6-46z" fill="#dda92c"/>${line("M97 174q-1 16 0 34", "#c08d1c", 3)}<g fill="#7a4d2c"><circle cx="105" cy="185" r="4"/><circle cx="105" cy="198" r="4"/></g>`) + collar("#fbdd7d", 9),
      over: `<path d="M20 106Q110 120 200 92q0 14-26 22-62 18-124 6-26-4-30-14z" fill="#7a5a10" opacity=".22"/><path d="M50 92C48 52 74 32 108 30c36-1 58 20 60 52-28 18-88 24-118 10z" fill="#f7c948"/><path d="M130 33c24 7 37 25 38 49-10 6-24 11-40 14 12-22 14-44 2-63z" fill="#dda92c"/><path d="M106 30q-8 30-2 68M78 38q-12 24-10 58" stroke="#dda92c" stroke-width="2.600" fill="none"/>
        <path d="M14 104c4-14 24-14 40-14 40 4 84-4 112-20 22-4 50 10 48 24-4 14-54 26-102 28-50 2-100-2-98-18z" fill="#fbd667"/><path d="M14 104c8 11 54 12 98 10 48-2 94-10 102-20 0 18-54 32-102 34-52 2-102-6-98-24z" fill="#dda92c"/>
        <g fill="#8fd0ea"><path class="w-drip" d="M34 122q8 12 0 16-8-4 0-16z"/><path class="w-drip d2" d="M186 116q8 12 0 16-8-4 0-16z"/><path class="w-drip d3" d="M204 104q7 11 0 15-7-4 0-15z"/></g>`
    },
    /* a leather flying cap, goggles and a white silk scarf */
    high: {
      name: "Flying cap and silk scarf",
      under: `<g class="w-silk"><path d="M170 168c30-22 44 10 72-8 6-4 12-6 18-4-6 8-10 12-8 22-26 20-48-12-78 10z" fill="#f4ecd8"/><path d="M174 178c30-20 48 8 76-6 2 2 2 4 2 6-26 20-48-12-78 10z" fill="#ddd0b2"/></g>`,
      body: `${suit("#8a5a34", `<path d="M132 178q36-8 74-34v78h-66q6-22-8-44z" fill="#6f4527"/>${line("M96 182v26", "#f3c64f", 3)}`)}<path d="M14 150Q96 186 206 142V164Q100 202 14 172z" fill="#f4ecd8"/><path d="M30 166Q100 192 190 158M60 172q30 14 66 8" stroke="#ddd0b2" stroke-width="3.500" fill="none" stroke-linecap="round"/>`,
      over: `<path d="M34 146C22 92 52 48 108 46c56-1 88 38 80 96-2 12-14 18-22 12-8-10-2-30-8-46-28-12-74-8-102 8 0 14 2 28-4 36-6 6-16 4-18-6z" fill="#9a6538"/>
        <path d="M130 48c40 8 64 42 58 94-2 12-14 18-22 12-8-10-2-30-8-46-6-3-12-4-20-5 6-20 4-38-8-55z" fill="#7d4e2a"/>${line("M108 47q-6 26-2 54M40 144q0 5 6 5M182 144q-2 6-8 5", "#d9ab74", 2.600, `stroke-dasharray="5 5"`)}
        <path d="M46 152v14M176 154v12" stroke="#5a371d" stroke-width="6" stroke-linecap="round"/><circle cx="46" cy="150" r="4" fill="#f3c64f"/><circle cx="176" cy="151" r="4" fill="#f3c64f"/>
        <path d="M34 98q74-32 154-8" fill="none" stroke="#4b2e18" stroke-width="10"/>
        <g transform="rotate(-3 104 80)"><circle cx="76" cy="80" r="25" fill="#dba62f"/><circle cx="132" cy="80" r="25" fill="#dba62f"/><path d="M96 80h16" stroke="#dba62f" stroke-width="9"/><circle cx="76" cy="80" r="18.500" fill="#2f5d78"/><circle cx="132" cy="80" r="18.500" fill="#2f5d78"/><path d="M58 84a18.500 18.500 0 0036 0q-18-10-36 0zM114 84a18.500 18.500 0 0036 0q-18-10-36 0z" fill="#8fd0ea"/><path class="w-glint" d="M66 74l10-10M71 80l13-13M122 74l10-10M127 80l13-13" stroke="#fff" stroke-width="3.600" stroke-linecap="round"/></g>`
    },
    /* a jet pack, a striped helmet and a silver flight suit */
    edge: {
      name: "Jet pack and flight helmet",
      under: `${[[8, -1], [172, 1]].map(([x, s]) => `<g transform="translate(${x} 0)"><g class="w-jet"><path d="M8 186h26q4 26-13 50-17-24-13-50z" fill="#f6b352"/><path d="M13 186h16q2 16-8 32-10-16-8-32z" fill="#fff3c4"/></g><path d="M0 100q0-26 21-32 21 6 21 32v76H0z" fill="#d6dfe7"/><path d="M${s < 0 ? 0 : 26} ${s < 0 ? 100 : 74}${s < 0 ? "q0-14 6-22v98H0z" : "q16 8 16 26v76H26z"}" fill="#a9b7c4"/><path d="M0 100q0-26 21-32 21 6 21 32z" fill="#e2604b"/><path d="M0 126h42v9H0z" fill="#e2604b"/><path d="M6 176h30l5 14H1z" fill="#5d6c78"/></g>`).join("")}`,
      body: suit("#c3ced8", `<path d="M132 178q36-8 74-34v78h-66q6-22-8-44z" fill="#9fafbd"/>${line("M58 170l10 40M146 168l-6 40", "#e2604b", 9)}<rect x="88" y="184" width="26" height="15" rx="4" fill="#26303a"/><g class="w-led"><circle cx="95" cy="191" r="2.800" fill="#8ff0a8"/></g><circle cx="103" cy="191" r="2.800" fill="#f3c64f"/>`) + collar("#e2604b", 6),
      over: `<path d="M28 142C18 88 50 44 108 42c58-1 92 40 84 96-1 10-8 14-14 12-8-4-2-24-10-42-30-14-84-10-114 8-6 14 0 28-6 34-6 4-17 0-20-8z" fill="#f4f7f9"/><path d="M134 45c42 10 66 46 58 93-1 10-8 14-14 12-8-4-2-24-10-42-6-3-14-5-22-6 6-22 2-42-12-57z" fill="#d3dde6"/>
        <path d="M94 43q8-2 28 0 10 26 6 58-14-1-28 1 2-32-6-59z" fill="#e2604b"/><path d="M118 42.500l4 .5q10 26 6 58l-8 0q6-30-2-58.500z" fill="#c24f3d"/>
        <path d="M46 112C52 70 82 58 112 57c36-1 58 16 64 46-36-18-92-16-130 9z" fill="#22385c"/><path d="M46 112C52 70 82 58 112 57c20-.5 36 4 47 13-46-6-86 8-113 42z" fill="#3f6ea8"/><path class="w-glint" d="M72 82q10-10 24-14M66 92q4-6 8-9" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>
        <circle cx="34" cy="138" r="10" fill="#5d6c78"/><circle cx="34" cy="138" r="5" fill="#f3c64f"/><circle cx="186" cy="134" r="10" fill="#5d6c78"/><circle cx="186" cy="134" r="5" fill="#f3c64f"/>${line("M34 148q6 22 36 20", "#26303a", 3.600)}<circle cx="72" cy="168" r="4.600" fill="#26303a"/>`
    },
    /* an orange suit and a big round glass helmet */
    space: {
      name: "Orange space suit",
      body: suit("#f28a3c", `<path d="M132 178q36-8 74-34v78h-66q6-22-8-44z" fill="#d36f27"/>${line("M97 184v26", "#fff", 3)}<circle cx="64" cy="192" r="9" fill="#33708f"/>${star(64, 192, 6, "#fff")}<path d="M124 188l22-5v11l-22 5z" fill="#fff"/><path d="M127 191l16-3.500v3l-16 3.500z" fill="#e2604b"/>`),
      over: `<ellipse cx="110" cy="124" rx="104" ry="92" fill="#bfe6fb" opacity=".16"/><path d="M196 88c18 36 10 78-24 98 14-32 24-66 24-98z" fill="#fff" opacity=".22"/><ellipse cx="110" cy="124" rx="104" ry="92" fill="none" stroke="#e6f4fb" stroke-width="5" opacity=".9"/>
        <path d="M24 172Q104 222 198 166q8 4 7 12Q108 236 18 186q-1-10 6-14z" fill="#f4f7f9"/><path d="M18 186q90 50 187-8 1 6-3 10-92 52-180 6-4-3-4-8z" fill="#c3ced8"/><g fill="#8c99a9"><circle cx="48" cy="193" r="3.400"/><circle cx="82" cy="203" r="3.400"/><circle cx="120" cy="204" r="3.400"/><circle cx="156" cy="197" r="3.400"/><circle cx="186" cy="185" r="3.400"/></g>
        <g class="w-glint"><path d="M30 92Q44 60 74 46" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M24 116l1-6" stroke="#fff" stroke-width="9" stroke-linecap="round"/></g><path d="M178 178q10-6 14-16" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".7"/>
        <path d="M156 38l8-20" stroke="#c3ced8" stroke-width="4" stroke-linecap="round"/><g class="w-led"><circle cx="165" cy="15" r="6" fill="#e2604b"/></g>`
    },
    /* a white moon suit with a gold visor, a pack and a flag */
    moon: {
      name: "Moon suit with a gold visor",
      under: `<path d="M8 96q0-18 18-18h168q18 0 18 18v88q0 14-14 14H22q-14 0-14-14z" fill="#aebac6"/><path d="M180 78h14q18 0 18 18v88q0 14-14 14h-18z" fill="#8c99a9"/><path d="M8 118h16M8 132h16M8 146h16M196 118h16M196 132h16M196 146h16" stroke="#6d7b89" stroke-width="4"/><path d="M30 78V52" stroke="#6d7b89" stroke-width="4" stroke-linecap="round"/><g class="w-led"><circle cx="30" cy="48" r="5.500" fill="#8ff0a8"/></g>`,
      body: suit("#eef2f6", `<path d="M132 178q36-8 74-34v78h-66q6-22-8-44z" fill="#cdd7e0"/><rect x="74" y="183" width="44" height="18" rx="4" fill="#aebac6"/><g><circle cx="83" cy="192" r="4" fill="#e2604b"/><circle cx="96" cy="192" r="4" fill="#33708f"/><rect x="104" y="188" width="10" height="8" rx="2" fill="#26303a"/></g>`),
      over: `<path fill-rule="evenodd" d="M14 130C10 74 50 34 110 34s100 38 96 92c-3 46-40 66-96 68S18 176 14 130zM42 136c1 32 30 42 66 42s70-14 70-44-26-44-68-44-69 14-68 46z" fill="#f4f7f9"/><path d="M138 37c44 9 71 42 68 89-3 46-40 66-96 68 50-10 76-32 78-70 2-40-16-70-50-87z" fill="#ccd6df" opacity=".85"/><path d="M42 136c1 32 30 42 66 42s70-14 70-44-26-44-68-44-69 14-68 46z" fill="none" stroke="#aebac6" stroke-width="5"/>
        <path d="M32 108C40 66 72 50 112 50c42 0 70 16 76 52-42-20-112-18-156 6z" fill="#dba62f"/><path d="M38 100C48 68 76 55 112 55c36 0 60 12 70 38-44-14-104-12-144 7z" fill="#f7cf5e"/><path d="M118 60c26 1 46 9 56 25-18-4-36-6-56-6z" fill="#fff3c4"/><path class="w-glint" d="M60 80q12-12 30-16M52 90q3-4 5-6" stroke="#fff" stroke-width="5.500" stroke-linecap="round" fill="none"/>
        <circle cx="24" cy="126" r="11" fill="#aebac6"/><circle cx="24" cy="126" r="5" fill="#6d7b89"/><circle cx="198" cy="122" r="11" fill="#aebac6"/><circle cx="198" cy="122" r="5" fill="#6d7b89"/>`
    },
    /* alien antennae and a ring like Saturn's, with a small moon going round it */
    planets: {
      name: "Planet ring and alien antennae",
      under: `<g transform="rotate(-9 110 152)"><path d="M-24 152a134 34 0 01268 0" fill="none" stroke="#8973cb" stroke-width="15"/><path d="M-24 152a134 34 0 01268 0" fill="none" stroke="#c9b3f5" stroke-width="4"/></g>`,
      over: `<g class="w-ant"><path d="M84 78Q74 44 52 30" fill="none" stroke="#6fbf5a" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="26" r="14" fill="#a1e07a"/><circle cx="45" cy="21" r="4.500" fill="#fff" opacity=".85"/></g><g class="w-ant two"><path d="M134 74Q142 40 164 26" fill="none" stroke="#6fbf5a" stroke-width="6" stroke-linecap="round"/><circle cx="167" cy="22" r="14" fill="#a1e07a"/><circle cx="162" cy="17" r="4.500" fill="#fff" opacity=".85"/></g>
        <path d="M52 104q54-34 118-14" fill="none" stroke="#6fbf5a" stroke-width="10" stroke-linecap="round"/><path d="M56 100q52-30 110-13" fill="none" stroke="#a1e07a" stroke-width="3.500" stroke-linecap="round"/>
        <g transform="rotate(-9 110 152)"><path d="M-24 152a134 34 0 00268 0" fill="none" stroke="#b5a0ea" stroke-width="16"/><path d="M-22 156a134 34 0 00264 0" fill="none" stroke="#8973cb" stroke-width="5"/><path d="M-24 149a134 34 0 00268 0" fill="none" stroke="#e6dbff" stroke-width="3.500"/><g class="w-moon"><circle cx="110" cy="152" r="11" fill="#f5cf86"/><circle cx="106" cy="149" r="3" fill="#dba62f"/><circle cx="114" cy="156" r="2.200" fill="#dba62f"/></g></g>`
    },
    /* a star wizard: a tall hat, a cape and a wand */
    stars: {
      name: "Star wizard's hat and cape",
      under: `<path d="M40 150C6 168-8 196-14 222c30 6 60-2 124-2s98 8 128 0c-6-28-24-56-58-74z" fill="#4a2a8c"/><path d="M40 150C6 168-8 196-14 222c12 2 22 2 34 1 0-28 8-52 24-68zM180 146c34 18 52 46 58 74-10 2-20 3-32 2-2-28-12-52-30-72z" fill="#6b44bd"/>${star(6, 204, 7, "#f7cf5e", `class="w-tw"`)}${star(216, 200, 7, "#f7cf5e", `class="w-tw d2"`)}${star(26, 180, 4.500, "#fff3c4")}${star(196, 176, 4.500, "#fff3c4")}`,
      body: `<path d="M14 154Q96 190 206 146V170Q100 208 14 176z" fill="#5c37a8"/>${collar("#f7cf5e", 4, 2)}`,
      over: `<circle cx="96" cy="186" r="10" fill="#dba62f"/>${star(96, 186, 7.500, "#fff3c4")}
        <path d="M18 100Q110 118 204 84q-6 16-32 24-62 18-126 6-22-4-28-14z" fill="#1c0f3f" opacity=".3"/>
        <path d="M54 86C64 40 84-4 122-52c10-8 26-6 40 6-12-2-20 2-22 12 8 34 18 66 24 98-28 20-82 30-110 22z" fill="#5c37a8"/><path d="M122-52c10-8 26-6 40 6-12-2-20 2-22 12 8 34 18 66 24 98-10 7-24 13-40 17 10-46 10-92-2-133z" fill="#4a2a8c"/>
        ${star(98, 44, 11, "#f7cf5e", `class="w-tw"`)}${star(128, 10, 8, "#f7cf5e", `class="w-tw d2"`)}${star(142, 52, 7, "#fff3c4", `class="w-tw d3"`)}<path d="M80 52a9 9 0 10-2 16 11 11 0 012-16z" fill="#fff3c4"/>
        <path d="M10 96c2-13 26-12 46-12 42 2 80-6 106-20 24-6 52-2 50 10-4 20-50 34-98 37-52 3-106 1-104-15z" fill="#6b44bd"/><path d="M10 96c8 12 56 12 104 9 46-3 90-15 98-31 0 22-50 38-98 41-54 3-106-1-104-19z" fill="#41247d"/><path d="M54 86c1-6 3-12 5-18 32 6 74-1 101-16 2 5 3 8 4 12-28 20-82 30-110 22z" fill="#f7cf5e"/><path d="M54 86c1-3 1-5 2-7 34 6 80-2 107-20l1 5c-28 20-82 30-110 22z" fill="#dba62f"/>
        <g class="w-wand"><path d="M196 196l22-74" stroke="#7a4d2c" stroke-width="6" stroke-linecap="round"/>${star(222, 108, 19, "#f7cf5e")}${star(222, 108, 10, "#fff3c4")}<g class="w-tw"><path d="M246 84q1 8 9 9-8 1-9 9-1-8-9-9 8-1 9-9z" fill="#fff"/></g><g class="w-tw d3"><path d="M200 80q1 6 7 7-6 1-7 7-1-6-7-7 6-1 7-7z" fill="#fff"/></g></g>`
    }
  };
})();
