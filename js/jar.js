/* jar.js - the glitter jar for the live wallpaper: coloured water with a softly rippling surface and shimmering light,
   glitter and cute holo sequins (stars, hearts, moons, flowers, dots, fish, butterflies, shells) that flutter down like
   falling leaves and settle on the bottom (or keep floating), bubbles, and a shake that stirs it all up again.
   Shake it with the mouse (wiggle it fast, or click), a finger, the space bar, by shaking the phone - or let it shake
   itself once a loop. Every movement is worked out from the time since the last shake, so a recorded loop (which
   starts with a shake and ends with everything settled) still repeats without a jump. Drawing only, in the page. */
"use strict";
(function (C) {
  var TAU = Math.PI * 2, PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, floor = Math.floor;
  var min = Math.min, max = Math.max, exp = Math.exp, pow = Math.pow, sqrt = Math.sqrt;
  function frac(x) { return x - floor(x); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function bounce(x, a, b, room, f) {         // past an edge: back in by part of how far it went over
    if (x < a) x = a + min(a - x, room) * f;
    else if (x > b) x = b - min(x - b, room) * f;
    return clamp(x, a, b);
  }
  function smooth(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function easeOut(x) { x = clamp(x, 0, 1); return 1 - (1 - x) * (1 - x) * (1 - x); }
  function bump(t) { return t <= 0 || t >= 1 ? 0 : sin(PI * t); }
  function fall(p) { return p - 0.85 * sin(TAU * p) / TAU; }      // a steady sink that starts and stops softly
  function edges(p, a, b) { return smooth(p / a) * smooth((1 - p) / b); }

  C.WATER_COLOURS = [["Clear", "#ebf5ff"], ["Pink", "#ff9ed1"], ["Lavender", "#c79eff"], ["Mint", "#8cf2d1"],
                     ["Sky blue", "#8ccbff"], ["Peach", "#ffc799"], ["Gold", "#ffdb73"], ["Night", "#38297a"]];
  C.JAR_SHAPES = [["star", "Stars"], ["heart", "Hearts"], ["moon", "Moons"], ["flower", "Flowers"], ["dot", "Dots"],
                  ["fish", "Fish"], ["butterfly", "Butterflies"], ["shell", "Shells"]];
  var PALETTES = {
    "Rainbow": ["#ff6eaa", "#ffcd50", "#6ee6be", "#6eb4ff", "#be8cff", "#ff8c6e", "#ebebf5"],
    "Pink and gold": ["#ff78af", "#ffaacd", "#ffd25f", "#f5b946", "#ffebf5", "#ff5f96"],
    "Ocean": ["#5ad7e6", "#3caadc", "#82f0d2", "#6e8cff", "#e1f0fa", "#aafff0"],
    "Galaxy": ["#965aff", "#eb5ad2", "#5078ff", "#e6e6ff", "#ffd76e", "#6e46c8"],
    "Gold and silver": ["#ffd76e", "#f5c046", "#ffe9a8", "#e8ecf4", "#c9d1e0", "#fff6dc"]
  };
  // pride flags: their stripes from the top down (the background's flag colours, layers in the water, glitter colours)
  C.PRIDE_FLAGS = [
    ["Trans", ["#5bcefa", "#f5a9b8", "#ffffff", "#f5a9b8", "#5bcefa"]],
    ["Rainbow pride", ["#e40303", "#ff8c00", "#ffed00", "#008026", "#24408e", "#732982"]],
    ["Lesbian", ["#d52d00", "#ff9a56", "#ffffff", "#d362a4", "#a30262"]],
    ["Gay", ["#078d70", "#26ceaa", "#98e8c1", "#ffffff", "#7bade2", "#5049cc", "#3d1a78"]],
    ["Bi", ["#d60270", "#d60270", "#9b4f96", "#0038a8", "#0038a8"]],
    ["Pan", ["#ff218c", "#ffd800", "#21b1ff"]],
    ["Nonbinary", ["#fcf434", "#ffffff", "#9c59d1", "#2c2c2c"]],
    ["Genderfluid", ["#ff76a4", "#ffffff", "#c011d7", "#000000", "#2f3cbe"]],
    ["Genderqueer", ["#b57edc", "#ffffff", "#4a8123"]],
    ["Agender", ["#000000", "#bcc4c7", "#ffffff", "#b7f684", "#ffffff", "#bcc4c7", "#000000"]],
    ["Demigirl", ["#7f7f7f", "#c4c4c4", "#fdadc8", "#ffffff", "#fdadc8", "#c4c4c4", "#7f7f7f"]],
    ["Demiboy", ["#7f7f7f", "#c4c4c4", "#9ad9eb", "#ffffff", "#9ad9eb", "#c4c4c4", "#7f7f7f"]],
    ["Asexual", ["#000000", "#a3a3a3", "#ffffff", "#800080"]],
    ["Aromantic", ["#3da542", "#a7d379", "#ffffff", "#a9a9a9", "#000000"]],
    ["Aroace", ["#e28c00", "#eccd00", "#ffffff", "#62aedc", "#203856"]]
  ];
  C.flagColours = function (name, pastel) {    // -> [[r, g, b], ...] (pastel: softer, a third of the way to white)
    var f = C.PRIDE_FLAGS.filter(function (q) { return q[0] === name; })[0];
    return f ? f[1].map(function (hx) { var c = rgb(hx); return pastel ? C.mix(c, [255, 255, 255], 0.35) : c; }) : null;
  };
  C.PRIDE_FLAGS.forEach(function (f) {          // glitter in a flag's colours (each colour once)
    PALETTES[f[0] + " flag"] = f[1].filter(function (hx, i) { return f[1].indexOf(hx) === i; });
  });
  C.JAR_PALETTES = Object.keys(PALETTES).concat(["Like the picture"]);
  C.JAR_DEFAULTS = { jar: false, water: true, water_col: "#8ccbff", water_str: 45, water_lvl: 90, shimmer: true,
                     glitter: 2, sequins: 2, shapes: "star,heart,moon,flower,dot,fish,butterfly,shell", palette: "Rainbow",
                     settle: "sink", autoshake: true, dof: 0, layers: 0,
                     trinkets: 0, tkinds: (C.TRINKETS || []).map(function (q) { return q[0]; }).join(","), jar_mine: false,
                     tfinish: "normal,clear,shiny,holo,glitter,pearl", mine_style: "charm", bubble_col: "clear",
                     bubble_shape: "round", water_holo: false, water_shift: false, water_sparkle: false, light_col: "palette",
                     tr_fx: "None", water_dichro: false, water_rays: false, water_dust: false, in_water: false, in_shine: 50 };
  C.LIGHT_COLOURS = [["palette", "Like the glitter"], ["rainbow", "Pastel rainbow (mixed)"], ["holo", "Holographic"]];
  var LIGHT_RAINBOW = [[255, 170, 215], [255, 200, 150], [255, 236, 140], [160, 240, 200], [150, 205, 255], [200, 170, 255]];
  C.BUBBLE_SHAPES = [["round", "Round"], ["heart", "Hearts"], ["star", "Stars"], ["balloon", "Little balloons"], ["mixed", "A mix of all"]];
  C.BUBBLE_COLOURS = [["clear", "Clear"], ["rainbow", "Pastel rainbow"], ["palette", "Like the glitter"]];
  var BUBBLE_RAINBOW = [[255, 110, 185], [255, 160, 90], [255, 215, 70], [90, 220, 150], [90, 175, 255], [165, 120, 255]];
  C.TRINKET_AMOUNTS = [[0, "Off"], [1, "A few"], [2, "Some"], [3, "Lots"]];
  C.WATER_LAYERS = [[0, "Plain"], [1, "Rainbow layers"], [2, "Layers in shades of the colour"]].concat(
    C.PRIDE_FLAGS.map(function (f, i) { return [3 + i, f[0] + " flag stripes"]; }));

  // ------------------------------------------------------------------ little pictures, drawn once
  function rgb(hex) { var n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function css(c, a) { return "rgba(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + "," + (a === undefined ? 1 : a) + ")"; }
  function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  var WHITE = [255, 255, 255], INK = [70, 40, 80];

  function shapePath(kind) {                 // a shape around (0, 0), about 1 across each way
    var p = new Path2D(), i, a;
    switch (kind) {
      case "star":
        for (i = 0; i < 10; i++) { a = -PI / 2 + i * PI / 5; var r = i % 2 ? 0.46 : 0.95; p[i ? "lineTo" : "moveTo"](r * cos(a), r * sin(a) + 0.06); }
        p.closePath(); break;
      case "heart":
        for (i = 0; i <= 48; i++) {
          a = i / 48 * TAU;
          var hx = 16 * pow(sin(a), 3), hy = -(13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a));
          p[i ? "lineTo" : "moveTo"](hx / 17.5, hy / 17.5 + 0.08);
        }
        p.closePath(); break;
      case "moon":
        p.arc(0, 0, 0.9, -PI * 0.62, PI * 0.62, true);
        p.arc(0.42, -0.2, 0.74, PI * 0.47, -PI * 0.7, false);
        p.closePath(); break;
      case "flower":
        for (i = 0; i < 5; i++) { a = -PI / 2 + i * TAU / 5; p.moveTo(0.5 * cos(a) + 0.42, 0.5 * sin(a)); p.arc(0.5 * cos(a), 0.5 * sin(a), 0.42, 0, TAU); }
        break;
      case "dot": p.arc(0, 0, 0.82, 0, TAU); break;
      case "fish":
        p.ellipse(-0.12, 0, 0.62, 0.42, 0, 0, TAU);
        p.moveTo(0.38, 0); p.lineTo(0.95, -0.42); p.quadraticCurveTo(0.8, 0, 0.95, 0.42); p.closePath(); break;
      case "butterfly":
        p.ellipse(-0.42, -0.3, 0.42, 0.36, -0.5, 0, TAU); p.ellipse(0.42, -0.3, 0.42, 0.36, 0.5, 0, TAU);
        p.ellipse(-0.3, 0.38, 0.3, 0.26, 0.6, 0, TAU); p.ellipse(0.3, 0.38, 0.3, 0.26, -0.6, 0, TAU);
        p.ellipse(0, 0.05, 0.1, 0.5, 0, 0, TAU); break;
      case "shell":
        p.moveTo(0, 0.82);
        for (i = 0; i <= 6; i++) {
          a = PI + i * PI / 6;
          var nx = 0.92 * cos(a), ny = 0.1 + 0.82 * sin(a), pa = PI + (i - 0.5) * PI / 6;
          if (i) p.quadraticCurveTo(1.05 * cos(pa), 0.1 + 0.95 * sin(pa), nx, ny); else p.lineTo(nx, ny);
        }
        p.closePath(); break;
      default: p.arc(0, 0, 0.9, 0, TAU);   // glitter: a little hexagon is drawn below
    }
    return p;
  }
  function hexPath() {
    var p = new Path2D();
    for (var i = 0; i < 6; i++) { var a = i * PI / 3 + PI / 6; p[i ? "lineTo" : "moveTo"](0.95 * cos(a), 0.95 * sin(a)); }
    p.closePath();
    return p;
  }
  var SP = 64, PAD = 10;                     // sequin pictures: 64 pixels across (+ room for a glow)
  function canvas(n) { var c = document.createElement("canvas"); c.width = c.height = n; return c; }
  function details(g, kind, col) {           // the little lines that make a shape cute
    g.lineCap = "round"; g.lineJoin = "round";
    if (kind === "dot") {                     // a sequin has a hole in the middle
      g.globalCompositeOperation = "destination-out";
      g.beginPath(); g.arc(0, 0, 0.17, 0, TAU); g.fill();
      g.globalCompositeOperation = "source-over";
    } else if (kind === "flower") {
      g.fillStyle = css(mixc(col, [255, 225, 120], 0.75));
      g.beginPath(); g.arc(0, 0, 0.27, 0, TAU); g.fill();
    } else if (kind === "fish") {
      g.fillStyle = css(INK, 0.8);
      g.beginPath(); g.arc(-0.42, -0.07, 0.085, 0, TAU); g.fill();
      g.strokeStyle = css(WHITE, 0.6); g.lineWidth = 0.06;
      g.beginPath(); g.arc(0.02, 0, 0.3, -0.9, 0.9); g.stroke();
    } else if (kind === "shell") {
      g.strokeStyle = css(mixc(col, INK, 0.35), 0.55); g.lineWidth = 0.06;
      for (var i = 1; i < 6; i++) { var a = PI + i * PI / 6; g.beginPath(); g.moveTo(0, 0.72); g.lineTo(0.78 * cos(a), 0.1 + 0.7 * sin(a)); g.stroke(); }
    } else if (kind === "butterfly") {
      g.strokeStyle = css(mixc(col, INK, 0.5), 0.8); g.lineWidth = 0.07;
      g.beginPath(); g.moveTo(-0.05, -0.42); g.quadraticCurveTo(-0.12, -0.7, -0.28, -0.78); g.moveTo(0.05, -0.42); g.quadraticCurveTo(0.12, -0.7, 0.28, -0.78); g.stroke();
    }
  }
  function sequinImage(kind, col, side) {    // side: "front" (shiny colour), "back" (pale silver), "flash" (white glow), "holo"
    var c = canvas(SP + 2 * PAD), g = c.getContext("2d"), r = SP / 2, path = kind === "glitter" ? hexPath() : shapePath(kind);
    g.translate(r + PAD, r + PAD);
    g.scale(r, r);
    if (side === "flash") {
      g.shadowColor = "rgba(255,255,255,0.9)"; g.shadowBlur = PAD * 0.9;
      g.fillStyle = "rgba(255,255,255,0.95)";
      g.fill(path);
      return c;
    }
    if (side === "holo") {
      var hg = g.createLinearGradient(-1, -1, 1, 1);
      ["#ff8fd0", "#ffe58a", "#8ff5c8", "#8fc8ff", "#d29bff", "#ff8fd0"].forEach(function (s, i) { hg.addColorStop(i / 5, s); });
      g.fillStyle = hg;
      g.fill(path);
      details(g, kind, col);
      return c;
    }
    var base = side === "back" ? mixc(col, [232, 236, 246], 0.72) : col;
    var lg = g.createLinearGradient(-0.8, -0.9, 0.7, 0.9);
    lg.addColorStop(0, css(mixc(base, WHITE, 0.62)));
    lg.addColorStop(0.45, css(base));
    lg.addColorStop(1, css(mixc(base, INK, 0.16)));
    g.fillStyle = lg;
    g.fill(path);
    if (kind === "star") { g.lineJoin = "round"; g.strokeStyle = lg; g.lineWidth = 0.2; g.stroke(path); }   // a plump star
    details(g, kind, base);
    if (kind !== "glitter") {
      g.save(); g.clip(path);
      g.strokeStyle = css(WHITE, 0.55); g.lineWidth = 0.13;
      if (kind !== "flower" && kind !== "butterfly") g.stroke(path);   // (their parts overlap: no rim inside)
      g.fillStyle = css(WHITE, 0.6);
      g.beginPath(); g.ellipse(-0.32, -0.38, 0.2, 0.11, -0.6, 0, TAU); g.fill();
      g.restore();
    }
    return c;
  }
  // depth of field: a picture made soft (sd = how soft, in the picture's own pixels), with room around it for the blur
  var canBlur = null;
  function blurImage(img, sd) {
    if (canBlur === null) canBlur = typeof canvas(1).getContext("2d").filter === "string";
    if (!canBlur || !sd) return img;          // (a browser without canvas filters keeps it sharp)
    var pad = Math.ceil(2.5 * sd), c = canvas(img.width + 2 * pad), g = c.getContext("2d");
    g.filter = "blur(" + sd + "px)";
    g.drawImage(img, pad, pad);
    return c;
  }
  var BK = 3;                                // bokeh pictures are drawn big (BK times a sequin's), so their rim stays crisp
  C.BOKEH_UNIT = SP * BK;                    // (a bokeh picture is drawn at size / this; the Android app needs it too)
  function bokehImage(col, holo) {           // a piece right in front of the camera: a round light with a brighter rim
    var n = (SP + 2 * PAD) * BK, c = canvas(n), g = c.getContext("2d"), m = n / 2, r = m - 4 * BK;
    var lc = mixc(col, WHITE, 0.2), rim = mixc(col, WHITE, 0.6);
    var rg = g.createRadialGradient(m, m, 0, m, m, r);
    rg.addColorStop(0, css(lc, 0.5)); rg.addColorStop(0.55, css(lc, 0.55)); rg.addColorStop(0.84, css(lc, 0.68));
    rg.addColorStop(0.93, css(rim, 0.95)); rg.addColorStop(0.975, css(rim, 0.75)); rg.addColorStop(1, css(lc, 0));
    g.fillStyle = rg;
    g.beginPath(); g.arc(m, m, r, 0, TAU); g.fill();
    if (holo && g.createConicGradient) {      // holographic: rainbow colours all round it
      var cg = g.createConicGradient(0, m, m);
      ["#ff8fd0", "#ffe58a", "#8ff5c8", "#8fc8ff", "#d29bff", "#ff8fd0"].forEach(function (s, i) { cg.addColorStop(i / 5, s); });
      g.globalCompositeOperation = "source-atop"; g.globalAlpha = 0.6;
      g.fillStyle = cg; g.fillRect(0, 0, n, n);
      g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    }
    return blurImage(c, 1.5);
  }
  var SOFT = { sequin: [0, 3, 6], glitter: [0, 10, 18] };   // how soft the pieces behind are (Soft, Dreamy)

  // trinkets are drawn three times as fine as sequins; TUNIT = how many of their picture's pixels make one "size"
  var TR = 3, TUNIT = SP * TR;
  var mineCv = {}, mineSil = {};
  function minePicture(g, id, style, fx) {       // your own picture as a little charm with a white edge (or a keychain)
    var im = C.IMAGES && C.IMAGES[id];
    if (!im) return;
    var c = mineCv[id], s = mineSil[id];
    if (!c || c.im !== im) {                  // (made again when the picture changed: its light evened out)
      c = mineCv[id] = document.createElement("canvas"); c.width = im.w; c.height = im.h; c.im = im;
      c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(im.px), im.w, im.h), 0, 0);
      s = mineSil[id] = document.createElement("canvas"); s.width = im.w; s.height = im.h;
      var sg = s.getContext("2d");
      sg.drawImage(c, 0, 0); sg.globalCompositeOperation = "source-in"; sg.fillStyle = "#fff"; sg.fillRect(0, 0, im.w, im.h);
    }
    var key = style === "keychain", room = key ? 1.38 : 1.8, k = room / max(im.w, im.h), pw = im.w * k, ph = im.h * k, e = 0.065;
    var cy = key ? 0.98 - ph / 2 : 0;          // a keychain: the picture hangs under a ring and a little chain
    fx = fx && fx !== "None" ? fx : "";
    g.save();
    g.shadowColor = fx === "Neon glow" ? css(C.neonOf(WHITE)) : "rgba(90,60,110,0.3)"; g.shadowBlur = fx === "Neon glow" ? 16 : 3;
    for (var a = 0; a < 12; a++) g.drawImage(s, -pw / 2 + e * cos(a * TAU / 12), cy - ph / 2 + e * sin(a * TAU / 12), pw, ph);
    g.restore();
    if (fx) {                                 // the edge in the chosen effect (only the edge is drawn so far)
      g.save(); g.globalCompositeOperation = "source-atop";
      g.fillStyle = C.edgeFx(g, fx, WHITE, 0, cy, max(pw, ph) / 2); g.fillRect(-1.6, -1.6, 3.2, 3.2);
      g.restore();
    }
    if (key) C.drawKeyring(g, cy - ph / 2 - 0.02);
    g.drawImage(c, -pw / 2, cy - ph / 2, pw, ph);
  }
  C.TRINKET_FINISHES = [["normal", "Normal"], ["clear", "Clear"], ["shiny", "Shiny"], ["holo", "Holo"], ["glitter", "Glitter"], ["pearl", "Pearl"]];
  var HOLO = ["#ff8fd0", "#ffe58a", "#8ff5c8", "#8fc8ff", "#d29bff", "#ff8fd0"];
  function finishing(c, finish, seed) {      // the finish laid over a trinket's own colours (only where it is)
    var g = c.getContext("2d"), n = c.width, i;
    g.setTransform(1, 0, 0, 1, 0, 0);         // (in the picture's own pixels)
    g.save();
    g.globalCompositeOperation = "source-atop";
    if (finish === "shiny" || finish === "clear") {   // a glossy band of light across it
      var lg = g.createLinearGradient(n * 0.15, n * 0.05, n * 0.75, n * 0.85);
      lg.addColorStop(0, "rgba(255,255,255,0)"); lg.addColorStop(0.32, "rgba(255,255,255," + (finish === "shiny" ? 0.5 : 0.38) + ")");
      lg.addColorStop(0.42, "rgba(255,255,255,0.08)"); lg.addColorStop(0.5, "rgba(255,255,255,0)"); lg.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = lg; g.fillRect(0, 0, n, n);
    } else if (finish === "holo") {          // rainbow foil
      var hg = g.createLinearGradient(0, 0, n, n);
      HOLO.concat(HOLO.slice(1)).forEach(function (q, j) { hg.addColorStop(j / 10, q); });
      g.globalAlpha = 0.5; g.fillStyle = hg; g.fillRect(0, 0, n, n);
    } else if (finish === "pearl") {         // a soft pink-white-blue shimmer
      var pg = g.createLinearGradient(0, n, n, 0);
      ["#ffb8e0", "#fff0fa", "#b8e4ff", "#f0dcff", "#ffc8ea", "#c8f0ff"].forEach(function (q, j) { pg.addColorStop(j / 5, q); });
      g.globalAlpha = 0.26; g.fillStyle = pg; g.fillRect(0, 0, n, n);
      var rg = g.createRadialGradient(n * 0.38, n * 0.32, 0, n * 0.38, n * 0.32, n * 0.3);   // a soft pearly glow
      rg.addColorStop(0, "rgba(255,255,255,0.45)"); rg.addColorStop(1, "rgba(255,255,255,0)");
      g.globalAlpha = 1; g.fillStyle = rg; g.fillRect(0, 0, n, n);
    } else if (finish === "glitter") {       // lots of tiny sparkling flakes
      var r = new C.PyRandom(seed), cols = ["#ffffff", "#ffffff", "#fff1a8", "#ffc4e6", "#c4f4ff"];
      for (i = 0; i < 260; i++) {
        g.globalAlpha = r.uniform(0.45, 0.95); g.fillStyle = r.choice(cols);
        var x = r.uniform(0, n), y = r.uniform(0, n), s = r.uniform(0.7, 1.8) * n / 252;
        g.fillRect(x - s, y - s, 2 * s, 2 * s);
      }
    }
    g.restore();
    if (finish === "shiny" || finish === "glitter" || finish === "holo") {   // and two little glints on top
      var sp = function (x, y, s) {
        g.save(); g.translate(x, y); g.fillStyle = "rgba(255,255,255,0.95)"; g.beginPath();
        for (var k = 0; k < 8; k++) { var a = k * PI / 4, rr = k % 2 ? 0.22 * s : s; g[k ? "lineTo" : "moveTo"](rr * cos(a - PI / 2), rr * sin(a - PI / 2)); }
        g.closePath(); g.fill(); g.restore();
      };
      sp(n * 0.36, n * 0.3, n * 0.05); sp(n * 0.62, n * 0.58, n * 0.03);
    }
  }
  function trinketBase(kind, col, back, finish, style, fx) {
    var n = (SP + 2 * PAD) * TR, c = canvas(n), g = c.getContext("2d");
    g.translate(n / 2, n / 2);
    g.scale(SP / 2 * TR, SP / 2 * TR);
    if (kind.indexOf("mine:") === 0) minePicture(g, kind.slice(5), style, fx);
    else C.drawTrinket(g, kind, col, back, finish === "clear", fx);
    if (finish && finish !== "normal") finishing(c, finish, kind.length * 131 + (back ? 7 : 3));
    return c;
  }
  function trinketImage(kind, col, side, finish, style, fx) {   // side as for sequinImage: "front", "back", "flash" or "holo"
    var c = trinketBase(kind, col, side === "back", side === "front" || side === "back" ? finish : "normal", style, fx), g;
    if (side === "front") return c;
    if (side === "back") {                   // its back: a little paler
      g = c.getContext("2d");
      g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(236,238,248,0.28)"; g.fillRect(0, 0, c.width, c.height);
      return c;
    }
    var n = c.width, s = canvas(n), sg = s.getContext("2d");
    sg.drawImage(c, 0, 0);
    sg.globalCompositeOperation = "source-in";
    if (side === "holo") {
      var hg = sg.createLinearGradient(0, 0, n, n);
      ["#ff8fd0", "#ffe58a", "#8ff5c8", "#8fc8ff", "#d29bff", "#ff8fd0"].forEach(function (q, i) { hg.addColorStop(i / 5, q); });
      sg.fillStyle = hg; sg.fillRect(0, 0, n, n);
      return s;
    }
    sg.fillStyle = "#fff"; sg.fillRect(0, 0, n, n);
    var o = canvas(n), og = o.getContext("2d");   // flash: a soft white glow of its outline (gentler than a sequin's)
    og.shadowColor = "rgba(255,255,255,0.9)"; og.shadowBlur = PAD * 0.9 * TR; og.globalAlpha = 0.5;
    og.drawImage(s, 0, 0);
    return o;
  }

  function bubbleStops(rg, col) {
    if (col) { rg.addColorStop(0, css(col, 0.22)); rg.addColorStop(0.75, css(col, 0.5)); rg.addColorStop(1, css(mixc(col, WHITE, 0.15), 1)); }
    else { rg.addColorStop(0, "rgba(255,255,255,0.04)"); rg.addColorStop(0.8, "rgba(255,255,255,0.22)"); rg.addColorStop(1, "rgba(255,255,255,0.75)"); }
  }
  function balloonImage(col) {               // a little balloon on a string (square, like the bubbles)
    var n = 48, c = canvas(n), g = c.getContext("2d");
    var lg = g.createRadialGradient(19, 12, 2, 24, 18, 17);
    lg.addColorStop(0, css(mixc(col, WHITE, 0.6))); lg.addColorStop(0.5, css(col)); lg.addColorStop(1, css(mixc(col, INK, 0.2)));
    g.fillStyle = lg; g.beginPath(); g.ellipse(24, 18, 12.5, 15, 0, 0, TAU); g.fill();
    g.fillStyle = css(mixc(col, INK, 0.2)); g.beginPath(); g.moveTo(21, 34.5); g.lineTo(27, 34.5); g.lineTo(24, 31); g.closePath(); g.fill();
    g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = 1.3; g.lineCap = "round";
    g.beginPath(); g.moveTo(24, 35); g.quadraticCurveTo(19.5, 40, 25, 46); g.stroke();
    g.fillStyle = "rgba(255,255,255,0.75)"; g.beginPath(); g.ellipse(19, 11, 3, 5.5, -0.5, 0, TAU); g.fill();
    return c;
  }
  function bubbleImage(col, shape) {         // clear (white), or tinted in a colour; round, a heart, a star or a balloon
    if (shape === "balloon") return balloonImage(col || [255, 150, 200]);
    var n = 48, c = canvas(n), g = c.getContext("2d"), r = n / 2 - 2;
    if (shape === "heart" || shape === "star") {   // a bubble in a shape: soft inside, a bright rim and a shine
      var sp = shapePath(shape), rg2 = g.createRadialGradient(0, 0, 0.35, 0, 0, 1.05);
      g.translate(n / 2, n / 2); g.scale(r, r);
      bubbleStops(rg2, col);
      g.fillStyle = rg2; g.fill(sp);
      g.lineJoin = "round"; g.lineWidth = 0.1; g.strokeStyle = col ? css(mixc(col, WHITE, 0.15), 0.95) : "rgba(255,255,255,0.85)"; g.stroke(sp);
      g.fillStyle = "rgba(255,255,255,0.85)"; g.beginPath(); g.ellipse(-0.32, -0.3, 0.16, 0.09, -0.6, 0, TAU); g.fill();
      return c;
    }
    var rg = g.createRadialGradient(n / 2, n / 2, r * 0.55, n / 2, n / 2, r);
    bubbleStops(rg, col);
    g.fillStyle = rg;
    g.beginPath(); g.arc(n / 2, n / 2, r, 0, TAU); g.fill();
    g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = 2.2; g.lineCap = "round";
    g.beginPath(); g.arc(n / 2, n / 2, r * 0.68, PI * 1.08, PI * 1.42); g.stroke();
    g.fillStyle = "rgba(255,255,255,0.9)";
    g.beginPath(); g.arc(n / 2 + r * 0.38, n / 2 + r * 0.42, r * 0.08, 0, TAU); g.fill();
    return c;
  }
  var DICHRO = [[40, 210, 255], [255, 60, 210], [255, 205, 50]];
  function holoTile(dichro) {                // holographic: soft swirls of rainbow like a soap bubble; dichroic: big smooth wavy bands of cyan, magenta, gold (a tile that repeats)
    var n = 256, c = canvas(n), g = c.getContext("2d"), d = g.createImageData(n, n), px = d.data;
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      var X = x / n, Y = y / n, o = 4 * (y * n + x), f, q;
      if (dichro) {
        f = frac(Y + 0.1 * sin(TAU * X) + 0.05 * sin(TAU * (2 * X + Y) + 0.8));
        var i = floor(f * 3), e = f * 3 - i;
        q = mixc(DICHRO[i], DICHRO[(i + 1) % 3], 0.5 - 0.5 * cos(PI * e));
      } else {
        f = frac(X + Y + 0.16 * sin(TAU * (2 * X - Y)) + 0.12 * sin(TAU * (X + 2 * Y) + 1.7) + 0.07 * sin(TAU * (3 * X + Y) + 0.4));
        q = hsvRgb(f, 0.6, 1);
      }
      px[o] = q[0]; px[o + 1] = q[1]; px[o + 2] = q[2]; px[o + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    return c;
  }
  function glintTile() {                     // the shine of foil: glitter grains and little four-point twinkles (no streaks), a tile that repeats
    var n = 256, c = canvas(n), g = c.getContext("2d"), d = g.createImageData(n, n), px = d.data, r = new C.PyRandom(4242), y, x;
    for (var o0 = 0; o0 < n * n; o0++) { px[4 * o0] = px[4 * o0 + 1] = px[4 * o0 + 2] = 255; }
    function dot(gx, gy, a) { var oo = 4 * (((gy + n) % n) * n + (gx + n) % n); px[oo + 3] = max(px[oo + 3], Math.round(255 * min(1, a))); }
    for (var k = 0; k < 300; k++) {           // grains: most one pixel, some a soft little blob
      var gx = r.randrange(0, n), gy = r.randrange(0, n), ga = r.uniform(0.4, 1), rad = r.random() < 0.3 ? 1 : 0;
      for (y = -rad; y <= rad; y++) for (x = -rad; x <= rad; x++) dot(gx + x, gy + y, ga * (rad && (x || y) ? (x && y ? 0.25 : 0.5) : 1));
    }
    for (k = 0; k < 14; k++) {                // a few twinkles: a bright middle and four thin points
      var tx = r.randrange(0, n), ty = r.randrange(0, n), R = r.randrange(4, 8);
      for (var q = -R; q <= R; q++) { var fa = pow(1 - abs(q) / (R + 1), 1.6); dot(tx + q, ty, fa); dot(tx, ty + q, fa); }
      dot(tx + 1, ty + 1, 0.4); dot(tx - 1, ty - 1, 0.4); dot(tx + 1, ty - 1, 0.4); dot(tx - 1, ty + 1, 0.4);
    }
    g.putImageData(d, 0, 0);
    return c;
  }
  function sparkleImage(col) {               // a twinkle in the water: a soft glow in a colour, a white four-point star, a bright middle
    var n = 64, h = n / 2, c = canvas(n), g = c.getContext("2d"), rg = g.createRadialGradient(h, h, 0, h, h, h);
    rg.addColorStop(0, css(col, 0.95)); rg.addColorStop(0.32, css(col, 0.5)); rg.addColorStop(1, css(col, 0));
    g.fillStyle = rg; g.fillRect(0, 0, n, n);
    var R = h * 0.96, r = h * 0.1;
    g.fillStyle = "#fff";
    g.beginPath();
    g.moveTo(h, h - R); g.quadraticCurveTo(h + r, h - r, h + R, h); g.quadraticCurveTo(h + r, h + r, h, h + R);
    g.quadraticCurveTo(h - r, h + r, h - R, h); g.quadraticCurveTo(h - r, h - r, h, h - R);
    g.fill();
    g.beginPath(); g.arc(h, h, h * 0.16, 0, TAU); g.fill();
    return c;
  }
  function dustImage(col) {                  // a fleck of glitter dust: a little turned square in a colour with a white glint
    var n = 24, h = n / 2, c = canvas(n), g = c.getContext("2d"), rg = g.createRadialGradient(h, h, 0, h, h, h);
    rg.addColorStop(0, css(col, 0.5)); rg.addColorStop(1, css(col, 0));
    g.fillStyle = rg; g.fillRect(0, 0, n, n);
    g.fillStyle = css(mixc(col, WHITE, 0.15));
    g.beginPath(); g.moveTo(h, h - 7); g.lineTo(h + 7, h); g.lineTo(h, h + 7); g.lineTo(h - 7, h); g.closePath(); g.fill();
    g.fillStyle = "rgba(255,255,255,0.95)";
    g.beginPath(); g.moveTo(h - 1, h - 6); g.lineTo(h + 3, h - 2); g.lineTo(h - 1, h + 1); g.lineTo(h - 4, h - 2); g.closePath(); g.fill();
    return c;
  }
  function rayImage() {                      // a beam of light: soft at its sides, fading out as it goes down
    var cw = 64, ch = 256, c = document.createElement("canvas"), g, d, px;
    c.width = cw; c.height = ch;
    g = c.getContext("2d"); d = g.createImageData(cw, ch); px = d.data;
    for (var y = 0; y < ch; y++) for (var x = 0; x < cw; x++) {
      var sx = (x + 0.5 - cw / 2) / (cw * 0.2), fy = (y + 0.5) / ch, o = 4 * (y * cw + x);
      var a = (0.55 * exp(-sx * sx * 1.2) + 0.45 * exp(-sx * sx * 0.35)) * pow(1 - fy, 1.3) * smooth(fy / 0.08);
      px[o] = px[o + 1] = px[o + 2] = 255; px[o + 3] = Math.round(255 * a);
    }
    g.putImageData(d, 0, 0);
    return c;
  }
  function hueShift(c, u) { var hsv = rgbToHsv(c); return hsvRgb(frac(hsv[0] + u), hsv[1], hsv[2]); }   // (colour-changing water)
  function causticImage() {                  // a tile of rippling light that repeats seamlessly
    var n = 192, c = canvas(n), g = c.getContext("2d"), d = g.createImageData(n, n), px = d.data;
    for (var y = 0; y < n; y++) {
      for (var x = 0; x < n; x++) {
        var X = TAU * x / n, Y = TAU * y / n;
        var wx = X + 0.9 * sin(Y * 2 + 0.7 * sin(X * 3)), wy = Y + 0.9 * sin(X * 2 + 1.3);
        var s = sin(wx * 2 + wy) + sin(wy * 3 - wx + 1.7) + sin(wx * 3 + wy * 2 + 4.1);
        var v = exp(-s * s * 3.2) + 0.55 * exp(-pow(s - 1.6, 2) * 6);
        var o = 4 * (y * n + x);
        px[o] = px[o + 1] = px[o + 2] = 255;
        px[o + 3] = Math.round(255 * min(1, v * v));
      }
    }
    g.putImageData(d, 0, 0);
    return c;
  }
  var shared = null;                         // pictures every jar uses (made the first time one is needed)
  function sharedImages() {
    if (!shared) shared = { bubble: bubbleImage(), caustic: causticImage(), flash: {}, holo: {} };
    return shared;
  }

  // ------------------------------------------------------------------ the jar
  function Jar(live) {
    this.live = live;
    this.items = [];
    this.cur = null;                          // the latest shake: where everything flies and how it settles again
    this.shakes = [];                         // recent shakes (for the bubbles, the slosh and the wiggles)
    this.autoK = -1;
    this.lastT = 0;
    this.key = "";
    this.look = "";
  }
  var J = Jar.prototype;

  J.load = function (D) { this.D = D; this.plan(); };
  J.sharedImages = function () { return sharedImages(); };

  J.set = function (o, old) {
    var D = this.D;
    if (!D) return;
    if (old && old.speed !== o.speed) this.autoK = floor(this.live.time() / this.live.loopSeconds());
    this.plan();
  };

  // where everything rests and how it moves - the same design gives the same jar
  J.plan = function () {
    var D = this.D, o = this.live.opts, w = D.w, h = D.h, base = min(w / 1920.0, h / 1080.0);
    var area = w * h / (1920.0 * 1080.0) / (base * base);
    var nSeq = o.jar ? Math.round([0, 18, 36, 64][o.sequins | 0] * area) : 0, nGl = o.jar ? Math.round([0, 120, 260, 460][o.glitter | 0] * area) : 0;
    var nTr = o.jar ? Math.round([0, 2.5, 5, 8][o.trinkets | 0] * area) : 0;
    var key = [w, h, D.seed, nSeq, nGl, o.settle, o.water, o.water_lvl].join("|") + (nTr ? "|" + nTr : "");
    var look = [key, o.shapes, o.palette, o.jar ? o.dof | 0 : 0, o.bubble_col, o.bubble_shape, o.water_sparkle, o.water_holo, o.light_col, o.tr_fx, o.water_dichro,
                o.water_rays, o.water_dust].join("|") + (nTr ? "|" + o.tkinds + "|" + o.tfinish + "|" + (o.jar_mine ? this.mineKinds().join() + o.mine_style + !!D.mine_all + (C.MINE_VER || 0) : "") : "");
    this.base = base;
    if (key !== this.key) {                  // (a shake in the middle carries on if the jar is just as big)
      var keep = this.cur && this.items.length === nSeq + nGl + nTr && this.key.split("|").slice(0, 2).join() === key.split("|").slice(0, 2).join();
      this.key = key;
      this.look = "";
      this.makeItems(nSeq, nGl, nTr);
      if (!keep) this.replay();
    }
    if (look !== this.look) { this.look = look; this.paint(); }
  };

  J.surfaceLevel = function () {             // the water's resting surface (y), or -1 with no surface
    var o = this.live.opts, h = this.D.h;
    return o.jar && o.water && o.water_lvl < 100 ? h * (1 - o.water_lvl / 100) : -1;
  };
  J.topLimit = function () {
    var s = this.surfaceLevel(), h = this.D.h;
    return s >= 0 ? s + 0.035 * h : 0.03 * h;
  };

  J.mineKinds = function () {                // your own pictures (the Mine tab's) that can float in the jar
    var ids = (this.D && this.D.mine) || [];
    return ids.filter(function (id) { return C.IMAGES && C.IMAGES[id]; }).map(function (id) { return "mine:" + id; });
  };

  J.makeItems = function (nSeq, nGl, nTr) {
    var D = this.D, w = D.w, h = D.h, b = this.base, items = [], o = this.live.opts, float = o.settle === "float";
    var top = this.topLimit(), r = new C.PyRandom(D.seed * 7919 + 11);
    for (var i = 0; i < nSeq + nGl; i++) {
      var gl = i >= nSeq, size = gl ? r.uniform(4, 8) * b : r.uniform(34, 58) * b;
      var it = { gl: gl, size: size, behind: r.random() < (gl ? 0.4 : 0.3), x0: r.uniform(0.02, 0.98) * w };
      it.y0 = gl ? h - size * 0.4 - 0.028 * h * pow(r.random(), 1.6) : h - size * 0.45 - 0.04 * h * pow(r.random(), 1.6);
      it.fy = r.uniform(top + 0.02 * h, h - 0.03 * h);         // where it hovers when it keeps floating
      it.ax = r.uniform(0.008, 0.03) * w; it.ay = r.uniform(0.006, 0.025) * h;
      it.m1 = r.choice([1, 2]); it.m2 = r.choice([1, 2, 3]); it.p1 = r.uniform(0, TAU); it.p2 = r.uniform(0, TAU);
      it.flip0 = r.uniform(0.25, 1.05) * r.choice([-1, 1]);     // lying on the bottom, still showing its face
      it.rot0 = gl ? r.uniform(0, TAU) : r.uniform(-0.6, 0.6);
      it.spinK = r.choice([1, 1, 2]);                            // whole turns per loop while floating
      it.flash = it.flip0 + r.uniform(0.7, 1.1) * r.choice([-1, 1]);
      it.fs = gl ? r.uniform(0.36, 0.62) : r.uniform(0.48, 0.78); // how long a fall from the top takes (part of a loop)
      it.sway = (gl ? r.uniform(5, 14) : r.uniform(22, 46)) * b; it.om = TAU * r.uniform(0.22, 0.45); it.sp = r.uniform(0, TAU);
      it.tilt = gl ? 0 : r.uniform(0.25, 0.5);
      it.nflip = gl ? r.choice([3, 4, 5, 6, 8]) : r.choice([1, 2, 2, 3]);
      it.gm = r.choice([1, 2, 3]); it.gp = r.random(); it.gl8 = r.random() < (gl ? 0.35 : 0.45);
      it.hp = r.uniform(0, TAU);
      it.dim = it.behind ? 0.82 : 1;
      items.push(it);
    }
    // trinkets (sweets, plushies, keychains, game things, your pictures): bigger and heavier than sequins - they fall a
    // little faster and flip less. Their own dice, after everything else, so the sequins and glitter move as before.
    var rt = new C.PyRandom(D.seed * 4243 + 19);
    for (i = 0; i < (nTr || 0); i++) {
      var ts = rt.uniform(140, 200) * b;
      var tr = { gl: false, tr: true, size: ts, behind: rt.random() < 0.25, x0: rt.uniform(0.05, 0.95) * w };
      tr.y0 = h - ts * 0.42 - 0.03 * h * pow(rt.random(), 1.6);
      tr.fy = rt.uniform(top + 0.03 * h, h - 0.05 * h);
      tr.ax = rt.uniform(0.008, 0.025) * w; tr.ay = rt.uniform(0.006, 0.02) * h;
      tr.m1 = rt.choice([1, 2]); tr.m2 = rt.choice([1, 2]); tr.p1 = rt.uniform(0, TAU); tr.p2 = rt.uniform(0, TAU);
      tr.flip0 = rt.uniform(0, 0.45) * rt.choice([-1, 1]);       // resting mostly face up
      tr.rot0 = rt.uniform(-0.45, 0.45);
      tr.spinK = 0;                                              // (floating, they turn gently instead of spinning over)
      tr.flash = tr.flip0 + rt.uniform(0.7, 1.1) * rt.choice([-1, 1]);
      tr.fs = rt.uniform(0.4, 0.6);
      tr.sway = rt.uniform(18, 36) * b; tr.om = TAU * rt.uniform(0.2, 0.38); tr.sp = rt.uniform(0, TAU);
      tr.tilt = rt.uniform(0.2, 0.4);
      tr.nflip = rt.choice([1, 1, 2]);
      tr.gm = rt.choice([1, 2]); tr.gp = rt.random(); tr.gl8 = rt.random() < 0.3;
      tr.hp = rt.uniform(0, TAU);
      tr.dim = tr.behind ? 0.85 : 1;
      items.push(tr);
    }
    if (float) items.forEach(function (it) { it.y0 = it.fy; });
    this.items = items;
    // bubbles that keep rising through the water
    var rb = new C.PyRandom(D.seed * 503 + 7), nb = o.jar && o.water ? Math.round(7 * area(w, h, b)) : 0;
    this.bubbles = [];
    for (i = 0; i < nb; i++) this.bubbles.push({ x: rb.uniform(0.04, 0.96) * w, s: rb.uniform(7, 17) * b, n: rb.choice([1, 2]), p: rb.random(), m: rb.choice([2, 3, 4]), ph: rb.uniform(0, TAU) });
    var rc = new C.PyRandom(D.seed * 977 + 3);   // (their colours: a dice of their own)
    this.bubbles.forEach(function (bb) { bb.f = rc.random(); });
  };
  function area(w, h, b) { return w * h / (1920.0 * 1080.0) / (b * b); }

  J.paint = function () {                    // shapes and colours (a separate dice, so they never move anything)
    var o = this.live.opts, D = this.D, sh = sharedImages();
    var bcols = o.bubble_col === "rainbow" ? BUBBLE_RAINBOW : o.bubble_col === "palette" ? this.palette(o.palette) : [];
    sh.tinted = sh.tinted || {};
    var bshape = o.bubble_shape || "round", shapes = bshape === "mixed" ? ["round", "heart", "star", "balloon"] : [bshape], lists = [], most = 1;
    shapes.forEach(function (sp) {           // every shape in every colour (each shape as often as the others)
      var cl = bcols.length ? bcols : sp === "balloon" ? BUBBLE_RAINBOW : [null];
      lists.push(cl.map(function (c) {
        if (sp === "round" && !c) return sh.bubble;
        var k = sp + (c ? c.map(Math.round).join() : "");
        return sh.tinted[k] || (sh.tinted[k] = bubbleImage(c, sp));
      }));
      most = max(most, cl.length);
    });
    var imgs = [];
    lists.forEach(function (L) { for (var i = 0; i < most; i++) imgs.push(L[i % L.length]); });
    this.bubbleImgs = imgs.length === 1 && imgs[0] === sh.bubble ? [] : imgs;
    this.bubbleScale = bshape === "round" ? 1 : 1.8;   // (hearts, stars and balloons a little bigger, so they show)
    if (o.water_holo && !sh.holoTile) sh.holoTile = holoTile();
    if (o.water_dichro && !sh.dichroTile) sh.dichroTile = holoTile(true);
    if ((o.water_holo || o.water_dichro) && !sh.glint) sh.glint = glintTile();
    var pal = this.palette(o.palette), top0 = this.topLimit(), b0 = this.base, q;
    this.sparks = [];                         // sparkles in the water: where they twinkle (their own dice), each with a coloured glow
    this.sparkImgs = [];
    if (o.jar && o.water && o.water_sparkle) {
      var rk = new C.PyRandom(D.seed * 1291 + 9), nk = Math.round(22 * area(D.w, D.h, b0));
      for (q = 0; q < nk; q++) this.sparks.push({ x: rk.uniform(0.03, 0.97) * D.w, y: rk.uniform(top0 + 0.01 * D.h, D.h * 0.98), s: rk.uniform(22, 42) * b0,
                                                 m: rk.choice([1, 2, 3]), ph: rk.uniform(0, TAU), f: rk.random() });
      this.sparkImgs = pal.map(function (c) { var k = "spk" + c.map(Math.round).join(); return sh.tinted[k] || (sh.tinted[k] = sparkleImage(c)); });
    }
    this.dust = [];                           // glitter dust drifting about in the water, twinkling (its own dice)
    this.dustImgs = [];
    if (o.jar && o.water && o.water_dust) {
      var rd = new C.PyRandom(D.seed * 1543 + 11), nd = Math.round(50 * area(D.w, D.h, b0));
      for (q = 0; q < nd; q++) this.dust.push({ x: rd.uniform(0.02, 0.98) * D.w, y: rd.uniform(top0 + 0.02 * D.h, D.h * 0.99), ax: rd.uniform(8, 34) * b0,
                                               ay: rd.uniform(6, 24) * b0, m1: rd.choice([1, 2]), m2: rd.choice([1, 2, 3]), p1: rd.uniform(0, TAU),
                                               p2: rd.uniform(0, TAU), m3: rd.choice([2, 3, 4, 5]), p3: rd.uniform(0, TAU), s: rd.uniform(20, 36) * b0, f: rd.random() });
      this.dustImgs = pal.map(function (c) { var k = "dst" + c.map(Math.round).join(); return sh.tinted[k] || (sh.tinted[k] = dustImage(c)); });
    }
    this.rays = [];                           // light rays: beams from the surface down through the water, swaying gently
    if (o.jar && o.water && o.water_rays) {
      var rr = new C.PyRandom(D.seed * 1777 + 13), nr = 8, sunX = rr.uniform(0.25, 0.75) * D.w, sunD = 0.9 * D.h;   // (they fan out from a sun high above)
      for (q = 0; q < nr; q++) {
        var rx = ((q + rr.uniform(0.25, 0.75)) / nr * 1.3 - 0.15) * D.w;
        this.rays.push({ x: rx, ang: -Math.atan((rx - sunX) / sunD) + rr.uniform(-0.03, 0.03), wid: rr.uniform(0.06, 0.13) * D.w, len: rr.uniform(0.6, 0.9),
                         m: rr.choice([1, 2]), ph: rr.uniform(0, TAU), m2: rr.choice([2, 3, 4]), ph2: rr.uniform(0, TAU), a: rr.uniform(0.45, 0.8) });
      }
      if (!sh.ray) sh.ray = rayImage();
    }
    var kinds = String(o.shapes || "").split(",").filter(function (k) { return C.JAR_SHAPES.some(function (s) { return s[0] === k; }); });
    if (!kinds.length) kinds = ["dot"];
    var cols = this.palette(o.palette), rs = new C.PyRandom(D.seed * 271 + 3), cache = {};
    var dof = o.jar ? clamp(o.dof | 0, 0, 2) : 0, rz = new C.PyRandom(D.seed * 389 + 17), near = 0, rl = new C.PyRandom(D.seed * 733 + 1);   // (depth: its own dice)
    function img(kind, ci, side, lvl) {
      var k = kind + ci + side + (lvl || "");
      if (!cache[k]) cache[k] = lvl ? blurImage(img(kind, ci, side), SOFT[kind === "glitter" ? "glitter" : "sequin"][lvl]) : sequinImage(kind, cols[ci], side);
      return cache[k];
    }
    function flash(kind, lvl) {
      var k = kind + (lvl || "");
      if (!sh.flash[k]) sh.flash[k] = lvl ? blurImage(flash(kind), SOFT[kind === "glitter" ? "glitter" : "sequin"][lvl]) : sequinImage(kind, WHITE, "flash");
      return sh.flash[k];
    }
    var tk = String(o.tkinds || "").split(",").filter(function (k) { return (C.TRINKETS || []).some(function (q) { return q[0] === k; }); });
    var mine = o.jar_mine ? this.mineKinds() : [], rt = new C.PyRandom(D.seed * 619 + 5), mdeck = [];
    function nextMine() {                     // (with "show every one of my pictures": each before any comes again)
      if (!D.mine_all) return rt.choice(mine);
      if (!mdeck.length) mdeck = rt.shuffle(mine.slice());
      return mdeck.pop();
    }
    if (!tk.length && !mine.length) tk = (C.TRINKETS || [["icecream"]]).map(function (q) { return q[0]; });
    var fins = String(o.tfinish || "normal").split(",").filter(function (f) { return C.TRINKET_FINISHES.some(function (q) { return q[0] === f; }); });
    if (!fins.length) fins = ["normal"];
    var mstyle = o.mine_style || "charm";
    function timg(kind, ci, side, lvl, fin) {
      var own = kind.indexOf("mine:") === 0, plain = side === "flash" || side === "holo";
      var k = "t" + kind + (own || plain ? "" : ci) + side + (lvl || "") + (plain ? "" : fin) + (own ? mstyle : "") + (o.tr_fx || "");
      if (!cache[k]) cache[k] = lvl ? blurImage(timg(kind, ci, side, 0, fin), SOFT.sequin[lvl] * TR) : trinketImage(kind, cols[ci], side, fin, mstyle, o.tr_fx);
      return cache[k];
    }
    this.items.forEach(function (it) {
      it.iu = it.tr ? TUNIT : SP;
      if (it.tr) {                           // a trinket: its own dice; always in focus at the front (no round light)
        var tkind = mine.length && (!tk.length || rt.random() < 0.5) ? nextMine() : rt.choice(tk), tci = rt.randrange(0, cols.length);
        var tfin = fins.length > 1 ? rt.choice(fins) : fins[0];
        if (tfin === "clear" && tkind.indexOf("mine:") === 0) tfin = "shiny";   // (a photo is not see-through plastic)
        var tl = dof > 0 && it.behind ? dof : 0;
        it.near = false; it.na = 1;
        it.zs = tl ? 1 - 0.08 * tl : 1;
        it.dz = tl ? -0.5 * tl : 0;
        it.kind = tkind; it.finish = tfin;
        it.front = timg(tkind, tci, "front", tl, tfin);
        it.back = timg(tkind, tci, "back", tl, tfin);
        it.fl = timg(tkind, tci, "flash", tl, tfin);
        it.holo = !tl && (tfin === "holo" || (tfin === "normal" && C.TRINKET_HOLO && C.TRINKET_HOLO[tkind])) ? timg(tkind, tci, "holo", 0, tfin) : null;
        it.bokeh = null;
        return;
      }
      var kind = it.gl ? "glitter" : kinds[rs.randrange(0, kinds.length)], ci = rs.randrange(0, cols.length);
      var z = rz.random(), z2 = rz.random();
      // depth of field: the stickers are in focus; pieces behind them are soft, a few right at the front glass are
      // big round lights (bokeh)
      it.near = dof > 0 && !it.behind && z < (it.gl ? [0, 0.035, 0.07] : [0, 0.08, 0.16])[dof];
      var lvl = dof > 0 && it.behind ? dof : 0;
      it.zs = it.near ? (it.gl ? 4.5 + 4 * z2 : 1.9 + 1.3 * z2) * (dof === 1 ? 0.8 : 1) : lvl ? 1 - 0.08 * lvl : 1;
      it.na = it.near ? (it.gl ? 0.72 : 0.62) * (0.8 + 0.4 * z2) : 1;
      it.dz = it.near ? 1 : lvl ? -0.5 * lvl : 0;     // (for the phone: near things shift more when it tilts)
      if (it.near) near++;
      it.kind = kind;
      it.front = img(kind, ci, "front", lvl);
      it.back = img(kind, ci, "back", lvl);
      it.fl = flash(kind, lvl);
      if (!it.gl && !sh.holo[kind]) sh.holo[kind] = sequinImage(kind, WHITE, "holo");
      it.holo = it.gl || lvl ? null : sh.holo[kind];
      if (!it.near) it.bokeh = null;
      else if (o.light_col === "rainbow") { var li = rl.randrange(0, LIGHT_RAINBOW.length); it.bokeh = cache["bokehR" + li] || (cache["bokehR" + li] = bokehImage(LIGHT_RAINBOW[li])); }
      else if (o.light_col === "holo") it.bokeh = cache.bokehH || (cache.bokehH = bokehImage([255, 240, 250], true));
      else it.bokeh = cache["bokeh" + ci] || (cache["bokeh" + ci] = bokehImage(cols[ci]));
    });
    this.nearN = near;
  };
  J.palette = function (name) {
    if (PALETTES[name]) return PALETTES[name].map(rgb);
    var D = this.D, out = [];                 // like the picture: its own colours, a little brighter
    [0.12, 0.38, 0.62, 0.88].forEach(function (f) {
      var c = D.gradient[Math.min(D.h - 1, floor(f * D.h))], hsv = rgbToHsv(c);
      out.push(hsvRgb(hsv[0], max(0.35, hsv[1]), max(0.86, hsv[2])));
    });
    out.push([255, 255, 255], [255, 226, 140]);
    return out;
  };
  function rgbToHsv(c) {
    var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = max(r, g, b), mn = min(r, g, b), d = mx - mn, hh = 0;
    if (d) hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [(hh / 6 + 1) % 1, mx ? d / mx : 0, mx];
  }
  function hsvRgb(hh, s, v) { var c = C.hsvToRgb(hh, s, v); return [255 * c[0], 255 * c[1], 255 * c[2]]; }

  // layered water: seven layers from the surface down, level with it. Rainbow: lilac, lavender, sky, mint, lemon,
  // peach, pink (a little more than pastel, as the water is see-through); or shades of the water's colour: a pale tint
  // at the top to a deep shade at the bottom, so every layer shows (a dark colour like Night goes darker still)
  var RAINBOW = [[194, 133, 255], [148, 148, 255], [102, 189, 255], [97, 235, 168], [255, 224, 77], [255, 158, 102], [255, 112, 179]];
  function layerColours(mode, col) {          // (a pride flag: its stripes, as many layers as it has, a little softer
    if (mode >= 3 && C.PRIDE_FLAGS[mode - 3]) {  // as the water tints the picture: strong red or black went muddy)
      return C.flagColours(C.PRIDE_FLAGS[mode - 3][0], false).map(function (c) { return C.mix(c, [255, 255, 255], 0.25); });
    }
    if (mode !== 2) return RAINBOW;
    var hsv = rgbToHsv(col), out = [], dark = hsv[2] < 0.6;
    var sLo = 0.08 + 0.2 * hsv[1], sHi = clamp(0.42 + 0.5 * max(hsv[1], 0.2), 0, 1);
    var vTop = dark ? 0.92 : 1, vBot = dark ? max(0.3, hsv[2] * 0.75) : 0.8;
    for (var i = 0; i < 7; i++) {
      var k = i / 6, zz = i % 2 ? 1 : -1;      // (every other layer a touch warmer and paler, so the stripes show)
      out.push(hsvRgb(frac(hsv[0] + (k - 0.5) * 0.06 + zz * 0.025), clamp(sLo + (sHi - sLo) * pow(k, 0.8) - zz * 0.07, 0, 1),
                      clamp(vTop + (vBot - vTop) * pow(k, 1.1) + zz * 0.035, 0, 1)));
    }
    return out;
  }

  C.jarLayerColours = function (o) { return layerColours(o.layers | 0, rgb(o.water_col || "#8ccbff")); };   // (for the phone)

  // ------------------------------------------------------------------ shaking
  // strength about 0.4 (a tap) to 1.4 (a wild shake); dir -1 to 1 = which way the jar was pushed
  J.shake = function (t, strength, dir, byHand) {
    this.update(t);
    this.addShake(t, strength, dir, byHand, byHand ? Math.floor(Math.random() * 1e9) : this.D.seed * 31 + 1);
  };
  J.addShake = function (t, s, dir, byHand, seed) {
    var D = this.D, w = D.w, h = D.h, o = this.live.opts, r = new C.PyRandom(seed);
    this.cur = this.flight(t, s, dir, r);
    var nb = o.jar && o.water ? Math.round((byHand ? 16 : 9) * s * area(w, h, this.base)) : 0, bubbles = [];
    for (var i = 0; i < nb; i++) bubbles.push({ x: r.uniform(0.04, 0.96) * w, y: h - r.uniform(0.02, 0.6) * h, d: r.uniform(0, 0.5), s: r.uniform(5, 14) * this.base,
                                                v: r.uniform(0.1, 0.22) * h, ph: r.uniform(0, TAU), f: frac((i + 1) * 0.6180339887 + (seed % 997) * 0.0137) });
    this.shakes.push({ t: t, s: s, dir: dir || r.choice([-1, 1]) * 0.3, dir0: dir, seed: seed, byHand: byHand, bubbles: bubbles, ph: r.uniform(0, TAU) });
    if (this.shakes.length > 12) this.shakes.shift();
  };
  J.replay = function () {                    // the jar was made again (a new size): the last shake carries on
    var last = this.shakes[this.shakes.length - 1];
    this.cur = null;
    if (last && this.items.length && this.lastT - last.t < this.live.loopSeconds()) this.cur = this.flight(last.t, last.s, last.dir0, new C.PyRandom(last.seed));
  };
  // where every item flies after a shake at time t, and how long it takes to settle again
  J.flight = function (t, s, dir, r) {
    var D = this.D, w = D.w, h = D.h, T = this.live.loopSeconds(), o = this.live.opts, float = o.settle === "float";
    var top = this.topLimit(), items = this.items, n = items.length, rec = { t: t, n: n };
    var L = new Float64Array(n * 4), P = new Float64Array(n * 2), rise = new Float64Array(n), dur = new Float64Array(n), nf = new Float64Array(n);
    for (var i = 0; i < n; i++) {
      var it = items[i], st = this.state(it, i, t);
      L[4 * i] = st.ox; L[4 * i + 1] = st.oy; L[4 * i + 2] = st.of; L[4 * i + 3] = st.or;
      var hx = st.x - st.ox, hy = st.y - st.oy, k = s * r.uniform(0.3, 1.05);
      var f1 = r.uniform(0.3, 1), f2 = r.uniform(0.3, 1);       // (thrown too far: bounces back, so they never line up at an edge)
      var px = bounce(st.x + s * (r.uniform(-0.17, 0.17) * w + dir * r.uniform(0, 0.12) * w), 0.015 * w, 0.985 * w, 0.25 * w, f1);
      var py;
      if (float) py = bounce(st.y + s * r.uniform(-0.26, 0.2) * h, top, h - 0.02 * h, 0.3 * (h - top), f2);
      else py = bounce(st.y - k * (it.y0 - top) - r.uniform(0, 0.04) * h, top, it.y0 - 0.01 * h, 0.35 * (it.y0 - top), f2);
      P[2 * i] = px - hx; P[2 * i + 1] = py - hy;
      rise[i] = r.uniform(0.3, 0.7);
      if (float) dur[i] = r.uniform(0.32, 0.55) * T;
      else dur[i] = max(0.6, (it.y0 - py) / ((it.y0 - top) / (it.fs * T)));
      nf[i] = it.nflip + (s > 0.9 ? 1 : 0);
    }
    rec.L = L; rec.P = P; rec.rise = rise; rec.dur = dur; rec.nf = nf; rec.float = float;
    return rec;
  };

  // called every frame before drawing: the jar shakes itself once a loop (when asked), and time can jump back
  J.update = function (t) {
    var T = this.live.loopSeconds(), o = this.live.opts;
    if (t < this.lastT - 0.05) {               // started again from the beginning (a new recording)
      this.cur = null; this.shakes = []; this.autoK = -1;
    }
    this.lastT = t;
    if (!o.jar || !o.autoshake || o.lively <= 0) { this.autoK = floor(t / T); return; }
    var k = floor(t / T);
    if (k > this.autoK) {
      this.autoK = k;
      var at = k * T;
      if (t - at < 0.85 * T) {                  // the same gentle stir every loop (so a video repeats exactly)
        this.cur = this.cur && this.settledBy(at) ? null : this.cur;
        this.addShake(at, 0.75, 0, false, this.D.seed * 31 + 1);
      }
    }
  };
  J.settledBy = function (t) {
    var c = this.cur;
    if (!c) return true;
    for (var i = 0; i < c.n; i++) if (t < c.t + c.rise[i] + c.dur[i]) return false;
    return true;
  };

  // where one item is at time t: its resting / floating home plus how far the last shake still carries it
  J.state = function (it, i, t) {
    var o = this.live.opts, T = this.live.loopSeconds(), u = frac(t / T), Lv = min(1.5, o.lively / 50.0), c = this.cur;
    var float = o.settle === "float", hx = it.x0, hy = it.y0, hf = it.flip0, hr = it.rot0;
    if (float) {
      hx += it.ax * Lv * sin(TAU * it.m1 * u + it.p1);
      hy += it.ay * Lv * sin(TAU * it.m2 * u + it.p2);
      hf += TAU * it.spinK * u;
      hr += 0.35 * Lv * sin(TAU * it.m1 * u + it.p2);
    }
    var ox = 0, oy = 0, of = 0, or = 0, moving = 0;
    if (c && i < c.n && t >= c.t) {
      var tau = t - c.t, rise = c.rise[i], dur = c.dur[i], all = rise + dur;
      if (tau < all) {
        var L = c.L, P = c.P, lx = L[4 * i], ly = L[4 * i + 1], lf = L[4 * i + 2], lr = L[4 * i + 3];
        var px = P[2 * i], py = P[2 * i + 1];
        if (tau < rise) {
          var q = easeOut(tau / rise);
          ox = lx + (px - lx) * q; oy = ly + (py - ly) * q;
        } else {
          var p = (tau - rise) / dur, f = c.float ? smooth(p) : fall(p), e = edges(p, 0.08, 0.12), wave = sin(it.om * (tau - rise) + it.sp);
          ox = px * (1 - smooth(p)) + it.sway * e * wave;
          oy = py * (1 - f);
          if (it.gl) { ox += it.sway * e * cos(it.om * 1.7 * (tau - rise) + it.sp); oy += it.sway * 0.6 * e * sin(it.om * 1.7 * (tau - rise) + it.sp); }
          or = it.tilt * e * cos(it.om * (tau - rise) + it.sp);
        }
        var g = tau / all, spin = TAU * c.nf[i];
        of = lf + (spin - lf) * easeOut(g);                     // whole flips, so it lands showing the same face
        or += lr * (1 - smooth(g));
        moving = 1 - smooth((g - 0.85) / 0.15);
      }
    }
    return { x: hx + ox, y: hy + oy, flip: hf + of, rot: hr + or, ox: ox, oy: oy, of: of % TAU, or: or, moving: moving };
  };

  // the jar's shakes move the stickers too: a springy wiggle that fades (summed over the recent shakes)
  J.wiggle = function (t, i, s) {
    var dx = 0, dy = 0, rot = 0, sq = 0, T = this.live.loopSeconds(), win = 0.55 * T;
    for (var k = 0; k < this.shakes.length; k++) {
      var sk = this.shakes[k], tau = t - sk.t;
      if (tau < 0 || tau > win) continue;
      var a = sk.s * (sk.byHand ? 1 : 0.55) * exp(-tau / 0.55) * (1 - smooth((tau - 0.4 * win) / (0.6 * win)));
      var f = 1.7 + 0.35 * ((i * 7) % 5) / 4, ph = i * 1.9 + sk.ph, wv = sin(TAU * f * tau);   // every wiggle starts from rest
      dx += a * 0.07 * s * (sk.dir + 0.35 * sin(ph)) * wv;
      dy += a * 0.05 * s * cos(ph) * sin(TAU * f * 1.3 * tau);
      rot += a * 0.09 * sin(ph + 1) * wv;
      sq += a * 0.06 * sin(TAU * f * 2 * tau);
    }
    return { dx: dx, dy: dy, rot: rot, sq: max(-0.12, min(0.12, sq)) };
  };
  J.camera = function (t) {                   // a shake by hand moves the whole jar for a moment
    var x = 0, y = 0, z = 0;
    for (var k = 0; k < this.shakes.length; k++) {
      var sk = this.shakes[k], tau = t - sk.t;
      if (!sk.byHand || tau < 0 || tau > 1.6) continue;
      var a = sk.s * exp(-tau / 0.22) * (1 - smooth((tau - 1.0) / 0.6)), up = 1 - exp(-tau / 0.03);
      x += a * 0.006 * (sk.dir || 0.4) * sin(TAU * 4.5 * tau);
      y += a * 0.004 * sin(TAU * 5.5 * tau);
      z = max(z, a * up * 0.012);
    }
    return { x: max(-0.01, min(0.01, x)), y: max(-0.008, min(0.008, y)), z: min(0.016, z) };
  };
  J.slosh = function (t) {                    // how much the surface tilts and ripples after shakes
    var tilt = 0, rips = [], T = this.live.loopSeconds(), win = 0.6 * T;
    for (var k = 0; k < this.shakes.length; k++) {
      var sk = this.shakes[k], tau = t - sk.t;
      if (tau < 0 || tau > win) continue;
      var e = sk.s * exp(-tau / 1.5) * (1 - smooth((tau - 0.4 * win) / (0.6 * win)));
      tilt += e * 0.05 * (sk.dir || 0.5) * sin(TAU * tau / 1.6);
      rips.push([min(1, e) * (1 - exp(-tau / 0.15)), tau]);
    }
    return { tilt: max(-0.09, min(0.09, tilt)), rips: rips };
  };

  // ------------------------------------------------------------------ drawing
  J.surfaceY = function (x, t, u, sl) {
    var D = this.D, w = D.w, h = D.h, L = this.surfaceLevel(), b = this.base, Lv = min(1.5, this.live.opts.lively / 50.0);
    var y = L + sl.tilt * (x - w / 2) + (4 + 3 * Lv) * b * sin(TAU * x / (w * 0.37) + TAU * u * 2 + 0.6)
      + 2.5 * b * Lv * sin(TAU * x / (w * 0.13) - TAU * u * 5);
    for (var k = 0; k < sl.rips.length; k++) y += 7 * b * sl.rips[k][0] * sin(TAU * x / (w * 0.21) - TAU * 0.9 * sl.rips[k][1]);
    return y;
  };
  J.waterPath = function (t, u, sl) {
    var D = this.D, w = D.w, h = D.h, p = new Path2D(), step = max(6, w / 120);
    if (this.surfaceLevel() < 0) { p.rect(-2, -2, w + 4, h + 4); return p; }
    p.moveTo(-2, h + 2);
    for (var x = -2; x <= w + step; x += step) p.lineTo(x, this.surfaceY(x, t, u, sl));
    p.lineTo(w + step, h + 2);
    p.closePath();
    return p;
  };

  // the layered water as a small picture (one cell per q pixels, smoothed when drawn): every layer lies level with the
  // surface; a shake swirls them into marbled ribbons and they float back into stripes. The swirl is three waves, each
  // split into an x part and a y part (sin(a + b) = sin a cos b + cos a sin b), so a cell costs only a few multiplications.
  J.layerPicture = function (t, u, sl) {
    var o = this.live.opts, D = this.D, w = D.w, h = D.h, T = this.live.loopSeconds(), L = this.surfaceLevel(), i, j, k;
    var q = Math.ceil(max(w, h) / 300), cw = Math.ceil(w / q) + 1, ch = Math.ceil(h / q) + 1, K = 3.4 / min(w, h), R = this.lp;
    if (!R || R.cw !== cw || R.ch !== ch) {
      var cv = document.createElement("canvas"); cv.width = cw; cv.height = ch;
      var cg = cv.getContext("2d");
      R = this.lp = { cw: cw, ch: ch, q: q, c: cv, g: cg, d: cg.createImageData(cw, ch), sy: new Float64Array(cw), wv: new Float64Array(cw),
                      col: new Float64Array(6 * cw), row: new Float64Array(6 * ch) };
      for (i = 0; i < cw; i++) {
        var X = (i + 0.5) * q * K;
        R.col.set([sin(1.6 * X), cos(1.6 * X), sin(0.7 * X), cos(0.7 * X), sin(3.3 * X), cos(3.3 * X)], 6 * i);
      }
    }
    var cols = layerColours(o.layers | 0, rgb(o.water_col || "#8ccbff")), px = R.d.data, sy = R.sy, wv = R.wv, col = R.col, row = R.row;
    if (o.water_shift && o.lively > 0) cols = cols.map(function (c) { return hueShift(c, u); });   // (colour-changing water)
    var NL = cols.length, thick = (h - max(0, L)) / NL, M = 0, Lv = o.lively / 50.0, ph0 = Lv > 0 ? TAU * 2 * u : 0;
    row.fill(0);
    for (k = 0; k < this.shakes.length; k++) {               // how stirred up it is: each recent shake swirls it
      var sk = this.shakes[k], tau = t - sk.t;
      if (tau < 0 || tau > 0.5 * T) continue;
      var e = min(1, sk.s * (sk.byHand ? 1 : 0.8)) * (1 - exp(-tau / 0.35)) * (1 - smooth(tau / (0.5 * T)));
      if (e <= 0.002) continue;
      M += e;
      var amp = 1.8 * e, ph = sk.ph;
      for (j = 0; j < ch; j++) {
        var Y = (j + 0.5) * q * K, b1 = 1.1 * Y + 1.3 * tau + ph, b2 = 2.4 * Y - tau + 2 * ph, b3 = 0.7 * tau + 3 * ph - 3.3 * Y, r6 = 6 * j;
        row[r6] += 1.3 * amp * cos(b1); row[r6 + 1] += 1.3 * amp * sin(b1);
        row[r6 + 2] += 0.9 * amp * cos(b2); row[r6 + 3] += 0.9 * amp * sin(b2);
        row[r6 + 4] += 0.5 * amp * cos(b3); row[r6 + 5] += 0.5 * amp * sin(b3);
      }
    }
    var stir = M > 0, top = h;
    M = min(1, M);
    for (i = 0; i < cw; i++) {                                 // the surface and a gentle wave along the layers
      sy[i] = L < 0 ? 0 : this.surfaceY((i + 0.5) * q, t, u, sl);
      wv[i] = 0.06 * sin((i + 0.5) * q * K * 2.2 + ph0);
      if (sy[i] < top) top = sy[i];
    }
    var N = 128, lut = R.lut && R.lut.length === NL * N * 3 ? R.lut : (R.lut = new Uint8ClampedArray(NL * N * 3));   // the colour of every 1/128 of a layer
    for (var n = 0; n < NL * N; n++) {
      var bd = (n + 0.5) / N, li = floor(bd), f = bd - li, ca = cols[li], cb = cols[li < NL - 1 ? li + 1 : NL - 1];
      var mx = f > 0.78 ? smooth((f - 0.78) / 0.22) : 0, lift = li < NL - 1 && f > 0.9 ? smooth((f - 0.9) / 0.1) * (1 - M) * 20 : 0;   // (a light line)
      lut[3 * n] = ca[0] + (cb[0] - ca[0]) * mx + lift; lut[3 * n + 1] = ca[1] + (cb[1] - ca[1]) * mx + lift; lut[3 * n + 2] = ca[2] + (cb[2] - ca[2]) * mx + lift;
    }
    var j0 = max(0, floor(top / q) - 1), o4 = 4 * j0 * cw, last = NL * N - 1;   // (above the water nothing shows)
    for (j = j0; j < ch; j++) {
      var y = (j + 0.5) * q, r = 6 * j, P1 = row[r], Q1 = row[r + 1], P2 = row[r + 2], Q2 = row[r + 3], P3 = row[r + 4], Q3 = row[r + 5];
      for (i = 0; i < cw; i++, o4 += 4) {
        var band = (y - sy[i]) / thick + wv[i];
        if (stir) { var c = 6 * i; band += col[c] * P1 + col[c + 1] * Q1 + col[c + 2] * P2 + col[c + 3] * Q2 + col[c + 4] * P3 + col[c + 5] * Q3; }
        var m3 = band <= 0 ? 0 : band >= NL ? 3 * last : 3 * min(last, floor(band * N));
        px[o4] = lut[m3]; px[o4 + 1] = lut[m3 + 1]; px[o4 + 2] = lut[m3 + 2]; px[o4 + 3] = 255;
      }
    }
    R.g.putImageData(R.d, 0, 0);
    return R;
  };

  J.drawItems = function (g, t, behind, S, ox, oy, am) {   // (am: see-through, for the shine on pieces inside the water)
    var items = this.items, T = this.live.loopSeconds(), u = frac(t / T), Lv = this.live.opts.lively / 50.0;
    if (am === undefined) am = 1;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.behind !== behind || it.near) continue;
      var st = this.state(it, i, t), cf = cos(st.flip), sx = max(it.gl ? 0.3 : 0.22, abs(cf)), k = it.size * it.zs / (it.iu || SP);
      var img = cf >= 0 ? it.front : it.back, c = cos(st.rot), s = sin(st.rot);
      var X = ox + st.x * S, Y = oy + st.y * S;
      g.setTransform(c * sx * k * S, s * sx * k * S, -s * k * S, c * k * S, X, Y);
      g.globalAlpha = it.dim * am;
      var half = img.width / 2;
      g.drawImage(img, -half, -half);
      if (it.holo && cf > 0) {                // the rainbow sheen moves as it turns
        var hv = 0.5 + 0.5 * sin(2 * st.flip + it.hp);
        g.globalAlpha = it.dim * am * (0.18 + 0.3 * hv * hv);
        g.drawImage(it.holo, -half, -half);
      }
      var fl = pow(max(0, cos(2 * (st.flip - it.flash))), 26) * st.moving;
      if (it.gl8 && Lv > 0) {                 // now and then a resting one catches the light
        var q = frac(it.gm * (it.gl ? 2 : 1) * u + it.gp), len = it.gl ? 0.022 : 0.03;
        if (q < len) fl = max(fl, bump(q / len));
      }
      if (fl > 0.02) {
        g.globalAlpha = min(1, fl * (it.gl ? 1 : 0.85));
        if (it.gl) g.setTransform(k * S * 1.15, 0, 0, k * S * 1.15, X, Y);
        g.drawImage(it.fl, -it.fl.width / 2, -it.fl.width / 2);
      }
    }
    g.globalAlpha = 1;
  };
  J.drawNear = function (g, t, S, ox, oy) {   // (depth of field) the pieces right at the front glass: soft round lights
    var items = this.items, T = this.live.loopSeconds(), u = frac(t / T), Lv = this.live.opts.lively / 50.0;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it.near) continue;
      var st = this.state(it, i, t), img = it.bokeh, k = it.size * it.zs / (SP * BK), half = img.width / 2;
      var fl = pow(max(0, cos(2 * (st.flip - it.flash))), 26) * st.moving;
      if (it.gl8 && Lv > 0) {
        var q = frac(it.gm * (it.gl ? 2 : 1) * u + it.gp), len = it.gl ? 0.022 : 0.03;
        if (q < len) fl = max(fl, bump(q / len));
      }
      g.globalAlpha = min(1, it.na * (0.8 + 0.2 * abs(cos(st.flip))) + 0.3 * fl);   // brighter when it turns to the light
      g.setTransform(k * S, 0, 0, k * S, ox + st.x * S, oy + st.y * S);
      g.drawImage(img, -half, -half);
    }
    g.globalAlpha = 1;
  };

  J.drawBehind = function (g, t, S, ox, oy) {
    if (this.items.length) this.drawItems(g, t, true, S, ox, oy);
  };

  J.drawWater = function (g, t, S, ox, oy) {
    var o = this.live.opts, D = this.D, w = D.w, h = D.h, b = this.base, T = this.live.loopSeconds(), u = frac(t / T);
    if (!o.water) return;
    var sh = sharedImages(), sl = this.slosh(t), path = this.waterPath(t, u, sl), col = rgb(o.water_col || "#8ccbff"), self = this;
    if (o.water_shift && o.lively > 0) col = hueShift(col, u);   // colour-changing water: once round the rainbow a loop
    var a = clamp((+o.water_str || 0) / 100, 0, 1), L = this.surfaceLevel(), top = L < 0 ? 0 : L;
    g.setTransform(S, 0, 0, S, ox, oy);
    g.save();
    g.clip(path);
    var dark = (col[0] * 0.3 + col[1] * 0.59 + col[2] * 0.11) < 110;
    if (o.layers) {                           // layered water: the layers tint the picture like a colour does
      var R = this.layerPicture(t, u, sl);
      g.imageSmoothingEnabled = true;
      g.globalCompositeOperation = "multiply";
      g.globalAlpha = a * 0.8;
      g.drawImage(R.c, 0, 0, R.cw * R.q, R.ch * R.q);
      g.globalCompositeOperation = "soft-light";
      g.globalAlpha = a;
      g.drawImage(R.c, 0, 0, R.cw * R.q, R.ch * R.q);
    } else {
      var grd = g.createLinearGradient(0, top, 0, h);   // deeper water is a little deeper in colour
      grd.addColorStop(0, css(mixc(col, WHITE, dark ? 0.12 : 0.3)));
      grd.addColorStop(1, css(dark ? col : mixc(col, INK, 0.06)));
      g.globalCompositeOperation = "multiply";            // the colour of the water...
      g.globalAlpha = a * (dark ? 0.9 : 0.62);
      g.fillStyle = grd;
      g.fillRect(-2, top - 30 * b, w + 4, h - top + 32 * b);
      g.globalCompositeOperation = "soft-light";          // ...and its glow, so it stays clear and bright
      g.globalAlpha = a * (dark ? 0.5 : 1);
      g.fillStyle = css(col);
      g.fillRect(-2, top - 30 * b, w + 4, h - top + 32 * b);
    }
    function overTile(img, per, dx, dy, layers) {   // a repeating tile over the water, per wide, slid by dx, dy: [[blend, alpha] ...]
      var k = per / img.width, pat = g.createPattern(img, "repeat");
      g.setTransform(S * k, 0, 0, S * k, ox + dx * S, oy + dy * S);
      g.fillStyle = pat;
      layers.forEach(function (Ly) {
        g.globalCompositeOperation = Ly[0]; g.globalAlpha = Ly[1];
        g.fillRect((-dx - 2) / k, (top - 30 * b - dy) / k, (w + 4) / k, (h - top + 32 * b) / k);
      });
      g.setTransform(S, 0, 0, S, ox, oy);
    }
    var mv = o.lively > 0;
    function glitter(per) {                   // the foil's glitter: two layers drifting apart, each fading in and out in turn (so it twinkles)
      if (!sh.glint) return;
      var tw = mv ? 0.5 + 0.5 * sin(TAU * 3 * u) : 0.5;
      overTile(sh.glint, per, mv ? frac(u) * per : 0, mv ? frac(2 * u) * per : 0, [["screen", 0.25 + 0.6 * tw]]);
      overTile(sh.glint, per * 1.37, mv ? -frac(2 * u) * per * 1.37 : 0, mv ? frac(u) * per * 1.37 : 0, [["screen", 0.25 + 0.6 * (1 - tw)]]);
    }
    if (o.water_holo && sh.holoTile) {        // holographic: soft swirls of rainbow flowing through the water in two layers, and glitter
      var p1 = w / 1.1, p2 = w / 1.7;
      overTile(sh.holoTile, p1, mv ? frac(u) * p1 : 0, mv ? -frac(u) * p1 : 0, [["color", 0.22], ["soft-light", 0.3]]);
      overTile(sh.holoTile, p2, mv ? -frac(2 * u) * p2 : 0, mv ? frac(u) * p2 : 0, [["color", 0.16], ["soft-light", 0.2]]);
      glitter(w / 2.2);
    }
    if (o.water_dichro && sh.dichroTile) {    // dichroic: big smooth bands of cyan, magenta and gold flowing down (on the phone they shift as it tilts)
      var p3 = h * 0.9;
      overTile(sh.dichroTile, p3, 0, mv ? frac(u) * p3 : 0, [["color", 0.34], ["soft-light", 0.4]]);
      glitter(w / 1.8);
    }
    if (o.shimmer) {                          // rippling light, two layers drifting past each other
      var Lv = min(1.5, o.lively / 50.0), tile = sh.caustic, sc = w / 4.2 / tile.width;
      var pat = g.createPattern(tile, "repeat");
      g.globalCompositeOperation = "screen";
      [[1, 1, 1, 0.11], [-1, 2, 1.35, 0.085]].forEach(function (L2) {   // whole tiles per loop, so the light loops too
        var k = sc * L2[2], per = tile.width * k, dx = Lv > 0 ? L2[0] * per * u : 0, dy = Lv > 0 ? -L2[0] * per * frac(L2[1] * u) : 0;
        g.globalAlpha = L2[3] * (0.6 + 0.4 * min(1, Lv));
        g.setTransform(S * k, 0, 0, S * k, ox + dx * S, oy + dy * S);
        g.fillStyle = pat;
        g.fillRect((-dx - 2) / k, (-dy - 2) / k, (w + 4) / k, (h + 4) / k);
      });
      g.setTransform(S, 0, 0, S, ox, oy);
    }
    g.globalCompositeOperation = "source-over";
    if (this.rays && this.rays.length && sh.ray) {         // light rays from the surface, swaying and glowing softly
      var ri = sh.ray;
      this.rays.forEach(function (r) {
        var an = r.ang + (mv ? 0.03 * sin(TAU * r.m * u + r.ph) : 0), al = r.a * (mv ? 0.55 + 0.45 * sin(TAU * r.m2 * u + r.ph2) : 0.8);
        var kx = r.wid / ri.width, ky = r.len * (h - top + 40 * b) / ri.height, c = cos(an), s = sin(an);
        g.setTransform(S * c * kx, S * s * kx, -S * s * ky, S * c * ky, ox + r.x * S, oy + (top - 12 * b) * S);
        g.globalAlpha = min(1, 0.95 * al);
        g.drawImage(ri, -ri.width / 2, 0);
      });
      g.globalAlpha = 1;
      g.setTransform(S, 0, 0, S, ox, oy);
    }
    g.restore();
    // the glass: two soft shines down the sides
    [[0.035, 0.05], [0.95, 0.035]].forEach(function (q) {
      var x0 = q[0] * w, lg = g.createLinearGradient(x0 - 0.02 * w, 0, x0 + 0.02 * w, 0);
      lg.addColorStop(0, "rgba(255,255,255,0)"); lg.addColorStop(0.5, "rgba(255,255,255," + q[1] + ")"); lg.addColorStop(1, "rgba(255,255,255,0)");
      g.globalAlpha = 1; g.fillStyle = lg; g.fillRect(x0 - 0.02 * w, 0, 0.04 * w, h);
    });
    this.drawBubbles(g, t, u, sl, S, ox, oy);
    var dimgs = this.dustImgs || [];
    if (this.dust && this.dust.length && dimgs.length) {   // glitter dust drifting in the water, each fleck twinkling
      this.dust.forEach(function (q) {
        var x = q.x + (mv ? q.ax * sin(TAU * q.m1 * u + q.p1) : 0), y = q.y + (mv ? q.ay * cos(TAU * q.m2 * u + q.p2) : 0);
        if (L >= 0 && y < self.surfaceY(x, t, u, sl) + 4 * b) return;
        var tw = mv ? pow(max(0, sin(TAU * q.m3 * u + q.p3)), 4) : 0.3, im = dimgs[min(dimgs.length - 1, floor(q.f * dimgs.length))], k = q.s * (0.85 + 0.3 * tw) / im.width * S;
        g.globalAlpha = 0.5 + 0.5 * tw; g.setTransform(k, 0, 0, k, ox + x * S, oy + y * S);
        g.drawImage(im, -im.width / 2, -im.height / 2);
      });
      g.globalAlpha = 1;
    }
    var simgs = this.sparkImgs || [];
    if (this.sparks && this.sparks.length && simgs.length) { // sparkles in the water: each twinkles now and then (under the surface)
      this.sparks.forEach(function (q) {
        var tw = mv ? pow(max(0, sin(TAU * q.m * u + q.ph)), 3) : 0.5;
        if (tw < 0.02 || (L >= 0 && q.y < self.surfaceY(q.x, t, u, sl) + 6 * b)) return;
        var im = simgs[min(simgs.length - 1, floor(q.f * simgs.length))], k = q.s * (0.55 + 0.45 * tw) / 24 * S;
        g.globalAlpha = tw; g.setTransform(k, 0, 0, k, ox + q.x * S, oy + q.y * S);
        g.drawImage(im, -im.width / 2, -im.height / 2);
      });
      g.globalAlpha = 1;
    }
    if (L >= 0) {                              // the surface: a bright line and a soft glow under it
      g.setTransform(S, 0, 0, S, ox, oy);
      var step = max(6, w / 120), line = new Path2D();
      for (var x = -2; x <= w + step; x += step) line[x === -2 ? "moveTo" : "lineTo"](x, this.surfaceY(x, t, u, sl));
      g.lineJoin = "round"; g.lineCap = "round";
      g.strokeStyle = "rgba(255,255,255,0.16)"; g.lineWidth = 9 * b;
      g.translate(0, 4 * b); g.stroke(line); g.translate(0, -4 * b);
      g.strokeStyle = "rgba(255,255,255,0.75)"; g.lineWidth = 2.4 * b;
      g.stroke(line);
    }
    g.globalAlpha = 1;
  };

  J.drawBubbles = function (g, t, u, sl, S, ox, oy) {
    var img = sharedImages().bubble, D = this.D, w = D.w, h = D.h, L = this.surfaceLevel(), top = L < 0 ? -40 * this.base : L, self = this;
    var Lv = this.live.opts.lively / 50.0, half = img.width / 2, imgs = this.bubbleImgs || [], clear = img;
    function one(x, y, s, a, f) {
      img = imgs.length ? imgs[min(imgs.length - 1, floor((f || 0) * imgs.length))] : clear;
      if (y < top - s) return;
      var near = L < 0 ? 1 : clamp((y - self.surfaceY(x, t, u, sl)) / (18 * self.base), 0, 1);
      if (near <= 0) return;
      g.globalAlpha = a * near;
      var k = s * (self.bubbleScale || 1) / img.width * 2 * S;
      g.setTransform(k, 0, 0, k, ox + x * S, oy + y * S);
      g.drawImage(img, -half, -half);
    }
    if (Lv > 0) this.bubbles.forEach(function (bb) {
      var span = h - top + 2 * bb.s, y = h + bb.s - span * frac(bb.n * u + bb.p);
      one(bb.x + 6 * self.base * sin(TAU * bb.m * u + bb.ph), y, bb.s, 0.75, bb.f);
    });
    this.shakes.forEach(function (sk) {
      var tau = t - sk.t;
      sk.bubbles.forEach(function (bb) {
        var q = tau - bb.d;
        if (q <= 0) return;
        var y = bb.y - bb.v * q;
        if (y < top - 2 * bb.s) return;
        one(bb.x + 7 * self.base * sin(TAU * 1.1 * q + bb.ph), y, bb.s * min(1, q / 0.25), 0.8, bb.f);
      });
    });
    g.globalAlpha = 1;
  };

  var SHINE_K = 0.7;                       // (the shine: the pieces drawn again over the water, partly see-through)
  J.inWater = function () { var o = this.live.opts; return !!(o.in_water && o.water); };   // (the pieces in front float inside the water)
  J.drawFront = function (g, t, S, ox, oy) {
    if (this.items.length && !this.inWater()) this.drawItems(g, t, false, S, ox, oy);
    var sn = this.inWater() ? clamp((+this.live.opts.in_shine || 0) / 100, 0, 1) : 0;
    if (this.items.length && sn > 0) {        // inside the water: a shine on the pieces, so the water's colour does not make them dark
      this.drawItems(g, t, false, S, ox, oy, SHINE_K * sn);
    }
    if (this.nearN) this.drawNear(g, t, S, ox, oy);
  };

  // ------------------------------------------------------------------ shaking by hand
  // el: what to watch (a canvas); shake(strength, dir) is called. Mouse / finger: wiggle fast (or click / tap);
  // the phone: shake it; keys: space bar or S (when keys is true).
  C.watchShakes = function (el, shake, keys) {
    var pts = [], last = 0, asked = false, down = null;
    function now() { return performance.now(); }
    function fire(s, dir, gap) {
      var t = now();
      if (t - last < (gap || 280)) return;
      last = t;
      shake(clamp(s, 0.35, 1.4), clamp(dir, -1, 1));
    }
    function askMotion() {                    // phones that ask first (iPhone) only ask after a tap
      if (asked) return;
      asked = true;
      var DM = window.DeviceMotionEvent;
      if (DM && typeof DM.requestPermission === "function") DM.requestPermission().then(function (r) { if (r === "granted") listenMotion(); }, function () {});
    }
    el.addEventListener("pointerdown", function (e) { down = { x: e.clientX, y: e.clientY, t: now() }; askMotion(); });
    el.addEventListener("pointerup", function (e) {
      if (down && now() - down.t < 350 && abs(e.clientX - down.x) + abs(e.clientY - down.y) < 12) fire(0.55, 0, 150);   // a tap: a little shake
      down = null;
    });
    el.addEventListener("pointercancel", function () { down = null; });
    el.addEventListener("pointermove", function (e) {
      var t = now();
      pts.push({ x: e.clientX, y: e.clientY, t: t });
      while (pts.length && t - pts[0].t > 650) pts.shift();
      if (pts.length < 5) return;
      var turns = 0, dist = 0, prev = 0, lastDx = 0;
      for (var i = 1; i < pts.length; i++) {
        var dx = pts[i].x - pts[i - 1].x, dy = pts[i].y - pts[i - 1].y, mv = abs(dx) >= abs(dy) ? dx : dy;
        dist += sqrt(dx * dx + dy * dy);
        if (abs(mv) > 2) { if (prev && (mv > 0) !== (prev > 0)) turns++; prev = mv; }
        if (dx) lastDx = dx;
      }
      var speed = dist / max(0.05, (t - pts[0].t) / 1000), scale = 1000 / max(320, min(window.innerWidth, window.innerHeight));
      if (turns >= 2 && speed * scale > 1500) fire(speed * scale / 3600, lastDx > 0 ? 1 : -1);
    });
    var motionOn = false;
    function listenMotion() {
      if (motionOn) return;
      motionOn = true;
      window.addEventListener("devicemotion", function (e) {
        var a = e.acceleration, ax, ay, az;
        if (a && a.x !== null) { ax = a.x; ay = a.y; az = a.z; }
        else if (e.accelerationIncludingGravity) { a = e.accelerationIncludingGravity; ax = a.x; ay = a.y; az = (a.z || 0) - 9.81; }
        else return;
        var m = sqrt(ax * ax + ay * ay + az * az);
        if (m > 11) fire(m / 22, ax > 0 ? 1 : -1, 350);
      });
    }
    if (window.DeviceMotionEvent && typeof window.DeviceMotionEvent.requestPermission !== "function") listenMotion();
    if (keys) window.addEventListener("keydown", function (e) {
      if (e.key === " " || e.key === "s" || e.key === "S") { e.preventDefault(); fire(1, Math.random() < 0.5 ? -1 : 1); }
    });
  };

  C.Jar = Jar;
  C.jarSprite = sequinImage;                 // (for the tests)
  C.trinketSprite = trinketImage;
  if (C.LIVE_DEFAULTS) Object.keys(C.JAR_DEFAULTS).forEach(function (k) { C.LIVE_DEFAULTS[k] = C.JAR_DEFAULTS[k]; });
})(CW);
