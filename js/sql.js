/* A real SQL database in the page (SQLite, through sql.js), loaded the first time it's needed. */
window.Sql = (function () {
  "use strict";
  let starting = null, lib = null; const dbs = {};
  const base = new URL("sqljs/", document.baseURI).href;
  function start() {
    if (!starting) starting = (async () => {
      if (!window.initSqlJs) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = base + "sql-wasm.js"; s.onload = ok; s.onerror = () => no(new Error("couldn't load the database")); document.head.appendChild(s); });
      lib = await window.initSqlJs({ locateFile: f => base + f });
    })().catch(e => { starting = null; throw e; });
    return starting;
  }
  const open = name => { if (!dbs[name]) { dbs[name] = new lib.Database(); dbs[name].run(DATA.dbs[name]()); } return dbs[name]; };
  /* every run starts from clean data, so a DELETE can't spoil the next question */
  function run(name, text) {
    if (!lib) return { error: "The database is still loading." };
    try {
      const all = open(name).exec(text.replace(/[“”]/g, '"').replace(/[‘’]/g, "'")), r = all[all.length - 1];
      if (/\b(insert|update|delete|drop|alter|create|replace)\b/i.test(text)) { dbs[name].close(); delete dbs[name]; }
      return r ? { cols: r.columns, rows: r.values } : { cols: [], rows: [] };
    } catch (e) { return { error: e.message }; }
  }
  const tables = name => run(name, "SELECT name FROM sqlite_master WHERE type='table' ORDER BY rowid").rows.map(([t]) => { const r = run(name, `SELECT * FROM ${t} LIMIT 3`), n = run(name, `SELECT COUNT(*) FROM ${t}`).rows[0][0]; return { name: t, n, cols: r.cols, rows: r.rows }; });
  /* the same rows? Order only counts when the task asks for one. Column names don't matter. */
  const cell = v => (v === null ? "∅" : typeof v === "number" ? String(Math.round(v * 100) / 100) : String(v).trim().toLowerCase());
  function same(a, b, sorted) {
    if (a.error || b.error || a.rows.length !== b.rows.length) return false;
    if (a.rows.length && a.rows[0].length !== b.rows[0].length) return false;
    const s = x => { const l = x.rows.map(r => r.map(cell).join("|")); return sorted ? l : l.sort(); }, p = s(a), q = s(b);
    return p.every((x, i) => x === q[i]);
  }
  return { start, ready: () => !!lib, run, tables, same };
})();
