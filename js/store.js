/* Saved data. Each day is one document, plus "stats" (results by question type), "code" and "talk".
   Documents live in the viewer's private part of the page's database, with a copy in this browser
   so nothing is lost if the database can't be reached. The newer copy (by ts) wins. */
window.Store = (function () {
  "use strict";
  const KEY = "daily-practice:v1";
  let docs = {}, plain = false, col = null, ready = false, onChange = () => {}, onStatus = () => {};
  const writing = {}, again = {};
  try { docs = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { docs = {}; }

  const copy = x => JSON.parse(JSON.stringify(x)), views = new WeakMap();
  /* for pages that only read: one copy, kept until the document changes, so drawing a page doesn't copy it a hundred times. Never change what this gives you. */
  const look = id => { const d = docs[id]; if (!d || plain) return {}; if (!views.has(d)) views.set(d, copy(d)); return views.get(d); };
  const keepLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(docs)); } catch (e) { /* private window */ } };

  async function push(id) {
    if (!col || !ready) return;
    if (writing[id]) { again[id] = true; return; }
    writing[id] = true;
    try {
      await col.doc(id).set(copy(docs[id]));
      onStatus("Saved to your account");
    } catch (e) {
      onStatus("Saved in this browser. Your account couldn't be reached.");
      if (e && e.code === "unavailable" && !again[id]) setTimeout(() => push(id), 4000 + Math.random() * 3000);
    }
    writing[id] = false;
    if (again[id]) { again[id] = false; push(id); }
  }

  async function connect() {
    if (!window.claude || !window.claude.use) return;
    let db, user, uid;
    try {
      [db, user] = await Promise.all([window.claude.use("db"), window.claude.use("user")]);
      uid = user && await user.id();
    } catch (e) { return; }
    if (!db || !uid) return;
    try {                                    /* another person on this browser: don't mix their scores in */
      const who = localStorage.getItem(KEY + ":who");
      if (who && who !== uid) { docs = {}; onChange(); }
      localStorage.setItem(KEY + ":who", uid);
    } catch (e) { /* private window */ }
    col = db.collection("data/users/" + uid);
    col.onSnapshot(snap => {
      let changed = false; const there = {};
      snap.docs.forEach(d => {
        const body = d.data(); there[d.id] = body.ts || 0;
        if (!docs[d.id] || (body.ts || 0) > (docs[d.id].ts || 0)) { docs[d.id] = copy(body); changed = true; }
      });
      if (!snap.metadata.fromCache && !ready) {
        ready = true; onStatus("Saved to your account");
        Object.keys(docs).forEach(id => { if (!(id in there) || (docs[id].ts || 0) > there[id]) push(id); });
      }
      if (changed) { keepLocal(); onChange(); }
    }, () => { ready = false; onStatus("Saved in this browser. Your account couldn't be reached."); });
  }

  return {
    connect, look,
    get: id => (docs[id] && !plain ? copy(docs[id]) : {}),
    set(id, body) { if (plain) return; body.ts = Date.now(); docs[id] = copy(body); keepLocal(); push(id); },
    /* run f as if nothing was saved, so that a challenge is the same for everyone */
    fair(f) { plain = true; try { return f(); } finally { plain = false; } },
    all: () => copy(docs),
    /* takes in another copy's documents. The newer one of each wins. */
    take(l) { let n = 0; Object.entries(l).forEach(([id, d]) => { if (!/^[\w-]{1,60}$/.test(id) || !d || typeof d !== "object") return; if (!docs[id] || (d.ts || 0) > (docs[id].ts || 0)) { docs[id] = copy(d); push(id); n++; } }); keepLocal(); return n; },
    days: () => Object.keys(docs).filter(k => k.startsWith("day-")).sort().map(k => Object.assign({ date: k.slice(4) }, copy(docs[k]))),
    listen(change, status) { onChange = change; onStatus = status; }
  };
})();

/* When each written question was last seen, so that the ones he hasn't had for longest come first.
   Saved as { n, q: { key: n at the time } }. The key is short: a few letters made from the text. */
window.Seen = (function () {
  "use strict";
  const key = t => { let h = 7; const s = String(t); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h.toString(36); };
  const all = () => Store.look("seen").q || {};
  /* oldest first. Questions never seen stay at the front, in the order given */
  const order = (list, text) => { const q = all(); return list.map((x, i) => [x, q[key(text(x))] || 0, i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(x => x[0]); };
  function mark(keys) { const S = Store.get("seen"), q = S.q || {}, n = (S.n || 0) + 1; keys.forEach(k => { q[k] = n; }); if (keys.length) Store.set("seen", { n, q }); }
  /* for drawing with weights: 60 for new ones, then 20 down to 1 for the newest */
  function weights(list, text) { const q = all(), t = list.map(x => q[key(text(x))] || 0), old = [...new Set(t.filter(x => x))].sort((a, b) => a - b); return x => { const v = t[list.indexOf(x)]; return v ? 20 - 19 * (old.indexOf(v) / Math.max(1, old.length - 1)) : 60; }; }
  return { key, order, mark, weights };
})();
