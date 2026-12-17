/* pic.js - the picture (RGB pixels) and the shapes the stickers are made of.
   A port of Picture / Pic and the shape functions of cute_wallpaper.py, cute_wallpaper_pro.py and
   cute_wallpaper_worlds.py. A shape is [distance function, [bx, by, br]] (a bounding circle);
   distance < 0 means inside. A Pic made with alpha = true is see-through where nothing was drawn
   (the live wallpaper stacks such layers); the still picture never uses that. */
"use strict";
(function (C) {
  var sqrt = Math.sqrt, abs = Math.abs, trunc = Math.trunc, PI = Math.PI;
  function hyp(a, b) { return sqrt(a * a + b * b); }
  C.hyp = hyp;

  // ---------------------------------------------------------------- the picture
  function Pic(w, h, withAlpha) {
    this.w = w; this.h = h;
    this.buf = new Uint8Array(w * h * 3);
    this.own = new Uint8Array(w * h);        // who painted each pixel last (1 = sticker body, 2 = detail, 3 = border) - for glass and chrome
    this.alpha = withAlpha ? new Uint8Array(w * h) : null;
    this.track = false; this.cur = 0;
  }
  var PP = Pic.prototype;

  PP.draw = function (shape, fill, alpha, cx, cy, s, ca, sa, grow, shx, shy) {
    grow = grow || 0.0; shx = shx || 0; shy = shy || 0;
    var sd = shape[0], bb = shape[1], w = this.w, h = this.h, buf = this.buf, own = this.own, AL = this.alpha;
    var track = this.track, cur = this.cur;
    var px = cx + (bb[0] * ca - bb[1] * sa) * s + shx, py = cy + (bb[0] * sa + bb[1] * ca) * s + shy;
    var rad = bb[2] * s + grow + 2;
    var x0 = Math.max(0, trunc(px - rad)), x1 = Math.min(w, trunc(px + rad) + 1);
    var y0 = Math.max(0, trunc(py - rad)), y1 = Math.min(h, trunc(py + rad) + 1);
    var flat = typeof fill !== "function", r = 0, g = 0, b = 0, c;
    if (flat) { r = fill[0]; g = fill[1]; b = fill[2]; }
    var inv = 1.0 / s;
    for (var y = y0; y < y1; y++) {
      var dy = y + 0.5 - cy - shy, row = y * w;
      for (var x = x0; x < x1; x++) {
        var dx = x + 0.5 - cx - shx;
        var lx = (dx * ca + dy * sa) * inv, ly = (dy * ca - dx * sa) * inv;
        var d = sd(lx, ly) * s - grow;
        if (d > 0.5) continue;
        var a = (0.5 - d) * alpha;
        if (a > alpha) a = alpha;
        if (!flat) { c = fill(lx, ly); r = c[0]; g = c[1]; b = c[2]; }
        var i = (row + x) * 3;
        buf[i] = trunc(buf[i] + (r - buf[i]) * a + 0.5);
        buf[i + 1] = trunc(buf[i + 1] + (g - buf[i + 1]) * a + 0.5);
        buf[i + 2] = trunc(buf[i + 2] + (b - buf[i + 2]) * a + 0.5);
        if (AL) AL[row + x] = trunc(AL[row + x] + (255 - AL[row + x]) * a + 0.5);
        if (track && a >= 0.45) own[row + x] = cur;
      }
    }
  };

  PP.waveFill = function (y0, amp, wl, phase, cols) {
    // fill everything below a wavy line; cols = [R, G, B] colour of every row, so the fill can be a gradient
    var w = this.w, h = this.h, buf = this.buf, sub = 4, ys = [0, 0, 0, 0];
    for (var x = 0; x < w; x++) {
      var mn = 1e300, mx = -1e300;
      for (var k = 0; k < sub; k++) {
        var xx = x + (k + 0.5) / sub;
        var yy = y0 + amp * Math.sin(2 * PI * xx / wl + phase) + 0.22 * amp * Math.sin(2 * PI * xx / (wl * 0.43) + phase * 1.7);
        ys[k] = yy;
        if (yy < mn) mn = yy;
        if (yy > mx) mx = yy;
      }
      var lo = Math.floor(mn), hi = Math.ceil(mx);
      for (var row = Math.max(lo, 0); row < Math.min(hi, h); row++) {
        var cov = 0;
        for (k = 0; k < sub; k++) cov += Math.min(1.0, Math.max(0.0, row + 1 - ys[k]));
        cov /= sub;
        var i = (row * w + x) * 3;
        for (var ch = 0; ch < 3; ch++) buf[i + ch] = trunc(buf[i + ch] + (cols[ch][row] - buf[i + ch]) * cov + 0.5);
      }
      for (row = Math.max(hi, 0); row < h; row++) {
        i = (row * w + x) * 3;
        buf[i] = cols[0][row]; buf[i + 1] = cols[1][row]; buf[i + 2] = cols[2][row];
      }
    }
  };

  // straight (not premultiplied) RGBA pixels for a canvas
  PP.imageData = function () {
    var n = this.w * this.h, out = new Uint8ClampedArray(n * 4), buf = this.buf, AL = this.alpha;
    for (var p = 0; p < n; p++) {
      var a = AL ? AL[p] : 255, q = p * 4, i = p * 3;
      if (a === 255) { out[q] = buf[i]; out[q + 1] = buf[i + 1]; out[q + 2] = buf[i + 2]; }
      else if (a > 0) { var m = 255 / a; out[q] = buf[i] * m + 0.5; out[q + 1] = buf[i + 1] * m + 0.5; out[q + 2] = buf[i + 2] * m + 0.5; }
      out[q + 3] = a;
    }
    return out;
  };
  C.Pic = Pic;

  // ---------------------------------------------------------------- shapes (cute_wallpaper.py)
  C.circle = function (cx, cy, r) { return [function (x, y) { return hyp(x - cx, y - cy) - r; }, [cx, cy, r]]; };

  C.ellipse = function (cx, cy, rx, ry) {
    var rx2 = rx * rx, ry2 = ry * ry, mn = Math.min(rx, ry);
    return [function (x, y) {
      var dx = x - cx, dy = y - cy, k = hyp(dx / rx, dy / ry);
      if (k < 1e-6) return -mn;
      var g = hyp(dx / rx2, dy / ry2) / k;
      return (k - 1.0) / g;
    }, [cx, cy, Math.max(rx, ry)]];
  };

  C.capsule = function (ax, ay, bx, by, r) {
    var ex = bx - ax, ey = by - ay, l2 = ex * ex + ey * ey;
    return [function (x, y) {
      var t = ((x - ax) * ex + (y - ay) * ey) / l2;
      t = t < 0 ? 0.0 : t > 1 ? 1.0 : t;
      return hyp(x - ax - ex * t, y - ay - ey * t) - r;
    }, [(ax + bx) / 2, (ay + by) / 2, sqrt(l2) / 2 + r]];
  };

  C.polygon = function (pts, rr) {
    rr = rr || 0.0;
    var n = pts.length, X = new Float64Array(n), Y = new Float64Array(n), mx = 0, my = 0, br = 0, i;
    for (i = 0; i < n; i++) { X[i] = pts[i][0]; Y[i] = pts[i][1]; }
    for (i = 0; i < n; i++) mx += X[i];
    mx /= n;
    for (i = 0; i < n; i++) my += Y[i];
    my /= n;
    for (i = 0; i < n; i++) br = Math.max(br, hyp(X[i] - mx, Y[i] - my));
    br += rr;
    return [function (x, y) {
      var d = 1e9, inside = false, j = n - 1;
      for (var i = 0; i < n; i++) {
        var ax = X[i], ay = Y[i], bx = X[j], by = Y[j];
        var ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay;
        var t = (wx * ex + wy * ey) / (ex * ex + ey * ey);
        t = t < 0 ? 0.0 : t > 1 ? 1.0 : t;
        var qx = wx - ex * t, qy = wy - ey * t, dd = qx * qx + qy * qy;
        if (dd < d) d = dd;
        if ((ay > y) !== (by > y) && x < ex * (y - ay) / (by - ay) + ax) inside = !inside;
        j = i;
      }
      d = sqrt(d);
      return (inside ? -d : d) - rr;
    }, [mx, my, br]];
  };

  C.heart = function (cx, cy, s) {             // s = half of the heart's width
    var k = s / 0.6036, by = cy + 0.552 * k;
    return [function (x, y) {
      var px = abs(x - cx) / k, py = (by - y) / k, d;
      if (py + px > 1.0) d = hyp(px - 0.25, py - 0.75) - 0.35355339;
      else {
        var t = 0.5 * Math.max(px + py, 0.0);
        d = sqrt(Math.min(px * px + (py - 1.0) * (py - 1.0), (px - t) * (px - t) + (py - t) * (py - t)));
        if (px < py) d = -d;
      }
      return d * k;
    }, [cx, cy, 0.85 * k]];
  };

  C.star = function (cx, cy, r, points, inner, rr, turn) {
    points = points === undefined ? 5 : points; inner = inner === undefined ? 0.5 : inner;
    rr = rr || 0.0; turn = turn === undefined ? -PI / 2 : turn;
    var pts = [];
    for (var i = 0; i < points * 2; i++) {
      var a = turn + PI * i / points, rad = i % 2 === 0 ? r : r * inner;
      pts.push([cx + rad * Math.cos(a), cy + rad * Math.sin(a)]);
    }
    return C.polygon(pts, rr);
  };

  C.smile = function (cx, cy, r, w) {          // little "u" shaped mouth
    return [function (x, y) {
      var dx = x - cx, dy = y - cy;
      if (dy >= 0) return abs(hyp(dx, dy) - r) - w;
      return Math.min(hyp(dx - r, dy), hyp(dx + r, dy)) - w;
    }, [cx, cy, r + w]];
  };

  C.ring = function (cx, cy, ro, ri) {
    return [function (x, y) { var d = hyp(x - cx, y - cy); return Math.max(d - ro, ri - d); }, [cx, cy, ro]];
  };

  // ---------------------------------------------------------------- colour patterns (instead of a flat colour)
  C.spiral = function (c1, c2, arms, turns, soft) {
    arms = arms === undefined ? 3 : arms; turns = turns === undefined ? 1.6 : turns; soft = soft === undefined ? 3.0 : soft;
    return function (x, y) {
      var t = arms * Math.atan2(y, x) / (2 * PI) + turns * hyp(x, y);
      return C.mix(c1, c2, 0.5 + soft * Math.sin(2 * PI * t));
    };
  };
  C.stripes = function (c1, c2, ax, ay, freq, soft) {
    soft = soft === undefined ? 3.0 : soft;
    return function (x, y) { return C.mix(c1, c2, 0.5 + soft * Math.sin(2 * PI * (x * ax + y * ay) * freq)); };
  };
  C.waffle = function (c1, c2) {
    return function (x, y) {
      var v = Math.max(Math.sin(2 * PI * (x + y) * 2.6), Math.sin(2 * PI * (x - y) * 2.6));
      return C.mix(c1, c2, (v - 0.7) * 5);
    };
  };

  // ---------------------------------------------------------------- shape tools (cute_wallpaper_pro.py, _worlds.py, _mega.py)
  C.cut = function (shape, ymax) { var sd = shape[0]; return [function (x, y) { return Math.max(sd(x, y), y - ymax); }, shape[1]]; };
  C.keepBelow = function (shape, ymin) { var sd = shape[0]; return [function (x, y) { return Math.max(sd(x, y), ymin - y); }, shape[1]]; };
  C.inter = function (a, b, bound) { var f = a[0], g = b[0]; return [function (x, y) { return Math.max(f(x, y), g(x, y)); }, bound]; };
  C.ering = function (cx, cy, rx, ry, rx2, ry2) {
    var o = C.ellipse(cx, cy, rx, ry)[0], i = C.ellipse(cx, cy, rx2, ry2)[0];
    return [function (x, y) { return Math.max(o(x, y), -i(x, y)); }, [cx, cy, Math.max(rx, ry)]];
  };
  C.rrect = function (cx, cy, hw, hh, rr) {   // rounded rectangle: half width hw, half height hh, corner radius rr
    rr = rr === undefined ? 0.06 : rr;
    return C.polygon([[cx - hw + rr, cy - hh + rr], [cx + hw - rr, cy - hh + rr], [cx + hw - rr, cy + hh - rr], [cx - hw + rr, cy + hh - rr]], rr);
  };
  C.minus = function (a, b) { var f = a[0], g = b[0]; return [function (x, y) { return Math.max(f(x, y), -g(x, y)); }, a[1]]; };
  C.flipY = function (shape, cy) {             // the same shape upside down around the line y = cy
    var sd = shape[0], b = shape[1];
    return [function (x, y) { return sd(x, 2 * cy - y); }, [b[0], 2 * cy - b[1], b[2]]];
  };
  C.smoothstep = function (t) { t = t < 0 ? 0.0 : t > 1 ? 1.0 : t; return t * t * (3 - 2 * t); };

  C.pixels = function (rows, cell, cx, cy) {   // a shape made of square pixels; '#' is a filled pixel
    cx = cx || 0.0; cy = cy || 0.0;
    var h = rows.length, w = rows[0].length, x0 = cx - w * cell / 2.0, y0 = cy - h * cell / 2.0, hc = cell / 2.0;
    var grid = new Uint8Array(w * h);
    for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) grid[j * w + i] = rows[j].charAt(i) === "#" ? 1 : 0;
    function filled(i, j) { return i >= 0 && j >= 0 && i < w && j < h && grid[j * w + i] === 1; }
    return [function (x, y) {
      var i = trunc(C.pyFloorDiv(x - x0, cell)), j = trunc(C.pyFloorDiv(y - y0, cell));
      var inside = filled(i, j), best = inside ? cell : 1e9;
      for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) {
        if (filled(i + di, j + dj) !== inside) {
          var qx = abs(x - (x0 + (i + di + 0.5) * cell)) - hc, qy = abs(y - (y0 + (j + dj + 0.5) * cell)) - hc;
          var d = hyp(Math.max(qx, 0.0), Math.max(qy, 0.0));
          if (d < best) best = d;
        }
      }
      if (inside) return -best;
      if (best < 1e8) return best;
      var fx = Math.max(abs(x - cx) - w * cell / 2.0, 0.0), fy = Math.max(abs(y - cy) - h * cell / 2.0, 0.0);
      return Math.max(cell * 1.2, hyp(fx, fy));
    }, [cx, cy, hyp(w * cell / 2.0, h * cell / 2.0)]];
  };

  C.baked = function (sd, x0, y0, x1, y1, n) { // a slow shape turned into a quick one: its distances measured once on a grid
    n = n || 96;
    var gw = n, gh = trunc(n * (y1 - y0) / (x1 - x0)) + 1;
    var dx = (x1 - x0) / (gw - 1.0), dy = (y1 - y0) / (gh - 1.0), grid = new Float64Array(gw * gh);
    for (var j = 0; j < gh; j++) for (var i = 0; i < gw; i++) grid[j * gw + i] = sd(x0 + i * dx, y0 + j * dy);
    return [function (x, y) {
      var u = (x - x0) / dx, v = (y - y0) / dy, far = 0.0;
      if (u < 0 || v < 0 || u > gw - 1 || v > gh - 1) {
        far = hyp(Math.max(-u, 0, u - (gw - 1)) * dx, Math.max(-v, 0, v - (gh - 1)) * dy);
        u = Math.min(Math.max(u, 0.0), gw - 1.001); v = Math.min(Math.max(v, 0.0), gh - 1.001);
      }
      var i = trunc(u), j = trunc(v), fu = u - i, fv = v - j, q = j * gw + i;
      return (grid[q] * (1 - fu) + grid[q + 1] * fu) * (1 - fv) + (grid[q + gw] * (1 - fu) + grid[q + gw + 1] * fu) * fv + far;
    }, [(x0 + x1) / 2.0, (y0 + y1) / 2.0, hyp(x1 - x0, y1 - y0) / 2.0]];
  };
})(CW);
