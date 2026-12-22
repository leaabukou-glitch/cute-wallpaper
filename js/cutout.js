/* Cute Wallpaper - cutting a sticker out of a photo.
   A photo of a real sticker lying on a table or a blanket: the background is learnt from the photo's edges, everything
   that looks different is the sticker, and the piece nearest the middle is kept (with its holes filled). No AI: it
   works best on a plain background in a different colour from the sticker. Or cut by a shape, or by a line drawn
   round it with a finger (stickers on a sheet of the same colour).
   CW.cutSticker(source, opts) -> { canvas, w, h }   (source: a canvas or an image; opts below)
   CW.fixColours(canvas, { balance, cartoon }) -> canvas   (the colours as in white daylight, and a drawn look) */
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

  // the background's colours: a few groups (k-means) of the colours along the photo's edges; small groups (a bit of
  // another sticker at the edge) are left out
  function bgColours(L, W, H) {
    var band = Math.max(3, Math.round(0.03 * Math.min(W, H))), S = [], x, y;
    for (y = 0; y < H; y += 2) for (x = 0; x < W; x += 2) {
      if (x >= band && y >= band && x < W - band && y < H - band) continue;
      var o = 3 * (y * W + x); S.push(L[o], L[o + 1], L[o + 2]);
    }
    var n = S.length / 3, K = 5, cen = [], k, j, best;
    var mean = [0, 0, 0];
    for (j = 0; j < n; j++) { mean[0] += S[3 * j]; mean[1] += S[3 * j + 1]; mean[2] += S[3 * j + 2]; }
    mean = mean.map(function (m) { return m / n; });
    var far = mean;                           // (farthest-point start, so it is the same every time)
    for (k = 0; k < K; k++) {
      var bd = -1, bi = 0;
      for (j = 0; j < n; j += 3) {
        var dmin = 1e9;
        (k ? cen : [far]).forEach(function (c) { var a = S[3 * j] - c[0], b = S[3 * j + 1] - c[1], e = S[3 * j + 2] - c[2]; dmin = Math.min(dmin, a * a + b * b + e * e); });
        if (dmin > bd) { bd = dmin; bi = j; }
      }
      cen.push([S[3 * bi], S[3 * bi + 1], S[3 * bi + 2]]);
    }
    var lab0 = new Int32Array(n), cnt;
    for (var it = 0; it < 12; it++) {
      var sum = cen.map(function () { return [0, 0, 0]; }); cnt = cen.map(function () { return 0; });
      for (j = 0; j < n; j++) {
        best = 0; var bdist = 1e18;
        for (k = 0; k < K; k++) { var a2 = S[3 * j] - cen[k][0], b2 = S[3 * j + 1] - cen[k][1], c2 = S[3 * j + 2] - cen[k][2], d2 = a2 * a2 + b2 * b2 + c2 * c2; if (d2 < bdist) { bdist = d2; best = k; } }
        lab0[j] = best; cnt[best]++; sum[best][0] += S[3 * j]; sum[best][1] += S[3 * j + 1]; sum[best][2] += S[3 * j + 2];
      }
      for (k = 0; k < K; k++) if (cnt[k]) cen[k] = [sum[k][0] / cnt[k], sum[k][1] / cnt[k], sum[k][2] / cnt[k]];
    }
    // the biggest group is the table; another group counts too if it is big, or close to a kept one in colour (wood grain,
    // a shadow) - not a bit of another sticker's white edge at the photo's edge
    var order = cen.map(function (c, q) { return q; }).sort(function (a, b) { return cnt[b] - cnt[a]; }), kept = [cen[order[0]]];
    function dist(a, b) { var x = (a[0] - b[0]) * 0.55, y = a[1] - b[1], z = a[2] - b[2]; return Math.sqrt(x * x + y * y + z * z); }
    order.slice(1).forEach(function (q) {    // (only next to the biggest: no chain from the wood to grey to white)
      if (cnt[q] >= 0.3 * n || (cnt[q] >= 0.04 * n && dist(cen[order[0]], cen[q]) < 30)) kept.push(cen[q]);
    });
    return kept;
  }
  function otsu(d, n) {                       // the threshold that best splits "background" and "sticker"
    var B = 256, hist = new Float64Array(B), top = 100, i;
    for (i = 0; i < n; i++) hist[Math.min(B - 1, Math.floor(d[i] / top * B))]++;
    var sum = 0; for (i = 0; i < B; i++) sum += i * hist[i];
    var sB = 0, wB = 0, best = 0, bt = 0;
    for (i = 0; i < B; i++) {
      wB += hist[i]; if (!wB) continue;
      var wF = n - wB; if (!wF) break;
      sB += i * hist[i];
      var mB = sB / wB, mF = (sum - sB) / wF, between = wB * wF * (mB - mF) * (mB - mF);
      if (between > best) { best = between; bt = i; }
    }
    return (bt + 0.5) / B * top;
  }
  function morph(m, W, H, r, grow) {          // grow (dilate) or shrink (erode) a mask by r pixels (a square)
    if (r <= 0) return m;
    var t = new Uint8Array(W * H), out = new Uint8Array(W * H), x, y, k, v;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      v = grow ? 0 : 1;
      for (k = -r; k <= r; k++) { var xx = x + k; var q = xx < 0 || xx >= W ? (grow ? 0 : 0) : m[y * W + xx]; if (grow ? q : !q) { v = grow ? 1 : 0; break; } }
      t[y * W + x] = v;
    }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      v = grow ? 0 : 1;
      for (k = -r; k <= r; k++) { var yy = y + k; var q2 = yy < 0 || yy >= H ? 0 : t[yy * W + x]; if (grow ? q2 : !q2) { v = grow ? 1 : 0; break; } }
      out[y * W + x] = v;
    }
    return out;
  }
  function pickPiece(m, W, H, fx, fy, pieces) {   // the piece (8-connected) at the point tapped, else the one most in the middle
                                              // (pieces: also every other piece at least this big, next to the middle)
    var lbl = new Int32Array(W * H), st = new Int32Array(W * H), n = 0, scores = [0], areas = [0], cens = [0], x0 = 0.2 * W, x1 = 0.8 * W, y0 = 0.2 * H, y1 = 0.8 * H;
    for (var s = 0; s < W * H; s++) {
      if (!m[s] || lbl[s]) continue;
      n++; var sp = 0, sc = 0, area = 0; st[sp++] = s; lbl[s] = n;
      while (sp) {
        var p = st[--sp], x = p % W, y = (p - x) / W; area++;
        if (x >= x0 && x < x1 && y >= y0 && y < y1) sc++;
        for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
          var X = x + dx, Y = y + dy;
          if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
          var q = Y * W + X;
          if (m[q] && !lbl[q]) { lbl[q] = n; st[sp++] = q; }
        }
      }
      scores.push(sc * 4 + area * 0.25); areas.push(area); cens.push(sc);
    }
    var want = 0;
    if (fx !== undefined) { var t = Math.round(fy * (H - 1)) * W + Math.round(fx * (W - 1)); want = lbl[t]; }
    if (!want) for (var k = 1; k <= n; k++) if (!want || scores[k] > scores[want]) want = k;
    var keep = new Uint8Array(n + 1);
    keep[want] = 1;
    if (pieces) for (k = 1; k <= n; k++) if (areas[k] >= pieces * areas[want] && cens[k] > 0) keep[k] = 1;
    var out = new Uint8Array(W * H);
    for (s = 0; s < W * H; s++) out[s] = keep[lbl[s]];
    return out;
  }
  function fillHoles(m, W, H) {               // everything the outside cannot reach is part of the sticker
    var seen = new Uint8Array(W * H), st = new Int32Array(W * H), sp = 0, x, y;
    function push(q) { if (!m[q] && !seen[q]) { seen[q] = 1; st[sp++] = q; } }
    for (x = 0; x < W; x++) { push(x); push((H - 1) * W + x); }
    for (y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
    while (sp) {
      var p = st[--sp]; x = p % W; y = (p - x) / W;
      if (x > 0) push(p - 1); if (x < W - 1) push(p + 1); if (y > 0) push(p - W); if (y < H - 1) push(p + W);
    }
    var out = new Uint8Array(W * H);
    for (var s = 0; s < W * H; s++) out[s] = seen[s] ? 0 : 1;
    return out;
  }

  // opts: tol (0.5..2, how different from the background a colour must be: higher keeps less), box [x0, y0, x1, y1]
  // (0..1, only this part of the photo), at [x, y] (0..1 inside the box: the sticker tapped), max (the longest side
  // made, default 800), white (a white sticker edge this wide, 0..1 of the longest side), work (the size it thinks at),
  // shape ("circle" / "rounded": the box in that shape), lasso ([[x, y], ...] 0..1 inside the box: a line drawn round it)
  C.cutSticker = function (src, opts) {
    opts = opts || {};
    var SW = src.naturalWidth || src.width, SH = src.naturalHeight || src.height, bx = opts.box || [0, 0, 1, 1];
    var cx0 = Math.round(bx[0] * SW), cy0 = Math.round(bx[1] * SH), cw = Math.max(8, Math.round((bx[2] - bx[0]) * SW)), ch = Math.max(8, Math.round((bx[3] - bx[1]) * SH));
    var ws = Math.min(1, (opts.work || 900) / Math.max(cw, ch)), W = Math.max(8, Math.round(cw * ws)), H = Math.max(8, Math.round(ch * ws));
    var wc = canvas(W, H), wg = wc.getContext("2d");
    wg.imageSmoothingQuality = "high";
    wg.drawImage(src, cx0, cy0, cw, ch, 0, 0, W, H);
    var px = wg.getImageData(0, 0, W, H).data, L = new Float32Array(3 * W * H), i, m, r = Math.max(1, Math.round(Math.max(W, H) / 400));
    if (opts.stretch !== false) {             // (each colour channel stretched to its brightest: under an orange lamp the blue is
      var hs = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)], hi = [];   // weak, and the sticker hard to tell from the table)
      for (i = 0; i < W * H; i++) { hs[0][px[4 * i]]++; hs[1][px[4 * i + 1]]++; hs[2][px[4 * i + 2]]++; }
      hs.forEach(function (h, ch) { for (var b = 255, s2 = 0; b > 0; b--) { s2 += h[b]; if (s2 >= W * H * 0.005) break; } hi[ch] = Math.max(40, b); });
      var hmx = Math.max(hi[0], hi[1], hi[2]), hmn = Math.min(hi[0], hi[1], hi[2]);
      if (hmx > 1.2 * hmn || hmx < 170) {     // (only with a colour cast or in the dark: a good photo stays as it is)
        for (i = 0; i < W * H; i++) for (var c3 = 0; c3 < 3; c3++) px[4 * i + c3] = Math.min(255, Math.round(px[4 * i + c3] * 255 / hi[c3]));
      }
    }
    if (opts.lasso && opts.lasso.length > 2) {   // cut along a line drawn round it (smoothed a little: a finger wobbles)
      var lc = canvas(W, H), lg = lc.getContext("2d"), P = opts.lasso, np = P.length, sm = [];
      for (var j = 0; j < np; j++) {
        var sx = 0, sy = 0;
        for (var t = -2; t <= 2; t++) { var pt = P[(j + t + np) % np]; sx += pt[0]; sy += pt[1]; }
        sm.push([sx / 5 * W, sy / 5 * H]);
      }
      lg.beginPath();
      sm.forEach(function (pt, k) { if (k) lg.lineTo(pt[0], pt[1]); else lg.moveTo(pt[0], pt[1]); });
      lg.closePath(); lg.fillStyle = "#000"; lg.fill();
      var ld = lg.getImageData(0, 0, W, H).data;
      m = new Uint8Array(W * H);
      for (i = 0; i < W * H; i++) m[i] = ld[4 * i + 3] > 127 ? 1 : 0;
      return finish(m, 0);
    }
    if (opts.shape) {                         // cut by a shape instead (stickers on a sheet the same colour): the box as a circle
      m = new Uint8Array(W * H);              // (an oval) or a rounded square
      var rr = opts.shape === "circle" ? 0 : 0.14 * Math.min(W, H);
      for (var yy = 0; yy < H; yy++) for (var xx = 0; xx < W; xx++) {
        var ux = xx + 0.5, uy = yy + 0.5, inside;
        if (opts.shape === "circle") { var ex = (ux - W / 2) / (W / 2), ey = (uy - H / 2) / (H / 2); inside = ex * ex + ey * ey <= 1; }
        else { var qx = Math.max(0, Math.abs(ux - W / 2) - (W / 2 - rr)), qy = Math.max(0, Math.abs(uy - H / 2) - (H / 2 - rr)); inside = qx * qx + qy * qy <= rr * rr; }
        m[yy * W + xx] = inside ? 1 : 0;
      }
      return finish(m, 0);
    }
    for (i = 0; i < W * H; i++) lab(px[4 * i], px[4 * i + 1], px[4 * i + 2], L, 3 * i);
    var bg = bgColours(L, W, H), d = new Float32Array(W * H);
    for (i = 0; i < W * H; i++) {
      var best = 1e9;
      for (var k = 0; k < bg.length; k++) {
        var a = (L[3 * i] - bg[k][0]) * 0.55, b = L[3 * i + 1] - bg[k][1], c = L[3 * i + 2] - bg[k][2];   // (lightness counts less: shadows)
        best = Math.min(best, a * a + b * b + c * c);
      }
      d[i] = Math.sqrt(best);
    }
    var T = Math.max(7, Math.min(40, otsu(d, W * H))) * (opts.tol || 1);
    m = new Uint8Array(W * H);
    for (i = 0; i < W * H; i++) m[i] = d[i] > T ? 1 : 0;
    var ro = opts.open !== undefined ? opts.open : r + 1;
    m = morph(morph(m, W, H, r + 2, true), W, H, r + 2, false);   // (close: little gaps in the edge shut - a glitter edge is all dots)
    m = morph(morph(m, W, H, ro, false), W, H, ro, true);         // (open: crumbs and thin lines go)
    m = pickPiece(m, W, H, opts.at && opts.at[0], opts.at && opts.at[1], opts.pieces);
    m = fillHoles(m, W, H);
    if (!opts.pieces && opts.open === undefined) {   // (a bit of table that the gap-closing glued on by a thin bridge comes off again)
      m = morph(morph(m, W, H, r + 3, false), W, H, r + 3, true);
      m = fillHoles(pickPiece(m, W, H, opts.at && opts.at[0], opts.at && opts.at[1]), W, H);
    }
    m = morph(m, W, H, 1, false);             // (a hair inside the edge: no rim of the table)
    return finish(m, T);
   function finish(m, T) {                    // the picture: cropped round the sticker, see-through outside it
    var e = opts.white ? Math.round(opts.white * Math.max(W, H)) : 0, mw = e ? morph(m, W, H, e, true) : m;
    var mx0 = W, my0 = H, mx1 = -1, my1 = -1, x, y;   // where it is
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (mw[y * W + x]) { mx0 = Math.min(mx0, x); mx1 = Math.max(mx1, x); my0 = Math.min(my0, y); my1 = Math.max(my1, y); }
    if (mx1 < 0) return null;
    var pad = 2, bw = mx1 - mx0 + 1 + 2 * pad, bh = my1 - my0 + 1 + 2 * pad, so = Math.min(1, (opts.max || 800) / (Math.max(bw, bh) / ws));   // (so: photo -> made)
    var OW = Math.max(1, Math.round(bw / ws * so)), OH = Math.max(1, Math.round(bh / ws * so));
    var oc = canvas(OW, OH), og = oc.getContext("2d");
    og.imageSmoothingQuality = "high";
    og.drawImage(src, cx0 + (mx0 - pad) / ws, cy0 + (my0 - pad) / ws, bw / ws, bh / ws, 0, 0, OW, OH);
    var od = og.getImageData(0, 0, OW, OH), op = od.data;
    function soft(mm) {                       // the mask a little blurred (for smooth edges)
      var f = new Float32Array(W * H);
      for (var yy = 0; yy < H; yy++) for (var xx = 0; xx < W; xx++) {
        var s = 0, n2 = 0;
        for (var q = -1; q <= 1; q++) for (var p = -1; p <= 1; p++) {
          var X = xx + p, Y = yy + q;
          if (X >= 0 && Y >= 0 && X < W && Y < H) { s += mm[Y * W + X]; n2++; }
        }
        f[yy * W + xx] = s / n2;
      }
      return f;
    }
    var fm = soft(m), fw = e ? soft(mw) : null;
    function at(f, u, v) {                    // bilinear
      u = Math.max(0, Math.min(W - 1.001, u)); v = Math.max(0, Math.min(H - 1.001, v));
      var x0 = Math.floor(u), y0 = Math.floor(v), tx = u - x0, ty = v - y0, o = y0 * W + x0;
      return (f[o] * (1 - tx) + f[o + 1] * tx) * (1 - ty) + (f[o + W] * (1 - tx) + f[o + W + 1] * tx) * ty;
    }
    function ss(t) { t = Math.max(0, Math.min(1, (t - 0.3) / 0.4)); return t * t * (3 - 2 * t); }
    for (y = 0; y < OH; y++) for (x = 0; x < OW; x++) {
      var u = mx0 - pad + (x + 0.5) * bw / OW - 0.5, v = my0 - pad + (y + 0.5) * bh / OH - 0.5, o = 4 * (y * OW + x);
      var al = ss(at(fm, u, v));
      if (fw) {                               // (the white edge under it)
        var aw = ss(at(fw, u, v));
        op[o] = Math.round(op[o] * al + 255 * (1 - al)); op[o + 1] = Math.round(op[o + 1] * al + 255 * (1 - al)); op[o + 2] = Math.round(op[o + 2] * al + 255 * (1 - al));
        al = Math.max(al, aw);
      }
      op[o + 3] = Math.round(255 * al);
    }
    og.putImageData(od, 0, 0);
    return { canvas: oc, w: OW, h: OH, threshold: T };
   }
  };

  // ------------------------------------------------------------------ the colours, as in white daylight
  // balance (0..1): the brightest bits of the sticker (its white edge, white paper) become white, each colour channel
  // on its own - so an orange lamp or a dim room no longer tints it (bits that are blown out white do not count).
  // cartoon (0..1): the colours smoothed between the edges (flat, like a drawing), the darkest bits black and the
  // colours a little brighter and stronger.
  function toS(v) { v = v <= 0 ? 0 : v >= 1 ? 1 : v; return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); }
  C.fixColours = function (cv, o) {
    var bal = Math.max(0, Math.min(1, o.balance || 0)), car = Math.max(0, Math.min(1, o.cartoon || 0));
    var W = cv.width, H = cv.height, n = W * H, p = cv.getContext("2d").getImageData(0, 0, W, H).data, i, c, k;
    var out = canvas(W, H), og = out.getContext("2d"), od = og.createImageData(W, H), q = od.data;
    var lin = new Float32Array(3 * n), gain = [1, 1, 1];
    for (i = 0; i < n; i++) for (c = 0; c < 3; c++) lin[3 * i + c] = LIN[p[4 * i + c]];
    if (bal > 0) {
      var hist = [new Uint32Array(1024), new Uint32Array(1024), new Uint32Array(1024)], cnt = 0;
      for (i = 0; i < n; i++) {
        if (p[4 * i + 3] < 200 || p[4 * i] > 250 || p[4 * i + 1] > 250 || p[4 * i + 2] > 250) continue;
        for (c = 0; c < 3; c++) hist[c][Math.min(1023, Math.floor(lin[3 * i + c] * 1023))]++;
        cnt++;
      }
      if (cnt > 50) {
        var top = hist.map(function (h) {    // (each channel's brightest 1.5 %)
          for (var b = 1023, s2 = 0; b >= 0; b--) { s2 += h[b]; if (s2 >= cnt * 0.015) return Math.max(0.02, (b + 0.5) / 1023); }
          return 1;
        });
        var mx = Math.max(top[0], top[1], top[2]), lift = Math.min(2.2, Math.max(1, 0.86 / mx));   // (and a dim photo brighter)
        gain = top.map(function (tv) { return Math.pow(Math.min(2.6, Math.max(0.5, mx / tv)) * lift, bal); });
      }
    }
    for (i = 0; i < n; i++) for (c = 0; c < 3; c++) lin[3 * i + c] *= gain[c];
    var S = new Float32Array(3 * n);
    for (i = 0; i < 3 * n; i++) S[i] = toS(lin[i]);
    if (car > 0) {                            // smoothed between the edges (two rounds of a bilateral filter), then brighter colours
      var sr = 10 + 22 * car, inv = -1 / (2 * sr * sr), T2 = new Float32Array(3 * n), x, y, dx, dy;
      for (var pass = 0; pass < 2; pass++) {
        for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
          i = y * W + x;
          if (p[4 * i + 3] === 0) { T2[3 * i] = S[3 * i]; T2[3 * i + 1] = S[3 * i + 1]; T2[3 * i + 2] = S[3 * i + 2]; continue; }
          var r0 = S[3 * i], g0 = S[3 * i + 1], b0 = S[3 * i + 2], wr = 0, ar = 0, ag = 0, ab = 0;
          for (dy = -2; dy <= 2; dy++) {
            var yy = y + dy; if (yy < 0 || yy >= H) continue;
            for (dx = -2; dx <= 2; dx++) {
              var xx = x + dx; if (xx < 0 || xx >= W) continue;
              var jj = yy * W + xx; if (p[4 * jj + 3] < 128) continue;
              var e1 = S[3 * jj] - r0, e2 = S[3 * jj + 1] - g0, e3 = S[3 * jj + 2] - b0;
              var wgt = Math.exp((e1 * e1 + e2 * e2 + e3 * e3) * inv - (dx * dx + dy * dy) / 4.5);
              wr += wgt; ar += wgt * S[3 * jj]; ag += wgt * S[3 * jj + 1]; ab += wgt * S[3 * jj + 2];
            }
          }
          T2[3 * i] = wr ? ar / wr : r0; T2[3 * i + 1] = wr ? ag / wr : g0; T2[3 * i + 2] = wr ? ab / wr : b0;
        }
        var sw = S; S = T2; T2 = sw;
      }
      var hy = new Uint32Array(256), cy = 0, lo = 0;   // (the darkest 1 % of the sticker becomes black)
      for (i = 0; i < n; i++) if (p[4 * i + 3] >= 200) { hy[Math.max(0, Math.min(255, Math.round(0.299 * S[3 * i] + 0.587 * S[3 * i + 1] + 0.114 * S[3 * i + 2])))]++; cy++; }
      for (var s3 = 0; lo < 255 && s3 + hy[lo] < cy * 0.01; lo++) s3 += hy[lo];
      lo = Math.min(90, lo) * car;
      var sat = 1 + 0.35 * car, ct = 0.18 * car;
      for (i = 0; i < n; i++) {
        for (c = 0; c < 3; c++) {
          var v = Math.max(0, (S[3 * i + c] - lo) * 255 / (255 - lo)) / 255;
          S[3 * i + c] = 255 * (v + ct * (v - 0.5) * (1 - Math.abs(2 * v - 1)));   // (a soft S curve: a little more contrast)
        }
        var yl = 0.299 * S[3 * i] + 0.587 * S[3 * i + 1] + 0.114 * S[3 * i + 2];
        for (c = 0; c < 3; c++) S[3 * i + c] = yl + (S[3 * i + c] - yl) * sat;
      }
    }
    for (i = 0; i < n; i++) {
      for (c = 0; c < 3; c++) { k = S[3 * i + c]; q[4 * i + c] = k < 0 ? 0 : k > 255 ? 255 : Math.round(k); }
      q[4 * i + 3] = p[4 * i + 3];
    }
    og.putImageData(od, 0, 0);
    return out;
  };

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
