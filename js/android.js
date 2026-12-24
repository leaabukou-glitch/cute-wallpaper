/* android.js - only does something inside the Android app (the app gives the page window.CuteAndroid).
   "Set as my phone wallpaper" makes the live wallpaper at the phone's size and hands it over: every layer as a picture,
   every planned movement and the glitter jar, so the app's own live wallpaper can draw it, shake it and tilt it.
   It also saves downloads and copies links the app's way. */
"use strict";
(function (C) {
  var A = window.CuteAndroid || null;
  C.inApp = !!A;
  if (!A) return;

  C.phoneSize = function () {                 // the phone's screen in real pixels, standing up
    var s = String(A.screenSize()).split(",");
    return [Math.max(64, +s[0] || 1080), Math.max(64, +s[1] || 2400)];
  };
  C.copyInApp = function (text) { A.copy(String(text)); };

  function b64ofCanvas(cv) { return cv.toDataURL("image/png").split(",")[1]; }
  function pick(o, keys) { var out = {}; keys.forEach(function (k) { out[k] = o[k]; }); return out; }

  // the small pictures (stickers, sparkles, sequins, glitter) go onto a few big sheets: far fewer files to hand over,
  // and the phone draws a whole layer of them in one go. A picture is shrunk first when the phone only ever shows it small.
  function Sheets() { this.list = []; this.of = new Map(); }
  Sheets.prototype.add = function (c, shrink) {   // -> the picture's number
    if (!c) return null;
    if (!this.of.has(c)) {
      var f = shrink || 1;
      this.list.push({ c: c, w: Math.max(1, Math.round(c.width / f)), h: Math.max(1, Math.round(c.height / f)) });
      this.of.set(c, this.list.length - 1);
    }
    return this.of.get(c);
  };
  Sheets.prototype.make = function () {     // shelves on sheets 2048 wide and at most 4096 high (1 pixel of air around each)
    var list = this.list, PH = 4096, PW = 2048, order = list.map(function (e, i) { return i; }), pages = [], where = [];
    list.forEach(function (e) { PW = Math.max(PW, e.w + 2); });
    order.sort(function (a, b) { return list[b].h - list[a].h || a - b; });
    var page = -1, x = PW, y = 0, row = 0;
    order.forEach(function (i) {
      var e = list[i];
      if (x + e.w + 2 > PW) { x = 0; y += row; row = 0; }
      if (page < 0 || y + e.h + 2 > PH) { page++; pages.push(0); x = 0; y = 0; row = 0; }
      where[i] = [page, x + 1, y + 1, e.w, e.h, e.c.width, e.c.height];
      x += e.w + 2; row = Math.max(row, e.h + 2);
      pages[page] = Math.max(pages[page], y + row);
    });
    var sheets = pages.map(function (ph) {
      var cv = document.createElement("canvas");
      cv.width = PW; cv.height = Math.max(1, ph);
      var g = cv.getContext("2d");
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
      return cv;
    });
    where.forEach(function (w, i) { sheets[w[0]].getContext("2d").drawImage(list[i].c, w[1], w[2], w[3], w[4]); });
    return { sheets: sheets, e: where };
  };

  // the sticky note's photo (every frame of a GIF) and what the phone needs to write today's date itself: the day and month
  // names and every letter they use, as little squares (x, y, x, y ...; d: a letter with dots, two rows taller)
  function cardPack(Q, small) {
    var o = { cx: Q.cx, cy: Q.cy, ang: Q.ang, F: Q.F, ink: Q.ink, head: Q.head, photo: null, date: null };
    var a = Q.photo && C.WIN_ANIM && C.WIN_ANIM.win4;
    if (a && a.frames.length) o.photo = { x: Q.photo.x, y: Q.photo.y, w: Q.photo.w, h: Q.photo.h, dur: a.dur, frames: a.frames.map(function (c) { return small(c); }) };
    if (Q.date && Q.week) {
      var q = C.DATE_WORDS[Q.lang] || C.DATE_WORDS.English, seen = {}, glyphs = {};
      Array.from(q.d.concat(q.m, q.w).join("") + "0123456789 ").forEach(function (ch) {
        if (seen[ch]) return;
        seen[ch] = 1;
        var tc = C.textCells(ch), c = [];
        tc[0].forEach(function (p) { c.push(p[0], p[1]); });
        glyphs[ch] = { w: tc[1], d: tc[2] > 7, c: c };
      });
      o.date = Q.date; o.week = Q.week; o.days = q.d; o.months = q.m; o.weekL = q.w; o.glyphs = glyphs;
    }
    return o;
  }
  // the live wallpaper D (from CW.buildLive) with these live settings -> the app's wallpaper; resolves with
  // "updated" (it is already the phone's wallpaper) or "chooser" (Android asks to confirm)
  C.packLive = function (D, opts, onProgress) {
    return new Promise(function (resolve, reject) {
      var cv = document.createElement("canvas");
      cv.width = D.w; cv.height = D.h;
      var L = new C.Live(cv);
      L.load(D);
      L.set(opts);
      var J = L.jar, files = [], names = new Map(), S = new Sheets();
      function file(c) {                        // a big layer: a picture file of its own
        if (!c) return null;
        if (!names.has(c)) { names.set(c, "p" + files.length + ".png"); files.push([names.get(c), c]); }
        return names.get(c);
      }
      function small(c, shrink) { return S.add(c, shrink); }
      function layer(k) { return L[k] ? { x: L[k].x, y: L[k].y, img: file(L[k].c) } : null; }
      var sh = J ? J.sharedImages() : null;
      var P = {
        version: 2, w: D.w, h: D.h, seed: D.seed, world: D.world, opts: opts,
        layerCols: J && (opts.layers | 0) >= 3 ? C.jarLayerColours(opts) : null,   // (a pride flag's stripes in the water)
        grad: file(L.grad),
        waves: L.waves.map(function (wv) {
          return { y0: wv.y0, amp: wv.amp, wl: wv.wl, phs: wv.phs, drop: wv.drop, main: file(wv.mainStrip), light: file(wv.lightStrip) };
        }),
        waveFx: L.waveFx,                     // (the glow and the shine along every wave: [offset, width, alpha, white])
        under: layer("under"), sheen: layer("sheen"), top: layer("top"), screen: layer("screen"), frameL: layer("frameL"),
        cardTop: layer("cardTop"), card: D.cardLive ? cardPack(D.cardLive, small) : null,
        sprites: L.sprites.map(function (sp) {
          var o = pick(sp, ["x", "y", "cx", "cy", "s", "big", "move", "m", "m2", "ph", "ph2", "dir", "blinks", "glint"]);
          o.img = small(sp.img); o.blink = small(sp.blinkImg);
          return o;
        }),
        twinkles: L.twinkles.map(function (t) { var o = pick(t, ["cx", "cy", "w", "m", "ph"]); o.img = small(t.img); return o; }),
        spark: small(L.spark),
        parts: L.parts.map(function (p) {
          var o = pick(p, ["x", "y", "p", "n", "mw", "aw", "ph", "spin", "a"]);
          o.img = small(p.k.imgs[p.v]); o.move = p.k.move; o.kind = p.k.kind;
          return o;
        }),
        shoot: L.shoot,
        sheenUnder: true,                     // (the stickers carry their own sheen: it is drawn under them)
        windows: (D.windows || []).map(function (r) {   // the picture windows: every frame, and how fast a GIF plays
          var a = C.WIN_ANIM && C.WIN_ANIM[r.id];
          if (!a || !a.frames.length) return null;
          return { x: r.x, y: r.y, w: r.w, h: r.h, bob: r.bob, ph: r.ph, dur: a.dur, frames: a.frames.map(function (c) { return small(c); }) };
        }).filter(function (r) { return r; }),
        split: D.split || 0,
        glitches: L.glitches.map(function (e) {
          return { at: e.at, len: e.len, strips: e.strips.map(function (q) {
            return { y: q.y, hh: q.hh, dx: q.dx, tint: q.tint ? q.tint.match(/[\d.]+/g).map(Number) : null };
          }) };
        }),
        scene: L.scenePlan ? {                // a big scene: still layers, moving pictures, stars and the rolling grid
          back: L.scenePlan.back ? { x: L.scenePlan.back.x, y: L.scenePlan.back.y, img: file(L.scenePlan.back.c) } : null,
          front: L.scenePlan.front ? { x: L.scenePlan.front.x, y: L.scenePlan.front.y, img: file(L.scenePlan.front.c) } : null,
          sky: L.scenePlan.sky.map(function (Ly) {
            var o = pick(Ly, ["w", "h", "cx", "cy", "tilt", "sx", "sy", "spin", "rot0", "a", "pa", "pm", "ph", "scroll", "x", "y", "bob", "bm", "orx", "ory", "half", "top",
                              "pw", "sw", "sm", "py", "vscroll", "span"]);
            o.img = file(Ly.c);
            return o;
          }),
          stars: L.scenePlan.stars, grid: L.scenePlan.grid
        } : null,
        jar: J ? {
          base: J.base,
          items: J.items.map(function (it) {
            var o = pick(it, ["gl", "size", "behind", "x0", "y0", "ax", "ay", "m1", "m2", "p1", "p2", "flip0", "rot0", "spinK", "flash",
                              "fs", "sway", "om", "sp", "tilt", "nflip", "gm", "gp", "gl8", "hp", "dim", "zs", "near", "na", "dz", "iu"]);
            var f = it.gl ? 4 : 2;              // (glitter is only a few pixels on a phone, sequins a few dozen)
            o.front = small(it.front, f); o.back = small(it.back, f); o.fl = small(it.fl, f); o.holo = small(it.holo, f);
            o.bokeh = small(it.bokeh, 2);       // (depth of field: a round light, drawn big)
            return o;
          }),
          bubbles: J.bubbles, bubble: small(sh.bubble), bubbleImgs: (J.bubbleImgs || []).map(function (c) { return small(c); }),
          sparks: J.sparks || [], sparkImgs: (J.sparkImgs || []).map(function (c) { return small(c); }),
          bubbleScale: J.bubbleScale || 1, holoTile: opts.water_holo && sh.holoTile ? file(sh.holoTile) : null,
          dichroTile: opts.water_dichro && sh.dichroTile ? file(sh.dichroTile) : null, caustic: file(sh.caustic), bokehUnit: C.BOKEH_UNIT,
          glint: (opts.water_holo || opts.water_dichro) && sh.glint ? file(sh.glint) : null, water2: true,   // (water2: the stronger holo / dichroic)
          dust: J.dust || [], dustImgs: (J.dustImgs || []).map(function (c) { return small(c); }),
          rays: J.rays || [], ray: J.rays && J.rays.length && sh.ray ? small(sh.ray) : null
        } : null
      };
      var made = S.make();
      P.sheets = made.sheets.map(function (c) { return file(c); });
      P.e = made.e;
      var i = 0;
      try { A.packBegin(); } catch (e) { reject(e); return; }
      (function next() {                       // a few pictures at a time, so the page keeps breathing
        try {
          for (var n = 0; n < 8 && i < files.length; n++, i++) {
            if (!A.packFile(files[i][0], b64ofCanvas(files[i][1]))) throw new Error("the phone has no room to keep the wallpaper");
          }
          if (onProgress) onProgress(files.length ? i / files.length : 1);
          if (i < files.length) { setTimeout(next, 0); return; }
          var res = String(A.packEnd(JSON.stringify(P)));
          if (res.indexOf("error") === 0) throw new Error(res.slice(6) || "the wallpaper could not be kept");
          resolve(res);
        } catch (e) { reject(e); }
      })();
    });
  };

  // a download (picture, video, favourites file) -> the phone's Pictures, Movies or Download folder
  C.saveInApp = function (blob, name) {
    return new Promise(function (resolve, reject) {
      var rd = new FileReader();
      rd.onload = function () {
        var res = String(A.saveFile(name, blob.type || "application/octet-stream", String(rd.result).split(",")[1] || ""));
        if (res.indexOf("error") === 0) reject(new Error(res.slice(6))); else resolve(res);
      };
      rd.onerror = function () { reject(new Error("could not read the file")); };
      rd.readAsDataURL(blob);
    });
  };
})(CW);
