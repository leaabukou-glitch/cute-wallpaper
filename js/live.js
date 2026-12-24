/* live.js - the live wallpaper: the picture comes alive: cosy, gentle movement.
   Stickers bob, float, swim, flap, spin and blink; waves sway; bubbles, snow, petals or hearts drift by; glints twinkle
   and now and then a soft light sweeps over everything. Every movement repeats exactly after one loop, so a recorded
   video loops without a jump. The layers come from CW.buildLive (engine.js), usually made in the worker.
   The glitter jar (water, glitter, sequins and shaking) is in jar.js. */
"use strict";
(function (C) {
  var TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, floor = Math.floor, min = Math.min, max = Math.max;
  function frac(x) { return x - floor(x); }
  function bump(t) { return t <= 0 || t >= 1 ? 0 : sin(Math.PI * t); }

  // how every kind of sticker moves (kinds not listed simply bob)
  var MOVES = {
    ghost: "float", pixelghost: "float", cloud: "drift", jelly: "jelly", bubble: "wobble",
    butterfly: "flap", bat: "flap", fish: "swim", koi: "swim", whale: "swim",
    snowflake: "spin", blossom: "spin", sparkle: "twinkle", dot: "twinkle", starfish: "wiggle", star: "wiggle",
    coin: "coin", heart: "pulse", sun: "pulse", lantern: "swing", rocket: "hover", ufo: "hover", comet: "glide",
    bunny: "hop", penguin: "waddle", snowman: "waddle", invader: "march", pacman: "march", unicorn: "hop",
    planet: "hover", moon: "rock", leaf: "rock", rainbow: "float", mushroom: "squish", cupcake: "squish", donut: "squish",
    icecream: "squish", pumpkin: "squish", gift: "squish", onigiri: "squish", mine: "bob"
  };
  C.MOVES = MOVES;

  function canvasFor(layer) {                // a see-through layer from the engine -> a canvas the browser can draw quickly
    if (!layer) return null;
    var c = document.createElement("canvas");
    c.width = layer.w; c.height = layer.h;
    c.getContext("2d").putImageData(new ImageData(layer.data, layer.w, layer.h), 0, 0);
    return c;
  }
  function stripFor(cols, h) {               // one column of colours (a wave's gradient) as a 1 pixel wide canvas
    var c = document.createElement("canvas");
    c.width = 1; c.height = h;
    var g = c.getContext("2d"), d = g.createImageData(1, h);
    for (var y = 0; y < h; y++) { d.data[4 * y] = cols[0][y]; d.data[4 * y + 1] = cols[1][y]; d.data[4 * y + 2] = cols[2][y]; d.data[4 * y + 3] = 255; }
    g.putImageData(d, 0, 0);
    return c;
  }

  C.LIVE_DEFAULTS = { lively: 50, speed: 1, particles: 2, blink: true, sweep: true, fps: 30, wave_move: "roll" };
  C.WAVE_MOVES = [["roll", "Roll like the sea"], ["sway", "Sway gently"]];

  function Live(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.opts = Object.assign({}, C.LIVE_DEFAULTS);
    this.data = null;
    this.running = false;
    this.t0 = 0;
    this.pausedAt = 0;
    this.lastDraw = 0;
    this.fit = "cover";
    this.jar = null;
    var self = this;
    this._tick = function (now) { self.tick(now); };
  }
  var L = Live.prototype;

  L.load = function (D) {                    // takes the layers made by CW.buildLive
    var self = this, h = D.h;
    this.data = D;
    var g = document.createElement("canvas");
    g.width = 1; g.height = h;
    var gc = g.getContext("2d"), gd = gc.createImageData(1, h);
    for (var y = 0; y < h; y++) { var c = D.gradient[y]; gd.data[4 * y] = c[0]; gd.data[4 * y + 1] = c[1]; gd.data[4 * y + 2] = c[2]; gd.data[4 * y + 3] = 255; }
    gc.putImageData(gd, 0, 0);
    this.grad = g;
    this.waves = D.waves.map(function (wv) {
      var s1 = stripFor(wv.cols, h), s2 = stripFor(wv.light, h);
      return { y0: wv.y0, amp: wv.amp, wl: wv.wl, phs: wv.phs, drop: wv.drop, mainStrip: s1, lightStrip: s2,
               main: self.ctx.createPattern(s1, "repeat-x"), light: self.ctx.createPattern(s2, "repeat-x") };
    });
    this.waveFx = D.waveFx || [];             // the glow and the shine along every wave (engine.js edgeStrokes)
    this.dateCv = null;
    ["under", "sheen", "top", "screen", "frameL", "cardTop"].forEach(function (k) { self[k] = D[k] ? { x: D[k].x, y: D[k].y, c: canvasFor(D[k]) } : null; });
    var SC = D.scene;                         // a big scene (scenes.js): still sky and front, moving pictures, stars, grid
    this.scenePlan = SC ? {
      back: SC.back ? { x: SC.back.x, y: SC.back.y, c: canvasFor(SC.back) } : null,
      front: SC.front ? { x: SC.front.x, y: SC.front.y, c: canvasFor(SC.front) } : null,
      sky: SC.sky.map(function (L) { var o = Object.assign({}, L); delete o.data; o.c = canvasFor(L); return o; }),
      stars: SC.stars, grid: SC.grid
    } : null;
    this.sprites = D.sprites.map(function (sp) {
      return { x: sp.x, y: sp.y, cx: sp.cx, cy: sp.cy, s: sp.s, big: sp.big, kind: sp.kind,
               img: canvasFor(sp), blinkImg: sp.blink ? canvasFor({ w: sp.w, h: sp.h, data: sp.blink }) : null };
    });
    var bake = !D.stkOwn ? this.sheen : D.sheenStk ? { x: D.sheenStk.x, y: D.sheenStk.y, c: canvasFor(D.sheenStk) } : null;
    if (bake) this.sprites.forEach(function (sp) {
      [sp.img, sp.blinkImg].forEach(function (c) {
        if (!c) return;
        var g2 = c.getContext("2d");
        g2.globalCompositeOperation = "source-atop";
        g2.drawImage(bake.c, bake.x - sp.x, bake.y - sp.y);
        g2.globalCompositeOperation = "source-over";
      });
    });
    this.twinkles = D.twinkles.map(function (t) { return { cx: t.cx, cy: t.cy, w: t.w, img: canvasFor(t) }; });
    this.spark = canvasFor(D.spark);
    this.particleKinds = D.particles.map(function (p) { return { share: p.share, move: p.move, kind: p.kind, imgs: p.variants.map(canvasFor) }; });
    this.plan();
    if (C.Jar) { if (!this.jar) this.jar = new C.Jar(this); this.jar.load(D); }
  };

  L.set = function (opts) {
    var old = this.opts;
    this.opts = Object.assign({}, old, opts);
    if (this.data && (old.particles !== this.opts.particles || old.speed !== this.opts.speed)) this.plan();
    if (this.data && this.jar) this.jar.set(this.opts, old);
    if (!this.running && this.data) this.draw(this.time());
  };
  // a shake by hand: strength about 0.4 (a tap) to 1.4 (wild), dir -1 (to the left) to 1 (to the right)
  L.shake = function (strength, dir) {
    if (!this.data || !this.jar) return;
    this.jar.shake(this.time(), strength === undefined ? 1 : strength, dir || 0, true);
    if (!this.running) this.draw(this.time());
  };

  L.plan = function () {                     // the fixed plan of every movement (same design = same dance)
    var D = this.data, seed = D.seed, w = D.w, h = D.h, base = min(w / 1920.0, h / 1080.0), o = this.opts;
    var area = w * h / (1920.0 * 1080.0) / (base * base);
    this.sprites.forEach(function (sp, i) {
      var r = new C.PyRandom(seed * 977 + i);
      sp.move = MOVES[sp.kind] || "bob";
      sp.m = r.choice(sp.big ? [3, 4, 5] : [4, 5, 6]);
      sp.m2 = r.choice([2, 3, 4]);
      sp.ph = r.uniform(0, TAU);
      sp.ph2 = r.uniform(0, TAU);
      sp.dir = r.choice([-1, 1]);
      sp.blinks = [];
      var nb = r.choice([3, 4, 5]), off = r.random();
      for (var b = 0; b < nb; b++) sp.blinks.push(frac(off + (b + r.uniform(-0.2, 0.2)) / nb));
      if (r.random() < 0.25) sp.blinks.push(frac(sp.blinks[0] + 0.012));   // sometimes a double blink
      sp.glint = sp.big ? r.random() : -1;
    });
    this.twinkles.forEach(function (t, i) {
      var r = new C.PyRandom(seed * 1213 + i);
      t.m = r.choice([2, 3, 4, 5]);
      t.ph = r.random();
    });
    var parts = [], kinds = this.particleKinds, count = [0, 6, 12, 22][o.particles] || 0;
    count = Math.round(count * area);
    var rp = new C.PyRandom(seed * 4447 + 3);
    for (var i = 0; i < count; i++) {
      var pick = rp.random(), k = kinds[0];
      for (var j = 0, acc = 0; j < kinds.length; j++) { acc += kinds[j].share; if (pick < acc) { k = kinds[j]; break; } }
      parts.push({ k: k, v: rp.randrange(0, 4), x: rp.uniform(0, w), y: rp.uniform(0, h), p: rp.random(), n: rp.choice([1, 1, 2]),
                   mw: rp.choice([2, 3, 4]), aw: rp.uniform(0.6, 1.4), ph: rp.uniform(0, TAU), spin: rp.choice([-1, 1]), a: rp.uniform(0.6, 0.95) });
    }
    this.parts = parts;
    var rg = new C.PyRandom(seed * 61 + 5), glitches = [];   // glitch flickers at fixed moments of the loop
    if (D.glitch > 0) {
      for (i = 0; i < 3 + floor(8 * D.glitch); i++) {
        var strips = [];
        for (j = 0; j < 2 + rg.randrange(0, 3); j++) {
          strips.push({ y: rg.uniform(0.04, 0.95) * h, hh: max(2, rg.uniform(0.004, 0.03) * h), dx: rg.uniform(-0.06, 0.06) * w * (0.4 + D.glitch),
                        tint: rg.choice(["rgba(255,0,140,0.28)", "rgba(0,255,255,0.28)", null]) });
        }
        glitches.push({ at: rg.random(), len: rg.uniform(0.006, 0.016), strips: strips });
      }
    }
    this.glitches = glitches;
    this.shoot = D.world === "Space" || D.world === "Halloween" || D.world === "Winter" ? { at: rg.random(), y: rg.uniform(0.08, 0.4) * h } : null;
  };

  L.loopSeconds = function () { return 24.0 / (this.opts.speed || 1); };
  L.time = function () { return this.running ? (performance.now() - this.t0) / 1000 : this.pausedAt; };

  L.start = function () {
    if (this.running || !this.data) return;
    this.running = true;
    this.t0 = performance.now() - this.pausedAt * 1000;
    requestAnimationFrame(this._tick);
  };
  L.stop = function () {
    if (!this.running) return;
    this.pausedAt = this.time();
    this.running = false;
  };
  L.restart = function () { this.pausedAt = 0; this.t0 = performance.now(); };
  L.tick = function (now) {
    if (!this.running) return;
    requestAnimationFrame(this._tick);
    var fps = this.opts.fps || 30;
    if (now - this.lastDraw < 1000 / fps - 4) return;
    this.lastDraw = now;
    this.draw((now - this.t0) / 1000);
  };

  // ------------------------------------------------------------------ one frame
  L.draw = function (t) {
    var D = this.data;
    if (!D) return;
    var cv = this.canvas, ctx = this.ctx, W = cv.width, H = cv.height, w = D.w, h = D.h, o = this.opts;
    var S = this.fit === "cover" ? max(W / w, H / h) : min(W / w, H / h), ox = (W - w * S) / 2, oy = (H - h * S) / 2;
    var T = this.loopSeconds(), u = frac(t / T), Lv = o.lively / 50.0, still = Lv <= 0;
    var target = ctx, split = D.split > 0 && !still, jar = this.jar;
    if (split) {
      if (!this.scene || this.scene.width !== W || this.scene.height !== H) {
        this.scene = document.createElement("canvas"); this.scene.width = W; this.scene.height = H;
        this.tmp = document.createElement("canvas"); this.tmp.width = W; this.tmp.height = H;
      }
      target = this.scene.getContext("2d");
    }
    var g = target;
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (ox > 0 || oy > 0) { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); }
    if (jar) {
      jar.update(t);
      var cam = jar.camera(t);                 // a shake by hand moves the whole jar for a moment
      if (cam.z > 0) { var S2 = S * (1 + cam.z); ox += (-w * cam.z / 2 + cam.x * w) * S; oy += (-h * cam.z / 2 + cam.y * h) * S; S = S2; }
    }
    g.setTransform(S, 0, 0, S, ox, oy);
    g.imageSmoothingEnabled = true;
    g.drawImage(this.grad, 0, 0, w, h);
    this.drawWaves(g, u, Lv, w, h);
    if (this.under) g.drawImage(this.under.c, this.under.x, this.under.y);
    if (this.scenePlan) { this.drawScene(g, still ? 0 : u, w); g.setTransform(S, 0, 0, S, ox, oy); }
    if (this.sheen) g.drawImage(this.sheen.c, this.sheen.x, this.sheen.y);   // (the stickers carry their own: see load)
    if (D.windows && D.windows.length) this.drawWindows(g, t, u, still);
    if (jar) { jar.drawBehind(g, t, S, ox, oy); g.setTransform(S, 0, 0, S, ox, oy); }
    this.drawParticles(g, u, Lv, w, h, S, ox, oy);
    this.drawSprites(g, u, t, Lv, S, ox, oy);
    g.setTransform(S, 0, 0, S, ox, oy);
    this.drawTwinkles(g, u, Lv, S, ox, oy);
    if (this.frameL) { g.setTransform(S, 0, 0, S, ox, oy); g.drawImage(this.frameL.c, this.frameL.x, this.frameL.y); }   // (the frame, under the jar's water)
    if (jar && o.jar) {                        // (inside the water: the pieces first, so the water colours them)
      if (jar.inWater() && jar.items.length) jar.drawItems(g, t, false, S, ox, oy);
      jar.drawWater(g, t, S, ox, oy); jar.drawFront(g, t, S, ox, oy);
    }
    g.setTransform(S, 0, 0, S, ox, oy);
    if (o.sweep && !still) this.drawSweep(g, u, w, h);
    if (this.shoot && !still) this.drawShootingStar(g, u, w);
    if (this.top) g.drawImage(this.top.c, this.top.x, this.top.y);
    if (D.cardLive) { this.drawCardLive(g, t, still); if (this.cardTop) g.drawImage(this.cardTop.c, this.cardTop.x, this.cardTop.y); }
    if (this.glitches.length && !still) this.drawGlitch(g, u, w);
    if (this.screen) g.drawImage(this.screen.c, this.screen.x, this.screen.y);
    if (split) this.drawSplit(ctx, W, H, D.split * w / 1920.0 * S);
  };

  // the big scene at u (0 to 1 = one loop): still sky, twinkling stars, turning / floating / scrolling pictures, the still
  // front (floor, skyline, mountains), pictures over it, and the floor's lines rolling toward you
  L.drawScene = function (g, u, w) {
    var P = this.scenePlan, spark = this.spark, i;
    if (P.back) g.drawImage(P.back.c, P.back.x, P.back.y);
    for (i = 0; i < P.stars.length; i++) {
      var s = P.stars[i], a = C.sceneStarAlpha(s, u);
      if (s.sp) {
        if (!spark) continue;
        g.save(); g.globalAlpha = a; g.transform(s.r / 24, 0, 0, s.r / 24, s.x, s.y); g.drawImage(spark, -32, -32); g.restore();
      } else {
        g.fillStyle = "rgb(" + s.c[0] + "," + s.c[1] + "," + s.c[2] + ")";
        g.globalAlpha = a * 0.2; g.beginPath(); g.arc(s.x, s.y, s.r * 2.4, 0, TAU); g.fill();
        g.globalAlpha = a; g.beginPath(); g.arc(s.x, s.y, s.r, 0, TAU); g.fill();
      }
    }
    g.globalAlpha = 1;
    var self = this;
    P.sky.forEach(function (Ly) { if (!Ly.top) self.drawSceneLayer(g, Ly, u); });
    if (P.front) g.drawImage(P.front.c, P.front.x, P.front.y);
    P.sky.forEach(function (Ly) { if (Ly.top) self.drawSceneLayer(g, Ly, u); });
    var G = P.grid;
    if (G) {
      g.fillStyle = "rgb(" + G.col[0] + "," + G.col[1] + "," + G.col[2] + ")";
      var mm = frac(G.m * u);
      for (i = 0; i < G.n; i++) {
        var t = Math.pow((i + mm) / G.n, G.p);
        if (t <= 0.0015) continue;
        var y = G.yh + t * (G.y1 - G.yh), th = G.th0 + (G.th1 - G.th0) * t, la = G.a * (0.35 + 0.55 * t);
        g.globalAlpha = la * 0.16; g.fillRect(0, y - 1.5 * th, w, 3 * th);
        g.globalAlpha = la; g.fillRect(0, y - th / 2, w, th);
      }
      g.globalAlpha = 1;
    }
  };
  // the sticky note's photo (app.js makes its frames: CW.WIN_ANIM.win4; a GIF plays) and today's date, turned like the note
  L.drawCardLive = function (g, t, still) {
    var Q = this.data.cardLive, F = Q.F, a = Q.photo && C.WIN_ANIM && C.WIN_ANIM.win4, n = a ? a.frames.length : 0;
    g.save();
    g.translate(Q.cx, Q.cy); g.rotate(Q.ang);
    if (n) {
      var i = n > 1 && !still ? floor(t / a.dur) % n : 0, p = Q.photo;
      g.drawImage(a.frames[i], (p.x - p.w / 2) * F, (p.y - p.h / 2) * F, p.w * F, p.h * F);
    }
    if (Q.date) {
      var now = new Date(), day = now.toDateString();
      if (!this.dateCv || this.dateDay !== day) { this.dateDay = day; this.dateCv = C.cardDateCanvas(Q, now); }
      g.drawImage(this.dateCv.c, this.dateCv.x, this.dateCv.y);
    }
    g.restore();
  };
  C.cardDateCanvas = function (Q, d) {         // today on the note: the date and the week, at the note's size (top left: x, y)
    var F = Q.F, D = Q.date, K = Q.week, dt = C.cardDateText(Q.lang, d);
    var x0 = D.x - D.w / 2 - 6, y0 = D.y - 4, x1 = D.x + D.w / 2 + 6, y1 = K.y + 10 * K.cell;
    var cv = document.createElement("canvas"), g = cv.getContext("2d");
    cv.width = Math.ceil((x1 - x0) * F) + 2; cv.height = Math.ceil((y1 - y0) * F) + 2;
    g.scale(F, F); g.translate(-x0, -y0);
    function rgb(c) { return "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")"; }
    function text(s, cx, y, cell, c) {          // (the note's little pixel letters)
      var tc = C.textCells(s), xs = cx - tc[1] * cell / 2;
      g.fillStyle = rgb(c);
      tc[0].forEach(function (q) {
        g.beginPath();
        if (g.roundRect) g.roundRect(xs + q[0] * cell, y + q[1] * cell, cell, cell, 0.12 * cell); else g.rect(xs + q[0] * cell, y + q[1] * cell, cell, cell);
        g.fill();
      });
    }
    text(dt.line, D.x, D.y, D.cell, Q.ink);
    dt.week.forEach(function (ch, i) {
      var cx = K.x0 + i * K.step;
      if (i === dt.today) { g.fillStyle = rgb(Q.head); g.beginPath(); g.arc(cx, K.y + 3.5 * K.cell, 5.6 * K.cell, 0, TAU); g.fill(); }
      text(ch, cx, K.y, K.cell, i === dt.today ? [255, 255, 255] : [120, 90, 120]);
    });
    return { c: cv, x: x0 * F, y: y0 * F };
  };
  // the picture windows (app.js makes their frames: CW.WIN_ANIM): a GIF plays at its own pace, the windows float gently
  L.drawWindows = function (g, t, u, still) {
    this.data.windows.forEach(function (r) {
      var a = C.WIN_ANIM && C.WIN_ANIM[r.id], n = a ? a.frames.length : 0;
      if (!n) return;
      var i = n > 1 && !still ? floor(t / a.dur) % n : 0, y = r.y + (still ? 0 : r.bob * sin(TAU * u + r.ph));
      g.drawImage(a.frames[i], r.x - r.w / 2, y - r.h / 2, r.w, r.h);
    });
  };
  L.drawSceneLayer = function (g, Ly, u) {
    var a = C.sceneAlpha(Ly, u);
    if (a <= 0.003) return;
    g.save();
    g.globalAlpha = min(1, a);
    if (Ly.scroll || Ly.vscroll) {            // a strip that repeats across or down: it scrolls sideways, rises or falls
      var D = this.data, T = C.sceneTiles(Ly, u, D.w, D.h, Ly.w, Ly.h);
      if (T.clip) { g.beginPath(); g.rect(-1, T.clip[0], D.w + 2, T.clip[1] - T.clip[0]); g.clip(); }
      for (var k = 0; k < T.at.length; k++) g.drawImage(Ly.c, T.at[k][0], T.at[k][1]);
    } else {
      var M = C.sceneMatrix(Ly, u, Ly.w, Ly.h);
      if (M) { g.transform(M[0], M[1], M[2], M[3], M[4], M[5]); g.drawImage(Ly.c, 0, 0); }
    }
    g.restore();
  };

  L.drawWaves = function (g, u, Lv, w, h) {
    var waves = this.waves, n = waves.length, step = max(4, w / 160), roll = this.opts.wave_move !== "sway" && Lv > 0;
    for (var i = 0; i < n; i++) {
      var wv = waves[i], phase, phase2, swell = 1, bob;
      if (roll) {
        var dir = i % 2 ? -1 : 1, k = 1 + (i % 3), k2 = [2, 5, 7][i % 3];
        phase = wv.phs + dir * TAU * k * u; phase2 = wv.phs * 1.7 + dir * TAU * k2 * u;
        swell = 1 + 0.06 * min(2, Lv) * sin(TAU * u * 2 + wv.phs * 2.3);
        bob = 0.12 * wv.amp * Lv * sin(TAU * u * 2 + wv.phs * 1.7);
      } else {
        phase = wv.phs + 0.45 * Lv * sin(TAU * u * (1 + (i % 3)) + wv.phs * 3.1); phase2 = phase * 1.7;
        bob = 0.18 * wv.amp * Lv * sin(TAU * u * 2 + wv.phs * 1.7);
      }
      var next = waves[i + 1], bottom = next ? min(h, next.y0 + 1.25 * next.amp * (1 + 0.2 * Lv) + 4) : h;
      for (var pass = 0; pass < 2; pass++) {
        if (!pass && wv.drop <= 0) continue;    // (no edge)
        var y0 = wv.y0 + bob + (pass ? wv.drop : 0), amp = wv.amp * swell, wl = wv.wl;
        g.beginPath();
        g.moveTo(-2, bottom + 2);
        for (var x = -2; x <= w + step; x += step) {
          g.lineTo(x, y0 + amp * sin(TAU * x / wl + phase) + 0.22 * amp * sin(TAU * x / (wl * 0.43) + phase2));
        }
        g.lineTo(w + step, bottom + 2);
        g.closePath();
        g.fillStyle = pass ? wv.main : wv.light;
        g.fill();
      }
      for (var j = 0, off = null; j < this.waveFx.length && wv.drop > 0; j++) {   // soft lines along the edge: [offset, width, alpha, white]
        var q = this.waveFx[j];
        if (q[0] !== off) {                     // (lines with the same offset share one path)
          var yc = wv.y0 + bob + wv.drop * (0.5 + q[0]), am = wv.amp * swell;
          off = q[0];
          g.beginPath();
          for (x = -2 - step; x <= w + step; x += step) {
            var yy = yc + am * sin(TAU * x / wv.wl + phase) + 0.22 * am * sin(TAU * x / (wv.wl * 0.43) + phase2);
            if (x === -2 - step) g.moveTo(x, yy); else g.lineTo(x, yy);
          }
        }
        g.lineWidth = q[1] * wv.drop; g.lineJoin = "round"; g.lineCap = "butt";
        g.globalAlpha = q[2]; g.strokeStyle = q[3] ? "#ffffff" : wv.light;
        g.stroke();
      }
      g.globalAlpha = 1;
    }
  };

  L.drawParticles = function (g, u, Lv, w, h, S, ox, oy) {
    if (!this.parts.length || Lv <= 0) return;
    for (var i = 0; i < this.parts.length; i++) {
      var p = this.parts[i], img = p.k.imgs[p.v], half = img.width / 2, m = img.width, x, y, rot = 0, a = p.a, sc = 1;
      var wob = sin(TAU * p.mw * u + p.ph);
      if (p.k.move === "up") {
        y = (h + 2 * m) * (1 - frac(p.n * u + p.p)) - m;
        x = p.x + wob * 18 * p.aw * (w / 1920.0) * Lv;
        rot = 0.25 * wob;
        if (p.k.kind === "bubble") { sc = 1 + 0.06 * sin(TAU * 6 * u + p.ph); rot = 0; }
      } else if (p.k.move === "down") {
        y = (h + 2 * m) * frac(p.n * u + p.p) - m;
        x = p.x + wob * 30 * p.aw * (w / 1920.0) * Lv;
        rot = p.spin * TAU * p.n * u + 0.5 * wob;
      } else {
        x = p.x; y = p.y;
        var tw = max(0, sin(TAU * (p.mw * u + p.p)));
        a *= tw * tw;
        sc = 0.5 + 0.5 * tw;
        if (a < 0.02) continue;
      }
      g.globalAlpha = a;
      var c = cos(rot) * sc * S, s = sin(rot) * sc * S;
      g.setTransform(c, s, -s, c, ox + x * S, oy + y * S);
      g.drawImage(img, -half, -half);
    }
    g.globalAlpha = 1;
  };

  L.drawSprites = function (g, u, t, Lv, S, ox, oy) {
    var o = this.opts, T = this.loopSeconds(), blinkLen = 0.14 / T, jar = this.jar && this.jar.shakes.length ? this.jar : null;
    for (var i = 0; i < this.sprites.length; i++) {
      var sp = this.sprites[i], s = sp.s * (sp.big ? 1 : 0.8), A = Lv, m = sp.m, w1 = TAU * m * u + sp.ph, w2 = TAU * sp.m2 * u + sp.ph2;
      var dx = 0, dy = 0, rot = 0, sx = 1, sy = 1, py = 0, b, q;
      if (A > 0) switch (sp.move) {
        case "float": dy = 0.12 * s * A * sin(w1); dx = 0.07 * s * A * sin(TAU * u + sp.ph2); rot = 0.04 * A * sin(w2); break;
        case "drift": dx = 0.3 * s * A * sin(TAU * u + sp.ph); dy = 0.04 * s * A * sin(w1); break;
        case "jelly":
          q = frac((m - 1) * u + sp.ph / TAU);            // 2 to 5 pulses per loop
          if (q < 0.2) { b = q / 0.2; dy = -0.16 * s * A * (1 - (1 - b) * (1 - b)); sy = 1 - 0.09 * A * bump(b); sx = 1 + 0.06 * A * bump(b); }
          else dy = -0.16 * s * A * (1 - (q - 0.2) / 0.8);
          break;
        case "wobble": sx = 1 + 0.05 * A * sin(w1); sy = 1 - 0.05 * A * sin(w1); dy = 0.06 * s * A * sin(w2); break;
        case "flap":
          b = max(0, sin(TAU * 2 * u + sp.ph));
          sx = 1 - 0.3 * min(1, A) * b * abs(sin(TAU * 22 * u + sp.ph2));
          dy = 0.08 * s * A * sin(w1); dx = 0.05 * s * A * sin(TAU * u + sp.ph2);
          break;
        case "swim": dx = 0.22 * s * A * sin(TAU * u * (m - 2) + sp.ph); rot = 0.06 * A * cos(TAU * u * (m - 2) + sp.ph) * sp.dir; dy = 0.04 * s * A * sin(w2 * 2); break;
        case "spin": rot = sp.dir * TAU * u * (A > 1.3 ? 2 : 1); dy = 0.04 * s * A * sin(w1); break;
        case "twinkle": sx = sy = 1 + 0.16 * A * sin(w1); break;
        case "wiggle": rot = 0.12 * A * sin(w1); sx = sy = 1 + 0.03 * A * sin(w2); break;
        case "coin": sx = max(0.08, 1 - min(1, A) * (1 - cos(TAU * 3 * u + sp.ph)) / 2); break;
        case "pulse":
          q = frac(2 * m * u + sp.ph / TAU);              // a heartbeat every few seconds
          sx = sy = 1 + 0.07 * A * (bump(q / 0.12) + 0.6 * bump((q - 0.18) / 0.12));
          dy = 0.03 * s * A * sin(w2);
          break;
        case "swing": rot = 0.15 * A * sin(w1); py = -0.95 * s; break;
        case "hover": dy = 0.1 * s * A * sin(w1); dx = 0.05 * s * A * sin(w2); rot = 0.05 * A * sin(w2); break;
        case "glide": q = sin(w1); dx = 0.12 * s * A * q; dy = 0.06 * s * A * q; break;
        case "hop":
          q = frac((m - 1) * u + sp.ph / TAU);            // a hop every 5 to 12 seconds
          dy = 0.03 * s * A * sin(w2);
          if (q < 0.14) { b = bump(q / 0.14); dy -= 0.35 * s * A * b; sy = 1 + 0.05 * A * b; sx = 1 - 0.04 * A * b; }
          else if (q < 0.2) { b = bump((q - 0.14) / 0.06); sy = 1 - 0.07 * A * b; sx = 1 + 0.06 * A * b; }
          break;
        case "waddle": rot = 0.08 * A * (0.5 + 0.5 * sin(TAU * 2 * u + sp.ph2)) * sin(TAU * 12 * u + sp.ph); py = 0.8 * s; break;
        case "march": dx = 0.12 * s * A * sin(w1); dy = -0.05 * s * A * abs(sin(TAU * 12 * u + sp.ph)); break;
        case "rock": rot = 0.09 * A * sin(w1); dy = 0.04 * s * A * sin(w2); break;
        case "squish": dy = 0.05 * s * A * sin(w1); sy = 1 + 0.035 * A * sin(w2 * 2); sx = 1 - 0.03 * A * sin(w2 * 2); py = 0.8 * s; break;
        default: dy = 0.07 * s * A * sin(w1); rot = 0.035 * A * sin(w2);
      }
      if (jar) {                             // the jar was shaken: a springy wiggle
        var wg = jar.wiggle(t, i, s);
        dx += wg.dx; dy += wg.dy; rot += wg.rot; sx *= 1 + wg.sq; sy *= 1 - wg.sq;
      }
      var img = sp.img;
      if (o.blink && sp.blinkImg && A > 0) {
        for (var j = 0; j < sp.blinks.length; j++) { q = u - sp.blinks[j]; if (q >= 0 && q < blinkLen) { img = sp.blinkImg; break; } }
      }
      var X = ox + (sp.cx + dx) * S, Y = oy + (sp.cy + dy + py) * S, c = cos(rot), sn = sin(rot);
      g.setTransform(c * sx * S, sn * sx * S, -sn * sy * S, c * sy * S, X, Y);
      g.drawImage(img, sp.x - sp.cx, sp.y - sp.cy - py);
      if (sp.glint >= 0 && A > 0) {          // now and then a little glint pops on a big sticker
        q = (u - sp.glint + 1) % 1;
        var len = 1.1 / T;
        if (q < len) {
          var k = bump(q / len), r = this.spark.width / 2, gs = sp.s * 0.42 * k / 24;
          g.setTransform(c * gs * S, sn * gs * S, -sn * gs * S, c * gs * S, X + (c * -0.55 - sn * -0.55) * sp.s * S, Y + (sn * -0.55 + c * -0.55) * sp.s * S - py * S);
          g.drawImage(this.spark, -r, -r);
        }
      }
    }
  };

  L.drawTwinkles = function (g, u, Lv, S, ox, oy) {
    for (var i = 0; i < this.twinkles.length; i++) {
      var t = this.twinkles[i], k = 1;
      if (Lv > 0) {
        var v = 0.5 + 0.5 * sin(TAU * (t.m * u + t.ph));
        k = 0.35 + 0.65 * v * v;
        k = 1 - min(1, Lv) * (1 - k);
      }
      var half = t.w / 2;
      g.setTransform(k * S, 0, 0, k * S, ox + t.cx * S, oy + t.cy * S);
      g.drawImage(t.img, -half, -half);
    }
  };

  L.drawSweep = function (g, u, w, h) {     // a soft band of light that glides over the picture once per loop
    var q = (u - 0.12) / 0.16;
    if (q <= 0 || q >= 1) return;
    var d = (w + h) * 0.5, c = -0.4 * d + q * (w + h + 0.8 * d) * 0.85, a = 0.11 * bump(q) * min(1, this.opts.lively / 50);
    var grd = g.createLinearGradient(c - d * 0.25, 0, c + d * 0.25, d * 0.5);
    grd.addColorStop(0, "rgba(255,255,255,0)");
    grd.addColorStop(0.5, "rgba(255,255,255," + a.toFixed(3) + ")");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
  };

  L.drawShootingStar = function (g, u, w) {
    var q = (u - this.shoot.at + 1) % 1, len = 0.035;
    if (q >= len) return;
    var b = q / len, x = w * (0.15 + 0.7 * b), y = this.shoot.y + 0.18 * w * b * 0.35, tail = 0.09 * w * bump(b);
    var grd = g.createLinearGradient(x, y, x - tail, y - tail * 0.35);
    grd.addColorStop(0, "rgba(255,255,255," + (0.9 * bump(b)).toFixed(3) + ")");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.strokeStyle = grd;
    g.lineWidth = max(1.5, w / 900);
    g.lineCap = "round";
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - tail, y - tail * 0.35); g.stroke();
  };

  L.drawGlitch = function (g, u, w) {
    var cv = g.canvas;
    for (var i = 0; i < this.glitches.length; i++) {
      var e = this.glitches[i], q = (u - e.at + 1) % 1;
      if (q >= e.len) continue;
      var M = g.getTransform();
      g.setTransform(1, 0, 0, 1, 0, 0);
      e.strips.forEach(function (st) {
        var y = M.f + st.y * M.d, hh = max(1, st.hh * M.d), dx = st.dx * M.a;
        g.drawImage(cv, 0, y, cv.width, hh, dx, y, cv.width, hh);
        if (st.tint) { g.fillStyle = st.tint; g.fillRect(0, y, cv.width, hh); }
      });
      g.setTransform(M);
    }
  };

  L.drawSplit = function (ctx, W, H, n) {   // red slides right, blue slides left (like the still picture's colour split)
    n = max(1, Math.round(1 + 4 * n));
    var tmp = this.tmp.getContext("2d"), scene = this.scene;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(scene, n, 0);
    ctx.drawImage(scene, 0, 0, 1, H, 0, 0, n, H);
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = "#f00"; ctx.fillRect(0, 0, W, H);
    [[0, "#0f0"], [-n, "#00f"]].forEach(function (q) {
      tmp.setTransform(1, 0, 0, 1, 0, 0);
      tmp.globalCompositeOperation = "source-over";
      tmp.drawImage(scene, q[0], 0);
      if (q[0] < 0) tmp.drawImage(scene, W - 1, 0, 1, H, W + q[0], 0, -q[0], H);
      tmp.globalCompositeOperation = "multiply";
      tmp.fillStyle = q[1]; tmp.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(tmp.canvas, 0, 0);
    });
    ctx.globalCompositeOperation = "source-over";
  };

  // ------------------------------------------------------------------ a video of one loop (it repeats without a jump)
  C.videoType = function () {
    if (typeof MediaRecorder === "undefined") return null;
    var types = ["video/mp4;codecs=avc1.640028", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
    for (var i = 0; i < types.length; i++) if (MediaRecorder.isTypeSupported(types[i])) return types[i];
    return null;
  };
  L.record = function (loops, onProgress) {  // records `loops` loops in real time; resolves with a Blob
    var self = this, type = C.videoType();
    if (!type || !this.canvas.captureStream) return Promise.reject(new Error("this browser cannot record videos - try Chrome, Edge or Firefox"));
    var fps = this.opts.fps || 30, stream = this.canvas.captureStream(fps), chunks = [];
    var rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: Math.round(min(16e6, max(4e6, this.canvas.width * this.canvas.height * fps * 0.12))) });
    var total = this.loopSeconds() * (loops || 1);
    return new Promise(function (resolve, reject) {
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onerror = function (e) { reject(e.error || new Error("recording failed")); };
      rec.onstop = function () { stream.getTracks().forEach(function (tr) { tr.stop(); }); resolve(new Blob(chunks, { type: type.split(";")[0] })); };
      self.stop();
      self.pausedAt = 0;
      self.draw(0);
      rec.start(500);
      self.start();
      var t0 = performance.now(), timer = setInterval(function () {
        var done = (performance.now() - t0) / 1000;
        if (onProgress) onProgress(min(1, done / total));
        if (done >= total) { clearInterval(timer); rec.stop(); }
      }, 100);
    });
  };

  C.Live = Live;
})(CW);
