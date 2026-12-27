/* Short games in the style of Pymetrics, Optiver Zap-N, KPMG's Criteria games and McKinsey Sea Wolf,
   plus a market-making game against a computer trader. Each game draws in `box` and calls done({score, text, notes}). */
window.Games = (function () {
  "use strict";
  const rng = Math.random, K = Gen.kit(rng), esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const money = x => (x < 0 ? "−$" : "$") + Math.abs(x).toFixed(2), now = () => performance.now(), avg = l => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);
  let G = null;
  /* one running game: timers and key presses go away when it stops */
  function begin(box, done) {
    stop(); const me = { box, timers: new Set(), keys: null, over: false };
    me.after = (ms, f) => { const t = setTimeout(() => { me.timers.delete(t); if (!me.over) f(); }, ms); me.timers.add(t); return t; };
    me.every = (ms, f) => { const t = setInterval(() => { if (!me.over) f(); }, ms); me.timers.add(t); return t; };
    me.clear = () => { me.timers.forEach(t => { clearTimeout(t); clearInterval(t); }); me.timers.clear(); };
    me.end = r => { if (me.over) return; me.over = true; me.clear(); removeEventListener("keydown", onKey); if (G === me) G = null; done(r); };
    me.on = (sel, f) => box.querySelectorAll(sel).forEach((b, i) => b.addEventListener("click", () => f(b.dataset.v, b, i)));
    me.clock = (secs, over) => { const end = now() + secs * 1000, el = () => box.querySelector(".gclock"); const t = () => { const l = Math.max(0, (end - now()) / 1000); if (el()) { const s = Math.ceil(l); el().textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; } if (l <= 0) over(); }; t(); me.every(200, t); };
    G = me; setTimeout(() => { if (G === me) addEventListener("keydown", onKey); }, 0); return me;      /* after the key that started the game */
  }
  function onKey(e) { if (G && G.keys && !/INPUT|TEXTAREA/.test(e.target.tagName) && G.keys(e.key, e) !== false && /^Arrow| /.test(e.key)) e.preventDefault(); }
  function stop() { if (!G) return; G.over = true; G.clear(); removeEventListener("keydown", onKey); G = null; }
  const bar = (l, r) => `<div class="gbar"><span>${l}</span><span>${r}</span></div>`;

  const list = {
    balloon: { name: "Balloons", like: "Pymetrics (JPMorgan) and Optiver", mins: 3, how: "Each pump adds 5 cents to a balloon. It can burst at any time, and then you lose what's in it. Bank the money before it does. There are 20 balloons in two colours, and one colour bursts sooner.", about: "This one looks at how you handle risk. In the real game there is no known pass mark.",
      play(box, done) {
        const g = begin(box, done), max = { a: 32, b: 10 }, order = K.shuffle([...Array(10).fill("a"), ...Array(10).fill("b")]), pumps = { a: [], b: [] }, burst = { a: 0, b: 0 }; let i = 0, n = 0, bank = 0, pop = 0;
        const next = () => { if (i >= order.length) return g.end({ score: Math.round(bank * 100) / 100, text: `${money(bank)} banked`, notes: [`Blue balloons: ${avg(pumps.a).toFixed(1)} pumps on average, ${burst.a} burst. They can last up to 32 pumps.`, `Sand balloons: ${avg(pumps.b).toFixed(1)} pumps on average, ${burst.b} burst. They can last up to 10.`, "Best average result: stop at about half of the maximum, 16 for blue and 5 for sand."] }); n = 0; pop = K.int(1, max[order[i]]); draw(); };
        const draw = msg => {
          const c = order[i], s = 34 + Math.min(n, 32) * 3.4;
          box.innerHTML = `${bar(`Balloon ${i + 1} of 20`, `Banked ${money(bank)}`)}<div class="sky"><div class="balloon ${c}" style="width:${s}px;height:${s * 1.15}px"></div></div><p class="gsay">${msg || `In this balloon: ${money(n * .05)}`}</p><div class="gbtns"><button data-v="p" class="go">Pump <kbd>Space</kbd></button><button data-v="b" ${n ? "" : "disabled"}>Bank it <kbd>Enter</kbd></button></div>`;
          g.on("[data-v]", v => (v === "p" ? pump() : take()));
        };
        const lock = m => { g.keys = null; box.querySelectorAll("button").forEach(b => { b.disabled = true; }); box.querySelector(".gsay").textContent = m; g.after(700, () => { i++; g.keys = keys; next(); }); };
        const pump = () => { n++; if (n >= pop) { pumps[order[i]].push(n); burst[order[i]]++; draw(); box.querySelector(".balloon").classList.add("pop"); lock("It burst."); } else draw(); };
        const take = () => { if (!n) return; bank += n * .05; pumps[order[i]].push(n); lock(`Banked ${money(n * .05)}.`); };
        const keys = k => { if (k === " ") pump(); else if (k === "Enter") take(); else return false; };
        g.keys = keys; next();
      } },
    digits: { name: "Remember the digits", like: "Pymetrics (JPMorgan) and Optiver", mins: 3, how: "Digits show one at a time. Type them back in the same order. Each time you're right you get one more digit. The game ends after three misses.", about: "Most adults reach 6 or 7. Say the digits in your head in groups of two or three.",
      play(box, done) {
        const g = begin(box, done); let len = 4, miss = 0, best = 0;
        const round = () => {
          const d = Array.from({ length: len }, () => K.int(0, 9)); let i = 0;
          const show = () => { if (i >= d.length) return ask(d); box.innerHTML = `${bar(`${len} digits`, `Misses: ${miss} of 3`)}<p class="digit">${d[i]}</p>`; g.after(800, () => { const e = box.querySelector(".digit"); if (e) e.textContent = ""; i++; g.after(200, show); }); };
          box.innerHTML = `${bar(`${len} digits`, `Misses: ${miss} of 3`)}<p class="digit">·</p>`; g.after(700, show);
        };
        const ask = d => {
          box.innerHTML = `${bar(`${len} digits`, `Misses: ${miss} of 3`)}<form class="type mid"><label for="dg">Type the digits</label>${CodeKeys.digits("dg", `<input id="dg" inputmode="numeric" autocomplete="off">`)}<button class="go">Check</button></form>`;
          const f = box.querySelector("form"); f.querySelector("input").focus();
          f.addEventListener("submit", e => { e.preventDefault(); e.stopPropagation(); const v = f.querySelector("input").value.replace(/\D/g, ""), ok = v === d.join(""); if (ok) { best = Math.max(best, len); len++; } else { miss++; len = Math.max(3, len - 1); } box.innerHTML = `${bar(ok ? "Right" : `It was ${d.join(" ")}`, `Misses: ${miss} of 3`)}`; g.after(ok ? 600 : 1500, () => (miss >= 3 ? g.end({ score: best, text: `Longest: ${best} digits`, notes: ["Try grouping the digits in twos or threes, like a phone number."] }) : round())); });
        };
        round();
      } },
    arrows: { name: "Arrows", like: "Pymetrics (JPMorgan)", mins: 2, how: "Five arrows show in a row. If they're blue, press the direction of the middle one. If they're red, press the direction of the outer ones. Use the ← and → keys or the buttons. 50 rounds.", about: "This tests focus. Decide on the colour first, then look for the arrow.",
      play(box, done) {
        const g = begin(box, done), N = 50; let i = 0, right = 0, t = 0, cur = null; const ms = { same: [], diff: [] };
        const next = () => { if (i >= N) { const s = avg(ms.same), d = avg(ms.diff); return g.end({ score: right, max: N, text: `${right} of ${N} right`, notes: [`When all arrows agreed: ${Math.round(s)} ms. When they didn't: ${Math.round(d)} ms.`, "A small gap between the two means the wrong arrows aren't distracting you."] }); } box.innerHTML = `${bar(`${i + 1} of ${N}`, `${right} right`)}<div class="arrows">+</div>${btn}`; hook(); cur = null; g.after(350 + rng() * 250, () => { const m = rng() < .5 ? 1 : -1, s = rng() < .5 ? m : -m, red = rng() < .4; cur = { a: red ? s : m, same: m === s }; const w = x => (x > 0 ? "→" : "←"); box.querySelector(".arrows").innerHTML = `<span class="${red ? "red" : "blue"}">${w(s)}${w(s)}${w(m)}${w(s)}${w(s)}</span><small>${red ? "red" : "blue"}</small>`; t = now(); g.after(2000, late(i)); }); };
        const btn = `<div class="gbtns"><button data-v="-1">← Left</button><button data-v="1">Right →</button></div>`, hook = () => g.on("[data-v]", v => hit(+v)), late = k => () => { if (k === i && cur) hit(0); };
        const hit = v => { if (!cur) return; const ok = v === cur.a; if (ok) { right++; ms[cur.same ? "same" : "diff"].push(now() - t); } cur = null; g.clear(); i++; box.querySelector(".arrows").classList.add(ok ? "ok" : "no"); g.after(200, next); };
        g.keys = k => { if (k === "ArrowLeft") hit(-1); else if (k === "ArrowRight") hit(1); else return false; };
        next();
      } },
    stop: { name: "Red means go", like: "Pymetrics (JPMorgan)", mins: 1, how: "A circle shows. If it's red, press Space or the button as fast as you can. If it's green, do nothing. 40 rounds.", about: "It's the opposite of traffic lights on purpose. Pressing on green costs more than being a little slow.",
      play(box, done) {
        const g = begin(box, done), N = 40, seq = K.shuffle(Array.from({ length: N }, (_, i) => i < 28)); let i = 0, t = 0, live = false, hit = 0, bad = 0, miss = 0; const ms = [];
        const next = () => { if (i >= N) return g.end({ score: N - bad - miss, max: N, text: `${N - bad - miss} of ${N} right, ${Math.round(avg(ms))} ms`, notes: [`Pressed on green: ${bad}. Missed a red: ${miss}.`] }); box.querySelector(".light").className = "light"; box.querySelector(".light").textContent = ""; g.after(400 + rng() * 600, () => { const L = box.querySelector(".light"); live = true; L.classList.add(seq[i] ? "red" : "green"); L.textContent = seq[i] ? "Red" : "Green"; t = now(); g.after(750, () => { if (!live) return; live = false; if (seq[i]) miss++; i++; bars(); next(); }); }); };
        const bars = () => { box.querySelector(".gbar").innerHTML = `<span>${Math.min(i + 1, N)} of ${N}</span><span>${bad + miss} mistakes</span>`; };
        const press = () => { if (!live) return; live = false; g.clear(); if (seq[i]) { hit++; ms.push(now() - t); } else bad++; box.querySelector(".light").textContent = seq[i] ? "" : "Don't press"; i++; bars(); g.after(seq[i - 1] ? 100 : 500, next); };
        box.innerHTML = `${bar(`1 of ${N}`, "0 mistakes")}<div class="light"></div><div class="gbtns"><button class="go" data-v="1">Press <kbd>Space</kbd></button></div>`; g.on("[data-v]", press); g.keys = k => (k === " " ? press() : false); next();
      } },
    towers: { name: "Towers", like: "Pymetrics (JPMorgan) and Optiver's Skyscrapers", mins: 4, how: "Make your towers match the target. Tap a tower to pick up its top disc, then tap where it goes. Keys 1, 2 and 3 work too. Use as few moves as you can. 8 rounds.", about: "Plan the whole thing before the first move. In the real game the first move is timed as well.",
      play(box, done) {
        const g = begin(box, done), key = s => s.map(x => x.join("")).join("|"); let round = 0, extra = 0, perfect = 0;
        const solve = (a, b) => { const seen = new Map([[key(a), 0]]), q = [a]; while (q.length) { const s = q.shift(), d = seen.get(key(s)); if (key(s) === key(b)) return d; for (let i = 0; i < 3; i++) if (s[i].length) for (let j = 0; j < 3; j++) if (i !== j) { const n = s.map(x => x.slice()); n[j].push(n[i].pop()); if (!seen.has(key(n))) { seen.set(key(n), d + 1); q.push(n); } } } return -1; };
        const deal = n => { const s = [[], [], []]; K.shuffle([1, 2, 3, 4, 5].slice(0, n)).forEach(d => s[K.int(0, 2)].push(d)); return s; };
        const next = () => {
          if (round >= 8) return g.end({ score: perfect, max: 8, text: `${perfect} of 8 in the fewest moves`, notes: [`Extra moves in total: ${extra}.`] });
          const n = round < 2 ? 3 : round < 5 ? 4 : 5; let me, goal, best; do { me = deal(n); goal = deal(n); best = solve(me, goal); } while (best < 2 + Math.floor(round / 2) || best > 4 + round); let moves = 0, from = -1;
          const peg = (s, i, act) => `<${act ? "button" : "div"} class="peg ${act && from === i ? "sel" : ""}" ${act ? `data-v="${i}" aria-label="Tower ${i + 1}, ${s.length} discs"` : ""}>${s.map(d => `<i class="d${d}">${d}</i>`).join("")}</${act ? "button" : "div"}>`;
          const draw = () => { box.innerHTML = `${bar(`Round ${round + 1} of 8`, `Moves: ${moves}. Fewest: ${best}`)}<p class="glab">Target</p><div class="pegs small">${goal.map((s, i) => peg(s, i)).join("")}</div><p class="glab">Yours</p><div class="pegs">${me.map((s, i) => peg(s, i, 1)).join("")}</div>`; g.on("button.peg", v => tap(+v)); };
          const tap = i => { if (from < 0) { if (me[i].length) from = i; } else { if (i !== from) { me[i].push(me[from].pop()); moves++; } from = -1; } draw(); if (key(me) === key(goal)) { g.keys = null; if (moves === best) perfect++; extra += moves - best; round++; box.querySelector(".gbar span").textContent = moves === best ? "Done in the fewest moves" : `Done in ${moves}. The fewest was ${best}`; box.querySelectorAll("button").forEach(b => { b.disabled = true; }); g.after(1000, next); } };
          g.keys = k => (/^[123]$/.test(k) ? tap(+k - 1) : false); draw();
        };
        next();
      } },
    numberbox: { name: "Hit the target", like: "Optiver's NumberBox", mins: 5, how: "Use all four numbers once, with +, −, × and ÷, to make the target. Tap a number, then a sign, then another number. 8 rounds, 45 seconds each.", about: "Look at the target first. Is it close to a product of two of the numbers?",
      play(box, done) {
        const g = begin(box, done), OP = { "+": (a, b) => a + b, "−": (a, b) => a - b, "×": (a, b) => a * b, "÷": (a, b) => (b && a % b === 0 ? a / b : NaN) }; let round = 0, right = 0; const miss = [];
        const make = () => { for (;;) { const n = Array.from({ length: 4 }, () => K.int(1, 12)); let l = n.map(x => [x, String(x)]); while (l.length > 1) { l = K.shuffle(l); const [a, b] = l.splice(0, 2), o = K.pick(["+", "−", "×", "×", "÷"]), v = OP[o](a[0], b[0]); if (!Number.isInteger(v) || v < 0) { l = null; break; } l.push([v, `(${a[1]} ${o} ${b[1]})`]); } if (l && l[0][0] > 9 && l[0][0] < 100) return { n, t: l[0][0], how: l[0][1].slice(1, -1) }; } };
        const next = () => {
          g.clear(); if (round >= 8) return g.end({ score: right, max: 8, text: `${right} of 8 made`, notes: miss.map(m => `${m.t} from ${m.n.join(", ")}: ${m.how}`) });
          const p = make(); let l = p.n.map(x => x), a = -1, op = "", undo = [];
          const draw = m => { box.querySelector(".play").innerHTML = `<p class="target">${p.t}</p><div class="nums">${l.map((x, i) => (x === null ? `<span></span>` : `<button data-n="${i}" class="${a === i ? "sel" : ""}">${x}</button>`)).join("")}</div><div class="nums ops">${Object.keys(OP).map(o => `<button data-o="${o}" class="${op === o ? "sel" : ""}">${o}</button>`).join("")}</div><p class="gsay">${m || ""}</p><div class="gbtns"><button data-x="undo" ${undo.length ? "" : "disabled"}>Undo</button><button data-x="skip">Skip</button></div>`;
            box.querySelectorAll("[data-n]").forEach(b => b.addEventListener("click", () => num(+b.dataset.n))); box.querySelectorAll("[data-o]").forEach(b => b.addEventListener("click", () => { if (a >= 0) { op = b.dataset.o; draw(); } })); box.querySelector("[data-x=undo]").addEventListener("click", () => { l = undo.pop(); a = -1; op = ""; draw(); }); box.querySelector("[data-x=skip]").addEventListener("click", lose); };
          const lose = () => { miss.push(p); round++; next(); };
          const num = i => { if (a < 0 || !op || a === i) { a = a === i ? -1 : i; op = ""; return draw(); } const v = OP[op](l[a], l[i]); if (!Number.isFinite(v)) { op = ""; return draw("That doesn't divide evenly."); } undo.push(l.slice()); l[i] = v; l[a] = null; a = i; op = ""; const left = l.filter(x => x !== null); if (left.length === 1) { if (left[0] === p.t) { right++; round++; draw("That's it."); g.clear(); return g.after(600, next); } return draw(`That makes ${left[0]}. Undo and try again.`); } draw(); };
          box.innerHTML = `<div class="gbar"><span>Round ${round + 1} of 8</span><span class="gclock"></span></div><div class="play"></div>`; draw(); g.clock(45, lose);
        };
        next();
      } },
    codes: { name: "Match the code", like: "Optiver's CodeCompare", mins: 2, how: "A code shows at the top. Pick the one below that is exactly the same. 30 rounds, and the time drops from 5 seconds to 3. Keys 1 to 5 work.", about: "Compare the middle and the end first. Your eyes are already good at the beginning.",
      play(box, done) {
        const g = begin(box, done), N = 30, C = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let i = 0, right = 0, ans = -1; const ms = [];
        const next = () => { g.clear(); if (i >= N) return g.end({ score: right, max: N, text: `${right} of ${N} right`, notes: [`Average time when right: ${(avg(ms) / 1000).toFixed(1)} seconds.`] }); const len = 7 + Math.floor(i / 10), code = Array.from({ length: len }, () => K.pick([...C])).join(""), o = [code]; while (o.length < 5) { const c = [...code], a = K.int(1, len - 1); if (rng() < .5 && a < len - 1) [c[a], c[a + 1]] = [c[a + 1], c[a]]; else c[a] = K.pick([...C]); const s = c.join(""); if (!o.includes(s)) o.push(s); } const s = K.shuffle(o), secs = 5 - 2 * i / N, t = now(); ans = s.indexOf(code);
          box.innerHTML = `${bar(`${i + 1} of ${N}`, `${right} right`)}<div class="tbar"><i style="animation-duration:${secs}s"></i></div><p class="codebig">${code}</p><div class="codes">${s.map((x, j) => `<button data-v="${j}"><kbd>${j + 1}</kbd>${x}</button>`).join("")}</div>`; g.on("[data-v]", v => hit(+v, t)); g.keys = k => (/^[1-5]$/.test(k) ? hit(+k - 1, t) : false); g.after(secs * 1000, () => hit(-1, t)); };
        const hit = (v, t) => { if (ans < 0) return; const ok = v === ans, b = box.querySelectorAll("[data-v]"); if (ok) { right++; ms.push(now() - t); } b[ans].classList.add("right"); if (v >= 0 && !ok) b[v].classList.add("wrong"); ans = -1; g.clear(); i++; g.after(ok ? 200 : 550, next); };
        next();
      } },
    shapes: { name: "Circle or square", like: "Optiver's Shapeshift", mins: 2, how: "Press → for a circle and ← for a square, as fast as you can. After 20 rounds the rule swaps. 40 rounds.", about: "The swap is what's being tested. Slow down for the first few after it.",
      play(box, done) {
        const g = begin(box, done), N = 40; let i = 0, right = 0, t = 0, c = null; const ms = [[], []];
        const next = () => { g.clear(); if (i >= N) return g.end({ score: right, max: N, text: `${right} of ${N} right`, notes: [`Average before the swap: ${Math.round(avg(ms[0]))} ms. After: ${Math.round(avg(ms[1]))} ms.`] }); const sw = i >= N / 2; if (i === N / 2 && !next.said) { next.said = 1; box.innerHTML = `${bar("The rule swaps", `${right} right`)}<p class="digit small">Now: circle ←, square →</p>`; return g.after(1800, next); } box.innerHTML = `${bar(`${i + 1} of ${N}`, sw ? "Circle ←, square →" : "Square ←, circle →")}<div class="oneshape"></div><div class="gbtns"><button data-v="-1">←</button><button data-v="1">→</button></div>`; g.on("[data-v]", v => hit(+v)); c = null; g.after(250 + rng() * 300, () => { const circ = rng() < .5; c = (circ ? 1 : -1) * (sw ? -1 : 1); box.querySelector(".oneshape").innerHTML = Make.fig([[circ ? "circle" : "square", 50, 50, 34, 1, 0]]); t = now(); g.after(1500, () => hit(0)); }); };
        const hit = v => { if (c === null) return; const ok = v === c; if (ok) { right++; ms[i >= N / 2 ? 1 : 0].push(now() - t); } c = null; g.clear(); i++; box.querySelector(".oneshape").classList.add(ok ? "ok" : "no"); g.after(ok ? 60 : 350, next); };
        g.keys = k => (k === "ArrowLeft" ? hit(-1) : k === "ArrowRight" ? hit(1) : false); next();
      } },
    bubbles: { name: "Number bubbles", like: "Numbubbles in KPMG's Criteria test", mins: 3, how: "A target number shows. Tap every bubble that equals it, then press Next. 10 rounds in just under three minutes. A wrong tap costs a point.", about: "Work through the easy ones first (+ and −), then × and ÷.",
      play(box, done) {
        const g = begin(box, done), R = Make.bubbles(rng, 10), tot = R.reduce((n, r) => n + r.items.filter(x => x[1]).length, 0); let i = 0, pts = 0, got = 0, bad = 0; const miss = [];
        const fin = () => g.end({ score: Math.max(0, pts), max: tot, text: `${got} of ${tot} found, ${bad} wrong`, notes: miss.slice(0, 6).map(m => `Missed: ${m}`) });
        const leave = () => { const r = R[i]; r.items.forEach((x, j) => { if (x[1] && !r.hit.has(j)) miss.push(`${x[0]} = ${r.target}`); }); };
        const next = () => { if (i >= R.length) return fin(); const r = R[i]; r.hit = new Set(); box.querySelector(".play").innerHTML = `<p class="target">${r.target}</p><div class="bubbles">${r.items.map((x, j) => `<button data-b="${j}">${x[0]}</button>`).join("")}</div><div class="gbtns"><button class="go" data-x>Next <kbd>Enter</kbd></button></div>`; box.querySelector(".gbar span").textContent = `Round ${i + 1} of 10`; box.querySelectorAll("[data-b]").forEach(b => b.addEventListener("click", () => { const j = +b.dataset.b, ok = r.items[j][1]; r.hit.add(j); b.disabled = true; b.classList.add(ok ? "right" : "wrong"); if (ok) { pts++; got++; } else { pts--; bad++; } })); box.querySelector("[data-x]").addEventListener("click", go); };
        const go = () => { leave(); i++; next(); };
        box.innerHTML = `<div class="gbar"><span></span><span class="gclock"></span></div><div class="play"></div>`; next(); g.keys = k => (k === "Enter" ? go() : false); g.clock(170, () => { while (i < R.length) { if (!R[i].hit) R[i].hit = new Set(); leave(); i++; } fin(); });
      } },
    proof: { name: "Spot the mistakes", like: "Proof It in KPMG's Criteria test", mins: 5, how: "Tap every word that is spelled wrong or used wrongly, then press Next. 5 texts in 5 minutes. Tap again to undo.", about: "Read each text backwards once. You notice spelling better when you aren't following the meaning.",
      play(box, done) {
        const g = begin(box, done), L = Seen.order(K.shuffle(VERBAL.proof), t => t).slice(0, 5), T = L.map(t => { const w = []; t.replace(/\{([^|}]*)\|([^}]*)\}([^\s]*)|(\S+)/g, (m, a, b, end, plain) => w.push(plain ? [plain, 0] : [a + (end || ""), 1, b]) && ""); return w; }), tot = T.reduce((n, t) => n + t.filter(w => w[1]).length, 0), pick = T.map(() => new Set()); Seen.mark(L.map(Seen.key)); let i = 0;
        const fin = () => { let ok = 0, bad = 0; const miss = []; T.forEach((t, k) => t.forEach((w, j) => { if (pick[k].has(j)) w[1] ? ok++ : bad++; else if (w[1]) miss.push(`${w[0].replace(/[.,]$/, "")} should be ${w[2]}`); })); g.end({ score: Math.max(0, ok - bad), max: tot, text: `${ok} of ${tot} found, ${bad} wrong`, notes: miss.map(m => `Missed: ${m}`) }); };
        const draw = () => { box.querySelector(".gbar span").textContent = `Text ${i + 1} of ${T.length}`; box.querySelector(".play").innerHTML = `<p class="proof">${T[i].map((w, j) => `<button data-w="${j}" class="${pick[i].has(j) ? "sel" : ""}">${esc(w[0])}</button>`).join(" ")}</p><div class="gbtns"><button class="go" data-x>${i + 1 < T.length ? "Next" : "Finish"}</button></div>`; box.querySelectorAll("[data-w]").forEach(b => b.addEventListener("click", () => { const j = +b.dataset.w; pick[i].has(j) ? pick[i].delete(j) : pick[i].add(j); b.classList.toggle("sel"); })); box.querySelector("[data-x]").addEventListener("click", () => { if (++i < T.length) draw(); else fin(); }); };
        box.innerHTML = `<div class="gbar"><span></span><span class="gclock"></span></div><div class="play"></div>`; draw(); g.clock(300, fin);
      } },
    marketwarm: { name: "Make a market, warm-up", like: "Trader interviews at Optiver, SIG, IMC and Jane Street", mins: 8, how: "Five hidden cards, each worth 1 to 13. You quote a price to buy (bid) and a price to sell (ask) on their total. A trader who knows a bit more than you may trade one unit with you. Then a card turns over and you quote again. After three quotes, work out your profit. 4 games.", about: "Fair value is the cards you can see plus 7 for each hidden one. If the trader buys from you, move up. If they sell to you, move down.",
      play(box, done) {
        const g = begin(box, done), GAMES = 4; let n = 0, pts = 0; const notes = [], sums = { mid: 0, wide: 0, crossed: 0, sums: 0 };
        const game = () => {
          if (n >= GAMES) return g.end({ score: pts, max: GAMES * 4, text: `${pts} of ${GAMES * 4} points`, notes: [`Quotes around fair value: ${sums.mid} of ${GAMES * 3}. Profit worked out right: ${sums.sums} of ${GAMES}.`].concat(notes) });
          const cards = Array.from({ length: 5 }, () => K.int(1, 13)), total = cards.reduce((a, b) => a + b, 0); let k = 0; const trades = [], log = []; n++;
          const fair = () => cards.slice(0, k).reduce((a, b) => a + b, 0) + 7 * (5 - k), widest = [12, 10, 8];
          const face = i => `<span class="pcard ${i < k ? "" : "back"}">${i < k ? cards[i] : "?"}</span>`, rows = () => log.map(l => `<li>${l}</li>`).join("");
          const quote = err => {
            box.innerHTML = `${bar(`Game ${n} of ${GAMES}, quote ${trades.length + 1} of 3`, `${pts} points`)}<div class="cards">${cards.map((_, i) => face(i)).join("")}</div><p class="gsay">What's the total of all five? Your ask can be at most ${widest[k]} above your bid.</p><form class="quote">${[["b", "qb", "Bid (you buy)"], ["a", "qa", "Ask (you sell)"]].map(([k, id, t]) => `<div><label for="${id}">${t}</label>${CodeKeys.digits(id, `<input id="${id}" name="${k}" inputmode="decimal" autocomplete="off">`)}</div>`).join("")}<button class="go">Quote</button></form>${err ? `<p class="say">${err}</p>` : ""}<ul class="glog">${rows()}</ul>`;
            const f = box.querySelector("form"); f.b.focus({ preventScroll: true });
            f.addEventListener("submit", e => { e.preventDefault(); e.stopPropagation(); const b = Gen.parseAnswer(f.b.value), a = Gen.parseAnswer(f.a.value); if (!Number.isFinite(a) || !Number.isFinite(b)) return quote("Type two numbers."); if (a <= b) return quote("The ask has to be above the bid."); if (a - b > widest[k]) return quote(`Too wide. At most ${widest[k]} between them.`); deal(b, a); });
          };
          const deal = (b, a) => {
            const fv = fair(), good = b <= fv && a >= fv; if (good) { sums.mid++; pts++; } const hid = cards.slice(k), know = cards.slice(0, k).reduce((x, y) => x + y, 0) + hid.reduce((x, c) => x + (rng() < .45 ? c : 7), 0);
            const side = know > a ? 1 : know < b ? -1 : 0; trades.push({ side, b, a, fv }); log.push(`${b} at ${a}: ${side > 0 ? `they bought from you at ${a}` : side < 0 ? `they sold to you at ${b}` : "no trade"}. ${good ? `Fair value was ${fv}, inside your prices.` : `Fair value was ${fv}, outside your prices.`}`); k++;
            if (trades.length < 3) return quote(); pnl();
          };
          const pnl = () => {
            const p = trades.reduce((s, t) => s + (t.side > 0 ? t.a - total : t.side < 0 ? total - t.b : 0), 0), pos = trades.reduce((s, t) => s - t.side, 0); k = 5;
            box.innerHTML = `${bar(`Game ${n} of ${GAMES}`, `${pts} points`)}<div class="cards">${cards.map((_, i) => face(i)).join("")}</div><p class="gsay">The total is ${total}. What is your profit or loss? Use a minus sign for a loss.</p><form class="type mid"><label for="pl">Profit or loss</label><input id="pl" autocomplete="off"><button class="go">Check</button></form><ul class="glog">${log.map(l => `<li>${l.split(". Fair")[0]}.</li>`).join("")}</ul>`; const f = box.querySelector("form"); f.pl.focus({ preventScroll: true });
            f.addEventListener("submit", e => { e.preventDefault(); e.stopPropagation(); const v = Gen.parseAnswer(f.pl.value); if (!Number.isFinite(v)) return; const ok = Math.abs(v - p) < .01; if (ok) { pts++; sums.sums++; } const show = String(Math.round(p * 100) / 100).replace("-", "−"); notes.push(`Game ${n}: total ${total}, you ended ${pos > 0 ? `long ${pos}` : pos < 0 ? `short ${-pos}` : "flat"}, profit ${show}.`);
              box.innerHTML = `${bar(`Game ${n} of ${GAMES}`, `${pts} points`)}<div class="cards">${cards.map((_, i) => face(i)).join("")}</div><div class="fb ${ok ? "ok" : "no"}"><h2>${ok ? "Right" : `It's ${show}`}</h2>${trades.map(t => `<p>${t.side > 0 ? `Sold at ${t.a}, worth ${total}: ${t.a - total >= 0 ? "+" : "−"}${Math.abs(Math.round((t.a - total) * 100) / 100)}` : t.side < 0 ? `Bought at ${t.b}, worth ${total}: ${total - t.b >= 0 ? "+" : "−"}${Math.abs(Math.round((total - t.b) * 100) / 100)}` : "No trade: 0"}</p>`).join("")}</div><div class="gbtns"><button class="go" data-x>${n < GAMES ? "Next game" : "Finish"} <kbd>Enter</kbd></button></div>`;
              g.keys = key => { if (key !== "Enter") return false; g.keys = null; game(); }; const b = box.querySelector("[data-x]"); b.addEventListener("click", () => { g.keys = null; game(); }); });
          };
          quote();
        };
        game();
      } },
    seawolf: { name: "Microbe sites", like: "Sea Wolf in McKinsey Solve", mins: 30, long: 1, how: "Three sites need cleaning. For each one, build a pool of microbes, then choose three. Their average has to fall inside all three ranges, at least one must have the wanted trait, and none may have the unwanted one. Each of the five checks is worth 20%. You have 30 minutes for all three.", about: "Write the target total, not the average. A range of 4 to 5 for three microbes means a total of 12 to 15.",
      play(box, done) {
        const g = begin(box, done), S = Make.sea(rng, 3); let n = 0; const res = [];
        const fin = () => g.end({ score: Math.round(res.reduce((a, r) => a + r.pts, 0) / 3), max: 100, text: `${Math.round(res.reduce((a, r) => a + r.pts, 0) / 3)}% on average`, notes: res.map((r, i) => `Site ${i + 1}: ${r.pts}%. Best possible from your pool: ${r.best.pts}% with ${r.best.trio.map(c => c.n).join(", ")}.`) });
        const mic = (c, s, x) => `<${x ? `button data-m="${x.i}" aria-pressed="${!!x.on}"` : "div"} class="mic ${x && x.on ? "sel" : ""}"><b>${c.n}</b>${s.attrs.map((a, i) => `<span>${a}<em>${c.v[i]}</em></span>`).join("")}<small class="${c.t === s.want ? "good" : c.t === s.avoid ? "bad" : ""}">${c.t || "No trait"}</small></${x ? "button" : "div"}>`;
        const need = s => `<div class="need">${s.attrs.map((a, i) => `<span>${a}<b>${s.need[i][0]} to ${s.need[i][1]}</b></span>`).join("")}<span>Wanted<b>${s.want}</b></span><span>Not wanted<b>${s.avoid}</b></span></div>`;
        const site = () => {
          if (n >= 3) return fin(); const s = S[n], pool = s.start.slice(); let k = 0;
          const build = () => { if (k >= 4) return choose(); draw(`Step 1 of 2. Add one to your pool: pick ${k + 1} of 4`, `<div class="mics three">${s.sets[k].map((c, i) => mic(c, s, { i })).join("")}</div><p class="glab">Your pool so far</p><div class="mics">${pool.map(c => mic(c, s)).join("")}</div>`); box.querySelectorAll("[data-m]").forEach(b => b.addEventListener("click", () => { pool.push(s.sets[k][+b.dataset.m]); k++; build(); })); };
          const on = new Set();
          const choose = () => { const t = [...on].map(i => pool[i]); draw("Step 2 of 2. Choose three", `<div class="mics">${pool.map((c, i) => mic(c, s, { i, on: on.has(i) })).join("")}</div><p class="gsay">${t.length ? s.attrs.map((a, i) => `${a}: total ${t.reduce((x, c) => x + c.v[i], 0)}`).join(", ") + (t.length < 3 ? "" : ". Divide by 3.") : "Pick three microbes."}</p><div class="gbtns"><button class="go" data-x ${t.length === 3 ? "" : "disabled"}>Send these three</button></div>`); box.querySelectorAll("[data-m]").forEach(b => b.addEventListener("click", () => { const i = +b.dataset.m; on.has(i) ? on.delete(i) : on.size < 3 && on.add(i); choose(); })); box.querySelector("[data-x]").addEventListener("click", () => show(t)); };
          const show = t => { const r = Make.seaScore(s, t), p = Make.seaPts(r), best = Make.seaBest(s, pool); res.push({ pts: p, best }); draw(`Site ${n + 1}: ${p}%`, `<ul class="checks">${s.attrs.map((a, i) => `<li class="${r.inR[i] ? "yes" : "nope"}">${a}: average ${r.means[i]}, needs ${s.need[i][0]} to ${s.need[i][1]}</li>`).join("")}<li class="${r.want ? "yes" : "nope"}">${r.want ? "Has" : "Doesn't have"} the wanted trait</li><li class="${r.avoid ? "yes" : "nope"}">${r.avoid ? "Nobody has" : "Someone has"} the unwanted trait</li></ul>${p < best.pts ? `<p class="gsay">Your pool could have scored ${best.pts}% with ${best.trio.map(c => c.n).join(", ")}.</p>` : `<p class="gsay">That was the best your pool could do.</p>`}<div class="gbtns"><button class="go" data-x>${n < 2 ? "Next site" : "Finish"}</button></div>`); box.querySelector("[data-x]").addEventListener("click", () => { n++; site(); }); };
          const draw = (h, body) => { box.querySelector(".gbar span").textContent = `Site ${n + 1} of 3`; box.querySelector(".play").innerHTML = `${need(s)}<h3>${h}</h3>${body}`; };
          build();
        };
        box.innerHTML = `<div class="gbar"><span></span><span class="gclock"></span></div><div class="play"></div>`; site(); g.clock(1800, () => { while (res.length < 3) res.push({ pts: 0, best: { pts: 100, trio: [] } }); fin(); });
      } }
  };
  return { list, begin, play: (id, box, done) => list[id].play(box, done), stop, running: () => !!G };
})();
