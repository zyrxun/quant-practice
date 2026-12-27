/* Turns on offline use and says when everything is on the device. Only the public copy loads this. */
(function () {
  "use strict";
  const BIG = ["pyodide/pyodide-lock.json", "pyodide/pyodide.asm.js", "pyodide/pyodide.asm.wasm", "pyodide/pyodide.js", "pyodide/python_stdlib.b64.txt", "sqljs/sql-wasm.js", "sqljs/sql-wasm.wasm"], NAME = "qt-big-d3954080c3", say = t => { const b = document.getElementById("offline"); if (b) b.textContent = t; };
  if (!("serviceWorker" in navigator) || !window.isSecureContext) return say("Needs internet in this browser");
  async function big() {
    const c = await caches.open(NAME), have = new Set((await c.keys()).map(r => r.url)), left = BIG.filter(u => !have.has(new URL(u, document.baseURI).href));
    for (let i = 0; i < left.length; i++) { say(`Saving for offline: ${BIG.length - left.length + i} of ${BIG.length}`); await c.add(left[i]); }
    say("Ready to use offline");
  }
  const go = () => big().catch(() => say("Not all saved for offline yet. Open it again with internet."));
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => {});
  say("Saving for offline…");
  navigator.serviceWorker.ready.then(go); window.addEventListener("online", go);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
})();
