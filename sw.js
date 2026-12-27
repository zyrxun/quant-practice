/* Keeps the whole app on the device so that it opens with no internet. tools/build_site.py fills in the version and the lists.
   CORE is fetched before this version takes over. BIG (Python and SQLite) is fetched by offline.js afterwards, and kept between versions. */
const VERSION = "801bb190ba", CORE = ["index.html", "offline/offline.js", "css/app.css", "css/pebble.css", "css/qt.css", "js/app.js", "js/art.js", "js/bank-data.js", "js/bank-finance.js", "js/bank-more.js", "js/bank-verbal.js", "js/bank.js", "js/chains.js", "js/coach.js", "js/ears.js", "js/extra-aptitude.js", "js/extra-data.js", "js/extra-more.js", "js/extra-puzzles.js", "js/extra-trading.js", "js/extra.js", "js/fast.js", "js/firms.js", "js/games.js", "js/gen.js", "js/harness.js", "js/hire-bank.js", "js/hire.js", "js/keys.js", "js/kinds.js", "js/learn.js", "js/lessons.js", "js/make.js", "js/market.js", "js/mat.js", "js/me.js", "js/more-cases.js", "js/more-verbal.js", "js/move.js", "js/pages.js", "js/pebble.js", "js/plan.js", "js/practice.js", "js/prep-bank.js", "js/prep.js", "js/problems.js", "js/python.js", "js/quant.js", "js/rocks.js", "js/run.js", "js/sheet.js", "js/side.js", "js/sky.js", "js/sql.js", "js/store.js", "js/study.js", "js/superday.js", "js/tests.js", "js/topics.js", "js/tower.js", "js/ui.js", "js/warmups.js", "js/wear.js", "mat/index.js", "offline/app.webmanifest", "offline/font.css", "offline/icon-180.png", "offline/icon-192.png", "offline/icon-512.png", "offline/nunito-ext.woff2", "offline/nunito.woff2"], NAME = "qt-core-" + VERSION, BIG = "qt-big-d3954080c3";
self.addEventListener("install", e => e.waitUntil(caches.open(NAME).then(c => c.addAll(CORE.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => /^qt-/.test(k) && k !== NAME && k !== BIG).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url); if (r.method !== "GET" || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const page = r.mode === "navigate", core = await caches.open(NAME), hit = await core.match(page ? "index.html" : r, { ignoreSearch: true }) || await (await caches.open(BIG)).match(r, { ignoreSearch: true });
    return hit || fetch(r);
  })());
});
