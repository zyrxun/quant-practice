/* The music and sounds for a rock clash, Avalanche and Drill Sergeant. There are no recordings: the browser makes every sound from plain waves and noise, so nothing has to load.
   kit() is the instruments and the sounds, on any audio context (the tests play it into a file). The rest decides when to play them.
   prefs.snd: 2 music and sounds (what you start with), 1 sounds only, 0 off. */
window.Sound = (function () {
  "use strict";
  const hz = n => 440 * 2 ** ((n - 69) / 12), mix = (a, b, t) => a + (b - a) * t, lim = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);

  /* ---------- the tune: eight bars in D minor, sixteen steps to a bar. Each bar is its lowest note, its chord, and the tune as [step, note, how many steps] ---------- */
  const BARS = [
    [38, [62, 65, 69], [[0, 74, 6], [6, 72, 2], [8, 74, 4], [12, 77, 4]]], [38, [62, 65, 69], [[0, 76, 6], [6, 74, 2], [8, 69, 8]]],
    [34, [58, 62, 65], [[0, 70, 6], [6, 72, 2], [8, 74, 4], [12, 77, 4]]], [36, [60, 64, 67], [[0, 79, 6], [6, 77, 2], [8, 76, 4], [12, 72, 4]]],
    [38, [62, 65, 69], [[0, 74, 6], [6, 76, 2], [8, 77, 4], [12, 81, 4]]], [41, [60, 65, 69], [[0, 81, 6], [6, 79, 2], [8, 77, 8]]],
    [31, [58, 62, 67], [[0, 79, 4], [4, 77, 4], [8, 74, 4], [12, 70, 4]]], [33, [57, 61, 64], [[0, 73, 4], [4, 76, 4], [8, 81, 8]]]
  ];
  const GALLOP = [1, 0, .6, .7, 1, 0, .6, .7, 1, 0, .6, .7, 1, 0, .6, .7], ARP = [0, 1, 2, 3, 2, 1, 0, 2, 3, 2, 1, 2, 0, 2, 1, 3], CLIMB = [74, 77, 79, 81, 84, 86, 89, 91, 93, 96];

  function kit(ctx, dest) {
    const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const squeeze = ctx.createDynamicsCompressor(); squeeze.threshold.value = -16; squeeze.ratio.value = 6; squeeze.attack.value = .004; squeeze.release.value = .16; /* and nothing can ever go over the top: loud peaks are rounded off */
    const soft = ctx.createWaveShaper(), into = gain(.36, soft); soft.curve = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh((i / 1024 - 1) * 2.2) * .96); soft.connect(dest); squeeze.connect(into);
    const master = gain(1, squeeze), music = gain(0, master), fx = gain(1, master), rate = ctx.sampleRate;
    const buffer = (secs, f) => { const b = ctx.createBuffer(1, Math.ceil(secs * rate), rate), d = b.getChannelData(0); f(d); return b; };
    const WHITE = buffer(2, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
    /* deep noise, faded into its own start so it can go round for ever without a click */
    const BROWN = buffer(4, d => { let v = 0; for (let i = 0; i < d.length; i++) { v = (v + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = v * 3.5; } const n = Math.floor(rate / 4); for (let i = 0; i < n; i++) { const t = i / n; d[i] = d[i] * t + d[d.length - n + i] * (1 - t); } });
    /* an echo off the mountains */
    const echo = ctx.createConvolver(); echo.buffer = buffer(1.7, d => { for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }); const wet = gain(.16, master); echo.connect(wet);
    const side = (pan, to) => { if (!pan || !ctx.createStereoPanner) return to; const p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(to); return p; };
    const shape = (g, t, a, v, d) => { g.setValueAtTime(.0001, t); g.exponentialRampToValueAtTime(Math.max(.0002, v), t + a); g.exponentialRampToValueAtTime(.0001, t + a + d); };
    /* one note. f to f2 slides, cut is a lowpass (cut to cut2), wah sends some to the echo */
    function tone(t, o) {
      const g = gain(0), d = o.d, a = o.a || .004, end = t + a + d + .03; shape(g.gain, t, a, o.v, d); let into = g; if (o.cut) { const l = ctx.createBiquadFilter(); l.type = "lowpass"; l.Q.value = o.q || 1; l.frequency.setValueAtTime(o.cut, t); if (o.cut2) l.frequency.exponentialRampToValueAtTime(o.cut2, t + a + d); l.connect(g); into = l; }
      (o.spread ? [-o.spread, o.spread] : [0]).forEach(det => { const s = ctx.createOscillator(); s.type = o.type || "sine"; s.detune.value = det; s.frequency.setValueAtTime(o.f, t); if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, t + (o.slide || a + d)); s.connect(into); s.start(t); s.stop(end); });
      g.connect(side(o.pan, o.to || fx)); if (o.wah) { const w = gain(o.wah, echo); g.connect(w); }
    }
    function hiss(t, o) {
      const s = ctx.createBufferSource(), l = ctx.createBiquadFilter(), g = gain(0), a = o.a || .003, end = t + a + o.d; s.buffer = WHITE; s.loop = true; l.type = o.type || "bandpass"; l.Q.value = o.q || .8; l.frequency.setValueAtTime(o.f, t); if (o.f2) l.frequency.exponentialRampToValueAtTime(o.f2, end); shape(g.gain, t, a, o.v, o.d);
      s.connect(l); l.connect(g); g.connect(side(o.pan, o.to || fx)); if (o.wah) { const w = gain(o.wah, echo); g.connect(w); } s.start(t, Math.random() * 1.5); s.stop(end + .03);
    }

    /* ---------- the band ---------- */
    const kick = (t, v) => { tone(t, { f: 150, f2: 44, slide: .09, d: .2, v: .85 * v, to: music }); hiss(t, { type: "highpass", f: 2500, d: .012, v: .16 * v, to: music }); };
    const snare = (t, v) => { hiss(t, { f: 1900, q: .6, d: .13, v: .42 * v, to: music, wah: .25 }); tone(t, { type: "triangle", f: 215, f2: 150, d: .09, v: .3 * v, to: music }); };
    const hat = (t, v, open) => hiss(t, { type: "highpass", f: 7600, d: open ? .11 : .03, v: .13 * v, to: music, pan: .2 });
    const drum = (t, n, v) => tone(t, { f: hz(n) * 1.6, f2: hz(n), slide: .06, d: .34, v: .6 * v, to: music, wah: .5 });
    /* one sixteenth of a bar. p is how far down the mountain they are (0 to 1), hot is how hot your rock is, on says which players are in, up lifts the key */
    function step(n, t, len, p, hot, on, up) {
      const i = n & 15, bar = (n >> 4) % 8, lap = n >> 7, [root, chord, tune] = BARS[bar], push = GALLOP[i];
      if (push) tone(t, { type: "sawtooth", f: hz(root + up + (i % 8 === 6 ? 12 : 0)), d: len * (i % 4 ? .8 : 1.5), v: .3 * push, cut: mix(700, 1700, hot) + p * 500, cut2: 260, q: 2.5, to: music });
      if (i % 4 === 2 || (on.busy && i % 2 === 0) || on.wild) hat(t, i % 4 === 2 ? 1 : .55, i === 14);
      if (on.kick && (i === 0 || i === 8 || (on.snare && i % 4 === 0))) kick(t, i % 8 ? .85 : 1);
      if (on.snare && (i === 4 || i === 12)) snare(t, 1); if (on.wild && i % 2 === 0 && i % 4) snare(t, .32);
      if (on.arp) { const k = ARP[(i + (lap % 2 ? 4 : 0)) & 15], note = k === 3 ? chord[0] + 12 : chord[k]; tone(t, { type: "square", f: hz(note + 12 + up), d: .11, v: .075 * (i % 4 ? .75 : 1.1), cut: mix(1300, 4200, hot), cut2: 700, to: music, pan: i % 2 ? .35 : -.35, wah: .35 }); }
      if (on.tune) tune.forEach(([s, note, l]) => { if (s !== i) return; const o = { type: "sawtooth", d: len * l * .95, a: .012, cut: mix(1500, 3600, hot), cut2: 900, spread: 7, to: music, wah: .5 }; tone(t, Object.assign({ f: hz(note + up), v: .13 }, o)); if (on.busy) tone(t, Object.assign({ f: hz(note + up - 12), v: .085 }, o)); });
      if (i % 16 === 0) chord.forEach((c, k) => tone(t, { type: "triangle", f: hz(c + up), a: .05, d: len * 15, v: .1, to: music, pan: (k - 1) * .5, wah: .4 }));
      if (bar === 7 && i >= 8 && on.kick && !on.wild) drum(t, [50, 50, 47, 47, 45, 45, 41, 41][i - 8] + up, i % 2 ? .5 : .9);
    }

    /* ---------- the rocks rolling: two loops that follow their speed ---------- */
    function roller(pan, size) {
      const s = ctx.createBufferSource(), l = ctx.createBiquadFilter(), g = gain(0), bump = gain(.75), wob = ctx.createOscillator(), dep = gain(.25), f = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), fg = gain(0), out = side(pan, fx);
      s.buffer = BROWN; s.loop = true; l.type = "lowpass"; l.frequency.value = 120; s.connect(l); l.connect(bump); bump.connect(g); g.connect(out); wob.frequency.value = 3; wob.connect(dep); dep.connect(bump.gain); f.buffer = WHITE; f.loop = true; fl.type = "bandpass"; fl.frequency.value = 900; fl.Q.value = .5; f.connect(fl); fl.connect(fg); fg.connect(out); s.start(); f.start(); wob.start();
      return (kmh, heat) => { const t = ctx.currentTime, to = (p, v) => p.setTargetAtTime(v, t, .12); to(g.gain, kmh ? size * lim(.09 + kmh * .0021, 0, .5) : 0); to(l.frequency, 170 + lim(kmh, 0, 260) * 4); to(wob.frequency, 2 + kmh / 16); to(fg.gain, kmh ? size * heat * .05 : 0); to(fl.frequency, 700 + heat * 1500); };
    }

    /* ---------- the moments. t is when ---------- */
    const S = {
      /* a right answer. The notes climb as you get more in a row */
      right(t, n, far) {
        if (far) { tone(t, { type: "triangle", f: hz(62), f2: hz(65), slide: .06, d: .18, v: .15, pan: .65 }); hiss(t, { f: 400, f2: 1500, a: .08, d: .22, v: .12, pan: .65 }); return; }
        const a = CLIMB[Math.min(n, 7)], b = CLIMB[Math.min(n, 7) + 2]; [[a, 0], [b, .075]].forEach(([k, w]) => { tone(t + w, { type: "triangle", f: hz(k), d: .3, v: .42, wah: .4 }); tone(t + w, { f: hz(k + 12), d: .2, v: .15 }); }); hiss(t, { f: 350, f2: 3200, a: .12, d: .34, v: .32, pan: -.3 }); tone(t, { f: 70, f2: 130, slide: .2, d: .26, v: .3 });
      },
      /* a wrong one: it drops, and the rock skids */
      wrong(t, far) { const v = far ? .45 : 2, pan = far ? .65 : -.2; tone(t, { type: "sawtooth", f: 196, f2: 92, slide: .3, d: .34, v: .24 * v, cut: 1500, cut2: 380, pan }); tone(t + .02, { type: "square", f: 98, f2: 49, slide: .3, d: .3, v: .12 * v, cut: 500, pan }); hiss(t + .03, { f: 2300, f2: 480, d: .5, v: .24 * v, q: 1.6, pan }); [.1, .17, .27, .4].forEach(w => hiss(t + w, { f: rnd(900, 2000), d: .03, v: .2 * v, q: 4, pan })); },
      skip(t) { hiss(t, { f: 1400, f2: 600, d: .14, v: .34 }); },
      /* a new colour of fire. k is 1 to 4, and the hotter ones ring */
      flare(t, k, far) { const v = far ? .35 : 1, pan = far ? .6 : -.25; hiss(t, { type: "lowpass", f: 300, f2: 4200, a: .16, d: .26, v: .34 * v, pan }); hiss(t + .2, { type: "lowpass", f: 4200, f2: 260, d: .8, v: .26 * v, pan, wah: .4 }); tone(t, { f: 92, f2: 38, d: .6, v: .55 * v, pan }); if (!far && k > 1) [62, 69, 74, 81].slice(0, k).forEach((n, i) => tone(t + .1 + i * .05, { type: "triangle", f: hz(n + 12), d: .7, v: .11, wah: .8 })); },
      /* 3, 2, 1, go. Then the last ten seconds, where the last three are higher */
      count(t, n) { if (n === 0) { [74, 81, 86].forEach(k => tone(t, { type: "square", f: hz(k), d: .5, v: .11, cut: 3400, wah: .5 })); hiss(t, { f: 500, f2: 5000, a: .1, d: .4, v: .22 }); tone(t, { f: 120, f2: 40, d: .5, v: .6 }); } else tone(t, { type: "square", f: hz(69), d: .16, v: .3, cut: 2800, wah: .3 }); },
      late(t, n) { const hot = n <= 3; tone(t, { type: "square", f: hz(hot ? 86 : 81), d: hot ? .16 : .07, v: hot ? .2 : .14, cut: 4200 }); tone(t, { f: 78, f2: 40, d: .16, v: .5 }); tone(t + .17, { f: 70, f2: 38, d: .16, v: .34 }); },
      thud(t, v) { tone(t, { type: "triangle", f: 150, f2: 60, d: .13, v: .42 * v, pan: -.3 }); hiss(t, { f: 1100, d: .06, v: .3 * v, q: 1.5, pan: -.3 }); },
      /* off a ramp and into the air */
      leap(t) { hiss(t, { f: 500, f2: 2600, a: .12, d: .32, v: .26, pan: -.3 }); tone(t, { type: "triangle", f: 180, f2: 420, slide: .22, d: .26, v: .16, pan: -.3 }); },
      /* the ending */
      rush(t, len) { hiss(t, { type: "bandpass", f: 180, f2: 2600, a: len * .92, d: .08, v: .6, q: .7 }); [[-.6, 52], [.6, 55]].forEach(([pan, f]) => tone(t, { type: "sawtooth", f, f2: f * 3.4, slide: len, a: len * .9, d: .1, v: .24, cut: 260, cut2: 2200, pan })); },
      hit(t, big) {
        tone(t, { f: 160, f2: 28, slide: .5, d: .7 + big * .5, v: 1 }); tone(t, { type: "triangle", f: 320, f2: 60, slide: .12, d: .2, v: .6 }); hiss(t, { type: "lowpass", f: 5200, f2: 180, d: .4 + big * .4, v: .8, wah: .7 });
        [[1, 733], [.8, 1190], [.6, 1741], [.5, 2380]].forEach(([v, f]) => tone(t, { type: "square", f, f2: f * .8, d: .05, v: .13 * v, cut: 5200, wah: .5 })); for (let i = 0; i < 6 + big * 8; i++) hiss(t + rnd(.04, .5), { f: rnd(900, 3800), d: rnd(.02, .05), v: rnd(.05, .16), q: 5, pan: rnd(-.8, .8) });
      },
      crack(t, i) { [0, .018, .045].forEach((w, k) => { hiss(t + w, { type: "highpass", f: 1500 + i * 500, d: .035, v: .55 - k * .12, wah: .3 }); tone(t + w, { type: "square", f: 900 + i * 260 + k * 170, f2: 240, d: .03, v: .16 }); }); tone(t, { f: 130, f2: 50, d: .14, v: .4 }); },
      /* everything stops for a moment before it breaks */
      hold(t) { tone(t, { f: hz(98), d: .3, v: .05 }); hiss(t, { type: "highpass", f: 3000, f2: 9000, a: .2, d: .03, v: .22 }); },
      shatter(t) {
        tone(t, { f: 130, f2: 22, slide: 1, d: 1.7, v: 1 }); tone(t, { type: "sawtooth", f: 90, f2: 26, slide: .7, d: .8, v: .4, cut: 700, cut2: 90 }); hiss(t, { type: "lowpass", f: 8000, f2: 140, d: 1.5, v: 1, wah: 1 }); hiss(t, { type: "highpass", f: 2600, d: .3, v: .4, wah: .6 });
        for (let i = 0; i < 34; i++) { const w = .1 + 1.8 * (i / 34) ** 1.5 + rnd(0, .06), v = 1 - i / 40; hiss(t + w, { f: rnd(700, 4200), d: rnd(.02, .07), v: .22 * v, q: 5, pan: rnd(-.9, .9) }); if (i % 4 === 0) tone(t + w, { type: "triangle", f: rnd(1500, 3600), d: .12, v: .05 * v, pan: rnd(-.9, .9), wah: .5 }); }
      },
      /* time slows down just before they meet */
      slow(t) { tone(t, { f: 130, f2: 34, slide: .5, a: .02, d: .75, v: .8 }); hiss(t, { type: "lowpass", f: 2400, f2: 160, a: .03, d: .6, v: .4, wah: .5 }); },
      /* the wall of fire, then the crowd. big is when the winner stops between them: more voices, and clapping */
      wipe(t) { hiss(t, { type: "bandpass", f: 260, f2: 2400, a: .34, d: .5, v: .62, q: .6 }); tone(t, { f: 58, f2: 104, slide: .4, a: .3, d: .4, v: .4 }); },
      cheer(t, big) {
        const len = big ? 2.3 : 1.5, v = big ? 2.6 : 2; hiss(t, { f: 900, f2: 1500, q: .7, a: .22, d: len, v: .17 * v, wah: .5 }); hiss(t, { f: 2400, f2: 1900, q: .9, a: .3, d: len * .8, v: .08 * v });
        for (let i = 0; i < (big ? 11 : 6); i++) { const w = rnd(0, big ? .5 : .7), f = rnd(330, 560), pan = rnd(-.8, .8), d = rnd(.45, .95); tone(t + w, { type: "sawtooth", f: f * .8, f2: f * rnd(1.2, 1.5), slide: .16, a: .05, d, v: .05 * v, cut: 1500, cut2: 900, q: 3, spread: 9, pan, wah: .5 }); }
        for (let i = 0; i < (big ? 46 : 14); i++) hiss(t + rnd(.1, len), { f: rnd(1100, 2300), d: rnd(.015, .035), v: rnd(.06, .15) * v, q: 1.6, pan: rnd(-.9, .9), wah: .2 });
        if (!big) { hiss(t, { type: "lowpass", f: 420, f2: 240, a: .1, d: 1.3, v: .5 }); for (let i = 0; i < 26; i++) hiss(t + rnd(.1, 1.4), { f: rnd(600, 2200), d: rnd(.01, .04), v: rnd(.05, .14), q: 3, pan: rnd(-.4, .4) }); }
      },
      /* ---------- Avalanche ---------- */
      /* you've got a power-up, or it has turned gold */
      prize(t, gold) { (gold ? [74, 78, 81, 86, 90] : [69, 74, 81]).forEach((n, i) => tone(t + i * .07, { type: "square", f: hz(n + 5), d: .22, v: .2, cut: 3800, wah: .5 })); if (gold) [98, 102, 105].forEach((n, i) => tone(t + .38 + i * .06, { type: "triangle", f: hz(n), d: .5, v: .1, wah: .8 })); },
      /* throwing something. Then what it sounds like when one hits you: rock, lightning, ice, wood */
      throwing(t, k, gold) { hiss(t, { f: 420, f2: k === 1 ? 5200 : 2600, a: .1, d: .4, v: gold ? .85 : .65 }); tone(t, { type: "sawtooth", f: k > 2 ? 140 : 300, f2: k > 2 ? 620 : 90, slide: .34, d: .4, v: .3, cut: 1700, cut2: 500 }); if (k === 4) { hiss(t, { type: "lowpass", f: 700, f2: 2400, a: .05, d: .9, v: .6 }); tone(t, { f: 70, f2: 150, slide: .5, d: .7, v: .5 }); } },
      warn(t) { [0, .16, .32].forEach(w => tone(t + w, { type: "square", f: hz(88), f2: hz(82), slide: .1, d: .1, v: .28, cut: 3600 })); hiss(t, { f: 300, f2: 1700, a: 1.4, d: .4, v: .34 }); },
      struck(t, k) { if (k === 3) return S.splat(t); if (k === 0 || k === 5) S.bonk(t + .12, .8); if (k === 2) S.teeth(t + .4); if (k === 1) { hiss(t, { type: "highpass", f: 2200, d: .16, v: .9, wah: .8 }); [0, .03, .07, .12].forEach(w => tone(t + w, { type: "sawtooth", f: rnd(700, 1900), f2: 90, d: .07, v: .22 })); hiss(t + .05, { type: "lowpass", f: 1400, f2: 90, d: 1.1, v: .7, wah: .8 }); tone(t, { f: 120, f2: 30, d: .7, v: .8 }); return; } tone(t, { f: 170, f2: 34, slide: .3, d: .45, v: .95 }); hiss(t, { type: k === 2 ? "highpass" : "lowpass", f: k === 2 ? 3200 : 3600, f2: k === 2 ? 5200 : 200, d: .4, v: .62, wah: .4 }); for (let i = 0; i < 7; i++) hiss(t + rnd(.03, .35), { f: k === 2 ? rnd(3000, 7000) : rnd(700, 2400), d: .03, v: .2, q: 6, pan: rnd(-.5, .5) }); if (k === 2) [96, 101, 93].forEach((n, i) => tone(t + i * .04, { type: "triangle", f: hz(n), d: .2, v: .13, wah: .6 })); },
      /* the silly ones: slime, a knock on the head, a slide whistle, teeth, ice falling off, a rock sliding down glass, and a sad trombone. v is how loud */
      splat(t, v) { v = v || 1; hiss(t, { type: "lowpass", f: 1500, f2: 180, d: .2, v: .95 * v, wah: .2 }); tone(t, { f: 260, f2: 55, slide: .13, d: .22, v: .8 * v }); hiss(t + .05, { f: 700, f2: 2300, d: .12, v: .4 * v, q: 3 }); [.2, .31, .45].forEach((w, i) => tone(t + w, { f: 420 + i * 90, f2: 900 + i * 160, slide: .06, d: .07, v: .22 * v })); },
      bonk(t, v) { v = v || 1; tone(t, { type: "square", f: 540, f2: 210, slide: .06, d: .1, v: .4 * v, cut: 1800 }); tone(t, { type: "triangle", f: 980, f2: 700, d: .09, v: .4 * v }); for (let i = 0; i < 6; i++) tone(t + .1 + i * .07, { type: "triangle", f: i % 2 ? 190 : 330, f2: i % 2 ? 330 : 190, slide: .06, d: .06, v: .3 * v * (1 - i / 7) }); },
      banana(t) { tone(t, { type: "triangle", f: 1500, f2: 330, slide: .44, d: .46, a: .02, v: .34, wah: .3 }); S.bonk(t + .56, .8); },
      teeth(t, v) { for (let i = 0; i < 12; i++) hiss(t + i * .055, { f: i % 2 ? 3300 : 4300, d: .018, v: .34 * (v || 1), q: 9 }); },
      thaw(t) { for (let i = 0; i < 9; i++) hiss(t + rnd(0, .22), { f: rnd(3000, 7500), d: .035, v: .24, q: 6, pan: rnd(-.4, .4) }); [100, 105, 96].forEach((n, i) => tone(t + i * .05, { type: "triangle", f: hz(n), d: .2, v: .09, wah: .5 })); },
      squeak(t) { for (let i = 0; i < 5; i++) tone(t + .55 + i * .24, { f: 1250 - i * 90, f2: 980 - i * 80, slide: .18, a: .03, d: .17, v: .085 }); },
      sad(t) { [[0, 58, .3], [.34, 57, .3], [.68, 56, .3], [1.02, 55, 1]].forEach(([w, n, d], i) => { for (let j = 0; j < (i === 3 ? 6 : 1); j++) tone(t + w + j * .15, { type: "sawtooth", f: hz(n - j * .12), f2: hz(n - .35 - j * .12), a: .03, d: i === 3 ? .15 : d, v: .34 * (i === 3 ? 1 - j * .13 : 1), cut: 1500, cut2: 480, spread: 5, wah: .4 }); }); },
      block(t) { [[0, 81], [.02, 88], [.05, 93]].forEach(([w, n]) => tone(t + w, { type: "triangle", f: hz(n), d: .7, v: .26, wah: .9 })); tone(t, { f: 260, f2: 130, d: .14, v: .5 }); },
      /* between places: the long fall, going through, and the gate */
      fall(t) { hiss(t, { type: "bandpass", f: 300, f2: 1900, a: 1.35, d: .5, v: .6, q: .6 }); tone(t, { type: "sawtooth", f: 46, f2: 120, slide: 1.6, a: 1.2, d: .5, v: .34, cut: 300, cut2: 1500 }); hiss(t + 2.3, { type: "bandpass", f: 1500, f2: 420, a: .2, d: 1.1, v: .34, q: .6 }); },
      burst(t, k) { tone(t, { f: 150, f2: 24, slide: .9, d: 1.4, v: 1 }); hiss(t, { type: "lowpass", f: [0, 3000, 5000, 4200, 6500][k] || 4000, f2: 160, d: 1.1, v: .85, wah: 1 }); [62, 69, 74, 81].forEach((n, i) => tone(t + .12 + i * .05, { type: "triangle", f: hz(n), d: 1, v: .11, wah: .9 })); if (k > 2) for (let i = 0; i < 14; i++) hiss(t + rnd(.03, .7), { f: rnd(900, 3800), d: rnd(.02, .05), v: .2, q: 5, pan: rnd(-.8, .8) }); },
      gate(t) { for (let i = 0; i < 6; i++) hiss(t - .02 + i * .005, { f: 1200 + i * 200, d: .03, v: .2, q: 5 }); tone(t, { f: 120, f2: 28, slide: .3, d: .9, v: 1 }); [[.7, 311], [.5, 466], [.4, 740], [.3, 1108]].forEach(([v, f]) => tone(t, { type: "square", f, f2: f * .97, d: .7 * v, v: .15 * v, cut: 3400, wah: .8 })); hiss(t, { type: "lowpass", f: 3000, f2: 150, d: .5, v: .8, wah: .6 }); },
      pop(t) { const pan = rnd(-.7, .7); tone(t, { f: 190, f2: 60, d: .16, v: .24, pan }); hiss(t, { type: "lowpass", f: 3600, f2: 400, d: .5, v: .16, pan, wah: .6 }); },
      /* ---------- Drill Sergeant ---------- */
      /* his whistle when it's your turn, turning to the next rock, you picking who's next, the drill itself, and the drill on a hard hat */
      whistle(t) { [0, .15].forEach((w, i) => { for (let j = 0; j < (i ? 9 : 3); j++) tone(t + w + j * .034, { f: 2350 + (j % 2) * 190, f2: 2450 + (j % 2) * 120, slide: .03, d: .03, v: .2, wah: .15 }); hiss(t + w, { f: 2600, q: 5, a: .01, d: i ? .28 : .08, v: .26 }); }); },
      swing(t) { hiss(t, { f: 420, f2: 1300, a: .1, d: .2, v: .2, q: 1.2 }); for (let i = 0; i < 4; i++) hiss(t + .06 + i * .07, { f: 2100, d: .014, v: .16, q: 7 }); },
      aim(t) { [[0, 76], [.07, 83], [.14, 88]].forEach(([w, n]) => tone(t + w, { type: "square", f: hz(n), d: .09, v: .15, cut: 3600, wah: .3 })); hiss(t + .1, { f: 600, f2: 2600, a: .06, d: .2, v: .26 }); },
      drill(t, mine) { const v = mine ? 1 : .5, len = .95; tone(t, { type: "sawtooth", f: 92, f2: 215, slide: .3, a: .05, d: len, v: .42 * v, cut: 2300, cut2: 1300, q: 2 }); tone(t, { type: "square", f: 184, f2: 432, slide: .3, a: .05, d: len, v: .15 * v, cut: 3400, cut2: 1900 }); hiss(t + .16, { f: 1900, f2: 3300, a: .04, d: len * .8, v: .42 * v, q: 1.1 }); for (let i = 0; i < 26; i++) hiss(t + .17 + i * .03, { f: rnd(700, 3200), d: .016, v: (i % 2 ? .28 : .42) * v, q: 3, pan: rnd(-.4, .4) }); S.bonk(t + len, .6 * v); },
      clang(t) { [[.8, 523], [.6, 784], [.5, 1177], [.35, 1661], [.25, 2350]].forEach(([v, f]) => tone(t, { type: "triangle", f, f2: f * .985, d: 1.1 * v, v: .3 * v, wah: .7 })); hiss(t, { type: "highpass", f: 2600, d: .06, v: .6 }); for (let i = 0; i < 6; i++) tone(t + .12 + i * .06, { type: "triangle", f: i % 2 ? 620 : 880, d: .05, v: .14 * (1 - i / 7) }); tone(t, { f: 190, f2: 80, d: .16, v: .5 }); },
      win(t) { const horn = (w, n, d, v) => tone(t + w, { type: "sawtooth", f: hz(n), a: .02, d, v, cut: 2600, cut2: 1100, spread: 6, wah: .5 }); [[0, 62], [.13, 66], [.26, 69]].forEach(([w, n]) => horn(w, n, .16, .2)); [62, 66, 69, 74, 78].forEach(n => horn(.4, n, 1.5, .13)); tone(t + .4, { f: 90, f2: 45, d: .4, v: .6 }); hiss(t + .4, { type: "highpass", f: 5200, d: 1.2, v: .16, wah: .4 }); [86, 90, 93, 98, 102].forEach((n, i) => tone(t + .55 + i * .08, { type: "triangle", f: hz(n), d: .4, v: .09, wah: .8 })); },
      lose(t) { [[0, 65, .26], [.3, 64, .26], [.6, 63, .26], [.9, 62, 1]].forEach(([w, n, d]) => { tone(t + w, { type: "sawtooth", f: hz(n) * .985, f2: hz(n) * (d > .5 ? .93 : 1), a: .03, d, v: .2, cut: 700, cut2: d > .5 ? 380 : 1500, q: 4, spread: 4, wah: .3 }); }); },
      draw(t) { [[0, [62, 65]], [.22, [62, 65]], [.5, [61, 64, 69]]].forEach(([w, l], i) => l.forEach(n => tone(t + w, { type: "triangle", f: hz(n), d: i > 1 ? .9 : .16, v: .18, wah: .4 }))); }
    };
    /* the two of them grinding together, higher and higher until something gives. Gives back what stops it */
    function grind(t) {
      const g = gain(0, fx), n = ctx.createBufferSource(), l = ctx.createBiquadFilter(), a = ctx.createOscillator(), b = ctx.createOscillator(), al = ctx.createBiquadFilter(), ag = gain(.2, g), w = ctx.createOscillator(), wd = gain(.3); n.buffer = WHITE; n.loop = true; l.type = "bandpass"; l.Q.value = .9; l.frequency.setValueAtTime(520, t); l.frequency.exponentialRampToValueAtTime(2100, t + 4); n.connect(l); const ng = gain(.5, g); l.connect(ng); w.frequency.setValueAtTime(11, t); w.frequency.linearRampToValueAtTime(26, t + 4); w.connect(wd); wd.connect(ng.gain);
      a.type = b.type = "sawtooth"; [[a, 73], [b, 77.5]].forEach(([o, f]) => { o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 3.2, t + 4); o.connect(al); }); al.type = "lowpass"; al.Q.value = 4; al.frequency.setValueAtTime(300, t); al.frequency.exponentialRampToValueAtTime(2600, t + 4); al.connect(ag); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.42, t + .12); g.gain.linearRampToValueAtTime(.62, t + 4); [n, a, b, w].forEach(x => { x.start(t); x.stop(t + 14); });
      return at => { g.gain.cancelScheduledValues(at); g.gain.setTargetAtTime(0, at, .02); [n, a, b, w].forEach(x => { try { x.stop(at + .2); } catch (e) { /* already stopped */ } }); };
    }
    return { ctx, master, music, fx, step, roller, grind, S };
  }

  /* who's playing, from how far down they are. It builds up on the way, and everything is in for the last ten seconds */
  const band = (p, end) => ({ kick: true, arp: p > .1 || end, snare: p > .26 || end, tune: p > .4 || end, busy: p > .66 || end, wild: end }), tempo = (p, end) => (end ? 180 : mix(116, 158, p ** 1.2));

  /* ---------- playing it live ---------- */
  const AC = window.AudioContext || window.webkitAudioContext; let ctx = null, K = null, me = null, foe = null, now = null, at = 0, seq = null, timer = 0, stopGrind = null, row = 0;
  const level = () => { const v = Store.get("prefs").snd; return v === undefined ? 2 : v; };
  /* browsers only allow sound after a tap or a key, so it waits for one */
  function wake() {
    if (!AC || !level()) return null; if (!ctx) { const u = navigator.userActivation; if (u && !u.hasBeenActive) return null; try { ctx = new AC({ latencyHint: "interactive" }); K = kit(ctx, ctx.destination); } catch (e) { ctx = null; return null; } } if (ctx.state !== "running") { ctx.resume().catch(() => { /* the next tap tries again */ }); return null; } return K;
  }
  ["pointerdown", "keydown", "touchend"].forEach(n => addEventListener(n, () => { if (ctx && ctx.state !== "running" && level()) ctx.resume().catch(() => {}); }, { capture: true, passive: true }));
  document.addEventListener("visibilitychange", () => { if (!ctx) return; if (document.hidden) { quiet(); ctx.suspend().catch(() => {}); } else if (level()) ctx.resume().catch(() => {}); });
  const fx = (name, ...a) => { if (api.hush) return; const k = wake(); if (k) k.S[name](k.ctx.currentTime + .005, ...a); };
  function quiet() { seq = null; at = -1e9; if (!K) return; K.music.gain.cancelScheduledValues(ctx.currentTime); K.music.gain.setTargetAtTime(0, ctx.currentTime, .05); if (me) { me(0, 0); foe(0, 0); } }
  /* called for every picture while the rocks are rolling: how long is left, and each rock's speed and heat. If it stops being called, the music stops */
  function run(s) { now = s; at = performance.now(); if (!timer && level()) timer = setInterval(tick, 35); }
  function tick() {
    if (!level() || performance.now() - at > 450 || !now || now.left <= 0) { clearInterval(timer); timer = 0; return quiet(); } const k = wake(); if (!k) return; if (!me) { me = k.roller(-.3, 1); foe = k.roller(.5, .55); }
    const p = lim(1 - now.left / now.total, 0, 1), begun = now.left <= now.total, end = begun && now.left <= 10, t = ctx.currentTime; me(begun ? now.me : 0, now.hot); foe(begun ? now.foe : 0, now.foehot); if (!begun) return;
    if (level() < 2) { if (seq) { seq = null; k.music.gain.setTargetAtTime(0, t, .05); } return; }
    if (!seq || (end && !seq.end)) { seq = { n: end ? 0 : seq ? seq.n : 0, t: t + .03, end, on: null }; k.music.gain.cancelScheduledValues(t); k.music.gain.setTargetAtTime(.5, t, .03); }
    if (seq.t < t - .3) seq.t = t + .03; while (seq.t < t + .13) { if (!(seq.n & 15) || !seq.on) seq.on = band(p, end); const len = 15 / tempo(p, end); k.step(seq.n, seq.t, len, p, now.hot, seq.on, end ? 2 : 0); seq.n++; seq.t += len; }
  }
  const api = {
    kit, band, tempo, level, run, quiet,
    /* a change in speed. n is how many right in a row you're on */
    faster(far) { if (!far) row++; fx("right", far ? 0 : row - 1, far); }, slower(far) { if (!far) row = 0; fx("wrong", far); }, flare: (k, far) => fx("flare", k, far), thud: v => fx("thud", v), leap: () => fx("leap"),
    count(n) { if (n) row = 0; fx("count", n); }, late: n => fx("late", n), skip: () => fx("skip"), rush: len => { quiet(); fx("rush", len); }, hit: big => fx("hit", big), crack: i => fx("crack", i),
    push() { const k = wake(); if (k && !stopGrind) stopGrind = k.grind(ctx.currentTime + .01); }, ease() { if (stopGrind) { stopGrind(ctx.currentTime); stopGrind = null; } }, hold() { api.ease(); fx("hold"); }, shatter: () => fx("shatter"), slow: () => fx("slow"), wipe: () => fx("wipe"), prize: gold => fx("prize", gold), throwing: (k, gold) => fx("throwing", k, gold), warn: () => fx("warn"), whistle: () => fx("whistle"), swing: () => fx("swing"), aim: () => fx("aim"), drill: mine => fx("drill", mine), clang: () => fx("clang"), struck: k => fx("struck", k), block: () => fx("block"), banana: () => fx("banana"), thaw: () => fx("thaw"), squeak: () => fx("squeak"), sad: () => fx("sad"), far: k => (k === 3 ? fx("splat", .4) : k === 2 ? fx("teeth", .4) : fx("bonk", .35)), fall: () => { quiet(); fx("fall"); }, burst: k => fx("burst", k), gate: () => fx("gate"), pop: () => fx("pop"), cheer: big => fx("cheer", big), over: r => fx(r > 0 ? "win" : r < 0 ? "lose" : "draw"),
    /* the ending was closed or skipped: let what's ringing fade out */
    stop() { api.ease(); quiet(); if (!K) return; const g = K.master.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, .08); setTimeout(() => { if (ctx) g.setTargetAtTime(1, ctx.currentTime, .01); }, 500); },
    set(v) { const p = Store.get("prefs"); if (v) p.sndon = v; p.snd = v; Store.set("prefs", p); if (!v) api.stop(); else { wake(); if (v < 2) { seq = null; if (K) K.music.gain.setTargetAtTime(0, ctx.currentTime, .05); } } }, toggle() { api.set(level() ? 0 : Store.get("prefs").sndon || 2); }, button: () => { const on = level() > 0; return `<button class="snd" data-act="clashsnd" aria-pressed="${on}" aria-label="Sound" title="Sound (M)">${UI.icon(on ? "sound" : "mute")}<span>${on ? "Sound on" : "Sound off"}</span></button>`; }
  };
  return api;
})();
