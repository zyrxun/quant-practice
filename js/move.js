/* Moving results and settings between two copies of the app, such as the one in Claude and the one on a phone's home screen.
   Everything becomes one code to copy and paste. Nothing is sent anywhere. */
window.Move = (function () {
  "use strict";
  const { esc } = UI; let msg = "", code = "";
  const pipe = async (bytes, s) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(s)).arrayBuffer());
  const to64 = b => { let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
  async function pack() {
    const docs = Store.all(), road = docs.road || { ts: 1 }; if (Coach.me().set) road.me = Coach.me(); road.set = Object.assign({ p: 2 }, Coach.get()); docs.road = road;
    return "QT1:" + to64(await pipe(new TextEncoder().encode(JSON.stringify(docs)), new CompressionStream("gzip")));
  }
  async function unpack(t) {
    const m = t.replace(/\s+/g, "").match(/QT1:([A-Za-z0-9+/=]+)/); if (!m) throw new Error("code");
    return JSON.parse(new TextDecoder().decode(await pipe(Uint8Array.from(atob(m[1]), c => c.charCodeAt(0)), new DecompressionStream("gzip"))));
  }
  const card = () => `<details class="card move" ${msg || code ? "open" : ""}><summary><b>Move my progress to another copy</b></summary><p>The version in Claude and the one on your home screen save separately. Copy a code from one and paste it into the other. For each day or result, the newer one is kept.</p>
    <p class="row"><button data-act="movecopy">Copy my code</button></p>${code ? `<textarea id="movecode" class="movebox" readonly rows="3" aria-label="Your code">${esc(code)}</textarea>` : ""}
    <label class="movein">Paste a code here<textarea id="movein" class="movebox" rows="3" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="QT1:…"></textarea></label><p class="row"><button class="go" data-act="movepaste">Bring it in</button></p>${msg ? `<p role="status" class="say">${esc(msg)}</p>` : ""}</details>`;
  const act = {
    async movecopy() {
      try { code = await pack(); } catch (e) { msg = "This browser is too old to make a code. Update it and try again."; return Runner.show(); }
      try { await navigator.clipboard.writeText(code); msg = "Copied. Open the other copy, go to its roadmap page and paste it there."; } catch (e) { msg = "Select all of the code in the box above and copy it."; }
      Runner.show(); const b = document.getElementById("movecode"); if (b) { b.focus({ preventScroll: true }); b.select(); }
    },
    async movepaste() {
      const t = document.getElementById("movein").value;
      try {
        const l = await unpack(t), had = Store.get("road"), n = Store.take(l), now = Store.get("road");
        if (l.road && l.road.me && !now.me && !(window.ME && window.ME.set)) { now.me = l.road.me; Store.set("road", now); }
        Coach.fresh(); code = ""; msg = n || !had.me && now.me ? "Done. Your roadmap and results are here now." : "Nothing new in that code. This copy is already up to date.";
      } catch (e) { msg = "That code isn't complete. Copy the whole thing, starting with QT1, and paste it again."; }
      Runner.show();
    }
  };
  return { card, act, pack, unpack };
})();
