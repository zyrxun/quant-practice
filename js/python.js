/* Real Python in the page (Pyodide 0.26.4), loaded from this page's own files the first time it's needed. */
window.Py = (function () {
  "use strict";
  let starting = null, run = null, scratch = null;
  const base = new URL("pyodide/", document.baseURI).href;

  /* The standard library is a .zip, which can't be published, so it ships as text and is turned back here. */
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    if (!/python_stdlib\.zip/.test(url)) return realFetch(input, init);
    const text = await (await realFetch(base + "python_stdlib.b64.txt")).text();
    const bin = atob(text.replace(/\s+/g, "")), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Response(bytes, { headers: { "Content-Type": "application/zip" } });
  };
  const script = src => new Promise((ok, no) => {
    const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => no(new Error("couldn't load " + src)); document.head.appendChild(s);
  });

  function start() {
    if (!starting) starting = (async () => {
      if (!window.loadPyodide) await script(base + "pyodide.js");
      const py = await window.loadPyodide({ indexURL: base });
      py.runPython(window.HARNESS);
      run = py.globals.get("_run"); scratch = py.globals.get("_scratch");
    })().catch(e => { starting = null; throw e; });
    return starting;
  }
  /* curly quotes, tabs and odd spaces from pasting */
  const tidy = t => t.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\t/g, "    ").replace(/\u00a0/g, " ");
  return {
    start,
    ready: () => !!run,
    check: (code, p) => JSON.parse(run(tidy(code), p.fn, JSON.stringify(p.tests), p.mode)),
    scratch: code => JSON.parse(scratch(tidy(code)))
  };
})();
