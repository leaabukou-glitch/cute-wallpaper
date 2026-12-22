/* scenes.js - big scenes behind the stickers, and they move in the live wallpaper. The cute ones (kawaii skies,
   landscapes going from day to night, little worlds at the bottom of the jar) are made of the app's own stickers; the
   synthwave ones have a glowing neon grid floor
   that rolls toward you under a red galaxy that turns, a neon city with blinking windows, a ringed planet with a moon
   going round it, a smiling moon in the stars, northern lights that wave over neon mountains, a pastel rainbow with
   drifting clouds, or the synth sun.
   A scene is made of parts (all measured on the picture, so a small preview looks like the full size picture):
     back   - a still sky (see-through layer)              stars - little stars and sparkles that twinkle
     sky    - pictures that turn, float, pulse, scroll sideways or circle (an orbit), drawn over the back
     front  - a still layer: the floor, the grid's lines toward the horizon, skylines, mountains
     top    - sky pictures drawn over the front (the city's blinking windows)
     grid   - the floor's lines across, which roll toward you
   Every movement repeats a whole number of times per loop, so a recorded video loops without a jump. The still picture
   is the scene at the start of the loop. The live player (live.js) and the Android app draw the same parts. */
"use strict";
(function (C) {
  var PI = Math.PI, TAU = 2 * PI, sin = Math.sin, cos = Math.cos, exp = Math.exp, sqrt = Math.sqrt, abs = Math.abs;
  var pow = Math.pow, min = Math.min, max = Math.max, trunc = Math.trunc, floor = Math.floor, log = Math.log, atan2 = Math.atan2;
  var mix = C.mix, circle = C.circle, ellipse = C.ellipse, PyRandom = C.PyRandom;
  var SPARK = C.star(0, 0, 1.0, 4, 0.26, 0.0), DOT = circle(0, 0, 1.0), WHITE = [255, 255, 255], INK = [70, 40, 80];
  C.SCENES = ["Off", "My own mix", "Sunny day", "Cloud castle", "Candy land", "Hills, day to night", "Seaside, day to night",
              "Snow village", "Aquarium", "Fairy garden",
              "Synth sun", "Red galaxy", "Neon city", "Ringed planet", "Moon and stars", "Northern lights", "Pastel rainbow"];
  var ALIAS = { "Moon over the sea": "Moon and stars", "Rainbow and clouds": "Pastel rainbow" };   // (names of the first version)
  C.sceneName = function (n) { n = ALIAS[n] || n; return C.SCENES.indexOf(n) > 0 ? n : "Off"; };
  // the sky and floor in the scene's own colours, in the picture's gradient colours, or in those colours made night-dark
  C.SCENE_COLOURS = ["The scene's own", "My gradient colours", "My colours, at night"];

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function smooth(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function frac(x) { return x - floor(x); }
  function NP(w, h) { return new C.Pic(max(1, Math.ceil(w)), max(1, Math.ceil(h)), true); }
  function blend(pic, p, c, a) {             // one pixel: colour c over it, see-through a
    var buf = pic.buf, AL = pic.alpha, i = p * 3;
    buf[i] = trunc(buf[i] + (c[0] - buf[i]) * a + 0.5);
    buf[i + 1] = trunc(buf[i + 1] + (c[1] - buf[i + 1]) * a + 0.5);
    buf[i + 2] = trunc(buf[i + 2] + (c[2] - buf[i + 2]) * a + 0.5);
    if (AL) AL[p] = trunc(AL[p] + (255 - AL[p]) * a + 0.5);
  }
  function paint(pic, x0, y0, x1, y1, fn) {   // every pixel of a box: fn(x, y) -> [r, g, b, a] or null
    var w = pic.w;
    x0 = max(0, floor(x0)); y0 = max(0, floor(y0)); x1 = min(w, Math.ceil(x1)); y1 = min(pic.h, Math.ceil(y1));
    for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) {
      var c = fn(x + 0.5, y + 0.5);
      if (c && c[3] > 0.003) blend(pic, y * w + x, c, c[3] > 1 ? 1 : c[3]);
    }
  }
  function rows(pic, y0, y1, fn) {           // whole rows: fn(y) -> [r, g, b, a]
    for (var y = max(0, floor(y0)); y < min(pic.h, Math.ceil(y1)); y++) {
      var c = fn(y + 0.5);
      if (!c || c[3] <= 0.003) continue;
      for (var x = 0, p = y * pic.w; x < pic.w; x++, p++) blend(pic, p, c, min(1, c[3]));
    }
  }
  function hline(pic, yc, th, col, a) {      // a soft-edged line across the whole picture
    var lo = yc - th / 2, hi = yc + th / 2;
    for (var y = max(0, floor(lo)); y < min(pic.h, Math.ceil(hi)); y++) {
      var cov = min(y + 1, hi) - max(y, lo);
      if (cov > 0) for (var x = 0, p = y * pic.w; x < pic.w; x++, p++) blend(pic, p, col, a * min(1, cov));
    }
  }
  function span(pic, y, xa, xb, col, a) {    // a short piece of a row with soft ends
    if (xb <= 0 || xa >= pic.w || y < 0 || y >= pic.h) return;
    for (var x = max(0, floor(xa)); x < min(pic.w, floor(xb) + 1); x++) {
      var cov = min(x + 1, xb) - max(x, xa);
      if (cov > 0) blend(pic, y * pic.w + x, col, a * min(1, cov));
    }
  }
  function dot(pic, x, y, r, col, a) { pic.draw(DOT, col, a, x, y, r, 1.0, 0.0); }
  function face(pic, x, y, s, happy) {        // a cute face: eyes (closed and happy, or round), a smile and pink cheeks
    var t, a;
    if (happy) {
      [-1, 1].forEach(function (k) {
        for (var q = 0; q <= 8; q++) { var b = PI + q / 8 * PI; dot(pic, x + k * 0.32 * s + 0.12 * s * cos(b), y + 0.12 * s * sin(b) + 0.04 * s, 0.035 * s, INK, 1.0); }
      });
    } else {
      [-1, 1].forEach(function (k) {
        pic.draw(ellipse(0, 0, 0.075, 0.095), INK, 1.0, x + k * 0.3 * s, y, s, 1.0, 0.0);
        dot(pic, x + k * 0.3 * s + 0.025 * s, y - 0.035 * s, 0.03 * s, WHITE, 0.95);
      });
    }
    for (t = 0; t <= 10; t++) { a = 0.15 * PI + t / 10 * 0.7 * PI; dot(pic, x + 0.1 * s * cos(a), y + 0.1 * s + 0.1 * s * sin(a), 0.03 * s, INK, 1.0); }
    [-1, 1].forEach(function (k) { pic.draw(ellipse(0, 0, 0.13, 0.075), [255, 130, 160], 0.5, x + k * 0.52 * s, y + 0.16 * s, s, 1.0, 0.0); });
  }

  // ---------------------------------------------------------------- the parts every scene shares
  function Parts(w, h, cfg) {
    this.cfg = cfg || {}; this.glows = [];
    this.w = w; this.h = h; this.S = min(w, h); this.sc = sqrt(w * h) / 1440;
    this.yh = trunc(h * 0.64);                // the horizon (where the synthwave sun's horizon is)
    this.back = null; this.front = null; this.sky = []; this.stars = []; this.grid = null;
    this.mode = max(0, C.SCENE_COLOURS.indexOf(cfg && cfg.scene_cols));   // 1: your gradient, 2: your colours at night
    var cc = cfg && cfg.colours;                // (more colours, like a pride flag's: the top, middle and bottom ones)
    this.cols = cc && cc.length >= 3 ? (cc.length === 3 ? cc : [cc[0], cc[Math.floor(cc.length / 2)], cc[cc.length - 1]]) : null;
    this.acc = (cfg && cfg.acc) || [];
    if (!this.cols) this.mode = 0;
  }
  function vivid(c) {                         // a colour made bright and colourful (for neon lines)
    var mx = max(c[0], c[1], c[2]), mn = min(c[0], c[1], c[2]), d = mx - mn, hh = 0;
    if (d) hh = mx === c[0] ? ((c[1] - c[2]) / d) % 6 : mx === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4;
    var k = C.hsvToRgb((hh / 6 + 1) % 1, d ? max(0.6, d / mx) : 0, 1);
    return [255 * k[0], 255 * k[1], 255 * k[2]];
  }
  Parts.prototype.mostColourful = function () {
    var best = this.cols[0], bs = -1;
    this.cols.concat(this.acc).forEach(function (c) { var s = max(c[0], c[1], c[2]) - min(c[0], c[1], c[2]); if (s > bs) { bs = s; best = c; } });
    return best;
  };
  Parts.prototype.layer = function (pic, o) {  // a sky picture and how it moves
    var L = { pic: pic, cx: 0, cy: 0, tilt: 0, sx: 1, sy: 1, spin: 0, rot0: 0, a: 1, pa: 0, pm: 1, ph: 0, scroll: 0, x: 0, y: 0,
              bob: 0, bm: 1, orx: 0, ory: 0, half: 0, top: false, pw: 1, sw: 0, sm: 1, py: 0.5, vscroll: 0, span: 0 };
    for (var k in o) L[k] = o[k];
    this.sky.push(L);
    return L;
  };
  Parts.prototype.skyBack = function (top, bot, aTop, aBot) {   // a night sky over the whole picture down to the horizon
    if (this.mode === 1) return;               // (your gradient and its waves are the sky)
    var yh = this.skyTo || this.yh, b = this.back = NP(this.w, yh + 2), cs = this.cols, night = [12, 6, 30], mode = this.mode;   // (a mix: down to the bottom)
    rows(b, 0, yh + 2, function (y) {
      var t = y / yh, c;
      if (mode === 2) { c = mix(C.lerp3(cs[0], cs[1], cs[2], t * 0.9), night, 0.74 - 0.28 * t); return [c[0], c[1], c[2], 0.94]; }
      c = mix(top, bot, pow(t, 1.2));
      return [c[0], c[1], c[2], aTop + (aBot - aTop) * t];
    });
  };
  Parts.prototype.floor = function (c0, c1, line, glow, ga) {   // the synthwave floor: its lines toward the horizon are still,
    var w = this.w, h = this.h, yh = this.yh, sc = this.sc, f = this.front || (this.front = NP(w, h)), y;   // the ones across roll
    if (this.mode) {                          // in your colours: the floor from your gradient's last colour
      var bot = this.cols[2], light = C.luma(bot) > 150, neon = vivid(this.mostColourful());
      if (this.mode === 1) { c0 = bot; c1 = mix(bot, INK, 0.45); line = light ? WHITE : neon; glow = WHITE; ga = light ? 0.85 : 1; }
      else { c0 = mix(bot, [12, 6, 30], 0.6); c1 = mix(bot, [4, 2, 12], 0.9); line = neon; glow = mix(neon, WHITE, 0.4); ga = 1; }
    }
    rows(f, yh, h, function (yy) { var t = (yy - yh) / max(1, h - yh), c = mix(c0, c1, pow(t, 0.7)); return [c[0], c[1], c[2], 1]; });
    var dyMax = trunc(6 * sc);
    for (var dy = -dyMax - 1; dy < dyMax + 2; dy++) {          // the glowing horizon
      y = yh + dy;
      if (y >= 0 && y < h) hline(f, y + 0.5, 1, glow, 0.92 * pow(max(0, 1 - abs(dy) / (6 * sc + 1)), 2));
    }
    var fl = h - yh, sx = w / 2, sp = 0.06 * max(w, 0.75 * h), a0 = ga === undefined ? 1 : ga;
    for (y = yh + 1; y < h; y++) {
      var t2 = (y + 0.5 - yh) / fl, step = sp * t2, th = (0.8 + 2.4 * t2) * sc, a = (0.15 + 0.7 * t2) * a0;
      var j0 = max(-60, floor((-3 - sx) / step)), j1 = min(60, Math.ceil((w + 3 - sx) / step));
      for (var j = j0; j <= j1; j++) {
        var x = sx + j * step;
        span(f, y, x - th * 1.5, x + th * 1.5, line, a * 0.18);
        span(f, y, x - th / 2, x + th / 2, line, a);
      }
    }
    this.grid = { yh: yh, y1: h, n: 14, p: 2.2, m: 6, col: line, a: a0, th0: 0.9 * sc, th1: 3.9 * sc };
  };
  Parts.prototype.twinkles = function (r, n, x0, y0, x1, y1, cols, keep, sparkShare) {
    for (var i = 0; i < n; i++) {
      var x = r.uniform(x0, x1), y = r.uniform(y0, y1), sp = r.random() < (sparkShare === undefined ? 0.07 : sparkShare);
      var col = r.choice(cols), s = r.uniform(0.8, 2.0) * this.S / 1080, ph = r.uniform(0, TAU), m = r.choice([1, 1, 2, 3]);
      if (keep && !keep(x, y)) continue;
      this.stars.push({ x: x, y: y, r: sp ? s * r.uniform(5, 9) : s, c: col, ph: ph, m: m, sp: sp, a: sp ? 0.95 : r.uniform(0.6, 1.0) });
    }
  };

  // ---------------------------------------------------------------- pictures the scenes use
  function sunPic(R, top, bot, stripes) {     // a big sun from top colour to bottom colour, with gaps in its lower half
    var n = Math.ceil(2 * R + 4), p = NP(n, n), c = n / 2;
    var bands = [[0.10, 0.012], [0.24, 0.022], [0.37, 0.034], [0.49, 0.046], [0.6, 0.058], [0.7, 0.07]];
    paint(p, 0, 0, n, n, function (x, y) {
      var dx = x - c, dy = y - c, d = sqrt(dx * dx + dy * dy) - R;
      if (stripes) for (var j = 0; j < bands.length; j++) d = max(d, bands[j][1] * R - abs(dy - bands[j][0] * R));
      if (d > 0.5) return null;
      var col = mix(top, bot, (dy + R) / (1.55 * R));
      return [col[0], col[1], col[2], min(1, 0.5 - d)];
    });
    return p;
  }
  function glowPic(R, col, a, k) {            // a soft round glow
    var n = Math.ceil(2 * R), p = NP(n, n), c = n / 2;
    paint(p, 0, 0, n, n, function (x, y) {
      var d = sqrt((x - c) * (x - c) + (y - c) * (y - c)) / R;
      return d >= 1 ? null : [col[0], col[1], col[2], a * exp(-d * d * (k || 5)) * (1 - smooth((d - 0.8) / 0.2))];
    });
    return p;
  }
  function galaxyPics(R, ph) {               // a spiral galaxy seen from above: its arms, and its bright middle
    var n = Math.ceil(2 * R), arms = NP(n, n), c = n / 2, core = [255, 244, 228], arm = [255, 70, 112], arm2 = [255, 170, 172], dust = [150, 18, 64];
    paint(arms, 0, 0, n, n, function (x, y) {
      var u = (x - c) / R, v = (y - c) / R, rr = sqrt(u * u + v * v);
      if (rr > 1.05) return null;
      var th = atan2(v, u), sp = th - 2.4 * log(rr + 0.015) + ph;
      var a1 = pow(0.5 + 0.5 * cos(2 * sp), 3), lane = pow(0.5 + 0.5 * cos(2 * sp + 0.9), 14);
      var clump = 0.7 + 0.3 * sin(17 * u + 5 * v + ph) * sin(11 * v - 13 * u + 2 * ph);
      var am = a1 * exp(-rr / 0.95) * smooth(rr / 0.05) * clump * (1 - smooth((rr - 0.88) / 0.17));
      var L = 1.6 * am + 0.45 * exp(-rr / 0.5) * (1 - smooth((rr - 0.85) / 0.2)) - 0.55 * lane * am;
      if (L <= 0.004) return null;
      var col = mix(mix(dust, arm, smooth(am * 1.8)), arm2, smooth((am - 0.4) * 2.2));
      return [col[0], col[1], col[2], clamp(L, 0, 1)];
    });
    var cr = 0.42 * R, m = Math.ceil(2 * cr), mid = NP(m, m), cc = m / 2;
    paint(mid, 0, 0, m, m, function (x, y) {
      var rr = sqrt((x - cc) * (x - cc) + (y - cc) * (y - cc)) / R;
      var cd = exp(-rr * rr / 0.012) + 0.6 * exp(-rr / 0.1), sw = 0.5 + 0.5 * cos(2 * (atan2(y - cc, x - cc) - 6 * rr + ph));
      var a = clamp(1.3 * cd * (0.8 + 0.2 * sw), 0, 1) * (1 - smooth((rr - 0.3) / 0.12));
      if (a <= 0.004) return null;
      var col = mix(arm2, core, smooth((cd - 0.1) / 0.6));
      return [col[0], col[1], col[2], a];
    });
    return { arms: arms, core: mid };
  }
  function nebulaPic(w, h, r, cols) {         // soft glowing clouds (a few round blobs, wobbly)
    var p = NP(w, h), blobs = [];
    for (var i = 0; i < 9; i++) blobs.push([r.uniform(0.1, 0.9) * w, r.uniform(0.15, 0.85) * h, r.uniform(0.12, 0.3) * min(w, h * 2), r.choice(cols), r.uniform(0, TAU)]);
    paint(p, 0, 0, w, h, function (x, y) {
      var col = [0, 0, 0], a = 0;
      for (var i = 0; i < blobs.length; i++) {
        var b = blobs[i], dx = x - b[0], dy = y - b[1], ang = atan2(dy, dx), R = b[2] * (1 + 0.18 * sin(3 * ang + b[4]) + 0.1 * sin(7 * ang - b[4]));
        var k = exp(-(dx * dx + dy * dy) / (R * R));
        if (k < 0.01) continue;
        col = mix(col, b[3], k / (a + k)); a += k;
      }
      return a < 0.01 ? null : [col[0], col[1], col[2], 0.42 * min(1, a)];
    });
    return p;
  }
  function moonPic(M) {                       // a smiling moon with a few craters
    var n = Math.ceil(2 * M + 4), p = NP(n, n), c = n / 2, mc = [255, 246, 214];
    paint(p, 0, 0, n, n, function (x, y) {
      var nx = (x - c) / M, ny = (y - c) / M, d = sqrt(nx * nx + ny * ny);
      if (d > 1.02) return null;
      var col = mix(mc, [236, 222, 186], 0.35 * clamp(0.6 * nx + 0.6 * ny, 0, 1));
      return [col[0], col[1], col[2], clamp((1 - d) * M + 0.5, 0, 1)];
    });
    [[-0.45, 0.35, 0.16], [0.42, -0.45, 0.12], [0.5, 0.42, 0.09], [-0.2, -0.62, 0.08]].forEach(function (k) {
      p.draw(DOT, [238, 224, 188], 0.75, c + k[0] * M, c + k[1] * M, k[2] * M, 1.0, 0.0);
    });
    face(p, c, c + 0.02 * M, 0.55 * M, true);
    return p;
  }
  function planetPic(P, r) {                  // a pastel planet with rings (and a face), the rings in front and behind
    var tilt = -0.32, ct = cos(tilt), st = sin(tilt), q = 0.3, rin = 1.38, rout = 2.15, n = Math.ceil(2 * rout * P + 6), p = NP(n, n), c = n / 2;
    var bands = [[255, 196, 222], [255, 222, 196], [230, 205, 255], [196, 228, 255], [255, 210, 235], [214, 240, 222]];
    var ringc = [[255, 236, 214], [236, 214, 255], [255, 214, 232], [222, 240, 255]], ph = r.uniform(0, TAU);
    function ringAt(x, y, front) {
      var dx = x - c, dy = y - c, u = (dx * ct + dy * st) / P, v = (dy * ct - dx * st) / (P * q), rr = sqrt(u * u + v * v);
      if (rr < rin || rr > rout || (front ? v < 0 : v >= 0)) return null;
      var k = (rr - rin) / (rout - rin), band = floor(k * 9), gap = abs(k * 9 - band - 0.5) > 0.44 ? 0.4 : 1;
      if (band === 3 || band === 6) gap *= 0.35;
      var col = ringc[band % ringc.length];
      return [col[0], col[1], col[2], 0.88 * gap * smooth((rr - rin) * 12) * smooth((rout - rr) * 12)];
    }
    paint(p, 0, 0, n, n, function (x, y) { return ringAt(x, y, false); });
    paint(p, c - P - 2, c - P - 2, c + P + 2, c + P + 2, function (x, y) {
      var nx = (x - c) / P, ny = (y - c) / P, d2 = nx * nx + ny * ny;
      if (d2 > 1.03) return null;
      var nz = sqrt(max(0, 1 - d2)), lat = (ny * ct - nx * st) + 0.04 * sin(nx * 9 + ph) * nz;
      var bf = (lat + 1) * 3.2, bi = floor(bf), f = bf - bi, c0 = bands[((bi % 6) + 6) % 6], c1 = bands[(((bi + 1) % 6) + 6) % 6];
      var col = mix(c0, c1, smooth((f - 0.8) / 0.2)), light = 0.8 + 0.32 * clamp(-0.55 * nx - 0.6 * ny + 0.58 * nz, -1, 1);
      col = mix([min(255, col[0] * light), min(255, col[1] * light), min(255, col[2] * light)], WHITE, 0.35 * pow(1 - nz, 3));
      var dd = (1 - sqrt(d2)) * P;
      if (dd < 0.035 * P) col = mix(col, [150, 110, 180], 0.5 * (1 - dd / (0.035 * P)));
      return [col[0], col[1], col[2], clamp(dd + 0.5, 0, 1)];
    });
    p.draw(ellipse(0, 0, 0.3, 0.14), WHITE, 0.45, c - 0.42 * P, c - 0.52 * P, P, cos(-0.6), sin(-0.6));
    face(p, c - 0.1 * P, c - 0.38 * P, 0.42 * P, false);
    paint(p, 0, 0, n, n, function (x, y) { return ringAt(x, y, true); });
    return { pic: p, tilt: tilt, q: q, rout: rout };
  }
  function ballPic(R, col) {                  // a little round moon
    var n = Math.ceil(2 * R + 4), p = NP(n, n), c = n / 2;
    p.draw(DOT, mix(col, [150, 110, 170], 0.25), 1.0, c, c, R, 1.0, 0.0);
    p.draw(DOT, col, 1.0, c - 0.12 * R, c - 0.12 * R, R * 0.86, 1.0, 0.0);
    dot(p, c - 0.35 * R, c - 0.35 * R, 0.2 * R, WHITE, 0.6);
    return p;
  }
  function cloudInto(p, x, y, s, happy) {
    var puffs = [[-0.62, 0.12, 0.36], [-0.3, -0.12, 0.44], [0.12, -0.24, 0.5], [0.5, -0.02, 0.4], [0.8, 0.16, 0.28], [0.0, 0.18, 0.46], [-0.85, 0.24, 0.22]];
    puffs.forEach(function (q) { p.draw(DOT, [214, 204, 240], 1.0, x + q[0] * s, y + q[1] * s + 0.07 * s, q[2] * s, 1.0, 0.0); });
    puffs.forEach(function (q) { p.draw(DOT, WHITE, 1.0, x + q[0] * s, y + q[1] * s, q[2] * s, 1.0, 0.0); });
    face(p, x, y + 0.02 * s, 0.34 * s, happy);
  }

  // ---------------------------------------------------------------- the scenes
  var BUILD = {
    "Synth sun": function (P, r) {
      var w = P.w, h = P.h, yh = P.yh, R = min(0.22 * h, 0.30 * w), sx = w / 2, sy = yh - 0.545 * R;
      P.layer(glowPic(R * 1.9, [255, 80, 190], 0.5, 3), { cx: sx, cy: sy, pa: 0.35, pm: 2 });
      P.layer(sunPic(R, [255, 236, 110], [255, 60, 150], true), { cx: sx, cy: sy });
      P.twinkles(r, 14, 0, 0, w, yh * 0.8, [WHITE, [255, 236, 160]], null, 0.6);
      P.floor([96, 22, 128], [12, 4, 44], [255, 70, 205], [255, 110, 220]);
    },
    "Red galaxy": function (P, r) {
      var w = P.w, h = P.h, yh = P.yh, R = 0.7 * min(w, yh * 1.5), cx = w / 2, cy = 0.46 * yh, ph = r.uniform(0, TAU);
      P.skyBack([10, 0, 14], [70, 8, 44], 0.95, 0.9);
      P.twinkles(r, trunc(150 * w * yh / (P.S * P.S)), 0, 0, w, yh, [WHITE, WHITE, [255, 200, 210], [255, 225, 160]]);
      var nb = nebulaPic(Math.ceil(w), Math.ceil(yh), r, [[220, 30, 90], [150, 20, 120], [255, 90, 120]]);
      P.layer(nb, { cx: w / 2, cy: yh / 2, pa: 0.45, pm: 1, ph: r.uniform(0, TAU) });
      var g = galaxyPics(R, ph);
      P.layer(g.arms, { cx: cx, cy: cy, tilt: -0.35, sy: 0.42, spin: 1 });
      P.layer(g.core, { cx: cx, cy: cy, tilt: -0.35, sy: 0.42, spin: 2, pa: 0.2, pm: 2 });
      P.floor([70, 8, 40], [8, 0, 10], [255, 60, 110], [255, 90, 140]);
    },
    "Neon city": function (P, r) {
      var w = P.w, h = P.h, yh = P.yh, S = P.S, R = 0.27 * min(w, yh), sx = w / 2, sy = yh - 1.2 * R;
      P.skyBack([18, 6, 48], [150, 40, 120], 0.95, 0.93);
      P.twinkles(r, trunc(60 * w * yh / (S * S)), 0, 0, w, yh * 0.6, [WHITE, [255, 210, 240]]);
      P.layer(glowPic(R * 2.2, [255, 110, 190], 0.6, 3), { cx: sx, cy: sy, pa: 0.4, pm: 2 });
      P.layer(sunPic(R, [255, 236, 120], [255, 70, 160], true), { cx: sx, cy: sy });
      P.floor([44, 10, 74], [6, 2, 20], [90, 230, 255], [255, 100, 210]);
      var f = P.front, blink = NP(w, yh + 2), x = -r.uniform(0, 0.05) * w;
      [[0.3, [62, 30, 104], 0], [0.2, [26, 10, 52], 1]].forEach(function (L) {   // two rows of buildings standing on the horizon
        x = -r.uniform(0, 0.05) * w;
        while (x < w) {
          var bw = r.uniform(0.07, 0.15) * w, bh = r.uniform(0.35, 1) * L[0] * yh, top = yh - bh, x1 = x + bw, x0 = x;
          var neon = r.choice([[255, 100, 200], [110, 230, 255], [190, 130, 255]]), near = L[2];
          paint(f, x0, top, x1, yh, function (px, py) {
            var e = min(px - x0, x1 - px, py - top);
            return near && e < 2.4 * P.sc ? [neon[0], neon[1], neon[2], 1] : [L[1][0], L[1][1], L[1][2], 1];
          });
          var ww = 0.012 * S, wh = 0.016 * S, gx = 0.026 * S, gy = 0.034 * S;
          for (var wy = top + gy * 0.8; wy < yh - gy * 0.6; wy += gy) {
            for (var wx = x0 + gx * 0.6; wx < x1 - gx * 0.6; wx += gx) {
              var lit = r.random();
              if (lit > (near ? 0.45 : 0.25)) continue;
              var wc = r.choice([[255, 222, 120], [255, 150, 210], [130, 225, 255]]);
              (near && lit < 0.12 ? blink : f).draw(C.rrect(0, 0, ww / 2, wh / 2, ww * 0.2), wc, near ? 0.95 : 0.55, wx + ww / 2, wy + wh / 2, 1.0, 1.0, 0.0);
            }
          }
          if (near && r.random() < 0.35) {    // an aerial with a red light
            var ax = x0 + bw * 0.5;
            f.draw(C.capsule(0, 0, 0, -0.06 * S, 1.5 * P.sc), neon, 1.0, ax, top, 1.0, 1.0, 0.0);
            blink.draw(DOT, [255, 90, 120], 1.0, ax, top - 0.06 * S, 4.5 * P.sc, 1.0, 0.0);
            blink.draw(DOT, [255, 90, 120], 0.25, ax, top - 0.06 * S, 12 * P.sc, 1.0, 0.0);
          }
          x = x1 + r.uniform(0, 0.012) * w;
        }
      });
      P.layer(blink, { cx: w / 2, cy: (yh + 2) / 2, pa: 1, pm: 3, top: true });   // some windows and lights blink
    },
    "Ringed planet": function (P, r) {
      var w = P.w, h = P.h, yh = P.yh, S = P.S, R = 0.17 * min(w, yh * 1.3), cx = 0.55 * w, cy = 0.45 * yh;
      P.skyBack([8, 6, 34], [52, 28, 104], 0.94, 0.9);
      P.twinkles(r, trunc(130 * w * yh / (S * S)), 0, 0, w, yh, [WHITE, [255, 236, 170], [210, 220, 255]], function (x, y) {
        return (x - cx) * (x - cx) + (y - cy) * (y - cy) > 4 * R * R;
      });
      var pl = planetPic(R, r), moon = ballPic(0.2 * R, [255, 224, 160]);
      var orbit = { cx: cx, cy: cy, orx: 2.75 * R, ory: 2.75 * R * 0.36, tilt: pl.tilt, spin: 1, rot0: 0.4, bob: 0.03 * R, bm: 1 };
      P.layer(moon, Object.assign({ half: 1 }, orbit));               // the moon behind the planet...
      P.layer(glowPic(R * 2.6, [200, 160, 255], 0.35, 3), { cx: cx, cy: cy, pa: 0.4, pm: 1, bob: 0.03 * R, bm: 1 });
      P.layer(pl.pic, { cx: cx, cy: cy, bob: 0.03 * R, bm: 1 });
      P.layer(moon, Object.assign({ half: -1 }, orbit));              // ...and in front of it
      P.layer(ballPic(0.12 * R, [200, 225, 255]), { cx: 0.16 * w, cy: 0.3 * yh, bob: 0.06 * R, bm: 2, ph: 1.3 });
      P.floor([30, 16, 84], [6, 4, 26], [180, 120, 255], [140, 200, 255]);
    },
    "Moon and stars": function (P, r) {
      var w = P.w, h = P.h, yh = P.yh, S = P.S, M = 0.15 * min(w, yh * 1.4), cx = w / 2, cy = 0.42 * yh;
      P.skyBack([10, 12, 44], [46, 36, 108], 0.94, 0.9);
      P.twinkles(r, trunc(220 * w * yh / (S * S)), 0, 0, w, yh, [WHITE, WHITE, [255, 240, 190], [210, 225, 255]], function (x, y) {
        return (x - cx) * (x - cx) + (y - cy) * (y - cy) > 3 * M * M;
      }, 0.1);
      P.layer(glowPic(M * 3.2, [255, 248, 225], 0.5, 2.6), { cx: cx, cy: cy, pa: 0.4, pm: 2 });
      P.layer(moonPic(M), { cx: cx, cy: cy, bob: 0.04 * M, bm: 1 });
      P.floor([20, 30, 96], [4, 6, 30], [130, 200, 255], [200, 220, 255]);
      var f = P.front, n = trunc((h - yh) / (17 * P.sc));
      for (var i = 0; i < n; i++) {           // the moon's light on the floor
        var t2 = (i + 0.5) / n, yy = yh + 6 * P.sc + pow(t2, 1.3) * (h - yh - 10 * P.sc), th = (1.6 + 3.4 * t2) * P.sc;
        for (var k = r.choice([1, 2, 2]); k > 0; k--) {
          var hw = M * (0.12 + 0.5 * t2) * r.uniform(0.4, 1.0), xo = cx + r.uniform(-0.75, 0.75) * M * (0.4 + 0.8 * t2);
          f.draw(C.capsule(-hw, 0, hw, 0, th), [255, 244, 205], r.uniform(0.45, 0.8), xo, yy, 1.0, 1.0, 0.0);
        }
      }
    },
    "Northern lights": function (P, r) {
      var w = P.w, h = P.h, yh = P.yh, S = P.S;
      P.skyBack([4, 10, 26], [18, 46, 64], 0.95, 0.92);
      P.twinkles(r, trunc(150 * w * yh / (S * S)), 0, 0, w, yh * 0.9, [WHITE, [210, 230, 255], [255, 240, 200]]);
      [[0.38, 0.09, [110, 255, 190], [200, 120, 255], 1, 2, 0.9], [0.5, 0.07, [100, 230, 255], [255, 140, 210], -1, 3, 0.6]].forEach(function (A) {
        var tile = NP(w, yh), p1 = r.uniform(0, TAU), p2 = r.uniform(0, TAU), p3 = r.uniform(0, TAU);
        paint(tile, 0, 0, w, yh, function (x, y) {   // a curtain that repeats exactly across the width (so it can scroll)
          var X = x / w, base = (A[0] + A[1] * sin(TAU * A[5] * X + p1) + 0.03 * sin(TAU * 7 * X + p2)) * yh;
          var up = (base - y) / (0.32 * yh);
          if (up < -0.06 || up > 1.4) return null;
          var rays = 0.5 + 0.5 * pow(sin(TAU * 41 * X + 3 * sin(TAU * 2 * X + p3)), 2);
          var I = (up < 0 ? smooth(1 + up / 0.06) : exp(-up * 2.2)) * rays * A[6], c = mix(A[2], A[3], smooth(up / 1.1));
          return [c[0], c[1], c[2], min(1, I)];
        });
        P.layer(tile, { scroll: A[4], x: 0, y: 0, pa: 0.3, pm: 2, ph: p1 });
      });
      P.floor([10, 46, 56], [2, 8, 14], [90, 255, 190], [140, 255, 220]);
      var f = P.front;
      [[0.2, [14, 52, 64], [100, 230, 210], 0.6], [0.13, [8, 32, 42], [120, 255, 200], 1]].forEach(function (L, li) {   // neon mountains
        var H = L[0] * h, pts = [], px = -r.uniform(0.02, 0.1) * w;
        while (px < w * 1.1) {                 // peaks and valleys, one after another
          pts.push([px, yh - H * r.uniform(0.55, 1.0)]);
          px += r.uniform(0.05, 0.1) * w;
          pts.push([px, yh - H * r.uniform(0.12, 0.4)]);
          px += r.uniform(0.04, 0.09) * w;
        }
        function ridge(x) {
          for (var k = 1; k < pts.length; k++) if (x <= pts[k][0]) {
            var a = pts[k - 1], b = pts[k];
            return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
          }
          return yh;
        }
        paint(f, 0, yh - H - 2, w, yh, function (x, y) {
          var ry = ridge(x), d = y - ry;
          if (d < -2.5 * P.sc) return null;
          if (d < 2.5 * P.sc) return [L[2][0], L[2][1], L[2][2], L[3] * clamp(1 - abs(d) / (2.5 * P.sc), 0, 1) + (d > 0 ? 1 - L[3] : 0)];
          var c = mix(L[1], L[2], 0.12 * exp(-d / (8 * P.sc)));
          return [c[0], c[1], c[2], 1];
        });
      });
    },
    "Pastel rainbow": function (P, r) {
      var w = P.w, h = P.h, yh = P.yh, S = P.S, Ro = 0.42 * min(w, yh * 1.35), bw = 0.42 * Ro, cx = w / 2, cy = yh;
      var cols = [[255, 122, 160], [255, 170, 112], [255, 226, 112], [140, 226, 160], [120, 192, 255], [152, 150, 250], [204, 142, 250]];
      var rb = NP(w, yh + 2);
      paint(rb, cx - Ro - 2, cy - Ro - 2, cx + Ro + 2, cy + 2, function (x, y) {
        if (y > cy) return null;
        var d = sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)), k = (Ro - d) / bw;
        if (k < 0 || k > 1) return null;
        var f = k * 7, b = min(6, floor(f)), fr = f - b, col = cols[b];
        if (fr > 0.85 && b < 6) col = mix(col, cols[b + 1], smooth((fr - 0.85) / 0.15));
        col = mix(col, WHITE, 0.12 + 0.18 * pow(abs(fr - 0.5) * 2, 4));
        return [col[0], col[1], col[2], 0.9 * smooth(k * bw / 2) * smooth((1 - k) * bw / 2)];
      });
      P.layer(rb, { cx: w / 2, cy: (yh + 2) / 2, pa: 0.15, pm: 1 });
      P.twinkles(r, 26, 0, 0, w, yh, [WHITE, [255, 236, 160], [255, 200, 230], [200, 230, 255]], null, 0.55);
      var ch = 0.2 * yh, clouds = NP(w, ch), cs = 0.09 * min(w, yh * 1.5), nc = max(3, Math.round(w / (cs * 3.2)));
      for (var i = 0; i < nc; i++) {          // a row of smiling clouds that drifts by (it repeats across the width)
        var x = (i + r.uniform(0.15, 0.85)) * w / nc, y = ch * r.uniform(0.45, 0.6), s = cs * r.uniform(0.8, 1.15), happy = r.random() < 0.5;
        [-w, 0, w].forEach(function (o) { cloudInto(clouds, x + o, y, s, happy); });
      }
      P.layer(clouds, { scroll: 1, x: 0, y: yh - 0.95 * ch, bob: 0.01 * yh, bm: 2 });
      P.floor([255, 206, 232], [206, 186, 255], [255, 255, 255], [255, 255, 255], 0.85);
    }
  };
  // ================================================================ the cute scenes: kawaii skies, landscapes from day to
  // night, and little worlds at the bottom of the jar. Made of the app's own stickers (in the theme's colours) and soft
  // shapes with a white rim, light and pastel, with lots that moves.
  var DEF_ACC = [[255, 111, 145], [197, 240, 122], [255, 214, 102], [182, 150, 240], [120, 200, 255]];
  function stk(P, pic, name, x, y, s, ang, seed) {   // one of the app's stickers, drawn into a scene picture
    var m = C.MAKERS[name];
    if (!m) return;
    var r = new PyRandom(seed || 7);
    r.faces = true;
    C.drawStickerPro(pic, m(r, P.acc.length ? P.acc : DEF_ACC), x, y, s, ang || 0, max(3, 0.07 * s), 1.0, 0.0, 0.3, WHITE);
  }
  function softFill(col) { var hi = mix(col, WHITE, 0.42); return function (lx, ly) { return mix(hi, col, clamp((ly + 1) / 1.6, 0, 1)); }; }
  function kawaii(pic, shape, col, x, y, s, rim, ang) {   // a soft shape with a white rim and a faint shadow, like a sticker
    var ca = cos(ang || 0), sa = sin(ang || 0);
    rim = rim === undefined ? max(2, 0.07 * s) : rim;
    pic.draw(shape, [110, 50, 90], 0.15, x, y, s, ca, sa, rim, 0.4 * rim, 0.8 * rim);
    if (rim > 0) pic.draw(shape, WHITE, 1.0, x, y, s, ca, sa, rim);
    pic.draw(shape, typeof col === "function" ? col : softFill(col), 1.0, x, y, s, ca, sa);
  }
  function shine(pic, x, y, s) { pic.draw(ellipse(0, 0, 0.3, 0.14), WHITE, 0.55, x, y, s, cos(-0.6), sin(-0.6)); }
  function flipPic(p) {                       // the same picture, mirrored (for things going the other way)
    var q = NP(p.w, p.h), w = p.w;
    for (var y = 0; y < p.h; y++) for (var x = 0; x < w; x++) {
      var a = y * w + x, b = y * w + (w - 1 - x);
      q.buf[3 * b] = p.buf[3 * a]; q.buf[3 * b + 1] = p.buf[3 * a + 1]; q.buf[3 * b + 2] = p.buf[3 * a + 2]; q.alpha[b] = p.alpha[a];
    }
    return q;
  }
  function gradPic(cols) {                    // a small vertical gradient, stretched when it is drawn
    var n = 128, p = NP(8, n);
    rows(p, 0, n, function (y) {
      var t = clamp(y / n, 0, 1) * (cols.length - 1), i = min(cols.length - 2, floor(t)), c = mix(cols[i], cols[i + 1], t - i);
      return [c[0], c[1], c[2], 1];
    });
    return p;
  }
  function stretch(p, x0, y0, x1, y1, o) {   // where a stretched picture goes
    return Object.assign({ cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, sx: (x1 - x0) / p.w, sy: (y1 - y0) / p.h }, o || {});
  }
  function wrapX(w, x, fn) { fn(x); fn(x - w); fn(x + w); }   // (things on a strip that repeats across)
  function sunFacePic(R) {                    // a smiling sun
    var n = Math.ceil(2.4 * R), p = NP(n, n), c = n / 2;
    kawaii(p, DOT, function (lx, ly) { return mix([255, 240, 140], [255, 176, 90], clamp((ly + 1) / 2, 0, 1)); }, c, c, R);
    shine(p, c - 0.4 * R, c - 0.45 * R, R);
    face(p, c, c + 0.08 * R, 0.55 * R, true);
    return p;
  }
  function raysPic(R, cols, n) {              // rounded rays all around (they turn)
    var m = Math.ceil(2 * R * 1.9), p = NP(m, m), c = m / 2;
    for (var i = 0; i < n; i++) {
      var a = i * TAU / n, col = cols[i % cols.length];
      kawaii(p, C.capsule(0, 0, 0.5, 0, 0.14), col, c + 1.25 * R * cos(a), c + 1.25 * R * sin(a), R, max(2, 0.05 * R), a);
    }
    return p;
  }
  function cloudPic(s, happy, tint) {         // one fluffy cloud (with a face)
    var n = Math.ceil(2.4 * s), p = NP(n, Math.ceil(1.4 * s)), c = n / 2, cy = 0.75 * s;
    var puffs = [[-0.62, 0.12, 0.36], [-0.3, -0.12, 0.44], [0.12, -0.24, 0.5], [0.5, -0.02, 0.4], [0.8, 0.16, 0.28], [0.0, 0.18, 0.46], [-0.85, 0.24, 0.22]];
    var rim = max(2, 0.05 * s), col = tint || WHITE;
    puffs.forEach(function (q) { p.draw(DOT, [150, 120, 190], 0.18, c + q[0] * s, cy + q[1] * s + 0.08 * s, q[2] * s, 1, 0, rim); });
    puffs.forEach(function (q) { p.draw(DOT, WHITE, 1.0, c + q[0] * s, cy + q[1] * s, q[2] * s, 1, 0, rim); });
    puffs.forEach(function (q) { p.draw(DOT, function (lx, ly) { return mix(col, mix(col, [214, 204, 240], 0.6), clamp(ly, 0, 1)); }, 1.0, c + q[0] * s, cy + q[1] * s, q[2] * s, 1, 0); });
    face(p, c, cy + 0.04 * s, 0.32 * s, happy);
    return p;
  }
  function stripOf(P, h, items, flip) {      // a strip as wide as the scene with pictures on it: items = [[pic, x, y], ...]
    var p = NP(P.w, h);
    items.forEach(function (it) {
      wrapX(P.w, it[1], function (x) { drawPicT(p, it[0], [1, 0, 0, 1, x - it[0].w / 2, it[2] - it[0].h / 2], 1); });
    });
    return flip ? flipPic(p) : p;
  }
  function balloonPic(s, col, col2) {         // a hot-air balloon
    var n = Math.ceil(2.2 * s), p = NP(n, Math.ceil(3 * s)), c = n / 2, cy = 1.05 * s, rim = max(2, 0.06 * s);
    var env = C.ellipse(0, 0, 0.92, 1.0);
    p.draw(env, WHITE, 1.0, c, cy, s, 1, 0, rim);
    p.draw(env, function (lx, ly) {
      var st = floor((lx + 1) * 3) % 2 ? col : col2;
      return mix(mix(st, WHITE, 0.35), st, clamp((ly + 1) / 1.6, 0, 1));
    }, 1.0, c, cy, s, 1, 0);
    shine(p, c - 0.35 * s, cy - 0.5 * s, s);
    [-1, 1].forEach(function (k) { p.draw(C.capsule(0.55 * k, 0.75, 0.26 * k, 1.55, 0.03), [140, 100, 90], 1, c, cy, s, 1, 0); });
    kawaii(p, C.rrect(0, 0, 0.3, 0.2, 0.06), [214, 160, 110], c, cy + 1.72 * s, s, rim);
    face(p, c, cy + 0.05 * s, 0.4 * s, true);
    return p;
  }
  function flowerPic(s, col, P, seed) {       // a flower on a stem (it sways from its foot)
    var p = NP(Math.ceil(1.6 * s), Math.ceil(3.2 * s)), c = p.w / 2;
    p.draw(C.capsule(0, 0, 0, 1.9, 0.07), [110, 190, 120], 1.0, c, 1.1 * s, s, 1, 0, max(1, 0.03 * s));
    kawaii(p, C.ellipse(0, 0, 0.35, 0.16), [140, 215, 140], c + 0.25 * s, 2.3 * s, s, max(1.5, 0.04 * s), -0.5);
    stk(P, p, "flower", c, 0.75 * s, 0.52 * s, 0, seed);
    return p;
  }
  function moundPic(P, top, amp, k, col, col2, rim, ph) {   // a soft hill along the bottom (repeats across the width)
    var w = P.w, h = P.h, p = NP(w, h - top + 2);
    function ridge(x) { var X = x / w; return amp * (0.55 - 0.3 * sin(TAU * k * X + ph) - 0.15 * sin(TAU * (2 * k + 1) * X + 2 * ph)); }
    paint(p, 0, 0, w, p.h, function (x, y) {
      var d = y - ridge(x);
      if (d < -1) return null;
      var c = d < rim ? mix(WHITE, col, clamp(d / rim - 0.4, 0, 1)) : mix(col, col2, clamp((d - rim) / (p.h * 0.9), 0, 1));
      return [c[0], c[1], c[2], clamp(d + 1, 0, 1)];
    });
    p.ridge = function (x) { return top + ridge(((x % w) + w) % w); };
    return p;
  }
  function treePic(s, col) {                  // a round summer tree
    var p = NP(Math.ceil(2 * s), Math.ceil(2.6 * s)), c = p.w / 2, rim = max(2, 0.06 * s);
    kawaii(p, C.rrect(0, 0, 0.12, 0.45, 0.06), [200, 140, 100], c, 1.95 * s, s, rim);
    kawaii(p, DOT, col, c, 1.0 * s, 0.82 * s, rim);
    p.draw(DOT, mix(col, WHITE, 0.3), 0.6, c - 0.3 * s, 0.75 * s, 0.25 * s, 1, 0);
    return p;
  }
  function housePic(s, wall, roof, glow) {    // a little house; glow: only its lit windows (for a second picture that glows)
    var p = NP(Math.ceil(2.2 * s), Math.ceil(2.4 * s)), c = p.w / 2, base = 2.2 * s, rim = max(2, 0.06 * s);
    if (!glow) {
      kawaii(p, C.rrect(0, 0, 0.75, 0.6, 0.08), wall, c, base - 0.62 * s, s, rim);
      kawaii(p, C.polygon([[-1.0, 0.0], [0.0, -0.85], [1.0, 0.0]], 0.12), roof, c, base - 1.18 * s, s, rim);
      kawaii(p, C.rrect(0, 0, 0.17, 0.28, 0.08), [170, 120, 110], c, base - 0.3 * s, s, 0);
      [-0.45, 0.45].forEach(function (k) { kawaii(p, C.rrect(0, 0, 0.16, 0.15, 0.04), [255, 236, 170], c + k * s, base - 0.75 * s, s, 0); });
    } else {
      [-0.45, 0.45].forEach(function (k) {
        p.draw(DOT, [255, 210, 110], 0.35, c + k * s, base - 0.75 * s, 0.4 * s, 1, 0);
        p.draw(C.rrect(0, 0, 0.16, 0.15, 0.04), [255, 220, 120], 1.0, c + k * s, base - 0.75 * s, s, 1, 0);
      });
    }
    return p;
  }
  // the sky going day -> sunset -> night -> sunrise once a loop, with the sun and the moon going round and stars at night.
  // Night layers peak at u = 0.5; sunset and sunrise at 0.25 and 0.75.
  var NIGHT = { pa: 1, pm: 1, ph: -PI / 2 }, DUSK = { pa: 1, pm: 2, ph: -PI / 2, pw: 3 };
  function dayCycle(P, r, yh) {
    var w = P.w, S = P.S, sh = P.skyTo || yh;  // (the sky reaches sh: in a mix, down to the bottom)
    if (P.mode !== 1) P.layer(gradPic([[140, 205, 255], [190, 228, 255], [255, 236, 246]]), stretch({ w: 8, h: 128 }, 0, 0, w, sh));
    P.layer(gradPic([[120, 90, 190], [255, 140, 170], [255, 205, 140]]), stretch({ w: 8, h: 128 }, 0, 0, w, sh, DUSK));
    P.layer(gradPic([[14, 16, 54], [44, 38, 110], [96, 64, 146]]), stretch({ w: 8, h: 128 }, 0, 0, w, sh, Object.assign({ pw: 1.6 }, NIGHT)));
    var st = NP(w, yh);
    for (var i = 0; i < trunc(110 * w * yh / (S * S)); i++) {
      var x = r.uniform(0, w), y = r.uniform(0, yh * 0.85), s = r.uniform(0.8, 2.0) * S / 1080;
      if (r.random() < 0.08) st.draw(SPARK, WHITE, 0.95, x, y, s * 6, 1, 0); else { dot(st, x, y, s * 2.4, WHITE, 0.2); dot(st, x, y, s, WHITE, 0.95); }
    }
    P.layer(st, Object.assign({ cx: w / 2, cy: yh / 2, pw: 2.5 }, NIGHT));
    var R = 0.075 * S, orb = { cx: w / 2, cy: yh, orx: 0.4 * w, ory: 0.75 * yh, spin: 1 };
    P.layer(glowPic(R * 3, [255, 236, 170], 0.55, 3), Object.assign({ rot0: -PI / 2 }, orb));
    P.layer(sunFacePic(R), Object.assign({ rot0: -PI / 2 }, orb));
    P.layer(glowPic(R * 2.6, [230, 230, 255], 0.4, 3), Object.assign({ rot0: PI / 2 }, orb));
    P.layer(moonPic(0.8 * R), Object.assign({ rot0: PI / 2 }, orb));
  }
  function nightTint(P, y0) {                 // the land (from y0 down, softly) gets darker at night; the sky has its own night
    var p = NP(8, 128);
    rows(p, 0, 128, function (y) { return [20, 22, 70, smooth(y / 128 / 0.22)]; });
    P.layer(p, stretch(p, 0, y0, P.w, P.h, Object.assign({ a: 0.45, pw: 1.6 }, NIGHT)));
  }

  Object.assign(BUILD, {
    "Sunny day": function (P, r) {
      var w = P.w, h = P.h, S = P.S, R = 0.11 * S, sx = 0.5 * w, sy = 0.2 * h;
      P.layer(glowPic(R * 3.4, [255, 236, 160], 0.6, 2.6), { cx: sx, cy: sy, pa: 0.4, pm: 2 });
      P.layer(raysPic(R, [[255, 226, 120], [255, 190, 150]], 12), { cx: sx, cy: sy, spin: 1 });
      P.layer(sunFacePic(R), { cx: sx, cy: sy, sw: 0.08, sm: 2 });
      var cs = 0.12 * S, far = [], near = [];
      for (var i = 0; i < 3; i++) far.push([cloudPic(cs * r.uniform(0.7, 0.9), r.random() < 0.5), (i + r.uniform(0.2, 0.8)) * w / 3, cs * 0.8]);
      for (i = 0; i < 2; i++) near.push([cloudPic(cs * r.uniform(1.0, 1.25), r.random() < 0.5), (i + r.uniform(0.2, 0.8)) * w / 2, cs * 0.9]);
      P.layer(stripOf(P, Math.ceil(cs * 1.8), far), { scroll: -1, x: 0, y: 0.32 * h, bob: 0.006 * h, bm: 2 });
      var bal = NP(w, h), acc = P.acc.length ? P.acc : DEF_ACC;
      for (i = 0; i < 4; i++) {
        var bp = balloonPic(0.065 * S * r.uniform(0.8, 1.2), acc[i % acc.length], acc[(i + 2) % acc.length]), bx = (i + r.uniform(0.2, 0.8)) * w / 4, by = r.uniform(0.1, 0.9) * h;
        [by - h, by, by + h].forEach(function (yy) { drawPicT(bal, bp, [1, 0, 0, 1, bx - bp.w / 2, yy - bp.h / 2], 1); });
      }
      P.layer(bal, { vscroll: 1, x: 0, y: 0 });
      P.layer(stripOf(P, Math.ceil(cs * 2.2), near), { scroll: -2, x: 0, y: 0.06 * h, bob: 0.008 * h, bm: 1, ph: 1 });
      var hill = moundPic(P, 0.86 * h, 0.05 * h, 1, [170, 230, 160], [120, 200, 140], 4 * P.sc, r.uniform(0, TAU));
      P.layer(hill, { cx: w / 2, cy: 0.86 * h + hill.h / 2 });
      for (i = 0; i < 5; i++) {
        var fx = (i + r.uniform(0.2, 0.8)) * w / 5, fp = flowerPic(0.045 * S * r.uniform(0.85, 1.2), null, P, 50 + i);
        P.layer(fp, { cx: fx, cy: hill.ridge(fx) + 0.01 * h, py: 0.97, sw: 0.12, sm: r.choice([1, 2]), ph: r.uniform(0, TAU) });
      }
      for (i = 0; i < 2; i++) {
        var bf = NP(Math.ceil(0.12 * S), Math.ceil(0.12 * S));
        stk(P, bf, "butterfly", bf.w / 2, bf.h / 2, 0.035 * S, 0.2, 90 + i);
        P.layer(bf, { cx: (0.25 + 0.5 * i) * w, cy: 0.74 * h, orx: 0.08 * w, ory: 0.03 * h, spin: i ? -1 : 1, rot0: r.uniform(0, TAU), bob: 0.01 * h, bm: 3 });
      }
    },
    "Cloud castle": function (P, r) {
      var w = P.w, h = P.h, S = P.S, cx = 0.5 * w, cy = 0.46 * h, Ro = 0.4 * min(w, 0.6 * h), bw = 0.38 * Ro;
      var cols = [[255, 122, 160], [255, 170, 112], [255, 226, 112], [140, 226, 160], [120, 192, 255], [152, 150, 250], [204, 142, 250]];
      var rb = NP(2 * Ro + 4, Ro + 4), rc = rb.w / 2;
      paint(rb, 0, 0, rb.w, rb.h, function (x, y) {
        var d = sqrt((x - rc) * (x - rc) + (y - Ro - 2) * (y - Ro - 2)), k = (Ro - d) / bw;
        if (k < 0 || k > 1 || y > Ro + 2) return null;
        var f = k * 7, b = min(6, floor(f)), col = mix(cols[b], WHITE, 0.15);
        return [col[0], col[1], col[2], 0.9 * smooth(k * bw / 2) * smooth((1 - k) * bw / 2)];
      });
      P.layer(rb, { cx: cx, cy: cy - Ro / 2 + 0.02 * h, pa: 0.3, pm: 1 });
      P.twinkles(r, 40, 0, 0, w, 0.8 * h, [WHITE, [255, 236, 160], [255, 200, 230], [200, 230, 255]], null, 0.5);
      var isl = NP(Math.ceil(0.9 * S), Math.ceil(0.85 * S)), ic = isl.w / 2;
      var cl = cloudPic(0.3 * S, true);
      drawPicT(isl, cl, [1, 0, 0, 1, ic - cl.w / 2, isl.h - cl.h], 1);
      stk(P, isl, "castle", ic, isl.h - cl.h - 0.12 * S + 0.1 * S, 0.17 * S, 0, 31);
      P.layer(isl, { cx: cx, cy: cy + 0.1 * h, bob: 0.015 * h, bm: 1 });
      [[0.18, 0.22], [0.82, 0.3]].forEach(function (q, i) {
        var small = cloudPic(0.09 * S, i === 0);
        P.layer(small, { cx: q[0] * w, cy: q[1] * h, bob: 0.012 * h, bm: 2, ph: i * 2 });
      });
      var cs = 0.1 * S, items = [];
      for (var i = 0; i < 3; i++) items.push([cloudPic(cs * r.uniform(0.7, 1.0), r.random() < 0.5), (i + r.uniform(0.2, 0.8)) * w / 3, cs]);
      P.layer(stripOf(P, Math.ceil(cs * 2), items), { scroll: -1, x: 0, y: 0.7 * h, bob: 0.006 * h, bm: 2 });
      var uni = NP(Math.ceil(0.3 * S), Math.ceil(0.3 * S));
      stk(P, uni, "unicorn", uni.w / 2, uni.h / 2, 0.08 * S, 0, 23);
      P.layer(stripOf(P, uni.h, [[uni, 0.5 * w, uni.h / 2]]), { scroll: -1, x: 0, y: 0.08 * h, bob: 0.02 * h, bm: 3 });
    },
    "Candy land": function (P, r) {
      var w = P.w, h = P.h, S = P.S, dn = NP(Math.ceil(0.4 * S), Math.ceil(0.4 * S));
      stk(P, dn, "donut", dn.w / 2, dn.h / 2, 0.11 * S, 0, 17);
      P.layer(glowPic(0.26 * S, [255, 200, 230], 0.55, 2.6), { cx: 0.72 * w, cy: 0.16 * h, pa: 0.4, pm: 2 });
      P.layer(dn, { cx: 0.72 * w, cy: 0.16 * h, spin: 1 });
      var sp = NP(w, Math.ceil(0.5 * h)), cols = [[255, 120, 160], [120, 200, 255], [255, 214, 102], [150, 225, 170], [200, 160, 255], WHITE];
      for (var i = 0; i < trunc(90 * w * sp.h / (S * S)); i++) {
        var x = r.uniform(0, w), y = r.uniform(0, sp.h), a = r.uniform(0, PI), l = r.uniform(5, 9) * S / 1080;
        wrapX(w, x, function (xx) { sp.draw(C.capsule(-l, 0, l, 0, 2.2 * S / 1080), r.choice(cols), 1, xx, y, 1, cos(a), sin(a)); });
      }
      P.layer(sp, { vscroll: -1, x: 0, y: 0, span: 0.8 * h });
      var cs = 0.1 * S, items = [];
      for (i = 0; i < 3; i++) items.push([cloudPic(cs * r.uniform(0.8, 1.1), r.random() < 0.5, [255, 214, 236]), (i + r.uniform(0.2, 0.8)) * w / 3, cs]);
      P.layer(stripOf(P, Math.ceil(cs * 2), items), { scroll: -1, x: 0, y: 0.3 * h, bob: 0.006 * h, bm: 2 });
      function stripes(c1, c2) { return function (lx, ly) { var c = floor((lx + ly) * 4 + 8) % 2 ? c1 : c2; return mix(mix(c, WHITE, 0.3), c, clamp((ly + 1) / 1.6, 0, 1)); }; }
      var far = moundPic(P, 0.7 * h, 0.12 * h, 2, [255, 200, 225], [240, 170, 210], 4 * P.sc, r.uniform(0, TAU));
      P.layer(far, { cx: w / 2, cy: 0.7 * h + far.h / 2 });
      var near = moundPic(P, 0.82 * h, 0.07 * h, 1, [200, 240, 220], [160, 220, 200], 4 * P.sc, r.uniform(0, TAU));
      for (i = 0; i < 4; i++) {                // gumdrops and cupcakes on the near hill
        var gx = (i + r.uniform(0.2, 0.8)) * w / 4, gy = near.ridge(gx) - 0.82 * h;
        if (i % 2) stk(P, near, "cupcake", gx, gy - 0.02 * S, 0.05 * S, 0, 60 + i);
        else kawaii(near, C.ellipse(0, 0, 1, 0.8), stripes(acc0(P, i), [255, 255, 255]), gx, gy + 0.01 * S, 0.035 * S);
      }
      P.layer(near, { cx: w / 2, cy: 0.82 * h + near.h / 2 });
      for (i = 0; i < 4; i++) {                // lollipop trees that sway
        var lp = NP(Math.ceil(0.16 * S), Math.ceil(0.34 * S)), lx = (i + r.uniform(0.25, 0.75)) * w / 4;
        lp.draw(C.capsule(0, 0, 0, 0.2 * S, 0.012 * S), [255, 250, 245], 1, lp.w / 2, 0.13 * S, 1, 1, 0, 2);
        stk(P, lp, "lolly", lp.w / 2, 0.1 * S, 0.055 * S, 0, 70 + i);
        P.layer(lp, { cx: lx, cy: (i % 2 ? near.ridge(lx) : far.ridge(lx)) + 0.005 * h, py: 0.98, sw: 0.1, sm: r.choice([1, 2]), ph: r.uniform(0, TAU), top: false });
      }
    },
    "Hills, day to night": function (P, r) {
      var w = P.w, h = P.h, S = P.S, yh = 0.6 * h;
      dayCycle(P, r, yh);
      var cs = 0.09 * S, items = [];
      for (var i = 0; i < 3; i++) items.push([cloudPic(cs * r.uniform(0.7, 1.0), r.random() < 0.5), (i + r.uniform(0.2, 0.8)) * w / 3, cs]);
      P.layer(stripOf(P, Math.ceil(cs * 2), items), { scroll: -1, x: 0, y: 0.12 * h });
      var far = moundPic(P, yh - 0.04 * h, 0.1 * h, 2, [190, 200, 245], [170, 180, 235], 3 * P.sc, r.uniform(0, TAU));
      P.layer(far, { cx: w / 2, cy: yh - 0.04 * h + far.h / 2 });
      var mid = moundPic(P, yh + 0.06 * h, 0.09 * h, 1, [175, 230, 175], [140, 210, 160], 3.5 * P.sc, r.uniform(0, TAU));
      for (i = 0; i < 4; i++) {
        var tx = (i + r.uniform(0.2, 0.8)) * w / 4, tp = treePic(0.05 * S * r.uniform(0.8, 1.2), r.choice([[120, 205, 130], [150, 220, 120], [110, 190, 150]]));
        wrapX(w, tx, function (xx) { drawPicT(mid, tp, [1, 0, 0, 1, xx - tp.w / 2, mid.ridge(tx) - (yh + 0.06 * h) - tp.h + 0.01 * h], 1); });
      }
      P.layer(mid, { scroll: 1, x: 0, y: yh + 0.06 * h });
      var near = moundPic(P, yh + 0.2 * h, 0.06 * h, 1, [150, 215, 150], [110, 185, 135], 4 * P.sc, r.uniform(0, TAU));
      var hx = 0.3 * w, hp = housePic(0.08 * S, [255, 236, 220], [255, 140, 160]), hg = housePic(0.08 * S, null, null, true);
      var hy = near.ridge(hx) - (yh + 0.2 * h) - hp.h + 0.012 * h, glow = NP(w, near.h);
      wrapX(w, hx, function (xx) { drawPicT(near, hp, [1, 0, 0, 1, xx - hp.w / 2, hy], 1); drawPicT(glow, hg, [1, 0, 0, 1, xx - hg.w / 2, hy], 1); });
      for (i = 0; i < 3; i++) {
        var fx = (i + 0.5) * w / 3 + 0.1 * w, fl = NP(Math.ceil(0.06 * S), Math.ceil(0.06 * S));
        stk(P, fl, "flower", fl.w / 2, fl.h / 2, 0.022 * S, 0, 80 + i);
        wrapX(w, fx, function (xx) { drawPicT(near, fl, [1, 0, 0, 1, xx - fl.w / 2, near.ridge(fx) - (yh + 0.2 * h) - fl.h / 2 + 0.01 * h], 1); });
      }
      P.layer(near, { scroll: 2, x: 0, y: yh + 0.2 * h });
      nightTint(P, yh - 0.2 * h);
      P.layer(glow, Object.assign({ scroll: 2, x: 0, y: yh + 0.2 * h, pw: 1.2 }, NIGHT));
    },
    "Seaside, day to night": function (P, r) {
      var w = P.w, h = P.h, S = P.S, yh = 0.62 * h;
      dayCycle(P, r, yh);
      var cs = 0.09 * S, items = [];
      for (var i = 0; i < 3; i++) items.push([cloudPic(cs * r.uniform(0.7, 1.0), r.random() < 0.5), (i + r.uniform(0.2, 0.8)) * w / 3, cs]);
      P.layer(stripOf(P, Math.ceil(cs * 2), items), { scroll: -1, x: 0, y: 0.1 * h });
      P.layer(gradPic([[120, 205, 240], [80, 160, 225], [60, 120, 200]]), stretch({ w: 8, h: 128 }, 0, yh, w, h));
      var hl = NP(w, Math.ceil(6 * P.sc));
      hline(hl, hl.h / 2, 2.5 * P.sc, WHITE, 0.8);
      P.layer(hl, { cx: w / 2, cy: yh });
      [[0.06, 1, 0.5], [0.15, -1, 0.75], [0.27, 2, 1]].forEach(function (q, k) {   // little waves rolling by
        var wh = Math.ceil(0.03 * h), wv = NP(w, wh), n = 7 + 2 * k, s = (0.018 + 0.01 * k) * S;
        for (var j = 0; j < n; j++) {
          var x = (j + r.uniform(0.2, 0.8)) * w / n;
          wrapX(w, x, function (xx) {
            for (var t = 0; t <= 12; t++) { var a = PI + t / 12 * PI; dot(wv, xx + s * cos(a), wh / 2 + 0.5 * s * sin(a) + 0.3 * s, max(1.2, 0.09 * s), WHITE, q[2]); }
          });
        }
        P.layer(wv, { scroll: q[1], x: 0, y: yh + q[0] * (h - yh), bob: 0.004 * h, bm: 2, ph: k });
      });
      var boat = NP(Math.ceil(0.22 * S), Math.ceil(0.26 * S)), bc = boat.w / 2, bs = 0.09 * S;
      kawaii(boat, C.polygon([[-1.0, 0.0], [1.0, 0.0], [0.7, 0.42], [-0.7, 0.42]], 0.1), [255, 150, 160], bc, 0.2 * S, bs);
      kawaii(boat, C.polygon([[0.05, -0.05], [0.05, -1.5], [0.85, -0.12]], 0.06), [255, 255, 250], bc, 0.2 * S, bs);
      kawaii(boat, C.polygon([[-0.05, -0.05], [-0.05, -1.2], [-0.6, -0.12]], 0.06), [255, 226, 140], bc, 0.2 * S, bs);
      face(boat, bc, 0.2 * S + 0.18 * bs, 0.25 * bs, true);
      P.layer(stripOf(P, boat.h, [[boat, 0.6 * w, boat.h / 2]]), { scroll: -1, x: 0, y: yh + 0.08 * (h - yh) - boat.h * 0.55, bob: 0.008 * h, bm: 3 });
      var lh = NP(Math.ceil(0.24 * S), Math.ceil(0.62 * S)), lc = lh.w / 2, lb = lh.h - 0.02 * S, ls = 0.05 * S;   // the lighthouse on its rock
      kawaii(lh, C.ellipse(0, 0, 2.2, 0.8), [170, 160, 190], lc, lb, ls);
      kawaii(lh, C.polygon([[-0.7, 0.0], [0.7, 0.0], [0.45, -6.0], [-0.45, -6.0]], 0.1), function (lx, ly) { return floor(-ly) % 2 ? [255, 110, 130] : [255, 250, 245]; }, lc, lb - 0.4 * ls, ls);
      kawaii(lh, C.rrect(0, 0, 0.62, 0.45, 0.1), [255, 236, 170], lc, lb - 6.7 * ls, ls);
      kawaii(lh, C.polygon([[-0.8, 0.0], [0.8, 0.0], [0.0, -0.8]], 0.1), [255, 110, 130], lc, lb - 7.1 * ls, ls);
      var lx = 0.86 * w, ly = yh + 0.12 * (h - yh);
      P.layer(lh, { cx: lx, cy: ly - lh.h / 2 + 0.02 * S });
      nightTint(P, ly - lh.h - 0.02 * h);
      var R = 0.9 * S, beam = NP(Math.ceil(2 * R), Math.ceil(0.4 * R)), bcx = beam.w / 2, bcy = beam.h / 2;   // its turning beam (at night)
      paint(beam, 0, 0, beam.w, beam.h, function (x, y) {
        var dx = abs(x - bcx), dy = abs(y - bcy), wdt = 0.012 * R + dx * 0.13;
        if (dy > wdt) return null;
        return [255, 246, 200, 0.5 * (1 - dy / wdt) * exp(-dx / (0.6 * R))];
      });
      P.layer(beam, Object.assign({ cx: lx, cy: ly - 6.7 * ls, spin: 2, pw: 2 }, NIGHT));
      P.layer(glowPic(0.05 * S, [255, 240, 180], 0.9, 2), Object.assign({ cx: lx, cy: ly - 6.7 * ls, pw: 1.5 }, NIGHT));
    },
    "Snow village": function (P, r) {
      var w = P.w, h = P.h, S = P.S, top = 0.76 * h;
      var snow = moundPic(P, top, 0.06 * h, 1, [250, 252, 255], [214, 226, 250], 3 * P.sc, r.uniform(0, TAU));
      var glow = NP(w, snow.h + Math.ceil(0.2 * h)), off = Math.ceil(0.2 * h);
      var ground = NP(w, snow.h + off);
      for (var i = 0; i < 5; i++) {           // pine trees behind
        var tx = (i + r.uniform(0.1, 0.9)) * w / 5;
        stk(P, ground, "tree", tx, snow.ridge(tx) - top + off - 0.075 * S, 0.075 * S * r.uniform(0.8, 1.15), 0, 40 + i);
      }
      drawPicT(ground, snow, [1, 0, 0, 1, 0, off], 1);
      var walls = [[255, 236, 220], [220, 236, 255], [255, 226, 236]], roofs = [[255, 130, 150], [130, 170, 230], [180, 140, 220]];
      [0.2, 0.5, 0.8].forEach(function (f, k) {   // little houses with snow on their roofs
        var s = 0.085 * S * r.uniform(0.9, 1.1), hp = housePic(s, walls[k], roofs[k]), hg = housePic(s, null, null, true), x = f * w;
        var y = snow.ridge(x) - top + off - hp.h + 0.02 * h;
        drawPicT(ground, hp, [1, 0, 0, 1, x - hp.w / 2, y], 1);
        ground.draw(C.polygon([[-0.62, -0.32], [0.0, -0.92], [0.62, -0.32]], 0.12), WHITE, 1, x, y + 2.2 * s - 1.18 * s, s, 1, 0);   // snow on the roof
        drawPicT(glow, hg, [1, 0, 0, 1, x - hg.w / 2, y], 1);
      });
      stk(P, ground, "snowman", 0.36 * w, snow.ridge(0.36 * w) - top + off - 0.05 * S, 0.06 * S, 0, 55);
      P.layer(ground, { cx: w / 2, cy: top - off + ground.h / 2 });
      P.layer(glow, { cx: w / 2, cy: top - off + glow.h / 2, pa: 0.45, pm: 3, pw: 0.6 });
      var pg = NP(Math.ceil(0.18 * S), Math.ceil(0.18 * S));
      stk(P, pg, "penguin", pg.w / 2, pg.h / 2, 0.052 * S, 0, 66);
      P.layer(pg, { cx: 0.66 * w, cy: snow.ridge(0.66 * w) + 0.015 * h, py: 0.85, sw: 0.14, sm: 4 });
      [[0.35, 1, 1.0, 140], [0.55, 2, 1.7, 60]].forEach(function (q, k) {   // snow falling (far: small and slow, near: bigger)
        var sn = NP(w, Math.ceil(q[0] * h * 2));
        for (var j = 0; j < q[3] * w * sn.h / (S * S); j++) {
          var x = r.uniform(0, w), y = r.uniform(0, sn.h), s = q[2] * r.uniform(1.5, 3.2) * S / 1080;
          wrapX(w, x, function (xx) { dot(sn, xx, y, s, WHITE, 0.9); });
        }
        P.layer(sn, { vscroll: -q[1], x: 0, y: 0, bob: 0, sw: 0 });
      });
    },
    "Aquarium": function (P, r) {
      var w = P.w, h = P.h, S = P.S, top = 0.8 * h, i;
      var rays = NP(w, Math.ceil(0.8 * h));
      for (i = 0; i < 4; i++) {
        var x0 = r.uniform(0.05, 0.95) * w, wd = r.uniform(0.05, 0.1) * w;
        paint(rays, 0, 0, w, rays.h, (function (x0, wd) { return function (x, y) {
          var cx = x0 + 0.35 * y, d = abs(x - cx) / (wd * (1 + y / rays.h));
          return d > 1 ? null : [255, 255, 255, 0.16 * (1 - d) * (1 - y / rays.h)];
        }; })(x0, wd));
      }
      P.layer(rays, { cx: w / 2, cy: rays.h / 2, pa: 0.6, pm: 2, pw: 1.5 });
      var bub = NP(w, Math.ceil(0.9 * h));
      for (i = 0; i < trunc(30 * w * bub.h / (S * S)); i++) {
        var bx = r.uniform(0, w), by = r.uniform(0, bub.h), bs = r.uniform(4, 11) * S / 1080;
        wrapX(w, bx, function (xx) {
          bub.draw(C.ring ? C.ring(0, 0, 1, 0.82) : DOT, WHITE, 0.6, xx, by, bs, 1, 0);
          dot(bub, xx - 0.3 * bs, by - 0.3 * bs, 0.25 * bs, WHITE, 0.9);
        });
      }
      P.layer(bub, { vscroll: 1, x: 0, y: 0 });
      function fishStrip(names, y, n, size, dir, seed) {
        var items = [];
        for (var j = 0; j < n; j++) {
          var fp = NP(Math.ceil(size * 3), Math.ceil(size * 3));
          stk(P, fp, names[j % names.length], fp.w / 2, fp.h / 2, size, 0, seed + j);
          items.push([fp, (j + r.uniform(0.2, 0.8)) * w / n, fp.h / 2]);
        }
        var p = stripOf(P, Math.ceil(size * 3), items, dir > 0);
        P.layer(p, { scroll: -dir, x: 0, y: y - p.h / 2, bob: 0.01 * h, bm: 2, ph: seed });
      }
      fishStrip(["fish", "koi"], 0.3 * h, 2, 0.07 * S, 1, 100);
      fishStrip(["fish", "whale"], 0.52 * h, 2, 0.065 * S, -1, 110);
      fishStrip(["fish"], 0.68 * h, 3, 0.05 * S, 2, 120);
      [[0.2, 0.42, 1], [0.78, 0.2, 2]].forEach(function (q, k) {
        var jp = NP(Math.ceil(0.25 * S), Math.ceil(0.28 * S));
        stk(P, jp, "jelly", jp.w / 2, jp.h / 2, 0.07 * S, 0, 130 + k);
        P.layer(jp, { cx: q[0] * w, cy: q[1] * h, bob: 0.04 * h, bm: q[2], sw: 0.08, sm: 2 * q[2], ph: k * 1.7 });
      });
      for (i = 0; i < 6; i++) {               // seaweed that sways
        var sh = r.uniform(0.12, 0.22) * h, sp = NP(Math.ceil(0.06 * S), Math.ceil(sh)), sc = sp.w / 2, col = r.choice([[120, 210, 150], [90, 190, 170], [150, 220, 120]]);
        for (var t = 0; t < 1; t += 0.04) {
          var x = sc + 0.012 * S * sin(t * 9), y = sh * (1 - t), rad = (0.014 - 0.007 * t) * S;
          sp.draw(DOT, WHITE, 1, x, y, rad + 2 * P.sc, 1, 0);
        }
        for (t = 0; t < 1; t += 0.04) {
          var x2 = sc + 0.012 * S * sin(t * 9), y2 = sh * (1 - t), rad2 = (0.014 - 0.007 * t) * S;
          sp.draw(DOT, mix(col, WHITE, 0.25 * t), 1, x2, y2, rad2, 1, 0);
        }
        var sx = (i + r.uniform(0.15, 0.85)) * w / 6;
        P.layer(sp, { cx: sx, cy: top + 0.02 * h, py: 0.98, sw: 0.14, sm: r.choice([1, 2]), ph: r.uniform(0, TAU) });
      }
      var sand = moundPic(P, top, 0.05 * h, 1, [255, 236, 200], [240, 210, 170], 3 * P.sc, r.uniform(0, TAU));
      for (i = 0; i < 18; i++) { var px = r.uniform(0, w); dot(sand, px, sand.ridge(px) - top + r.uniform(0.02, 0.12) * h, r.uniform(2, 5) * S / 1080, [230, 196, 160], 0.8); }
      stk(P, sand, "castle", 0.5 * w, sand.ridge(0.5 * w) - top - 0.03 * S, 0.09 * S, 0, 140);
      [["shell", 0.18], ["starfish", 0.78], ["shell", 0.92], ["starfish", 0.33]].forEach(function (q, k) {
        stk(P, sand, q[0], q[1] * w, sand.ridge(q[1] * w) - top + 0.03 * h, 0.04 * S, r.uniform(-0.4, 0.4), 150 + k);
      });
      P.layer(sand, { cx: w / 2, cy: top + sand.h / 2 });
    },
    "Fairy garden": function (P, r) {
      var w = P.w, h = P.h, S = P.S, top = 0.78 * h, i;
      P.twinkles(r, trunc(36 * w * h / (S * S)), 0, 0.35 * h, w, 0.95 * h, [[255, 240, 150], [255, 220, 120], [255, 250, 210], [200, 255, 180]], null, 0.35);
      var grass = moundPic(P, top, 0.07 * h, 1, [180, 235, 170], [130, 205, 150], 3.5 * P.sc, r.uniform(0, TAU));
      var gr = NP(w, grass.h + Math.ceil(0.25 * h)), off = Math.ceil(0.25 * h);
      [[0.22, 0.12], [0.62, 0.15], [0.9, 0.1]].forEach(function (q, k) {   // mushroom houses
        stk(P, gr, "mushroom", q[0] * w, grass.ridge(q[0] * w) - top + off - 0.8 * q[1] * S, q[1] * S, 0, 160 + k);
      });
      drawPicT(gr, grass, [1, 0, 0, 1, 0, off], 1);
      for (i = 0; i < 10; i++) {
        var fx = r.uniform(0, w), fy = grass.ridge(fx) - top + off + r.uniform(0.02, 0.15) * h;
        stk(P, gr, "flower", fx, fy, 0.026 * S * r.uniform(0.8, 1.2), 0, 170 + i);
      }
      stk(P, gr, "ladybug", 0.42 * w, grass.ridge(0.42 * w) - top + off + 0.04 * h, 0.032 * S, 0.3, 180);
      P.layer(gr, { cx: w / 2, cy: top - off + gr.h / 2 });
      for (i = 0; i < 5; i++) {
        var x = (i + r.uniform(0.2, 0.8)) * w / 5, fp = flowerPic(0.055 * S * r.uniform(0.85, 1.25), null, P, 190 + i);
        P.layer(fp, { cx: x, cy: grass.ridge(x) + 0.012 * h, py: 0.97, sw: 0.13, sm: r.choice([1, 2]), ph: r.uniform(0, TAU) });
      }
      for (i = 0; i < 3; i++) {               // butterflies flying in little loops
        var bf = NP(Math.ceil(0.16 * S), Math.ceil(0.16 * S));
        stk(P, bf, "butterfly", bf.w / 2, bf.h / 2, 0.045 * S, 0.2, 200 + i);
        P.layer(bf, { cx: (0.2 + 0.3 * i) * w, cy: (0.55 + 0.06 * (i % 2)) * h, orx: 0.09 * w, ory: 0.04 * h, spin: i % 2 ? -1 : 1, rot0: r.uniform(0, TAU), bob: 0.012 * h, bm: 3 });
      }
    }
  });
  function acc0(P, i) { var a = P.acc.length ? P.acc : DEF_ACC; return a[i % a.length]; }

  // ================================================================ "My own mix": a scene put together from parts - a sky,
  // something in the middle, a ground and an extra on top - taken from the scenes above. Every part has its own dice, so
  // changing one part never moves the others. The horizon is the same as the synthwave floor's (P.yh).
  C.SCENE_SKY = ["Just my gradient", "Smiling sun", "Day to night", "Donut sun", "Red galaxy", "Ringed planet", "Moon and stars",
                 "Northern lights", "Synth sun", "Rainbow"];
  C.SCENE_MID = ["Nothing", "Drifting clouds", "Rising balloons", "Cloud castle", "Flying unicorn", "Neon city", "Rolling hills",
                 "Swimming fish", "Butterflies"];
  C.SCENE_GND = ["Nothing", "Flower meadow", "Candy hills", "Snow village", "Seabed", "Fairy garden", "Seaside", "Hills with a house",
                 "Neon grid"];
  C.SCENE_FX = ["Nothing", "Falling snow", "Sprinkles", "Fireflies", "Rising bubbles", "Twinkling stars", "Light rays", "Falling petals"];
  var MIX_DEF = { scene_sky: "Smiling sun", scene_mid: "Drifting clouds", scene_gnd: "Flower meadow", scene_fx: "Nothing" };
  function windowGlow(P, pic, o) {           // lit windows: they glow at night (with Day to night), else they flicker softly
    P.glows.push([pic, Object.assign(o, P.dayNight ? Object.assign({ pw: 1.2 }, NIGHT) : { pa: 0.45, pm: 3, pw: 0.6 })]);
  }
  function cloudStrip(P, r, n, size, y, scroll, ph) {
    var items = [];
    for (var i = 0; i < n; i++) items.push([cloudPic(size * r.uniform(0.75, 1.1), r.random() < 0.5), (i + r.uniform(0.2, 0.8)) * P.w / n, size * 0.9]);
    P.layer(stripOf(P, Math.ceil(size * 2.1), items), { scroll: scroll, x: 0, y: y, bob: 0.007 * P.h, bm: 2, ph: ph || 0 });
  }

  var SKY = {
    "Smiling sun": function (P) {
      var w = P.w, h = P.h, S = P.S, R = 0.1 * S, sx = 0.5 * w, sy = 0.17 * h;
      P.layer(glowPic(R * 3.4, [255, 236, 160], 0.6, 2.6), { cx: sx, cy: sy, pa: 0.4, pm: 2 });
      P.layer(raysPic(R, [[255, 226, 120], [255, 190, 150]], 12), { cx: sx, cy: sy, spin: 1 });
      P.layer(sunFacePic(R), { cx: sx, cy: sy, sw: 0.08, sm: 2 });
    },
    "Day to night": function (P, r) { dayCycle(P, r, P.yh); P.dayNight = true; },
    "Donut sun": function (P) {
      var w = P.w, h = P.h, S = P.S, dn = NP(Math.ceil(0.4 * S), Math.ceil(0.4 * S));
      stk(P, dn, "donut", dn.w / 2, dn.h / 2, 0.11 * S, 0, 17);
      P.layer(glowPic(0.26 * S, [255, 200, 230], 0.55, 2.6), { cx: 0.7 * w, cy: 0.16 * h, pa: 0.4, pm: 2 });
      P.layer(dn, { cx: 0.7 * w, cy: 0.16 * h, spin: 1 });
    },
    "Red galaxy": function (P, r) {
      var w = P.w, yh = P.yh, R = 0.7 * min(w, yh * 1.5), cx = w / 2, cy = 0.46 * yh, ph = r.uniform(0, TAU);
      P.skyBack([10, 0, 14], [70, 8, 44], 0.95, 0.9);
      P.twinkles(r, trunc(150 * w * yh / (P.S * P.S)), 0, 0, w, yh, [WHITE, WHITE, [255, 200, 210], [255, 225, 160]]);
      P.layer(nebulaPic(Math.ceil(w), Math.ceil(yh), r, [[220, 30, 90], [150, 20, 120], [255, 90, 120]]), { cx: w / 2, cy: yh / 2, pa: 0.45, pm: 1, ph: r.uniform(0, TAU) });
      var g = galaxyPics(R, ph);
      P.layer(g.arms, { cx: cx, cy: cy, tilt: -0.35, sy: 0.42, spin: 1 });
      P.layer(g.core, { cx: cx, cy: cy, tilt: -0.35, sy: 0.42, spin: 2, pa: 0.2, pm: 2 });
    },
    "Ringed planet": function (P, r) {
      var w = P.w, yh = P.yh, S = P.S, R = 0.17 * min(w, yh * 1.3), cx = 0.55 * w, cy = 0.42 * yh;
      P.skyBack([8, 6, 34], [52, 28, 104], 0.94, 0.9);
      P.twinkles(r, trunc(130 * w * yh / (S * S)), 0, 0, w, yh, [WHITE, [255, 236, 170], [210, 220, 255]], function (x, y) {
        return (x - cx) * (x - cx) + (y - cy) * (y - cy) > 4 * R * R;
      });
      var pl = planetPic(R, r), moon = ballPic(0.2 * R, [255, 224, 160]);
      var orbit = { cx: cx, cy: cy, orx: 2.75 * R, ory: 2.75 * R * 0.36, tilt: pl.tilt, spin: 1, rot0: 0.4, bob: 0.03 * R, bm: 1 };
      P.layer(moon, Object.assign({ half: 1 }, orbit));
      P.layer(glowPic(R * 2.6, [200, 160, 255], 0.35, 3), { cx: cx, cy: cy, pa: 0.4, pm: 1, bob: 0.03 * R, bm: 1 });
      P.layer(pl.pic, { cx: cx, cy: cy, bob: 0.03 * R, bm: 1 });
      P.layer(moon, Object.assign({ half: -1 }, orbit));
      P.layer(ballPic(0.12 * R, [200, 225, 255]), { cx: 0.16 * w, cy: 0.28 * yh, bob: 0.06 * R, bm: 2, ph: 1.3 });
    },
    "Moon and stars": function (P, r) {
      var w = P.w, yh = P.yh, S = P.S, M = 0.14 * min(w, yh * 1.4), cx = w / 2, cy = 0.36 * yh;
      P.skyBack([10, 12, 44], [46, 36, 108], 0.94, 0.9);
      P.twinkles(r, trunc(220 * w * yh / (S * S)), 0, 0, w, yh, [WHITE, WHITE, [255, 240, 190], [210, 225, 255]], function (x, y) {
        return (x - cx) * (x - cx) + (y - cy) * (y - cy) > 3 * M * M;
      }, 0.1);
      P.layer(glowPic(M * 3.2, [255, 248, 225], 0.5, 2.6), { cx: cx, cy: cy, pa: 0.4, pm: 2 });
      P.layer(moonPic(M), { cx: cx, cy: cy, bob: 0.04 * M, bm: 1 });
    },
    "Northern lights": function (P, r) {
      var w = P.w, yh = P.yh, S = P.S;
      P.skyBack([4, 10, 26], [18, 46, 64], 0.95, 0.92);
      P.twinkles(r, trunc(150 * w * yh / (S * S)), 0, 0, w, yh * 0.9, [WHITE, [210, 230, 255], [255, 240, 200]]);
      [[0.38, 0.09, [110, 255, 190], [200, 120, 255], 1, 2, 0.9], [0.5, 0.07, [100, 230, 255], [255, 140, 210], -1, 3, 0.6]].forEach(function (A) {
        var tile = NP(w, yh), p1 = r.uniform(0, TAU), p2 = r.uniform(0, TAU), p3 = r.uniform(0, TAU);
        paint(tile, 0, 0, w, yh, function (x, y) {
          var X = x / w, base = (A[0] + A[1] * sin(TAU * A[5] * X + p1) + 0.03 * sin(TAU * 7 * X + p2)) * yh;
          var up = (base - y) / (0.32 * yh);
          if (up < -0.06 || up > 1.4) return null;
          var rays = 0.5 + 0.5 * pow(sin(TAU * 41 * X + 3 * sin(TAU * 2 * X + p3)), 2);
          var I = (up < 0 ? smooth(1 + up / 0.06) : exp(-up * 2.2)) * rays * A[6], c = mix(A[2], A[3], smooth(up / 1.1));
          return [c[0], c[1], c[2], min(1, I)];
        });
        P.layer(tile, { scroll: A[4], x: 0, y: 0, pa: 0.3, pm: 2, ph: p1 });
      });
    },
    "Synth sun": function (P, r) {
      var w = P.w, h = P.h, yh = P.yh, R = min(0.22 * h, 0.30 * w), sx = w / 2, sy = yh - 0.545 * R;
      P.layer(glowPic(R * 1.9, [255, 80, 190], 0.5, 3), { cx: sx, cy: sy, pa: 0.35, pm: 2 });
      P.layer(sunPic(R, [255, 236, 110], [255, 60, 150], true), { cx: sx, cy: sy });
      P.twinkles(r, 14, 0, 0, w, yh * 0.8, [WHITE, [255, 236, 160]], null, 0.6);
    },
    "Rainbow": function (P, r) {
      var w = P.w, yh = P.yh, Ro = 0.42 * min(w, yh * 1.35), bw = 0.42 * Ro, cx = w / 2, cy = yh;
      var cols = [[255, 122, 160], [255, 170, 112], [255, 226, 112], [140, 226, 160], [120, 192, 255], [152, 150, 250], [204, 142, 250]];
      var rb = NP(w, yh + 2);
      paint(rb, cx - Ro - 2, cy - Ro - 2, cx + Ro + 2, cy + 2, function (x, y) {
        if (y > cy) return null;
        var d = sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)), k = (Ro - d) / bw;
        if (k < 0 || k > 1) return null;
        var f = k * 7, b = min(6, floor(f)), fr = f - b, col = cols[b];
        if (fr > 0.85 && b < 6) col = mix(col, cols[b + 1], smooth((fr - 0.85) / 0.15));
        col = mix(col, WHITE, 0.12 + 0.18 * pow(abs(fr - 0.5) * 2, 4));
        return [col[0], col[1], col[2], 0.9 * smooth(k * bw / 2) * smooth((1 - k) * bw / 2)];
      });
      P.layer(rb, { cx: w / 2, cy: (yh + 2) / 2, pa: 0.15, pm: 1 });
      P.twinkles(r, 20, 0, 0, w, yh, [WHITE, [255, 236, 160], [255, 200, 230], [200, 230, 255]], null, 0.55);
    }
  };

  var MID = {
    "Drifting clouds": function (P, r) {
      var cs = 0.11 * P.S;
      cloudStrip(P, r, 3, cs * 0.8, 0.4 * P.h, -1, 0);
      cloudStrip(P, r, 2, cs * 1.1, 0.24 * P.h, -2, 1);
    },
    "Rising balloons": function (P, r) {
      var w = P.w, h = P.h, S = P.S, bal = NP(w, h), acc = P.acc.length ? P.acc : DEF_ACC;
      for (var i = 0; i < 4; i++) {
        var bp = balloonPic(0.065 * S * r.uniform(0.8, 1.2), acc[i % acc.length], acc[(i + 2) % acc.length]), bx = (i + r.uniform(0.2, 0.8)) * w / 4, by = r.uniform(0.1, 0.9) * h;
        [by - h, by, by + h].forEach(function (yy) { drawPicT(bal, bp, [1, 0, 0, 1, bx - bp.w / 2, yy - bp.h / 2], 1); });
      }
      P.layer(bal, { vscroll: 1, x: 0, y: 0 });
    },
    "Cloud castle": function (P) {
      var w = P.w, h = P.h, S = P.S, isl = NP(Math.ceil(0.9 * S), Math.ceil(0.85 * S)), ic = isl.w / 2, cl = cloudPic(0.3 * S, true);
      drawPicT(isl, cl, [1, 0, 0, 1, ic - cl.w / 2, isl.h - cl.h], 1);
      stk(P, isl, "castle", ic, isl.h - cl.h - 0.02 * S, 0.17 * S, 0, 31);
      P.layer(isl, { cx: 0.5 * w, cy: 0.44 * h, bob: 0.015 * h, bm: 1 });
      [[0.16, 0.3], [0.84, 0.38]].forEach(function (q, i) { P.layer(cloudPic(0.09 * S, i === 0), { cx: q[0] * w, cy: q[1] * h, bob: 0.012 * h, bm: 2, ph: i * 2 }); });
    },
    "Flying unicorn": function (P) {
      var S = P.S, uni = NP(Math.ceil(0.3 * S), Math.ceil(0.3 * S));
      stk(P, uni, "unicorn", uni.w / 2, uni.h / 2, 0.08 * S, 0, 23);
      P.layer(stripOf(P, uni.h, [[uni, 0.5 * P.w, uni.h / 2]]), { scroll: -1, x: 0, y: 0.3 * P.h, bob: 0.02 * P.h, bm: 3 });
    },
    "Neon city": function (P, r) {            // a skyline standing on the horizon (its walls go down to the ground)
      var w = P.w, h = P.h, yh = P.yh, S = P.S, f = NP(w, h), blink = NP(w, h), x;
      [[0.3, [62, 30, 104], 0], [0.2, [26, 10, 52], 1]].forEach(function (L) {
        x = -r.uniform(0, 0.05) * w;
        while (x < w) {
          var bw = r.uniform(0.07, 0.15) * w, bh = r.uniform(0.35, 1) * L[0] * yh, top = yh - bh, x1 = x + bw, x0 = x;
          var neon = r.choice([[255, 100, 200], [110, 230, 255], [190, 130, 255]]), near = L[2];
          paint(f, x0, top, x1, h, function (px, py) {
            var e = min(px - x0, x1 - px, py - top);
            return near && e < 2.4 * P.sc ? [neon[0], neon[1], neon[2], 1] : [L[1][0], L[1][1], L[1][2], 1];
          });
          var ww = 0.012 * S, wh = 0.016 * S, gx = 0.026 * S, gy = 0.034 * S;
          for (var wy = top + gy * 0.8; wy < h - gy * 0.6; wy += gy) {
            for (var wx = x0 + gx * 0.6; wx < x1 - gx * 0.6; wx += gx) {
              var lit = r.random();
              if (lit > (near ? 0.45 : 0.25)) continue;
              var wc = r.choice([[255, 222, 120], [255, 150, 210], [130, 225, 255]]);
              (near && lit < 0.12 ? blink : f).draw(C.rrect(0, 0, ww / 2, wh / 2, ww * 0.2), wc, near ? 0.95 : 0.55, wx + ww / 2, wy + wh / 2, 1.0, 1.0, 0.0);
            }
          }
          if (near && r.random() < 0.35) {
            var ax = x0 + bw * 0.5;
            f.draw(C.capsule(0, 0, 0, -0.06 * S, 1.5 * P.sc), neon, 1.0, ax, top, 1.0, 1.0, 0.0);
            blink.draw(DOT, [255, 90, 120], 1.0, ax, top - 0.06 * S, 4.5 * P.sc, 1.0, 0.0);
            blink.draw(DOT, [255, 90, 120], 0.25, ax, top - 0.06 * S, 12 * P.sc, 1.0, 0.0);
          }
          x = x1 + r.uniform(0, 0.012) * w;
        }
      });
      P.layer(f, { cx: w / 2, cy: h / 2 });
      P.layer(blink, { cx: w / 2, cy: h / 2, pa: 1, pm: 3 });
    },
    "Rolling hills": function (P, r) {
      var w = P.w, h = P.h, S = P.S, yh = P.yh - 0.04 * h;
      var far = moundPic(P, yh - 0.04 * h, 0.1 * h, 2, [190, 200, 245], [170, 180, 235], 3 * P.sc, r.uniform(0, TAU));
      P.layer(far, { cx: w / 2, cy: yh - 0.04 * h + far.h / 2 });
      var mid = moundPic(P, yh + 0.06 * h, 0.09 * h, 1, [175, 230, 175], [140, 210, 160], 3.5 * P.sc, r.uniform(0, TAU));
      for (var i = 0; i < 4; i++) {
        var tx = (i + r.uniform(0.2, 0.8)) * w / 4, tp = treePic(0.05 * S * r.uniform(0.8, 1.2), r.choice([[120, 205, 130], [150, 220, 120], [110, 190, 150]]));
        wrapX(w, tx, function (xx) { drawPicT(mid, tp, [1, 0, 0, 1, xx - tp.w / 2, mid.ridge(tx) - (yh + 0.06 * h) - tp.h + 0.01 * h], 1); });
      }
      P.layer(mid, { scroll: 1, x: 0, y: yh + 0.06 * h });
    },
    "Swimming fish": function (P, r) {
      var w = P.w, h = P.h, S = P.S;
      function fishStrip(names, y, n, size, dir, seed) {
        var items = [];
        for (var j = 0; j < n; j++) {
          var fp = NP(Math.ceil(size * 3), Math.ceil(size * 3));
          stk(P, fp, names[j % names.length], fp.w / 2, fp.h / 2, size, 0, seed + j);
          items.push([fp, (j + r.uniform(0.2, 0.8)) * w / n, fp.h / 2]);
        }
        var p = stripOf(P, Math.ceil(size * 3), items, dir > 0);
        P.layer(p, { scroll: -dir, x: 0, y: y - p.h / 2, bob: 0.01 * h, bm: 2, ph: seed });
      }
      fishStrip(["fish", "koi"], 0.36 * h, 2, 0.07 * S, 1, 100);
      fishStrip(["fish", "whale"], 0.5 * h, 2, 0.065 * S, -1, 110);
      fishStrip(["fish"], 0.62 * h, 3, 0.05 * S, 2, 120);
      [[0.2, 0.44, 1], [0.8, 0.3, 2]].forEach(function (q, k) {
        var jp = NP(Math.ceil(0.25 * S), Math.ceil(0.28 * S));
        stk(P, jp, "jelly", jp.w / 2, jp.h / 2, 0.07 * S, 0, 130 + k);
        P.layer(jp, { cx: q[0] * w, cy: q[1] * h, bob: 0.04 * h, bm: q[2], sw: 0.08, sm: 2 * q[2], ph: k * 1.7 });
      });
    },
    "Butterflies": function (P, r) {
      var w = P.w, h = P.h, S = P.S;
      for (var i = 0; i < 3; i++) {
        var bf = NP(Math.ceil(0.16 * S), Math.ceil(0.16 * S));
        stk(P, bf, "butterfly", bf.w / 2, bf.h / 2, 0.045 * S, 0.2, 200 + i);
        P.layer(bf, { cx: (0.2 + 0.3 * i) * w, cy: (0.48 + 0.07 * (i % 2)) * h, orx: 0.09 * w, ory: 0.04 * h, spin: i % 2 ? -1 : 1, rot0: r.uniform(0, TAU), bob: 0.012 * h, bm: 3 });
      }
    }
  };

  var GND = {
    "Flower meadow": function (P, r) {
      var w = P.w, h = P.h, S = P.S, top = 0.84 * h;
      var hill = moundPic(P, top, 0.05 * h, 1, [170, 230, 160], [120, 200, 140], 4 * P.sc, r.uniform(0, TAU));
      P.layer(hill, { cx: w / 2, cy: top + hill.h / 2 });
      for (var i = 0; i < 5; i++) {
        var fx = (i + r.uniform(0.2, 0.8)) * w / 5, fp = flowerPic(0.05 * S * r.uniform(0.85, 1.2), null, P, 50 + i);
        P.layer(fp, { cx: fx, cy: hill.ridge(fx) + 0.01 * h, py: 0.97, sw: 0.12, sm: r.choice([1, 2]), ph: r.uniform(0, TAU) });
      }
    },
    "Candy hills": function (P, r) {
      var w = P.w, h = P.h, S = P.S, i;
      function stripes(c1, c2) { return function (lx, ly) { var c = floor((lx + ly) * 4 + 8) % 2 ? c1 : c2; return mix(mix(c, WHITE, 0.3), c, clamp((ly + 1) / 1.6, 0, 1)); }; }
      var far = moundPic(P, 0.72 * h, 0.12 * h, 2, [255, 200, 225], [240, 170, 210], 4 * P.sc, r.uniform(0, TAU));
      P.layer(far, { cx: w / 2, cy: 0.72 * h + far.h / 2 });
      var near = moundPic(P, 0.83 * h, 0.07 * h, 1, [200, 240, 220], [160, 220, 200], 4 * P.sc, r.uniform(0, TAU));
      for (i = 0; i < 4; i++) {
        var gx = (i + r.uniform(0.2, 0.8)) * w / 4, gy = near.ridge(gx) - 0.83 * h;
        if (i % 2) stk(P, near, "cupcake", gx, gy - 0.02 * S, 0.05 * S, 0, 60 + i);
        else kawaii(near, C.ellipse(0, 0, 1, 0.8), stripes(acc0(P, i), [255, 255, 255]), gx, gy + 0.01 * S, 0.035 * S);
      }
      P.layer(near, { cx: w / 2, cy: 0.83 * h + near.h / 2 });
      for (i = 0; i < 4; i++) {
        var lp = NP(Math.ceil(0.16 * S), Math.ceil(0.34 * S)), lx = (i + r.uniform(0.25, 0.75)) * w / 4;
        lp.draw(C.capsule(0, 0, 0, 0.2 * S, 0.012 * S), [255, 250, 245], 1, lp.w / 2, 0.13 * S, 1, 1, 0, 2);
        stk(P, lp, "lolly", lp.w / 2, 0.1 * S, 0.055 * S, 0, 70 + i);
        P.layer(lp, { cx: lx, cy: (i % 2 ? near.ridge(lx) : far.ridge(lx)) + 0.005 * h, py: 0.98, sw: 0.1, sm: r.choice([1, 2]), ph: r.uniform(0, TAU) });
      }
    },
    "Snow village": function (P, r) {
      var w = P.w, h = P.h, S = P.S, top = 0.78 * h;
      var snow = moundPic(P, top, 0.06 * h, 1, [250, 252, 255], [214, 226, 250], 3 * P.sc, r.uniform(0, TAU));
      var off = Math.ceil(0.2 * h), glow = NP(w, snow.h + off), ground = NP(w, snow.h + off);
      for (var i = 0; i < 5; i++) {
        var tx = (i + r.uniform(0.1, 0.9)) * w / 5;
        stk(P, ground, "tree", tx, snow.ridge(tx) - top + off - 0.075 * S, 0.075 * S * r.uniform(0.8, 1.15), 0, 40 + i);
      }
      drawPicT(ground, snow, [1, 0, 0, 1, 0, off], 1);
      var walls = [[255, 236, 220], [220, 236, 255], [255, 226, 236]], roofs = [[255, 130, 150], [130, 170, 230], [180, 140, 220]];
      [0.2, 0.5, 0.8].forEach(function (f, k) {
        var s = 0.085 * S * r.uniform(0.9, 1.1), hp = housePic(s, walls[k], roofs[k]), hg = housePic(s, null, null, true), x = f * w;
        var y = snow.ridge(x) - top + off - hp.h + 0.02 * h;
        drawPicT(ground, hp, [1, 0, 0, 1, x - hp.w / 2, y], 1);
        ground.draw(C.polygon([[-0.62, -0.32], [0.0, -0.92], [0.62, -0.32]], 0.12), WHITE, 1, x, y + 2.2 * s - 1.18 * s, s, 1, 0);
        drawPicT(glow, hg, [1, 0, 0, 1, x - hg.w / 2, y], 1);
      });
      stk(P, ground, "snowman", 0.36 * w, snow.ridge(0.36 * w) - top + off - 0.05 * S, 0.06 * S, 0, 55);
      P.layer(ground, { cx: w / 2, cy: top - off + ground.h / 2 });
      windowGlow(P, glow, { cx: w / 2, cy: top - off + glow.h / 2 });
      var pg = NP(Math.ceil(0.18 * S), Math.ceil(0.18 * S));
      stk(P, pg, "penguin", pg.w / 2, pg.h / 2, 0.052 * S, 0, 66);
      P.layer(pg, { cx: 0.66 * w, cy: snow.ridge(0.66 * w) + 0.015 * h, py: 0.85, sw: 0.14, sm: 4 });
    },
    "Seabed": function (P, r) {
      var w = P.w, h = P.h, S = P.S, top = 0.8 * h, i;
      for (i = 0; i < 6; i++) {
        var sh = r.uniform(0.12, 0.22) * h, sp = NP(Math.ceil(0.06 * S), Math.ceil(sh)), sc = sp.w / 2, col = r.choice([[120, 210, 150], [90, 190, 170], [150, 220, 120]]), t;
        for (t = 0; t < 1; t += 0.04) sp.draw(DOT, WHITE, 1, sc + 0.012 * S * sin(t * 9), sh * (1 - t), (0.014 - 0.007 * t) * S + 2 * P.sc, 1, 0);
        for (t = 0; t < 1; t += 0.04) sp.draw(DOT, mix(col, WHITE, 0.25 * t), 1, sc + 0.012 * S * sin(t * 9), sh * (1 - t), (0.014 - 0.007 * t) * S, 1, 0);
        P.layer(sp, { cx: (i + r.uniform(0.15, 0.85)) * w / 6, cy: top + 0.02 * h, py: 0.98, sw: 0.14, sm: r.choice([1, 2]), ph: r.uniform(0, TAU) });
      }
      var sand = moundPic(P, top, 0.05 * h, 1, [255, 236, 200], [240, 210, 170], 3 * P.sc, r.uniform(0, TAU));
      for (i = 0; i < 18; i++) { var px = r.uniform(0, w); dot(sand, px, sand.ridge(px) - top + r.uniform(0.02, 0.12) * h, r.uniform(2, 5) * S / 1080, [230, 196, 160], 0.8); }
      stk(P, sand, "castle", 0.5 * w, sand.ridge(0.5 * w) - top - 0.03 * S, 0.09 * S, 0, 140);
      [["shell", 0.18], ["starfish", 0.78], ["shell", 0.92], ["starfish", 0.33]].forEach(function (q, k) {
        stk(P, sand, q[0], q[1] * w, sand.ridge(q[1] * w) - top + 0.03 * h, 0.04 * S, r.uniform(-0.4, 0.4), 150 + k);
      });
      P.layer(sand, { cx: w / 2, cy: top + sand.h / 2 });
    },
    "Fairy garden": function (P, r) {
      var w = P.w, h = P.h, S = P.S, top = 0.78 * h, i;
      var grass = moundPic(P, top, 0.07 * h, 1, [180, 235, 170], [130, 205, 150], 3.5 * P.sc, r.uniform(0, TAU));
      var off = Math.ceil(0.25 * h), gr = NP(w, grass.h + off);
      [[0.22, 0.12], [0.62, 0.15], [0.9, 0.1]].forEach(function (q, k) {
        stk(P, gr, "mushroom", q[0] * w, grass.ridge(q[0] * w) - top + off - 0.8 * q[1] * S, q[1] * S, 0, 160 + k);
      });
      drawPicT(gr, grass, [1, 0, 0, 1, 0, off], 1);
      for (i = 0; i < 10; i++) {
        var fx = r.uniform(0, w);
        stk(P, gr, "flower", fx, grass.ridge(fx) - top + off + r.uniform(0.02, 0.15) * h, 0.026 * S * r.uniform(0.8, 1.2), 0, 170 + i);
      }
      stk(P, gr, "ladybug", 0.42 * w, grass.ridge(0.42 * w) - top + off + 0.04 * h, 0.032 * S, 0.3, 180);
      P.layer(gr, { cx: w / 2, cy: top - off + gr.h / 2 });
      for (i = 0; i < 5; i++) {
        var x = (i + r.uniform(0.2, 0.8)) * w / 5, fp = flowerPic(0.055 * S * r.uniform(0.85, 1.25), null, P, 190 + i);
        P.layer(fp, { cx: x, cy: grass.ridge(x) + 0.012 * h, py: 0.97, sw: 0.13, sm: r.choice([1, 2]), ph: r.uniform(0, TAU) });
      }
    },
    "Seaside": function (P, r) {
      var w = P.w, h = P.h, S = P.S, yh = P.yh;
      P.layer(gradPic([[120, 205, 240], [80, 160, 225], [60, 120, 200]]), stretch({ w: 8, h: 128 }, 0, yh, w, h));
      var hl = NP(w, Math.ceil(6 * P.sc));
      hline(hl, hl.h / 2, 2.5 * P.sc, WHITE, 0.8);
      P.layer(hl, { cx: w / 2, cy: yh });
      [[0.06, 1, 0.5], [0.15, -1, 0.75], [0.27, 2, 1]].forEach(function (q, k) {
        var wh = Math.ceil(0.03 * h), wv = NP(w, wh), n = 7 + 2 * k, s = (0.018 + 0.01 * k) * S;
        for (var j = 0; j < n; j++) {
          var x = (j + r.uniform(0.2, 0.8)) * w / n;
          wrapX(w, x, function (xx) {
            for (var t = 0; t <= 12; t++) { var a = PI + t / 12 * PI; dot(wv, xx + s * cos(a), wh / 2 + 0.5 * s * sin(a) + 0.3 * s, max(1.2, 0.09 * s), WHITE, q[2]); }
          });
        }
        P.layer(wv, { scroll: q[1], x: 0, y: yh + q[0] * (h - yh), bob: 0.004 * h, bm: 2, ph: k });
      });
      var boat = NP(Math.ceil(0.22 * S), Math.ceil(0.26 * S)), bc = boat.w / 2, bs = 0.09 * S;
      kawaii(boat, C.polygon([[-1.0, 0.0], [1.0, 0.0], [0.7, 0.42], [-0.7, 0.42]], 0.1), [255, 150, 160], bc, 0.2 * S, bs);
      kawaii(boat, C.polygon([[0.05, -0.05], [0.05, -1.5], [0.85, -0.12]], 0.06), [255, 255, 250], bc, 0.2 * S, bs);
      kawaii(boat, C.polygon([[-0.05, -0.05], [-0.05, -1.2], [-0.6, -0.12]], 0.06), [255, 226, 140], bc, 0.2 * S, bs);
      face(boat, bc, 0.2 * S + 0.18 * bs, 0.25 * bs, true);
      P.layer(stripOf(P, boat.h, [[boat, 0.6 * w, boat.h / 2]]), { scroll: -1, x: 0, y: yh + 0.08 * (h - yh) - boat.h * 0.55, bob: 0.008 * h, bm: 3 });
      var lh = NP(Math.ceil(0.24 * S), Math.ceil(0.62 * S)), lc = lh.w / 2, lb = lh.h - 0.02 * S, ls = 0.05 * S;
      kawaii(lh, C.ellipse(0, 0, 2.2, 0.8), [170, 160, 190], lc, lb, ls);
      kawaii(lh, C.polygon([[-0.7, 0.0], [0.7, 0.0], [0.45, -6.0], [-0.45, -6.0]], 0.1), function (lx, ly) { return floor(-ly) % 2 ? [255, 110, 130] : [255, 250, 245]; }, lc, lb - 0.4 * ls, ls);
      kawaii(lh, C.rrect(0, 0, 0.62, 0.45, 0.1), [255, 236, 170], lc, lb - 6.7 * ls, ls);
      kawaii(lh, C.polygon([[-0.8, 0.0], [0.8, 0.0], [0.0, -0.8]], 0.1), [255, 110, 130], lc, lb - 7.1 * ls, ls);
      var lx = 0.86 * w, ly = yh + 0.12 * (h - yh);
      P.layer(lh, { cx: lx, cy: ly - lh.h / 2 + 0.02 * S });
      var R = 0.9 * S, beam = NP(Math.ceil(2 * R), Math.ceil(0.4 * R)), bcx = beam.w / 2, bcy = beam.h / 2;
      paint(beam, 0, 0, beam.w, beam.h, function (x, y) {
        var dx = abs(x - bcx), dy = abs(y - bcy), wdt = 0.012 * R + dx * 0.13;
        if (dy > wdt) return null;
        return [255, 246, 200, 0.5 * (1 - dy / wdt) * exp(-dx / (0.6 * R))];
      });
      var night = P.dayNight ? Object.assign({ pw: 2 }, NIGHT) : { a: 0.55 };
      P.glows.push([beam, Object.assign({ cx: lx, cy: ly - 6.7 * ls, spin: 2 }, night)]);
      P.glows.push([glowPic(0.05 * S, [255, 240, 180], 0.9, 2), Object.assign({ cx: lx, cy: ly - 6.7 * ls }, P.dayNight ? Object.assign({ pw: 1.5 }, NIGHT) : { pa: 0.4, pm: 4 })]);
    },
    "Hills with a house": function (P, r) {
      var w = P.w, h = P.h, S = P.S, top = 0.8 * h;
      var near = moundPic(P, top, 0.06 * h, 1, [150, 215, 150], [110, 185, 135], 4 * P.sc, r.uniform(0, TAU));
      var hx = 0.3 * w, hp = housePic(0.08 * S, [255, 236, 220], [255, 140, 160]), hg = housePic(0.08 * S, null, null, true);
      var hy = near.ridge(hx) - top - hp.h + 0.012 * h, off = Math.ceil(hp.h), land = NP(w, near.h + off), glow = NP(w, near.h + off);
      drawPicT(land, near, [1, 0, 0, 1, 0, off], 1);
      wrapX(w, hx, function (xx) { drawPicT(land, hp, [1, 0, 0, 1, xx - hp.w / 2, hy + off], 1); drawPicT(glow, hg, [1, 0, 0, 1, xx - hg.w / 2, hy + off], 1); });
      for (var i = 0; i < 3; i++) {
        var fx = (i + 0.5) * w / 3 + 0.1 * w, fl = NP(Math.ceil(0.06 * S), Math.ceil(0.06 * S));
        stk(P, fl, "flower", fl.w / 2, fl.h / 2, 0.022 * S, 0, 80 + i);
        wrapX(w, fx, function (xx) { drawPicT(land, fl, [1, 0, 0, 1, xx - fl.w / 2, near.ridge(fx) - top - fl.h / 2 + 0.01 * h + off], 1); });
      }
      P.layer(land, { scroll: 2, x: 0, y: top - off });
      windowGlow(P, glow, { scroll: 2, x: 0, y: top - off });
    },
    "Neon grid": function (P) { P.floor([96, 22, 128], [12, 4, 44], [255, 70, 205], [255, 110, 220]); }
  };

  var FX = {
    "Falling snow": function (P, r) {
      var w = P.w, h = P.h, S = P.S;
      [[0.35, 1, 1.0, 140], [0.55, 2, 1.7, 60]].forEach(function (q) {
        var sn = NP(w, Math.ceil(q[0] * h * 2));
        for (var j = 0; j < q[3] * w * sn.h / (S * S); j++) {
          var x = r.uniform(0, w), y = r.uniform(0, sn.h), s = q[2] * r.uniform(1.5, 3.2) * S / 1080;
          wrapX(w, x, function (xx) { dot(sn, xx, y, s, WHITE, 0.9); });
        }
        P.layer(sn, { vscroll: -q[1], x: 0, y: 0 });
      });
    },
    "Sprinkles": function (P, r) {
      var w = P.w, h = P.h, S = P.S, sp = NP(w, Math.ceil(0.5 * h)), cols = [[255, 120, 160], [120, 200, 255], [255, 214, 102], [150, 225, 170], [200, 160, 255], WHITE];
      for (var i = 0; i < trunc(90 * w * sp.h / (S * S)); i++) {
        var x = r.uniform(0, w), y = r.uniform(0, sp.h), a = r.uniform(0, PI), l = r.uniform(5, 9) * S / 1080, c = r.choice(cols);
        wrapX(w, x, function (xx) { sp.draw(C.capsule(-l, 0, l, 0, 2.2 * S / 1080), c, 1, xx, y, 1, cos(a), sin(a)); });
      }
      P.layer(sp, { vscroll: -1, x: 0, y: 0 });
    },
    "Fireflies": function (P, r) {
      var w = P.w, h = P.h, S = P.S;
      for (var k = 0; k < 3; k++) {           // three groups that glow up one after another
        var ff = NP(w, h);
        for (var i = 0; i < trunc(9 * w * h / (S * S)); i++) {
          var x = r.uniform(0, w), y = r.uniform(0.3, 0.97) * h, s = r.uniform(2.5, 4.5) * S / 1080, c = r.choice([[255, 240, 150], [255, 220, 120], [210, 255, 170]]);
          dot(ff, x, y, s * 4, c, 0.18); dot(ff, x, y, s * 2, c, 0.35); dot(ff, x, y, s, [255, 255, 230], 1);
        }
        P.layer(ff, { cx: w / 2, cy: h / 2, pa: 1, pm: 2, ph: k * TAU / 3, pw: 1.4, bob: 0.008 * h, bm: 1 });
      }
    },
    "Rising bubbles": function (P, r) {
      var w = P.w, h = P.h, S = P.S, bub = NP(w, Math.ceil(0.9 * h));
      for (var i = 0; i < trunc(30 * w * bub.h / (S * S)); i++) {
        var bx = r.uniform(0, w), by = r.uniform(0, bub.h), bs = r.uniform(4, 11) * S / 1080;
        wrapX(w, bx, function (xx) {
          bub.draw(C.ring(0, 0, 1, 0.82), WHITE, 0.6, xx, by, bs, 1, 0);
          dot(bub, xx - 0.3 * bs, by - 0.3 * bs, 0.25 * bs, WHITE, 0.9);
        });
      }
      P.layer(bub, { vscroll: 1, x: 0, y: 0 });
    },
    "Twinkling stars": function (P, r) {
      P.twinkles(r, trunc(120 * P.w * P.yh / (P.S * P.S)), 0, 0, P.w, P.yh, [WHITE, WHITE, [255, 240, 190], [210, 225, 255]], null, 0.12);
    },
    "Light rays": function (P, r) {
      var w = P.w, h = P.h, rays = NP(w, Math.ceil(0.8 * h));
      for (var i = 0; i < 4; i++) {
        var x0 = r.uniform(0.05, 0.95) * w, wd = r.uniform(0.05, 0.1) * w;
        paint(rays, 0, 0, w, rays.h, (function (x0, wd) { return function (x, y) {
          var cx = x0 + 0.35 * y, d = abs(x - cx) / (wd * (1 + y / rays.h));
          return d > 1 ? null : [255, 255, 255, 0.16 * (1 - d) * (1 - y / rays.h)];
        }; })(x0, wd));
      }
      P.layer(rays, { cx: w / 2, cy: rays.h / 2, pa: 0.6, pm: 2, pw: 1.5 });
    },
    "Falling petals": function (P, r) {
      var w = P.w, h = P.h, S = P.S, pt = NP(w, h);
      for (var i = 0; i < trunc(14 * w * h / (S * S)); i++) {
        var x = r.uniform(0, w), y = r.uniform(0, h), s = r.uniform(0.012, 0.02) * S, a = r.uniform(-1, 1);
        wrapX(w, x, function (xx) { stk(P, pt, "blossom", xx, y, s, a, 300 + i); });
      }
      P.layer(pt, { vscroll: -1, x: 0, y: 0, sw: 0 });
    }
  };

  BUILD["My own mix"] = function (P) {
    var cfg = P.cfg, seed = cfg.seed || 1;
    function part(list, key) { var v = cfg[key]; return list.indexOf(v) >= 0 ? v : MIX_DEF[key]; }
    function run(table, list, key, zone) {
      var name = part(list, key);
      if (table[name]) table[name](P, new PyRandom(seed * 389 + 61 + 1000 * zone + list.indexOf(name)));
    }
    P.glows = [];
    P.skyTo = P.h;                            // (a sky part's own sky reaches the bottom: the ground lies over it)
    run(SKY, C.SCENE_SKY, "scene_sky", 1);
    run(MID, C.SCENE_MID, "scene_mid", 2);
    run(GND, C.SCENE_GND, "scene_gnd", 3);
    if (P.dayNight) nightTint(P, 0.5 * P.h);   // (with Day to night the land gets darker at night; lit windows glow)
    P.glows.forEach(function (g) { P.layer(g[0], g[1]); });
    run(FX, C.SCENE_FX, "scene_fx", 4);
  };

  function build(w, h, cfg) {
    var fn = BUILD[C.sceneName(cfg.scene)];
    if (!fn) return null;
    var P = new Parts(w, h, cfg);
    fn(P, new PyRandom(cfg.seed * 389 + 61));
    if (P.mode === 2 && !P.back) P.skyBack();   // (at night every scene gets a sky in your colours)
    return P;
  }

  // ---------------------------------------------------------------- the moving parts at time u (0 to 1 = one loop)
  function layerAlpha(L, u) {                 // pulse: pa = how deep, pm = times a loop, pw above 1 = shorter, sharper peaks
    var q = 0.5 + 0.5 * sin(TAU * L.pm * u + L.ph);
    if (L.pw && L.pw !== 1) q = pow(q, L.pw);
    return L.a * (1 - L.pa * (1 - q));
  }
  function starAlpha(s, u) { return s.a * (0.45 + 0.55 * (0.5 + 0.5 * sin(TAU * s.m * u + s.ph))); }
  C.sceneAlpha = layerAlpha; C.sceneStarAlpha = starAlpha;
  // where a sky picture goes: [a, b, c, d, e, f] like canvas setTransform (picture pixels -> picture), or null (hidden)
  function layerMatrix(L, u, pw, ph) {
    var by = L.bob ? L.bob * sin(TAU * L.bm * u + L.ph) : 0;
    if (L.orx) {
      var th = L.rot0 + TAU * L.spin * u, s = sin(th);
      if ((L.half > 0 && s >= 0) || (L.half < 0 && s < 0)) return null;
      var ex = L.orx * cos(th), ey = L.ory * s, ct = cos(L.tilt), st = sin(L.tilt);
      return [1, 0, 0, 1, L.cx + ex * ct - ey * st - pw / 2, L.cy + by + ex * st + ey * ct - ph / 2];
    }
    var a = L.tilt, b = L.rot0 + TAU * L.spin * u + (L.sw ? L.sw * sin(TAU * L.sm * u + L.ph) : 0), ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
    var py = L.py === undefined ? 0.5 : L.py;  // (where it turns: 0.5 = its middle, 1 = its bottom, like a plant swaying)
    // translate(cx, cy) rotate(tilt) scale(sx, sy) rotate(b + sway) translate(-pw / 2, -ph * py)
    var m11 = L.sx * cb, m12 = -L.sx * sb, m21 = L.sy * sb, m22 = L.sy * cb;   // scale * rotate(b)
    var A = ca * m11 - sa * m21, B = sa * m11 + ca * m21, Cc = ca * m12 - sa * m22, D = sa * m12 + ca * m22;
    return [A, B, Cc, D, L.cx - (A * pw / 2 + Cc * ph * py), L.cy + by - (B * pw / 2 + D * ph * py)];
  }
  C.sceneMatrix = layerMatrix;
  // a strip that repeats across (scroll) or down (vscroll): where its copies go at u ([[x, y], ...]) and the rows it may
  // cover (clip: [top, bottom], or null). lw / lh: the strip's size; W / H: the scene's.
  function sceneTiles(L, u, W, H, lw, lh) {
    var by = L.bob ? L.bob * sin(TAU * L.bm * u + L.ph) : 0, out = [], x, y;
    if (L.scroll) {
      x = L.x - frac(L.scroll * u) * lw;
      while (x > 0) x -= lw;
      for (; x < W; x += lw) out.push([x, L.y + by]);
      return { at: out, clip: null };
    }
    var top = L.y, bot = L.span ? L.y + L.span : H;
    y = L.y - frac(L.vscroll * u) * lh;
    while (y > top) y -= lh;
    for (; y < bot; y += lh) out.push([L.x, y + by]);
    return { at: out, clip: [top, bot] };
  }
  C.sceneTiles = sceneTiles;
  function drawPicT(dst, src, M, a, clip) {  // a see-through picture into another, moved by M, smoothly (bilinear)
    var det = M[0] * M[3] - M[1] * M[2];
    if (!det || a <= 0.003) return;
    var i0 = M[3] / det, i1 = -M[1] / det, i2 = -M[2] / det, i3 = M[0] / det, sw = src.w, sh = src.h, sb = src.buf, sA = src.alpha;
    var xs = [0, sw, 0, sw], ys = [0, 0, sh, sh], x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (var k = 0; k < 4; k++) {
      var X = M[0] * xs[k] + M[2] * ys[k] + M[4], Y = M[1] * xs[k] + M[3] * ys[k] + M[5];
      x0 = min(x0, X); x1 = max(x1, X); y0 = min(y0, Y); y1 = max(y1, Y);
    }
    x0 = max(0, floor(x0)); y0 = max(0, floor(y0)); x1 = min(dst.w, Math.ceil(x1)); y1 = min(dst.h, Math.ceil(y1));
    if (clip) { y0 = max(y0, floor(clip[0])); y1 = min(y1, Math.ceil(clip[1])); }
    var db = dst.buf, dA = dst.alpha, dw = dst.w;
    for (var y = y0; y < y1; y++) {
      for (var x = x0; x < x1; x++) {
        var dx = x + 0.5 - M[4], dy = y + 0.5 - M[5], u = i0 * dx + i2 * dy - 0.5, v = i1 * dx + i3 * dy - 0.5;
        if (u < -0.5 || v < -0.5 || u > sw - 0.5 || v > sh - 0.5) continue;   // (its edge pixels reach its edge, like a canvas)
        var ux = floor(u), vy = floor(v), fx = u - ux, fy = v - vy, r = 0, g = 0, b = 0, al = 0;
        for (var q = 0; q < 4; q++) {
          var px = min(sw - 1, max(0, ux + (q & 1))), py = min(sh - 1, max(0, vy + (q >> 1)));
          var wt = ((q & 1) ? fx : 1 - fx) * ((q >> 1) ? fy : 1 - fy), p = py * sw + px, pa = sA[p];
          if (!pa) continue;
          r += sb[3 * p] * wt; g += sb[3 * p + 1] * wt; b += sb[3 * p + 2] * wt; al += pa * wt;
        }
        if (al <= 0.5) continue;
        var A = al / 255 * a, o = y * dw + x, i = 3 * o;   // (the source is pre-multiplied: colour = buf / alpha)
        db[i] = trunc(db[i] * (1 - A) + r * a + 0.5); db[i + 1] = trunc(db[i + 1] * (1 - A) + g * a + 0.5); db[i + 2] = trunc(db[i + 2] * (1 - A) + b * a + 0.5);
        if (dA) dA[o] = trunc(dA[o] + (255 - dA[o]) * A + 0.5);
      }
    }
  }
  function drawSky(pic, L, u) {
    var a = layerAlpha(L, u);
    if (L.scroll || L.vscroll) {
      var T = sceneTiles(L, u, pic.w, pic.h, L.pic.w, L.pic.h);
      T.at.forEach(function (q) { drawPicT(pic, L.pic, [1, 0, 0, 1, q[0], q[1]], a, T.clip); });
      return;
    }
    var M = layerMatrix(L, u, L.pic.w, L.pic.h);
    if (M) drawPicT(pic, L.pic, M, a);
  }
  function gridLines(P, u, line) {           // line(y, thickness, alpha) for every rolling line of the floor
    var G = P.grid, mm = frac(G.m * u);
    for (var n = 0; n < G.n; n++) {
      var t = pow((n + mm) / G.n, G.p);
      if (t <= 0.0015) continue;
      line(G.yh + t * (G.y1 - G.yh), G.th0 + (G.th1 - G.th0) * t, G.a * (0.35 + 0.55 * t));
    }
  }

  // ---------------------------------------------------------------- the still picture: the scene at the start of the loop
  C.drawScene = function (pic, cfg) {
    var P = build(pic.w, pic.h, cfg);
    if (!P) return;
    pic.track = false;
    if (P.back) drawPicT(pic, P.back, [1, 0, 0, 1, 0, 0], 1);
    P.stars.forEach(function (s) {
      var a = starAlpha(s, 0);
      if (s.sp) { pic.draw(SPARK, mix(s.c, [120, 80, 150], 0.3), a * 0.3, s.x, s.y, s.r * 1.35, 1.0, 0.0); pic.draw(SPARK, s.c, a, s.x, s.y, s.r, 1.0, 0.0); }
      else { dot(pic, s.x, s.y, s.r * 2.4, s.c, a * 0.2); dot(pic, s.x, s.y, s.r, s.c, a); }
    });
    P.sky.forEach(function (L) { if (!L.top) drawSky(pic, L, 0); });
    if (P.front) drawPicT(pic, P.front, [1, 0, 0, 1, 0, 0], 1);
    P.sky.forEach(function (L) { if (L.top) drawSky(pic, L, 0); });
    if (P.grid) gridLines(P, 0, function (y, th, a) { hline(pic, y, th * 3, P.grid.col, a * 0.16); hline(pic, y, th, P.grid.col, a); });
  };

  // ---------------------------------------------------------------- the live wallpaper's scene (for live.js and the app)
  C.sceneLive = function (cfg) {
    var P = build(cfg.w, cfg.h, cfg);
    if (!P) return null;
    function full(p) { return p ? { w: p.w, h: p.h, data: p.imageData() } : null; }
    return {
      back: P.back ? C.cropLayer(P.back) : null, front: P.front ? C.cropLayer(P.front) : null,
      sky: P.sky.map(function (L) {
        var o = full(L.pic);
        ["cx", "cy", "tilt", "sx", "sy", "spin", "rot0", "a", "pa", "pm", "ph", "scroll", "x", "y", "bob", "bm", "orx", "ory", "half", "top",
         "pw", "sw", "sm", "py", "vscroll", "span"].forEach(function (k) { o[k] = L[k]; });
        return o;
      }),
      stars: P.stars, grid: P.grid
    };
  };
})(CW);
