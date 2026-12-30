/* Shared helpers: dates, text, and everything that gets drawn from data (tables, charts, figures). */
window.UI = (function () {
  "use strict";
  const esc = s => String(s === undefined || s === null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  /* text with small raised powers: (2/6)^2 is easier to read as (2/6)² */
  const powers = s => esc(s).replace(/([\w)])\^(\d+|[nN]\b)/g, "$1<sup>$2</sup>");
  const paras = s => String(s).split("\n").map(x => `<p>${powers(x)}</p>`).join("");
  const clockText = s => { s = Math.max(0, Math.ceil(s - 0.05)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}:${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}` : `${m}:${String(s % 60).padStart(2, "0")}`; };
  const spell = s => { s = Math.round(s); if (s < 60) return `${s} second${s === 1 ? "" : "s"}`; const m = Math.round(s / 60); return `${m} minute${m === 1 ? "" : "s"}`; };

  /* ---------- dates ---------- */
  const DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const fromIso = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = fromIso(s); d.setDate(d.getDate() + n); return iso(d); };
  /* a day runs from 4 am to 4 am, so practice after midnight still belongs to the evening before */
  const LATE = 4, dayOf = t => iso(new Date(t - LATE * 36e5)), today = () => dayOf(Date.now()), late = () => new Date().getHours() < LATE;
  const longDate = s => { const d = fromIso(s); return `${DAY[d.getDay()]} ${d.getDate()} ${MONTH[d.getMonth()]}`; };
  const shortDate = s => { const d = fromIso(s); return `${DAY[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTH[d.getMonth()].slice(0, 3)}`; };
  const when = t => { const d = dayOf(t), n = today(); return d === n ? "Today" : d === addDays(n, -1) ? "Yesterday" : shortDate(d); };
  /* the same in the middle of a sentence: "today", but still "Sun 20 Dec" */
  const whenIn = t => when(t).replace(/^(Today|Yesterday)$/, d => d.toLowerCase());

  /* ---------- icons: one stroke style, always next to a word or with a label ---------- */
  const PATH = {
    daily: "M5.500 19.500a2.500 1.800 0 105 0 2.500 1.800 0 10-5 0M12 15a2.800 1.900 0 105.600 0A2.800 1.900 0 1012 15M6.500 10.500a2.300 1.600 0 104.600 0 2.300 1.600 0 10-4.600 0M13.500 6a2 1.400 0 104 0 2 1.400 0 10-4 0", practice: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 16.500a4.500 4.500 0 100-9 4.500 4.500 0 000 9zM12 12h.01", audit: "M14.500 20H5V4h14v7M8.500 8.500h7M8.500 12.500h3M20.500 20.500l-2.300-2.300M16 19a3 3 0 100-6 3 3 0 000 6z", pie: "M12 3.500V12l6.500 5.500M12 20.500a8.500 8.500 0 100-17 8.500 8.500 0 000 17z", mixed: "M4 7h3.500c5 0 4 10 9 10H20M4 17h3.500c5 0 4-10 9-10H20M17.500 4.500L20 7l-2.500 2.500M17.500 14.500L20 17l-2.500 2.500", minus: "M6 12h12", plus: "M12 6v12M6 12h12",
    stories: "M4 20h16M5.500 16.500l.8-3.600L15.500 3.700a1.600 1.600 0 012.300 0l.6.600a1.600 1.600 0 010 2.300L9.200 15.700zM13.700 5.500l2.900 2.900",
    sound: "M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4.200 4.200 0 010 6M18.200 6.500a7.800 7.800 0 010 11", mute: "M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5m0-5l-5 5",
    flag: "M5 21V4m0 1h12l-2.5 4L17 13H5", check: "M5 12.5l4.5 4.5L19 7.5", cross: "M6.5 6.5l11 11m0-11l-11 11", left: "M14.5 6l-6 6 6 6", right: "M9.5 6l6 6-6 6", up: "M6 14.5l6-6 6 6", del: "M9 6h11v12H9l-6-6zM12.500 9.500l5 5m0-5l-5 5", clash: "M7 9.500a4.200 4.200 0 1 0 0 8.400 4.200 4.200 0 0 0 0-8.400zM17 9.500a4.200 4.200 0 1 0 0 8.400 4.200 4.200 0 0 0 0-8.400zM12 6.500V3M9.200 7L7.500 4.500M14.800 7l1.700-2.500", board: "M9 4h6v16H9zM3 11h6v9H3zM15 14h6v6h-6zM12 7.500v3", challenge: "M8.500 11a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400zM2.500 19.500c.4-3.500 2.700-5.500 6-5.500s5.600 2 6 5.500M15.800 4.900a3.200 3.200 0 0 1 0 5.800M17.300 14.400c2.500.6 4 2.300 4.300 5.100", prep: "M4 6h16v14H4zM4 10.500h16M8.500 3.500v5M15.500 3.500v5M8.500 15.300l2.300 2.200 4.700-4.500",
    heart: "M12 20C6.500 16 3.500 12.900 3.500 9.300A4.300 4.300 0 0 1 12 7.600a4.300 4.300 0 0 1 8.500 1.700C20.500 12.900 17.500 16 12 20z", hat: "M3 17.500h18M5 17.500v-2a7 7 0 0 1 14 0v2M10 8.800V6h4v2.800M10 8.800v4.700M14 8.800v4.700", drill: "M4 4h16v4.500H4zM7 8.500h10l-1.500 4h-7zM8.500 12.500L14 14.500M9.500 15.500l4.500 1.500M8.500 12.500l3.500 8.500 3.500-8.500",
    clock: "M12 7.5V12l3 2M12 21a9 9 0 100-18 9 9 0 000 18z", side: "M4 5.5h16v13H4zM9.5 5.5v13", search: "M20 20l-4.2-4.2M10.8 17.6a6.8 6.8 0 100-13.6 6.8 6.8 0 000 13.6z", keys: "M4 7h16v10H4zM7.5 10.5h.01M11 10.5h.01M14.5 10.5h.01M8.5 13.8h7",
    shield: "M12 3l7.500 2.800v5.400c0 4.600-3 8-7.500 9.800-4.500-1.800-7.500-5.200-7.500-9.800V5.800z", p0: "M14.500 9.500a5 5 0 1 0 0 .02zM14 6l6.500-3.500M15.500 9.500L21 7M10.500 4.500L14 2.500", p1: "M7 14.500a4 4 0 0 1-.4-8A5.500 5.500 0 0 1 17 7.400a3.600 3.600 0 0 1 .5 7.100M13 11l-3 5h4l-2.500 5", p2: "M2.500 20L9.500 6l4 7.500 2-3.500 6 10zM7 11l2.500 1.500L12 11", slime: "M12 3c3 4.600 5.500 7.600 5.500 11.200a5.500 5.500 0 0 1-11 0C6.500 10.600 9 7.600 12 3zM9.500 14.500a2.600 2.600 0 0 0 2.300 2.500", ice: "M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500", rocket: "M12 3c3.200 2.400 4.500 5.600 4.500 9v3.500h-9V12c0-3.400 1.300-6.600 4.500-9zM7.500 11.500L4.500 15v3l3-2.500M16.500 11.500l3 3.500v3l-3-2.500M10 18.500l2 3 2-3M12 8.500v.02", p3: "M12 3l5 6h-3l4.500 5.500H14V21h-4v-6.500H5.500L10 9H7z", p4: "M4 20V10l8-6 8 6v10M9 20v-7h6v7M12 13v7M9 16.500h6", bolt: "M13 3L5.5 13.5H12L11 21l7.5-10.5H12z", home: "M4 11l8-7 8 7v9h-5.5v-5.5h-5V20H4z", tests: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01", firms: "M4 20V7l7-3v16M11 9h9v11M4 20h17M7 10h1M7 13.5h1M14.5 12.5h2M14.5 16h2", video: "M4 7h11v10H4zM15 11l5-3v8l-5-3", review: "M20 12a8 8 0 10-2.6 5.9M20 5v5h-5", results: "M5 20V11M12 20V4M19 20v-6", flame: "M12.500 3c.8 4.200 5.500 5.600 5.500 11a6 6 0 01-12 0c0-2.600 1.400-4.300 2.700-5.400.1 2 .9 3.100 2 3.500C10.900 9 10.600 5.800 12.500 3z", tower: "M6.500 20h11a2.300 2.300 0 000-4.600h-11a2.300 2.300 0 000 4.600zM8 15.400h7.500a2.200 2.200 0 000-4.400H8a2.200 2.200 0 000 4.400zM9.800 11h4a2 2 0 000-4.200h-4a2 2 0 000 4.200z", dress: "M8.500 4L4 6.800l2 4.200 2-1V20h8V10l2 1 2-4.200L15.500 4a3.500 3.500 0 01-7 0z", star: "M12 4l2.4 5 5.4.7-4 3.8 1 5.4-4.8-2.7-4.8 2.7 1-5.4-4-3.8 5.4-.7z", mic: "M12 14.5a3 3 0 003-3V7a3 3 0 00-6 0v4.5a3 3 0 003 3zM6 11.5a6 6 0 0012 0M12 17.5V20", save: "M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 20h14", down: "M6 9.500l6 6 6-6", bin: "M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13", mat: "M4 7l11-3 3 12-11 3zM8.5 9.5l5-1.4M9.5 13l5-1.4M20 8v12H9", road: "M6 20c-2-5 8-5 8-9S6 8 8 4M18 4v7M18 4l-4 2 4 2", superday: "M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z", library: "M5 4h4v16H5zM10 4h4v16h-4zM15.5 5l3.5-1 3 15-3.5 1z", apply: "M4 5h16v14H4zM4 6l8 7 8-7",
    excel: "M4 5h16v14H4zM4 9.7h16M4 14.3h16M9.5 5v14",
    trading: "M4 16l5-5 3.5 3.5L20 7M15 7h5v5", banking: "M4 9.5L12 5l8 4.5M5 20h14M7 10v7M12 10v7M17 10v7", pe: "M12 4l8 4.2-8 4.2-8-4.2zM4 12.2l8 4.2 8-4.2M4 16l8 4.2 8-4.2", analytics: "M4 5h16v14H4zM4 10h16M10 10v9", aptitude: "M7.5 4.5l4 7h-8zM14 5h6v6h-6zM8 20a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM14.5 14l5 5m0-5l-5 5", consulting: "M4 5h16v11h-9l-4 3.5V16H4z", drills: "M12 20a7 7 0 100-14 7 7 0 000 14zM12 9.5V13l2 1.5M10 3h4", maths: "M4 8h6M7 5v6M14 8h6M4.500 14.500l5 5m0-5l-5 5M14 15.500h6M14 19h6", num: "M5 20v-7M10 20V6M15 20v-9M20 20V4", prob: "M5 5h14v14H5zM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01", seq: "M4 17h4v-4h4V9h4V5h4", code: "M8.500 7L4 12l4.500 5M15.500 7l4.500 5-4.500 5M13.500 5l-3 14", talk: "M12 14.5a3 3 0 003-3V7a3 3 0 00-6 0v4.5a3 3 0 003 3zM6 11.5a6 6 0 0012 0M12 17.5V20", sjt: "M4 5h16v11h-9l-4 3.500V16H4zM8 10.500l2 2 4-4", case: "M4 8h16v11H4zM9 8V5h6v3M4 13h16", learn: "M12 6.500C10 5 7 4.500 3.500 5v13c3.500-.5 6.500 0 8.500 1.500 2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500zM12 6.500V19", quote: "M4 5h16v11h-9l-4 3.500V16H4zM8 9h8M8 12h5",
    games: "M7 8h10a4 4 0 014 4v1.5a3 3 0 01-5.4 1.8L15 14.5H9l-.6.8A3 3 0 013 13.500V12a4 4 0 014-4zM8 10.500v2.500M6.700 11.700h2.600M16 11.500h.01"
  };
  const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATH[n]}"/></svg>`;

  /* ---------- exhibits ---------- */
  const cap = (t, u) => `<figcaption>${esc(t)}${u ? ` <span>(${esc(u)})</span>` : ""}</figcaption>`;
  const table = (cols, rows, title) => `<figure class="ex">${title ? cap(title) : ""}<div class="scroll"><table><thead><tr>${cols.map(c => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => (i ? `<td>${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`)).join("")}</tr>`).join("")}</tbody></table></div></figure>`;
  const DRAW = {
    table: e => table(e.cols, e.rows, e.title),
    text: e => `<figure class="ex read">${cap(e.title)}${paras(e.text)}</figure>`,
    code: e => `<figure class="ex">${e.title ? cap(e.title) : ""}<pre>${esc(e.text)}</pre></figure>`,
    kpi: e => `<figure class="ex">${cap(e.title)}<dl class="kpis">${e.items.map(([l, v, c]) => `<div><dt>${esc(l)}</dt><dd>${esc(v)}</dd>${c ? `<span>${esc(c)}</span>` : ""}</div>`).join("")}</dl></figure>`,
    bars(e) {
      const max = Math.max(...e.rows.flatMap(r => [r[1], r[2]]));
      return `<figure class="ex">${cap(e.title, e.unit)}<div class="legend"><span><i class="c1"></i>${esc(e.series[0])}</span><span><i class="c2"></i>${esc(e.series[1])}</span></div><div class="bars">${e.rows.map(r => `<div><b>${esc(r[0])}</b>${[1, 2].map(k => `<span><i class="c${k}" style="width:${r[k] / max * 80}%"></i><em>${esc(r[k])}</em></span>`).join("")}</div>`).join("")}</div></figure>`;
    },
    bars1(e) {
      const max = Math.max(...e.rows.map(r => r[1]));
      return `<figure class="ex">${cap(e.title, e.unit)}<div class="bars one">${e.rows.map(r => `<div><b>${esc(r[0])}</b><span><i class="c1" style="width:${r[1] / max * 80}%"></i><em>${esc(r[1])}</em></span></div>`).join("")}</div></figure>`;
    },
    line(e) {
      const W = 460, H = 220, L = 34, B = 26, T = 12, Rr = 92, all = e.series.flatMap(s => s[1]), hi = Math.max(...all), lo = Math.min(0, ...all), step = [0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000].find(s => (hi - lo) / s <= 5) || Math.ceil(hi / 5), top = Math.ceil(hi / step) * step;
      const x = i => L + i * (W - L - Rr) / (e.x.length - 1), y = v => T + (top - v) / (top - lo) * (H - B - T), grid = []; for (let v = lo; v <= top + 1e-9; v += step) grid.push(v);
      const ends = e.series.map((s, k) => ({ k, n: s[0], v: s[1][s[1].length - 1], at: y(s[1][s[1].length - 1]) })).sort((a, b) => a.at - b.at); ends.forEach((d, i) => { if (i && d.at - ends[i - 1].at < 15) d.at = ends[i - 1].at + 15; });
      return `<figure class="ex">${cap(e.title, e.unit)}<svg class="linechart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(e.title)}">${grid.map(v => `<line class="ax" x1="${L}" x2="${W - Rr}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${Math.round(v * 10) / 10}</text>`).join("")}${e.x.map((t, i) => (e.x.length <= 8 || i % 2 === 0 ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${esc(t)}</text>` : "")).join("")}${e.series.map((s, k) => `<polyline class="l${k + 1}" points="${s[1].map((v, i) => `${x(i)},${y(v)}`).join(" ")}"/>${s[1].map((v, i) => `<circle class="p${k + 1}" cx="${x(i)}" cy="${y(v)}" r="4"><title>${esc(s[0])}, ${esc(e.x[i])}: ${v}</title></circle>`).join("")}`).join("")}${ends.map(d => `<text class="end" x="${W - Rr + 10}" y="${d.at + 4}">${esc(d.n)} ${d.v}</text>`).join("")}</svg>${table([""].concat(e.x), e.series.map(s => [s[0]].concat(s[1]))).replace('<figure class="ex">', '<details class="asdata"><summary>Show the numbers</summary>').replace("</figure>", "</details>")}</figure>`;
    },
    books: e => `<figure class="ex"><div class="scroll"><table class="book"><thead><tr><th></th><th scope="col">Bid size</th><th scope="col">Bid</th><th scope="col">Ask</th><th scope="col">Ask size</th></tr></thead><tbody>${e.rows.map(r => `<tr><th scope="row">${esc(r[0])}</th><td>${r[3]}</td><td class="px">${r[1].toFixed(2)}</td><td class="px">${r[2].toFixed(2)}</td><td>${r[4]}</td></tr>`).join("")}</tbody></table></div></figure>`
  };
  const exhibit = e => (DRAW[e.kind || "table"] || DRAW.table)(e);
  const exhibits = l => [].concat(l || []).map(exhibit).join("");

  /* ---------- small charts for results ---------- */
  const spark = (vals, max) => {
    if (vals.length < 2) return ""; const W = 120, H = 32, x = i => 4 + i * (W - 8) / (vals.length - 1), y = v => H - 4 - Math.max(0, Math.min(1, v / max)) * (H - 8);
    return `<svg class="spark" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline points="${vals.map((v, i) => `${x(i)},${y(v)}`).join(" ")}"/><circle cx="${x(vals.length - 1)}" cy="${y(vals[vals.length - 1])}" r="3.5"/></svg>`;
  };
  /* pts: [[label, value, full text]], goal: a line to aim for */
  function trend(svg, pts, o) {
    const W = svg.clientWidth || 600, H = 220, L = 34, B = 28, T = 22, max = Math.max(o.max || 0, ...pts.map(p => p[1])) * 1.05 || 1, ticks = o.ticks || [0, Math.round(max / 2)];
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("height", H);
    const x = i => (pts.length < 2 ? L + 30 : L + 14 + i * (W - L - 40) / (pts.length - 1)), y = v => H - B - v / max * (H - B - T), every = Math.ceil(pts.length / Math.max(2, Math.floor(W / 80)));
    svg.innerHTML = ticks.filter(v => !o.goal || Math.abs(y(v) - y(o.goal)) > 20).map(v => `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" class="ax"/><text x="0" y="${y(v) + 4}">${v}</text>`).join("") + (o.goal ? `<line x1="${L}" x2="${W}" y1="${y(o.goal)}" y2="${y(o.goal)}" class="goal"/><text x="0" y="${y(o.goal) + 4}" class="v">${o.goal}</text>` : "") +
      (pts.length > 1 ? `<path class="area" d="M${x(0)} ${H - B}L${pts.map((p, i) => `${x(i)} ${y(p[1])}`).join("L")}L${x(pts.length - 1)} ${H - B}z"/>` : "") + (pts.length ? `<polyline points="${pts.map((p, i) => `${x(i)},${y(p[1])}`).join(" ")}"/>` + pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p[1])}" r="5"><title>${esc(p[2] || p[0] + ": " + p[1])}</title></circle>${i === pts.length - 1 || pts.length <= 8 ? `<text x="${x(i)}" y="${y(p[1]) - 11}" text-anchor="middle" class="v">${p[1]}</text>` : ""}${i % every === 0 ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${esc(p[0])}</text>` : ""}`).join("") : `<text x="${L + 10}" y="${y(max / 4)}">${esc(o.empty || "Nothing yet")}</text>`);
  }
  const $ = id => document.getElementById(id);
  /* small movements, all off when the system asks for less motion */
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pop = el => { if (el && el.animate && !still()) el.animate([{ transform: "translateY(6px)", opacity: 0.3 }, { transform: "none", opacity: 1 }], { duration: 120, easing: "ease-out" }); };
  function countUp(el) { const to = parseFloat(el.dataset.n), fix = +el.dataset.fix || 0; if (still() || !(to > 0)) return; const t0 = performance.now(), put = v => { el.firstChild.nodeValue = v.toFixed(fix); }; const f = () => { if (!el.isConnected) return; const k = Math.min(1, (performance.now() - t0) / 550), e = 1 - (1 - k) ** 3; put(to * e); if (k < 1) requestAnimationFrame(f); }; put(0); requestAnimationFrame(f); setTimeout(() => el.isConnected && put(to), 700); }
  const ring = (done, of, label) => `<span class="ring" role="img" aria-label="${label}"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15"/><circle class="on" cx="18" cy="18" r="15" pathLength="100" style="stroke-dashoffset:${100 - (of ? done / of * 100 : 0)}"/></svg><b>${done}/${of}</b></span>`;
  return { $, esc, paras, clockText, spell, DAY, iso, fromIso, addDays, today, dayOf, late, longDate, shortDate, when, whenIn, icon, table, exhibit, exhibits, spark, trend, still, pop, countUp, ring };
})();
