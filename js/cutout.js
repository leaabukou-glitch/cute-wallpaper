/* Cute Wallpaper - even light for photos of real stickers (the Mine tab's "Even light").
   Stickers are made in the MyCards app now (its sticker book: Google's subject finder cuts each one out), so the old
   sticker maker that lived here is gone (2026-12-24, Lea's ask).
   CW.evenLight(canvas, opts) -> { canvas, neutral, spread, border } */
(function (C) {
  "use strict";
  var LIN = new Float32Array(256);
  for (var i = 0; i < 256; i++) { var v = i / 255; LIN[i] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function fl(t) { return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; }
  function lab(r, g, b, out, o) {             // sRGB -> CIE Lab (D65)
    var R = LIN[r], G = LIN[g], B = LIN[b];
    var x = fl((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047), y = fl(0.2126 * R + 0.7152 * G + 0.0722 * B), z = fl((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
    out[o] = 116 * y - 16; out[o + 1] = 500 * (x - y); out[o + 2] = 200 * (y - z);
  }
  function canvas(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

  function toS(v) { v = v <= 0 ? 0 : v >= 1 ? 1 : v; return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); }

  // ------------------------------------------------------------------ even light: as if the sticker was scanned
  // A sticker is flat, so the light on it should be the same everywhere. Its border (the white or clear edge round the
  // picture) shows how the light fell: brighter on one side, a shadow on the other. A smooth surface is fitted to the
  // border's brightness (the bright part of it: where the picture touches the edge does not count) and taken out of
  // the whole sticker; if the border is white-ish, the light's colour is taken out too (white paper becomes white).
  // -> { canvas, neutral (the colour was put right too), spread (how uneven the light was, 0..1) }
  function solve(M, b) {                      // a small linear system (Gauss-Jordan with pivoting)
    var N = b.length, i, j, k;
    for (i = 0; i < N; i++) {
      var piv = i;
      for (j = i + 1; j < N; j++) if (Math.abs(M[j][i]) > Math.abs(M[piv][i])) piv = j;
      var t = M[i]; M[i] = M[piv]; M[piv] = t; t = b[i]; b[i] = b[piv]; b[piv] = t;
      if (Math.abs(M[i][i]) < 1e-12) continue;
      for (j = 0; j < N; j++) {
        if (j === i) continue;
        var f = M[j][i] / M[i][i];
        for (k = i; k < N; k++) M[j][k] -= f * M[i][k];
        b[j] -= f * b[i];
      }
    }
    return b.map(function (v, q) { return Math.abs(M[q][q]) < 1e-12 ? 0 : v / M[q][q]; });
  }
  C.evenLight = function (cv, o) {
    o = o || {};
    var W = cv.width, H = cv.height, n = W * H, S = Math.max(W, H), x, y, i, c, k;
    var p = cv.getContext("2d").getImageData(0, 0, W, H).data;
    var D = new Float32Array(n);                // how far inside the sticker each pixel is (a chamfer distance)
    for (i = 0; i < n; i++) D[i] = p[4 * i + 3] > 128 ? 1e9 : 0;
    function at(xx, yy) { return xx < 0 || yy < 0 || xx >= W || yy >= H ? 0 : D[yy * W + xx]; }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) { i = y * W + x; if (D[i]) D[i] = Math.min(D[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.414, at(x + 1, y - 1) + 1.414); }
    for (y = H - 1; y >= 0; y--) for (x = W - 1; x >= 0; x--) { i = y * W + x; if (D[i]) D[i] = Math.min(D[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.414, at(x - 1, y + 1) + 1.414); }
    var lin = new Float32Array(3 * n);
    for (i = 0; i < n; i++) for (c = 0; c < 3; c++) lin[3 * i + c] = LIN[p[4 * i + c]];
    function Yof(q) { return 0.2126 * lin[3 * q] + 0.7152 * lin[3 * q + 1] + 0.0722 * lin[3 * q + 2]; }
    // the border: a band just inside the edge (not the very edge: a shadow of the table can sit there)
    var d0 = 0.006 * S + 1.5, d1 = 0.024 * S + 3, ring = [];
    for (i = 0; i < n; i++) if (D[i] >= d0 && D[i] <= d1) ring.push(i);
    var step = Math.max(1, Math.floor(ring.length / 20000));
    ring = ring.filter(function (q, j) { return j % step === 0; });
    if (ring.length < 50) return { canvas: cv, neutral: false, spread: 0 };
    var ly = ring.map(function (q) { return Math.log(Yof(q) + 0.004); });
    var sorted = ly.slice().sort(function (a, b) { return a - b; }), cut = sorted[Math.floor(0.35 * sorted.length)];
    var use = ring.map(function (q, j) { return ly[j] >= cut; });   // (the bright part of the border: the paper)
    function basis(xx, yy) { var u = xx / W - 0.5, v = yy / H - 0.5; return [1, u, v, u * u, u * v, v * v]; }
    var coef = [0, 0, 0, 0, 0, 0];
    for (var round = 0; round < 4; round++) {   // (a fit, then the samples far off it left out, four times)
      var M = [0, 1, 2, 3, 4, 5].map(function () { return [0, 0, 0, 0, 0, 0]; }), b = [0, 0, 0, 0, 0, 0], cnt = 0;
      ring.forEach(function (q, j) {
        if (!use[j]) return;
        var bs = basis(q % W, Math.floor(q / W));
        for (var r = 0; r < 6; r++) { b[r] += bs[r] * ly[j]; for (var s = 0; s < 6; s++) M[r][s] += bs[r] * bs[s]; }
        cnt++;
      });
      if (cnt < 30) break;
      coef = solve(M, b);
      var res = [];
      ring.forEach(function (q, j) { if (use[j]) { var bs = basis(q % W, Math.floor(q / W)); res.push(Math.abs(ly[j] - bs.reduce(function (s, v, r) { return s + v * coef[r]; }, 0))); } });
      res.sort(function (a, b2) { return a - b2; });
      var sig = Math.max(0.02, 1.4826 * res[Math.floor(res.length / 2)]);
      ring.forEach(function (q, j) {
        var bs = basis(q % W, Math.floor(q / W)), rr = ly[j] - bs.reduce(function (s, v, r) { return s + v * coef[r]; }, 0);
        use[j] = ly[j] >= cut && Math.abs(rr) < 2.5 * sig;
      });
    }
    function field(xx, yy) { var bs = basis(xx, yy); return bs.reduce(function (s, v, r) { return s + v * coef[r]; }, 0); }
    // the light taken out: every pixel as bright as if the light were the border's brightest... its average
    var fmin = 1e9, fmax = -1e9, fsum = 0, fn = 0;
    for (y = 0; y < H; y += 4) for (x = 0; x < W; x += 4) if (p[4 * (y * W + x) + 3] > 128) { var fv = field(x, y); fmin = Math.min(fmin, fv); fmax = Math.max(fmax, fv); fsum += fv; fn++; }
    var fmean = fn ? fsum / fn : 0, amt = o.amount === undefined ? 1 : o.amount;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      i = y * W + x;
      if (!p[4 * i + 3]) continue;
      var g = Math.exp(amt * (fmean - field(x, y)));
      g = Math.max(0.55, Math.min(1.8, g));
      for (c = 0; c < 3; c++) lin[3 * i + c] *= g;
    }
    // the light's colour: if the paper of the border is about white (or cream, or grey), it becomes white
    var rs = [[], [], []];
    ring.forEach(function (q, j) { if (use[j]) for (c = 0; c < 3; c++) rs[c].push(lin[3 * q + c]); });
    var med = rs.map(function (a) { a.sort(function (u, v) { return u - v; }); return a.length ? a[Math.floor(a.length / 2)] : 1; });
    var lb = [0, 0, 0];
    lab(Math.round(toS(med[0])), Math.round(toS(med[1])), Math.round(toS(med[2])), lb, 0);
    var neutral = Math.hypot(lb[1], lb[2]) < (o.maxTint || 16) && lb[0] > 55 && o.colour !== false, gain = [1, 1, 1];
    if (neutral) {
      var Ym = 0.2126 * med[0] + 0.7152 * med[1] + 0.0722 * med[2], lift = Math.max(1, Math.min(1.3, 0.82 / Ym));   // (brighter, but not washed out)
      gain = med.map(function (m) { return Ym / Math.max(1e-4, m) * lift; });
    }
    var out = canvas(W, H), og = out.getContext("2d"), od = og.createImageData(W, H), q4 = od.data;
    for (i = 0; i < n; i++) {
      for (c = 0; c < 3; c++) q4[4 * i + c] = Math.round(toS(lin[3 * i + c] * gain[c]));
      q4[4 * i + 3] = p[4 * i + 3];
    }
    og.putImageData(od, 0, 0);
    return { canvas: out, neutral: neutral, spread: Math.min(1, Math.exp(fmax - fmin) - 1), border: med.map(function (v) { return Math.round(toS(v)); }) };
  };
})(window.CW = window.CW || {});
