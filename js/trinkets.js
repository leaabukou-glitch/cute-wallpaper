/* trinkets.js - the cute things that can float in the glitter jar next to the sequins: sweets, plushies, a keychain
   and little game things (all our own designs, no real brands). Each one is drawn around (0, 0), about 1 across each
   way, in the jar colour it is given; "back" draws its back (no face, no front details). Drawing only, for jar.js. */
"use strict";
(function (C) {
  var TAU = Math.PI * 2, PI = Math.PI, cos = Math.cos, sin = Math.sin, pow = Math.pow;
  var WHITE = [255, 255, 255], INK = [70, 40, 80], PINK = [255, 120, 165], BLUSH = [255, 120, 150];

  C.TRINKETS = [["icecream", "Ice cream"], ["jelly", "Jelly"], ["gummy", "Gummy bears"], ["keychain", "Keychains"],
                ["plush", "Plush bears"], ["bunny", "Plush bunnies"], ["handheld", "Game consoles"], ["cartridge", "Game cartridges"],
                ["gamepad", "Controllers"]];
  C.TRINKET_HOLO = { keychain: true, cartridge: true };   // (these get the rainbow sheen as they turn)

  function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function css(c, a) { return "rgba(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + "," + (a === undefined ? 1 : a) + ")"; }
  function ell(x, y, rx, ry, rot) { var p = new Path2D(); p.ellipse(x, y, rx, ry, rot || 0, 0, TAU); return p; }
  function circ(x, y, r) { return ell(x, y, r, r); }
  function rrect(x0, y0, x1, y1, r) {
    var p = new Path2D();
    p.moveTo(x0 + r, y0); p.arcTo(x1, y0, x1, y1, r); p.arcTo(x1, y1, x0, y1, r); p.arcTo(x0, y1, x0, y0, r); p.arcTo(x0, y0, x1, y0, r);
    p.closePath();
    return p;
  }
  function heartPath(cx, cy, s) {
    var p = new Path2D();
    for (var i = 0; i <= 48; i++) {
      var a = i / 48 * TAU, hx = 16 * pow(sin(a), 3), hy = -(13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a));
      p[i ? "lineTo" : "moveTo"](cx + hx / 17.5 * s, cy + (hy / 17.5 + 0.08) * s);
    }
    p.closePath();
    return p;
  }
  function starPath(cx, cy, s) {
    var p = new Path2D();
    for (var i = 0; i < 10; i++) { var a = -PI / 2 + i * PI / 5, r = (i % 2 ? 0.46 : 0.95) * s; p[i ? "lineTo" : "moveTo"](cx + r * cos(a), cy + r * sin(a) + 0.06 * s); }
    p.closePath();
    return p;
  }
  function soft(g, col) {                    // light at the top left, a little deeper at the bottom right (like the sequins)
    var lg = g.createLinearGradient(-0.8, -0.9, 0.7, 0.9);
    lg.addColorStop(0, css(mixc(col, WHITE, 0.55))); lg.addColorStop(0.5, css(col)); lg.addColorStop(1, css(mixc(col, INK, 0.18)));
    return lg;
  }
  function edge(col) { return css(mixc(col, INK, 0.5), 0.9); }
  // outline effects: rainbow, glossy, holographic, dichroic (cyan, magenta, gold) or a glowing neon; (cx, cy) the middle
  // and R the size of what the outline goes round (also used by the jar's own pictures and the picture windows)
  var EDGE_FX = "", NEON = [[255, 60, 200], [0, 230, 255], [120, 255, 110], [255, 235, 60], [190, 110, 255]];
  function neonOf(col) { return NEON[Math.round(col[0] * 3 + col[1] * 5 + col[2] * 7) % NEON.length]; }
  C.neonOf = neonOf;
  C.edgeFx = function (g, fx, base, cx, cy, R) {
    var gr, st;
    if (fx === "Rainbow" || fx === "Holographic") {
      gr = g.createConicGradient ? g.createConicGradient(0, cx, cy) : g.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      st = fx === "Rainbow" ? ["#ff5fa8", "#ffb347", "#ffe95c", "#6fe39b", "#5cc8ff", "#a77bff", "#ff5fa8"]
                            : ["#ffc4e6", "#fff4b8", "#ffffff", "#c4ffe6", "#c4e6ff", "#ffffff", "#e6c4ff", "#ffc4e6"];
      st.forEach(function (c, j) { gr.addColorStop(j / (st.length - 1), c); });
      return gr;
    }
    if (fx === "Dichroic") {
      gr = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      ["#28d2ff", "#ff3cd2", "#ffcd32", "#28d2ff", "#ff3cd2"].forEach(function (c, j) { gr.addColorStop(j / 4, c); });
      return gr;
    }
    if (fx === "Glossy") {
      gr = g.createLinearGradient(cx, cy - R, cx, cy + R);
      gr.addColorStop(0, css(mixc(base, WHITE, 0.8))); gr.addColorStop(0.42, css(mixc(base, WHITE, 0.3))); gr.addColorStop(1, css(mixc(base, INK, 0.3)));
      return gr;
    }
    if (fx === "Neon glow") return css(mixc(neonOf(base), WHITE, 0.35));
    return css(base);
  };
  function stroked(g, p, col, lw) {           // an outline, with the chosen effect
    if (!EDGE_FX) { g.lineWidth = lw; g.strokeStyle = edge(col); g.stroke(p); return; }
    g.save();
    if (EDGE_FX === "Neon glow") { g.shadowColor = css(neonOf(col)); g.shadowBlur = 14; }
    g.lineWidth = lw * 1.6;
    g.strokeStyle = C.edgeFx(g, EDGE_FX, mixc(col, WHITE, 0.2), 0, 0, 1);
    g.stroke(p);
    g.restore();
  }
  var FILL_A = 1;                            // how solid the fills are (the Clear finish: see-through plastic)
  function fillOut(g, p, fill, col, lw) {
    var a = g.globalAlpha;
    g.globalAlpha = a * FILL_A; g.fillStyle = fill; g.fill(p);
    g.globalAlpha = a; stroked(g, p, col, lw || 0.05);
  }
  function body(g, parts, fill, col, lw) {   // several shapes as one soft body: one outline all around, none inside
    var a = g.globalAlpha;
    parts.forEach(function (p) { stroked(g, p, col, lw || 0.1); });
    if (FILL_A < 1) {                        // see-through: the fills must not stack up where the parts overlap
      var c = document.createElement("canvas"), m = g.getTransform();
      c.width = g.canvas.width; c.height = g.canvas.height;
      var cg = c.getContext("2d");
      cg.setTransform(m); cg.fillStyle = fill;
      parts.forEach(function (p) { cg.fill(p); });
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a * FILL_A; g.drawImage(c, 0, 0); g.restore();
      return;
    }
    g.fillStyle = fill;
    parts.forEach(function (p) { g.fill(p); });
  }
  function shine(g, x, y, rx, ry, rot, a) { g.fillStyle = css(WHITE, a === undefined ? 0.6 : a); g.fill(ell(x, y, rx, ry, rot)); }
  function eyes(g, x, y, s) {
    g.fillStyle = css(INK);
    g.fill(ell(x - 0.17 * s, y, 0.055 * s, 0.07 * s)); g.fill(ell(x + 0.17 * s, y, 0.055 * s, 0.07 * s));
    g.fillStyle = css(WHITE, 0.9);
    g.fill(circ(x - 0.155 * s, y - 0.025 * s, 0.022 * s)); g.fill(circ(x + 0.185 * s, y - 0.025 * s, 0.022 * s));
    g.fillStyle = css(BLUSH, 0.45);
    g.fill(ell(x - 0.3 * s, y + 0.09 * s, 0.085 * s, 0.05 * s)); g.fill(ell(x + 0.3 * s, y + 0.09 * s, 0.085 * s, 0.05 * s));
  }
  function smile(g, x, y, s) {
    g.strokeStyle = css(INK); g.lineWidth = 0.035 * s; g.lineCap = "round";
    g.beginPath(); g.arc(x, y, 0.06 * s, 0.15 * PI, 0.85 * PI); g.stroke();
  }
  function face(g, x, y, s) { eyes(g, x, y, s); smile(g, x, y + 0.04 * s, s); }
  function mouthW(g, x, y, s) {              // a little "w" mouth (under a nose)
    g.strokeStyle = css(INK); g.lineWidth = 0.032 * s; g.lineCap = "round";
    g.beginPath(); g.arc(x - 0.04 * s, y, 0.04 * s, 0.1 * PI, 0.9 * PI); g.stroke();
    g.beginPath(); g.arc(x + 0.04 * s, y, 0.04 * s, 0.1 * PI, 0.9 * PI); g.stroke();
  }
  function metal(g, x0, y0, x1, y1) {
    var lg = g.createLinearGradient(x0, y0, x1, y1);
    lg.addColorStop(0, "#f4f6fb"); lg.addColorStop(0.45, "#b9c1d4"); lg.addColorStop(0.7, "#eef1f8"); lg.addColorStop(1, "#8f98ae");
    return lg;
  }

  var DRAW = {
    icecream: function (g, col, back) {
      var wc = [242, 196, 128], cone = new Path2D();
      cone.moveTo(-0.4, -0.14); cone.lineTo(0.4, -0.14); cone.lineTo(0.05, 0.94); cone.quadraticCurveTo(0, 1.0, -0.05, 0.94); cone.closePath();
      fillOut(g, cone, soft(g, wc), wc);
      g.save(); g.clip(cone);                 // the waffle pattern
      g.strokeStyle = css(mixc(wc, INK, 0.32), 0.5); g.lineWidth = 0.035;
      for (var i = -5; i <= 5; i++) {
        g.beginPath(); g.moveTo(-0.6 + i * 0.2, -0.2); g.lineTo(0.4 + i * 0.2, 1.0); g.moveTo(0.6 + i * 0.2, -0.2); g.lineTo(-0.4 + i * 0.2, 1.0); g.stroke();
      }
      g.restore();
      var sc = new Path2D();                   // the scoop, with a drippy edge
      sc.moveTo(-0.53, -0.1);
      sc.bezierCurveTo(-0.62, -0.96, 0.62, -0.96, 0.53, -0.1);
      sc.quadraticCurveTo(0.46, 0.1, 0.33, -0.02); sc.quadraticCurveTo(0.22, 0.17, 0.1, -0.02); sc.quadraticCurveTo(-0.04, 0.11, -0.17, -0.03);
      sc.quadraticCurveTo(-0.32, 0.19, -0.42, -0.02); sc.quadraticCurveTo(-0.5, 0.03, -0.53, -0.1);
      sc.closePath();
      fillOut(g, sc, soft(g, col), col);
      shine(g, -0.27, -0.5, 0.13, 0.07, -0.6);
      g.strokeStyle = "#5a8a3c"; g.lineWidth = 0.04;   // a cherry
      g.beginPath(); g.moveTo(0.08, -0.84); g.quadraticCurveTo(0.12, -0.98, 0.24, -1.02); g.stroke();
      fillOut(g, circ(0.06, -0.78, 0.13), soft(g, [240, 70, 105]), [240, 70, 105], 0.035);
      shine(g, 0.02, -0.82, 0.04, 0.025, -0.6, 0.8);
      if (back) return;
      [[-0.3, -0.35, 0.6, [255, 215, 90]], [0.32, -0.42, -0.5, [120, 200, 255]], [0.22, -0.62, 0.3, [140, 230, 180]],
       [-0.12, -0.62, -0.9, [255, 140, 190]], [0.4, -0.2, 1.1, [200, 160, 255]], [-0.42, -0.2, -0.3, [255, 255, 255]]].forEach(function (q) {
        g.save(); g.translate(q[0], q[1]); g.rotate(q[2]);
        g.fillStyle = css(q[3]); g.fill(rrect(-0.06, -0.018, 0.06, 0.018, 0.018));
        g.restore();
      });
      face(g, 0.02, -0.3, 0.95);
    },
    jelly: function (g, col, back) {
      fillOut(g, ell(0, 0.8, 0.9, 0.16), "#fbfaff", [200, 200, 230], 0.04);
      g.fillStyle = "rgba(225,225,245,0.9)"; g.fill(ell(0, 0.78, 0.7, 0.09));
      var jb = new Path2D();
      jb.moveTo(-0.68, 0.74); jb.lineTo(-0.5, -0.28); jb.quadraticCurveTo(-0.46, -0.48, -0.28, -0.48); jb.lineTo(0.28, -0.48);
      jb.quadraticCurveTo(0.46, -0.48, 0.5, -0.28); jb.lineTo(0.68, 0.74); jb.quadraticCurveTo(0, 0.86, -0.68, 0.74); jb.closePath();
      g.globalAlpha = 0.9;
      fillOut(g, jb, soft(g, col), col);
      g.globalAlpha = 1;
      g.save(); g.clip(jb);                    // the ridges of the mould and a glow inside
      g.strokeStyle = css(WHITE, 0.35); g.lineWidth = 0.045;
      [0.02, 0.4].forEach(function (y) { g.beginPath(); g.moveTo(-0.8, y); g.quadraticCurveTo(0, y + 0.1, 0.8, y); g.stroke(); });
      g.restore();
      shine(g, -0.38, 0.12, 0.055, 0.28, 0.12, 0.55);
      [[0, -0.56, 0.2], [-0.19, -0.5, 0.14], [0.19, -0.5, 0.14], [0, -0.72, 0.13]].forEach(function (q) {   // cream and a cherry
        fillOut(g, circ(q[0], q[1], q[2]), "#fffdf8", [215, 200, 210], 0.03);
      });
      fillOut(g, circ(0, -0.88, 0.11), soft(g, [240, 70, 105]), [240, 70, 105], 0.03);
      shine(g, -0.03, -0.92, 0.035, 0.022, -0.6, 0.8);
      if (!back) face(g, 0, 0.16, 1.05);
    },
    gummy: function (g, col, back) {
      var parts = [circ(-0.27, -0.8, 0.14), circ(0.27, -0.8, 0.14), ell(0, -0.52, 0.37, 0.32), ell(-0.43, 0.02, 0.13, 0.21, 0.5),
                   ell(0.43, 0.02, 0.13, 0.21, -0.5), ell(0, 0.24, 0.41, 0.49), ell(-0.25, 0.77, 0.17, 0.19), ell(0.25, 0.77, 0.17, 0.19)];
      g.globalAlpha = 0.92;
      body(g, parts, soft(g, col), col);
      g.globalAlpha = 1;
      g.fillStyle = css(WHITE, 0.22); g.fill(ell(0, 0.3, 0.24, 0.3));
      shine(g, -0.2, -0.66, 0.1, 0.055, -0.5, 0.75); shine(g, -0.22, 0.02, 0.06, 0.14, 0.2, 0.5);
      if (!back) face(g, 0, -0.5, 0.92);
    },
    keychain: function (g, col, back) {
      g.lineWidth = 0.075; g.strokeStyle = metal(g, -0.2, -0.95, 0.2, -0.55);   // the ring
      g.beginPath(); g.arc(0, -0.76, 0.19, 0, TAU); g.stroke();
      g.lineWidth = 0.02; g.strokeStyle = "rgba(255,255,255,0.8)";
      g.beginPath(); g.arc(0, -0.76, 0.19, PI * 1.1, PI * 1.45); g.stroke();
      g.lineWidth = 0.04; g.strokeStyle = metal(g, -0.1, -0.6, 0.1, -0.3);       // two chain links
      g.stroke(ell(0, -0.52, 0.045, 0.085)); g.stroke(rrect(-0.018, -0.46, 0.018, -0.33, 0.015));
      var hp = heartPath(0, 0.24, 0.64);         // the acrylic heart charm: a clear edge around it
      g.save(); g.lineWidth = 0.16; g.strokeStyle = "rgba(255,255,255,0.92)"; g.shadowColor = "rgba(90,60,110,0.35)"; g.shadowBlur = 4; g.stroke(hp); g.restore();
      fillOut(g, hp, soft(g, col), col, 0.035);
      g.lineWidth = 0.035; g.strokeStyle = metal(g, -0.05, -0.36, 0.05, -0.2);
      g.stroke(circ(0, -0.29, 0.055));
      shine(g, -0.26, 0.02, 0.11, 0.06, -0.6);
      if (back) { g.fillStyle = css(WHITE, 0.5); g.fill(starPath(0.14, 0.34, 0.12)); return; }
      face(g, 0, 0.28, 0.8);
    },
    plush: function (g, col, back) {
      var parts = [circ(-0.45, -0.62, 0.2), circ(0.45, -0.62, 0.2), ell(0, 0.5, 0.46, 0.4), ell(-0.45, 0.38, 0.15, 0.21, 0.4),
                   ell(0.45, 0.38, 0.15, 0.21, -0.4), ell(-0.26, 0.86, 0.18, 0.13), ell(0.26, 0.86, 0.18, 0.13), ell(0, -0.2, 0.6, 0.5)];
      body(g, parts, soft(g, col), col);
      var light = css(mixc(col, WHITE, 0.55));
      g.fillStyle = light;
      g.fill(circ(-0.45, -0.62, 0.1)); g.fill(circ(0.45, -0.62, 0.1));
      g.fill(ell(-0.26, 0.88, 0.09, 0.06)); g.fill(ell(0.26, 0.88, 0.09, 0.06));
      g.fill(ell(0, 0.53, 0.26, 0.22));
      g.save(); g.setLineDash([0.06, 0.05]); g.lineWidth = 0.025; g.strokeStyle = css(mixc(col, INK, 0.4), 0.6);   // stitches
      g.stroke(ell(0, 0.53, 0.26, 0.22)); g.restore();
      shine(g, -0.3, -0.48, 0.12, 0.06, -0.5, 0.45);
      if (back) { g.fillStyle = light; g.fill(circ(0, 0.66, 0.1)); return; }
      g.fillStyle = light; g.fill(ell(0, -0.05, 0.21, 0.15));
      g.fillStyle = css(INK); g.fill(ell(0, -0.11, 0.065, 0.045));
      eyes(g, 0, -0.25, 1.05);
      mouthW(g, 0, -0.04, 1);
    },
    bunny: function (g, col, back) {
      var parts = [ell(-0.22, -0.7, 0.14, 0.36, -0.15), ell(0.22, -0.7, 0.14, 0.36, 0.15), ell(0, 0.58, 0.42, 0.34),
                   ell(-0.38, 0.5, 0.13, 0.17, 0.4), ell(0.38, 0.5, 0.13, 0.17, -0.4), ell(-0.24, 0.88, 0.17, 0.11), ell(0.24, 0.88, 0.17, 0.11),
                   ell(0, -0.08, 0.55, 0.44)];
      body(g, parts, soft(g, col), col);
      g.fillStyle = css(mixc(col, [255, 150, 190], 0.6));
      g.fill(ell(-0.22, -0.72, 0.065, 0.24, -0.15)); g.fill(ell(0.22, -0.72, 0.065, 0.24, 0.15));
      g.fillStyle = css(mixc(col, WHITE, 0.55)); g.fill(ell(0, 0.6, 0.24, 0.2));
      shine(g, -0.28, -0.3, 0.12, 0.06, -0.5, 0.45);
      if (back) { g.fillStyle = "#fffdfd"; g.fill(circ(0, 0.68, 0.13)); return; }
      eyes(g, 0, -0.1, 1.0);
      g.fillStyle = css([255, 140, 170]); g.fill(ell(0, 0.0, 0.05, 0.035));
      mouthW(g, 0, 0.05, 0.9);
    },
    handheld: function (g, col, back) {          // our own pocket console: cat ears and a heart button
      var ear = function (sx) {
        var p = new Path2D(); p.moveTo(0.54 * sx, -0.72); p.lineTo(0.46 * sx, -1.17); p.lineTo(0.12 * sx, -0.86); p.closePath(); return p;
      };
      [-1, 1].forEach(function (sx) {
        fillOut(g, ear(sx), soft(g, col), col, 0.045);
        g.fillStyle = css([255, 170, 200]); var q = new Path2D(); q.moveTo(0.46 * sx, -0.86); q.lineTo(0.43 * sx, -1.06); q.lineTo(0.25 * sx, -0.9); q.closePath(); g.fill(q);
      });
      var bd = rrect(-0.56, -0.92, 0.56, 0.92, 0.17);
      fillOut(g, bd, soft(g, col), col);
      shine(g, -0.38, -0.78, 0.12, 0.04, -0.3, 0.5);
      if (back) {
        g.lineWidth = 0.03; g.strokeStyle = css(mixc(col, INK, 0.35), 0.6); g.stroke(rrect(-0.36, 0.08, 0.36, 0.7, 0.06));
        g.fillStyle = css(WHITE, 0.55); g.fill(heartPath(0, -0.42, 0.2));
        return;
      }
      g.fillStyle = "#5b4a78"; g.fill(rrect(-0.45, -0.8, 0.45, 0.06, 0.09));
      var lcd = g.createLinearGradient(0, -0.7, 0, -0.04);
      lcd.addColorStop(0, "#d8fbe9"); lcd.addColorStop(1, "#b2ecd2");
      g.fillStyle = lcd; g.fill(rrect(-0.35, -0.69, 0.35, -0.05, 0.03));
      g.fillStyle = "#ff7fae";                 // a pixel heart on the screen
      ["01010", "11111", "11111", "01110", "00100"].forEach(function (row, r) {
        for (var c = 0; c < 5; c++) if (row[c] === "1") g.fillRect(-0.15 + c * 0.06, -0.52 + r * 0.06, 0.058, 0.058);
      });
      g.fillStyle = "rgba(255,255,255,0.35)"; var gl = new Path2D(); gl.moveTo(-0.35, -0.69); gl.lineTo(-0.1, -0.69); gl.lineTo(-0.35, -0.3); gl.closePath(); g.fill(gl);
      g.fillStyle = "#4d3f66";                 // the d-pad
      g.fill(rrect(-0.4, 0.33, -0.1, 0.43, 0.025)); g.fill(rrect(-0.3, 0.23, -0.2, 0.53, 0.025));
      fillOut(g, heartPath(0.3, 0.3, 0.13), soft(g, [255, 110, 160]), [255, 110, 160], 0.03);
      fillOut(g, circ(0.13, 0.47, 0.075), soft(g, [255, 205, 90]), [255, 205, 90], 0.03);
      g.fillStyle = css(mixc(col, INK, 0.35), 0.7);
      g.fill(rrect(-0.17, 0.7, -0.03, 0.75, 0.025)); g.fill(rrect(0.03, 0.7, 0.17, 0.75, 0.025));
      for (var i = 0; i < 3; i++) for (var j = 0; j < 2; j++) g.fill(circ(0.3 + i * 0.065, 0.66 + j * 0.08, 0.02));
    },
    cartridge: function (g, col, back) {
      var p = new Path2D();
      p.moveTo(-0.54, -0.88); p.lineTo(0.42, -0.88); p.lineTo(0.62, -0.68); p.lineTo(0.62, 0.8); p.quadraticCurveTo(0.62, 0.9, 0.52, 0.9);
      p.lineTo(-0.52, 0.9); p.quadraticCurveTo(-0.62, 0.9, -0.62, 0.8); p.lineTo(-0.62, -0.8); p.quadraticCurveTo(-0.62, -0.88, -0.54, -0.88); p.closePath();
      fillOut(g, p, soft(g, col), col);
      g.strokeStyle = css(mixc(col, INK, 0.4), 0.35); g.lineWidth = 0.03;   // the grip ridges
      [-0.8, -0.73, -0.66].forEach(function (y) { g.beginPath(); g.moveTo(-0.48, y); g.lineTo(0.3, y); g.stroke(); });
      if (back) {
        g.fillStyle = css(mixc(col, WHITE, 0.6)); g.fill(rrect(-0.32, -0.25, 0.32, 0.3, 0.05));
        g.fillStyle = css(mixc(col, INK, 0.4), 0.5); g.fill(circ(0, -0.48, 0.05));
        return;
      }
      var lb = rrect(-0.48, -0.55, 0.48, 0.52, 0.06), sky = g.createLinearGradient(0, -0.55, 0, 0.52);
      sky.addColorStop(0, css(mixc(col, WHITE, 0.7))); sky.addColorStop(1, css(mixc(col, [255, 225, 240], 0.55)));
      g.fillStyle = "#fffaf2"; g.fill(lb);
      g.save(); g.clip(lb);
      g.fillStyle = sky; g.fillRect(-0.44, -0.51, 0.88, 0.8);
      ["#ff9ec7", "#ffd36e", "#8fe3c0", "#8cc8ff"].forEach(function (c, i) {   // a little rainbow behind the star
        g.strokeStyle = c; g.lineWidth = 0.05; g.beginPath(); g.arc(0, 0.25, 0.62 - i * 0.06, PI * 1.08, PI * 1.92); g.stroke();
      });
      g.restore();
      fillOut(g, starPath(0, -0.06, 0.32), soft(g, [255, 214, 90]), [255, 214, 90], 0.03);
      face(g, 0, -0.04, 0.5);
      g.fillStyle = css(INK, 0.35); g.fill(rrect(-0.36, 0.34, 0.22, 0.4, 0.03)); g.fill(rrect(-0.36, 0.43, 0.05, 0.47, 0.02));
      g.fillStyle = css(mixc(col, INK, 0.35), 0.35);
      var ar = new Path2D(); ar.moveTo(-0.08, 0.66); ar.lineTo(0.08, 0.66); ar.lineTo(0, 0.78); ar.closePath(); g.fill(ar);
    },
    gamepad: function (g, col, back) {
      var parts = [ell(-0.5, 0.12, 0.37, 0.42, 0.25), ell(0.5, 0.12, 0.37, 0.42, -0.25), rrect(-0.55, -0.34, 0.55, 0.3, 0.22)];
      if (back) parts.unshift(rrect(-0.72, -0.46, -0.32, -0.26, 0.08), rrect(0.32, -0.46, 0.72, -0.26, 0.08));
      body(g, parts, soft(g, col), col);
      shine(g, -0.4, -0.18, 0.16, 0.05, -0.2, 0.5);
      if (back) return;
      g.fillStyle = "#4d3f66";
      g.fill(rrect(-0.64, -0.02, -0.32, 0.08, 0.025)); g.fill(rrect(-0.53, -0.13, -0.43, 0.19, 0.025));
      [[0.48, -0.12, [120, 225, 190]], [0.62, 0.03, [255, 120, 165]], [0.48, 0.18, [120, 190, 255]], [0.34, 0.03, [255, 210, 90]]].forEach(function (q) {
        fillOut(g, circ(q[0], q[1], 0.068), soft(g, q[2]), q[2], 0.025);
      });
      g.fillStyle = css(mixc(col, INK, 0.35), 0.7);
      g.fill(rrect(-0.17, 0.1, -0.04, 0.15, 0.025)); g.fill(rrect(0.04, 0.1, 0.17, 0.15, 0.025));
      fillOut(g, heartPath(0, -0.14, 0.1), soft(g, PINK), PINK, 0.02);
    }
  };

  // draws trinket `kind` in the colour col ([r, g, b]) into g (already moved to its middle and scaled to 1 = half its size);
  // clear: see-through coloured plastic (outlines and faces stay solid)
  C.drawTrinket = function (g, kind, col, back, clear, fx) {
    EDGE_FX = fx && fx !== "None" ? fx : "";
    g.lineJoin = "round"; g.lineCap = "round";
    FILL_A = clear ? 0.5 : 1;
    try { (DRAW[kind] || DRAW.icecream)(g, col, !!back); } finally { FILL_A = 1; EDGE_FX = ""; }
  };
  // a metal key ring and two chain links hanging down to y1 (for your own pictures as keychains)
  C.drawKeyring = function (g, y1) {
    var yr = y1 - 0.46;
    g.lineJoin = "round"; g.lineCap = "round";
    g.lineWidth = 0.075; g.strokeStyle = metal(g, -0.2, yr - 0.2, 0.2, yr + 0.2);
    g.beginPath(); g.arc(0, yr, 0.19, 0, TAU); g.stroke();
    g.lineWidth = 0.02; g.strokeStyle = "rgba(255,255,255,0.8)";
    g.beginPath(); g.arc(0, yr, 0.19, PI * 1.1, PI * 1.45); g.stroke();
    g.lineWidth = 0.04; g.strokeStyle = metal(g, -0.1, yr + 0.15, 0.1, y1);
    g.stroke(ell(0, yr + 0.25, 0.045, 0.085)); g.stroke(rrect(-0.018, yr + 0.31, 0.018, y1 - 0.02, 0.015));
    g.lineWidth = 0.035; g.stroke(circ(0, y1 + 0.03, 0.05));
  };
})(CW);
