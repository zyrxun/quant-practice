/* Turning speech into words, for the video interview and the spoken questions in daily practice.
   One place that knows whether the page can hear, keeps the words, and says in plain words why it can't.
   A "session" is one answer: { text, part, heard, state, why }. */
window.Ears = (function () {
  "use strict";
  const { esc, icon } = UI;
  let api = null, cur = null, asked = false, waiting = true;

  const WHY = {
    /* which window this is decides what would help: the website outside Claude, Chrome, or a window of the Claude app */
    get none() {
      if (!(window.claude && window.claude.use)) return "Speech to text only works when this page is open in Claude.";
      if (/Chrome\//.test(navigator.userAgent) && !/Electron|Claude\//.test(navigator.userAgent)) return "Claude's speech to text isn't available in this browser at the moment. Refreshing the page may help.";
      return "This window can't turn speech into words. Chrome can, and so can the main window of the Claude app on a Mac or PC.";
    },
    waiting: "Claude is still connecting to this page. Give it a few seconds, then try again.",
    not_granted: "Listening isn't allowed for this page yet. Open the page's Permissions menu in Claude and allow dictation. On a Mac, also check System Settings, Privacy and Security, Microphone.",
    dismissed: "The question about listening was closed without an answer. Try again and choose Allow.",
    no_gesture: "Listening has to be started with a click. Press the button to start it.",
    unavailable: "Speech to text isn't available for your account in this window. Try the page in Chrome.",
    rate_limited: "Something else is already using speech to text, such as voice in a Claude chat. Close that, then try again.",
    viewer_stopped: "Listening was stopped with the Stop button.",
    hidden: "Listening stopped because you went to another tab or window.",
    time_limit: "Listening had been on for an hour, so it stopped.",
    stopped: "Listening stopped before it got going.",
    upstream_error: "The microphone or the speech service didn't answer.",
    silent: "No sound is reaching the microphone. Check that the right one is picked in your computer's sound settings.",
    nowords: "There's sound, but no words are coming through.",
    nothing: "No words are coming through. Check that the right microphone is picked in your computer's sound settings."
  };
  const why = s => WHY[s && s.why] || (s && s.why ? WHY.upstream_error : ""), join = (a, b) => `${a} ${b}`.replace(/\s+/g, " ").trim(), words = s => (s ? join(s.text, s.part) : "");
  const count = t => (String(t).match(/\S+/g) || []).length;
  function tell(s) { if (s && s.on) s.on(s); paint(); }

  /* d is Claude's speech to text, or null where this window has none */
  function wire(d) {
    waiting = false; api = d; if (!d) return paint();
    d.onPartial(({ text }) => { if (!cur) return; cur.part = text || ""; got(); });
    d.onFinal(({ text }) => { if (!cur) return; cur.text = join(cur.text, text || ""); cur.part = ""; got(); });
    if (d.onState) d.onState(({ state, reason }) => {
      const s = cur; if (!s || s.opening) return;
      if (state !== "idle") { s.state = state; return paint(); }
      s.state = "off"; if (!s.done && !s.why) { s.why = reason || "upstream_error"; tell(s); }
    });
    paint();
  }
  function got() { const s = cur; if (s.part || s.text) { s.heard = performance.now(); if (["silent", "nowords", "nothing"].includes(s.why)) s.why = ""; } tell(s); }

  /* must be called straight from a click. s.go(true) is called once it is listening, s.go(false) if it can't.
     The answers are in English, whatever language the computer is set to. */
  function open(s) {
    const turn = s.turn = (s.turn || 0) + 1, mine = () => s.turn === turn && !s.done, end = (ok, code) => { if (!mine()) return; s.opening = false; s.state = ok ? "listening" : "off"; s.why = ok ? "" : code || "upstream_error"; s.t0 = performance.now(); if (ok) asked = true; tell(s); if (s.go) s.go(ok); };
    if (cur && cur !== s) cur.done = true; cur = s; Object.assign(s, { part: "", heard: 0, loud: 0, why: "", state: "opening", opening: true, done: false, t0: performance.now() });
    const start = o => { try { return Promise.resolve(api.start(o)); } catch (e) { return Promise.reject(e); } };
    if (!api) setTimeout(end, 0, false, waiting ? "waiting" : "none");
    else start({ language: "en" }).catch(e => (e && ["unavailable", "invalid_argument"].includes(e.code) ? start() : Promise.reject(e))).then(() => end(true), e => end(false, e && e.code));
    paint(); return s;
  }
  const start = more => open(Object.assign({ text: "" }, more));
  /* from a click: listen again and keep the words so far */
  function again() { const s = cur; if (!s) return; s.text = words(s); if (api && s.state !== "off") { try { Promise.resolve(api.stop()).catch(() => {}); } catch (e) { /* not running */ } } open(s); }
  /* ends once the last words are in, or after four seconds */
  async function stop(s) {
    if (!s) return ""; s.done = true;
    if (api && cur === s && s.state !== "off") { try { await Promise.race([api.stop(), new Promise(r => setTimeout(r, 4000))]); } catch (e) { /* already stopped */ } }
    s.state = "off"; return words(s);
  }
  function drop(s) { if (!s) return; s.done = true; s.on = null; if (cur === s) { cur = null; if (api && s.state !== "off") { try { Promise.resolve(api.stop()).catch(() => {}); } catch (e) { /* not running */ } } } s.state = "off"; }

  /* level: how loud the microphone is right now, when the page has its own sound. Called while he speaks */
  function watch(s, level) {
    if (!s || s.done || s.state !== "listening") return; if (level > 0.012) s.loud++;
    const quiet = (performance.now() - (s.heard || s.t0)) / 1000; if (quiet > 9 && !s.heard && !s.why) { s.why = level === undefined ? "nothing" : s.loud < 5 ? "silent" : "nowords"; tell(s); }
  }

  /* say it into a text box instead of typing. The same button stops it */
  let into = null;
  function dictate(id) {
    if (into) { const o = into; into = null; stop(o.s).then(() => paint()); paint(); if (o.id === id) return; }
    const t = document.getElementById(id); if (!t) return; const had = t.value.trim();
    into = { id, s: null }; into.s = start({ on(s) { const b = document.getElementById(id); if (!b) { if (into && into.s === s) into = null; return drop(s); } const w = words(s); if (w) { b.value = had ? had + " " + w : w; b.dispatchEvent(new Event("input", { bubbles: true })); } } }); paint();
  }
  /* the box is about to go, or to hold something else: stop, and keep what's already in it */
  function quit() { if (into) { const o = into; into = null; drop(o.s); } }
  const mic = id => (api ? `<div class="microw"><button type="button" data-act="dictate" data-v="${id}">${icon("mic")}<span>${into && into.id === id ? "Stop" : "Say it instead of typing"}</span></button><div class="ears" data-for="${id}" role="status"></div></div>` : "");

  /* When the page can't listen, the computer's own dictation still can, because it types into any box.
     Shown while recording, so his words are caught as he says them. Kept here, since the page can be redrawn */
  let typed = "";
  const touch = navigator.maxTouchPoints > 1, kind = /Mac/.test(navigator.platform) && !touch ? "mac" : /Win/.test(navigator.platform) ? "win" : touch ? "touch" : "other";
  const HOW = {
    mac: "Click in the box, press the microphone key on your keyboard (or choose Edit, then Start Dictation, in the menu bar), and talk.",
    win: "Click in the box, press the Windows key and H together, and talk.",
    touch: "Tap the box, press the microphone on your keyboard, and talk.",
    other: "Click in the box, turn on your computer's own dictation if it has one, and talk."
  }[kind];
  const stay = () => `<p>${{ mac: "You can also stay here and let your Mac type your words. Turn on Dictation first, in System Settings, Keyboard. The next screen shows how to start it.", win: "You can also stay here and let Windows type your words. The next screen shows how.", touch: "You can also stay here and let your keyboard type your words. The next screen shows how.", other: "You can also stay here and type your main points." }[kind]}</p>`;
  const own = () => `<div class="ownbox"><label for="own">Your words</label><p class="tell">${HOW}</p><textarea id="own" rows="4" data-focus placeholder="Your words show up here">${esc(typed)}</textarea></div>`;
  const mine = () => { const b = document.getElementById("own"); return (b ? b.value : typed).trim(); }, fresh = () => { typed = ""; };
  document.addEventListener("input", e => { if (e.target.id === "own") typed = e.target.value; });

  /* the line under the question: what it can hear, or why it can't and what to press */
  const box = (live, extra = "") => `<div class="ears" data-live="${live ? 1 : ""}" data-extra="${esc(extra)}" role="status">${inside(live, extra)}</div>`;
  function inside(live, extra) {
    const s = cur, t = words(s); if (!s) return "";
    if (s.state === "opening") return `<p class="tell">${icon("mic")}<span>Getting ready to listen. If Claude asks to use your microphone, choose Allow.</span></p>`;
    if (s.why) return `<div class="say">${icon("cross")}<div><b>I can't hear you${t ? " any more" : ""}</b><p>${esc(why(s))}</p>${s.why === "none" && extra ? stay() : ""}<p class="row">${s.why === "none" ? "" : `<button data-act="hear">Try listening again</button>`}${extra ? `<button data-act="${extra.split("|")[0]}">${esc(extra.split("|")[1])}</button>` : ""}</p></div></div>`;
    if (live) return t ? `<p class="heard">${esc(t.length > 260 ? "…" + t.slice(-250).replace(/^\S*\s/, "") : t)}</p>` : `<p class="tell">${icon("mic")}<span>Listening. Your words show up here as you talk.</span></p>`;
    return `<p class="tell ${s.heard ? "hears" : ""}">${icon(s.heard ? "check" : "mic")}<span>${s.heard ? "I can hear your words." : "Listening for your words."}</span></p>`;
  }
  function paint() {
    document.querySelectorAll(".ears").forEach(b => { const f = b.dataset.for, h = f ? (into && into.id === f ? inside(false, "") : "") : inside(!!b.dataset.live, b.dataset.extra); if (b._h !== h) { b._h = h; b.innerHTML = h; } });
    document.querySelectorAll('[data-act="dictate"] span').forEach(b => { const t = into && into.id === b.parentElement.dataset.v ? "Stop" : "Say it instead of typing"; if (b.textContent !== t) b.textContent = t; });
  }

  return { wire, start, again, stop, drop, watch, dictate, quit, mic, box, own, mine, fresh, paint, why, get none() { return WHY.none; }, words, count, get can() { return !!api; }, get now() { return cur; }, get asked() { return asked; } };
})();
