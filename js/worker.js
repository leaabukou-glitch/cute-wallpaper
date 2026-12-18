/* worker.js - draws in the background so the page never freezes. Messages:
     {type: "images", images: {id: {w, h, px}}}          your own pictures (logo and my stickers)
     {type: "render", id, S, size, k}                     a still picture -> {type: "done", id, w, h, rgba}
     {type: "live", id, S, size}                          the live wallpaper's layers -> {type: "live", id, data} */
"use strict";
importScripts("py.js", "pic.js", "stickers.js", "engine.js", "scenes.js");
var CW = self.CW;

function rgba(pic) {                          // RGB pixels -> RGBA for a canvas
  var n = pic.w * pic.h, out = new Uint8ClampedArray(n * 4), b = pic.buf;
  for (var p = 0, i = 0, o = 0; p < n; p++, i += 3, o += 4) { out[o] = b[i]; out[o + 1] = b[i + 1]; out[o + 2] = b[i + 2]; out[o + 3] = 255; }
  return out;
}
CW.rgbaOf = rgba;

function buffersOf(D) {                       // everything big in the live layers, so it moves to the page without a copy
  var list = [];
  function add(x) { if (x && x.buffer && list.indexOf(x.buffer) < 0) list.push(x.buffer); }
  ["under", "sheen", "top", "screen", "spark"].forEach(function (k) { if (D[k]) add(D[k].data); });
  D.sprites.forEach(function (s) { add(s.data); add(s.blink); });
  D.twinkles.forEach(function (t) { add(t.data); });
  D.waves.forEach(function (w) { w.cols.concat(w.light).forEach(add); });
  D.particles.forEach(function (p) { p.variants.forEach(function (v) { add(v.data); }); });
  return list;
}

self.onmessage = function (e) {
  var m = e.data;
  try {
    if (m.type === "images") {
      Object.keys(m.images).forEach(function (id) { CW.forgetImage(id); CW.IMAGES[id] = m.images[id]; });
      (m.drop || []).forEach(function (id) { CW.forgetImage(id); delete CW.IMAGES[id]; });
    } else if (m.type === "render") {
      var cfg = CW.makeCfg(m.S, m.size);
      var pic = CW.render(cfg, m.k, m.progress ? function (i, n) { self.postMessage({ type: "progress", id: m.id, i: i, n: n }); } : null);
      var px = rgba(pic);
      self.postMessage({ type: "done", id: m.id, w: pic.w, h: pic.h, rgba: px, logoError: CW.LOGO_ERROR[0], mineErrors: CW.MINE_ERRORS.slice(),
                         stickers: pic.stickers }, [px.buffer]);
    } else if (m.type === "live") {
      var D = CW.buildLive(CW.makeCfg(m.S, m.size), function (what, f) { self.postMessage({ type: "progress", id: m.id, what: what, f: f }); });
      self.postMessage({ type: "live", id: m.id, data: D }, buffersOf(D));
    }
  } catch (err) {
    self.postMessage({ type: "error", id: m.id, message: String(err && err.message || err) });
  }
};
CW.buffersOf = buffersOf;
