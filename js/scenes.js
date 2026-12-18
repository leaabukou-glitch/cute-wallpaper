/* scenes.js - big synthwave scenes behind the stickers, and they move in the live wallpaper: a glowing neon grid floor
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
  C.SCENES = ["Off", "Synth sun", "Red galaxy", "Neon city", "Ringed planet", "Moon and stars", "Northern lights", "Pastel rainbow"];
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
    this.w = w; this.h = h; this.S = min(w, h); this.sc = sqrt(w * h) / 1440;
    this.yh = trunc(h * 0.64);                // the horizon (where the synthwave sun's horizon is)
    this.back = null; this.front = null; this.sky = []; this.stars = []; this.grid = null;
    this.mode = max(0, C.SCENE_COLOURS.indexOf(cfg && cfg.scene_cols));   // 1: your gradient, 2: your colours at night
    this.cols = cfg && cfg.colours && cfg.colours.length === 3 ? cfg.colours : null;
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
              bob: 0, bm: 1, orx: 0, ory: 0, half: 0, top: false };
    for (var k in o) L[k] = o[k];
    this.sky.push(L);
    return L;
  };
  Parts.prototype.skyBack = function (top, bot, aTop, aBot) {   // a night sky over the whole picture down to the horizon
    if (this.mode === 1) return;               // (your gradient and its waves are the sky)
    var yh = this.yh, b = this.back = NP(this.w, yh + 2), cs = this.cols, night = [12, 6, 30], mode = this.mode;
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
  function build(w, h, cfg) {
    var fn = BUILD[C.sceneName(cfg.scene)];
    if (!fn) return null;
    var P = new Parts(w, h, cfg);
    fn(P, new PyRandom(cfg.seed * 389 + 61));
    if (P.mode === 2 && !P.back) P.skyBack();   // (at night every scene gets a sky in your colours)
    return P;
  }

  // ---------------------------------------------------------------- the moving parts at time u (0 to 1 = one loop)
  function layerAlpha(L, u) { return L.a * (1 - L.pa * (0.5 - 0.5 * sin(TAU * L.pm * u + L.ph))); }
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
    var a = L.tilt, b = L.rot0 + TAU * L.spin * u, ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
    // translate(cx, cy) rotate(tilt) scale(sx, sy) rotate(b) translate(-pw / 2, -ph / 2)
    var m11 = L.sx * cb, m12 = -L.sx * sb, m21 = L.sy * sb, m22 = L.sy * cb;   // scale * rotate(b)
    var A = ca * m11 - sa * m21, B = sa * m11 + ca * m21, Cc = ca * m12 - sa * m22, D = sa * m12 + ca * m22;
    return [A, B, Cc, D, L.cx - (A * pw + Cc * ph) / 2, L.cy + by - (B * pw + D * ph) / 2];
  }
  C.sceneMatrix = layerMatrix;
  function drawPicT(dst, src, M, a) {        // a see-through picture into another, moved by M, smoothly (bilinear)
    var det = M[0] * M[3] - M[1] * M[2];
    if (!det || a <= 0.003) return;
    var i0 = M[3] / det, i1 = -M[1] / det, i2 = -M[2] / det, i3 = M[0] / det, sw = src.w, sh = src.h, sb = src.buf, sA = src.alpha;
    var xs = [0, sw, 0, sw], ys = [0, 0, sh, sh], x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (var k = 0; k < 4; k++) {
      var X = M[0] * xs[k] + M[2] * ys[k] + M[4], Y = M[1] * xs[k] + M[3] * ys[k] + M[5];
      x0 = min(x0, X); x1 = max(x1, X); y0 = min(y0, Y); y1 = max(y1, Y);
    }
    x0 = max(0, floor(x0)); y0 = max(0, floor(y0)); x1 = min(dst.w, Math.ceil(x1)); y1 = min(dst.h, Math.ceil(y1));
    var db = dst.buf, dA = dst.alpha, dw = dst.w;
    for (var y = y0; y < y1; y++) {
      for (var x = x0; x < x1; x++) {
        var dx = x + 0.5 - M[4], dy = y + 0.5 - M[5], u = i0 * dx + i2 * dy - 0.5, v = i1 * dx + i3 * dy - 0.5;
        if (u < -1 || v < -1 || u >= sw || v >= sh) continue;
        var ux = floor(u), vy = floor(v), fx = u - ux, fy = v - vy, r = 0, g = 0, b = 0, al = 0;
        for (var q = 0; q < 4; q++) {
          var px = ux + (q & 1), py = vy + (q >> 1);
          if (px < 0 || py < 0 || px >= sw || py >= sh) continue;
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
    if (L.scroll) {
      var off = frac(L.scroll * u) * L.pic.w, by = L.bob ? L.bob * sin(TAU * L.bm * u + L.ph) : 0;
      drawPicT(pic, L.pic, [1, 0, 0, 1, L.x - off, L.y + by], a);
      drawPicT(pic, L.pic, [1, 0, 0, 1, L.x - off + L.pic.w, L.y + by], a);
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
        ["cx", "cy", "tilt", "sx", "sy", "spin", "rot0", "a", "pa", "pm", "ph", "scroll", "x", "y", "bob", "bm", "orx", "ory", "half", "top"].forEach(function (k) { o[k] = L[k]; });
        return o;
      }),
      stars: P.stars, grid: P.grid
    };
  };
})(CW);
