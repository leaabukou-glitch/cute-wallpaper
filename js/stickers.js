/* stickers.js - every sticker, theme and sticker world of the desktop app
   (cute_wallpaper.py, cute_wallpaper_pro.py, cute_wallpaper_worlds.py, cute_wallpaper_stationery.py).
   A sticker maker gets the dice (rng) and the theme's accent colours and returns a list of parts:
   [shape, colour (or a colour function), alpha, is it part of the body?]. The dice are used in exactly the
   same order as in Python, so a sticker looks the same in both apps.
   New here: rng.blink draws closed eyes (the live wallpaper lets the faces blink). */
"use strict";
(function (C) {
  var mix = C.mix, darker = C.darker, circle = C.circle, ellipse = C.ellipse, capsule = C.capsule, polygon = C.polygon;
  var star = C.star, smile = C.smile, ring = C.ring, stripes = C.stripes, rrect = C.rrect, cut = C.cut, inter = C.inter;
  var WHITE = C.WHITE, INK = C.INK, BLUSH = C.BLUSH, PI = Math.PI, cos = Math.cos, sin = Math.sin;
  var SIDES = [-1, 1];

  function part(p, shape, fill, alpha, body) { p.push([shape, fill, alpha === undefined ? 1.0 : alpha, !!body]); }
  C.part = part;

  function eye(p, rng, x, y, er) {           // one eye with its sparkle, or a closed eye when blinking
    rng.hadEyes = true;
    if (rng.blink) { part(p, smile(x, y - er * 0.35, er * 0.9, er * 0.24), INK); return; }
    part(p, circle(x, y, er), INK);
    part(p, circle(x - er * 0.3, y - er * 0.35, er * 0.38), WHITE);
  }
  function face(p, rng, ex, ey, er, my, blush, bx, by) {   // kawaii face: two eyes, a small 'w' mouth and rosy cheeks
    if (!rng.faces) return;
    blush = blush || 0.0; bx = bx || 0.0; by = by || 0.0;
    if (blush) SIDES.forEach(function (sx) { part(p, ellipse(sx * bx, by, blush, blush * 0.6), BLUSH, 0.55); });
    SIDES.forEach(function (sx) { eye(p, rng, sx * ex, ey, er); });
    var mr = er * 0.8;
    part(p, smile(-mr, my, mr, er * 0.17), INK);
    part(p, smile(mr, my, mr, er * 0.17), INK);
  }
  function eyes(p, rng, ex, ey, er, blush, bx, by) {        // eyes and cheeks, no mouth
    if (!rng.faces) return;
    if (blush) SIDES.forEach(function (sx) { part(p, ellipse(sx * bx, by, blush, blush * 0.6), BLUSH, 0.55); });
    SIDES.forEach(function (sx) { eye(p, rng, sx * ex, ey, er); });
  }
  function kface(p, rng, cx, cy, er, blush) {               // a face centred on (cx, cy)
    if (!rng.faces) return;
    er = er === undefined ? 0.075 : er;
    if (blush === undefined || blush) SIDES.forEach(function (sx) { part(p, ellipse(cx + sx * 4.2 * er, cy + 1.9 * er, 1.45 * er, 0.85 * er), BLUSH, 0.55); });
    SIDES.forEach(function (sx) { eye(p, rng, cx + sx * 2.2 * er, cy, er); });
    var mr = er * 0.8;
    part(p, smile(cx - mr, cy + 2.3 * er, mr, er * 0.17), INK);
    part(p, smile(cx + mr, cy + 2.3 * er, mr, er * 0.17), INK);
  }
  C.face = face;
  function colourful(acc) { var c = acc.filter(function (c) { return Math.min(c[0], c[1], c[2]) < 225; }); return c.length ? c : acc.slice(); }
  C.colourful = colourful;

  var CAT_FUR = [[255, 245, 232], [255, 198, 142], [203, 203, 216], [255, 190, 205]];
  var BUNNY_FUR = [[255, 255, 255], [255, 228, 238], [232, 224, 252], [255, 240, 214]];
  var BEAR_FUR = [[216, 167, 122], [240, 202, 162], [190, 152, 124], [255, 236, 214]];
  var M = {};                                 // all makers by name (the live wallpaper picks a motion by name)

  // ================================================================== CANDY (cute_wallpaper.py)
  M.cat = function (rng, acc) {
    var fur = rng.choice(CAT_FUR), inner = [255, 170, 190], p = [];
    SIDES.forEach(function (sx) {
      part(p, polygon([[sx * 0.93, -0.12], [sx * 0.8, -1.0], [sx * 0.22, -0.62]], 0.1), fur, 1, true);
      part(p, polygon([[sx * 0.8, -0.3], [sx * 0.72, -0.78], [sx * 0.38, -0.58]], 0.05), inner);
    });
    part(p, ellipse(0, 0.12, 1.0, 0.82), fur, 1, true);
    [-0.14, 0, 0.14].forEach(function (sx) { part(p, capsule(sx, -0.5, sx, -0.34, 0.025), darker(fur, 0.25)); });
    face(p, rng, 0.4, 0.12, 0.12, 0.36, 0.17, 0.66, 0.3);
    part(p, ellipse(0, 0.27, 0.07, 0.05), [255, 140, 160]);
    SIDES.forEach(function (sx) {
      [0.0, 0.1].forEach(function (dy) { part(p, capsule(sx * 0.62, 0.22 + dy, sx * 1.12, 0.14 + dy * 1.6, 0.012), darker(fur, 0.3), 0.8); });
    });
    return p;
  };
  M.bunny = function (rng, acc) {
    var fur = rng.choice(BUNNY_FUR), inner = [255, 176, 196], p = [];
    SIDES.forEach(function (sx) {
      part(p, capsule(sx * 0.4, -0.45, sx * 0.55, -1.25, 0.27), fur, 1, true);
      part(p, capsule(sx * 0.41, -0.55, sx * 0.52, -1.12, 0.13), inner);
    });
    part(p, ellipse(0, 0.2, 0.97, 0.78), fur, 1, true);
    face(p, rng, 0.38, 0.17, 0.12, 0.43, 0.17, 0.62, 0.35);
    part(p, ellipse(0, 0.31, 0.07, 0.05), [255, 140, 160]);
    return p;
  };
  M.bear = function (rng, acc) {
    var fur = rng.choice(BEAR_FUR), inner = mix(fur, [255, 190, 190], 0.6), p = [];
    SIDES.forEach(function (sx) {
      part(p, circle(sx * 0.7, -0.62, 0.32), fur, 1, true);
      part(p, circle(sx * 0.7, -0.62, 0.17), inner);
    });
    part(p, ellipse(0, 0.1, 1.0, 0.88), fur, 1, true);
    part(p, ellipse(0, 0.36, 0.4, 0.3), mix(fur, WHITE, 0.55));
    face(p, rng, 0.43, -0.02, 0.11, 0.5, 0.17, 0.7, 0.28);
    part(p, ellipse(0, 0.27, 0.11, 0.075), INK);
    part(p, capsule(0, 0.32, 0, 0.42, 0.018), INK);
    return p;
  };
  M.heart = function (rng, acc) {
    var c = rng.choice(acc), p = [];
    part(p, C.heart(0, 0, 1.0), c, 1, true);
    part(p, ellipse(-0.45, -0.38, 0.2, 0.1), WHITE, 0.55);
    if (rng.random() < 0.6) face(p, rng, 0.3, 0.0, 0.09, 0.22, 0.13, 0.52, 0.2);
    return p;
  };
  M.star = function (rng, acc) {
    var c = rng.choice([[255, 224, 102], [255, 236, 140], rng.choice(acc)]), p = [];
    part(p, star(0, 0.05, 1.05, 5, 0.52, 0.12), c, 1, true);
    part(p, ellipse(-0.35, -0.3, 0.17, 0.08), WHITE, 0.55);
    face(p, rng, 0.2, 0.05, 0.08, 0.2, 0.1, 0.38, 0.15);
    return p;
  };
  M.lolly = function (rng, acc) {
    var c1 = rng.choice(acc), c2 = WHITE, bow = rng.choice(acc), p = [];
    part(p, capsule(0, 0.25, 0, 1.25, 0.07), WHITE, 1, true);
    part(p, circle(0, -0.4, 0.82), C.spiral(c1, c2), 1, true);
    part(p, ellipse(-0.4, -0.78, 0.16, 0.08), WHITE, 0.6);
    SIDES.forEach(function (sx) { part(p, polygon([[0, 0.55], [sx * 0.34, 0.38], [sx * 0.34, 0.72]], 0.05), bow, 1, true); });
    part(p, circle(0, 0.55, 0.08), darker(bow, 0.12));
    return p;
  };
  M.candy = function (rng, acc) {
    var c1 = rng.choice(acc), wrap = rng.choice(acc), p = [];
    SIDES.forEach(function (sx) {
      part(p, polygon([[sx * 0.5, 0], [sx * 1.2, -0.42], [sx * 1.2, 0.42]], 0.07), wrap, 1, true);
      part(p, capsule(sx * 0.78, -0.12, sx * 0.78, 0.12, 0.02), WHITE, 0.5);
    });
    part(p, ellipse(0, 0, 0.66, 0.46), stripes(c1, WHITE, 0.7, 0.7, 1.6), 1, true);
    part(p, ellipse(-0.22, -0.24, 0.2, 0.06), WHITE, 0.5);
    face(p, rng, 0.2, 0.0, 0.055, 0.1, 0.09, 0.36, 0.1);
    return p;
  };
  M.cupcake = function (rng, acc) {
    var wrap = rng.choice(acc), frost = rng.choice([[255, 236, 245], [255, 214, 232], [255, 245, 214]]), p = [];
    part(p, polygon([[-0.66, 0.0], [0.66, 0.0], [0.5, 0.95], [-0.5, 0.95]], 0.07), stripes(wrap, mix(wrap, WHITE, 0.45), 1, 0, 3.2), 1, true);
    part(p, ellipse(0, -0.08, 0.78, 0.34), frost, 1, true);
    part(p, ellipse(0, -0.4, 0.58, 0.3), frost, 1, true);
    part(p, circle(0, -0.68, 0.32), frost, 1, true);
    part(p, circle(0.04, -1.0, 0.15), [235, 60, 90], 1, true);
    part(p, circle(0.0, -1.04, 0.045), WHITE, 0.7);
    part(p, capsule(0.04, -1.14, 0.12, -1.3, 0.02), [90, 140, 70]);
    for (var n = 0; n < 7; n++) {
      var sx = rng.uniform(-0.5, 0.5), sy = rng.uniform(-0.55, -0.05), a = rng.uniform(0, PI);
      part(p, capsule(sx, sy, sx + 0.1 * cos(a), sy + 0.1 * sin(a), 0.022), rng.choice(acc));
    }
    face(p, rng, 0.2, 0.4, 0.075, 0.55, 0.1, 0.38, 0.5);
    return p;
  };
  M.donut = function (rng, acc) {
    var icing = rng.choice(acc), ph = rng.uniform(0, 6), p = [];
    function wavy(x, y) { var r = C.hyp(x, y); return Math.max(r - (0.82 + 0.05 * sin(7 * Math.atan2(y, x) + ph)), 0.3 - r); }
    part(p, ring(0, 0, 1.0, 0.27), [236, 184, 120], 1, true);
    part(p, [wavy, [0, 0, 0.9]], icing);
    for (var n = 0; n < 11; n++) {
      var a = rng.uniform(0, 2 * PI), r = rng.uniform(0.42, 0.74);
      var sx = r * cos(a), sy = r * sin(a), t = rng.uniform(0, PI);
      part(p, capsule(sx, sy, sx + 0.09 * cos(t), sy + 0.09 * sin(t), 0.022), rng.choice([[255, 255, 255], [255, 233, 120], [150, 225, 210], [190, 150, 240]]));
    }
    face(p, rng, 0.27, 0.5, 0.06, 0.62, 0.07, 0.42, 0.6);
    return p;
  };
  M.icecream = function (rng, acc) {
    var s1 = rng.choice(acc), s2 = rng.choice([[255, 236, 245], [255, 245, 214], [214, 245, 232]]), p = [];
    part(p, polygon([[-0.55, 0.08], [0.55, 0.08], [0, 1.5]], 0.06), C.waffle([238, 196, 130], [205, 150, 90]), 1, true);
    part(p, circle(0, -0.55, 0.52), s2, 1, true);
    part(p, ellipse(0, 0.4, 0.72, 0.2), mix(s1, WHITE, 0.3), 1, true);
    part(p, circle(0.0, -0.06, 0.66), s1, 1, true);
    part(p, circle(0.05, -1.17, 0.14), [235, 60, 90], 1, true);
    part(p, ellipse(-0.3, -0.3, 0.14, 0.06), WHITE, 0.55);
    face(p, rng, 0.22, -0.04, 0.065, 0.08, 0.1, 0.4, 0.06);
    return p;
  };
  M.sparkle = function (rng, acc) { var p = []; part(p, star(0, 0, 1.0, 4, 0.28, 0.0), rng.choice([WHITE, [255, 240, 160]]), 1, true); return p; };
  M.dot = function (rng, acc) { var p = []; part(p, circle(0, 0, 1.0), WHITE, 0.75); return p; };

  // ================================================================== SPACE (cute_wallpaper_pro.py)
  M.planet = function (rng, acc) {
    var c1 = rng.choice(acc), c2 = rng.choice(acc), rc = rng.choice(acc), ringshape = C.ering(0, 0.05, 1.38, 0.42, 1.02, 0.25), p = [];
    part(p, ringshape, mix(rc, WHITE, 0.25), 1, true);
    part(p, circle(0, 0, 0.8), stripes(c1, c2, 0, 1, 1.5, 2.2), 1, true);
    part(p, ellipse(-0.3, -0.45, 0.2, 0.09), WHITE, 0.55);
    part(p, C.keepBelow(ringshape, 0.05), mix(rc, WHITE, 0.25));
    face(p, rng, 0.28, -0.08, 0.1, 0.18, 0.14, 0.5, 0.1);
    return p;
  };
  M.moon = function (rng, acc) {
    var c = rng.choice([[255, 244, 200], [255, 236, 170], [232, 232, 250]]), p = [];
    part(p, circle(0, 0, 0.95), c, 1, true);
    [[-0.58, -0.45, 0.15], [0.5, -0.58, 0.11], [0.66, 0.46, 0.14], [-0.42, 0.7, 0.1]].forEach(function (q) { part(p, circle(q[0], q[1], q[2]), darker(c, 0.12)); });
    part(p, ellipse(-0.4, -0.5, 0.2, 0.09), WHITE, 0.55);
    face(p, rng, 0.33, -0.02, 0.11, 0.24, 0.15, 0.55, 0.14);
    return p;
  };
  M.rocket = function (rng, acc) {
    var c1 = rng.choice(acc), body = capsule(0, -0.5, 0, 0.3, 0.42), p = [];
    part(p, polygon([[-0.22, 0.5], [0, 1.3], [0.22, 0.5]], 0.08), [255, 150, 60], 1, true);
    part(p, polygon([[-0.11, 0.55], [0, 1.0], [0.11, 0.55]], 0.05), [255, 226, 120]);
    SIDES.forEach(function (sx) { part(p, polygon([[sx * 0.3, -0.05], [sx * 0.8, 0.72], [sx * 0.3, 0.5]], 0.06), c1, 1, true); });
    part(p, body, WHITE, 1, true);
    part(p, cut(body, -0.52), c1);
    part(p, circle(0, -0.2, 0.22), [120, 150, 200]);
    part(p, circle(0, -0.2, 0.17), [170, 230, 255]);
    part(p, ellipse(-0.06, -0.26, 0.05, 0.03), WHITE, 0.8);
    face(p, rng, 0.14, 0.24, 0.055, 0.35, 0.06, 0.27, 0.3);
    return p;
  };
  M.ufo = function (rng, acc) {
    var c = rng.choice(acc), p = [];
    part(p, circle(0, -0.22, 0.52), [170, 230, 255], 1, true);
    part(p, ellipse(-0.2, -0.42, 0.14, 0.07), WHITE, 0.65);
    part(p, ellipse(0, 0.1, 1.08, 0.38), [205, 205, 222], 1, true);
    part(p, ellipse(0, 0.3, 0.85, 0.12), mix(c, WHITE, 0.2));
    [-0.78, -0.42, 0.42, 0.78].forEach(function (x) { part(p, circle(x, 0.26, 0.07), rng.choice([[255, 236, 140], [255, 140, 190], [130, 220, 255]])); });
    face(p, rng, 0.3, 0.04, 0.075, 0.15, 0.1, 0.55, 0.12);
    return p;
  };
  M.comet = function (rng, acc) {
    var c = rng.choice([[255, 224, 102], [255, 236, 140]]), tail = rng.choice(acc), p = [];
    part(p, polygon([[-0.4, -0.6], [-1.5, 0.95], [0.25, 0.4]], 0.1), mix(tail, WHITE, 0.35), 0.95, true);
    part(p, polygon([[-0.3, -0.4], [-1.15, 0.7], [0.1, 0.3]], 0.06), mix(tail, WHITE, 0.7));
    part(p, star(0, -0.05, 0.78, 5, 0.52, 0.12), c, 1, true);
    part(p, ellipse(-0.25, -0.35, 0.15, 0.07), WHITE, 0.55);
    face(p, rng, 0.2, -0.05, 0.07, 0.1, 0.09, 0.36, 0.02);
    return p;
  };
  M.alien = function (rng, acc) {
    var g = rng.choice([[166, 232, 150], [190, 240, 140], [150, 225, 210]]), p = [];
    SIDES.forEach(function (sx) {
      part(p, capsule(sx * 0.35, -0.55, sx * 0.55, -1.0, 0.04), darker(g, 0.3), 1, true);
      part(p, circle(sx * 0.57, -1.03, 0.13), rng.choice(acc), 1, true);
    });
    part(p, ellipse(0, 0.05, 0.95, 0.8), g, 1, true);
    part(p, ellipse(-0.45, -0.38, 0.2, 0.09), WHITE, 0.5);
    if (rng.faces) {
      SIDES.forEach(function (sx) {
        rng.hadEyes = true; if (rng.blink) part(p, smile(sx * 0.4, -0.04, 0.2, 0.05), INK);
        else { part(p, ellipse(sx * 0.4, 0.0, 0.2, 0.28), INK); part(p, circle(sx * 0.4 - 0.06, -0.1, 0.07), WHITE); }
        part(p, ellipse(sx * 0.62, 0.32, 0.14, 0.085), BLUSH, 0.55);
      });
      part(p, smile(0, 0.4, 0.14, 0.03), INK);
    }
    return p;
  };

  // ================================================================== NATURE
  M.flower = function (rng, acc) {
    var petal = rng.choice(acc), n = rng.choice([5, 6]), ph = rng.uniform(0, 6.28), p = [], i, a;
    for (i = 0; i < n; i++) { a = ph + 2 * PI * i / n; part(p, circle(0.62 * cos(a), 0.62 * sin(a), 0.42), petal, 1, true); }
    for (i = 0; i < n; i++) { a = ph + 2 * PI * i / n; part(p, circle(0.7 * cos(a), 0.7 * sin(a), 0.2), mix(petal, WHITE, 0.45)); }
    var mid = [255, 224, 110];
    if (Math.abs(petal[0] - mid[0]) + Math.abs(petal[1] - mid[1]) + Math.abs(petal[2] - mid[2]) < 140) mid = [255, 150, 90];
    part(p, circle(0, 0, 0.5), mid, 1, true);
    face(p, rng, 0.2, -0.03, 0.075, 0.13, 0.1, 0.33, 0.06);
    return p;
  };
  M.mushroom = function (rng, acc) {
    var capc = rng.choice([[255, 110, 130], [255, 150, 110], [190, 150, 240]]), p = [];
    part(p, capsule(0, 0.1, 0, 0.7, 0.36), [255, 244, 226], 1, true);
    part(p, cut(ellipse(0, -0.05, 1.0, 0.78), 0.25), capc, 1, true);
    [[-0.48, -0.38, 0.15], [0.12, -0.6, 0.18], [0.55, -0.28, 0.14], [-0.1, -0.12, 0.09]].forEach(function (q) { part(p, circle(q[0], q[1], q[2]), WHITE); });
    part(p, ellipse(-0.5, -0.6, 0.16, 0.07), WHITE, 0.45);
    face(p, rng, 0.14, 0.5, 0.05, 0.6, 0.06, 0.25, 0.62);
    return p;
  };
  M.sun = function (rng, acc) {
    var p = [];
    part(p, star(0, 0, 1.15, 12, 0.78, 0.06), [255, 196, 80], 1, true);
    part(p, circle(0, 0, 0.78), [255, 224, 102], 1, true);
    part(p, ellipse(-0.3, -0.42, 0.2, 0.09), WHITE, 0.55);
    face(p, rng, 0.28, -0.04, 0.1, 0.22, 0.14, 0.5, 0.12);
    return p;
  };
  M.cloud = function (rng, acc) {
    var c = rng.choice([[214, 236, 255], [232, 226, 255], [255, 228, 240]]), p = [];
    [[-0.55, 0.12, 0.42], [-0.15, -0.2, 0.5], [0.38, -0.05, 0.45], [0.75, 0.18, 0.32]].forEach(function (q) { part(p, circle(q[0], q[1], q[2]), c, 1, true); });
    part(p, capsule(-0.55, 0.32, 0.75, 0.32, 0.3), c, 1, true);
    part(p, ellipse(-0.25, -0.42, 0.2, 0.08), WHITE, 0.7);
    face(p, rng, 0.25, 0.1, 0.08, 0.26, 0.12, 0.48, 0.2);
    return p;
  };
  M.butterfly = function (rng, acc) {
    var c1 = rng.choice(acc), c2 = rng.choice(acc), p = [];
    SIDES.forEach(function (sx) {
      part(p, circle(sx * 0.52, -0.3, 0.52), c1, 1, true);
      part(p, circle(sx * 0.4, 0.38, 0.36), c2, 1, true);
      part(p, circle(sx * 0.58, -0.34, 0.2), mix(c1, WHITE, 0.6));
      part(p, circle(sx * 0.42, 0.4, 0.13), mix(c2, WHITE, 0.6));
      part(p, capsule(sx * 0.08, -0.72, sx * 0.3, -1.15, 0.025), INK, 1, true);
      part(p, circle(sx * 0.3, -1.15, 0.06), INK, 1, true);
    });
    part(p, capsule(0, -0.5, 0, 0.55, 0.12), [120, 80, 110], 1, true);
    part(p, circle(0, -0.55, 0.17), [120, 80, 110], 1, true);
    if (rng.faces) SIDES.forEach(function (sx) { part(p, circle(sx * 0.065, -0.57, 0.035), WHITE); });
    return p;
  };
  M.ladybug = function (rng, acc) {
    var red = rng.choice([[255, 96, 110], [255, 130, 100]]), p = [];
    SIDES.forEach(function (sx) {
      part(p, capsule(sx * 0.3, -0.7, sx * 0.5, -1.0, 0.03), INK, 1, true);
      part(p, circle(sx * 0.5, -1.02, 0.08), INK, 1, true);
    });
    part(p, circle(0, 0.05, 0.92), red, 1, true);
    [[-0.62, -0.4, 0.14], [0.62, -0.4, 0.14], [-0.5, 0.58, 0.13], [0.5, 0.58, 0.13], [0, -0.68, 0.1]].forEach(function (q) { part(p, circle(q[0], q[1], q[2]), INK); });
    part(p, ellipse(-0.35, -0.55, 0.18, 0.08), WHITE, 0.5);
    face(p, rng, 0.3, 0.0, 0.1, 0.24, 0.14, 0.52, 0.2);
    return p;
  };
  M.leaf = function (rng, acc) {
    var g = rng.choice([[150, 222, 120], [120, 205, 130], [190, 235, 120]]), a = rng.uniform(0.5, 1.0);
    var ax = cos(a), ay = sin(a), px = -ay * 0.75, py = ax * 0.75, R = C.hyp(1.05, 0.75);
    var lens = inter(circle(px, py, R), circle(-px, -py, R), [0, 0, 1.1]), p = [];
    part(p, lens, g, 1, true);
    part(p, capsule(-ax * 0.95, -ay * 0.95, ax * 0.95, ay * 0.95, 0.03), darker(g, 0.18));
    part(p, capsule(ax * 0.95, ay * 0.95, ax * 1.3, ay * 1.3, 0.04), darker(g, 0.3), 1, true);
    face(p, rng, 0.2, 0.0, 0.08, 0.15, 0.1, 0.34, 0.08);
    return p;
  };

  // ================================================================== CYBERPUNK
  M.robot = function (rng, acc) {
    var metal = rng.choice([[214, 222, 245], [232, 226, 250], [200, 236, 245]]), glow = rng.choice(acc), dk = darker(metal, 0.3), p = [];
    part(p, capsule(0, -0.78, 0, -1.08, 0.04), dk, 1, true);
    part(p, circle(0, -1.13, 0.12), glow, 1, true);
    SIDES.forEach(function (sx) { part(p, capsule(sx * 1.0, -0.05, sx * 1.0, 0.3, 0.13), darker(metal, 0.15), 1, true); });
    part(p, polygon([[-0.85, -0.65], [0.85, -0.65], [0.85, 0.7], [-0.85, 0.7]], 0.17), metal, 1, true);
    part(p, polygon([[-0.66, -0.42], [0.66, -0.42], [0.66, 0.42], [-0.66, 0.42]], 0.14), [34, 26, 76]);
    part(p, ellipse(-0.38, -0.3, 0.17, 0.05), WHITE, 0.3);
    if (rng.faces) {
      SIDES.forEach(function (sx) {
        rng.hadEyes = true; if (rng.blink) part(p, capsule(sx * 0.3 - 0.12, -0.06, sx * 0.3 + 0.12, -0.06, 0.035), glow);
        else { part(p, circle(sx * 0.3, -0.06, 0.14), glow); part(p, circle(sx * 0.3 - 0.04, -0.1, 0.05), WHITE); }
        part(p, ellipse(sx * 0.5, 0.17, 0.1, 0.06), [255, 100, 170], 0.6);
      });
      part(p, smile(0, 0.1, 0.12, 0.03), glow);
    } else part(p, capsule(-0.4, 0.0, 0.4, 0.0, 0.03), glow, 0.85);
    [-0.25, 0, 0.25].forEach(function (x) { part(p, capsule(x, 0.57, x, 0.65, 0.025), dk); });
    SIDES.forEach(function (sx) { part(p, circle(sx * 0.74, -0.55, 0.04), dk); });
    return p;
  };
  M.cybercat = function (rng, acc) {
    var p = M.cat(rng, acc), vis = rng.choice(acc);
    part(p, capsule(-0.74, 0.12, 0.74, 0.12, 0.19), mix(vis, [20, 10, 60], 0.3), 0.66);
    part(p, ellipse(-0.36, 0.05, 0.28, 0.035), WHITE, 0.6);
    part(p, circle(-0.86, -0.28, 0.05), vis);
    return p;
  };
  M.bolt = function (rng, acc) {
    var c = rng.choice([[255, 230, 80], [255, 110, 205], [70, 235, 255]]), p = [];
    part(p, polygon([[0.3, -1.05], [-0.5, 0.15], [-0.02, 0.15], [-0.3, 1.05], [0.55, -0.25], [0.05, -0.25]], 0.06), c, 1, true);
    part(p, polygon([[0.2, -0.82], [-0.28, -0.1], [-0.2, -0.1], [0.24, -0.72]], 0.02), WHITE, 0.5);
    face(p, rng, 0.17, -0.07, 0.065, 0.06, 0.09, 0.29, 0.0);
    return p;
  };
  M.gamepad = function (rng, acc) {
    var c = rng.choice([[236, 228, 255], [255, 226, 244], [220, 244, 255]]), dk = [70, 60, 120], p = [];
    SIDES.forEach(function (sx) {
      part(p, circle(sx * 0.72, 0.5, 0.38), c, 1, true);
      part(p, capsule(sx * 0.78, -0.82, sx * 0.42, -0.82, 0.07), darker(c, 0.15), 1, true);
    });
    part(p, polygon([[-0.8, -0.45], [0.8, -0.45], [0.8, 0.4], [-0.8, 0.4]], 0.3), c, 1, true);
    part(p, ellipse(-0.45, -0.52, 0.3, 0.07), WHITE, 0.5);
    part(p, capsule(-0.8, -0.05, -0.44, -0.05, 0.07), dk);
    part(p, capsule(-0.62, -0.23, -0.62, 0.13, 0.07), dk);
    [[0.62, -0.22], [0.62, 0.12], [0.44, -0.05], [0.8, -0.05]].forEach(function (q) { part(p, circle(q[0], q[1], 0.075), rng.choice(acc)); });
    face(p, rng, 0.17, -0.05, 0.075, 0.1, 0.09, 0.3, 0.08);
    return p;
  };
  M.cassette = function (rng, acc) {
    var c = rng.choice(acc), body = mix(c, WHITE, 0.25), p = [];
    part(p, polygon([[-0.82, -0.55], [0.82, -0.55], [0.82, 0.55], [-0.82, 0.55]], 0.16), body, 1, true);
    part(p, polygon([[-0.66, -0.46], [0.66, -0.46], [0.66, -0.02], [-0.66, -0.02]], 0.06), [255, 250, 240]);
    part(p, polygon([[-0.46, 0.14], [0.46, 0.14], [0.46, 0.42], [-0.46, 0.42]], 0.1), [50, 40, 96]);
    SIDES.forEach(function (sx) { part(p, circle(sx * 0.22, 0.28, 0.1), [240, 236, 250]); part(p, circle(sx * 0.22, 0.28, 0.04), [50, 40, 96]); });
    part(p, polygon([[-0.6, 0.6], [0.6, 0.6], [0.46, 0.5], [-0.46, 0.5]], 0.02), darker(body, 0.2));
    part(p, ellipse(-0.45, -0.5, 0.2, 0.04), WHITE, 0.5);
    face(p, rng, 0.2, -0.2, 0.07, -0.08, 0.08, 0.42, -0.12);
    return p;
  };

  // ================================================================== OCEAN (cute_wallpaper_worlds.py)
  M.fish = function (rng, acc) {
    var c = rng.choice(acc), fin = darker(c, 0.1), p = [];
    part(p, polygon([[0.55, 0.0], [1.12, -0.5], [1.12, 0.5]], 0.12), fin, 1, true);
    part(p, polygon([[-0.3, -0.5], [0.05, -0.98], [0.4, -0.42]], 0.08), fin, 1, true);
    part(p, ellipse(-0.1, 0.0, 0.82, 0.64), c, 1, true);
    part(p, ellipse(-0.1, 0.34, 0.62, 0.25), mix(c, WHITE, 0.55), 0.85);
    [0.3, 0.46].forEach(function (x) { part(p, capsule(x, -0.28, x, 0.28, 0.03), darker(c, 0.2), 0.45); });
    part(p, ellipse(-0.4, -0.4, 0.2, 0.08), WHITE, 0.55);
    face(p, rng, 0.2, -0.08, 0.09, 0.14, 0.14, 0.42, 0.1);
    return p;
  };
  M.jelly = function (rng, acc) {
    var c = rng.choice([[255, 170, 210], [200, 170, 255], [170, 220, 255], [255, 190, 180]]), p = [];
    [-0.6, -0.2, 0.2, 0.6].forEach(function (x) { part(p, capsule(x, 0.1, x * 1.12, 0.98, 0.07), mix(c, WHITE, 0.35), 1, true); });
    part(p, cut(ellipse(0, 0.0, 1.0, 0.95), 0.3), c, 1, true);
    [[-0.55, -0.45, 0.1], [0.55, -0.4, 0.08], [0.0, -0.72, 0.07]].forEach(function (q) { part(p, circle(q[0], q[1], q[2]), mix(c, WHITE, 0.6)); });
    part(p, ellipse(-0.4, -0.55, 0.22, 0.09), WHITE, 0.6);
    face(p, rng, 0.3, -0.12, 0.1, 0.1, 0.15, 0.55, 0.08);
    return p;
  };
  M.shell = function (rng, acc) {
    var c = rng.choice([[255, 196, 214], [255, 222, 190], [220, 200, 255], [255, 236, 180]]), dk = darker(c, 0.18), p = [], i, a;
    part(p, polygon([[-0.3, 0.35], [0.3, 0.35], [0.2, 0.72], [-0.2, 0.72]], 0.06), dk, 1, true);
    part(p, cut(circle(0, 0.4, 0.8), 0.46), c, 1, true);
    for (i = 0; i < 7; i++) { a = -PI + (i + 0.5) * PI / 7; part(p, circle(0.8 * cos(a), 0.4 + 0.8 * sin(a), 0.2), c, 1, true); }
    for (i = 1; i < 7; i++) { a = -PI + i * PI / 7; part(p, capsule(0.5 * cos(a), 0.4 + 0.5 * sin(a), 0.92 * cos(a), 0.4 + 0.92 * sin(a), 0.018), dk, 0.6); }
    face(p, rng, 0.2, 0.04, 0.075, 0.2, 0.1, 0.38, 0.14);
    return p;
  };
  M.whale = function (rng, acc) {
    var c = rng.choice([[120, 180, 245], [150, 200, 250], [170, 170, 250], [120, 210, 230]]), wet = [200, 238, 255], p = [];
    part(p, capsule(0.8, 0.12, 1.08, -0.4, 0.12), c, 1, true);
    part(p, circle(1.02, -0.52, 0.19), c, 1, true);
    part(p, circle(1.26, -0.42, 0.16), c, 1, true);
    part(p, capsule(-0.2, -0.5, -0.2, -0.82, 0.035), wet, 1, true);
    part(p, capsule(-0.2, -0.82, -0.4, -0.95, 0.035), wet, 1, true);
    part(p, capsule(-0.2, -0.82, 0.0, -0.95, 0.035), wet, 1, true);
    [-0.44, 0.04].forEach(function (x) { part(p, circle(x, -0.88, 0.05), wet, 1, true); });
    part(p, ellipse(-0.1, 0.1, 0.95, 0.68), c, 1, true);
    part(p, ellipse(-0.1, 0.38, 0.8, 0.28), mix(c, WHITE, 0.6), 0.9);
    part(p, ellipse(-0.45, -0.3, 0.2, 0.08), WHITE, 0.5);
    face(p, rng, 0.3, 0.0, 0.1, 0.17, 0.15, 0.52, 0.12);
    return p;
  };
  M.starfish = function (rng, acc) {
    var c = rng.choice([[255, 150, 140], [255, 190, 110], [255, 140, 190]]), p = [];
    part(p, star(0, 0.02, 1.05, 5, 0.5, 0.16), c, 1, true);
    for (var k = 0; k < 5; k++) {
      var a = -PI / 2 + 2 * PI * k / 5;
      [0.55, 0.72, 0.88].forEach(function (d) { part(p, circle(d * cos(a), 0.02 + d * sin(a), 0.04), mix(c, WHITE, 0.55)); });
    }
    part(p, ellipse(-0.3, -0.35, 0.15, 0.07), WHITE, 0.5);
    face(p, rng, 0.17, 0.0, 0.07, 0.14, 0.1, 0.33, 0.1);
    return p;
  };
  M.bubble = function (rng, acc) {
    var c = rng.choice([[190, 235, 255], [220, 225, 255], [200, 250, 240]]), p = [];
    part(p, circle(0, 0, 1.0), c, 0.55, true);
    part(p, ring(0, 0, 0.93, 0.86), WHITE, 0.6);
    part(p, ellipse(-0.42, -0.45, 0.22, 0.11), WHITE, 0.85);
    part(p, circle(0.4, 0.42, 0.09), WHITE, 0.6);
    return p;
  };

  // ================================================================== HALLOWEEN
  M.ghost = function (rng, acc) {
    var c = rng.choice([[252, 250, 255], [240, 232, 255], [226, 250, 236], [255, 236, 246]]), p = [];
    SIDES.forEach(function (sx) { part(p, capsule(sx * 0.72, 0.05, sx * 1.05, -0.12, 0.13), c, 1, true); });
    part(p, circle(0, -0.15, 0.78), c, 1, true);
    part(p, polygon([[-0.78, -0.15], [0.78, -0.15], [0.78, 0.7], [-0.78, 0.7]]), c, 1, true);
    [-0.52, 0.0, 0.52].forEach(function (x) { part(p, circle(x, 0.7, 0.28), c, 1, true); });
    part(p, ellipse(-0.4, -0.6, 0.18, 0.08), WHITE, 0.7);
    face(p, rng, 0.28, -0.18, 0.11, 0.08, 0.17, 0.5, 0.0);
    return p;
  };
  M.pumpkin = function (rng, acc) {
    var c = rng.choice([[255, 150, 50], [255, 128, 40], [255, 170, 70]]), dk = darker(c, 0.15), p = [];
    part(p, capsule(0.0, -0.72, 0.08, -1.0, 0.09), [96, 170, 90], 1, true);
    part(p, ellipse(-0.5, 0.1, 0.52, 0.72), c, 1, true);
    part(p, ellipse(0.5, 0.1, 0.52, 0.72), c, 1, true);
    part(p, ellipse(0.0, 0.08, 0.62, 0.78), c, 1, true);
    [-0.36, 0.36].forEach(function (x) { part(p, capsule(x, -0.5, x * 1.05, 0.68, 0.014), dk, 0.5); });
    part(p, ellipse(0.28, -0.86, 0.18, 0.07), [110, 190, 100], 1, true);
    part(p, ellipse(-0.45, -0.45, 0.17, 0.09), WHITE, 0.45);
    face(p, rng, 0.25, 0.0, 0.09, 0.22, 0.16, 0.5, 0.15);
    return p;
  };
  M.bat = function (rng, acc) {
    var body = [150, 110, 215], wing = [112, 78, 182], p = [];
    SIDES.forEach(function (sx) {
      part(p, polygon([[sx * 0.25, -0.2], [sx * 0.75, -0.7], [sx * 1.2, -0.35], [sx * 1.12, 0.15], [sx * 0.92, 0.0], [sx * 0.7, 0.3], [sx * 0.5, 0.05], [sx * 0.3, 0.3]], 0.05), wing, 1, true);
      part(p, polygon([[sx * 0.42, -0.35], [sx * 0.34, -0.95], [sx * 0.1, -0.5]], 0.05), body, 1, true);
      part(p, polygon([[sx * 0.36, -0.45], [sx * 0.32, -0.75], [sx * 0.2, -0.5]], 0.02), [255, 170, 200]);
    });
    part(p, circle(0, 0, 0.55), body, 1, true);
    part(p, ellipse(-0.25, -0.3, 0.15, 0.07), WHITE, 0.5);
    face(p, rng, 0.2, -0.05, 0.08, 0.12, 0.12, 0.36, 0.05);
    SIDES.forEach(function (sx) { part(p, polygon([[sx * 0.1, 0.3], [sx * 0.03, 0.3], [sx * 0.065, 0.4]]), WHITE); });
    return p;
  };
  M.candycorn = function (rng, acc) {
    function bands(lx, ly) {
      var a = C.smoothstep((ly + 0.28) / 0.06), b = C.smoothstep((ly - 0.24) / 0.06);
      return mix(mix([255, 252, 245], [255, 150, 40], a), [255, 214, 60], b);
    }
    var p = [];
    part(p, polygon([[0, -1.0], [0.72, 0.8], [-0.72, 0.8]], 0.14), bands, 1, true);
    part(p, ellipse(-0.18, -0.55, 0.07, 0.14), WHITE, 0.5);
    face(p, rng, 0.17, 0.02, 0.06, 0.18, 0.09, 0.27, 0.1);
    return p;
  };
  M.witchhat = function (rng, acc) {
    var hat = rng.choice([[150, 100, 215], [120, 84, 190], [170, 120, 235]]), gold = [255, 214, 90], p = [];
    part(p, ellipse(0, 0.58, 1.08, 0.26), darker(hat, 0.2), 1, true);
    part(p, polygon([[-0.58, 0.58], [0.58, 0.58], [0.12, -1.0]], 0.1), hat, 1, true);
    part(p, rrect(0, 0.45, 0.6, 0.11, 0.03), [255, 140, 60]);
    part(p, rrect(0, 0.45, 0.1, 0.1, 0.02), gold);
    part(p, ellipse(-0.18, -0.3, 0.06, 0.18), WHITE, 0.35);
    face(p, rng, 0.17, 0.08, 0.065, 0.22, 0.09, 0.28, 0.14);
    return p;
  };

  // ================================================================== WINTER
  M.snowman = function (rng, acc) {
    var w = [250, 252, 255], scarf = rng.choice(colourful(acc)), p = [];
    SIDES.forEach(function (sx) { part(p, capsule(sx * 0.5, 0.3, sx * 1.0, 0.05, 0.04), [130, 95, 70], 1, true); });
    part(p, circle(0, 0.5, 0.6), w, 1, true);
    part(p, circle(0, -0.38, 0.45), w, 1, true);
    part(p, capsule(-0.5, -0.8, 0.5, -0.8, 0.06), [70, 60, 110], 1, true);
    part(p, rrect(0, -1.0, 0.3, 0.2, 0.05), [70, 60, 110], 1, true);
    part(p, rrect(0, -0.88, 0.3, 0.05, 0.01), scarf);
    part(p, capsule(-0.4, 0.04, 0.4, 0.04, 0.1), scarf, 1, true);
    part(p, capsule(0.26, 0.08, 0.36, 0.42, 0.09), scarf, 1, true);
    part(p, ellipse(0.0, -0.37, 0.06, 0.045), [255, 150, 60]);
    [0.3, 0.5, 0.7].forEach(function (y) { part(p, circle(0, y, 0.05), [90, 90, 130]); });
    part(p, ellipse(-0.45, 0.35, 0.12, 0.2), [225, 235, 250], 0.5);
    face(p, rng, 0.16, -0.47, 0.055, -0.27, 0.08, 0.3, -0.33);
    return p;
  };
  M.penguin = function (rng, acc) {
    var body = rng.choice([[70, 84, 140], [60, 60, 100], [90, 100, 160]]), beak = [255, 170, 60], p = [];
    SIDES.forEach(function (sx) {
      part(p, ellipse(sx * 0.8, 0.18, 0.17, 0.45), body, 1, true);
      part(p, ellipse(sx * 0.3, 0.98, 0.22, 0.09), beak, 1, true);
    });
    part(p, ellipse(0, 0.05, 0.78, 0.95), body, 1, true);
    part(p, ellipse(0, 0.25, 0.56, 0.7), WHITE);
    part(p, ellipse(0, -0.42, 0.5, 0.38), WHITE);
    part(p, polygon([[-0.12, -0.3], [0.12, -0.3], [0, -0.14]], 0.04), beak);
    part(p, ellipse(-0.45, -0.7, 0.16, 0.07), WHITE, 0.3);
    eyes(p, rng, 0.2, -0.5, 0.07, 0.1, 0.36, -0.32);
    return p;
  };
  M.snowflake = function (rng, acc) {
    var c = rng.choice([[120, 175, 240], [150, 190, 250], [170, 160, 245]]), p = [];
    for (var k = 0; k < 6; k++) {
      var a = k * PI / 3 - PI / 2, ca = cos(a), sa = sin(a);
      part(p, capsule(0, 0, 0.95 * ca, 0.95 * sa, 0.075), c, 1, true);
      [0.55, 0.78].forEach(function (d) {
        SIDES.forEach(function (sg) { var b = a + sg * 0.9; part(p, capsule(d * ca, d * sa, d * ca + 0.2 * cos(b), d * sa + 0.2 * sin(b), 0.05), c, 1, true); });
      });
    }
    part(p, circle(0, 0, 0.34), WHITE, 1, true);
    face(p, rng, 0.11, -0.04, 0.05, 0.08, 0.06, 0.2, 0.03);
    return p;
  };
  M.gift = function (rng, acc) {
    var c = rng.choice(colourful(acc)), rib = rng.choice([[255, 236, 140], [255, 255, 255], [255, 150, 200]]), p = [];
    if (Math.abs(rib[0] - c[0]) + Math.abs(rib[1] - c[1]) + Math.abs(rib[2] - c[2]) < 120) rib = WHITE;
    part(p, rrect(0, 0.28, 0.72, 0.55, 0.06), c, 1, true);
    part(p, rrect(0, -0.33, 0.8, 0.2, 0.06), mix(c, WHITE, 0.15), 1, true);
    part(p, rrect(0, 0.15, 0.11, 0.68, 0.02), rib);
    part(p, ellipse(-0.24, -0.7, 0.26, 0.17), rib, 1, true);
    part(p, ellipse(0.24, -0.7, 0.26, 0.17), rib, 1, true);
    part(p, circle(0, -0.62, 0.1), darker(rib, 0.15));
    part(p, ellipse(-0.45, -0.02, 0.15, 0.07), WHITE, 0.4);
    face(p, rng, 0.3, 0.3, 0.08, 0.47, 0.11, 0.5, 0.45);
    return p;
  };
  M.tree = function (rng, acc) {
    var g = rng.choice([[90, 190, 110], [70, 170, 100], [110, 200, 120]]), p = [];
    part(p, rrect(0, 0.85, 0.12, 0.12, 0.03), [150, 105, 80], 1, true);
    part(p, polygon([[0, -0.15], [0.95, 0.75], [-0.95, 0.75]], 0.08), g, 1, true);
    part(p, polygon([[0, -0.6], [0.75, 0.25], [-0.75, 0.25]], 0.08), mix(g, WHITE, 0.08), 1, true);
    part(p, polygon([[0, -1.0], [0.55, -0.25], [-0.55, -0.25]], 0.08), mix(g, WHITE, 0.16), 1, true);
    part(p, star(0, -1.08, 0.2, 5, 0.5, 0.03), [255, 220, 90], 1, true);
    [[-0.6, 0.58], [0.55, 0.6], [0.0, 0.64], [-0.25, -0.28], [0.22, -0.45]].forEach(function (q) { part(p, circle(q[0], q[1], 0.065), rng.choice(acc)); });
    face(p, rng, 0.2, 0.12, 0.07, 0.27, 0.1, 0.38, 0.2);
    return p;
  };

  // ================================================================== SAKURA
  M.blossom = function (rng, acc) {
    var c = rng.choice([[255, 176, 205], [255, 196, 215], [255, 160, 190]]), dk = darker(c, 0.16), ph = rng.uniform(0, 6.28), p = [], i, a;
    for (i = 0; i < 5; i++) { a = ph + 2 * PI * i / 5; part(p, circle(0.62 * cos(a), 0.62 * sin(a), 0.44), c, 1, true); }
    for (i = 0; i < 5; i++) { a = ph + 2 * PI * i / 5; part(p, capsule(0.9 * cos(a), 0.9 * sin(a), 1.02 * cos(a), 1.02 * sin(a), 0.025), dk, 0.7); }
    part(p, circle(0, 0, 0.42), mix(c, WHITE, 0.6), 1, true);
    for (i = 0; i < 5; i++) { a = ph + PI / 5 + 2 * PI * i / 5; part(p, circle(0.36 * cos(a), 0.36 * sin(a), 0.03), [255, 150, 110]); }
    face(p, rng, 0.17, -0.03, 0.065, 0.1, 0.09, 0.3, 0.06);
    return p;
  };
  M.onigiri = function (rng, acc) {
    var tri = polygon([[0, -0.7], [0.7, 0.6], [-0.7, 0.6]], 0.28), p = [];
    part(p, tri, [252, 252, 248], 1, true);
    part(p, inter(tri, rrect(0, 0.45, 0.9, 0.3, 0.02), tri[1]), [52, 74, 62]);
    part(p, ellipse(-0.22, -0.45, 0.08, 0.15), WHITE, 0.6);
    var pink = rng.choice([[255, 150, 170], [255, 190, 120]]);
    part(p, circle(0.14, -0.43, 0.07), pink, 0.85);
    face(p, rng, 0.14, -0.1, 0.055, 0.03, 0.08, 0.26, 0.0);
    return p;
  };
  M.sushi = function (rng, acc) {
    var top = rng.choice([[255, 150, 120], [255, 232, 150], [255, 110, 130]]), p = [];
    part(p, ellipse(0, 0.3, 0.86, 0.36), [252, 252, 248], 1, true);
    part(p, ellipse(0, 0.0, 0.96, 0.38), stripes(top, mix(top, WHITE, 0.5), 1.0, 0.6, 1.4, 1.6), 1, true);
    part(p, ellipse(-0.5, -0.17, 0.2, 0.06), WHITE, 0.45);
    face(p, rng, 0.34, -0.02, 0.075, 0.14, 0.11, 0.55, 0.08);
    return p;
  };
  M.lantern = function (rng, acc) {
    var c = rng.choice([[235, 70, 90], [255, 150, 80], [255, 200, 90]]), dk = darker(c, 0.2), gold = [255, 214, 100], p = [];
    part(p, capsule(0, 0.9, 0, 1.2, 0.04), gold, 1, true);
    part(p, ellipse(0, 0.0, 0.68, 0.85), c, 1, true);
    part(p, rrect(0, -0.88, 0.3, 0.09, 0.03), [90, 60, 70], 1, true);
    part(p, rrect(0, 0.88, 0.3, 0.09, 0.03), [90, 60, 70], 1, true);
    [-0.5, 0.34, 0.6].forEach(function (y) {
      var hw = 0.68 * Math.sqrt(Math.max(0.0, 1 - Math.pow(y / 0.85, 2)));
      part(p, capsule(-hw * 0.95, y, hw * 0.95, y, 0.018), dk, 0.6);
    });
    part(p, ellipse(-0.35, -0.45, 0.14, 0.08), WHITE, 0.5);
    face(p, rng, 0.22, -0.05, 0.08, 0.14, 0.12, 0.42, 0.08);
    return p;
  };
  M.koi = function (rng, acc) {
    var orange = rng.choice([[255, 130, 60], [255, 110, 80]]), p = [];
    function patches(lx, ly) {
      var v = sin(3.1 * lx + 1.0) * cos(3.7 * ly + 0.5) + 0.5 * sin(6.0 * lx + 2.0 * ly);
      return mix([255, 252, 245], orange, C.smoothstep((v - 0.05) / 0.12));
    }
    part(p, polygon([[0.6, -0.05], [1.15, -0.55], [1.0, 0.0], [1.15, 0.55], [0.6, 0.05]], 0.08), [255, 244, 236], 1, true);
    part(p, polygon([[-0.3, -0.5], [0.05, -0.95], [0.4, -0.45]], 0.08), [255, 244, 236], 1, true);
    part(p, ellipse(-0.1, 0.0, 0.85, 0.6), patches, 1, true);
    part(p, ellipse(-0.42, -0.38, 0.2, 0.08), WHITE, 0.5);
    face(p, rng, 0.22, -0.06, 0.09, 0.14, 0.14, 0.45, 0.1);
    return p;
  };

  // ================================================================== UNICORN
  M.unicorn = function (rng, acc) {
    var m1 = rng.choice(acc), m2 = rng.choice(acc), p = [];
    SIDES.forEach(function (sx) {
      part(p, polygon([[sx * 0.58, -0.5], [sx * 0.42, -0.98], [sx * 0.2, -0.58]], 0.05), WHITE, 1, true);
      part(p, polygon([[sx * 0.5, -0.58], [sx * 0.42, -0.84], [sx * 0.3, -0.6]], 0.02), [255, 190, 215]);
      part(p, circle(sx * 0.85, -0.1, 0.3), m1, 1, true);
      part(p, circle(sx * 0.95, 0.3, 0.26), m2, 1, true);
    });
    part(p, ellipse(0, 0.1, 0.85, 0.78), [255, 250, 255], 1, true);
    part(p, circle(-0.32, -0.55, 0.25), m1, 1, true);
    part(p, circle(0.04, -0.62, 0.26), m2, 1, true);
    part(p, circle(0.38, -0.5, 0.22), m1, 1, true);
    part(p, polygon([[-0.14, -0.78], [0.14, -0.78], [0.02, -1.5]], 0.03), stripes([255, 236, 160], [255, 190, 220], 0.7, 1.0, 3.5, 3.0), 1, true);
    part(p, ellipse(-0.5, -0.1, 0.12, 0.06), WHITE, 0.5);
    face(p, rng, 0.34, 0.14, 0.1, 0.42, 0.15, 0.58, 0.32);
    return p;
  };
  M.rainbow = function (rng, acc) {
    var cols = [[255, 120, 150], [255, 200, 110], [150, 230, 160], [130, 190, 255]], p = [];
    cols.forEach(function (c, i) { var ro = 1.1 - 0.17 * i; part(p, cut(ring(0, 0.5, ro, ro - 0.17), 0.5), c, 1, true); });
    SIDES.forEach(function (sx) {
      [[0.76, 0.52, 0.28], [0.6, 0.6, 0.22], [0.92, 0.6, 0.2]].forEach(function (q) { part(p, circle(sx * q[0], q[1], q[2]), [250, 250, 255], 1, true); });
    });
    part(p, ellipse(-0.6, -0.1, 0.22, 0.06), WHITE, 0.5);
    face(p, rng, 0.14, 0.3, 0.05, 0.43, 0.06, 0.25, 0.38);
    return p;
  };
  M.castle = function (rng, acc) {
    var wall = rng.choice([[255, 205, 225], [215, 200, 255], [190, 230, 255]]), roof = rng.choice(acc), p = [];
    SIDES.forEach(function (sx) {
      part(p, rrect(sx * 0.75, 0.35, 0.2, 0.45, 0.03), mix(wall, WHITE, 0.1), 1, true);
      part(p, polygon([[sx * 0.5, -0.12], [sx * 1.0, -0.12], [sx * 0.75, -0.7]], 0.04), roof, 1, true);
    });
    part(p, rrect(0, 0.12, 0.4, 0.68, 0.03), wall, 1, true);
    part(p, polygon([[-0.46, -0.52], [0.46, -0.52], [0.0, -1.2]], 0.05), mix(roof, WHITE, 0.15), 1, true);
    part(p, capsule(0, -1.15, 0, -1.4, 0.02), [150, 120, 150], 1, true);
    part(p, polygon([[0.0, -1.4], [0.3, -1.32], [0.0, -1.24]], 0.02), [255, 120, 160], 1, true);
    part(p, rrect(0, 0.62, 0.13, 0.18, 0.06), darker(wall, 0.25));
    SIDES.forEach(function (sx) { part(p, rrect(sx * 0.75, 0.25, 0.06, 0.1, 0.03), darker(wall, 0.2)); });
    face(p, rng, 0.18, -0.15, 0.065, 0.02, 0.1, 0.28, -0.03);
    return p;
  };

  // ================================================================== ARCADE
  var INVADER = ["..#...#..", "#..#.#..#", "#.#####.#", "###.#.###", "#########", ".#######.", "..#...#.."];
  M.invader = function (rng, acc) {
    var c = rng.choice(acc), cell = 0.2, holes = [], p = [];
    for (var j = 0; j < 7; j++) holes.push(j === 3 ? "...#.#..." : ".........");
    part(p, C.pixels(INVADER, cell), c, 1, true);
    part(p, C.pixels(holes, cell), [40, 20, 80]);
    return p;
  };
  var PGHOST = ["..####..", ".######.", "########", "########", "########", "########", "########", "##.##.##"];
  M.pixelghost = function (rng, acc) {
    var c = rng.choice(acc), cell = 0.22, p = [];
    var white = ["........", "........", ".##..##.", ".##..##.", "........", "........", "........", "........"];
    var pupils = ["........", "........", "..#...#.", "..#...#.", "........", "........", "........", "........"];
    part(p, C.pixels(PGHOST, cell), c, 1, true);
    part(p, C.pixels(white, cell), WHITE);
    part(p, C.pixels(pupils, cell), [50, 60, 200]);
    return p;
  };
  M.joystick = function (rng, acc) {
    var base = rng.choice([[236, 228, 255], [255, 226, 244], [220, 244, 255]]), ball = rng.choice(acc), p = [];
    part(p, capsule(0, -0.15, 0, 0.4, 0.09), [180, 180, 205], 1, true);
    part(p, rrect(0, 0.55, 0.85, 0.32, 0.14), base, 1, true);
    part(p, circle(0, -0.5, 0.42), ball, 1, true);
    part(p, ellipse(-0.18, -0.7, 0.14, 0.07), WHITE, 0.6);
    SIDES.forEach(function (sx) { part(p, circle(sx * 0.5, 0.52, 0.1), rng.choice(acc)); });
    face(p, rng, 0.14, -0.52, 0.055, -0.38, 0.07, 0.26, -0.42);
    return p;
  };
  M.coin = function (rng, acc) {
    var p = [];
    part(p, circle(0, 0, 0.92), [255, 214, 70], 1, true);
    part(p, ring(0, 0, 0.78, 0.7), [255, 170, 40]);
    part(p, ellipse(-0.4, -0.45, 0.22, 0.09), WHITE, 0.6);
    face(p, rng, 0.26, -0.05, 0.09, 0.17, 0.14, 0.45, 0.1);
    return p;
  };
  M.pacman = function (rng, acc) {
    var p = [];
    part(p, C.minus(circle(0, 0, 0.92), polygon([[0, 0], [1.3, -0.55], [1.3, 0.55]])), [255, 226, 60], 1, true);
    part(p, ellipse(-0.45, -0.5, 0.2, 0.08), WHITE, 0.55);
    if (rng.faces) {
      rng.hadEyes = true; if (rng.blink) part(p, smile(0.0, -0.53, 0.1, 0.03), INK);
      else { part(p, circle(0.0, -0.5, 0.11), INK); part(p, circle(-0.03, -0.54, 0.04), WHITE); }
      part(p, ellipse(-0.5, 0.0, 0.14, 0.085), BLUSH, 0.55);
    }
    [0.7, 1.12].forEach(function (x) { part(p, circle(x, 0.0, 0.07), [255, 240, 200]); });
    return p;
  };

  // ================================================================== STATIONERY (cute_wallpaper_stationery.py)
  M.pencil = function (rng, acc) {
    var c = rng.choice(colourful(acc).concat([[255, 214, 90]])), dk = darker(c, 0.22), p = [];
    part(p, rrect(-0.04, 0, 0.56, 0.3, 0.06), c, 1, true);
    part(p, rrect(-0.69, 0, 0.07, 0.3, 0.02), [205, 212, 225], 1, true);
    part(p, rrect(-0.88, 0, 0.14, 0.3, 0.09), [255, 170, 190], 1, true);
    part(p, polygon([[0.5, -0.3], [1.02, 0.0], [0.5, 0.3]], 0.03), [255, 224, 176], 1, true);
    part(p, polygon([[0.86, -0.09], [1.02, 0.0], [0.86, 0.09]], 0.02), [70, 60, 90]);
    part(p, capsule(-0.5, -0.23, 0.4, -0.23, 0.02), dk, 0.5);
    part(p, capsule(-0.5, 0.23, 0.4, 0.23, 0.02), dk, 0.5);
    kface(p, rng, -0.04, -0.02, 0.06);
    return p;
  };
  M.pen = function (rng, acc) {
    var c = rng.choice(colourful(acc)), p = [];
    part(p, capsule(-0.2, -0.3, 0.5, -0.3, 0.035), [205, 212, 225], 1, true);
    part(p, rrect(0.1, 0, 0.6, 0.23, 0.1), c, 1, true);
    part(p, rrect(-0.66, 0, 0.1, 0.17, 0.05), darker(c, 0.25), 1, true);
    part(p, polygon([[0.66, -0.2], [1.0, 0.0], [0.66, 0.2]], 0.03), [205, 212, 225], 1, true);
    part(p, circle(0.99, 0.0, 0.035), INK);
    part(p, capsule(0.44, -0.23, 0.44, 0.23, 0.03), mix(c, WHITE, 0.5), 0.8);
    part(p, ellipse(-0.25, -0.12, 0.2, 0.04), WHITE, 0.5);
    kface(p, rng, 0.07, -0.02, 0.055);
    return p;
  };
  M.notebook = function (rng, acc) {
    var c = rng.choice(colourful(acc)), p = [];
    [-0.62, -0.31, 0.0, 0.31, 0.62].forEach(function (y) { part(p, capsule(-0.76, y, -0.5, y, 0.045), [205, 212, 225], 1, true); });
    part(p, rrect(0.0, 0, 0.62, 0.86, 0.09), c, 1, true);
    part(p, rrect(0.06, -0.45, 0.38, 0.2, 0.05), WHITE, 0.95);
    part(p, capsule(-0.18, -0.49, 0.3, -0.49, 0.018), [190, 195, 215], 0.9);
    part(p, capsule(-0.18, -0.4, 0.2, -0.4, 0.018), [190, 195, 215], 0.9);
    part(p, capsule(0.48, -0.86, 0.48, 0.86, 0.04), darker(c, 0.35), 0.85);
    part(p, ellipse(-0.3, 0.55, 0.14, 0.06), WHITE, 0.45);
    kface(p, rng, 0.0, 0.14, 0.075);
    return p;
  };
  var CLIP = null;
  function clipShape() {
    function stadium(cx, y0, y1, r, t) { var cap = capsule(cx, y0, cx, y1, r)[0]; return function (x, y) { return Math.abs(cap(x, y)) - t; }; }
    var outer = stadium(0.04, -0.5, 0.45, 0.4, 0.055), inner = stadium(-0.02, -0.2, 0.5, 0.2, 0.055);
    function sd(x, y) {
      var a = Math.max(outer(x, y), Math.min(x - 0.04, -0.6 - y));
      var b = Math.max(inner(x, y), Math.min(-0.02 - x, y - 0.42));
      return Math.min(a, b);
    }
    return C.baked(sd, -0.62, -1.08, 0.62, 1.08, 110);
  }
  M.paperclip = function (rng, acc) {
    if (!CLIP) CLIP = clipShape();
    var c = rng.choice(colourful(acc).concat([[190, 198, 218], [190, 198, 218]])), p = [];
    part(p, CLIP, function (x, y) { return mix(mix(c, WHITE, 0.55), c, 0.5 + 0.5 * sin(3.0 * x + 2.0 * y)); }, 1, true);
    return p;
  };
  M.ruler = function (rng, acc) {
    var c = rng.choice([[255, 226, 150], [190, 235, 255], [255, 200, 220], [200, 240, 200]]), dk = darker(c, 0.3), p = [];
    part(p, rrect(0, 0, 0.98, 0.28, 0.05), c, 1, true);
    for (var i = -8; i < 9; i++) { var ln = i % 2 === 0 ? 0.15 : 0.09; part(p, capsule(i * 0.115, -0.26, i * 0.115, -0.26 + ln, 0.012), dk, 0.8); }
    part(p, ellipse(-0.45, 0.2, 0.3, 0.035), WHITE, 0.45);
    kface(p, rng, 0.0, 0.05, 0.055);
    return p;
  };
  M.eraser = function (rng, acc) {
    var sleeve = rng.choice([[130, 190, 250], [130, 215, 180], [255, 150, 180], [190, 160, 250]]), p = [];
    part(p, rrect(0, 0, 0.64, 0.4, 0.14), [255, 232, 238], 1, true);
    part(p, rrect(0.31, 0, 0.33, 0.4, 0.14), sleeve, 1, true);
    part(p, capsule(0.0, -0.4, 0.0, 0.4, 0.02), darker(sleeve, 0.15), 0.4);
    part(p, ellipse(-0.35, -0.27, 0.15, 0.05), WHITE, 0.6);
    kface(p, rng, -0.3, 0.02, 0.058, false);
    return p;
  };
  M.mug = function (rng, acc) {
    var c = rng.choice(colourful(acc)), p = [];
    part(p, ring(0.64, 0.14, 0.36, 0.2), darker(c, 0.1), 1, true);
    part(p, rrect(-0.08, 0.1, 0.62, 0.68, 0.2), c, 1, true);
    part(p, ellipse(-0.08, -0.55, 0.5, 0.11), [112, 72, 62], 1);
    part(p, ellipse(-0.3, -0.56, 0.16, 0.03), [170, 120, 100], 0.8);
    [-0.3, -0.08, 0.14].forEach(function (x) { part(p, capsule(x, -0.78, x + 0.05, -0.98, 0.03), WHITE, 0.8); });
    part(p, ellipse(-0.45, 0.0, 0.07, 0.28), WHITE, 0.4);
    kface(p, rng, -0.08, 0.2, 0.08);
    return p;
  };
  M.stickynote = function (rng, acc) {
    var c = rng.choice([[255, 244, 150], [255, 200, 220], [190, 240, 220], [200, 225, 255]]), p = [];
    part(p, polygon([[-0.8, -0.8], [0.8, -0.8], [0.8, 0.4], [0.4, 0.8], [-0.8, 0.8]], 0.05), c, 1, true);
    part(p, polygon([[0.8, 0.4], [0.4, 0.8], [0.4, 0.4]], 0.03), darker(c, 0.12), 1, true);
    part(p, rrect(0.0, -0.74, 0.8, 0.06, 0.0), darker(c, 0.08), 0.6);
    [[0.38, 0.6], [0.54, 0.4]].forEach(function (q) { part(p, capsule(-0.55, q[0], -0.55 + q[1], q[0], 0.025), darker(c, 0.25), 0.55); });
    kface(p, rng, 0.0, -0.18, 0.085);
    return p;
  };
  M.washi = function (rng, acc) {
    var c = rng.choice(colourful(acc)), c2 = mix(c, WHITE, 0.6), pat = stripes(c, c2, 0.7, 0.7, 2.2, 2.0), p = [];
    part(p, polygon([[0.5, 0.62], [1.02, 0.74], [0.96, 0.96], [0.4, 0.84]], 0.02), pat, 1, true);
    part(p, ring(0, 0, 0.86, 0.3), pat, 1, true);
    part(p, circle(0, 0, 0.36), [232, 200, 160], 1, true);
    part(p, ring(0, 0, 0.36, 0.31), [205, 170, 130], 0.9);
    part(p, ellipse(-0.45, -0.62, 0.2, 0.06), WHITE, 0.5);
    kface(p, rng, 0.0, -0.03, 0.05);
    return p;
  };
  M.highlighter = function (rng, acc) {
    var neon = rng.choice([[255, 240, 80], [150, 255, 170], [255, 150, 220], [130, 220, 255]]), p = [];
    part(p, rrect(-0.1, 0, 0.6, 0.27, 0.1), [248, 248, 255], 1, true);
    part(p, rrect(-0.74, 0, 0.2, 0.28, 0.08), neon, 1, true);
    part(p, polygon([[0.48, -0.22], [0.98, -0.13], [0.98, 0.13], [0.48, 0.22]], 0.03), neon, 1, true);
    part(p, rrect(0.2, 0, 0.18, 0.28, 0.0), neon, 0.5);
    part(p, ellipse(-0.3, -0.17, 0.2, 0.04), WHITE, 0.6);
    kface(p, rng, -0.1, 0.0, 0.06);
    return p;
  };
  M.stapler = function (rng, acc) {
    var c = rng.choice(colourful(acc)), p = [];
    part(p, rrect(0.0, 0.32, 0.96, 0.17, 0.06), darker(c, 0.3), 1, true);
    part(p, rrect(-0.04, -0.02, 0.86, 0.27, 0.12), c, 1, true);
    part(p, circle(-0.9, 0.17, 0.1), [205, 212, 225], 1, true);
    part(p, ellipse(-0.35, -0.17, 0.35, 0.04), WHITE, 0.45);
    part(p, rrect(0.7, 0.3, 0.14, 0.04, 0.0), [205, 212, 225], 0.9);
    kface(p, rng, -0.04, -0.02, 0.058);
    return p;
  };
  M.gluestick = function (rng, acc) {
    var c = rng.choice(colourful(acc)), p = [];
    part(p, rrect(0, -0.64, 0.3, 0.27, 0.1), c, 1, true);
    part(p, rrect(0, 0.26, 0.38, 0.72, 0.1), [250, 250, 255], 1, true);
    part(p, rrect(0, 0.0, 0.38, 0.17, 0.0), c, 0.95);
    part(p, ellipse(-0.2, -0.64, 0.05, 0.16), WHITE, 0.45);
    kface(p, rng, 0.0, 0.44, 0.07);
    return p;
  };
  M.envelope = function (rng, acc) {
    var c = rng.choice([[255, 215, 228], [205, 232, 255], [255, 236, 180], [215, 245, 225]]), p = [];
    part(p, rrect(0, 0.1, 0.94, 0.62, 0.07), [255, 250, 236], 1, true);
    part(p, polygon([[-0.94, -0.52], [0.94, -0.52], [0.0, 0.2]], 0.05), c, 1, true);
    part(p, C.heart(0.0, 0.14, 0.13), [255, 100, 140], 1);
    kface(p, rng, 0.0, 0.42, 0.065);
    return p;
  };
  M.pushpin = function (rng, acc) {
    var c = rng.choice(colourful(acc)), p = [];
    part(p, capsule(0.0, 0.1, 0.0, 0.9, 0.045), [205, 212, 225], 1, true);
    part(p, ellipse(0.0, 0.05, 0.52, 0.17), darker(c, 0.2), 1, true);
    part(p, circle(0.0, -0.38, 0.46), c, 1, true);
    part(p, ellipse(-0.2, -0.62, 0.15, 0.07), WHITE, 0.6);
    kface(p, rng, 0.0, -0.4, 0.075);
    return p;
  };
  M.calculator = function (rng, acc) {
    var c = rng.choice(colourful(acc)), p = [];
    part(p, rrect(0, 0, 0.62, 0.9, 0.12), c, 1, true);
    part(p, rrect(0, -0.56, 0.46, 0.2, 0.06), [200, 240, 215], 1);
    kface(p, rng, 0.0, -0.58, 0.05, false);
    for (var r = 0; r < 4; r++) for (var k = 0; k < 3; k++) part(p, circle(-0.32 + 0.32 * k, -0.15 + 0.28 * r, 0.095), k === 2 ? [255, 130, 160] : WHITE, 0.95);
    return p;
  };
  M.crayon = function (rng, acc) {
    var c = rng.choice(colourful(acc)), p = [];
    part(p, rrect(0, 0.16, 0.28, 0.66, 0.05), c, 1, true);
    part(p, polygon([[-0.28, -0.46], [0.28, -0.46], [0.0, -1.0]], 0.04), c, 1, true);
    part(p, rrect(0, 0.18, 0.28, 0.3, 0.0), mix(c, WHITE, 0.55), 0.95);
    part(p, capsule(-0.28, -0.46, 0.28, -0.46, 0.015), darker(c, 0.25), 0.6);
    kface(p, rng, 0.0, 0.14, 0.05, false);
    return p;
  };
  Object.keys(M).forEach(function (k) { M[k].key = k; });
  C.MAKERS = M;

  // ================================================================== themes, sticker worlds, kinds
  var SPACE_ACC = [[255, 214, 102], [255, 140, 190], [130, 220, 255], [190, 160, 255], [255, 255, 255]];
  var NATURE_ACC = [[255, 120, 150], [255, 214, 102], [255, 160, 90], [255, 255, 255], [190, 150, 240]];
  var NEON_ACC = [[255, 70, 190], [40, 230, 255], [255, 230, 80], [170, 110, 255], [140, 255, 130]];
  // [name, world, 3 gradient colours, accent colours] - the order matters (Surprise me picks from this list)
  C.THEME_LIST = [
    ["pink", "Candy", [[255, 232, 243], [255, 196, 224], [203, 174, 250]], [[255, 111, 145], [197, 240, 122], [255, 214, 102], [182, 150, 240], [120, 200, 255]]],
    ["pistachio", "Candy", [[245, 252, 224], [206, 238, 170], [255, 236, 160]], [[255, 111, 145], [255, 214, 102], [255, 160, 120], [182, 150, 240], [255, 255, 255]]],
    ["lavender", "Candy", [[244, 236, 255], [214, 196, 250], [255, 190, 220]], [[255, 130, 180], [255, 224, 120], [150, 225, 210], [255, 255, 255], [255, 170, 130]]],
    ["sky", "Candy", [[230, 246, 255], [184, 222, 252], [214, 190, 252]], [[255, 130, 170], [255, 226, 110], [190, 255, 160], [255, 255, 255], [200, 160, 250]]],
    ["peach", "Candy", [[255, 242, 228], [255, 208, 184], [255, 184, 200]], [[255, 100, 130], [160, 220, 140], [255, 255, 255], [170, 150, 240], [255, 214, 102]]],
    ["mint", "Candy", [[228, 252, 245], [184, 238, 222], [178, 206, 252]], [[255, 120, 160], [255, 214, 100], [255, 255, 255], [190, 150, 240], [255, 170, 130]]],
    ["night", "Candy", [[70, 56, 130], [44, 34, 96], [140, 70, 160]], [[255, 150, 190], [255, 226, 130], [150, 230, 215], [190, 160, 255], [255, 255, 255]]],
    ["space", "Space", [[10, 8, 40], [46, 22, 96], [160, 50, 140]], SPACE_ACC],
    ["nature", "Nature", [[196, 232, 255], [206, 244, 200], [104, 190, 116]], NATURE_ACC],
    ["cyberpunk", "Cyberpunk", [[14, 10, 50], [150, 24, 150], [0, 176, 204]], NEON_ACC],
    ["ocean", "Ocean", [[190, 236, 255], [92, 176, 240], [30, 196, 190]], [[255, 140, 150], [255, 224, 110], [255, 170, 100], [190, 160, 255], [255, 255, 255]]],
    ["halloween", "Halloween", [[36, 16, 60], [96, 36, 120], [255, 128, 24]], [[255, 150, 40], [170, 110, 230], [170, 235, 90], [255, 255, 255], [255, 140, 200]]],
    ["winter", "Winter", [[120, 170, 230], [190, 220, 250], [236, 244, 255]], [[255, 90, 100], [90, 200, 130], [255, 214, 102], [255, 255, 255], [130, 190, 255]]],
    ["sakura", "Sakura", [[255, 240, 236], [255, 196, 214], [236, 112, 150]], [[255, 170, 200], [235, 70, 90], [255, 255, 255], [170, 225, 190], [255, 214, 120]]],
    ["unicorn", "Unicorn", [[255, 200, 230], [210, 190, 255], [170, 225, 255]], [[255, 170, 215], [200, 170, 255], [160, 235, 200], [255, 236, 150], [150, 205, 255]]],
    ["arcade", "Arcade", [[6, 6, 24], [40, 16, 110], [10, 70, 90]], [[110, 255, 130], [255, 230, 70], [255, 80, 170], [60, 230, 255], [255, 150, 60]]],
    ["stationery", "Stationery", [[255, 249, 236], [255, 232, 204], [250, 206, 196]], [[255, 118, 150], [110, 190, 240], [255, 206, 92], [128, 208, 160], [186, 160, 236]]]
  ];
  C.THEMES = {};
  C.THEME_NAMES = C.THEME_LIST.map(function (t) { C.THEMES[t[0]] = [t[1], t[2], t[3]]; return t[0]; });
  C.THEME_LOOK = {
    cyberpunk: { foam: [0, 240, 255], rims: [[255, 60, 190], [0, 230, 255]] },
    arcade: { foam: [110, 255, 130], rims: [[110, 255, 130], [255, 230, 70], [255, 80, 170]] }
  };
  C.BIG = {
    "Cats": [M.cat], "Bunnies": [M.bunny], "Bears": [M.bear], "Hearts": [M.heart, M.heart], "Stars": [M.star], "Lollipops": [M.lolly],
    "Candy": [M.candy], "Cupcakes": [M.cupcake], "Donuts": [M.donut], "Ice cream": [M.icecream],
    "Planets": [M.planet], "Moons": [M.moon], "Rockets": [M.rocket], "UFOs": [M.ufo], "Comets": [M.comet], "Aliens": [M.alien],
    "Flowers": [M.flower], "Mushrooms": [M.mushroom], "Suns": [M.sun], "Clouds": [M.cloud], "Butterflies": [M.butterfly],
    "Ladybugs": [M.ladybug], "Leaves": [M.leaf], "Robots": [M.robot], "Cyber cats": [M.cybercat], "Bolts": [M.bolt],
    "Gamepads": [M.gamepad], "Cassettes": [M.cassette],
    "Fish": [M.fish], "Jellyfish": [M.jelly], "Shells": [M.shell], "Whales": [M.whale], "Starfish": [M.starfish], "Bubbles": [M.bubble],
    "Ghosts": [M.ghost], "Pumpkins": [M.pumpkin], "Bats": [M.bat], "Candy corn": [M.candycorn], "Witch hats": [M.witchhat],
    "Snowmen": [M.snowman], "Penguins": [M.penguin], "Snowflakes": [M.snowflake], "Gifts": [M.gift], "Trees": [M.tree],
    "Blossoms": [M.blossom], "Onigiri": [M.onigiri], "Sushi": [M.sushi], "Lanterns": [M.lantern], "Koi": [M.koi],
    "Unicorns": [M.unicorn], "Rainbows": [M.rainbow], "Castles": [M.castle],
    "Invaders": [M.invader], "Pixel ghosts": [M.pixelghost], "Joysticks": [M.joystick], "Coins": [M.coin], "Pac-men": [M.pacman],
    "Pencils": [M.pencil], "Pens": [M.pen], "Notebooks": [M.notebook], "Paperclips": [M.paperclip], "Rulers": [M.ruler],
    "Erasers": [M.eraser], "Mugs": [M.mug], "Sticky notes": [M.stickynote], "Washi tape": [M.washi], "Highlighters": [M.highlighter],
    "Staplers": [M.stapler], "Glue sticks": [M.gluestick], "Envelopes": [M.envelope], "Pushpins": [M.pushpin],
    "Calculators": [M.calculator], "Crayons": [M.crayon]
  };
  C.SMALL = {
    "Hearts": [M.heart, M.heart], "Stars": [M.star], "Sparkles & dots": [M.sparkle, M.sparkle, M.dot],
    "Planets": [M.planet], "Moons": [M.moon], "Flowers": [M.flower, M.flower], "Leaves": [M.leaf], "Butterflies": [M.butterfly],
    "Robots": [M.robot], "Bolts": [M.bolt],
    "Fish": [M.fish], "Jellyfish": [M.jelly], "Shells": [M.shell], "Starfish": [M.starfish], "Bubbles": [M.bubble, M.bubble],
    "Ghosts": [M.ghost], "Pumpkins": [M.pumpkin], "Bats": [M.bat], "Candy corn": [M.candycorn],
    "Snowflakes": [M.snowflake, M.snowflake], "Gifts": [M.gift], "Trees": [M.tree],
    "Blossoms": [M.blossom, M.blossom], "Onigiri": [M.onigiri], "Lanterns": [M.lantern],
    "Rainbows": [M.rainbow], "Unicorns": [M.unicorn],
    "Invaders": [M.invader], "Coins": [M.coin], "Pac-men": [M.pacman], "Pixel ghosts": [M.pixelghost],
    "Pencils": [M.pencil], "Pens": [M.pen], "Paperclips": [M.paperclip, M.paperclip], "Erasers": [M.eraser],
    "Sticky notes": [M.stickynote], "Pushpins": [M.pushpin], "Crayons": [M.crayon], "Washi tape": [M.washi], "Highlighters": [M.highlighter]
  };
  C.WORLDS = {
    "Candy": ["Cats", "Bunnies", "Bears", "Hearts", "Stars", "Sparkles & dots", "Lollipops", "Candy", "Cupcakes", "Donuts", "Ice cream"],
    "Space": ["Planets", "Moons", "Rockets", "UFOs", "Comets", "Aliens", "Stars", "Sparkles & dots"],
    "Nature": ["Flowers", "Mushrooms", "Suns", "Clouds", "Butterflies", "Ladybugs", "Leaves", "Sparkles & dots"],
    "Cyberpunk": ["Robots", "Cyber cats", "Bolts", "Gamepads", "Cassettes", "Hearts", "Stars", "Sparkles & dots"],
    "Ocean": ["Fish", "Jellyfish", "Whales", "Shells", "Starfish", "Bubbles", "Sparkles & dots"],
    "Halloween": ["Ghosts", "Pumpkins", "Bats", "Candy corn", "Witch hats", "Stars", "Sparkles & dots"],
    "Winter": ["Snowmen", "Penguins", "Snowflakes", "Gifts", "Trees", "Stars", "Sparkles & dots"],
    "Sakura": ["Blossoms", "Onigiri", "Sushi", "Lanterns", "Koi", "Hearts", "Sparkles & dots"],
    "Unicorn": ["Unicorns", "Rainbows", "Castles", "Clouds", "Stars", "Hearts", "Sparkles & dots"],
    "Arcade": ["Invaders", "Pixel ghosts", "Joysticks", "Coins", "Pac-men", "Hearts", "Stars", "Sparkles & dots"],
    "Stationery": ["Pencils", "Pens", "Notebooks", "Paperclips", "Rulers", "Erasers", "Mugs", "Sticky notes", "Washi tape",
                   "Highlighters", "Staplers", "Glue sticks", "Envelopes", "Pushpins", "Calculators", "Crayons", "Hearts", "Stars", "Sparkles & dots"]
  };
  C.LOGO_MAKERS = { "Heart": M.heart, "Star": M.star, "Cat": M.cat, "Flower": M.flower, "Sun": M.sun, "Moon": M.moon, "Bolt": M.bolt,
                    "Cloud": M.cloud, "Butterfly": M.butterfly, "Fish": M.fish, "Ghost": M.ghost, "Penguin": M.penguin, "Unicorn": M.unicorn };
})(CW);
