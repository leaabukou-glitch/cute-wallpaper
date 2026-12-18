/* scenes.js - big scenes behind the stickers, like the synthwave sun: a red galaxy, a ringed planet, the moon over the
   sea, a rainbow in the clouds, northern lights over snowy hills and a neon city. They are drawn after the waves and
   before the stickers (in the live wallpaper: into the layer under the stickers). Everything is measured on the
   picture itself, so a small preview and the full size picture look alike; the same picture number gives the same
   stars and windows. They can be mixed with the synthwave sun (it is drawn over them). */
"use strict";
(function (C) {
  var PI = Math.PI, TAU = 2 * PI, sin = Math.sin, cos = Math.cos, exp = Math.exp, sqrt = Math.sqrt, abs = Math.abs;
  var pow = Math.pow, min = Math.min, max = Math.max, trunc = Math.trunc, floor = Math.floor, log = Math.log, atan2 = Math.atan2;
  var mix = C.mix, circle = C.circle, ellipse = C.ellipse, PyRandom = C.PyRandom;
  var SPARK = C.star(0, 0, 1.0, 4, 0.26, 0.0), DOT = circle(0, 0, 1.0), WHITE = [255, 255, 255], INK = [70, 40, 80];
  C.SCENES = ["Off", "Red galaxy", "Ringed planet", "Moon over the sea", "Rainbow and clouds", "Northern lights", "Neon city"];

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function smooth(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function over(c, a, d, b) {                 // colour d (alpha b) laid over colour c (alpha a) -> [r, g, b, alpha]
    var o = b + a * (1 - b);
    if (o <= 0) return [0, 0, 0, 0];
    var k = b / o;
    return [c[0] + (d[0] - c[0]) * k, c[1] + (d[1] - c[1]) * k, c[2] + (d[2] - c[2]) * k, o];
  }
  // every pixel of a box: fn(x, y) -> [r, g, b, a] (a from 0 to 1) or null; blended like the shapes are
  function paint(pic, x0, y0, x1, y1, fn) {
    var w = pic.w, buf = pic.buf, AL = pic.alpha;
    x0 = max(0, floor(x0)); y0 = max(0, floor(y0)); x1 = min(w, Math.ceil(x1)); y1 = min(pic.h, Math.ceil(y1));
    for (var y = y0; y < y1; y++) {
      for (var x = x0; x < x1; x++) {
        var c = fn(x + 0.5, y + 0.5);
        if (!c || c[3] <= 0.003) continue;
        var a = c[3] > 1 ? 1 : c[3], p = y * w + x, i = p * 3;
        buf[i] = trunc(buf[i] + (c[0] - buf[i]) * a + 0.5);
        buf[i + 1] = trunc(buf[i + 1] + (c[1] - buf[i + 1]) * a + 0.5);
        buf[i + 2] = trunc(buf[i + 2] + (c[2] - buf[i + 2]) * a + 0.5);
        if (AL) AL[p] = trunc(AL[p] + (255 - AL[p]) * a + 0.5);
      }
    }
  }
  function dot(pic, x, y, r, col, a) { pic.draw(DOT, col, a, x, y, r, 1.0, 0.0); }
  function sparkle(pic, x, y, r, col, a) {
    pic.draw(SPARK, mix(col, [120, 80, 150], 0.3), a * 0.3, x, y, r * 1.35, 1.0, 0.0);
    pic.draw(SPARK, col, a, x, y, r, 1.0, 0.0);
  }
  function stars(pic, r, n, x0, y0, x1, y1, S, cols, keep) {   // a sprinkle of little stars and a few sparkles
    for (var i = 0; i < n; i++) {
      var x = r.uniform(x0, x1), y = r.uniform(y0, y1), big = r.random() < 0.08, col = r.choice(cols), s = r.uniform(0.7, 1.9) * S / 1080;
      if (keep && !keep(x, y)) continue;
      if (big) sparkle(pic, x, y, s * r.uniform(5, 9), col, 0.95);
      else { dot(pic, x, y, s * 2.4, col, 0.18); dot(pic, x, y, s, col, r.uniform(0.6, 1.0)); }
    }
  }
  function face(pic, x, y, s, happy) {        // a cute face: eyes (closed and happy, or round), a smile and pink cheeks
    if (happy) {
      [-1, 1].forEach(function (k) {
        for (var t = 0; t <= 8; t++) {
          var a = PI + t / 8 * PI;
          dot(pic, x + k * 0.32 * s + 0.12 * s * cos(a), y + 0.12 * s * sin(a) + 0.04 * s, 0.035 * s, INK, 1.0);
        }
      });
    } else {
      [-1, 1].forEach(function (k) {
        pic.draw(ellipse(0, 0, 0.075, 0.095), INK, 1.0, x + k * 0.3 * s, y, s, 1.0, 0.0);
        dot(pic, x + k * 0.3 * s + 0.025 * s, y - 0.035 * s, 0.03 * s, WHITE, 0.95);
      });
    }
    for (var t = 0; t <= 10; t++) { var a = 0.15 * PI + t / 10 * 0.7 * PI; dot(pic, x + 0.1 * s * cos(a), y + 0.1 * s + 0.1 * s * sin(a), 0.03 * s, INK, 1.0); }
    [-1, 1].forEach(function (k) { pic.draw(ellipse(0, 0, 0.13, 0.075), [255, 130, 160], 0.5, x + k * 0.52 * s, y + 0.16 * s, s, 1.0, 0.0); });
  }

  // ---------------------------------------------------------------- a red galaxy in a window of deep space
  function galaxy(pic, r) {
    var w = pic.w, h = pic.h, S = min(w, h), cx = 0.5 * w, cy = h > w ? 0.36 * h : 0.45 * h, R = 0.6 * S, W = 1.3 * R;
    var rot = -0.38, cr = cos(rot), sr = sin(rot), q = 0.48, ph = r.uniform(0, TAU);
    var deep = [30, 4, 26], neb = [190, 26, 78], core = [255, 244, 228], arm = [255, 70, 112], arm2 = [255, 168, 170], dust = [150, 18, 64];
    paint(pic, cx - W, cy - W, cx + W, cy + W, function (x, y) {
      var dx = x - cx, dy = y - cy, rw = sqrt(dx * dx + dy * dy) / W;
      if (rw > 1) return null;
      var an = atan2(dy, dx), wob = 0.06 * sin(5 * an + ph) + 0.04 * sin(9 * an - 2 * ph);
      var ba = 0.92 * (1 - smooth((rw - 0.55 - wob) / 0.33));       // deep space, with a glowing red cloud at its edge
      var bc = mix(deep, neb, 0.7 * smooth((rw - 0.38 - wob) / 0.3) * (1 - smooth((rw - 0.8 - wob) / 0.14)));
      var u = (dx * cr + dy * sr) / R, v = (dy * cr - dx * sr) / (R * q), rr = sqrt(u * u + v * v), th = atan2(v, u);
      var sp = th - 2.4 * log(rr + 0.015) + ph;
      var a1 = pow(0.5 + 0.5 * cos(2 * sp), 3), lane = pow(0.5 + 0.5 * cos(2 * sp + 0.9), 14);
      var clump = 0.7 + 0.3 * sin(17 * u + 5 * v + ph) * sin(11 * v - 13 * u + 2 * ph);
      var cd = exp(-rr * rr / 0.012) + 0.6 * exp(-rr / 0.1);
      var arms = a1 * exp(-rr / 0.62) * smooth(rr / 0.05) * clump * (1 - smooth((rr - 0.95) / 0.3));
      var halo = 0.45 * exp(-rr / 0.5);
      var L = 1.3 * cd + 1.25 * arms + halo - 0.55 * lane * arms;
      if (L <= 0.004) return [bc[0], bc[1], bc[2], ba];
      var col = mix(mix(dust, arm, smooth(arms * 1.8)), arm2, smooth((arms - 0.4) * 2.2));
      col = mix(col, core, smooth((cd - 0.12) / 0.6));
      return over(bc, ba, col, clamp(L, 0, 1));
    });
    var keep = function (x, y) { return (x - cx) * (x - cx) + (y - cy) * (y - cy) < 0.85 * W * W; };
    stars(pic, r, trunc(260 * (W * W) / (S * S)), cx - W, cy - W, cx + W, cy + W, S, [WHITE, WHITE, [255, 200, 210], [255, 225, 160]], keep);
    for (var i = 0; i < 4; i++) {
      var a = r.uniform(0, TAU), d = r.uniform(0.25, 0.75) * W;
      sparkle(pic, cx + d * cos(a), cy + d * sin(a), r.uniform(10, 18) * S / 1080, [255, 235, 240], 0.95);
    }
  }

  // ---------------------------------------------------------------- a pastel planet with rings, little moons and stars
  function planet(pic, r) {
    var w = pic.w, h = pic.h, S = min(w, h), cx = 0.58 * w, cy = h > w ? 0.33 * h : 0.4 * h, P = 0.2 * S;
    var tilt = -0.32, ct = cos(tilt), st = sin(tilt), q = 0.3, rin = 1.38, rout = 2.15;
    var bands = [[255, 196, 222], [255, 222, 196], [230, 205, 255], [196, 228, 255], [255, 210, 235], [214, 240, 222]];
    var ringc = [[255, 236, 214], [236, 214, 255], [255, 214, 232], [222, 240, 255]];
    function ringAt(x, y, front) {           // the rings: front = only the half in front of the planet
      var dx = x - cx, dy = y - cy, u = (dx * ct + dy * st) / P, v = (dy * ct - dx * st) / (P * q), rr = sqrt(u * u + v * v);
      if (rr < rin || rr > rout || (front ? v < 0 : v >= 0)) return null;
      var k = (rr - rin) / (rout - rin), band = floor(k * 9), gap = abs(k * 9 - band - 0.5) > 0.44 ? 0.4 : 1;
      if (band === 3 || band === 6) gap *= 0.35;
      var col = ringc[band % ringc.length], edge = smooth((rr - rin) * 12) * smooth((rout - rr) * 12);
      return [col[0], col[1], col[2], 0.82 * gap * edge];
    }
    var B = rout * P + 4;
    paint(pic, cx - B, cy - B, cx + B, cy + B, function (x, y) { return ringAt(x, y, false); });
    paint(pic, cx - 2.2 * P, cy - 2.2 * P, cx + 2.2 * P, cy + 2.2 * P, function (x, y) {   // a soft glow around it
      var d = sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)) / P;
      return d < 1 ? null : [255, 240, 250, 0.35 * exp(-(d - 1) * 3.2)];
    });
    var ph = r.uniform(0, TAU);
    paint(pic, cx - P - 2, cy - P - 2, cx + P + 2, cy + P + 2, function (x, y) {
      var nx = (x - cx) / P, ny = (y - cy) / P, d2 = nx * nx + ny * ny;
      if (d2 > 1.03) return null;
      var nz = sqrt(max(0, 1 - d2)), lat = (ny * ct - nx * st) + 0.04 * sin(nx * 9 + ph) * nz;
      var bf = (lat + 1) * 3.2, bi = floor(bf), f = bf - bi, c0 = bands[((bi % 6) + 6) % 6], c1 = bands[(((bi + 1) % 6) + 6) % 6];
      var col = mix(c0, c1, smooth((f - 0.8) / 0.2));
      var light = 0.78 + 0.32 * clamp(-0.55 * nx - 0.6 * ny + 0.58 * nz, -1, 1);
      col = [min(255, col[0] * light), min(255, col[1] * light), min(255, col[2] * light)];
      col = mix(col, WHITE, 0.35 * pow(1 - nz, 3));          // a light rim and a soft edge line, so it shows on pastel skies
      var dd = (1.0 - sqrt(d2)) * P;
      if (dd < 0.035 * P) col = mix(col, [150, 110, 180], 0.55 * (1 - dd / (0.035 * P)));
      return [col[0], col[1], col[2], clamp(dd + 0.5, 0, 1)];
    });
    pic.draw(ellipse(0, 0, 0.3, 0.14), WHITE, 0.45, cx - 0.42 * P, cy - 0.52 * P, P, cos(-0.6), sin(-0.6));
    face(pic, cx - 0.1 * P, cy - 0.38 * P, 0.42 * P, false);
    paint(pic, cx - B, cy - B, cx + B, cy + B, function (x, y) { return ringAt(x, y, true); });
    [[-1.7, 1.75, 0.22, [255, 224, 160]], [1.25, 1.95, 0.14, [200, 225, 255]]].forEach(function (m) {
      var mx = cx + m[0] * P, my = cy + m[1] * P, mr = m[2] * P;
      pic.draw(DOT, mix(m[3], [150, 110, 170], 0.25), 1.0, mx, my, mr, 1.0, 0.0);
      pic.draw(DOT, m[3], 1.0, mx - 0.12 * mr, my - 0.12 * mr, mr * 0.86, 1.0, 0.0);
      dot(pic, mx - 0.35 * mr, my - 0.35 * mr, 0.2 * mr, WHITE, 0.6);
    });
    stars(pic, r, trunc(70 * w * h / (S * S)), 0, 0, w, h * 0.8, S, [WHITE, [255, 236, 170], [255, 210, 230]], function (x, y) {
      return (x - cx) * (x - cx) + (y - cy) * (y - cy) > 6 * P * P;
    });
  }

  // ---------------------------------------------------------------- a smiling moon over a night sea
  function moonSea(pic, r) {
    var w = pic.w, h = pic.h, S = min(w, h), cx = 0.5 * w, cy = h > w ? 0.34 * h : 0.3 * h, M = 0.15 * S, ys = h > w ? 0.62 * h : 0.6 * h;
    var mc = [255, 246, 214];
    paint(pic, cx - 3.2 * M, cy - 3.2 * M, cx + 3.2 * M, cy + 3.2 * M, function (x, y) {   // the glow
      var d = sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)) / M;
      return d < 1 || d > 3.2 ? null : [255, 248, 225, 0.42 * exp(-(d - 1) * 1.6) * (1 - smooth((d - 2.6) / 0.6))];
    });
    paint(pic, cx - M - 2, cy - M - 2, cx + M + 2, cy + M + 2, function (x, y) {
      var nx = (x - cx) / M, ny = (y - cy) / M, d = sqrt(nx * nx + ny * ny);
      if (d > 1.02) return null;
      var col = mix(mc, [236, 222, 186], 0.35 * clamp(0.6 * nx + 0.6 * ny, 0, 1));
      return [col[0], col[1], col[2], clamp((1 - d) * M + 0.5, 0, 1)];
    });
    [[-0.45, 0.35, 0.16], [0.42, -0.45, 0.12], [0.5, 0.42, 0.09], [-0.2, -0.62, 0.08]].forEach(function (k) {
      pic.draw(DOT, [238, 224, 188], 0.75, cx + k[0] * M, cy + k[1] * M, k[2] * M, 1.0, 0.0);
    });
    face(pic, cx, cy + 0.02 * M, 0.55 * M, true);
    var top = [58, 64, 140], bot = [22, 22, 66];
    for (var y = floor(ys); y < h; y++) {            // the sea: deep blue to the bottom, a light line at the horizon
      var t = (y - ys) / max(1, h - ys);
      paint(pic, 0, y, w, y + 1, (function (c) { return function () { return c; }; })(mix(top, bot, pow(t, 0.8)).concat([1])));
    }
    paint(pic, 0, ys - 3 * S / 1080, w, ys + 3 * S / 1080, function (x, y) { return [190, 200, 255, 0.55 * (1 - abs(y - ys) / (3 * S / 1080))]; });
    var rows = trunc((h - ys) / (17 * S / 1080));
    for (var i = 0; i < rows; i++) {                  // the moon's path on the water: a few bright strokes with gaps
      var t2 = (i + 0.5) / rows, yy = ys + 6 * S / 1080 + pow(t2, 1.3) * (h - ys - 10 * S / 1080), th = (1.6 + 3.4 * t2) * S / 1080;
      for (var n = r.choice([1, 2, 2, 3]); n > 0; n--) {
        var hw = M * (0.12 + 0.5 * t2) * r.uniform(0.4, 1.0), xo = cx + r.uniform(-0.75, 0.75) * M * (0.4 + 0.8 * t2);
        pic.draw(C.capsule(-hw, 0, hw, 0, th), [255, 244, 205], r.uniform(0.7, 1.0), xo, yy, 1.0, 1.0, 0.0);
      }
    }
    for (i = 0; i < trunc(24 * w / S); i++) {          // little waves
      var wy = r.uniform(ys + 10 * S / 1080, h), wx = r.uniform(0, w), wl = r.uniform(18, 50) * S / 1080;
      pic.draw(C.capsule(-wl, 0, wl, 0, 1.6 * S / 1080), [120, 130, 220], 0.5, wx, wy, 1.0, 1.0, 0.0);
    }
    stars(pic, r, trunc(60 * w * h / (S * S)), 0, 0, w, ys - 20 * S / 1080, S, [WHITE, [255, 240, 190]], function (x, y) {
      return (x - cx) * (x - cx) + (y - cy) * (y - cy) > 5 * M * M;
    });
  }

  // ---------------------------------------------------------------- a pastel rainbow with two smiling clouds
  function cloud(pic, x, y, s, happy) {
    var puffs = [[-0.62, 0.12, 0.36], [-0.3, -0.12, 0.44], [0.12, -0.24, 0.5], [0.5, -0.02, 0.4], [0.8, 0.16, 0.28], [0.0, 0.18, 0.46], [-0.85, 0.24, 0.22]];
    puffs.forEach(function (p) { pic.draw(DOT, [214, 204, 240], 1.0, x + p[0] * s, y + p[1] * s + 0.07 * s, p[2] * s, 1.0, 0.0); });
    puffs.forEach(function (p) { pic.draw(DOT, [255, 255, 255], 1.0, x + p[0] * s, y + p[1] * s, p[2] * s, 1.0, 0.0); });
    pic.draw(ellipse(0, 0, 0.28, 0.12), [240, 238, 255], 1.0, x + 0.05 * s, y + 0.38 * s, s, 1.0, 0.0);
    face(pic, x, y + 0.02 * s, 0.34 * s, happy);
  }
  function rainbow(pic, r) {
    var w = pic.w, h = pic.h, S = min(w, h), cx = 0.5 * w, cy = h > w ? 0.56 * h : 0.68 * h, Ro = (h > w ? 0.46 : 0.36) * w, bw = 0.42 * Ro;
    var cols = [[255, 122, 160], [255, 170, 112], [255, 226, 112], [140, 226, 160], [120, 192, 255], [152, 150, 250], [204, 142, 250]];
    paint(pic, cx - Ro - 2, cy - Ro - 2, cx + Ro + 2, cy + 2, function (x, y) {
      if (y > cy) return null;
      var d = sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)), k = (Ro - d) / bw;
      if (k < 0 || k > 1) return null;
      var f = k * 7, b = min(6, floor(f)), fr = f - b, col = cols[b];
      if (fr > 0.85 && b < 6) col = mix(col, cols[b + 1], smooth((fr - 0.85) / 0.15));
      col = mix(col, WHITE, 0.12 + 0.18 * pow(abs(fr - 0.5) * 2, 4));
      return [col[0], col[1], col[2], 0.9 * smooth(k * bw / 2) * smooth((1 - k) * bw / 2)];
    });
    var cs = 0.62 * bw * 1.6;
    cloud(pic, cx - Ro + bw / 2, cy - 0.02 * Ro, cs, true);
    cloud(pic, cx + Ro - bw / 2, cy - 0.02 * Ro, cs, false);
    for (var i = 0; i < 9; i++) {
      var a = r.uniform(PI * 1.1, PI * 1.9), d = r.uniform(0.3, 1.25) * Ro;
      sparkle(pic, cx + d * cos(a), cy + d * sin(a), r.uniform(8, 16) * S / 1080, r.choice([WHITE, [255, 236, 160], [255, 210, 235]]), 0.95);
    }
  }

  // ---------------------------------------------------------------- northern lights over snowy hills
  function aurora(pic, r) {
    var w = pic.w, h = pic.h, S = min(w, h), yb = h > w ? 0.74 * h : 0.7 * h;
    var sky0 = [16, 18, 52], sky1 = [44, 38, 104], p1 = r.uniform(0, TAU), p2 = r.uniform(0, TAU), p3 = r.uniform(0, TAU);
    var curtains = [[0.3, 0.07, 1.2, 0.2, [110, 255, 190], [200, 120, 255], 1.0], [0.4, 0.05, 2.1, 0.15, [100, 230, 255], [255, 140, 210], 0.65]];
    paint(pic, 0, 0, w, yb + 2, function (x, y) {
      var t = y / yb, c = [mix(sky0, sky1, t), 0.84];
      var X = x / w, col = c[0], a = c[1];
      for (var k = 0; k < curtains.length; k++) {
        var cu = curtains[k], base = (cu[0] + cu[1] * sin(TAU * cu[2] * X + p1 + k) + 0.03 * sin(TAU * 3.3 * X + p2)) * h;
        var up = (base - y) / (cu[3] * h);
        if (up < -0.08 || up > 1.4) continue;
        var rays = 0.55 + 0.45 * pow(sin(X * 90 + 4 * sin(X * 7 + p3) + k), 2);
        var I = (up < 0 ? smooth(1 + up / 0.08) : exp(-up * 2.1)) * rays * cu[6];
        var cc = mix(cu[4], cu[5], smooth(up / 1.1));
        col = mix(col, [min(255, col[0] + cc[0] * I), min(255, col[1] + cc[1] * I), min(255, col[2] + cc[2] * I)], 1);
        a = a + (1 - a) * 0.6 * I;
      }
      return [col[0], col[1], col[2], a];
    });
    stars(pic, r, trunc(90 * w * h / (S * S)), 0, 0, w, yb * 0.9, S, [WHITE, [210, 230, 255], [255, 240, 200]]);
    [[0.0, 0.1, [150, 162, 214], [196, 206, 240]], [0.06, 0.07, [224, 232, 255], [255, 255, 255]]].forEach(function (L, li) {
      var ph = r.uniform(0, TAU), ph2 = r.uniform(0, TAU), top = yb + L[0] * h;
      paint(pic, 0, top - L[1] * h * 1.6, w, h, function (x, y) {
        var X = x / w, ridge = top - L[1] * h * (0.55 + 0.45 * sin(TAU * (1.3 + li) * X + ph)) * (0.7 + 0.3 * sin(TAU * 4.7 * X + ph2));
        if (y < ridge - 1) return null;
        var t = clamp((y - ridge) / (0.25 * h), 0, 1), col = mix(L[3], L[2], 0.35 + 0.4 * t);
        if (li === 1) col = mix(col, [200, 210, 245], 0.5 * smooth(0.5 + 0.5 * sin(TAU * 9 * X + ph)) * smooth(t * 3));
        return [col[0], col[1], col[2], clamp(y - ridge + 1, 0, 1)];
      });
    });
  }

  // ---------------------------------------------------------------- a neon city at night with a big sunset
  function city(pic, r) {
    var w = pic.w, h = pic.h, S = min(w, h), sx = 0.5 * w, sy = h > w ? 0.6 * h : 0.6 * h, R = 0.22 * S, gnd = h > w ? 0.86 * h : 0.92 * h;
    paint(pic, sx - 2.6 * R, sy - 2.6 * R, sx + 2.6 * R, sy + R, function (x, y) {   // the sun and its glow
      var d = sqrt((x - sx) * (x - sx) + (y - sy) * (y - sy)) / R;
      if (d > 2.6) return null;
      if (d > 1) return [255, 120, 190, 0.3 * exp(-(d - 1) * 2)];
      var col = mix([255, 236, 120], [255, 70, 160], clamp((y - (sy - R)) / (1.6 * R), 0, 1));
      var stripe = y > sy - 0.1 * R && ((y - sy) / R * 9) % 1 < 0.35 + 0.25 * (y - sy) / R;
      return stripe ? null : [col[0], col[1], col[2], clamp((1 - d) * R + 0.5, 0, 1)];
    });
    [[0.62, 0.3, [70, 40, 120], [110, 70, 170], 0.0], [0.42, 0.46, [34, 18, 66], [255, 100, 200], 1.0]].forEach(function (L, li) {
      var x = -r.uniform(0, 0.05) * w;
      while (x < w) {
        var bw = r.uniform(0.06, 0.13) * w, bh = r.uniform(L[1] * 0.45, L[1]) * h * (li ? 0.75 : 1), top = gnd - bh, x1 = x + bw;
        var neon = r.choice([[255, 100, 200], [110, 230, 255], [190, 130, 255]]);
        paint(pic, x, top, x1, gnd, function (px, py) {
          var e = min(px - x, x1 - px, py - top);
          if (li && e < 2.2 * S / 1080) return [neon[0], neon[1], neon[2], 1];
          return [L[2][0], L[2][1], L[2][2], 1];
        });
        var ww = 0.012 * S, wh = 0.016 * S, gx = 0.024 * S, gy = 0.032 * S;
        for (var wy = top + gy * 0.8; wy < gnd - gy; wy += gy) {
          for (var wx = x + gx * 0.6; wx < x1 - gx * 0.6; wx += gx) {
            if (r.random() < (li ? 0.38 : 0.2)) {
              var wc = r.choice([[255, 222, 120], [255, 150, 210], [130, 225, 255]]);
              pic.draw(C.rrect(0, 0, ww / 2, wh / 2, ww * 0.2), wc, li ? 0.95 : 0.5, wx + ww / 2, wy + wh / 2, 1.0, 1.0, 0.0);
            }
          }
        }
        if (li && r.random() < 0.3) {         // an aerial with a blinking light
          var ax = x + bw * 0.5;
          pic.draw(C.capsule(0, 0, 0, -0.06 * S, 1.5 * S / 1080), neon, 1.0, ax, top, 1.0, 1.0, 0.0);
          dot(pic, ax, top - 0.06 * S, 4 * S / 1080, [255, 90, 120], 1.0);
          dot(pic, ax, top - 0.06 * S, 10 * S / 1080, [255, 90, 120], 0.25);
        }
        x = x1 + r.uniform(0, 0.012) * w;
      }
    });
    paint(pic, 0, gnd, w, h, function () { return [24, 12, 48, 1]; });
    paint(pic, 0, gnd - 2 * S / 1080, w, gnd + 2 * S / 1080, function () { return [255, 110, 210, 0.9]; });
    stars(pic, r, trunc(40 * w * h / (S * S)), 0, 0, w, sy - R, S, [WHITE, [255, 210, 240]]);
  }

  var DRAW = { "Red galaxy": galaxy, "Ringed planet": planet, "Moon over the sea": moonSea, "Rainbow and clouds": rainbow,
               "Northern lights": aurora, "Neon city": city };
  // draws the scene cfg.scene into pic (the whole picture, or the live wallpaper's see-through layer)
  C.drawScene = function (pic, cfg) {
    var fn = DRAW[cfg.scene];
    if (!fn) return;
    pic.track = false;
    fn(pic, new PyRandom(cfg.seed * 389 + 61));
  };
})(CW);
