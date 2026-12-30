/* The sidebar: search, then the pages in the order he needs them. Topics, kinds of test, firms and results open to show what's inside.
   Three shapes, by window width:
     full  a sidebar next to the page (760px and up). The button in the top bar, or M, folds it to a rail.
     rail  a slim strip of icons with names (560 to 760px, or folded)
     bar   the same icons along the bottom (phones)
   In the last two, the button opens the full sidebar over the page. */
window.Side = (function () {
  "use strict";
  const { $, esc, icon } = UI, KEY = "daily-practice:menu", WIDE = matchMedia("(min-width: 760px)"), MID = matchMedia("(min-width: 560px)");
  const RESULTS = [["results", "Overview"], ["attempts", "Attempts"], ["weak", "Topics"], ["days", "Past days"], ["answers", "Interviews"]];
  /* Claude's own pages can't use the camera, so the video interview is only offered elsewhere */
  const video = () => !window.claude;
  /* [page, its name here, its short name in the rail and the bottom bar, 1 = not in the bottom bar] */
  const LOTS = [["", [["home", "Home", "Home"], ["road", "Your roadmap", "Roadmap"], ["daily", "Daily practice", "Daily"], ["games", "Games", "Games"]]],
    ["Practise", [...(MATQ.length ? [["mat", "MAT question bank", "MAT"]] : []), ["practice", "Practice by topic", "Topics", MATQ.length ? 1 : 0], ["review", "Review mistakes", "Review", 1], ["learn", "Lessons", "Lessons", 1]]],
    ["Interviews", [["firms", "Tests by firm", "Firms", 1], ["tests", "All timed tests", "Tests", 1], ["superday", "Superday", "Superday", 1], ...(video() ? [["video", "Video interview", "Video", 1]] : []), ["prep", "Plan for a test date", "Planner", 1], ["stories", "Your stories", "Stories", 1], ["apply", "Applications", "Apply", 1]]],
    ["You", [["results", "Results", "Results", 1], ["tower", "Your tower", "Tower", 1], ["library", "Books and links", "Library", 1]]]], MAIN = LOTS.flatMap(l => l[1]);
  let kept = { slim: false, open: [] }, auto = "", route = "home", out = false, spots = [];
  try { const x = JSON.parse(localStorage.getItem(KEY)); if (x) kept = { slim: !!x.slim, open: Array.isArray(x.open) ? x.open : [] }; } catch (e) { /* first visit, or a private window */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch (e) { /* private window */ } };
  const mode = () => (WIDE.matches ? (kept.slim ? "rail" : "full") : MID.matches ? "rail" : "bar");
  const shown = () => TESTS.filter(t => !t.hidden);

  /* ---------- drawing it once ---------- */
  const link = (h, t, i, more) => `<a href="#${h}">${i ? icon(i) : ""}<span>${t}</span>${more || ""}</a>`;
  const group = (h, t, i, what, l) => `<div class="fold" data-g="${h}"><div class="head">${link(h, t, i)}<button class="tw" data-act="fold" data-v="${h}" aria-expanded="false" aria-controls="in-${h}" aria-label="${what}">${icon("right")}</button></div><ul id="in-${h}" hidden>${l.map(([a, n]) => `<li>${link(a, esc(n))}</li>`).join("")}</ul></div>`;
  function draw() {
    const IN = { practice: ["Topics", Practice.LIST.map(t => ["p-" + t.id, t.name])], tests: ["Kinds of test", TRACKS.map(k => ["k-" + k.id, k.name])], firms: ["List of firms", Firms.LIST.map(f => ["firm-" + Firms.slug(f.name), f.name])], results: ["Results pages", RESULTS] };
    const row = ([h, t]) => (IN[h] ? group(h, t, h, ...IN[h]) : link(h, t, h, h === "review" ? `<b class="due" hidden></b>` : h === "daily" ? `<b class="ofday"></b>` : ""));
    $("menu").innerHTML = `<div class="mfind"><label class="find">${icon("search")}<input id="jump" type="search" placeholder="Find a topic, test or firm" aria-label="Find a topic, test or firm" autocomplete="off" spellcheck="false"><kbd>/</kbd></label><button class="quiet shut" data-act="menu" aria-label="Close the menu">${icon("cross")}</button></div>
      <div class="mlist"><div id="hits" hidden></div><div id="tree">${LOTS.map(([n, l]) => `<div class="lot">${n ? `<p>${n}</p>` : ""}${l.map(row).join("")}</div>`).join("")}</div></div><div id="again" hidden></div>`;
    $("dock").innerHTML = MAIN.map(([h, , t, x]) => `<a href="#${h}" ${x ? 'class="extra"' : ""}>${icon(h)}<span>${t}</span>${h === "review" ? `<b class="due" hidden></b>` : ""}</a>`).join("");
    spots = MAIN.filter(m => m[0] !== "home").map(([h, t]) => [h, t, "Page"]).concat([["weak", "Weakest topics", "Results"], ["attempts", "Past attempts", "Results"], ["answers", "Past interviews", "Results"], ["days", "Past days", "Results"], ["sources", "How real is this?", "Sources"]], Practice.LIST.map(t => ["p-" + t.id, `Practise ${t.name}`, "Practice by topic", ""]), Firms.LIST.map(f => ["firm-" + Firms.slug(f.name), f.name, "Firm"]), Learn.spots().slice(1), shown().map(t => ["t-" + t.id, t.name, TRACKS.find(k => k.id === t.track).name, `${t.like} ${t.firms.join(" ")}`]), Practice.LIST.flatMap(t => t.subs.map(x => ["p-" + t.id, x.n, `Practise, ${t.name}`, x.s, `${t.id}:${x.id}`])))
      .map(([h, t, sub, more, one]) => ({ h, t, sub, one, a: t.toLowerCase(), b: `${t} ${sub} ${more || ""}`.toLowerCase() }));
    $("menubtn").innerHTML = icon("side"); fit();
  }

  /* ---------- which shape ---------- */
  function fit() {
    const m = mode(), wide = m === "full"; if (wide) out = false; document.body.dataset.menu = m; document.body.classList.toggle("out", out); $("shade").hidden = !out; $("menu").hidden = !wide && !out;
    ["col", "dock"].forEach(k => { $(k).inert = out; }); const b = $("menubtn"), on = wide || out; b.setAttribute("aria-expanded", on); b.title = `${on ? "Hide" : "Show"} the menu (M)`;
  }
  function toggle() {
    if (WIDE.matches && !out) { kept.slim = !kept.slim; keep(); return fit(); }
    out = !out; fit(); if (out) { const a = $("menu").querySelector("[aria-current=page]") || $("menu").querySelector(".lot a"); a.focus({ preventScroll: true }); reveal(); } else $("menubtn").focus({ preventScroll: true });
  }
  const close = () => { if (out) { out = false; fit(); } };
  /* on a wide window a folded sidebar can still open over the page for one search */
  function search() { if ($("menu").hidden) { out = true; fit(); } $("jump").focus(); $("jump").select(); }

  /* ---------- where we are ---------- */
  const isOpen = g => g === auto || kept.open.includes(g);
  function folds() { $("menu").querySelectorAll(".fold").forEach(f => { const on = isOpen(f.dataset.g); f.classList.toggle("on", on); f.querySelector("ul").hidden = !on; f.querySelector(".tw").setAttribute("aria-expanded", on); }); }
  function fold(g) { const on = isOpen(g); if (auto === g) auto = ""; kept.open = kept.open.filter(x => x !== g); if (!on) kept.open.push(g); keep(); folds(); }
  function reveal() { const a = $("menu").querySelector("[aria-current=page]"), box = $("menu").querySelector(".mlist"); if (!a || $("menu").hidden) return; const r = a.getBoundingClientRect(), b = box.getBoundingClientRect(); if (r.top < b.top + 8 || r.bottom > b.bottom - 8) box.scrollTop += r.top - b.top - b.height / 3; }
  function mark(to, moved) {
    const t = /^t-/.test(to) ? Runner.testOf(to.slice(2)) : null, v = /^v(-|ideo)/.test(to), here = v ? "video" : /^a-/.test(to) ? "attempts" : to;
    const up = t || /^k-/.test(to) ? "tests" : /^p-/.test(to) ? "practice" : /^firm/.test(to) ? "firms" : RESULTS.some(r => r[0] === here) ? "results" : Learn.mine(to) ? "learn" : /^prep/.test(to) ? "prep" : /^(challenge$|d-)/.test(to) ? "games" : to === "dress" ? "tower" : Stories.mine(to) ? "stories" : here, g = up; route = to;
    if (moved) { auto = g === "results" && !kept.open.includes(g) ? g : ""; folds(); }      /* only Results opens by itself: the other pages show their own list */
    $("menu").querySelectorAll("#tree a").forEach(a => { const h = a.hash.slice(1), sub = !!a.closest("li"); h === here && (sub || h !== "results") ? a.setAttribute("aria-current", "page") : (sub ? t && h === "k-" + t.track : h === up) ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"); });
    $("dock").querySelectorAll("a").forEach(a => { a.hash.slice(1) === up ? a.setAttribute("aria-current", h1(to) === up ? "page" : "true") : a.removeAttribute("aria-current"); });
    const due = Study.due().length; document.querySelectorAll(".due").forEach(b => { b.textContent = due || ""; b.hidden = !due; b.setAttribute("aria-label", `${due} due`); });
    const P = Plan.planFor(UI.today()), done = P.rows.length - Plan.left(UI.today(), P).length; document.querySelectorAll(".ofday").forEach(b => { b.innerHTML = Plan.done(UI.today(), P) ? icon("check") : P.kind === "rest" && !done ? "Off" : `${done}/${P.rows.length}`; b.classList.toggle("full", Plan.done(UI.today(), P)); b.setAttribute("aria-label", `${done} of ${P.rows.length} blocks done today`); });
    const run = Object.entries(Runner.parked).sort((a, b) => b[1].at - a[1].at)[0], w = Hire.waiting(), box = $("again"), show = to !== "home" && !(v && w) && (run || w); box.hidden = !show;
    if (show) box.innerHTML = run ? `<button data-act="resume" data-v="${esc(run[0])}"><span><small>Continue</small><b>${esc(Pages.titleOf(run[1]))}</b></span>${icon("right")}</button>` : `<a class="btn" href="#video"><span><small>Continue</small><b>Video interview, ${esc(w.firm)}</b></span>${icon("right")}</a>`;
    if (moved) { if (document.activeElement === $("jump")) $("jump").blur(); if ($("jump").value) { $("jump").value = ""; find(); } close(); reveal(); }
  }
  const h1 = to => (to === "video" || MAIN.some(m => m[0] === to) ? to : "");

  /* ---------- search ---------- */
  function find() {
    const s = $("jump").value.trim().toLowerCase(), box = $("hits"); box.hidden = !s; $("tree").hidden = !!s; if (!s) return; const w = s.split(/\s+/);
    const l = spots.filter(x => w.every(y => x.b.includes(y))).map(x => [x, x.a.startsWith(s) ? 0 : x.a.split(/\s+/).some(y => y.startsWith(s)) ? 1 : w.every(y => x.a.includes(y)) ? 2 : 3]).sort((a, b) => a[1] - b[1]).slice(0, 12);
    box.innerHTML = l.length ? l.map(([x]) => `<a href="#${x.h}" ${x.one ? `data-act="pone" data-v="${x.one}"` : ""}><span>${esc(x.t)}<small>${esc(x.sub)}</small></span></a>`).join("") : `<p>Nothing matches “${esc($("jump").value.trim())}”. Try a firm, or a topic like “bonds”.</p>`;
  }
  function keys(e) {
    const k = e.key, box = e.target.id === "jump"; if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (k === "Escape") { e.preventDefault(); e.stopPropagation(); if ($("jump").value) { $("jump").value = ""; find(); $("jump").focus(); } else if (out) { close(); $("menubtn").focus({ preventScroll: true }); } else e.target.blur(); return; }
    if (k === "Enter" && box) { const a = $("hits").querySelector("a"); e.preventDefault(); e.stopPropagation(); if ($("jump").value.trim() && a) a.click(); return; }
    if (k !== "ArrowDown" && k !== "ArrowUp") return; const l = [$("jump"), ...$("menu").querySelectorAll(".mlist a")].filter(a => a.offsetParent), i = l.indexOf(e.target) + (k === "ArrowDown" ? 1 : -1); if (l.indexOf(e.target) < 0 || !l[i]) return; e.preventDefault(); e.stopPropagation(); l[i].focus();
  }
  $("menu").addEventListener("keydown", keys); $("menu").addEventListener("input", e => { if (e.target.id === "jump") { e.stopPropagation(); find(); } }); $("shade").addEventListener("click", close);
  [WIDE, MID].forEach(m => m.addEventListener("change", () => { out = false; fit(); }));
  return { video, draw, mark, toggle, close, search, fold, mode, get out() { return out; } };
})();
