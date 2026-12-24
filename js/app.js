/* app.js - the page: the controls (the same tabs as the desktop app), the preview, Surprise me!, favourites,
   your own pictures, downloads, the live wallpaper and its link / video. Everything stays in this browser. */
"use strict";
(function () {
  var C = CW, $ = function (s) { return document.querySelector(s); };
  var RDPR = window.devicePixelRatio || 1, DPR = Math.min(2, RDPR);
  C.SCREEN = C.inApp ? C.phoneSize() : [Math.round(screen.width * RDPR), Math.round(screen.height * RDPR)];   // (the app knows it exactly)
  var STYLE_HINTS = { Calm: "Calm surprise: soft colours, a few bigger stickers, no strong effects",
                      Balanced: "Balanced surprise: more stickers, now and then an effect, a pattern or a frame",
                      Wild: "Wild surprise: anything goes - lots of stickers, effects, patterns and frames" };

  // ------------------------------------------------------------------ little helpers
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) { /* nothing to do */ } }
  };
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "text") e.textContent = attrs[k];
      else if (k === "html") e.innerHTML = attrs[k];
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== false && attrs[k] !== null && attrs[k] !== undefined) e.setAttribute(k, attrs[k] === true ? "" : attrs[k]);
    });
    (kids || []).forEach(function (k) { if (k) e.appendChild(typeof k === "string" ? document.createTextNode(k) : k); });
    return e;
  }
  function b64urlEncode(str) {
    var bytes = new TextEncoder().encode(str), bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function b64urlDecode(s) {
    s = s.replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    var bin = atob(s), a = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(a);
  }
  function rgbaOf(pic) {
    var n = pic.w * pic.h, out = new Uint8ClampedArray(n * 4), b = pic.buf;
    for (var p = 0, i = 0, o = 0; p < n; p++, i += 3, o += 4) { out[o] = b[i]; out[o + 1] = b[i + 1]; out[o + 2] = b[i + 2]; out[o + 3] = 255; }
    return out;
  }
  function download(blob, name) {
    if (C.inApp) {                            // in the Android app: into the phone's Pictures / Movies / Download folder
      C.saveInApp(blob, name).then(function (where) { say("saved in your " + where + " folder: " + name); }, function (e) { say("oops: " + e.message); });
      return;
    }
    var url = URL.createObjectURL(blob), a = el("a", { href: url, download: name });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  var ICONS = {
    sparkle: '<path d="M12 2.5c.5 4.6 2.4 6.9 7 7.5-4.6.6-6.5 2.9-7 7.5-.5-4.6-2.4-6.9-7-7.5 4.6-.6 6.5-2.9 7-7.5z"/><path d="M19 15.5c.2 1.8 1 2.6 2.6 2.8-1.6.2-2.4 1-2.6 2.8-.2-1.8-1-2.6-2.6-2.8 1.6-.2 2.4-1 2.6-2.8z"/>',
    shuffle: '<path d="M4 7h3.5c2 0 3.2 1 4.3 2.7l2.4 4.6c1 1.8 2.3 2.7 4.3 2.7H20M4 17h3.5c1.3 0 2.3-.4 3.1-1.2M14.4 8.2c.8-.8 1.8-1.2 3.1-1.2H20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M18 4.5 21 7l-3 2.5zM18 14.5 21 17l-3 2.5z"/>',
    download: '<path d="M12 4v10m0 0-4-4m4 4 4-4M5 19h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z"/>',
    pause: '<rect x="6.5" y="5.5" width="4" height="13" rx="1.2"/><rect x="13.5" y="5.5" width="4" height="13" rx="1.2"/>',
    link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    video: '<rect x="3" y="6" width="12.5" height="12" rx="2.5"/><path d="M16.5 10.5 21 8v8l-4.5-2.5z"/>',
    open: '<path d="M14 4h6v6M20 4l-8.5 8.5M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    heart: '<path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"/>',
    jar: '<path d="M8.5 3.5h7M9.2 3.5v2.6C7.3 7 6 8.8 6 11.2V17a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3v-5.8c0-2.4-1.3-4.2-3.2-5.1V3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
         '<path d="M2.6 9.5c-.9 1.6-.9 3.4 0 5M21.4 9.5c.9 1.6.9 3.4 0 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="10.4" cy="14.6" r="1.2"/><circle cx="13.9" cy="16.4" r="1"/><circle cx="13.4" cy="12.3" r=".9"/>'
  };
  function icon(name) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">' + ICONS[name] + "</svg>"; }

  // ------------------------------------------------------------------ drawing in the background (a worker; on the page if that is not possible)
  function Renderer() {
    var self = this;
    this.jobs = {}; this.n = 0; this.worker = null;
    try {
      this.worker = new Worker("js/worker.js");
      this.worker.onmessage = function (e) { self.onmsg(e.data); };
      this.worker.onerror = function (e) { if (e.preventDefault) e.preventDefault(); self.fail(); };
    } catch (e) { this.worker = null; }
  }
  Renderer.prototype.fail = function () {     // the worker could not start (for example when the page is opened as a file)
    if (!this.worker) return;
    this.worker.terminate();
    this.worker = null;
    var jobs = this.jobs, self = this;
    this.jobs = {};
    Object.keys(jobs).forEach(function (id) { self.runHere(jobs[id]); });
  };
  Renderer.prototype.request = function (msg, onProgress) {
    var self = this;
    msg.id = ++this.n;
    return new Promise(function (resolve, reject) {
      var job = { msg: msg, resolve: resolve, reject: reject, onProgress: onProgress };
      if (self.worker) { self.jobs[msg.id] = job; self.worker.postMessage(msg); }
      else self.runHere(job);
    });
  };
  Renderer.prototype.runHere = function (job) {
    var m = job.msg;
    setTimeout(function () {
      try {
        var cfg = C.makeCfg(m.S, m.size);
        if (m.type === "render") {
          var pic = C.render(cfg, m.k);
          job.resolve({ w: pic.w, h: pic.h, rgba: rgbaOf(pic), logoError: C.LOGO_ERROR[0], mineErrors: C.MINE_ERRORS.slice(), stickers: pic.stickers });
        } else job.resolve({ data: C.buildLive(cfg) });
      } catch (e) { job.reject(e); }
    }, 30);
  };
  Renderer.prototype.onmsg = function (m) {
    var job = this.jobs[m.id];
    if (m.type === "progress") { if (job && job.onProgress) job.onProgress(m); return; }
    if (!job) return;
    delete this.jobs[m.id];
    if (m.type === "error") job.reject(new Error(m.message));
    else job.resolve(m);
  };
  Renderer.prototype.images = function (images, drop) { if (this.worker) this.worker.postMessage({ type: "images", images: images, drop: drop || [] }); };

  var quick = new Renderer(), big = new Renderer();    // previews / full size pictures and live wallpapers

  // ------------------------------------------------------------------ your own pictures (kept in this browser)
  var IMG_INDEX = "cw_imgs";
  function imageIds() { return store.get(IMG_INDEX, []); }
  function decodeToRGBA(url) {
    return new Promise(function (resolve, reject) {
      var im = new Image();
      im.onload = function () {
        var w = im.naturalWidth, h = im.naturalHeight;
        if (!w || !h) { reject(new Error("this picture is empty")); return; }
        var cv = el("canvas"), g;
        cv.width = w; cv.height = h;
        g = cv.getContext("2d", { willReadFrequently: true });
        g.drawImage(im, 0, 0);
        resolve({ w: w, h: h, px: new Uint8Array(g.getImageData(0, 0, w, h).data.buffer) });
      };
      im.onerror = function () { reject(new Error("this file is not a picture the browser can read")); };
      im.src = url;
    });
  }
  function toDataURL(im) {
    var cv = el("canvas"), g;
    cv.width = im.w; cv.height = im.h;
    g = cv.getContext("2d");
    g.putImageData(new ImageData(new Uint8ClampedArray(im.px.buffer.slice(0)), im.w, im.h), 0, 0);
    return cv.toDataURL("image/png");
  }
  function shareImages(ids) {               // gives pictures to the drawing workers (and to the page, for drawing here)
    var out = {};
    ids.forEach(function (id) { if (C.IMAGES[id]) out[id] = C.IMAGES[id]; });
    quick.images(out); big.images(out);
  }
  // Your pictures are kept in the big picture storage (IndexedDB, hundreds of them fit); the list of them stays in the
  // small one (localStorage, about 5 MB in all), where the pictures themselves were kept until 2026-12-22: those move over
  // by themselves the next time they are loaded.
  function imgKey(id) { return "img:" + id; }
  function imCanvas(im) {                    // a picture ({w, h, px}) on a canvas
    var cv = el("canvas");
    cv.width = im.w; cv.height = im.h;
    cv.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(im.px.buffer.slice(0)), im.w, im.h), 0, 0);
    return cv;
  }
  function imBlob(im) {
    return new Promise(function (ok) { imCanvas(im).toBlob(ok, "image/png"); }).then(function (blob) { if (!blob) throw new Error("no picture"); return blob; });
  }
  function keepImage(id, im) {               // -> true if it is kept (even: how many times its light was evened out)
    return imBlob(im).then(function (blob) {
      return idbDo("readwrite", function (st) { return st.put({ name: im.name, blob: blob, even: im.even || 0 }, imgKey(id)); });
    }).then(function () { return true; }, function () { return false; });
  }
  // even light on one of your pictures (a photo of a real sticker): one more pass each time; the first pass keeps the
  // original (imgorig:<id>), so Original brings it back
  C.MINE_VER = 0;                             // (a picture changed: the jar draws its charms again)
  function setPicture(id, im) {
    C.IMAGES[id] = im; C.forgetImage(id); C.MINE_VER++;
    shareImages([id]);
    return keepImage(id, im);
  }
  function evenPicture(id) {
    var im = C.IMAGES[id];
    if (!im || !C.evenLight) return Promise.resolve(false);
    return (im.even ? Promise.resolve() : imBlob(im).then(function (blob) {
      return idbDo("readwrite", function (st) { return st.put({ name: im.name, blob: blob }, "imgorig:" + id); });
    })).then(function () {
      var r = C.evenLight(imCanvas(im), {}), d = r.canvas.getContext("2d").getImageData(0, 0, im.w, im.h);
      return setPicture(id, { w: im.w, h: im.h, px: new Uint8Array(d.data.buffer), name: im.name, even: (im.even || 0) + 1 });
    });
  }
  function originalPicture(id) {
    return idbDo("readonly", function (st) { return st.get("imgorig:" + id); }).then(function (r) {
      if (!r || !r.blob) return false;
      var url = URL.createObjectURL(r.blob);
      return decodeToRGBA(url).then(function (im) {
        URL.revokeObjectURL(url);
        im.name = (C.IMAGES[id] && C.IMAGES[id].name) || r.name; im.even = 0;
        return setPicture(id, im).then(function () { return idbDo("readwrite", function (st) { return st.delete("imgorig:" + id); }); });
      });
    });
  }
  function loadStoredImages() {
    var ids = imageIds(), gone = [];
    return Promise.all(ids.map(function (id) {
      var rec = store.get("cw_img:" + id, null);
      if (rec) return decodeToRGBA(rec.url).then(function (im) {
        im.name = rec.name; C.IMAGES[id] = im;
        return keepImage(id, im).then(function (ok) { if (ok) store.del("cw_img:" + id); });   // (moved: room in the small storage)
      }, function () { return null; });
      return idbDo("readonly", function (st) { return st.get(imgKey(id)); }).then(function (r) {
        if (!r || !r.blob) { if (!C.IMAGES[id]) gone.push(id); return null; }   // (not there at all - not just unreadable now)
        var url = URL.createObjectURL(r.blob);
        return decodeToRGBA(url).then(function (im) { URL.revokeObjectURL(url); im.name = r.name; im.even = r.even || 0; C.IMAGES[id] = im; },
                                      function () { URL.revokeObjectURL(url); return null; });
      }, function () { return null; });
    })).then(function () {
      if (gone.length) {
        store.set(IMG_INDEX, imageIds().filter(function (id) { return gone.indexOf(id) < 0; }));
        if (state && state.mine) state.mine = knownMine(state.mine);
      }
      shareImages(Object.keys(C.IMAGES));
    });
  }
  function addImageURL(url, name) {          // a picture -> at most 512 pixels (like the desktop app), kept under a new id
    return decodeToRGBA(url).then(function (im) {
      var small = C.shrinkImage(im.w, im.h, im.px, 512), id = "img" + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
      small.name = name;
      C.IMAGES[id] = small;
      return keepImage(id, small).then(function (kept) {
        if (!kept) kept = store.set("cw_img:" + id, { name: small.name, url: toDataURL(small) });   // (no big storage: the small one)
        if (kept) store.set(IMG_INDEX, imageIds().concat([id]));
        shareImages([id]);
        return { id: id, kept: kept };
      });
    });
  }
  function addImageFile(file) {
    return new Promise(function (resolve, reject) {
      var rd = new FileReader();
      rd.onload = function () { addImageURL(rd.result, file.name.replace(/\.[^.]+$/, "")).then(resolve, reject); };
      rd.onerror = function () { reject(new Error("could not read the file")); };
      rd.readAsDataURL(file);
    });
  }
  // Your pictures are a library: they all stay in the Mine tab, and a design (or a favourite) only says which of them
  // it uses (state.mine). Until 2026-12-24 pictures that nothing used were tidied away by themselves, and loading an
  // old favourite made new pictures look unused - so they got lost. Now a picture only goes when you delete it.
  function mineIds(mine) { return (mine || "").split("|").filter(function (x) { return x; }); }
  function knownMine(mine) {                 // the ones of these pictures that are still kept (an old favourite may name gone ones)
    var have = {};
    imageIds().forEach(function (id) { have[id] = 1; });
    return mineIds(mine).filter(function (id) { return have[id]; }).join("|");
  }
  function deletePicture(id) {               // for good: only when you delete it yourself
    store.set(IMG_INDEX, imageIds().filter(function (x) { return x !== id; }));
    store.del("cw_img:" + id);
    idbDo("readwrite", function (st) { st.delete("imgorig:" + id); return st.delete(imgKey(id)); }).catch(function () {});
    if (C.IMAGES[id]) { C.forgetImage(id); delete C.IMAGES[id]; quick.images({}, [id]); big.images({}, [id]); }
    state.mine = mineIds(state.mine).filter(function (x) { return x !== id; }).join("|");
  }
  function imageName(id) { return C.IMAGES[id] ? C.IMAGES[id].name || "picture" : null; }
  // ------------------------------------------------------------------ picture windows: your own pictures and GIFs in cut-outs
  // The pictures are kept in this browser's own database (IndexedDB, as a GIF can be big) and never go into links. Every
  // window's picture (the shape, its edge and your picture inside) is made here: CW.IMAGES["win1"] ... (frame one, for the
  // still picture in the drawing workers) and CW.WIN_ANIM["win1"] ... (every frame, for the live wallpaper and the phone).
  C.WIN_ANIM = {};
  var WIN_SRC = {}, winKey = {}, winLoading = {}, idbP = null;
  var WIN_RIM_RGB = { "White": "#ffffff", "Pink": "#ffaad2", "Gold": "#ffd66e", "Lilac": "#cdb4ff", "Mint": "#a0ebcd" };
  function idb() {
    if (!idbP) idbP = new Promise(function (ok, no) {
      if (!window.indexedDB) { no(new Error("this browser cannot keep pictures")); return; }
      var rq = indexedDB.open("cw_windows", 1);
      rq.onupgradeneeded = function () { rq.result.createObjectStore("pics"); };
      rq.onsuccess = function () { ok(rq.result); };
      rq.onerror = function () { no(rq.error); };
    });
    return idbP;
  }
  function idbDo(mode, fn) {
    return idb().then(function (db) {
      return new Promise(function (ok, no) {
        var tx = db.transaction("pics", mode), rq = fn(tx.objectStore("pics"));
        tx.oncomplete = function () { ok(rq ? rq.result : undefined); };
        tx.onerror = tx.onabort = function () { no(tx.error || new Error("could not keep the picture")); };
      });
    });
  }
  function fitCanvas(src, sw, sh, max) {     // a picture (or a GIF frame) on a canvas, at most max pixels each way
    var k = Math.min(1, max / Math.max(sw, sh)), c = el("canvas");
    c.width = Math.max(1, Math.round(sw * k)); c.height = Math.max(1, Math.round(sh * k));
    c.getContext("2d").drawImage(src, 0, 0, c.width, c.height);
    return c;
  }
  function stillFrames(file) {
    return new Promise(function (ok, no) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () { URL.revokeObjectURL(url); ok({ frames: [fitCanvas(im, im.naturalWidth, im.naturalHeight, 1080)], dur: 1 }); };
      im.onerror = function () { URL.revokeObjectURL(url); no(new Error("this file is not a picture the browser can read")); };
      im.src = url;
    });
  }
  function readWindowFile(file) {            // -> {frames: [canvas], dur: seconds a frame}; a GIF gives up to 24 of its frames
    var anim = typeof ImageDecoder !== "undefined" && /^image\/(gif|webp|png|apng)$/i.test(file.type || "");
    if (!anim) return stillFrames(file);
    return file.arrayBuffer().then(function (buf) {
      var dec = new ImageDecoder({ data: buf, type: file.type });
      return dec.tracks.ready.then(function () {
        var tr = dec.tracks.selectedTrack, n = tr ? tr.frameCount : 1;
        if (!tr || n <= 1) { dec.close(); return stillFrames(file); }
        var step = Math.ceil(n / 24), frames = [], total = 0, idx = [];
        for (var i = 0; i < n; i += step) idx.push(i);
        return idx.reduce(function (p, fi) {
          return p.then(function () {
            return dec.decode({ frameIndex: fi }).then(function (r) {
              var vf = r.image;
              frames.push(fitCanvas(vf, vf.displayWidth, vf.displayHeight, 400));
              total += (vf.duration || 100000) / 1e6 * step;
              vf.close();
            });
          });
        }, Promise.resolve()).then(function () { dec.close(); return { frames: frames, dur: Math.max(0.03, total / frames.length) }; });
      });
    }).catch(function () { return stillFrames(file); });
  }
  function saveWindowPic(src, name) {        // all the frames on one sheet (WebP), kept under a new id
    var n = src.frames.length, fw = src.frames[0].width, fh = src.frames[0].height, cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols);
    var sheet = el("canvas"), g;
    sheet.width = cols * fw; sheet.height = rows * fh;
    g = sheet.getContext("2d");
    src.frames.forEach(function (f, i) { g.drawImage(f, (i % cols) * fw, Math.floor(i / cols) * fh, fw, fh); });
    var id = "wp" + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
    return new Promise(function (ok) { sheet.toBlob(ok, "image/webp", 0.88); }).then(function (blob) {
      if (!blob) throw new Error("could not keep the picture");
      return idbDo("readwrite", function (st) { return st.put({ name: name, blob: blob, fw: fw, fh: fh, n: n, cols: cols, dur: src.dur }, id); });
    }).then(function () { return id; });
  }
  function loadWindowPic(id) {
    return idbDo("readonly", function (st) { return st.get(id); }).then(function (rec) {
      if (!rec) throw new Error("the picture is gone");
      return createImageBitmap(rec.blob).then(function (bmp) {
        var frames = [];
        for (var i = 0; i < rec.n; i++) {
          var c = el("canvas");
          c.width = rec.fw; c.height = rec.fh;
          c.getContext("2d").drawImage(bmp, (i % rec.cols) * rec.fw, Math.floor(i / rec.cols) * rec.fh, rec.fw, rec.fh, 0, 0, rec.fw, rec.fh);
          frames.push(c);
        }
        if (bmp.close) bmp.close();
        return { frames: frames, dur: rec.dur || 0.1, name: rec.name };
      });
    });
  }
  function dropWindowPic(id) {               // forget a picture nothing uses any more (no window, no favourite)
    if (!id) return;
    var favs = store.get("cw_favs", {});
    var used = [state].concat(Object.keys(favs).map(function (k) { return favs[k]; })).some(function (S) {
      return S.card_pic === id || [1, 2, 3].some(function (n) { return S["w" + n + "_pic"] === id; });
    });
    if (used) return;
    delete WIN_SRC[id];
    idbDo("readwrite", function (st) { return st.delete(id); }).catch(function () {});
  }

  // the shapes, as outlines (several outlines together make one shape: a cloud is a few circles)
  function circlePoly(cx, cy, r) {
    var p = [];
    for (var i = 0; i < 64; i++) { var a = i / 64 * Math.PI * 2; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    return p;
  }
  function windowPolys(shape) {
    var PI = Math.PI, p = [], i, a;
    switch (shape) {
      case "Cloud":
        return [[-0.62, 0.12, 0.36], [-0.3, -0.12, 0.44], [0.12, -0.24, 0.5], [0.5, -0.02, 0.4], [0.8, 0.16, 0.28], [0.0, 0.18, 0.46], [-0.85, 0.24, 0.22]]
          .map(function (q) { return circlePoly(q[0], q[1], q[2]); });
      case "Heart":
        for (i = 0; i < 96; i++) {
          a = i / 96 * PI * 2;
          p.push([16 * Math.pow(Math.sin(a), 3), -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]);
        }
        return [p];
      case "Star":
        for (i = 0; i < 10; i++) { a = -PI / 2 + i * PI / 5; var r = i % 2 ? 0.52 : 1; p.push([r * Math.cos(a), r * Math.sin(a)]); }
        return [p];
      case "Rounded square":
        [[0.75, 0.75, 0], [-0.75, 0.75, 0.5], [-0.75, -0.75, 1], [0.75, -0.75, 1.5]].forEach(function (c) {
          for (var j = 0; j <= 8; j++) { var b = (c[2] + j / 16) * PI; p.push([c[0] + 0.25 * Math.cos(b), c[1] + 0.25 * Math.sin(b)]); }
        });
        return [p];
      case "Arch":
        p.push([-1, 1.25], [-1, -0.25]);
        for (i = 0; i <= 32; i++) { a = PI + i / 32 * PI; p.push([Math.cos(a), -0.25 + Math.sin(a)]); }
        p.push([1, 1.25]);
        return [p];
      case "Rainbow":
        for (i = 0; i <= 40; i++) { a = PI + i / 40 * PI; p.push([Math.cos(a), Math.sin(a)]); }
        for (i = 40; i >= 0; i--) { a = PI + i / 40 * PI; p.push([0.48 * Math.cos(a), 0.48 * Math.sin(a)]); }
        return [p];
      case "Flower":
        for (i = 0; i < 6; i++) { a = i * PI / 3; p.push(circlePoly(0.58 * Math.cos(a), 0.58 * Math.sin(a), 0.42)); }
        p.push(circlePoly(0, 0, 0.55));
        return p;
      default: return [circlePoly(0, 0, 1)];
    }
  }
  function composeWindow(src, shape, rimName, W, view) {   // the window's frames: its edge, a soft shadow, your picture inside
    view = view || { px: 0, py: 0, zoom: 1 };     // (the picture inside moved and zoomed by hand)
    var polys = windowPolys(shape), x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    polys.forEach(function (q) { q.forEach(function (v) { x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); y0 = Math.min(y0, v[1]); y1 = Math.max(y1, v[1]); }); });
    var m = Math.round(W * 0.05), iw = W - 2 * m, k = iw / (x1 - x0), ih = (y1 - y0) * k, H = Math.round(ih + 2 * m), path = new Path2D();
    polys.forEach(function (q) {
      q.forEach(function (v, i) { path[i ? "lineTo" : "moveTo"](m + (v[0] - x0) * k, m + (v[1] - y0) * k); });
      path.closePath();
    });
    function cv() { var c = el("canvas"); c.width = W; c.height = H; return c; }
    var sil = cv(), sg = sil.getContext("2d");
    sg.fillStyle = "#fff"; sg.fill(path);
    var e = rimName === "No edge" ? 0 : Math.max(2, W * 0.02), rim = cv(), rg = rim.getContext("2d"), i;
    if (e) {
      for (i = 0; i < 16; i++) rg.drawImage(sil, e * Math.cos(i * Math.PI / 8), e * Math.sin(i * Math.PI / 8));
      rg.globalCompositeOperation = "source-in";
      if (rimName === "Pastel rainbow") {
        var lg = rg.createLinearGradient(0, 0, W, H);
        ["#ff9ed1", "#ffd98a", "#a8f0c8", "#9ccfff", "#cdaaff", "#ff9ed1"].forEach(function (c, j) { lg.addColorStop(j / 5, c); });
        rg.fillStyle = lg;
      } else if (["Rainbow", "Glossy", "Holographic", "Dichroic", "Neon glow"].indexOf(rimName) >= 0) {
        rg.fillStyle = C.edgeFx(rg, rimName, [255, 255, 255], W / 2, H / 2, Math.max(W, H) / 2);
      } else rg.fillStyle = WIN_RIM_RGB[rimName] || "#fff";
      rg.fillRect(0, 0, W, H);
    } else rg.drawImage(sil, 0, 0);
    var base = cv(), bg = base.getContext("2d");
    bg.shadowColor = "rgba(110,50,90,0.28)"; bg.shadowBlur = W * 0.02; bg.shadowOffsetY = W * 0.008;
    if (rimName === "Neon glow") { bg.shadowColor = "rgba(255,60,200,0.9)"; bg.shadowBlur = W * 0.05; bg.shadowOffsetY = 0; }
    bg.drawImage(rim, 0, 0);
    var frames = src.frames.map(function (f) {
      var c = cv(), g = c.getContext("2d"), fk = Math.max(iw / f.width, ih / f.height) * Math.max(1, view.zoom || 1), dw = f.width * fk, dh = f.height * fk;
      var rx = (dw - iw) / 2, ry = (dh - ih) / 2;   // (panning stops at the picture's edge; with no room left it may move a little)
      var ox2 = (view.px || 0) * (rx > 0.02 * iw ? rx : 0.2 * iw), oy2 = (view.py || 0) * (ry > 0.02 * ih ? ry : 0.2 * ih);
      g.drawImage(base, 0, 0);
      g.save();
      g.clip(path);
      g.fillStyle = "#fff4fa"; g.fillRect(0, 0, W, H);
      g.drawImage(f, m + (iw - dw) / 2 + ox2, m + (ih - dh) / 2 + oy2, dw, dh);
      var gl = g.createRadialGradient(m + 0.25 * iw, m + 0.2 * ih, 0, m + 0.25 * iw, m + 0.2 * ih, 0.45 * Math.max(iw, ih));
      gl.addColorStop(0, "rgba(255,255,255,0.22)"); gl.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gl; g.fillRect(0, 0, W, H);    // (a soft shine, like glass)
      g.restore();
      return c;
    });
    return { frames: frames, w: W, h: H };
  }
  function updateWindows() {                 // (called before every redraw) makes the windows whose settings changed
    [1, 2, 3].forEach(function (n) {
      var id = "win" + n, shape = state["w" + n + "_shape"], pic = state["w" + n + "_pic"], rim = state["w" + n + "_rim"];
      var view = { px: (+state["w" + n + "_px"] || 0) / 100, py: (+state["w" + n + "_py"] || 0) / 100, zoom: (+state["w" + n + "_zoom"] || 100) / 100 };
      var key = shape && shape !== "Off" && pic ? [shape, pic, rim, view.px, view.py, view.zoom].join("|") : "";
      if (key && !WIN_SRC[pic]) {
        if (!winLoading[pic]) winLoading[pic] = loadWindowPic(pic).then(function (src) { WIN_SRC[pic] = src; syncUI(); changed(0); },
                                                                   function () { say("a window's picture is gone - please choose it again"); });
        key = "";                             // (until it is loaded)
      }
      if (key === (winKey[n] || "")) return;
      winKey[n] = key;
      if (!key) {
        delete C.WIN_ANIM[id];
        if (C.IMAGES[id]) { delete C.IMAGES[id]; quick.images({}, [id]); big.images({}, [id]); }
        return;
      }
      var src = WIN_SRC[pic], gif = src.frames.length > 1, anim = composeWindow(src, shape, rim, gif ? 400 : 900, view);
      C.WIN_ANIM[id] = { frames: anim.frames, dur: src.dur || 1 };
      var still = gif ? composeWindow({ frames: [src.frames[0]] }, shape, rim, 900, view).frames[0] : anim.frames[0];
      var px = still.getContext("2d").getImageData(0, 0, still.width, still.height).data;
      C.IMAGES[id] = { w: still.width, h: still.height, px: new Uint8Array(px.buffer), v: Date.now(), name: "window " + n };
      shareImages([id]);
    });
  }
  function composePhoto(src, W, view) {      // the photo note's photo: your picture filling its 1.18 : 1 place (moved and zoomed by hand)
    var H = Math.round(W / 1.18);
    return { w: W, h: H, frames: src.frames.map(function (f) {
      var c = el("canvas"), g, fk = Math.max(W / f.width, H / f.height) * Math.max(1, view.zoom || 1), dw = f.width * fk, dh = f.height * fk;
      c.width = W; c.height = H;
      g = c.getContext("2d");
      g.fillStyle = "#fff4fa"; g.fillRect(0, 0, W, H);
      g.drawImage(f, (W - dw) / 2 + (view.px || 0) * (dw - W) / 2, (H - dh) / 2 + (view.py || 0) * (dh - H) / 2, dw, dh);
      return c;
    }) };
  }
  function updateCardPhoto() {               // (called before every redraw, like the windows) CW.IMAGES.win4 and CW.WIN_ANIM.win4
    var pic = state.card && state.card_style === "Photo note" ? state.card_pic : "";
    var view = { px: (+state.card_px || 0) / 100, py: (+state.card_py || 0) / 100, zoom: (+state.card_zoom || 100) / 100 };
    var key = pic ? [pic, view.px, view.py, view.zoom].join("|") : "";
    if (key && !WIN_SRC[pic]) {
      if (!winLoading[pic]) winLoading[pic] = loadWindowPic(pic).then(function (src) { WIN_SRC[pic] = src; syncUI(); changed(0); },
                                                                 function () { say("the note's photo is gone - please choose it again"); });
      key = "";
    }
    if (key === (winKey[4] || "")) return;
    winKey[4] = key;
    if (!key) {
      delete C.WIN_ANIM.win4;
      if (C.IMAGES.win4) { delete C.IMAGES.win4; quick.images({}, ["win4"]); big.images({}, ["win4"]); }
      return;
    }
    var src = WIN_SRC[pic], gif = src.frames.length > 1, anim = composePhoto(src, gif ? 320 : 560, view);
    C.WIN_ANIM.win4 = { frames: anim.frames, dur: src.dur || 1 };
    var still = gif ? composePhoto({ frames: [src.frames[0]] }, 560, view).frames[0] : anim.frames[0];
    var px = still.getContext("2d").getImageData(0, 0, still.width, still.height).data;
    C.IMAGES.win4 = { w: still.width, h: still.height, px: new Uint8Array(px.buffer), v: Date.now(), name: "the note's photo" };
    shareImages(["win4"]);
  }
  function keepWindowFile(f, done) {          // reads a chosen picture or GIF and keeps it -> done(id, src, name)
    say("reading " + f.name + "...");
    readWindowFile(f).then(function (src) {
      var nm = f.name.replace(/\.[^.]+$/, "");
      src.name = nm;
      return saveWindowPic(src, nm).then(function (id) { return id; }, function () {
        say("it works now, but this browser could not keep the picture for next time");
        return "wt" + Date.now().toString(36);
      }).then(function (id) { WIN_SRC[id] = src; done(id, src, nm); });
    }, function (e) { say(f.name + ": " + e.message); });
  }
  function photoBox() {                      // the photo note: choose its photo (or GIF)
    var name = el("span", { class: "muted" }), file = el("input", { type: "file", accept: "image/*", class: "hidden-file" });
    var pick = el("button", { type: "button", class: "btn small", text: "Choose a photo or GIF..." });
    var clear = el("button", { type: "button", class: "btn small ghost", text: "Remove" });
    pick.addEventListener("click", function () { file.click(); });
    clear.addEventListener("click", function () { var old = state.card_pic; state.card_pic = ""; syncUI(); changed(0); dropWindowPic(old); });
    file.addEventListener("change", function () {
      var f = file.files[0];
      file.value = "";
      if (!f) return;
      keepWindowFile(f, function (id, src, nm) {
        var old = state.card_pic;
        state.card_pic = id; state.card = true; state.card_style = "Photo note";
        syncUI(); changed(0); dropWindowPic(old);
        say(src.frames.length > 1 ? nm + ": a GIF with " + src.frames.length + " frames on the note" : nm + " is on the note");
      });
    });
    binders.push(function () {
      var id = state.card_pic, src = id && WIN_SRC[id];
      name.textContent = !id ? "no photo yet" : src ? (src.name || "photo") + (src.frames.length > 1 ? " (GIF)" : "") : "photo (loading...)";
    });
    return el("div", { class: "field filepick" }, [pick, clear, name, file]);
  }
  function windowBox(n) {
    var p = "w" + n + "_", name = el("span", { class: "muted" }), file = el("input", { type: "file", accept: "image/*", class: "hidden-file" });
    var pick = el("button", { type: "button", class: "btn small", text: "Choose a picture or GIF..." });
    var clear = el("button", { type: "button", class: "btn small ghost", text: "Remove" });
    pick.addEventListener("click", function () { file.click(); });
    clear.addEventListener("click", function () { var old = state[p + "pic"]; state[p + "pic"] = ""; syncUI(); changed(0); dropWindowPic(old); });
    file.addEventListener("change", function () {
      var f = file.files[0];
      file.value = "";
      if (!f) return;
      keepWindowFile(f, function (id, src, nm) {
        var old = state[p + "pic"];
        state[p + "pic"] = id;
        if (state[p + "shape"] === "Off") state[p + "shape"] = "Cloud";
        syncUI(); changed(0); dropWindowPic(old);
        say(src.frames.length > 1 ? nm + ": a GIF with " + src.frames.length + " frames in window " + n : nm + " is in window " + n);
      });
    });
    binders.push(function () {
      var id = state[p + "pic"], src = id && WIN_SRC[id];
      name.textContent = !id ? "no picture yet" : src ? (src.name || "picture") + (src.frames.length > 1 ? " (GIF)" : "") : "picture (loading...)";
    });
    return el("div", { class: "winbox" }, [
      el("h3", { text: "Window " + n }),
      select({ k: p + "shape", l: "Shape", o: C.WIN_SHAPES }),
      el("div", { class: "field filepick" }, [pick, clear, name, file]),
      select({ k: p + "pos", l: "Where", o: C.WIN_POS }),
      slider({ k: p + "dx", l: "Move it left / right", lo: -50, hi: 50, st: 1, u: "%" }),
      slider({ k: p + "dy", l: "Move it up / down", lo: -50, hi: 50, st: 1, u: "%" }),
      slider({ k: p + "size", l: "Size", lo: 15, hi: 95, st: 5, u: "%" }),
      slider({ k: p + "zoom", l: "Picture zoom", lo: 100, hi: 300, st: 5, u: "%" }),
      slider({ k: p + "px", l: "Picture inside: left / right", lo: -100, hi: 100, st: 5, u: "%" }),
      slider({ k: p + "py", l: "Picture inside: up / down", lo: -100, hi: 100, st: 5, u: "%" }),
      select({ k: p + "rim", l: "Edge", o: C.WIN_RIMS })]);
  }

  // ------------------------------------------------------------------ the settings (like the desktop app's snapshot)
  var state = {}, kindOff = {};
  function worldOf(base) { return C.THEMES[base][0]; }
  function themeCols(base) { return C.THEMES[base][1].map(function (c) { return c.slice(); }); }
  function isCustom() { return JSON.stringify(state.cols) !== JSON.stringify(themeCols(state.base)); }
  function snapshot() {
    var S = {};
    Object.keys(state).forEach(function (k) { S[k] = state[k]; });
    S.cols = state.cols.map(function (c) { return c.slice(); });
    S.kinds = C.WORLDS[worldOf(state.base)].filter(function (n) { return !kindOff[n]; });
    S.zones = state.zones.slice();
    return S;
  }
  function apply(S0, quiet) {
    var S = Object.assign({}, C.DEFAULTS, S0), base = C.THEMES[S.base] ? S.base : "pink";
    state = {};
    Object.keys(C.DEFAULTS).forEach(function (k) { if (k !== "surprise_style" && k !== "kinds") state[k] = S[k]; });
    state.base = base;
    state.mine = knownMine(state.mine);           // (an old favourite may name pictures that are gone)
    var cols = Array.isArray(S.cols) && S.cols.length >= 3 && S.cols.length <= 8 ? S.cols : themeCols(base);   // (3, or more: a flag's)
    state.cols = cols.map(function (c) { return [0, 1, 2].map(function (i) { return Math.max(0, Math.min(255, Math.round(+c[i]) || 0)); }); });
    state.seed = Math.max(1, parseInt(S.seed, 10) || 1);
    state.zones = (Array.isArray(S.zones) ? S.zones : []).filter(function (z) { return C.ZONES.some(function (q) { return q[0] === z; }); });
    C.WORLDS[worldOf(base)].forEach(function (n) { kindOff[n] = !(S.kinds === null || S.kinds === undefined || S.kinds.indexOf(n) >= 0); });
    syncUI();
    if (!quiet) changed(0);
  }

  // ------------------------------------------------------------------ the controls
  var PANELS = [
    ["colours", "Colours", [
      { t: "themes" }, { t: "flags" }, { t: "colours" },
      { t: "slider", k: "smooth", l: "Gradient inside the waves", lo: 0, hi: 100, st: 5, u: "%" },
      { t: "slider", k: "wave_shade", l: "Light and shade in each wave", lo: 0, hi: 100, st: 5, u: "%" },
      { t: "note", l: "Gradient inside the waves blends the bands into one smooth gradient (a soft change). Light and shade makes every wave light at its top and deeper below, like a ribbon." },
      { t: "slider", k: "waves", l: "How many waves", lo: 0, hi: 14, st: 1 },
      { t: "slider", k: "wave", l: "How wavy the waves are", lo: 20, hi: 220, st: 10, u: "%" },
      { t: "select", k: "wave_edge", l: "Wave edge colour", o: C.WAVE_EDGES },
      { t: "colour", k: "wave_edge_rgb", l: "My edge colour (pick it, then choose \"My colour\" above)", sel: "wave_edge" },
      { t: "select", k: "wave_fx", l: "Wave edge effect", o: C.WAVE_FX },
      { t: "slider", k: "wave_glow", l: "Wave edge glow (neon)", lo: 0, hi: 100, st: 5, u: "%" },
      { t: "slider", k: "wave_edge_w", l: "Wave edge thickness (0 = no edge)", lo: 0, hi: 300, st: 10, u: "%" },
      { t: "note", l: "The wave edge is the light line along the top of every wave. Like the theme is the old look (neon green in Arcade, cyan in Cyberpunk). Rainbow, Holographic and Dichroic change its colour as it goes up and down; Glossy adds a white shine." }]],
    ["stickers", "Stickers", [
      { t: "slider", k: "size", l: "How big the stickers are", lo: 40, hi: 250, st: 5, u: "%" },
      { t: "slider", k: "big", l: "How many stickers", lo: 0, hi: 200, st: 5, u: "%" },
      { t: "slider", k: "huge", l: "Big stickers (0 = none)", lo: 0, hi: 200, st: 10, u: "%" },
      { t: "slider", k: "tiny", l: "How many tiny stickers", lo: 0, hi: 200, st: 5, u: "%" },
      { t: "check", k: "faces", l: "Cute faces" },
      { t: "select", k: "outline", l: "Outline colour", o: C.OUTLINES },
      { t: "select", k: "outline_fx", l: "Outline effect", o: C.OUTLINE_FX },
      { t: "kinds" }]],
    ["sheen", "Sheen", [
      { t: "note", l: "Mix them as you like - 0 means off." },
      { t: "slider", k: "holo", l: "Holographic (rainbow foil)", lo: 0, hi: 100, st: 5, u: "%" },
      { t: "select", k: "foil_on", l: "Foil on", o: C.FOIL_ON },
      { t: "slider", k: "glass", l: "Glass (see-through stickers)", lo: 0, hi: 100, st: 5, u: "%" },
      { t: "slider", k: "shine", l: "Shiny (gloss and glints)", lo: 0, hi: 100, st: 5, u: "%" },
      { t: "slider", k: "chrome", l: "Chrome (metal stickers)", lo: 0, hi: 100, st: 5, u: "%" },
      { t: "slider", k: "glitter", l: "Glitter dust", lo: 0, hi: 100, st: 5, u: "%" }]],
    ["looks", "Looks", [
      { t: "note", l: "Pretty on Cyberpunk, Arcade, Space and Night." },
      { t: "slider", k: "scan", l: "Scanlines", lo: 0, hi: 100, st: 5, u: "%" },
      { t: "slider", k: "split", l: "Red / blue colour split", lo: 0, hi: 100, st: 5, u: "%" },
      { t: "slider", k: "glitch", l: "Glitch strips", lo: 0, hi: 100, st: 5, u: "%" },
      { t: "slider", k: "grain", l: "Film grain", lo: 0, hi: 100, st: 5, u: "%" },
      { t: "slider", k: "vig", l: "Dark corners", lo: 0, hi: 100, st: 5, u: "%" },
      { t: "check", k: "horizon", l: "Synthwave sun with a glowing grid" },
      { t: "select", k: "scene", l: "Big scene behind the stickers", o: C.SCENES },
      { t: "select", k: "scene_cols", l: "Scene colours", o: C.SCENE_COLOURS },
      { t: "select", k: "scene_stk", l: "Stickers with a scene", o: C.SCENE_STICKERS },
      { t: "note", l: "Little worlds like the Snow village, Aquarium and Fairy garden sit at the bottom - inside the glitter jar when it is on." },
      { t: "head", l: "My own mix (pick \"My own mix\" as the scene)" },
      { t: "select", k: "scene_sky", l: "Sky (top)", o: C.SCENE_SKY },
      { t: "select", k: "scene_mid", l: "In the middle", o: C.SCENE_MID },
      { t: "select", k: "scene_gnd", l: "Ground (bottom)", o: C.SCENE_GND },
      { t: "select", k: "scene_fx", l: "Extra on top", o: C.SCENE_FX },
      { t: "button", l: "Retro CRT look", set: { scan: 55, split: 45, glitch: 25, grain: 25, vig: 30 } }]],
    ["paper", "Paper", [
      { t: "note", l: "Straight lines like writing paper. They sit between the waves and the stickers." },
      { t: "select", k: "paper", l: "Style", o: C.PAPER_STYLES },
      { t: "select", k: "paper_col", l: "Colour", o: C.PAPER_COLOURS },
      { t: "slider", k: "paper_gap", l: "Space between the lines (on a 1080 picture)", lo: 20, hi: 140, st: 2, u: " px" },
      { t: "slider", k: "paper_str", l: "How strong the lines are", lo: 5, hi: 100, st: 5, u: "%" },
      { t: "slider", k: "paper_thick", l: "How thick the lines are", lo: 50, hi: 300, st: 10, u: "%" },
      { t: "note", l: "Handwriting = solid top and bottom line with a dashed one in the middle. School = blue lines with a red margin." }]],
    ["tag", "Name tag", [
      { t: "text", k: "tag", l: "Little name tag (leave empty for none)", max: 40, ph: "for example: Hello <3" },
      { t: "select", k: "tag_pos", l: "Where", o: C.TAG_POS },
      { t: "slider", k: "tag_size", l: "Tag size", lo: 50, hi: 300, st: 10, u: "%" },
      { t: "slider", k: "tag_y", l: "Move it up or down", lo: -40, hi: 40, st: 1, u: "%" },
      { t: "select", k: "tag_fx", l: "Border effect", o: C.OUTLINE_FX },
      { t: "slider", k: "tag_x", l: "Move it left / right", lo: -45, hi: 45, st: 1, u: "%" },
      { t: "select", k: "tag_layer", l: "With a frame", o: C.TAG_LAYERS },
      { t: "select", k: "logo", l: "Logo next to the name", o: C.LOGOS, names: { "My PNG file": "My own picture" } },
      { t: "select", k: "logo_side", l: "Logo side", o: ["Left", "Right"] },
      { t: "logo" },
      { t: "note", l: "A logo with no text (empty name) makes a round badge. <3 makes a little heart, * a gold sparkle." }]],
    ["card", "Card", [
      { t: "check", k: "card", l: "Show the desk card" },
      { t: "select", k: "card_pos", l: "Where", o: C.CARD_POS },
      { t: "slider", k: "card_y", l: "Move it up or down", lo: -40, hi: 40, st: 1, u: "%" },
      { t: "check", k: "phone_safe", l: "On a phone picture: keep the tag and card clear of the clock and the app dock" },
      { t: "note", l: "The card also moves out of the name tag's way when they would meet." },
      { t: "select", k: "card_style", l: "Paper", o: C.CARD_STYLES },
      { t: "select", k: "card_deco", l: "Decoration", o: C.CARD_DECOS },
      { t: "check", k: "card_tape", l: "Washi tape" },
      { t: "slider", k: "card_size", l: "Card size", lo: 50, hi: 170, st: 5, u: "%" },
      { t: "slider", k: "card_tilt", l: "Tilt", lo: -8, hi: 8, st: 1, u: "\u00b0" },
      { t: "head", l: "Photo note (a photo or GIF on top - choose \"Photo note\" as the paper)" },
      { t: "photo" },
      { t: "slider", k: "card_zoom", l: "Photo zoom", lo: 100, hi: 300, st: 5, u: "%" },
      { t: "slider", k: "card_px", l: "Photo: left / right", lo: -100, hi: 100, st: 5, u: "%" },
      { t: "slider", k: "card_py", l: "Photo: up / down", lo: -100, hi: 100, st: 5, u: "%" },
      { t: "head", l: "On the note" },
      { t: "check", k: "card_date", l: "Today's date and the week (the live wallpaper changes it every day)" },
      { t: "select", k: "card_date_lang", l: "Date language", o: C.DATE_LANGS },
      { t: "check", k: "show_msg", l: "Encouragement" },
      { t: "check", k: "show_mood", l: "Mood row" },
      { t: "select", k: "card_faces", l: "Mood faces", o: C.CARD_FACES, names: { "My pictures": "My pictures (from the Mine tab)" } },
      { t: "check", k: "show_rem", l: "Reminders" },
      { t: "select", k: "card_msg", l: "Words", o: C.MSG_NAMES },
      { t: "text", k: "card_own", l: "Or your own words (| = new line)", max: 120, ph: "YOU GOT THIS|ONE STEP AT A TIME" },
      { t: "text", k: "mood_words", l: "Mood words (5, with commas)", max: 80 },
      { t: "text", k: "rem1", l: "Reminder 1", max: 40 }, { t: "text", k: "rem2", l: "Reminder 2", max: 40 },
      { t: "text", k: "rem3", l: "Reminder 3", max: 40 }, { t: "text", k: "rem4", l: "Reminder 4", max: 40 }]],
    ["pattern", "Pattern", [
      { t: "head", l: "Pattern (behind the stickers)" },
      { t: "select", k: "pattern", l: "Style", o: C.PATTERNS },
      { t: "select", k: "pattern_col", l: "Colour", o: C.DECO_COLOURS.concat(["My colour"]) },
      { t: "colour", k: "pattern_rgb", l: "My colour (pick it, then choose \"My colour\" above)", sel: "pattern_col" },
      { t: "select", k: "pattern_sheen", l: "Pattern sheen", o: C.FRAME_SHEENS },
      { t: "slider", k: "pattern_size", l: "Pattern size", lo: 30, hi: 250, st: 10, u: "%" },
      { t: "slider", k: "pattern_str", l: "Pattern strength", lo: 5, hi: 100, st: 5, u: "%" },
      { t: "head", l: "Frame (around the edge)" },
      { t: "select", k: "frame", l: "Style", o: C.FRAMES, names: { "Fancy gold": "Fancy (gold, silver, rainbow ...)" } },
      { t: "select", k: "frame_col", l: "Colour", o: C.DECO_COLOURS.concat(["My colour"]) },
      { t: "colour", k: "frame_rgb", l: "My frame colour (the Fancy frame: pick \"My colour\" as its metal)", sel: "frame_col" },
      { t: "slider", k: "frame_w", l: "Frame width", lo: 30, hi: 250, st: 10, u: "%" },
      { t: "check", k: "frame_under", l: "Live wallpaper: the frame under the glitter jar's water" },
      { t: "note", l: "Trading card puts the name tag's words on its name plate (at the bottom, or on top). Game console, Retro TV and Fancy make the whole picture their screen." },
      { t: "select", k: "frame_sheen", l: "Frame sheen (the new frames)", o: C.FRAME_SHEENS },
      { t: "select", k: "frame_metal", l: "Fancy frame: metal", o: C.FRAME_METALS },
      { t: "select", k: "frame_orn", l: "Fancy frame: ornaments", o: C.FRAME_ORNAMENTS },
      { t: "select", k: "frame_orn_mid", l: "Fancy frame: the middle ornament (the phone's camera is there)", o: C.ORN_MID },
      { t: "slider", k: "frame_orn_size", l: "Fancy frame: ornament size", lo: 50, hi: 250, st: 10, u: "%" },
      { t: "button", l: "Shuffle the ornaments", fn: function () { state.frame_orn_seed = 1 + Math.floor(Math.random() * 99999); } }]],
    ["mine", "Mine", [
      { t: "note", l: "Your own pictures become stickers. A picture with a see-through background (PNG) is cut out along its outline. Make a sticker from a photo cuts a real sticker out of your photo of it (best on a plain table or blanket)." },
      { t: "mine" },
      { t: "slider", k: "mine_share", l: "How many of the big stickers are yours", lo: 0, hi: 100, st: 5, u: "%" },
      { t: "check", k: "mine_tiny", l: "Use them for the tiny stickers too" },
      { t: "check", k: "mine_all", l: "Show every one of my pictures (each once before any comes again - Shuffle deals them anew)" },
      { t: "note", l: "Your pictures stay in this browser - they are not uploaded anywhere and are left out of links." }]],
    ["windows", "Windows", [
      { t: "note", l: "Cut-out windows (a cloud, a heart, a rainbow ...) with your own picture or GIF inside - a GIF plays on the live wallpaper. Your pictures stay in this app: they are never in links." },
      { t: "window", n: 1 }, { t: "window", n: 2 }, { t: "window", n: 3 },
      { t: "check", k: "win_float", l: "The windows float gently" },
      { t: "check", k: "win_calm", l: "Keep the stickers out of the windows" }]],
    ["live", "Live", [{ t: "live" }]],
    ["extras", "Extras", [{ t: "zones" }, { t: "favs" }, { t: "share" }]]
  ];
  var binders = [];                          // functions that copy the settings into the controls
  var uid = 0;
  function nid() { return "c" + (++uid); }

  function fillRange(inp) {                  // the coloured part of a slider's track
    inp.style.setProperty("--p", (100 * (inp.value - inp.min) / (inp.max - inp.min)) + "%");
  }
  function slider(it) {
    var id = nid(), out = el("output", { for: id }), inp = el("input", { type: "range", id: id, min: it.lo, max: it.hi, step: it.st });
    inp.addEventListener("input", function () { state[it.k] = +inp.value; out.textContent = inp.value + (it.u || ""); fillRange(inp); changed(); });
    binders.push(function () { inp.value = state[it.k]; out.textContent = inp.value + (it.u || ""); fillRange(inp); });
    return el("div", { class: "field slider" }, [el("div", { class: "row" }, [el("label", { for: id, text: it.l }), out]), inp]);
  }
  function check(it, target, onChange) {
    var id = nid(), inp = el("input", { type: "checkbox", id: id });
    inp.addEventListener("change", function () {
      if (onChange) onChange(inp.checked); else { state[it.k] = inp.checked; changed(); }
    });
    if (!onChange) binders.push(function () { inp.checked = !!state[it.k]; });
    return el("label", { class: "check", for: id }, [inp, el("span", { class: "box", "aria-hidden": "true" }), el("span", { text: it.l })]);
  }
  function select(it) {
    var id = nid(), sel = el("select", { id: id });
    it.o.forEach(function (v) { sel.appendChild(el("option", { value: v, text: (it.names && it.names[v]) || v })); });
    sel.addEventListener("change", function () {
      state[it.k] = sel.value;
      if (it.k === "logo" && sel.value === "My PNG file" && !state.logo_file) $("#logo-file").click();
      changed();
    });
    binders.push(function () { sel.value = state[it.k]; if (sel.value !== state[it.k]) sel.selectedIndex = 0; });
    return el("div", { class: "field" }, [el("label", { for: id, text: it.l }), sel]);
  }
  function colourPick(it) {                  // a colour picker; picking a colour also switches its list to "My colour"
    var id = nid(), inp = el("input", { type: "color", id: id });
    inp.addEventListener("input", function () { state[it.k] = inp.value; if (it.sel) state[it.sel] = "My colour"; syncUI(); changed(); });
    binders.push(function () { inp.value = state[it.k] || "#ff9ecf"; });
    return el("div", { class: "field colour" }, [inp, el("label", { for: id, text: it.l })]);
  }
  function text(it) {
    var id = nid(), inp = el("input", { type: "text", id: id, maxlength: it.max || 60, placeholder: it.ph || "", autocomplete: "off", spellcheck: "false" });
    inp.addEventListener("input", function () { state[it.k] = inp.value; changed(350); });
    binders.push(function () { if (document.activeElement !== inp) inp.value = state[it.k] || ""; });
    return el("div", { class: "field" }, [el("label", { for: id, text: it.l }), inp]);
  }

  function themesBox() {
    var box = el("div", { class: "themes", role: "group", "aria-label": "Theme" });
    C.THEME_NAMES.forEach(function (name) {
      var cols = C.THEMES[name][1], b = el("button", { type: "button", class: "theme", "aria-pressed": "false",
        style: "--c1:" + C.hexc(cols[0]) + ";--c2:" + C.hexc(cols[1]) + ";--c3:" + C.hexc(cols[2]) }, [el("span", { class: "sw", "aria-hidden": "true" }), el("span", { text: cap(name) })]);
      b.addEventListener("click", function () {
        state.base = name;
        state.cols = themeCols(name);
        state.flag = ""; state.stripes = false;
        syncUI();
        changed(0);
      });
      binders.push(function () { b.setAttribute("aria-pressed", String(state.base === name && !isCustom())); });
      box.appendChild(b);
    });
    return el("div", {}, [el("h3", { text: "Theme" }), box]);
  }
  // pride flags: a flag's colours become the gradient, and with stripes on every wave is one of its stripes (the theme's
  // sticker colours stay)
  function useFlag(name) {
    state.cols = C.flagColours(name, !!state.flag_pastel);
    state.flag = name; state.stripes = true; state.waves = state.cols.length;
    syncUI(); changed(0);
  }
  function flagsBox() {
    var box = el("div", { class: "themes flags", role: "group", "aria-label": "Pride flag colours" });
    C.PRIDE_FLAGS.forEach(function (f) {
      var n = f[1].length, stops = f[1].map(function (hx, i) { return hx + " " + (100 * i / n).toFixed(2) + "% " + (100 * (i + 1) / n).toFixed(2) + "%"; });
      var b = el("button", { type: "button", class: "theme", "aria-pressed": "false" }, [
        el("span", { class: "sw", "aria-hidden": "true", style: "background:linear-gradient(180deg," + stops.join(",") + ")" }), el("span", { text: f[0] })]);
      b.addEventListener("click", function () { useFlag(f[0]); });
      binders.push(function () { b.setAttribute("aria-pressed", String(state.flag === f[0])); });
      box.appendChild(b);
    });
    var soft = check({ l: "Pastel (softer) flag colours" }, null, function (on) { state.flag_pastel = on; if (state.flag) useFlag(state.flag); else changed(); });
    binders.push(function () { soft.querySelector("input").checked = !!state.flag_pastel; });
    return el("div", {}, [el("h3", { text: "Pride flag colours" }), box, soft,
      el("p", { class: "note", text: "A flag makes the waves its stripes, one wave a stripe (change How many waves for more). Your theme's sticker colours stay; the Theme colours button goes back." })]);
  }
  function coloursBox() {
    var row = el("div", { class: "cols" }), pickers = el("div", { class: "cols" }), shownN = -1;
    function name(i, n) { return i === 0 ? "Top" : i === n - 1 ? "Bottom" : n === 3 ? "Middle" : String(i + 1); }
    binders.push(function () {
      var n = state.cols.length;
      if (n !== shownN) {                    // (a flag can have more colours: a picker for each)
        shownN = n;
        pickers.innerHTML = "";
        state.cols.forEach(function (c, i) {
          var id = nid(), inp = el("input", { type: "color", id: id });
          inp.addEventListener("input", function () { state.cols[i] = C.unhex(inp.value); state.flag = ""; syncUI(); changed(); });
          pickers.appendChild(el("div", { class: "colour" }, [inp, el("label", { for: id, text: name(i, n) })]));
        });
      }
      Array.prototype.forEach.call(pickers.querySelectorAll("input"), function (inp, i) { inp.value = C.hexc(state.cols[i]); });
    });
    var more = el("button", { type: "button", class: "btn small ghost", text: "+ a colour" }), fewer = el("button", { type: "button", class: "btn small ghost", text: "- a colour" });
    more.addEventListener("click", function () { state.cols.push(state.cols[state.cols.length - 1].slice()); state.flag = ""; syncUI(); changed(0); });
    fewer.addEventListener("click", function () { state.cols.pop(); state.flag = ""; syncUI(); changed(0); });
    binders.push(function () { more.disabled = state.cols.length >= 8; fewer.disabled = state.cols.length <= 3; });
    var reset = el("button", { type: "button", class: "btn small", text: "Theme colours" });
    reset.addEventListener("click", function () { state.cols = themeCols(state.base); state.flag = ""; state.stripes = false; syncUI(); changed(0); });
    binders.push(function () { reset.disabled = !isCustom() && !state.stripes; });
    row.appendChild(more); row.appendChild(fewer); row.appendChild(reset);
    return el("div", {}, [el("h3", { text: "Your gradient colours" }), pickers, row,
      check({ k: "stripes", l: "Stripes: every wave one of the colours, like a flag" })]);
  }
  function kindsBox() {
    var box = el("div", { class: "kinds" }), wrap = el("div", {}, [el("h3", { text: "What to draw" }), box]), shown = null;
    binders.push(function () {
      var world = worldOf(state.base);
      if (shown !== world) {
        shown = world;
        box.innerHTML = "";
        C.WORLDS[world].forEach(function (n) {
          box.appendChild(check({ l: n }, null, function (on) { kindOff[n] = !on; changed(); }));
        });
      }
      Array.prototype.forEach.call(box.querySelectorAll("input"), function (inp, i) { inp.checked = !kindOff[C.WORLDS[world][i]]; });
    });
    return wrap;
  }
  function logoBox() {
    var name = el("span", { class: "muted" }), file = el("input", { type: "file", id: "logo-file", accept: "image/*", class: "hidden-file" });
    var btn = el("button", { type: "button", class: "btn small", text: "Choose my own picture..." });
    btn.addEventListener("click", function () { file.click(); });
    file.addEventListener("change", function () {
      var f = file.files[0];
      if (!f) return;
      addImageFile(f).then(function (r) {
        state.logo_file = r.id; state.logo = "My PNG file";
        syncUI(); changed(0);
        if (!r.kept) say("the logo works now, but this browser had no room to keep it for next time");
      }, function (e) { say("logo problem: " + e.message); });
      file.value = "";
    });
    binders.push(function () { name.textContent = imageName(state.logo_file) || "no picture chosen"; });
    return el("div", { class: "field filepick" }, [btn, name, file]);
  }
  function mineBox() {
    var list = el("ul", { class: "mine-list" }), file = el("input", { type: "file", accept: "image/*", multiple: true, class: "hidden-file", id: "mine-file" });
    var add = el("button", { type: "button", class: "btn small", text: "Add pictures..." }), clear = el("button", { type: "button", class: "btn small ghost", text: "Use none" });
    var all = el("button", { type: "button", class: "btn small ghost", text: "Use all" });
    var make = el("button", { type: "button", class: "btn small", text: "Make a sticker from a photo..." }), photo = el("input", { type: "file", accept: "image/*", class: "hidden-file", id: "maker-file" });
    function ids() { return (state.mine || "").split("|").filter(function (x) { return x; }); }
    add.addEventListener("click", function () { file.click(); });
    make.addEventListener("click", function () { photo.click(); });
    photo.addEventListener("change", function () {
      var f = photo.files[0];
      photo.value = "";
      if (f) stickerMaker(f, function (r) {
        state.mine = ids().concat([r.id]).join("|");
        syncUI(); changed(0);
        if (!r.kept) say("your sticker works now, but this browser had no room to keep it for next time");
      });
    });
    clear.addEventListener("click", function () { state.mine = ""; syncUI(); changed(0); });          // (nothing is deleted)
    all.addEventListener("click", function () { state.mine = imageIds().join("|"); syncUI(); changed(0); });
    var evenOn = check({ l: "Even out the light when I add pictures (for photos of real stickers)" }, null, function (on) { store.set("cw_even_add", on); });
    evenOn.querySelector("input").checked = !!store.get("cw_even_add", false);
    file.addEventListener("change", function () {
      var files = Array.prototype.slice.call(file.files), full = false, even = !!store.get("cw_even_add", false);
      file.value = "";
      say("adding " + files.length + " picture" + (files.length === 1 ? "" : "s") + "...");
      files.reduce(function (p, f) {
        return p.then(function () {
          return addImageFile(f).then(function (r) {
            state.mine = ids().concat([r.id]).join("|");
            if (!r.kept) full = true;
            if (even && r.kept) return evenPicture(r.id);
          }, function (e) { say(f.name + ": " + e.message); });
        });
      }, Promise.resolve()).then(function () {
        syncUI(); changed(0);
        if (full) say("your pictures work now, but this browser had no room to keep them all for next time");
      });
    });
    binders.push(function () {
      list.innerHTML = "";
      var on = {};
      ids().forEach(function (id) { on[id] = 1; });
      imageIds().forEach(function (id) {
        var im = C.IMAGES[id], thumb = el("canvas", { class: "thumb", "aria-hidden": "true" });
        var tickId = nid(), tick = el("input", { type: "checkbox", id: tickId });
        tick.checked = !!on[id];
        tick.addEventListener("change", function () {
          state.mine = tick.checked ? ids().concat([id]).join("|") : ids().filter(function (x) { return x !== id; }).join("|");
          syncUI(); changed(0);
        });
        var use = el("label", { class: "check", for: tickId, title: "Use it in this wallpaper" }, [tick, el("span", { class: "box", "aria-hidden": "true" }),
          el("span", { class: "sr-only", text: "Use " + (imageName(id) || "this picture") + " in this wallpaper" })]);
        if (im) {
          var t = C.shrinkImage(im.w, im.h, im.px, 64);
          thumb.width = t.w; thumb.height = t.h;
          thumb.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(t.px.buffer.slice(0)), t.w, t.h), 0, 0);
        }
        var rm = el("button", { type: "button", class: "btn tiny ghost", text: "Delete", "aria-label": "Delete " + (imageName(id) || "this picture") + " for good" });
        rm.addEventListener("click", function () {              // (asks once more: deleting is for good)
          if (!rm.dataset.sure) {
            rm.dataset.sure = "1"; rm.textContent = "Tap again to delete";
            setTimeout(function () { if (rm.isConnected) { delete rm.dataset.sure; rm.textContent = "Delete"; } }, 4000);
            return;
          }
          var n = imageName(id) || "the picture";
          deletePicture(id); syncUI(); changed(0); say("deleted " + n);
        });
        var ev = el("button", { type: "button", class: "btn tiny ghost", text: "Even light", "aria-label": "Even out the light on " + (imageName(id) || "this picture") + " (one more pass each time)" });
        ev.addEventListener("click", function () {
          ev.disabled = true;
          evenPicture(id).then(function () { syncUI(); changed(0); }, function (e) { say("could not change it: " + e.message); syncUI(); });
        });
        var acts = [ev], passes = im && im.even ? im.even : 0;
        if (passes) {
          var og = el("button", { type: "button", class: "btn tiny ghost", text: "Original", "aria-label": "Back to the original " + (imageName(id) || "picture") });
          og.addEventListener("click", function () {
            og.disabled = true;
            originalPicture(id).then(function () { syncUI(); changed(0); }, function (e) { say("could not change it: " + e.message); syncUI(); });
          });
          acts.push(og);
        }
        acts.push(rm);
        list.appendChild(el("li", { class: on[id] ? "" : "off" }, [use, thumb, el("span", { text: (imageName(id) || "(picture not loaded)") + (passes ? " · even light" + (passes > 1 ? " x" + passes : "") : "") }),
                                        el("div", { class: "acts" }, acts)]));
      });
      if (!imageIds().length) list.appendChild(el("li", { class: "muted", text: "No pictures yet." }));
      clear.disabled = !ids().length;
      all.disabled = !imageIds().length || ids().length === imageIds().length;
    });
    return el("div", {}, [
      el("p", { class: "note", text: "All your pictures stay here. Tick the ones this wallpaper uses - a favourite remembers which are ticked. Delete takes a picture away for good." }),
      list, el("div", { class: "row gap wrap" }, [add, make, all, clear, file, photo]), evenOn]);
  }
  // ------------------------------------------------------------------ make a sticker from a photo of a real one
  // The photo is cut out here (js/cutout.js): by itself (the table is learnt from the photo's edges), as a circle or a
  // rounded square, or along a line drawn round it with a finger (stickers on a sheet of the same colour). Its colours
  // are put right (an orange lamp, a dim room), with a cartoon look and a white edge if wanted. The sticker joins your
  // pictures; the photo itself is not kept. One photo can give many stickers (a sticker sheet): cut, add, cut the next.
  var MAKER_MODES = [["auto", "By itself"], ["circle", "Circle"], ["rounded", "Rounded square"], ["draw", "Draw around it"]];
  var MAKER_HINTS = {
    auto: "Tap your sticker if a different one is picked. Drag a box round it to look only there.",
    circle: "Drag a box round the round sticker.",
    rounded: "Drag a box round the sticker.",
    draw: "Draw round the sticker with your finger, close to its edge."
  };
  function canvasOf(w, h) { var c = el("canvas"); c.width = w; c.height = h; return c; }
  function whiteEdge(cv, r) {                 // a white sticker edge r pixels wide round a cut-out
    if (r < 1) return cv;
    var sil = canvasOf(cv.width, cv.height), sg = sil.getContext("2d"), out = canvasOf(cv.width + 2 * r, cv.height + 2 * r), g = out.getContext("2d"), k, a;
    sg.drawImage(cv, 0, 0);
    sg.globalCompositeOperation = "source-in"; sg.fillStyle = "#fff"; sg.fillRect(0, 0, cv.width, cv.height);
    for (k = 0; k < 48; k++) { a = k / 48 * 2 * Math.PI; g.drawImage(sil, r + r * Math.cos(a), r + r * Math.sin(a)); }
    for (k = 0; k < 24; k++) { a = (k + 0.5) / 24 * 2 * Math.PI; g.drawImage(sil, r + 0.6 * r * Math.cos(a), r + 0.6 * r * Math.sin(a)); }
    g.drawImage(cv, r, r);
    return out;
  }
  function stickerMaker(file, onAdd) {
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () { URL.revokeObjectURL(url); open(); };
    img.onerror = function () { URL.revokeObjectURL(url); say("this file is not a picture the browser can read"); };
    img.src = url;
    function open() {
      var k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));   // (a sticker sheet: each sticker is small in it)
      var photo = canvasOf(Math.max(8, Math.round(img.naturalWidth * k)), Math.max(8, Math.round(img.naturalHeight * k)));
      photo.getContext("2d").drawImage(img, 0, 0, photo.width, photo.height);
      var vk = Math.min(1, 900 / Math.max(photo.width, photo.height)), view = canvasOf(Math.round(photo.width * vk), Math.round(photo.height * vk));
      view.className = "sm-photo";
      var vg = view.getContext("2d"), res = el("canvas", { class: "sm-result", "aria-label": "Your sticker" });
      var st = { mode: "auto", box: null, at: null, lasso: null, cut: 50, edge: 0, fix: 100, cartoon: 40, even: true };
      var cutRes = null, final = null, timer = 0, hint = el("p", { class: "note" }), info = el("p", { class: "note sm-info", "aria-live": "polite" });
      var nameIn = el("input", { type: "text", maxlength: 40, autocomplete: "off", spellcheck: "false", id: nid() });
      var base = file.name.replace(/\.[^.]+$/, ""), made = 0;
      if (!base || /^(PXL|IMG|DSC|PANO|Screenshot|image|photo)|\d{5,}|^\d+$/i.test(base)) base = "My sticker";   // (not a camera's file name)
      nameIn.value = base;
      function drawView(live) {               // the photo with the box, the line or the tapped point on it
        var W = view.width, H = view.height;
        vg.drawImage(photo, 0, 0, W, H);
        vg.lineWidth = Math.max(2, W / 200);
        var b = live && live.box || st.box, P = live && live.lasso || (st.mode === "draw" ? st.lasso : null);
        if (b && st.mode !== "draw") {
          vg.fillStyle = "rgba(40, 10, 30, .35)";
          vg.fillRect(0, 0, W, b[1] * H); vg.fillRect(0, b[3] * H, W, H - b[3] * H);
          vg.fillRect(0, b[1] * H, b[0] * W, (b[3] - b[1]) * H); vg.fillRect(b[2] * W, b[1] * H, W - b[2] * W, (b[3] - b[1]) * H);
          vg.setLineDash([10, 7]); vg.strokeStyle = "#fff";
          vg.beginPath();
          if (st.mode === "circle") vg.ellipse((b[0] + b[2]) / 2 * W, (b[1] + b[3]) / 2 * H, (b[2] - b[0]) / 2 * W, (b[3] - b[1]) / 2 * H, 0, 0, 2 * Math.PI);
          else vg.rect(b[0] * W, b[1] * H, (b[2] - b[0]) * W, (b[3] - b[1]) * H);
          vg.stroke(); vg.setLineDash([]);
        }
        if (P && P.length > 1) {
          vg.strokeStyle = "#ff5fa2"; vg.lineWidth = Math.max(3, W / 130); vg.lineJoin = vg.lineCap = "round";
          vg.beginPath();
          P.forEach(function (q, i) { if (i) vg.lineTo(q[0] * W, q[1] * H); else vg.moveTo(q[0] * W, q[1] * H); });
          if (!live) vg.closePath();
          vg.stroke();
        }
        if (st.mode === "auto" && st.at) {
          var bb = st.box || [0, 0, 1, 1], x = (bb[0] + st.at[0] * (bb[2] - bb[0])) * W, y = (bb[1] + st.at[1] * (bb[3] - bb[1])) * H, r = Math.max(6, W / 70);
          vg.fillStyle = "#ff5fa2"; vg.strokeStyle = "#fff"; vg.lineWidth = Math.max(2, W / 300);
          vg.beginPath(); vg.arc(x, y, r, 0, 2 * Math.PI); vg.fill(); vg.stroke();
        }
      }
      function showResult() {                 // the colours, the edge, and the sticker on a checked background
        if (!cutRes) { final = null; res.width = res.height = 1; add.disabled = true; return; }
        var lit = st.even ? C.evenLight(cutRes.canvas, {}).canvas : cutRes.canvas;   // (the light even, as if scanned)
        var fixed = C.fixColours(lit, { balance: st.fix / 100, cartoon: st.cartoon / 100 });
        final = whiteEdge(fixed, Math.round(st.edge / 100 * 0.05 * Math.max(fixed.width, fixed.height)));
        res.width = final.width; res.height = final.height;
        res.getContext("2d").drawImage(final, 0, 0);
        add.disabled = false;
      }
      function recut(colourOnly) {
        clearTimeout(timer);
        info.textContent = "working...";
        timer = setTimeout(function () {
          if (!colourOnly || !cutRes) {
            var o = { work: 700, max: 600, tol: st.cut <= 50 ? 0.35 + 0.65 * st.cut / 50 : 1 + (st.cut - 50) / 50 };
            cutRes = null;
            if (st.mode === "draw") {         // (only the part round the line, so it is made from all the photo's pixels there)
              if (st.lasso) {
                var xs = st.lasso.map(function (q) { return q[0]; }), ys = st.lasso.map(function (q) { return q[1]; });
                var b = [Math.max(0, Math.min.apply(null, xs) - 0.02), Math.max(0, Math.min.apply(null, ys) - 0.02), Math.min(1, Math.max.apply(null, xs) + 0.02), Math.min(1, Math.max.apply(null, ys) + 0.02)];
                o.box = b;
                o.lasso = st.lasso.map(function (q) { return [(q[0] - b[0]) / (b[2] - b[0]), (q[1] - b[1]) / (b[3] - b[1])]; });
                cutRes = C.cutSticker(photo, o);
              }
            }
            else if (st.mode !== "auto") { o.shape = st.mode; o.box = st.box || [0, 0, 1, 1]; cutRes = C.cutSticker(photo, o); }
            else { if (st.box) o.box = st.box; if (st.at) o.at = st.at; cutRes = C.cutSticker(photo, o); }
          }
          showResult();
          info.textContent = cutRes ? "" : st.mode === "draw" ? "Draw round your sticker on the photo." : "Nothing found here - try another way, or drag a box round it.";
        }, 150);
      }
      // touching the photo: a tap picks the sticker, a drag makes a box (or draws the line)
      var down = null;
      function frac(e) { var r = view.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))]; }
      view.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        try { view.setPointerCapture(e.pointerId); } catch (err) { /* (not needed everywhere) */ }
        down = { p: frac(e), x: e.clientX, y: e.clientY, drag: false, pts: [frac(e)] };
      });
      view.addEventListener("pointermove", function (e) {
        if (!down) return;
        if (!down.drag && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) down.drag = true;
        if (!down.drag) return;
        var q = frac(e);
        if (st.mode === "draw") { down.pts.push(q); drawView({ lasso: down.pts }); }
        else drawView({ box: [Math.min(down.p[0], q[0]), Math.min(down.p[1], q[1]), Math.max(down.p[0], q[0]), Math.max(down.p[1], q[1])] });
      });
      function up(e) {
        if (!down) return;
        var d = down, q = frac(e);
        down = null;
        if (d.drag && st.mode === "draw") {
          if (d.pts.length > 5) st.lasso = d.pts;
        } else if (d.drag) {
          var b = [Math.min(d.p[0], q[0]), Math.min(d.p[1], q[1]), Math.max(d.p[0], q[0]), Math.max(d.p[1], q[1])];
          if (b[2] - b[0] > 0.03 && b[3] - b[1] > 0.03) { st.box = b; st.at = null; }
        } else if (st.mode === "auto") {      // a tap: this sticker (in the box, or the whole photo again if outside it)
          var bb = st.box;
          if (bb && (q[0] < bb[0] || q[0] > bb[2] || q[1] < bb[1] || q[1] > bb[3])) { st.box = null; bb = null; }
          bb = bb || [0, 0, 1, 1];
          st.at = [(q[0] - bb[0]) / (bb[2] - bb[0]), (q[1] - bb[1]) / (bb[3] - bb[1])];
        } else return drawView();
        drawView(); recut();
      }
      view.addEventListener("pointerup", up);
      view.addEventListener("pointercancel", function () { down = null; drawView(); });
      // the controls
      var modes = el("div", { class: "sm-modes", role: "group", "aria-label": "How to cut it out" });
      MAKER_MODES.forEach(function (m) {
        var b = el("button", { type: "button", class: "btn small", "aria-pressed": "false", text: m[1] });
        b.addEventListener("click", function () { st.mode = m[0]; syncModes(); drawView(); recut(); });
        modes.appendChild(b);
      });
      function syncModes() {
        Array.prototype.forEach.call(modes.children, function (b, i) { b.setAttribute("aria-pressed", String(MAKER_MODES[i][0] === st.mode)); });
        hint.textContent = MAKER_HINTS[st.mode];
        cutSl.hidden = st.mode !== "auto";
      }
      function mslider(label, key, lo, hi, step, colourOnly) {
        var id = nid(), out = el("output", { for: id }), inp = el("input", { type: "range", id: id, min: lo, max: hi, step: step });
        inp.value = st[key]; out.textContent = st[key] + "%"; fillRange(inp);
        inp.addEventListener("input", function () { st[key] = +inp.value; out.textContent = inp.value + "%"; fillRange(inp); recut(colourOnly); });
        return el("div", { class: "field slider" }, [el("div", { class: "row" }, [el("label", { for: id, text: label }), out]), inp]);
      }
      var cutSl = mslider("How much to cut away", "cut", 0, 100, 5, false);
      var whole = el("button", { type: "button", class: "btn tiny ghost", text: "Start again" });
      whole.addEventListener("click", function () { st.box = null; st.at = null; st.lasso = null; drawView(); recut(); });
      var add = el("button", { type: "button", class: "btn primary", text: "Add to my pictures" });
      var done = el("button", { type: "button", class: "btn", text: "Done" }), x = el("button", { type: "button", class: "btn tiny ghost", text: "Close", "aria-label": "Close the sticker maker" });
      var wrap = el("div", { class: "sm", role: "dialog", "aria-modal": "true", "aria-label": "Make a sticker from a photo" }, [
        el("div", { class: "sm-card" }, [
          el("div", { class: "sm-head" }, [el("h3", { text: "Make a sticker from a photo" }), x]),
          modes, hint, view, el("div", { class: "row gap wrap" }, [whole]),
          el("h3", { text: "Your sticker" }), res, info,
          cutSl,
          (function () {
            var c2 = check({ l: "Even out the light (as if it was scanned)" }, null, function (on) { st.even = on; recut(true); });
            c2.querySelector("input").checked = true;
            return c2;
          })(),
          mslider("White sticker edge", "edge", 0, 100, 5, true),
          mslider("Fix the colours (an orange lamp, a dim room)", "fix", 0, 100, 5, true),
          mslider("Cartoon look", "cartoon", 0, 100, 5, true),
          el("div", { class: "field" }, [el("label", { for: nameIn.id, text: "Name" }), nameIn]),
          el("div", { class: "row gap wrap" }, [add, done])])]);
      add.addEventListener("click", function () {
        if (!final) return;
        add.disabled = true;
        info.textContent = "adding...";
        addImageURL(final.toDataURL("image/png"), nameIn.value.trim() || base).then(function (r) {
          made++;
          onAdd(r);
          info.textContent = "Added to your pictures! Cut another one from this photo, or tap Done.";
          st.box = null; st.at = null; st.lasso = null;
          nameIn.value = base + " " + (made + 1);
          drawView();
          add.disabled = false;
        }, function (e) { info.textContent = "could not add it: " + e.message; add.disabled = false; });
      });
      function close() { document.removeEventListener("keydown", onKey); wrap.remove(); document.body.classList.remove("sm-open"); }
      function onKey(e) { if (e.key === "Escape") close(); }
      done.addEventListener("click", close);
      x.addEventListener("click", close);
      document.addEventListener("keydown", onKey);
      document.body.appendChild(wrap);
      document.body.classList.add("sm-open");
      syncModes(); drawView(); recut();
      x.focus();
    }
  }
  function zonesBox() {
    var box = el("div", { class: "kinds" });
    C.ZONES.forEach(function (z) {
      var c = check({ l: z[0] }, null, function (on) {
        state.zones = state.zones.filter(function (x) { return x !== z[0]; });
        if (on) state.zones.push(z[0]);
        changed();
      });
      binders.push(function () { c.querySelector("input").checked = state.zones.indexOf(z[0]) >= 0; });
      box.appendChild(c);
    });
    return el("div", {}, [el("h3", { text: "Keep these areas calm (no stickers)" }), box]);
  }
  function favsBox() {
    var nameId = nid(), name = el("input", { type: "text", id: nameId, maxlength: 60, placeholder: "a name", autocomplete: "off" });
    var save = el("button", { type: "button", class: "btn small", text: "Save" }), list = el("ul", { class: "fav-list" });
    var exp = el("button", { type: "button", class: "btn small ghost", text: "Export file" }), imp = el("button", { type: "button", class: "btn small ghost", text: "Import file..." });
    var file = el("input", { type: "file", accept: ".json,application/json", class: "hidden-file" });
    function favs() { return store.get("cw_favs", {}); }
    function refresh() {
      var d = favs(), names = Object.keys(d).sort(function (a, b) { return a.localeCompare(b); });
      list.innerHTML = "";
      names.forEach(function (n) {
        var load = el("button", { type: "button", class: "btn tiny", text: "Load", "aria-label": "Load " + n });
        var del = el("button", { type: "button", class: "btn tiny ghost", text: "Delete", "aria-label": "Delete " + n });
        load.addEventListener("click", function () { name.value = n; apply(favs()[n]); say("loaded favourite '" + n + "'"); });
        del.addEventListener("click", function () { var f = favs(); delete f[n]; store.set("cw_favs", f); refresh(); });
        list.appendChild(el("li", {}, [el("span", { text: n }), load, del]));
      });
      if (!names.length) list.appendChild(el("li", { class: "muted", text: "Nothing saved yet." }));
      exp.disabled = !names.length;
    }
    save.addEventListener("click", function () {
      var n = name.value.trim();
      if (!n) { say("type a name for your favourite first"); name.focus(); return; }
      var f = favs();
      f[n] = snapshot();
      say(store.set("cw_favs", f) ? "saved favourite '" + n + "' in this browser" : "could not save - this browser's storage is full");
      refresh();
    });
    name.addEventListener("keydown", function (e) { if (e.key === "Enter") save.click(); });
    exp.addEventListener("click", function () {
      download(new Blob([JSON.stringify(favs(), null, 1)], { type: "application/json" }), "cute_wallpaper_favourites.json");
    });
    imp.addEventListener("click", function () { file.click(); });
    file.addEventListener("change", function () {
      var f = file.files[0];
      file.value = "";
      if (!f) return;
      f.text().then(function (txt) {
        var d = JSON.parse(txt), mine = favs(), n = 0;
        if (!d || typeof d !== "object" || Array.isArray(d)) throw new Error("not a favourites file");
        Object.keys(d).forEach(function (k) { if (d[k] && typeof d[k] === "object") { mine[k] = d[k]; n++; } });
        store.set("cw_favs", mine);
        refresh();
        say("imported " + n + " favourite" + (n === 1 ? "" : "s") + " (own pictures from the desktop app have to be added again)");
      }).catch(function (e) { say("could not import: " + e.message); });
    });
    refresh();
    return el("div", {}, [el("h3", { text: "Favourites" }),
      el("div", { class: "row gap" }, [el("label", { for: nameId, class: "sr-only", text: "Favourite name" }), name, save]), list,
      el("div", { class: "row gap" }, [exp, imp, file]),
      el("p", { class: "note", text: "Kept in this browser. The file works with the desktop app's cute_wallpaper_favourites.json too." })]);
  }
  function shareBox() {
    var b = el("button", { type: "button", class: "btn small", html: icon("link") + "<span>Copy a link to this design</span>" });
    b.addEventListener("click", function () { copyText(designLink(), "link copied - anyone with it sees this design"); });
    return el("div", {}, [el("h3", { text: "Share" }), b,
      el("p", { class: "note", text: "The same picture number gives the same picture, here and in the desktop app." })]);
  }

  // ---- the live tab
  var liveOpts = Object.assign({}, C.LIVE_DEFAULTS, store.get("cw_live", {}));
  var jarParts = [];                          // controls that only show with the glitter jar (or its water) on
  function syncJar() {
    jarParts.forEach(function (p) { p[0].hidden = !liveOpts.jar || (p[1] && !liveOpts.water); });
  }
  function liveBox() {
    function opt(k, v, stir) {
      liveOpts[k] = v;
      store.set("cw_live", liveOpts);
      if (livePlayer) { livePlayer.set(liveOpts); if (stir && liveOn) livePlayer.shake(0.8, 0); }
      syncJar();
    }
    function lslider(label, key, lo, hi, st, unit) {
      var id = nid(), inp = el("input", { type: "range", id: id, min: lo, max: hi, step: st }), out = el("output", { for: id });
      inp.addEventListener("input", function () { out.textContent = inp.value + unit; fillRange(inp); opt(key, +inp.value); });
      binders.push(function () { inp.value = liveOpts[key]; out.textContent = inp.value + unit; fillRange(inp); });
      return el("div", { class: "field slider" }, [el("div", { class: "row" }, [el("label", { for: id, text: label }), out]), inp]);
    }
    function choice(label, key, values, stir) {
      var id = nid(), sel = el("select", { id: id });
      values.forEach(function (v) { sel.appendChild(el("option", { value: String(v[0]), text: v[1] })); });
      sel.addEventListener("change", function () { opt(key, typeof values[0][0] === "number" ? +sel.value : sel.value, stir); });
      binders.push(function () { sel.value = String(liveOpts[key]); if (sel.selectedIndex < 0) sel.selectedIndex = 0; });
      return el("div", { class: "field" }, [el("label", { for: id, text: label }), sel]);
    }
    function lcheck(label, key, stir, after) {
      var c = check({ l: label }, null, function (on) { opt(key, on, stir); if (after) after(on); });
      binders.push(function () { c.querySelector("input").checked = !!liveOpts[key]; });
      return c;
    }
    function part(node, waterOnly) { jarParts.push([node, waterOnly]); return node; }
    var lv = lslider("How lively", "lively", 0, 100, 5, "%");

    // the glitter jar
    var swatches = el("div", { class: "swatches", role: "group", "aria-label": "Water colour" });
    C.WATER_COLOURS.forEach(function (wc) {
      var b = el("button", { type: "button", class: "swatch", style: "--c:" + wc[1], "aria-pressed": "false", "aria-label": wc[0], title: wc[0] });
      b.addEventListener("click", function () { opt("water_col", wc[1]); syncUI(); });
      binders.push(function () { b.setAttribute("aria-pressed", String(liveOpts.water_col === wc[1])); });
      swatches.appendChild(b);
    });
    var ownId = nid(), own = el("input", { type: "color", id: ownId });
    own.addEventListener("input", function () { opt("water_col", own.value); syncUI(); });
    binders.push(function () { own.value = liveOpts.water_col; });
    swatches.appendChild(el("div", { class: "colour" }, [own, el("label", { for: ownId, text: "Own" })]));
    function picks(all, key) {                // a row of check boxes that keeps a list like "star,heart" in liveOpts[key]
      var box = el("div", { class: "kinds" });
      all.forEach(function (sh) {
        var c = check({ l: sh[1] }, null, function (on) {
          var list = String(liveOpts[key]).split(",").filter(function (k) { return k && k !== sh[0]; });
          if (on) list.push(sh[0]);
          list.sort(function (a, b) { return all.findIndex(function (q) { return q[0] === a; }) - all.findIndex(function (q) { return q[0] === b; }); });
          opt(key, list.join(","), true);
        });
        binders.push(function () { c.querySelector("input").checked = String(liveOpts[key]).split(",").indexOf(sh[0]) >= 0; });
        box.appendChild(c);
      });
      return box;
    }
    var shapes = picks(C.JAR_SHAPES, "shapes"), trinkets = picks(C.TRINKETS, "tkinds"), finishes = picks(C.TRINKET_FINISHES, "tfinish");
    var shake = el("button", { type: "button", class: "btn primary", html: icon("jar") + "<span>Shake!</span>" });
    shake.addEventListener("click", function () { shakeNow(1.1); });
    var jarOn = lcheck("Glitter jar - water, glitter and cute sequins", "jar", true, function (on) { if (on && !liveOn) setLive(true); });
    jarOn.classList.add("big");
    var jarBox = el("div", { class: "jarbox" }, [
      lcheck("Water", "water"),
      part(el("div", {}, [el("h3", { text: "Water colour" }), swatches]), true),
      part(choice("Layers in the water", "layers", C.WATER_LAYERS, true), true),
      part(lslider("How strong the colour is", "water_str", 10, 100, 5, "%"), true),
      part(lslider("How full the jar is", "water_lvl", 50, 100, 5, "%"), true),
      part(lcheck("Shimmering light", "shimmer"), true),
      part(choice("Bubble colours", "bubble_col", C.BUBBLE_COLOURS, true), true),
      part(choice("Bubble shapes", "bubble_shape", C.BUBBLE_SHAPES, true), true),
      part(el("h3", { text: "Water effects" }), true),
      part(lcheck("Holographic shimmer", "water_holo"), true),
      part(lcheck("Colour-changing water (once round the rainbow a loop)", "water_shift"), true),
      part(lcheck("Sparkles in the water", "water_sparkle"), true),
      part(lcheck("Dichroic shimmer (on the phone it shifts when you tilt it)", "water_dichro"), true),
      part(lcheck("Light rays (sunbeams shining down through the water)", "water_rays"), true),
      part(lcheck("Floating glitter dust", "water_dust"), true),
      part(lcheck("Everything floats inside the water (the trinkets and sequins take its colour)", "in_water"), true),
      part(lslider("Shine on the pieces inside the water (so they are not too dark)", "in_shine", 0, 100, 5, "%"), true),
      choice("Glitter", "glitter", [[0, "Off"], [1, "A little"], [2, "Some"], [3, "Lots"]], true),
      choice("Cute sequins", "sequins", [[0, "Off"], [1, "A few"], [2, "Some"], [3, "Lots"]], true),
      el("h3", { text: "Sequin shapes" }), shapes,
      choice("Trinkets in the water", "trinkets", C.TRINKET_AMOUNTS, true),
      el("h3", { text: "Trinkets" }), trinkets,
      el("h3", { text: "Trinket finishes (mixed)" }), finishes,
      choice("Trinket outlines", "tr_fx", C.OUTLINE_FX.map(function (n) { return [n, n]; }), true),
      lcheck("My own pictures float in the jar too (from the Mine tab)", "jar_mine", true),
      choice("My pictures in the jar look like", "mine_style", [["charm", "Charms with a white edge"], ["keychain", "Keychains with a ring"]], true),
      choice("Glitter, sequin and trinket colours", "palette", C.JAR_PALETTES.map(function (n) { return [n, n]; }), true),
      choice("Depth of field (like a camera)", "dof", [[0, "Off"], [1, "Soft"], [2, "Dreamy"]], true),
      choice("Round light colours (depth of field)", "light_col", C.LIGHT_COLOURS, true),
      choice("After a shake", "settle", [["sink", "It sinks slowly to the bottom"], ["float", "It keeps floating"]], true),
      lcheck("Shake by itself once a loop", "autoshake"),
      el("div", { class: "row gap wrap" }, [shake]),
      el("p", { class: "note", text: "Shake it: wiggle the mouse fast over the picture, click or tap it, or shake your phone. On the live wallpaper the space bar works too." })]);
    part(jarBox);

    var blink = lcheck("Blinking faces", "blink"), sweep = lcheck("A soft light now and then", "sweep");
    var show = el("button", { type: "button", class: "btn", id: "b-live2", html: icon("play") + "<span>Show it moving</span>" });
    show.addEventListener("click", function () { setLive(!liveOn); });
    var open = el("button", { type: "button", class: "btn", html: icon("open") + "<span>Open full screen</span>" });
    open.addEventListener("click", function () { window.open(liveLink(), "_blank", "noopener"); });
    var copy = el("button", { type: "button", class: "btn", html: icon("link") + "<span>Copy live wallpaper link</span>" });
    copy.addEventListener("click", function () { copyText(liveLink(), "live wallpaper link copied"); });
    var rec = el("button", { type: "button", class: "btn", id: "b-record", html: icon("video") + "<span>Make a looping video</span>" });
    rec.addEventListener("click", recordVideo);
    if (!C.videoType()) { rec.disabled = true; rec.title = "this browser cannot record videos"; }
    binders.push(syncJar);
    var useIt = C.inApp ? [
      el("h3", { text: "Your phone's wallpaper" }),
      el("div", { class: "row gap wrap" }, [(function () {
        var b = el("button", { type: "button", class: "btn primary", id: "b-setwall2", html: icon("jar") + "<span>Set as my phone wallpaper</span>" });
        b.addEventListener("click", setPhoneWallpaper);
        return b;
      })()]),
      el("p", { class: "note", text: "It moves right on your home screen: shake the phone to stir the glitter, tilt it and the water stays level, tap an empty spot for a little shake. Change anything here and set it again to update it." }),
      el("div", { class: "row gap wrap" }, [copy, rec])
    ] : [
      el("h3", { text: "Use it as your wallpaper" }),
      el("div", { class: "row gap wrap" }, [open, copy, rec]),
      el("div", { class: "howto" }, [
        el("p", { html: "<b>Windows:</b> get the free app <i>Lively Wallpaper</i> (Microsoft Store), click <i>+</i> and paste the live wallpaper link." }),
        el("p", { html: "<b>Mac:</b> the free app <i>Plash</i> shows a website as your desktop - paste the same link." }),
        el("p", { html: "<b>Phone or anywhere else:</b> make a looping video (one loop, 16 to 48 seconds) and set it with a video wallpaper app." }),
        el("p", { class: "note", text: "The link opens the moving picture filling the whole window (double-click for full screen). Your own pictures are not in links." })])];
    return el("div", {}, [
      el("p", { class: "note", text: "Stickers bob, float, swim and blink, the waves roll and little things drift by." }),
      el("div", { class: "row gap wrap" }, [show]),
      el("h3", { text: "Glitter jar" }),
      jarOn, jarBox,
      el("h3", { text: "Movement" }),
      lv,
      choice("Speed", "speed", [[0.5, "Slow and dreamy"], [1, "Normal"], [1.5, "Quick"]]),
      choice("Waves", "wave_move", C.WAVE_MOVES),
      choice("Floating things", "particles", [[0, "Off"], [1, "A few"], [2, "Some"], [3, "Lots"]]),
      choice("Smoothness", "fps", [[24, "24 frames a second (light)"], [30, "30 frames a second"], [60, "60 frames a second (smoothest)"]]),
      blink, sweep].concat(useIt));
  }
  function shakeNow(s) {
    if (!liveOn) { setLive(true); return; }
    if (livePlayer) livePlayer.shake(s, Math.random() < 0.5 ? -1 : 1);
  }

  function buildUI() {
    var tabs = $("#tabs"), panels = $("#panels"), saved = store.get("cw_tab", "colours");
    PANELS.forEach(function (p, i) {
      var tid = "tab-" + p[0], pid = "panel-" + p[0];
      var tab = el("button", { type: "button", role: "tab", id: tid, "aria-controls": pid, "aria-selected": "false", tabindex: "-1", text: p[1] });
      var panel = el("div", { role: "tabpanel", id: pid, "aria-labelledby": tid, class: "tabpanel", hidden: true });
      p[2].forEach(function (it) {
        var node = it.t === "slider" ? slider(it) : it.t === "check" ? check(it) : it.t === "select" ? select(it) : it.t === "text" ? text(it)
          : it.t === "note" ? el("p", { class: "note", text: it.l }) : it.t === "head" ? el("h3", { text: it.l })
          : it.t === "button" ? (function () {
              var b = el("button", { type: "button", class: "btn small", text: it.l });
              b.addEventListener("click", function () { if (it.fn) it.fn(); else Object.assign(state, it.set); syncUI(); changed(0); });
              return el("div", { class: "row" }, [b]);
            })()
          : it.t === "themes" ? themesBox() : it.t === "colours" ? coloursBox() : it.t === "kinds" ? kindsBox() : it.t === "logo" ? logoBox()
          : it.t === "flags" ? flagsBox() : it.t === "mine" ? mineBox() : it.t === "zones" ? zonesBox() : it.t === "favs" ? favsBox() : it.t === "share" ? shareBox()
          : it.t === "live" ? liveBox() : it.t === "window" ? windowBox(it.n) : it.t === "colour" ? colourPick(it) : it.t === "photo" ? photoBox() : null;
        if (node) panel.appendChild(node);
      });
      tab.addEventListener("click", function () { showTab(p[0]); });
      tab.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        var next = PANELS[(i + d + PANELS.length) % PANELS.length][0];
        showTab(next);
        $("#tab-" + next).focus();
      });
      tabs.appendChild(tab);
      panels.appendChild(panel);
    });
    showTab(PANELS.some(function (p) { return p[0] === saved; }) ? saved : "colours");
  }
  function showTab(name) {
    PANELS.forEach(function (p) {
      var on = p[0] === name, tab = $("#tab-" + p[0]);
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
      $("#panel-" + p[0]).hidden = !on;
      if (on) tab.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
    store.set("cw_tab", name);
  }
  function syncUI() {
    binders.forEach(function (f) { f(); });
    $("#res").value = state.res;
    if ($("#res").value !== state.res) $("#res").value = "This screen";
    $("#seed").value = state.seed;
  }

  // ------------------------------------------------------------------ the preview
  var status = "", previewBusy = false, previewAgain = false, timer = 0, lastPic = null;
  function say(msg) { status = msg; $("#status").textContent = msg; }
  function sizeOf(S) { return C.parseSize(S.res); }
  function previewBox(size) {                // how big the preview is on the screen (CSS pixels) and in real pixels
    var frame = $("#frame"), maxW = frame.parentNode.clientWidth, maxH = Math.max(220, Math.min(window.innerHeight * 0.62, 720));
    var ar = size[0] / size[1], cw = Math.min(maxW, maxH * ar), ch = cw / ar;
    var px = Math.max(160, Math.min(1600, Math.round(cw * DPR)));
    return { cw: Math.round(cw), ch: Math.round(ch), px: px, py: Math.max(1, Math.round(px / ar)) };
  }
  function changed(delay) {
    updateWindows();
    updateCardPhoto();
    store.set("cw_current", snapshot());
    clearTimeout(timer);
    timer = setTimeout(drawPreview, delay === undefined ? 90 : delay);
    if (liveOn) scheduleLive();
  }
  function drawPreview() {
    if (previewBusy) { previewAgain = true; return; }
    previewBusy = true;
    var S = snapshot(), size = sizeOf(S), box = previewBox(size), t0 = performance.now();
    $("#frame").style.width = box.cw + "px";
    $("#frame").style.aspectRatio = size[0] + " / " + size[1];
    quick.request({ type: "render", S: S, size: size, k: box.px / size[0] }).then(function (r) {
      var cv = $("#still");
      cv.width = r.w; cv.height = r.h;
      cv.getContext("2d").putImageData(new ImageData(r.rgba, r.w, r.h), 0, 0);
      lastPic = r;
      var msg = "Picture number " + S.seed + " \u00b7 " + r.stickers + " stickers \u00b7 " + size[0] + " x " + size[1];
      if (r.logoError) msg += " \u00b7 logo problem: " + r.logoError;
      if (r.mineErrors && r.mineErrors.length) msg += " \u00b7 my sticker problem: " + r.mineErrors.slice(0, 2).join("; ");
      if (!busyMsg) say(msg);
      $("#frame").classList.remove("loading");
      $("#frame").setAttribute("data-ms", Math.round(performance.now() - t0));
    }, function (e) { say("oops: " + e.message); }).then(function () {
      previewBusy = false;
      if (previewAgain) { previewAgain = false; drawPreview(); }
    });
  }

  // ------------------------------------------------------------------ the live preview
  var liveOn = false, livePlayer = null, liveBusy = false, liveAgain = false, liveTimer = 0;
  function setLive(on) {
    liveOn = on;
    var b = $("#b-live"), b2 = $("#b-live2");
    [b, b2].forEach(function (x) {
      if (!x) return;
      x.setAttribute("aria-pressed", String(on));
      x.querySelector("svg").outerHTML = icon(on ? "pause" : "play");
      x.querySelector("span").textContent = on ? (x === b ? "Still" : "Stop moving") : (x === b ? "Live" : "Show it moving");
    });
    $("#livecv").hidden = !on;
    $("#b-shake").hidden = !on;
    if (on) buildLivePreview();
    else if (livePlayer) livePlayer.stop();
  }
  function scheduleLive() { clearTimeout(liveTimer); liveTimer = setTimeout(buildLivePreview, 450); }
  function buildLivePreview() {
    if (!liveOn) return;
    if (liveBusy) { liveAgain = true; return; }
    liveBusy = true;
    var S = snapshot(), size = sizeOf(S), box = previewBox(size), cv = $("#livecv");
    $("#frame").classList.add("making");
    big.request({ type: "live", S: S, size: [box.px, box.py] }).then(function (r) {
      if (!liveOn) return;
      cv.width = box.px; cv.height = box.py;
      if (!livePlayer) livePlayer = C.livePreview = new C.Live(cv);
      livePlayer.load(r.data);
      livePlayer.set(liveOpts);
      livePlayer.start();
    }, function (e) { say("oops: " + e.message); }).then(function () {
      liveBusy = false;
      $("#frame").classList.remove("making");
      if (liveAgain) { liveAgain = false; buildLivePreview(); }
    });
  }

  // ------------------------------------------------------------------ links
  function linkSettings(S, forLive) {
    var out = {};
    Object.keys(S).forEach(function (k) {
      if (k === "mine" || k === "logo_file" || /^(w[123]|card)_pic$/.test(k) || (forLive && k === "res")) return;
      if (JSON.stringify(S[k]) !== JSON.stringify(C.DEFAULTS[k])) out[k] = S[k];
    });
    if (JSON.stringify(out.cols) === JSON.stringify(themeCols(S.base))) delete out.cols;
    if (out.kinds && out.kinds.length === C.WORLDS[worldOf(S.base)].length) delete out.kinds;
    if (out.logo === "My PNG file") delete out.logo;
    return out;
  }
  function baseUrl() { return C.inApp ? "https://leaabukou-glitch.github.io/cute-wallpaper/" : location.href.split("#")[0]; }
  function designLink() { return baseUrl() + "#s=" + b64urlEncode(JSON.stringify(linkSettings(snapshot(), false))); }
  function liveLink() {
    var o = {};
    Object.keys(liveOpts).forEach(function (k) { if (liveOpts[k] !== C.LIVE_DEFAULTS[k]) o[k] = liveOpts[k]; });
    return baseUrl() + "#live=" + b64urlEncode(JSON.stringify({ s: linkSettings(snapshot(), true), o: o }));
  }
  function copyText(txt, done) {
    function fallback() { window.prompt("Copy this link:", txt); }
    if (C.inApp) { C.copyInApp(txt); say(done); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { say(done); }, fallback);
    else fallback();
  }

  // ------------------------------------------------------------------ making things: the full size picture and the video
  var busyMsg = false;
  function progress(f) {
    var p = $("#progress");
    p.hidden = f === null;
    if (f !== null) p.firstChild.style.width = Math.round(f * 100) + "%";
  }
  function fileName(S) { return "cute_wallpaper_" + (JSON.stringify(S.cols) === JSON.stringify(themeCols(S.base)) ? S.base : "custom") + "_" + S.seed; }
  function downloadPicture() {
    if (busyMsg) return;
    var S = snapshot(), size = sizeOf(S), btn = $("#b-download");
    busyMsg = true; btn.disabled = true;
    say("making the full size picture (" + size[0] + " x " + size[1] + ")...");
    progress(0);
    big.request({ type: "render", S: S, size: size, k: 1.0, progress: true }, function (m) {
      if (m.n) { say("making the full size picture... " + m.i + " / " + m.n + " stickers"); progress(m.i / m.n); }
    }).then(function (r) {
      var cv = el("canvas");
      cv.width = r.w; cv.height = r.h;
      cv.getContext("2d").putImageData(new ImageData(r.rgba, r.w, r.h), 0, 0);
      return new Promise(function (res) { cv.toBlob(res, "image/png"); });
    }).then(function (blob) {
      download(blob, fileName(S) + ".png");
      say("your picture is downloaded - set it as your wallpaper in your system settings");
    }, function (e) { say("oops: " + e.message); }).then(function () { busyMsg = false; btn.disabled = false; progress(null); });
  }
  function recordVideo() {
    if (busyMsg) return;
    var S = snapshot(), size = sizeOf(S), f = Math.min(1, 1920 / Math.max(size[0], size[1]));
    var vs = [Math.round(size[0] * f / 2) * 2, Math.round(size[1] * f / 2) * 2], btn = $("#b-record");
    busyMsg = true; btn.disabled = true;
    say("getting the video ready...");
    progress(0);
    var cv = el("canvas", { class: "offstage", "aria-hidden": "true" }), player = null;
    big.request({ type: "live", S: S, size: vs }).then(function (r) {
      cv.width = vs[0]; cv.height = vs[1];
      document.body.appendChild(cv);
      player = new C.Live(cv);
      player.load(r.data);
      player.set(liveOpts);
      return player.record(1, function (p) {
        say("recording one loop... " + Math.round(p * 100) + "% - please keep this tab open");
        progress(p);
      });
    }).then(function (blob) {
      download(blob, fileName(S) + "_live." + (blob.type.indexOf("mp4") >= 0 ? "mp4" : "webm"));
      say("your looping video is downloaded (" + vs[0] + " x " + vs[1] + ")");
    }, function (e) { say("oops: " + e.message); }).then(function () {
      if (player) player.stop();
      cv.remove();
      busyMsg = false; btn.disabled = false; progress(null);
    });
  }

  function setPhoneWallpaper() {              // (the Android app) the live wallpaper at the phone's size -> the phone
    if (busyMsg) return;
    var S = snapshot(), size = C.phoneSize();
    busyMsg = true;
    say("making your phone wallpaper (" + size[0] + " x " + size[1] + ")...");
    progress(0);
    big.request({ type: "live", S: S, size: size }).then(function (r) {
      say("handing it to your phone...");
      return C.packLive(r.data, liveOpts, function (p) { progress(p); });
    }).then(function (res) {
      say(res === "updated" ? "your phone wallpaper is updated - go and have a look :D" : "nearly there: tap Set wallpaper (home screen, or home and lock screen)");
    }, function (e) { say("oops: " + e.message); }).then(function () { busyMsg = false; progress(null); });
  }

  // ------------------------------------------------------------------ live wallpaper only (a #live= link)
  function liveOnly(hash) {
    var D = { s: {}, o: {} };
    try { D = JSON.parse(b64urlDecode(hash)); } catch (e) { /* a broken link: the default picture */ }
    document.documentElement.classList.add("live-only");
    $("#app").hidden = true;
    $("#wallpaper").hidden = false;
    document.title = "Cute live wallpaper";
    var cv = $("#wall"), player = C.livePreview = new C.Live(cv), opts = Object.assign({}, C.LIVE_DEFAULTS, D.o || {}), building = false, again = false, shown = "";
    player.set(opts);
    function wanted() {
      var w = Math.round(window.innerWidth * RDPR), h = Math.round(window.innerHeight * RDPR), f = Math.min(1, 2560 / Math.max(w, h));
      return [Math.max(64, Math.round(w * f)), Math.max(64, Math.round(h * f)), w, h];
    }
    function build() {
      if (building) { again = true; return; }
      var sz = wanted(), key = sz[0] + "x" + sz[1];
      if (key === shown) { cv.width = sz[2]; cv.height = sz[3]; player.draw(player.time()); return; }
      building = true;
      big.request({ type: "live", S: D.s || {}, size: [sz[0], sz[1]] }).then(function (r) {
        shown = key;
        cv.width = sz[2]; cv.height = sz[3];
        player.load(r.data);
        player.set(opts);
        player.start();
        $("#wall-loading").hidden = true;
      }, function () { $("#wall-loading").textContent = "Sorry - this live wallpaper could not be made."; }).then(function () {
        building = false;
        if (again) { again = false; build(); }
      });
    }
    var rt = 0;
    window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(build, 700); });
    C.watchShakes(cv, function (st, dir) { player.shake(st, dir); }, true);
    cv.addEventListener("dblclick", function () {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
    });
    var ids = (D.s && D.s.mine || "").split("|").filter(function (x) { return x; });
    (ids.length || (D.s && D.s.logo_file) ? loadStoredImages() : Promise.resolve()).then(build);
  }

  // ------------------------------------------------------------------ start
  function boot() {
    var hash = location.hash || "";
    window.addEventListener("hashchange", function () { if (/^#(live|s)=/.test(location.hash)) location.reload(); });
    if (hash.indexOf("#live=") === 0) { liveOnly(hash.slice(6)); return; }
    var res = $("#res");
    C.SIZES.forEach(function (s) { res.appendChild(el("option", { value: s, text: s === "This screen" ? "This screen (" + C.SCREEN[0] + " x " + C.SCREEN[1] + ")" : s })); });
    res.addEventListener("change", function () { state.res = res.value; changed(0); if (liveOn) scheduleLive(); });
    var seed = $("#seed");
    seed.addEventListener("change", function () { var n = parseInt(seed.value, 10); if (n > 0) { state.seed = n; changed(0); } else seed.value = state.seed; });
    var style = $("#surprise-style");
    C.SURPRISE_STYLES.forEach(function (s) { style.appendChild(el("option", { value: s, text: s })); });
    style.value = store.get("cw_style", "Calm");
    if (style.value !== store.get("cw_style", "Calm")) style.value = "Calm";
    style.addEventListener("change", function () { store.set("cw_style", style.value); say(STYLE_HINTS[style.value] + " - click Surprise me! to try it"); });
    $("#b-surprise").addEventListener("click", function () {   // (new colours: a flag's stripes are off again)
      apply(Object.assign(C.randomSettings(Object.assign(snapshot(), { surprise_style: style.value })), { stripes: false, flag: "" }));
    });
    $("#b-shuffle").addEventListener("click", function () { state.seed = C.random.randrange(1, 10000); syncUI(); changed(0); });
    $("#b-download").addEventListener("click", downloadPicture);
    if (C.inApp) {
      $("#b-setwall").hidden = false;
      $("#b-setwall").innerHTML = icon("jar") + "<span>Set as wallpaper</span>";
      $("#b-setwall").addEventListener("click", setPhoneWallpaper);
      $("#b-download").querySelector("span").textContent = "Save picture";
    }
    $("#b-live").addEventListener("click", function () { setLive(!liveOn); });
    $("#b-shake").innerHTML = icon("jar") + "<span>Shake!</span>";
    $("#b-shake").addEventListener("click", function () { shakeNow(1.1); });
    C.watchShakes($("#livecv"), function (st, dir) { if (liveOn && livePlayer) livePlayer.shake(st, dir); }, false);
    buildUI();
    var start = store.get("cw_current", null);
    if (hash.indexOf("#s=") === 0) {
      try { start = JSON.parse(b64urlDecode(hash.slice(3))); history.replaceState(null, "", baseUrl()); } catch (e) { /* keep the last design */ }
    }
    apply(start || {}, true);
    var rt = 0, lastW = window.innerWidth;
    window.addEventListener("resize", function () {
      if (Math.abs(window.innerWidth - lastW) < 8) return;
      lastW = window.innerWidth;
      clearTimeout(rt);
      rt = setTimeout(function () { changed(0); }, 250);
    });
    say("drawing...");
    loadStoredImages().then(function () { syncUI(); changed(0); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
