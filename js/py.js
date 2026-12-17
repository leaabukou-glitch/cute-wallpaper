/* py.js - little helpers that behave exactly like Python, so the web version draws the same pictures as
   the desktop app (cute_wallpaper_mega.py): the same picture number gives the same layout and colours.
   PyRandom is Python's random.Random (Mersenne Twister) with the same seeding and the same methods. */
"use strict";
var CW = self.CW || (self.CW = {});

(function (C) {
  // ---------------------------------------------------------------- Python's random.Random
  function PyRandom(seed) {
    this.mt = new Uint32Array(624);
    this.mti = 625;
    this.faces = true;                       // the sticker makers read rng.faces (like Python's sr.faces = ...)
    this.blink = false;                      // live wallpaper: draw the eyes closed
    if (seed === undefined) {
      var a = new Uint32Array(2);
      try { self.crypto.getRandomValues(a); } catch (e) { a[0] = Math.random() * 4294967296; a[1] = Date.now(); }
      seed = a[0] + (a[1] & 0x1fffff) * 4294967296;
    }
    this.seed(seed);
  }
  var P = PyRandom.prototype;

  P.initGenrand = function (s) {
    var mt = this.mt;
    mt[0] = s >>> 0;
    for (var i = 1; i < 624; i++) mt[i] = Math.imul(1812433253, mt[i - 1] ^ (mt[i - 1] >>> 30)) + i;
    this.mti = 624;
  };

  P.seed = function (n) {                    // random.Random(n) for a whole number n: the key is |n| in 32-bit pieces
    var v = Math.abs(Math.trunc(n)), key = [];
    if (v === 0) key.push(0);
    while (v > 0) { key.push(v % 4294967296); v = Math.floor(v / 4294967296); }
    var mt = this.mt, i = 1, j = 0, k, kl = key.length;
    this.initGenrand(19650218);
    for (k = Math.max(624, kl); k; k--) {
      mt[i] = (mt[i] ^ Math.imul(mt[i - 1] ^ (mt[i - 1] >>> 30), 1664525)) + key[j] + j;
      i++; j++;
      if (i >= 624) { mt[0] = mt[623]; i = 1; }
      if (j >= kl) j = 0;
    }
    for (k = 623; k; k--) {
      mt[i] = (mt[i] ^ Math.imul(mt[i - 1] ^ (mt[i - 1] >>> 30), 1566083941)) - i;
      i++;
      if (i >= 624) { mt[0] = mt[623]; i = 1; }
    }
    mt[0] = 0x80000000;
    this.mti = 624;
  };

  P.u32 = function () {
    var mt = this.mt, y, kk;
    if (this.mti >= 624) {
      for (kk = 0; kk < 227; kk++) {
        y = (mt[kk] & 0x80000000) | (mt[kk + 1] & 0x7fffffff);
        mt[kk] = mt[kk + 397] ^ (y >>> 1) ^ ((y & 1) ? 0x9908b0df : 0);
      }
      for (; kk < 623; kk++) {
        y = (mt[kk] & 0x80000000) | (mt[kk + 1] & 0x7fffffff);
        mt[kk] = mt[kk - 227] ^ (y >>> 1) ^ ((y & 1) ? 0x9908b0df : 0);
      }
      y = (mt[623] & 0x80000000) | (mt[0] & 0x7fffffff);
      mt[623] = mt[396] ^ (y >>> 1) ^ ((y & 1) ? 0x9908b0df : 0);
      this.mti = 0;
    }
    y = mt[this.mti++];
    y ^= (y >>> 11);
    y ^= (y << 7) & 0x9d2c5680;
    y ^= (y << 15) & 0xefc60000;
    y ^= (y >>> 18);
    return y >>> 0;
  };

  P.random = function () {
    var a = this.u32() >>> 5, b = this.u32() >>> 6;
    return (a * 67108864.0 + b) * (1.0 / 9007199254740992.0);
  };
  P.bits = function (k) { return this.u32() >>> (32 - k); };            // getrandbits(k) for 1 <= k <= 32
  P.below = function (n) {                                               // _randbelow(n)
    var k = 32 - Math.clz32(n), r = this.bits(k);
    while (r >= n) r = this.bits(k);
    return r;
  };
  P.choice = function (seq) { return seq[this.below(seq.length)]; };
  P.uniform = function (a, b) { return a + (b - a) * this.random(); };
  P.randrange = function (start, stop, step) {
    if (stop === undefined) return this.below(start);
    step = step || 1;
    var width = stop - start;
    if (step === 1) return start + this.below(width);
    return start + step * this.below(Math.floor((width + step - 1) / step));
  };
  P.randint = function (a, b) { return this.randrange(a, b + 1); };
  P.shuffle = function (x) {
    for (var i = x.length - 1; i > 0; i--) {
      var j = this.below(i + 1), t = x[i];
      x[i] = x[j]; x[j] = t;
    }
    return x;
  };
  P.bytes = function (n) {                   // getrandbits(8 * n).to_bytes(n, "little")
    var out = new Uint8Array(n), k = 8 * n, i = 0;
    while (k > 0) {
      var r = this.u32();
      if (k < 32) r = r >>> (32 - k);
      for (var b = 0; b < 4 && i < n; b++) { out[i++] = r & 255; r >>>= 8; }
      k -= 32;
    }
    return out;
  };
  C.PyRandom = PyRandom;
  C.random = new PyRandom();                 // like Python's module-level random (Surprise me!, new picture numbers)

  // ---------------------------------------------------------------- Python's number rules
  C.pyRound = function (x) {                 // round() rounds halves to the even number
    var f = Math.floor(x), d = x - f;
    if (d === 0.5) return (f % 2 === 0) ? f : f + 1;
    return Math.round(x);
  };
  C.pyMod = function (a, b) {                // a % b for floats (the answer has the sign of b)
    var m = a % b;
    if (m) { if ((b < 0) !== (m < 0)) m += b; }
    else m = (b < 0) ? -0 : 0;
    return m;
  };
  C.pyFloorDiv = function (vx, wx) {         // a // b for floats
    var mod = vx % wx, div = (vx - mod) / wx, fd;
    if (mod) { if ((wx < 0) !== (mod < 0)) { mod += wx; div -= 1.0; } }
    if (div) { fd = Math.floor(div); if (div - fd > 0.5) fd += 1.0; }
    else fd = 0;
    return fd;
  };

  // ---------------------------------------------------------------- colours
  C.WHITE = [255, 255, 255];
  C.INK = [92, 52, 72];
  C.BLUSH = [255, 140, 170];
  C.mix = function (a, b, t) {
    t = t < 0 ? 0.0 : t > 1 ? 1.0 : t;
    return [Math.trunc(a[0] + (b[0] - a[0]) * t + 0.5), Math.trunc(a[1] + (b[1] - a[1]) * t + 0.5), Math.trunc(a[2] + (b[2] - a[2]) * t + 0.5)];
  };
  C.darker = function (c, t) { return C.mix(c, [60, 30, 50], t === undefined ? 0.18 : t); };
  C.lerp3 = function (a, b, c, t) {
    t = t < 0 ? 0.0 : t > 1 ? 1.0 : t;
    return t < 0.5 ? C.mix(a, b, t * 2) : C.mix(b, c, t * 2 - 1);
  };
  C.luma = function (c) { return 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; };
  C.hexc = function (c) { return "#" + c.map(function (v) { return (v < 16 ? "0" : "") + v.toString(16); }).join(""); };
  C.unhex = function (s) { return [parseInt(s.substr(1, 2), 16), parseInt(s.substr(3, 2), 16), parseInt(s.substr(5, 2), 16)]; };
  C.hsvToRgb = function (h, s, v) {          // colorsys.hsv_to_rgb
    if (s === 0.0) return [v, v, v];
    var i = Math.trunc(h * 6.0), f = (h * 6.0) - i;
    var p = v * (1.0 - s), q = v * (1.0 - s * f), t = v * (1.0 - s * (1.0 - f));
    i = i % 6;
    if (i === 0) return [v, t, p];
    if (i === 1) return [q, v, p];
    if (i === 2) return [p, v, t];
    if (i === 3) return [p, q, v];
    if (i === 4) return [t, p, v];
    return [v, p, q];
  };
  C.sameCol = function (a, b) { return a[0] === b[0] && a[1] === b[1] && a[2] === b[2]; };
})(CW);
