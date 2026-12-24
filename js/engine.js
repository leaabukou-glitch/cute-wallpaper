/* engine.js - from settings to picture: a port of cute_wallpaper_ultra.py and cute_wallpaper_mega.py
   (background, paper lines, patterns, synthwave horizon, stickers with glass / chrome / shine, holographic foil,
   glints, glitter, frames, the name tag with its logo, the desk card, your own pictures as stickers,
   glitch / colour split / scanlines / film grain / dark corners, and Surprise me with Calm / Balanced / Wild).
   Own pictures live in CW.IMAGES (id -> {w, h, px: RGBA bytes}) because a web page has no file paths. */
"use strict";
(function (C) {
  var trunc = Math.trunc, floor = Math.floor, abs = Math.abs, hyp = C.hyp, mix = C.mix, luma = C.luma, WHITE = C.WHITE, INK = C.INK;
  var circle = C.circle, capsule = C.capsule, polygon = C.polygon, star = C.star, PyRandom = C.PyRandom;
  C.IMAGES = {};
  C.SCREEN = [1920, 1080];
  C.LOGO_ERROR = [""];
  C.MINE_ERRORS = [];

  // ================================================================== settings and their lists
  C.SIZES = ["This screen", "1280 x 720", "1366 x 768", "1600 x 900", "1920 x 1080", "2560 x 1440", "3840 x 2160",
             "1080 x 1920 (phone)", "1080 x 2400 (phone, tall)", "1170 x 2532 (iPhone)", "1440 x 3120 (phone, big)",
             "2560 x 1080 (ultrawide)", "3440 x 1440 (ultrawide)", "5120 x 1440 (super ultrawide)"];
  C.ZONES = [["Left strip (desktop icons)", [0.0, 0.0, 0.13, 1.0]], ["Right strip", [0.87, 0.0, 1.0, 1.0]],
             ["Top right (clock)", [0.60, 0.0, 1.0, 0.24]], ["Bottom (taskbar)", [0.0, 0.90, 1.0, 1.0]],
             ["Centre (widgets)", [0.30, 0.22, 0.70, 0.78]]];
  var ZONE_BOX = {};
  C.ZONES.forEach(function (z) { ZONE_BOX[z[0]] = z[1]; });
  C.TAG_POS = ["Bottom right", "Bottom left", "Bottom centre", "Top right", "Top left", "Top centre", "Centre"];
  C.PAPER_STYLES = ["Off", "Lined", "Handwriting", "Grid", "Dots", "School"];
  C.PAPER_COLOURS = ["Auto", "Notebook blue", "Pink", "White", "Dark"];
  C.LOGOS = ["None"].concat(Object.keys(C.LOGO_MAKERS), ["My PNG file"]);
  C.PATTERNS = ["Off", "Polka dots", "Hearts", "Stars", "Stripes", "Checkerboard", "Gingham"];
  var SURPRISE_FRAMES = ["Off", "Rounded card", "Scalloped", "Stitched", "Pixel", "Hearts", "Taped corners"];   // (the desktop app's: Surprise me picks these)
  C.FRAMES = ["Off", "Rounded card", "Scalloped", "Stitched", "Pixel", "Hearts", "Taped corners", "Trading card",
              "Trading card (name on top)", "Game console", "Retro TV", "Fancy gold"];
  C.FRAME_METALS = ["Gold", "Silver", "Rose gold", "Pink", "Lilac", "Mint", "Sky blue", "Rainbow", "My colour"];
  C.TAG_LAYERS = ["Over the frame", "Under the frame"];
  C.ORN_MID = ["At the top", "At the bottom", "Both sides of the camera", "None"];   // (the fancy frame's middle ornament)
  C.FRAME_SHEENS = ["None", "Holographic", "Glossy", "Glitter", "Pearl", "Rainbow", "Dichroic"];   // (also the pattern's)
  C.FRAME_ORNAMENTS = ["Hearts", "Stars", "Flowers", "Moons", "Butterflies", "Theme stickers", "My pictures", "Shuffle (a mix)", "Pearls only"];
  C.DECO_COLOURS = ["Auto", "White", "Pink", "Mint", "Blue", "Dark"];
  var DECO_RGB = { "White": [255, 255, 255], "Pink": [255, 150, 190], "Mint": [150, 225, 195], "Blue": [140, 195, 250], "Dark": [60, 40, 90] };
  C.CARD_POS = ["Top right", "Top left", "Bottom right", "Bottom left", "Middle right", "Middle left"];
  // the stickers' outlines: the theme's (white, or neon in Arcade and Cyberpunk), or a colour of your choice
  C.OUTLINES = ["Like the theme", "White", "Pastel rainbow", "Neon", "Theme colours", "Gold", "Pink", "Lilac", "Mint", "Sky blue", "Dark"];
  var OUTLINE_RGB = { "Pastel rainbow": [[255, 170, 210], [255, 200, 150], [255, 236, 150], [170, 235, 200], [165, 210, 255], [205, 180, 255]],
                      "Neon": [[255, 60, 190], [0, 230, 255], [110, 255, 130], [255, 230, 70]], "Gold": [[255, 212, 100]], "Pink": [[255, 150, 196]],
                      "Lilac": [[196, 166, 255]], "Mint": [[140, 232, 196]], "Sky blue": [[140, 200, 255]], "Dark": [[84, 52, 96]] };
  function outlineRims(S, look, acc) {
    if (S.outline === "White") return null;
    if (S.outline === "Theme colours") return acc.slice();
    return OUTLINE_RGB[S.outline] || look.rims || null;
  }
  C.FOIL_ON = ["Everything", "Only the stickers", "Only the background"];
  // outline effects (stickers, the name tag; trinkets and picture windows have their own in the page)
  C.OUTLINE_FX = ["None", "Rainbow", "Glossy", "Holographic", "Dichroic", "Neon glow"];
  var NEON_RIMS = [[255, 60, 200], [0, 230, 255], [120, 255, 110], [255, 235, 60], [190, 110, 255]];
  // the waves' edge (the light line along the top of every wave): its colour, an effect, a glow and how thick it is.
  // "Like the theme" is the old look (white foam, cyan in Cyberpunk, neon green in Arcade); a list colours wave by wave
  C.WAVE_EDGES = ["Like the theme", "White", "Neon green", "Neon cyan", "Neon pink", "Neon yellow", "Neon (mixed)", "Pastel rainbow",
                  "Theme colours", "Gold", "Pink", "Lilac", "Mint", "Sky blue", "Dark", "My colour"];
  C.WAVE_FX = ["None", "Glossy", "Rainbow", "Holographic", "Dichroic"];
  var EDGE_RGB = { "White": [[255, 255, 255]], "Neon green": [[110, 255, 130]], "Neon cyan": [[0, 240, 255]], "Neon pink": [[255, 60, 190]],
                   "Neon yellow": [[255, 230, 70]], "Neon (mixed)": OUTLINE_RGB["Neon"], "Pastel rainbow": OUTLINE_RGB["Pastel rainbow"],
                   "Gold": OUTLINE_RGB["Gold"], "Pink": OUTLINE_RGB["Pink"], "Lilac": OUTLINE_RGB["Lilac"], "Mint": OUTLINE_RGB["Mint"],
                   "Sky blue": OUTLINE_RGB["Sky blue"], "Dark": OUTLINE_RGB["Dark"] };
  function edgeCfg(S, acc) {                  // null = the old edge (the theme's)
    var name = S.wave_edge, fx = S.wave_fx, own = name === "My colour";
    var cols = name === "Theme colours" ? acc.slice() : own ? [hexRgb(S.wave_edge_rgb, [110, 255, 130])] : EDGE_RGB[name] || null;
    var colourFx = fx === "Rainbow" || fx === "Holographic" || fx === "Dichroic";
    if (!cols && !colourFx) return null;
    return { cols: cols, mix: own ? 1.0 : 0.8, fx: colourFx ? fx : "None" };
  }
  // soft lines drawn along every wave after it (the glow and the shine): [offset from the middle of the edge, width,
  // alpha, white (1) or the edge's own colour (0)], offset and width in edge thicknesses. The live wallpaper draws the same.
  function edgeStrokes(cfg) {
    var out = [], g = cfg.edge_glow || 0;
    if (g > 0) [[9, 0.03], [7.5, 0.026], [6, 0.037], [4.8, 0.055], [3.6, 0.07], [2.6, 0.1], [1.8, 0.167]].forEach(function (q) {
      out.push([0, q[0], Math.min(1, q[1] * g * 1.35), 0]);   // (wide and faint to narrow and bright: a soft fall-off)
    });
    if (cfg.edge_fx === "Glossy") out.push([-0.22, 0.42, 0.75, 1]);
    if (g > 0) out.push([0, 0.36, 0.4 * g, 1]);                 // (a neon tube's bright middle)
    return out;
  }
  function edgeLight(E, cols, tabs, i, n, y0, amp, ph, h) {   // the edge colour of every row, for one wave
    var out = [new Uint8Array(ph), new Uint8Array(ph), new Uint8Array(ph)], fc = E.cols ? E.cols[i % E.cols.length] : null;
    for (var y = 0; y < ph; y++) {
      var w = [cols[0][y], cols[1][y], cols[2][y]], c, t = ((y + 0.5) * h / ph - y0) / Math.max(1, amp);   // (t: the row's place on the wave)
      if (E.fx === "Rainbow") c = mix(w, rgb255(C.hsvToRgb(((i / Math.max(1, n) + 0.16 * t) % 1 + 1) % 1, 0.62, 1)), 0.85);
      else if (E.fx === "Holographic") {
        var q = Math.sin(t * 2.6 + i * 1.9);
        c = mix(w, mix(rgb255(C.hsvToRgb(((t * 0.42 + i * 0.23) % 1 + 1) % 1, 0.32, 1)), WHITE, 0.3 * q * q), 0.85);
      } else if (E.fx === "Dichroic") {
        var d = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.3);
        c = mix(w, mix(d < 0.5 ? mix([40, 210, 255], [255, 60, 210], d * 2) : mix([255, 60, 210], [255, 205, 50], (d - 0.5) * 2), WHITE, 0.12), 0.85);
      } else if (fc) c = mix(w, fc, E.mix);
      else c = [tabs[0][w[0]], tabs[1][w[1]], tabs[2][w[2]]];
      out[0][y] = c[0]; out[1][y] = c[1]; out[2][y] = c[2];
    }
    return out;
  }
  function rgb255(c) { return [trunc(c[0] * 255), trunc(c[1] * 255), trunc(c[2] * 255)]; }
  // a border's colour as a function of the place: (cx, cy) its middle, size about its radius, ph (0 to 1) a shift
  function fxFill(fx, base, cx, cy, size, ph) {
    var TAU = 2 * Math.PI;
    if (fx === "Rainbow") return function (x, y) { return rgb255(C.hsvToRgb(((Math.atan2(y - cy, x - cx) / TAU + ph) % 1 + 1) % 1, 0.62, 1)); };
    if (fx === "Holographic") return function (x, y) {
      var a = Math.atan2(y - cy, x - cx), d = ((x - cx) + (y - cy)) / size, q = Math.sin(d * 9 + a * 3);
      return mix(rgb255(C.hsvToRgb(((a / TAU * 2 + d * 0.35 + ph) % 1 + 1) % 1, 0.32, 1)), WHITE, 0.3 * q * q);
    };
    if (fx === "Dichroic") return function (x, y) {   // like dichroic glass: cyan, magenta and gold shifting
      var a = Math.atan2(y - cy, x - cx), d = ((x - cx) - (y - cy)) / size, t = 0.5 + 0.5 * Math.sin(2 * a + d * 3 + ph * TAU);
      return mix(t < 0.5 ? mix([40, 210, 255], [255, 60, 210], t * 2) : mix([255, 60, 210], [255, 205, 50], (t - 0.5) * 2), WHITE, 0.12);
    };
    if (fx === "Glossy") return function (x, y) {      // light at the top, a little deeper below, a bright streak
      var t = Math.max(0, Math.min(1, (y - cy) / size * 0.5 + 0.5)), b = mix(mix(base, WHITE, 0.55), mix(base, [150, 130, 190], 0.32), t);
      return ((x - cx) + (y - cy)) / size < -0.85 ? mix(b, WHITE, 0.7) : b;
    };
    if (fx === "Neon glow") return mix(base, WHITE, 0.5);
    return base;
  }
  // picture windows: cut-outs (a cloud, a heart, a rainbow ...) that show your own picture or GIF. The page makes each
  // window's picture (CW.IMAGES["win1"] ...: the shape with its edge and the picture inside); here they get their place,
  // keep the stickers away and go into the still picture (the live wallpaper plays them: live.js, the Android app)
  C.WIN_SHAPES = ["Off", "Cloud", "Heart", "Star", "Circle", "Rounded square", "Arch", "Rainbow", "Flower"];
  C.WIN_POS = ["Top left", "Top centre", "Top right", "Middle left", "Middle centre", "Middle right", "Bottom left", "Bottom centre", "Bottom right"];
  C.WIN_RIMS = ["White", "Pink", "Gold", "Lilac", "Mint", "Pastel rainbow", "Rainbow", "Glossy", "Holographic", "Dichroic", "Neon glow", "No edge"];
  function windowLayout(cfg) {
    var out = [], w = cfg.w, h = cfg.h, tall = h >= 1.6 * w;
    (cfg.windows || []).forEach(function (q) {
      var im = C.IMAGES["win" + q.n];
      if (!im || !q.pic || C.WIN_SHAPES.indexOf(q.shape) <= 0) return;
      var ww = q.size * Math.min(w, h), hh = ww * im.h / im.w, pos = q.pos || "Middle centre", mx = 0.03 * w;
      var x = pos.indexOf("left") >= 0 ? mx + ww / 2 : pos.indexOf("right") >= 0 ? w - mx - ww / 2 : w / 2;
      var y = pos.indexOf("Top") === 0 ? (tall ? 0.09 : 0.05) * h + hh / 2 : pos.indexOf("Bottom") === 0 ? h - (tall ? 0.16 : 0.06) * h - hh / 2 : h / 2;
      x += (q.dx || 0) * w; y += (q.dy || 0) * h;   // (moved by hand)
      x = ww < w ? Math.max(ww / 2, Math.min(w - ww / 2, x)) : w / 2;
      y = Math.max(hh / 2, Math.min(h - hh / 2, y));
      out.push({ id: "win" + q.n, x: x, y: y, w: ww, h: hh, bob: cfg.win_float ? 0.008 * h : 0, ph: q.n * 2.1 });
    });
    return out;
  }
  C.windowLayout = windowLayout;
  C.CARD_STYLES = ["Yellow note", "Pink note", "Mint note", "Blue note", "Notebook page", "Index card", "Photo note", "Heart note",
                   "Cloud note", "Envelope", "Ticket"];
  C.CARD_DECOS = ["None", "Push pin", "Paperclip", "Bow", "Mini stickers", "Doodles"];
  C.CARD_FACES = ["Cute faces", "My pictures", "Theme stickers"];
  C.DATE_LANGS = ["English", "Deutsch", "Fran\u00e7ais"];
  var DATE_WORDS = {
    "English": { d: ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"], m: ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"],
                 w: ["M", "T", "W", "T", "F", "S", "S"] },
    "Deutsch": { d: ["SO", "MO", "DI", "MI", "DO", "FR", "SA"], m: ["JAN", "FEB", "M\u00c4R", "APR", "MAI", "JUN", "JUL", "AUG", "SEP", "OKT", "NOV", "DEZ"],
                 w: ["M", "D", "M", "D", "F", "S", "S"] },
    "Fran\u00e7ais": { d: ["DIM", "LUN", "MAR", "MER", "JEU", "VEN", "SAM"], m: ["JANV", "FEVR", "MARS", "AVR", "MAI", "JUIN", "JUIL", "AOUT", "SEPT", "OCT", "NOV", "DEC"],
                       w: ["L", "M", "M", "J", "V", "S", "D"] }
  };
  C.DATE_WORDS = DATE_WORDS;
  function longestDate(lang) {                // (the date's letter size: every day of the year fits)
    var q = DATE_WORDS[lang] || DATE_WORDS.English, m = 1;
    q.d.forEach(function (d) { q.m.forEach(function (mo) { m = Math.max(m, textCells(d + " 28 " + mo)[1]); }); });
    return m;
  }
  C.cardDateText = function (lang, d) {        // today on the note: "SUN 21 DEC" and the week (Monday first) with today's place
    var q = DATE_WORDS[lang] || DATE_WORDS.English;
    return { line: q.d[d.getDay()] + " " + d.getDate() + " " + q.m[d.getMonth()], week: q.w, today: (d.getDay() + 6) % 7 };
  };
  var NOTE_RGB = { "Yellow note": [255, 243, 160], "Pink note": [255, 206, 224], "Mint note": [196, 242, 222], "Blue note": [205, 228, 255] };
  var TAPE_RGB = { "Yellow note": [255, 160, 195], "Pink note": [150, 220, 190], "Mint note": [255, 160, 195], "Blue note": [255, 214, 110],
                   "Notebook page": [150, 220, 190], "Index card": [255, 160, 195] };
  C.MESSAGES = {
    "Du schaffst das! (DE / EN / FR)": ["DU SCHAFFST DAS! <3", "YOU GOT THIS!", "TU PEUX LE FAIRE!"],
    "Heute wird gut! (DE / EN / FR)": ["HEUTE WIRD GUT! <3", "TODAY WILL BE GOOD!", "CA VA ALLER!"],
    "Kleine Schritte (DE / EN / FR)": ["KLEINE SCHRITTE Z\u00c4HLEN", "SMALL STEPS COUNT", "PETIT A PETIT <3"],
    "Pause ist okay (DE / EN / FR)": ["PAUSE IST OKAY <3", "BREAKS ARE OKAY", "UNE PAUSE, CA AIDE"],
    "Du bist super! (DE / EN / FR)": ["DU BIST SUPER! <3", "YOU ARE AMAZING!", "TU ES GENIAL!"]
  };
  C.MSG_NAMES = Object.keys(C.MESSAGES);
  C.SURPRISE_STYLES = ["Calm", "Balanced", "Wild"];

  C.DEFAULTS = {
    base: "pink", cols: null, seed: 1, res: "This screen", kinds: null, zones: [],
    stripes: false, flag: "", flag_pastel: false,
    smooth: 0, wave_shade: 0, waves: 8, wave: 100, wave_edge: "Like the theme", wave_edge_rgb: "#6eff82", wave_fx: "None", wave_glow: 0, wave_edge_w: 100, size: 100, big: 100, tiny: 100, huge: 0, faces: true,
    outline: "Like the theme", foil_on: "Everything", outline_fx: "None", tag_fx: "None", frame_under: false,
    pattern_sheen: "None", pattern_rgb: "#ff9ecf", frame_rgb: "#c9a6ff",
    frame_metal: "Gold", frame_sheen: "None", frame_orn: "Hearts", frame_orn_size: 100, frame_orn_seed: 0,
    w1_dx: 0, w1_dy: 0, w1_px: 0, w1_py: 0, w1_zoom: 100, w2_dx: 0, w2_dy: 0, w2_px: 0, w2_py: 0, w2_zoom: 100,
    w3_dx: 0, w3_dy: 0, w3_px: 0, w3_py: 0, w3_zoom: 100,
    w1_shape: "Off", w1_pic: "", w1_pos: "Middle centre", w1_size: 50, w1_rim: "White",
    w2_shape: "Off", w2_pic: "", w2_pos: "Top right", w2_size: 35, w2_rim: "White",
    w3_shape: "Off", w3_pic: "", w3_pos: "Bottom left", w3_size: 35, w3_rim: "White", win_float: true, win_calm: true,
    holo: 35, glass: 0, shine: 35, chrome: 0, glitter: 0,
    scan: 0, split: 0, glitch: 0, grain: 0, vig: 0, horizon: false, scene: "Off", scene_cols: "The scene's own", scene_stk: "Fewer",
    scene_sky: "Smiling sun", scene_mid: "Drifting clouds", scene_gnd: "Flower meadow", scene_fx: "Nothing",
    tag: "", tag_pos: "Bottom right", tag_size: 100, tag_y: 0, tag_x: 0, tag_layer: "Over the frame", frame_orn_mid: "At the top", logo: "None", logo_side: "Left", logo_file: "",
    paper: "Off", paper_col: "Auto", paper_gap: 56, paper_str: 45, paper_thick: 100,
    pattern: "Off", pattern_col: "Auto", pattern_size: 100, pattern_str: 55, frame: "Off", frame_col: "Auto", frame_w: 100,
    card: false, card_pos: "Top right", card_style: "Yellow note", card_size: 100, card_tilt: -2, card_tape: true, card_y: 0, phone_safe: true,
    card_deco: "None", card_faces: "Cute faces", card_date: false, card_date_lang: "English", card_pic: "", card_zoom: 100, card_px: 0, card_py: 0,
    card_msg: C.MSG_NAMES[0], card_own: "", show_msg: true, show_mood: true, show_rem: true,
    mood_words: "YAY,GOOD,OK,UGH,MONTAG", rem1: "TRINK WASSER", rem2: "PAUSE MACHEN", rem3: "KURZ DEHNEN", rem4: "AUGEN AUSRUHEN",
    mine: "", mine_share: 30, mine_tiny: false, mine_all: false, surprise_style: "Calm"
  };

  // ================================================================== the pixel font for the name tag and the card (5 x 7)
  var FONT = {
    "A": [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"], "B": ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
    "C": [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."], "D": ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
    "E": ["#####", "#....", "#....", "####.", "#....", "#....", "#####"], "F": ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
    "G": [".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".####"], "H": ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
    "I": [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."], "J": ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
    "K": ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"], "L": ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
    "M": ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"], "N": ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
    "O": [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."], "P": ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
    "Q": [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"], "R": ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
    "S": [".####", "#....", "#....", ".###.", "....#", "....#", "####."], "T": ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
    "U": ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."], "V": ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
    "W": ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"], "X": ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
    "Y": ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."], "Z": ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
    "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."], "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
    "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"], "3": [".###.", "#...#", "....#", "..##.", "....#", "#...#", ".###."],
    "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."], "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
    "6": ["..##.", ".#...", "#....", "####.", "#...#", "#...#", ".###."], "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
    "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."], "9": [".###.", "#...#", "#...#", ".####", "....#", "...#.", ".##.."],
    " ": ["...", "...", "...", "...", "...", "...", "..."], ".": [".", ".", ".", ".", ".", ".", "#"], ",": ["..", "..", "..", "..", "..", ".#", "#."],
    "!": ["#", "#", "#", "#", "#", ".", "#"], "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
    "-": ["...", "...", "...", "###", "...", "...", "..."], ":": [".", "#", ".", ".", ".", "#", "."], "'": ["#", "#", ".", ".", ".", ".", "."],
    "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."], "/": ["....#", "....#", "...#.", "..#..", ".#...", "#....", "#...."],
    "&": [".##..", "#..#.", "#.#..", ".#...", "#.#.#", "#..#.", ".##.#"], "*": ["..#..", "..#..", ".###.", "#####", ".###.", "..#..", "..#.."],
    "(": [".#", "#.", "#.", "#.", "#.", "#.", ".#"], ")": ["#.", ".#", ".#", ".#", ".#", ".#", "#."],
    "<3": [".......", ".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."]
  };
  var UMLAUT = { "\u00c4": "A", "\u00d6": "O", "\u00dc": "U" };

  function textCells(text) {                // a text as lit pixels: [cells, width, height]; colour 0 = ink, 1 = pink heart, 2 = gold sparkle
    var t = text.toUpperCase().split("<3").join("\x01").split("\u2665").join("\x01").split("\u2764").join("\x01").split("_").join(" ");
    var glyphs = [];
    Array.from(t).forEach(function (ch) {
      var dots = false, key, colour;
      if (ch === "\x01") { key = "<3"; colour = 1; }
      else {
        if (UMLAUT[ch]) { ch = UMLAUT[ch]; dots = true; }
        else if (!FONT.hasOwnProperty(ch) || ch === "<3") {
          var d = ch.normalize("NFD");
          ch = (d && FONT.hasOwnProperty(d.charAt(0))) ? d.charAt(0) : null;
        }
        if (ch === null) return;
        key = ch; colour = ch === "*" ? 2 : 0;
      }
      glyphs.push([FONT[key], colour, dots]);
    });
    if (!glyphs.length) return [[], 0, 0];
    var top = glyphs.some(function (g) { return g[2]; }) ? 2 : 0, cells = [], x = 0;
    glyphs.forEach(function (g) {
      var rows = g[0], gw = rows[0].length;
      rows.forEach(function (row, j) { for (var i = 0; i < row.length; i++) if (row.charAt(i) === "#") cells.push([x + i, top + j, g[1]]); });
      if (g[2]) cells.push([x + Math.max(0, floor(gw / 2) - 1), 0, 0], [x + Math.min(gw - 1, floor(gw / 2) + 1), 0, 0]);
      x += gw + 1;
    });
    return [cells, x - 1, top + 7];
  }
  C.textCells = textCells;

  // ================================================================== own pictures (logo and my stickers)
  function growResize(src, sw, sh, tw, th) {  // makes a picture bigger, smoothly (see-through pixels count less)
    var out = new Uint8Array(tw * th * 4);
    for (var ty = 0; ty < th; ty++) {
      var v = Math.max(0, Math.min(sh - 1.001, (ty + 0.5) * sh / th - 0.5)), y0 = floor(v), fy = v - y0;
      for (var tx = 0; tx < tw; tx++) {
        var u = Math.max(0, Math.min(sw - 1.001, (tx + 0.5) * sw / tw - 0.5)), x0 = floor(u), fx = u - x0, ra = 0, ga = 0, ba = 0, aa = 0;
        for (var q = 0; q < 4; q++) {
          var px = Math.min(sw - 1, x0 + (q & 1)), py = Math.min(sh - 1, y0 + (q >> 1)), wt = ((q & 1) ? fx : 1 - fx) * ((q >> 1) ? fy : 1 - fy);
          var i = (py * sw + px) * 4, al = src[i + 3] * wt;
          ra += src[i] * al; ga += src[i + 1] * al; ba += src[i + 2] * al; aa += al;
        }
        if (aa > 0) { var o = (ty * tw + tx) * 4; out[o] = ra / aa; out[o + 1] = ga / aa; out[o + 2] = ba / aa; out[o + 3] = aa; }
      }
    }
    return out;
  }
  function blitRGBA(pic, small, tw, th, ox, oy, mask) {   // a see-through picture laid onto the picture at (ox, oy)
    var buf = pic.buf, pw = pic.w, ph = pic.h, AL = pic.alpha;
    for (var ty = 0; ty < th; ty++) {
      var y = oy + ty;
      if (y < 0 || y >= ph) continue;
      for (var tx = 0; tx < tw; tx++) {
        var x = ox + tx, o = (ty * tw + tx) * 4;
        if (x < 0 || x >= pw || small[o + 3] === 0) continue;
        var al = small[o + 3] / 255.0, i = (y * pw + x) * 3;
        buf[i] = trunc(buf[i] + (small[o] - buf[i]) * al + 0.5);
        buf[i + 1] = trunc(buf[i + 1] + (small[o + 1] - buf[i + 1]) * al + 0.5);
        buf[i + 2] = trunc(buf[i + 2] + (small[o + 2] - buf[i + 2]) * al + 0.5);
        if (AL) AL[y * pw + x] = trunc(AL[y * pw + x] + (255 - AL[y * pw + x]) * al + 0.5);
        if (mask && small[o + 3] > 128) mask[y * pw + x] = 1;
      }
    }
  }
  function blitRot(pic, im, cx, cy, dw, dh, ang) {   // a see-through picture, turned by ang, centred at (cx, cy), dw x dh
    var ca = Math.cos(ang), sa = Math.sin(ang), hx = abs(dw * ca) / 2 + abs(dh * sa) / 2 + 2, hy = abs(dw * sa) / 2 + abs(dh * ca) / 2 + 2;
    var buf = pic.buf, AL = pic.alpha, pw = pic.w, src = im.px, sw = im.w, sh = im.h;
    for (var y = Math.max(0, floor(cy - hy)); y < Math.min(pic.h, Math.ceil(cy + hy)); y++) {
      for (var x = Math.max(0, floor(cx - hx)); x < Math.min(pw, Math.ceil(cx + hx)); x++) {
        var dx = x + 0.5 - cx, dy = y + 0.5 - cy, lx = (dx * ca + dy * sa) / dw + 0.5, ly = (dy * ca - dx * sa) / dh + 0.5;
        if (lx < 0 || ly < 0 || lx >= 1 || ly >= 1) continue;
        var u = lx * sw - 0.5, v = ly * sh - 0.5, x0 = Math.max(0, floor(u)), y0 = Math.max(0, floor(v)), fx = Math.max(0, u - x0), fy = Math.max(0, v - y0);
        var r = 0, g = 0, b = 0, a = 0;
        for (var q = 0; q < 4; q++) {
          var qx = Math.min(sw - 1, x0 + (q & 1)), qy = Math.min(sh - 1, y0 + (q >> 1)), wt = ((q & 1) ? fx : 1 - fx) * ((q >> 1) ? fy : 1 - fy), o = (qy * sw + qx) * 4, al = src[o + 3] * wt;
          r += src[o] * al; g += src[o + 1] * al; b += src[o + 2] * al; a += al;
        }
        if (a <= 0.5) continue;
        var f = a / 255, i = (y * pw + x) * 3;
        buf[i] = trunc(buf[i] + (r / a - buf[i]) * f + 0.5); buf[i + 1] = trunc(buf[i + 1] + (g / a - buf[i + 1]) * f + 0.5); buf[i + 2] = trunc(buf[i + 2] + (b / a - buf[i + 2]) * f + 0.5);
        if (AL) AL[y * pw + x] = trunc(AL[y * pw + x] + (255 - AL[y * pw + x]) * f + 0.5);
      }
    }
  }
  var WIN_SMALL = {};
  function drawWindows(pic, cfg, k) {        // the picture windows in the still picture -> where they are (for the foil), or null
    var L = windowLayout(cfg), mask = L.length ? new Uint8Array(pic.w * pic.h) : null;
    L.forEach(function (r) {
      var im = C.IMAGES[r.id], tw = Math.max(1, Math.round(r.w * k)), th = Math.max(1, Math.round(r.h * k));
      var key = r.id + ":" + (im.v || 0) + ":" + tw + "x" + th, px = WIN_SMALL[key];
      if (!px) {
        if (Object.keys(WIN_SMALL).length > 12) WIN_SMALL = {};
        px = WIN_SMALL[key] = tw <= im.w ? boxResize(im.px, im.w, im.h, tw, th) : growResize(im.px, im.w, im.h, tw, th);
      }
      blitRGBA(pic, px, tw, th, Math.round((r.x - r.w / 2) * k), Math.round((r.y - r.h / 2) * k), mask);
    });
    return mask;
  }
  function boxResize(src, sw, sh, tw, th) {   // makes a picture smaller by averaging (see-through pixels count less)
    var out = new Uint8Array(tw * th * 4);
    for (var ty = 0; ty < th; ty++) {
      var sy0 = floor(ty * sh / th), sy1 = Math.max(sy0 + 1, floor((ty + 1) * sh / th));
      for (var tx = 0; tx < tw; tx++) {
        var sx0 = floor(tx * sw / tw), sx1 = Math.max(sx0 + 1, floor((tx + 1) * sw / tw));
        var ra = 0, ga = 0, ba = 0, aa = 0, n = 0;
        for (var sy = sy0; sy < sy1; sy++) {
          var i = (sy * sw + sx0) * 4;
          for (var sx = sx0; sx < sx1; sx++) {
            var al = src[i + 3];
            ra += src[i] * al; ga += src[i + 1] * al; ba += src[i + 2] * al; aa += al; n++;
            i += 4;
          }
        }
        if (aa) {
          var o = (ty * tw + tx) * 4;
          out[o] = floor(ra / aa); out[o + 1] = floor(ga / aa); out[o + 2] = floor(ba / aa); out[o + 3] = floor(aa / n);
        }
      }
    }
    return out;
  }
  C.boxResize = boxResize;
  C.shrinkImage = function (w, h, px, most) {  // like load_png: big pictures are made at most `most` pixels wide/high
    if (Math.max(w, h) > most) {
      var sc = most / Math.max(w, h), tw = Math.max(1, trunc(w * sc)), th = Math.max(1, trunc(h * sc));
      return { w: tw, h: th, px: boxResize(px, w, h, tw, th) };
    }
    return { w: w, h: h, px: px };
  };

  function logoWanted(cfg) {
    var name = cfg.logo || "None";
    if (name !== "My PNG file") return C.LOGO_MAKERS.hasOwnProperty(name);
    if (!cfg.logo_file) return false;
    if (!C.IMAGES[cfg.logo_file]) { C.LOGO_ERROR[0] = "the logo picture is missing - please choose it again"; return false; }
    return true;
  }

  // ================================================================== the name tag
  // A phone picture (much taller than wide) keeps the tag and the card clear of the phone's clock bar at the top and
  // its dock and search bar at the bottom, where the home screen would cover them.
  function isTall(cfg) { return cfg.phone_safe && cfg.h >= 1.6 * cfg.w; }
  function tagBoxes(cfg, cells, wc, hc, hasLogo, cell) {
    var w = cfg.w, h = cfg.h, padx = 3.2 * cell, pady = 2.4 * cell, lg = 11.9 * cell, th = hc * cell + 2 * pady, tw;
    if (hasLogo) th = Math.max(th, lg + 2.6 * cell);
    var gap = 2.2 * cell, lpad = (th - lg) / 2.0, textw = wc * cell;
    if (hasLogo && wc > 0) tw = lpad + lg + gap + textw + padx;
    else if (hasLogo) tw = th;
    else tw = textw + 2 * padx;
    var pos = cfg.tag_pos || "Bottom right", tall = isTall(cfg), mx = 0.035 * w, my = tall ? 0.06 * h : 0.045 * h, bottom = tall ? 0.175 * h : 0.075 * h;
    var x0 = pos.indexOf("right") >= 0 ? w - mx - tw : pos.indexOf("left") >= 0 ? mx : (w - tw) / 2.0;
    var y0 = pos.indexOf("Bottom") >= 0 ? h - bottom - th : pos.indexOf("Top") >= 0 ? my : (h - th) / 2.0;
    if (cfg.tag_y) y0 = Math.max(0.0, Math.min(h - th, y0 + cfg.tag_y * h));   // moved up or down by hand
    if (cfg.tag_x) x0 = Math.max(0.0, Math.min(w - tw, x0 + cfg.tag_x * w));   // ... and left or right
    var L = { x0: x0, y0: y0, x1: x0 + tw, y1: y0 + th, cell: cell, cells: cells, logo: null, text_x: x0 + padx, text_y: y0 + (th - hc * cell) / 2.0 };
    if (hasLogo) {
      var lx;
      if (wc <= 0) lx = x0 + lpad;
      else if (cfg.logo_side === "Right") lx = x0 + padx + textw + gap;
      else { lx = x0 + lpad; L.text_x = lx + lg + gap; }
      L.logo = [lx, y0 + lpad, lg];
    }
    return L;
  }
  function tagLayout(cfg) {
    if (cfg.frame && cfg.frame.indexOf("Trading card") === 0) return null;   // (the name is on the card's name plate)
    var text = (cfg.tag || "").trim(), tc = text ? textCells(text) : [[], 0, 0], hasLogo = logoWanted(cfg);
    if (tc[1] <= 0 && !hasLogo) return null;
    var cell = Math.max(2.0, 4.0 * (cfg.tag_size === undefined ? 1.0 : cfg.tag_size) * Math.min(cfg.w / 1920.0, cfg.h / 1080.0)), L;
    for (var n = 0; n < 40; n++) {
      L = tagBoxes(cfg, tc[0], tc[1], tc[2], hasLogo, cell);
      if (L.x1 - L.x0 <= 0.92 * cfg.w || cell <= 1.0) break;
      cell *= 0.9;
    }
    return L;
  }
  var PIXEL = [function (x, y) {
    var rr = 0.1, qx = abs(x) - (0.5 - rr), qy = abs(y) - (0.5 - rr);
    return hyp(Math.max(qx, 0.0), Math.max(qy, 0.0)) + Math.min(Math.max(qx, qy), 0.0) - rr;
  }, [0.0, 0.0, 0.75]];
  function drawTag(pic, cfg, k) {
    var L = tagLayout(cfg);
    if (!L) return;
    pic.track = false;
    var x0 = L.x0 * k, y0 = L.y0 * k, x1 = L.x1 * k, y1 = L.y1 * k, cell = L.cell * k, hh = (y1 - y0) / 2.0, yc = (y1 + y0) / 2.0;
    var pill = capsule(x0 + hh, yc, Math.max(x1 - hh, x0 + hh + 0.5), yc, hh);
    var border = (cfg.acc.filter(function (c) { return Math.min(c[0], c[1], c[2]) < 225; })[0]) || [255, 160, 200];
    pic.draw(pill, [110, 50, 90], 0.18, 0, 0, 1.0, 1.0, 0.0, 0.0, 3 * k, 6 * k);
    var tfx = cfg.tag_fx && cfg.tag_fx !== "None" ? cfg.tag_fx : "";
    if (tfx === "Neon glow") {
      pic.draw(pill, border, 0.12, 0, 0, 1.0, 1.0, 0.0, 0.5 * cell + 12 * k);
      pic.draw(pill, border, 0.24, 0, 0, 1.0, 1.0, 0.0, 0.5 * cell + 5 * k);
    }
    pic.draw(pill, tfx ? fxFill(tfx, border, (x0 + x1) / 2, yc, (x1 - x0) / 2, 0.1) : border, 1.0, 0, 0, 1.0, 1.0, 0.0, 0.5 * cell);
    pic.draw(pill, WHITE, 0.97, 0, 0, 1.0, 1.0, 0.0);
    var colours = [INK, [255, 100, 150], [255, 190, 60]];
    L.cells.forEach(function (q) {
      pic.draw(PIXEL, colours[q[2]], 1.0, (L.text_x + (q[0] + 0.5) * L.cell) * k, (L.text_y + (q[1] + 0.5) * L.cell) * k, cell, 1.0, 0.0);
    });
    if (L.logo) {
      try { drawLogo(pic, cfg, k, L.logo); } catch (e) { C.LOGO_ERROR[0] = "the logo picture could not be used"; }
    }
  }
  var LOGO_SMALL = {};
  function drawPngLogo(pic, id, x0, y0, size) {
    var im = C.IMAGES[id], sw = im.w, sh = im.h, src = im.px;
    var sc = Math.min(size / sw, size / sh), tw = Math.max(1, trunc(sw * sc + 0.5)), th = Math.max(1, trunc(sh * sc + 0.5));
    var key = id + ":" + tw + "x" + th, small = LOGO_SMALL[key];
    if (!small) small = LOGO_SMALL[key] = boxResize(src, sw, sh, tw, th);
    var ox = trunc(C.pyRound(x0 + (size - tw) / 2.0)), oy = trunc(C.pyRound(y0 + (size - th) / 2.0));
    var buf = pic.buf, pw = pic.w, ph = pic.h, AL = pic.alpha;
    for (var ty = 0; ty < th; ty++) {
      var y = oy + ty;
      if (y < 0 || y >= ph) continue;
      for (var tx = 0; tx < tw; tx++) {
        var x = ox + tx, o = (ty * tw + tx) * 4;
        if (x < 0 || x >= pw || small[o + 3] === 0) continue;
        var al = small[o + 3] / 255.0, i = (y * pw + x) * 3;
        buf[i] = trunc(buf[i] + (small[o] - buf[i]) * al + 0.5);
        buf[i + 1] = trunc(buf[i + 1] + (small[o + 1] - buf[i + 1]) * al + 0.5);
        buf[i + 2] = trunc(buf[i + 2] + (small[o + 2] - buf[i + 2]) * al + 0.5);
        if (AL) AL[y * pw + x] = trunc(AL[y * pw + x] + (255 - AL[y * pw + x]) * al + 0.5);
      }
    }
  }
  function drawLogo(pic, cfg, k, box) {
    var lx = box[0], ly = box[1], ls = box[2];
    if (cfg.logo === "My PNG file") { drawPngLogo(pic, cfg.logo_file, lx * k, ly * k, ls * k); return; }
    var rng = new PyRandom(4242);
    rng.faces = cfg.faces;
    var parts = C.LOGO_MAKERS[cfg.logo](rng, cfg.acc);
    drawStickerPro(pic, parts, (lx + ls / 2.0) * k, (ly + ls / 2.0) * k, ls * 0.35 * k, 0.0, Math.max(1.0, 0.05 * ls * k), k, 0.0, 0.0, WHITE);
  }

  // ================================================================== where the stickers go
  function zoneRects(cfg) {
    var w = cfg.w, h = cfg.h, out = [];
    (cfg.zones || []).forEach(function (name) {
      var b = ZONE_BOX[name];
      if (b) out.push([b[0] * w, b[1] * h, b[2] * w, b[3] * h]);
    });
    var L = tagLayout(cfg), pad;
    if (L) { pad = 0.02 * Math.min(w, h); out.push([L.x0 - pad, L.y0 - pad, L.x1 + pad, L.y1 + pad]); }
    var cl = cardLayout(cfg);
    if (cl) { pad = 0.02 * Math.min(w, h); out.push([cl.rect[0] - pad, cl.rect[1] - pad, cl.rect[2] + pad, cl.rect[3] + pad]); }
    return out;
  }
  function windowKeepOut(cfg) {               // no stickers over the picture windows: their own outlines (not their boxes),
    var out = [], w = cfg.w, h = cfg.h;       // so the stickers come close all round a heart, a star or a cloud
    if (!cfg.win_calm) return out;
    windowLayout(cfg).forEach(function (r) {
      var im = C.IMAGES[r.id];
      if (!im || !im.px) return;
      var G = 48, ny = Math.max(1, Math.round(G * r.h / r.w)), cw = r.w / G, ch = r.h / ny, x0 = r.x - r.w / 2, y0 = r.y - r.h / 2;
      var solid = new Uint8Array(G * ny), edge = [], gx, gy;
      for (gy = 0; gy < ny; gy++) for (gx = 0; gx < G; gx++) {   // a cell is solid if any of its 4 samples is (the edge, not the soft shadow)
        var hit = 0;
        for (var q = 0; q < 4 && !hit; q++) {
          var px = Math.min(im.w - 1, Math.floor((gx + 0.25 + 0.5 * (q & 1)) / G * im.w)), py = Math.min(im.h - 1, Math.floor((gy + 0.25 + 0.5 * (q >> 1)) / ny * im.h));
          if (im.px[4 * (py * im.w + px) + 3] > 100) hit = 1;
        }
        solid[gy * G + gx] = hit;
      }
      for (gy = 0; gy < ny; gy++) for (gx = 0; gx < G; gx++) {
        if (!solid[gy * G + gx]) continue;
        if (gx === 0 || gy === 0 || gx === G - 1 || gy === ny - 1 || !solid[gy * G + gx - 1] || !solid[gy * G + gx + 1] || !solid[(gy - 1) * G + gx] || !solid[(gy + 1) * G + gx])
          edge.push([x0 + (gx + 0.5) * cw, y0 + (gy + 0.5) * ch]);
      }
      out.push({ x0: x0, y0: y0, x1: x0 + r.w, y1: y0 + r.h, G: G, ny: ny, cw: cw, ch: ch, solid: solid, edge: edge,
                 pad: 0.008 * Math.min(w, h) + 0.75 * Math.max(cw, ch) + (r.bob || 0) });
    });
    return out;
  }
  function makeJobs(cfg) {                    // where every sticker goes (same number = same layout)
    var w = cfg.w, h = cfg.h, seed = cfg.seed, base = Math.min(w / 1920.0, h / 1080.0);
    var area = w * h / (1920.0 * 1080.0) / (base * base), scale = base * cfg.size, rects = zoneRects(cfg), keep = windowKeepOut(cfg);
    var rp = new PyRandom(seed * 7 + 2), placed = [], jobs = [];
    function free(x, y, r, gap) {
      for (var i = 0; i < rects.length; i++) {
        var q = rects[i], dx = Math.max(q[0] - x, 0.0, x - q[2]), dy = Math.max(q[1] - y, 0.0, y - q[3]);
        if (dx * dx + dy * dy < r * r) return false;
      }
      for (i = 0; i < keep.length; i++) {     // (a window: inside its outline, or too close to it)
        var K = keep[i], R = r + K.pad, ex = Math.max(K.x0 - x, 0.0, x - K.x1), ey = Math.max(K.y0 - y, 0.0, y - K.y1);
        if (ex * ex + ey * ey >= R * R) continue;
        var cx = Math.floor((x - K.x0) / K.cw), cy = Math.floor((y - K.y0) / K.ch);
        if (cx >= 0 && cy >= 0 && cx < K.G && cy < K.ny && K.solid[cy * K.G + cx]) return false;
        for (var e = 0; e < K.edge.length; e++) {
          var ed = K.edge[e], ddx = x - ed[0], ddy = y - ed[1];
          if (ddx * ddx + ddy * ddy < R * R) return false;
        }
      }
      for (i = 0; i < placed.length; i++) {
        var p = placed[i];
        if (!(hyp(x - p[0], y - p[1]) >= r + p[2] + gap)) return false;
      }
      return true;
    }
    var huge = [];                            // big stickers (if wanted) find their spots first, with their own dice; the others
    if (cfg.huge > 0 && cfg.bigs.length) {    // fill in around them. They are drawn last. With none, nothing changes.
      var rh = new PyRandom(seed * 7 + 5), nh = trunc(4 * cfg.huge * area + 0.5);
      for (var a = 0; a < nh * 60 && huge.length < nh; a++) {
        var hs = rh.uniform(125, 185) * scale, hx = rh.uniform(0.06, 0.94) * w, hy = rh.uniform(0.04, 0.96) * h, hr = hs * 1.3;
        if (free(hx, hy, hr, 30 * scale)) {
          placed.push([hx, hy, hr]);
          huge.push([rh.choice(cfg.bigs), hx, hy, hs, rh.uniform(-0.25, 0.25), true]);
        }
      }
    }
    var nBig = trunc(26 * cfg.big * area);
    if (cfg.mine_all && cfg.mine_share > 0 && nBig > 0) nBig = Math.max(nBig, cfg.mine.length);   // (a place for every one of your pictures)
    [[cfg.bigs, nBig, 62, 92, 26, true], [cfg.smalls, trunc(90 * cfg.tiny * area), 13, 30, 14, false]].forEach(function (g) {
      var makers = g[0], count = g[1];
      if (!makers.length) return;
      var got = 0;
      for (var n = 0; n < count * 40; n++) {
        if (got >= count) break;
        var s = rp.uniform(g[2], g[3]) * scale, x = rp.uniform(0, w), y = rp.uniform(0, h), r = s * 1.3;
        if (free(x, y, r, g[4] * scale)) {
          placed.push([x, y, r]);
          var maker = rp.choice(makers);
          jobs.push([maker, x, y, s, rp.uniform(-0.3, 0.3), g[5]]);
          got++;
        }
      }
    });
    return huge.length ? jobs.concat(huge) : jobs;
  }
  C.makeJobs = makeJobs;
  C.zoneRects = zoneRects;
  C.tagLayout = tagLayout;

  // ================================================================== background: the gradient and the waves
  // The gradient goes through all your colours (3, or more: a pride flag's); with stripes on, every wave is one of the
  // colours in turn, like the flag's stripes
  function gradAt(c, t) {
    if (c.length === 3) return C.lerp3(c[0], c[1], c[2], t);
    t = t < 0 ? 0.0 : t > 1 ? 1.0 : t;
    var s = t * (c.length - 1), i = Math.min(c.length - 2, Math.floor(s));
    return C.mix(c[i], c[i + 1], s - i);
  }
  C.gradAt = gradAt;
  function midColour(cfg) { return cfg.colours[Math.floor(cfg.colours.length / 2)]; }
  function waveSetup(cfg, ph) {               // the rows of the gradient, and the colour rows of every wave (+ its light edge)
    var c = cfg.colours, G = [], y, i;
    for (y = 0; y < ph; y++) G.push(gradAt(c, y / Math.max(1, ph - 1)));
    var lum = c.reduce(function (s, x) { return s + luma(x); }, 0) / c.length, foam = 0.16 + 0.40 * Math.max(0.0, Math.min(1.0, (lum - 60) / 110.0));
    var fc = cfg.foam, tabs = [new Uint8Array(256), new Uint8Array(256), new Uint8Array(256)];
    for (var ch = 0; ch < 3; ch++) for (var v = 0; v < 256; v++) tabs[ch][v] = fc ? trunc(v + (fc[ch] - v) * 0.8 + 0.5) : trunc(v + (255 - v) * foam + 0.5);
    var waves = [], n = cfg.waves, w = cfg.w, h = cfg.h;
    for (i = 0; i < n; i++) {
      var r = new PyRandom(cfg.seed * 131 + i);
      var y0 = h * (0.04 + 0.96 * i / n), amp = r.uniform(14, 30) * h / 1080 * cfg.wave_size;
      var wl = r.uniform(300, 600) * w / 1920, phs = r.uniform(0, 6.3);
      var flat = cfg.stripes ? c[Math.min(c.length - 1, Math.floor(i * c.length / n))] : gradAt(c, 0.04 + 0.96 * (i + 0.5) / n);
      var cols = [new Uint8Array(ph), new Uint8Array(ph), new Uint8Array(ph)];
      if (cfg.smooth > 0) {
        var tint = i % 2 ? WHITE : [50, 30, 70];
        for (y = 0; y < ph; y++) { var m = mix(flat, mix(G[y], tint, 0.07), cfg.smooth); cols[0][y] = m[0]; cols[1][y] = m[1]; cols[2][y] = m[2]; }
      } else for (ch = 0; ch < 3; ch++) cols[ch].fill(flat[ch]);
      if (cfg.wave_shade > 0) {               // light and shade: every wave light at its crest and deeper toward the next one
        var sh = cfg.wave_shade, ytop = y0 - amp, ynext = i + 1 < n ? h * (0.04 + 0.96 * (i + 1) / n) + amp : h, deep = [70, 40, 96];
        for (y = 0; y < ph; y++) {
          var tt = Math.max(0, Math.min(1, ((y + 0.5) * h / ph - ytop) / Math.max(1, ynext - ytop)));
          var cc = mix(mix([cols[0][y], cols[1][y], cols[2][y]], WHITE, 0.55 * sh * (1 - tt) * (1 - tt)), deep, 0.38 * sh * Math.pow(tt, 1.4));
          cols[0][y] = cc[0]; cols[1][y] = cc[1]; cols[2][y] = cc[2];
        }
      }
      var light = cfg.edge ? edgeLight(cfg.edge, cols, tabs, i, n, y0, amp, ph, h) :
        [0, 1, 2].map(function (ch) { var t = tabs[ch], a = new Uint8Array(ph); for (var y = 0; y < ph; y++) a[y] = t[cols[ch][y]]; return a; });
      waves.push({ y0: y0, amp: amp, wl: wl, phs: phs, cols: cols, light: light });
    }
    return { G: G, waves: waves };
  }
  C.waveSetup = waveSetup;
  function background(pic, cfg, k) {
    var pw = pic.w, ph = pic.h, buf = pic.buf, ws = waveSetup(cfg, ph), h = cfg.h;
    for (var y = 0; y < ph; y++) {
      var c = ws.G[y];
      for (var x = 0, i = y * pw * 3; x < pw; x++, i += 3) { buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; }
    }
    var dr = edgeDrop(cfg), lines = dr > 0 ? edgeStrokes(cfg) : [];
    ws.waves.forEach(function (wv) {
      if (dr > 0) pic.waveFill(wv.y0 * k, wv.amp * k, wv.wl * k, wv.phs, wv.light);
      pic.waveFill((wv.y0 + dr) * k, wv.amp * k, wv.wl * k, wv.phs, wv.cols);
      if (lines.length) edgeLines(pic, wv, k, dr, lines);
    });
  }
  function edgeDrop(cfg) { return 3.5 * cfg.h / 1080 * (cfg.edge_w === undefined ? 1 : cfg.edge_w); }   // the edge's thickness
  var edgeG = null;
  function edgeCanvas(w, h) {                 // a small canvas for drawing the lines (in the worker too)
    if (!edgeG) {
      var cv = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(w, h) : typeof document !== "undefined" ? document.createElement("canvas") : null;
      edgeG = cv && cv.getContext("2d", { willReadFrequently: true });
      if (!edgeG) { edgeG = false; return null; }
    }
    if (edgeG === false) return null;
    if (edgeG.canvas.width !== w || edgeG.canvas.height !== h) { edgeG.canvas.width = w; edgeG.canvas.height = h; }
    return edgeG;
  }
  function edgeLines(pic, wv, k, dr, lines) {
    // the glow and the shine along one wave, drawn by a canvas like the live wallpaper draws them: the lines in the
    // edge's colour make one mask (their alpha), the white ones another, and each mask mixes its colour in
    var w = pic.w, h = pic.h, buf = pic.buf, amp = wv.amp * k, wl = wv.wl * k, phs = wv.phs, TAU = 2 * Math.PI, lo = 0, hi = 0, wide = 0;
    lines.forEach(function (q) { lo = Math.min(lo, q[0]); hi = Math.max(hi, q[0]); wide = Math.max(wide, q[1] * dr * k); });
    var top = Math.max(0, Math.floor((wv.y0 + dr * (0.5 + lo)) * k - 1.3 * amp - wide / 2 - 2));
    var rows = Math.min(h, Math.ceil((wv.y0 + dr * (0.5 + hi)) * k + 1.3 * amp + wide / 2 + 2)) - top;
    if (rows <= 0) return;
    var g = edgeCanvas(w, rows);
    if (!g) {                                 // (no canvas here: lines measured straight down)
      lines.forEach(function (q) { edgeLine(pic, (wv.y0 + dr * (0.5 + q[0])) * k, amp, wl, phs, q[1] * dr * k / 2, q[2], q[3] ? null : wv.light); });
      return;
    }
    [0, 1].forEach(function (white) {
      var mine = lines.filter(function (q) { return (q[3] ? 1 : 0) === white; });
      if (!mine.length) return;
      g.globalAlpha = 1;
      g.clearRect(0, 0, w, rows);
      g.strokeStyle = "#ffffff"; g.lineJoin = "round"; g.lineCap = "butt";
      mine.forEach(function (q) {
        var yc = (wv.y0 + dr * (0.5 + q[0])) * k - top;
        g.beginPath();
        for (var x = -2; x <= w + 2; x += 1) {
          var y = yc + amp * Math.sin(TAU * x / wl + phs) + 0.22 * amp * Math.sin(TAU * x / (wl * 0.43) + phs * 1.7);
          if (x === -2) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.lineWidth = q[1] * dr * k; g.globalAlpha = Math.max(0, Math.min(1, q[2]));
        g.stroke();
      });
      var m = g.getImageData(0, 0, w, rows).data, cols = white ? null : wv.light;
      for (var r = 0; r < rows; r++) {
        var row = top + r;
        for (var x = 0; x < w; x++) {
          var a = m[(r * w + x) * 4 + 3];
          if (!a) continue;
          var t = a / 255, i = (row * w + x) * 3;
          for (var ch = 0; ch < 3; ch++) { var v = cols ? cols[ch][row] : 255; buf[i + ch] = trunc(buf[i + ch] + (v - buf[i + ch]) * t + 0.5); }
        }
      }
    });
  }
  function edgeLine(pic, y0, amp, wl, phase, hw, a, cols) {   // a soft line along a wave, hw half as wide; cols = every row's colour (null = white)
    var w = pic.w, h = pic.h, buf = pic.buf, k1 = 2 * Math.PI / wl, k2 = 2 * Math.PI / (wl * 0.43);
    if (hw <= 0 || a <= 0) return;
    for (var x = 0; x < w; x++) {
      var xx = x + 0.5, yy = y0 + amp * Math.sin(k1 * xx + phase) + 0.22 * amp * Math.sin(k2 * xx + phase * 1.7);
      var sl = amp * k1 * Math.cos(k1 * xx + phase) + 0.22 * amp * k2 * Math.cos(k2 * xx + phase * 1.7), f = Math.sqrt(1 + sl * sl), r = hw * f + 1;
      for (var row = Math.max(0, Math.floor(yy - r)), end = Math.min(h, Math.ceil(yy + r)); row < end; row++) {
        var cov = Math.min(1, hw + 0.5 - Math.abs(row + 0.5 - yy) / f);   // (how far from the line, across it)
        if (cov <= 0) continue;
        var t = a * cov, i = (row * w + x) * 3;
        for (var ch = 0; ch < 3; ch++) { var v = cols ? cols[ch][row] : 255; buf[i + ch] = trunc(buf[i + ch] + (v - buf[i + ch]) * t + 0.5); }
      }
    }
  }

  // ================================================================== mixing whole rows / columns with a colour
  var TABS = {};
  function blendTabs(col, a) {                // lookup tables that mix every channel towards col by the amount a (in 1/200 steps)
    var q = trunc(a * 200 + 0.5), key = trunc(col[0]) + "," + trunc(col[1]) + "," + trunc(col[2]) + "," + q, t = TABS[key];
    if (!t) {
      var aa = q / 200.0, target = [trunc(col[0]), trunc(col[1]), trunc(col[2]), 255];
      t = TABS[key] = target.map(function (tc) { var tb = new Uint8Array(256); for (var v = 0; v < 256; v++) tb[v] = trunc(v + (tc - v) * aa + 0.5); return tb; });
    }
    return t;
  }
  function tintRow(pic, y, col, a, x0, x1) {
    var w = pic.w;
    x0 = Math.max(0, trunc(x0 || 0)); x1 = (x1 === undefined || x1 === null) ? w : Math.min(w, trunc(x1));
    if (a <= 0.004 || x1 <= x0) return;
    var t = blendTabs(col, a), buf = pic.buf, AL = pic.alpha, t0 = t[0], t1 = t[1], t2 = t[2];
    for (var x = x0, i = (y * w + x0) * 3; x < x1; x++, i += 3) { buf[i] = t0[buf[i]]; buf[i + 1] = t1[buf[i + 1]]; buf[i + 2] = t2[buf[i + 2]]; }
    if (AL) for (x = x0; x < x1; x++) AL[y * w + x] = t[3][AL[y * w + x]];
  }
  function tintCol(pic, x, col, a) {
    var w = pic.w, h = pic.h;
    if (a <= 0.004 || x < 0 || x >= w) return;
    var t = blendTabs(col, a), buf = pic.buf, AL = pic.alpha;
    for (var y = 0; y < h; y++) {
      var i = (y * w + x) * 3;
      buf[i] = t[0][buf[i]]; buf[i + 1] = t[1][buf[i + 1]]; buf[i + 2] = t[2][buf[i + 2]];
      if (AL) AL[y * w + x] = t[3][AL[y * w + x]];
    }
  }
  function spanBlend(pic, y, xa, xb, col, a) { // a thin vertical piece of line on one row, soft edges
    var w = pic.w, buf = pic.buf, AL = pic.alpha;
    if (xb <= 0 || xa >= w) return;
    for (var x = Math.max(0, trunc(xa)); x < Math.min(w, trunc(xb) + 1); x++) {
      var cov = Math.min(x + 1.0, xb) - Math.max(x, xa);
      if (cov <= 0) continue;
      var aa = a * cov, i = (y * w + x) * 3;
      buf[i] = trunc(buf[i] + (col[0] - buf[i]) * aa + 0.5);
      buf[i + 1] = trunc(buf[i + 1] + (col[1] - buf[i + 1]) * aa + 0.5);
      buf[i + 2] = trunc(buf[i + 2] + (col[2] - buf[i + 2]) * aa + 0.5);
      if (AL) AL[y * w + x] = trunc(AL[y * w + x] + (255 - AL[y * w + x]) * aa + 0.5);
    }
  }
  function mapRow(pic, y, tab, alphaTab, xa, xb) {  // run one lookup table over a piece of a row (all 3 channels)
    var w = pic.w, buf = pic.buf, AL = pic.alpha;
    xa = xa === undefined ? 0 : xa; xb = xb === undefined ? w : xb;
    for (var i = (y * w + xa) * 3, e = (y * w + xb) * 3; i < e; i++) buf[i] = tab[buf[i]];
    if (AL && alphaTab) for (var x = xa; x < xb; x++) AL[y * w + x] = alphaTab[AL[y * w + x]];
  }
  function towards(a, target) { var t = new Uint8Array(256); for (var v = 0; v < 256; v++) t[v] = trunc(v + (target - v) * a + 0.5); return t; }
  function darkAlpha(tab) {                  // for see-through layers: darkening by tab = black laid over with some alpha
    var t = new Uint8Array(256), m = tab[255] / 255;
    for (var v = 0; v < 256; v++) t[v] = trunc(v + (255 - v) * (1 - m) + 0.5);
    return t;
  }

  // ================================================================== look: synthwave horizon
  function horizon(pic) {
    var w = pic.w, h = pic.h, buf = pic.buf, AL = pic.alpha, sc = h / 1080.0, yh = trunc(h * 0.64), R = Math.min(0.22 * h, 0.30 * w);
    var sx = w / 2.0, sy = yh - 0.545 * R, y, i;
    pic.track = false;
    [[1.7, 0.08], [1.3, 0.10]].forEach(function (q) { pic.draw(circle(0, 0, 1.0), [255, 80, 190], q[1], sx, sy, R * q[0], 1.0, 0.0); });
    var bands = [[0.10 * R, 0.012 * R], [0.24 * R, 0.022 * R], [0.37 * R, 0.034 * R], [0.49 * R, 0.046 * R]];
    function sun(x, y) {
      var d = hyp(x, y) - R;
      for (var j = 0; j < bands.length; j++) d = Math.max(d, bands[j][1] - abs(y - bands[j][0]));
      return d;
    }
    var top = [255, 236, 110], bot = [255, 60, 150];
    pic.draw([sun, [0.0, 0.0, R]], function (x, y) { return mix(top, bot, (y + R) / (1.55 * R)); }, 1.0, sx, sy, 1.0, 1.0, 0.0);
    for (y = yh; y < h; y++) {                 // dark floor
      var t = (y - yh) / Math.max(1, h - yh), c = mix([96, 22, 128], [12, 4, 44], Math.pow(t, 0.7));
      for (i = y * w * 3; i < (y + 1) * w * 3; i += 3) { buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; }
      if (AL) AL.fill(255, y * w, (y + 1) * w);
    }
    var line = [255, 70, 205], dyMax = trunc(6 * sc);
    for (var dy = -dyMax - 1; dy < dyMax + 2; dy++) {   // glowing horizon line
      y = yh + dy;
      if (y >= 0 && y < h) tintRow(pic, y, [255, 110, 220], 0.92 * Math.pow(Math.max(0.0, 1 - abs(dy) / (6.0 * sc + 1.0)), 2));
    }
    var fl = h - yh;
    for (var n = 1; n < 15; n++) {             // lines going across
      var tt = Math.pow(n / 14.0, 2.2), yc = yh + tt * fl, th = (0.9 + 3.0 * tt) * sc;
      [[3.0, 0.16], [1.0, 0.35 + 0.55 * tt]].forEach(function (q) {
        var lo = yc - th * q[0] / 2.0, hi = yc + th * q[0] / 2.0;
        for (var y = Math.max(yh + 1, trunc(lo)); y < Math.min(h, trunc(hi) + 1); y++) {
          var cov = Math.min(y + 1.0, hi) - Math.max(y, lo);
          if (cov > 0) tintRow(pic, y, line, q[1] * Math.min(1.0, cov));
        }
      });
    }
    var sp = 0.06 * w;
    for (y = yh + 1; y < h; y++) {             // lines running to the horizon
      var t2 = (y + 0.5 - yh) / fl, step = sp * t2;
      var j0 = Math.max(-40, trunc(Math.floor((-3 - sx) / step))), j1 = Math.min(40, trunc(Math.ceil((w + 3 - sx) / step)));
      var th2 = (0.8 + 2.4 * t2) * sc, a = 0.15 + 0.7 * t2;
      for (var j = j0; j < j1 + 1; j++) {
        var x = sx + j * step;
        spanBlend(pic, y, x - th2 * 1.5, x + th2 * 1.5, line, a * 0.18);
        spanBlend(pic, y, x - th2 / 2.0, x + th2 / 2.0, line, a);
      }
    }
  }

  // ================================================================== look: chrome stickers and glitter
  var CSTOPS = [[0.0, [84, 96, 140]], [0.26, [156, 174, 212]], [0.46, [236, 243, 255]], [0.58, [255, 255, 255]], [0.78, [176, 190, 224]], [1.0, [100, 112, 156]]];
  function ramp(t) {
    for (var i = 0; i < CSTOPS.length - 1; i++) if (t <= CSTOPS[i + 1][0]) return mix(CSTOPS[i][1], CSTOPS[i + 1][1], (t - CSTOPS[i][0]) / (CSTOPS[i + 1][0] - CSTOPS[i][0]));
    return CSTOPS[CSTOPS.length - 1][1];
  }
  var CHROME = [];
  for (var ci = 0; ci < 256; ci++) CHROME.push(ramp(ci / 255.0));
  function stickerBox(pic, parts, cx, cy, s, ang, halo, k) {
    var bodies = parts.filter(function (q) { return q[3]; }).map(function (q) { return q[0]; });
    if (!bodies.length) return null;
    var ca = Math.cos(ang), sa = Math.sin(ang), b = bodyBounds(bodies);
    var ucx = (b[0] + b[1]) / 2, ucy = (b[2] + b[3]) / 2, ur = hyp(b[1] - b[0], b[3] - b[2]) / 2;
    var mx = cx + (ucx * ca - ucy * sa) * s, my = cy + (ucx * sa + ucy * ca) * s, rad = ur * s + halo + 9 * k + 4;
    return [Math.max(0, trunc(mx - rad)), Math.min(pic.w, trunc(mx + rad) + 1), Math.max(0, trunc(my - rad)), Math.min(pic.h, trunc(my + rad) + 1)];
  }
  function chromeSticker(pic, box, amount, phase) { // turns the sticker body into shiny metal (faces and details stay)
    var x0 = box[0], x1 = box[1], y0 = box[2], y1 = box[3];
    if (x1 <= x0 || y1 <= y0) return;
    var w = pic.w, buf = pic.buf, own = pic.own, ix = 1.0 / (x1 - x0), iy = 1.0 / (y1 - y0), keep = 0.26, sin = Math.sin;
    for (var y = y0; y < y1; y++) {
      var t = (y - y0) * iy, base = y * w;
      for (var x = x0; x < x1; x++) {
        if (own[base + x] !== 1) continue;
        own[base + x] = 4;
        var i = (base + x) * 3, r = buf[i], g = buf[i + 1], b = buf[i + 2];
        var lum = (0.3 * r + 0.59 * g + 0.11 * b) / 255.0;
        var u = t * 1.25 + 0.12 * sin(5.0 * (x - x0) * ix + 4.0 * lum + phase) + 0.25 * lum;
        var m = 0.5 + 0.5 * sin(6.283 * u + phase);
        m = m * m * (3.0 - 2.0 * m);
        var mc = CHROME[trunc(m * 255)];
        var nr = mc[0] * (1 - keep) + r * keep, ng = mc[1] * (1 - keep) + g * keep, nb = mc[2] * (1 - keep) + b * keep;
        buf[i] = trunc(r + (nr - r) * amount + 0.5);
        buf[i + 1] = trunc(g + (ng - g) * amount + 0.5);
        buf[i + 2] = trunc(b + (nb - b) * amount + 0.5);
      }
    }
  }
  var GLITTER_COLS = [[255, 255, 255], [255, 236, 170], [255, 200, 235], [200, 240, 255]];
  function glitterSpecs(cfg, amount) {        // the dots and little stars of the glitter dust (same dice as the desktop app)
    var w = cfg.w, h = cfg.h, rg = new PyRandom(cfg.seed * 37 + 11), sc = Math.min(w / 1920.0, h / 1080.0), area = w * h / (1920.0 * 1080.0);
    var dots = [], stars = [], n;
    for (n = 0; n < trunc(900 * amount * area); n++) {
      var x = rg.uniform(0, w), y = rg.uniform(0, h), r = rg.uniform(0.9, 2.6) * sc;
      dots.push([x, y, r, rg.choice(GLITTER_COLS), rg.uniform(0.55, 0.95)]);
    }
    for (n = 0; n < trunc(36 * amount * area); n++) {
      var x2 = rg.uniform(0, w), y2 = rg.uniform(0, h), s = rg.uniform(7, 17) * sc;
      stars.push([x2, y2, s, rg.choice(GLITTER_COLS)]);
    }
    return { dots: dots, stars: stars };
  }
  var SPARK = star(0, 0, 1.0, 4, 0.26, 0.0), DOT = circle(0, 0, 1.0);
  function drawGlitterDot(pic, d, k) { pic.draw(DOT, d[3], d[4], d[0] * k, d[1] * k, Math.max(0.55, d[2] * k), 1.0, 0.0); }
  function drawGlitterStar(pic, q, k, x, y, size) {
    pic.draw(SPARK, mix(q[3], [120, 80, 150], 0.3), 0.3, x, y, size * 1.3, 1.0, 0.0);
    pic.draw(SPARK, q[3], 0.97, x, y, size, 1.0, 0.0);
  }
  function glitter(pic, cfg, k, amount) {
    var G = glitterSpecs(cfg, amount);
    pic.track = false;
    G.dots.forEach(function (d) { drawGlitterDot(pic, d, k); });
    G.stars.forEach(function (q) { drawGlitterStar(pic, q, k, q[0] * k, q[1] * k, q[2] * k); });
  }

  // ================================================================== look: straight lines like writing paper
  var PAPER_BLUE = [110, 150, 235], PAPER_RED = [240, 100, 125];
  function paperColour(cfg) {
    var name = cfg.paper_col || "Auto";
    if (name === "Notebook blue") return PAPER_BLUE;
    if (name === "Pink") return [255, 120, 180];
    if (name === "White") return [255, 255, 255];
    if (name === "Dark") return [50, 30, 80];
    if (cfg.paper === "School") return PAPER_BLUE;
    var mid = midColour(cfg);
    return luma(mid) < 140 ? mix(mid, WHITE, 0.75) : mix(mid, [70, 40, 110], 0.65);
  }
  function drawPaper(pic, cfg) {
    var style = cfg.paper || "Off";
    if (C.PAPER_STYLES.indexOf(style) < 0 || style === "Off" || cfg.paper_str <= 0) return;
    var w = pic.w, h = pic.h, rel = w / cfg.w, sc = Math.min(cfg.w / 1920.0, cfg.h / 1080.0) * rel;
    var gap = Math.max(4.0 * rel, cfg.paper_gap * sc), th = Math.max(1.0, 1.8 * sc * cfg.paper_thick), a = Math.min(0.95, 1.2 * cfg.paper_str);
    var col = paperColour(cfg), y, x;
    function hline(yc, al, x0, x1, c, thick) {
      thick = thick === undefined ? th : thick;
      var lo = yc - thick / 2.0, hi = yc + thick / 2.0;
      for (var y = Math.max(0, trunc(lo)); y < Math.min(h, trunc(hi) + 1); y++) {
        var cov = Math.min(y + 1.0, hi) - Math.max(y, lo);
        if (cov > 0) tintRow(pic, y, c || col, al * Math.min(1.0, cov), x0 || 0, x1);
      }
    }
    function vline(xc, al, c, thick) {
      thick = thick === undefined ? th : thick;
      var lo = xc - thick / 2.0, hi = xc + thick / 2.0;
      for (var x = Math.max(0, trunc(lo)); x < Math.min(w, trunc(hi) + 1); x++) {
        var cov = Math.min(x + 1.0, hi) - Math.max(x, lo);
        if (cov > 0) tintCol(pic, x, c || col, al * Math.min(1.0, cov));
      }
    }
    if (style === "Lined" || style === "School") {
      for (y = gap * 1.3; y < h; y += gap) hline(y, a);
      if (style === "School") vline(0.115 * w, Math.min(0.95, a * 1.5), PAPER_RED, th * 1.3);
    } else if (style === "Handwriting") {          // solid top line, dashed middle line, solid bottom line
      var dash = 9.0 * sc, space = 7.0 * sc;
      for (y = gap * 0.9; y < h; y += 3.4 * gap) {
        hline(y, a);
        hline(y + 2 * gap, a);
        for (x = 0.0; x < w; x += dash + space) hline(y + gap, a * 0.85, x, x + dash);
      }
    } else if (style === "Grid") {
      for (y = (h % gap) / 2.0; y < h; y += gap) hline(y, a * 0.85);
      for (x = (w % gap) / 2.0; x < w; x += gap) vline(x, a * 0.85);
    } else if (style === "Dots") {
      var r = Math.max(1.2, 2.6 * sc * cfg.paper_thick);
      pic.track = false;
      for (y = (h % gap) / 2.0; y < h; y += gap) for (x = (w % gap) / 2.0; x < w; x += gap) pic.draw(DOT, col, Math.min(0.95, a * 1.1), x, y, r, 1.0, 0.0);
    }
  }

  // ================================================================== looks on top of the finished picture
  function glitchBands(pic, amount, seed) {   // a few horizontal strips that jumped sideways, some with a colour tint
    var w = pic.w, h = pic.h, buf = pic.buf, rg = new PyRandom(seed * 29 + 7);
    for (var n = 0; n < 2 + trunc(6 * amount); n++) {
      var y0 = trunc(rg.uniform(0.04, 0.95) * h), hh = Math.max(1, trunc(rg.uniform(0.004, 0.03) * h));
      var dx = trunc(rg.uniform(-0.06, 0.06) * w * (0.4 + amount)), tint = rg.choice([[255, 0, 140], [0, 255, 255], null]);
      var tabs = tint ? [0, 1, 2].map(function (ch) { return towards(0.28, tint[ch]); }) : null;
      var s = (((dx % w) + w) % w) * 3;
      for (var y = y0; y < Math.min(h, y0 + hh); y++) {
        var a = y * w * 3, row = buf.slice(a, a + w * 3);
        if (s) { var rot = new Uint8Array(w * 3); rot.set(row.subarray(w * 3 - s), 0); rot.set(row.subarray(0, w * 3 - s), s); row = rot; }
        if (tabs) for (var i = 0; i < w * 3; i++) row[i] = tabs[i % 3][row[i]];
        buf.set(row, a);
      }
    }
  }
  function rgbSplit(pic, amount) {            // red slides to the right, blue to the left - like an old screen
    var w = pic.w, h = pic.h, buf = pic.buf, n = Math.max(1, trunc(C.pyRound((1.0 + 4.0 * amount) * w / 1920.0)));
    var row = new Uint8Array(w);
    for (var y = 0; y < h; y++) {
      var b = y * w * 3, x;
      for (x = 0; x < w; x++) row[x] = buf[b + x * 3];
      for (x = 0; x < w; x++) buf[b + x * 3] = x < n ? row[0] : row[x - n];
      for (x = 0; x < w; x++) row[x] = buf[b + x * 3 + 2];
      for (x = 0; x < w; x++) buf[b + x * 3 + 2] = x < w - n ? row[x + n] : row[w - 1];
    }
  }
  function scanlines(pic, amount) {
    var h = pic.h, period = Math.max(2, trunc(C.pyRound(h / 270.0))), a = 0.38 * amount;
    var t1 = new Uint8Array(256), t2 = new Uint8Array(256);
    for (var v = 0; v < 256; v++) { t1[v] = trunc(v * (1 - a) + 0.5); t2[v] = trunc(v * (1 - a * 0.45) + 0.5); }
    var a1 = darkAlpha(t1), a2 = darkAlpha(t2);
    for (var y = 0; y < h; y++) {
      var m = y % period;
      if (m === 0) mapRow(pic, y, t1, a1);
      else if (m === 1 && period >= 3) mapRow(pic, y, t2, a2);
    }
  }
  function blendConst(pic, ov, a) {           // mix the picture with another one by one fixed amount
    a = Math.max(0.0, Math.min(1.0, a));
    var t1 = new Uint8Array(256), t2 = new Uint8Array(256), buf = pic.buf, AL = pic.alpha;
    for (var v = 0; v < 256; v++) { t1[v] = trunc(v * (1 - a)); t2[v] = trunc(v * a + 0.5); }
    for (var i = 0; i < buf.length; i++) buf[i] = t1[buf[i]] + t2[ov[i]];
    if (AL) for (i = 0; i < AL.length; i++) AL[i] = t1[AL[i]] + t2[255];
  }
  function filmGrain(pic, amount, seed) {
    var n = pic.w * pic.h, nz = new PyRandom(seed * 3 + 1).bytes(n), ov = new Uint8Array(3 * n);
    for (var i = 0; i < n; i++) ov[3 * i] = ov[3 * i + 1] = ov[3 * i + 2] = nz[i];
    blendConst(pic, ov, 0.2 * amount);
  }
  function vignette(pic, amount) {            // dark corners
    var w = pic.w, h = pic.h, buf = pic.buf, AL = pic.alpha, a = 0.36 * amount, cache = {};
    function table(g) {
      var q = trunc(g * 128 + 0.5);
      if (!cache[q]) { var t = new Uint8Array(256); for (var v = 0; v < 256; v++) t[v] = trunc(v * q / 128.0 + 0.5); cache[q] = [t, darkAlpha(t)]; }
      return cache[q];
    }
    function gain(u) { return 1.0 - a * Math.pow(abs(u), 2.3); }
    for (var y = 0; y < h; y++) { var g = gain((y + 0.5) / h * 2 - 1); if (g < 0.995) { var t = table(g); mapRow(pic, y, t[0], t[1]); } }
    for (var x = 0; x < w; x++) {
      var g2 = gain((x + 0.5) / w * 2 - 1);
      if (g2 < 0.995) {
        var tt = table(g2);
        for (y = 0; y < h; y++) {
          var i = (y * w + x) * 3;
          buf[i] = tt[0][buf[i]]; buf[i + 1] = tt[0][buf[i + 1]]; buf[i + 2] = tt[0][buf[i + 2]];
          if (AL) AL[y * w + x] = tt[1][AL[y * w + x]];
        }
      }
    }
  }

  // ================================================================== sheen (cute_wallpaper_pro.py)
  function holographic(pic, amount, mask) {   // rainbow foil: soft diagonal stripes of every colour over the whole picture
                                              // (mask: only where a sticker is)
    var w = pic.w, h = pic.h;
    [[0.24, 0.55, 0.32, 0.55], [0.075, -0.9, 0.10, 0.45]].forEach(function (q) {
      var P = Math.max(8, trunc(q[0] * w)), tbl = new Uint8Array(P * 3), ov = new Uint8Array(w * h * 3);
      for (var i = 0; i < P; i++) {
        var c = C.hsvToRgb(i / P, q[3], 1.0);
        tbl[3 * i] = trunc(c[0] * 255); tbl[3 * i + 1] = trunc(c[1] * 255); tbl[3 * i + 2] = trunc(c[2] * 255);
      }
      for (var y = 0; y < h; y++) {
        var off = trunc(y * q[1]) % P;
        if (off < 0) off += P;
        for (var x = 0, o = y * w * 3, p = off; x < w; x++, o += 3) {
          ov[o] = tbl[3 * p]; ov[o + 1] = tbl[3 * p + 1]; ov[o + 2] = tbl[3 * p + 2];
          if (++p === P) p = 0;
        }
      }
      if (mask) blendMasked(pic, ov, q[2] * amount, mask); else blendConst(pic, ov, q[2] * amount);
    });
  }
  function blendMasked(pic, ov, a, mask) {    // like blendConst, only where mask is not 0
    a = Math.max(0.0, Math.min(1.0, a));
    var buf = pic.buf, n = pic.w * pic.h;
    for (var p = 0; p < n; p++) {
      if (!mask[p]) continue;
      for (var i = 3 * p, e = i + 3; i < e; i++) buf[i] = trunc(buf[i] * (1 - a)) + trunc(ov[i] * a + 0.5);
    }
  }
  function shiny(pic, amount) {               // glossy light: a soft glow from the top and two light streaks
    var w = pic.w, h = pic.h, y;
    for (y = 0; y < trunc(h * 0.5); y++) {
      var a = 0.16 * amount * Math.pow(1 - y / (h * 0.5), 1.5);
      if (a > 0.004) { var t = towards(a, 255); mapRow(pic, y, t, t); }
    }
    var steps = 9;
    [[0.30, 0.09, 0.26, 0.55], [0.47, 0.012, 0.30, 0.55], [0.52, 0.006, 0.22, 0.55]].forEach(function (q) {
      var tabs = [], j;
      if (q[1] > 0.02) for (j = 0; j < steps; j++) tabs.push(towards(q[2] * amount / steps, 255));
      else for (j = 0; j < 3; j++) tabs.push(towards(q[2] * amount / 3, 255));
      for (var y = 0; y < h; y++) {
        var cx = (q[0] + q[3] * (1 - y / h) * h / w) * w;
        for (j = 0; j < tabs.length; j++) {
          var hw = q[1] * w * (1 - j / tabs.length), xa = Math.max(0, trunc(cx - hw)), xb = Math.min(w, trunc(cx + hw));
          if (xb > xa) mapRow(pic, y, tabs[j], tabs[j], xa, xb);
        }
      }
    });
  }
  function glintSpecs(cfg) {                  // tiny four-pointed sparkles dotted over the picture
    var amount = Math.max(cfg.shine, 0.6 * cfg.holo), out = [];
    if (amount <= 0) return out;
    var w = cfg.w, h = cfg.h, rg = new PyRandom(cfg.seed * 17 + 5), scale = Math.min(w / 1920.0, h / 1080.0);
    for (var n = 0; n < trunc(34 * amount * w * h / (1920.0 * 1080.0)); n++) {
      var x = rg.uniform(0, w), y = rg.uniform(0, h), s = rg.uniform(7, 17) * scale, col;
      if (cfg.holo > 0.01) { var c = C.hsvToRgb(rg.random(), 0.3, 1.0); col = [trunc(c[0] * 255), trunc(c[1] * 255), trunc(c[2] * 255)]; }
      else col = WHITE;
      out.push([x, y, s, col]);
    }
    return out;
  }
  function drawGlint(pic, g, x, y, size) {
    pic.draw(SPARK, mix(g[3], [120, 80, 150], 0.25), 0.35, x, y, size * 1.35, 1.0, 0.0);
    pic.draw(SPARK, g[3], 0.97, x, y, size, 1.0, 0.0);
  }
  function glints(pic, cfg, k) {
    pic.track = false;
    glintSpecs(cfg).forEach(function (g) { drawGlint(pic, g, g[0] * k, g[1] * k, g[2] * k); });
  }

  // ================================================================== drawing one sticker (with glass, neon rims and a glint)
  function bodyBounds(bodies) {
    var xs0 = Infinity, xs1 = -Infinity, ys0 = Infinity, ys1 = -Infinity;
    bodies.forEach(function (b) {
      var q = b[1];
      xs0 = Math.min(xs0, q[0] - q[2]); xs1 = Math.max(xs1, q[0] + q[2]);
      ys0 = Math.min(ys0, q[1] - q[2]); ys1 = Math.max(ys1, q[1] + q[2]);
    });
    return [xs0, xs1, ys0, ys1];
  }
  function drawStickerPro(pic, parts, cx, cy, s, ang, halo, k, glass, shine, rim, fx, ph) {
    rim = rim || WHITE;
    fx = fx && fx !== "None" ? fx : "";
    var ca = Math.cos(ang), sa = Math.sin(ang), bodies = [], i;
    for (i = 0; i < parts.length; i++) if (parts[i][3]) bodies.push(parts[i][0]);
    var box = null, bb, ucx, ucy;
    if (bodies.length) {
      var sds = bodies.map(function (b) { return b[0]; }), nb = sds.length;
      bb = bodyBounds(bodies);
      ucx = (bb[0] + bb[1]) / 2; ucy = (bb[2] + bb[3]) / 2;
      var ur = hyp(bb[1] - bb[0], bb[3] - bb[2]) / 2;
      var union = [function (x, y) { var m = sds[0](x, y); for (var j = 1; j < nb; j++) { var v = sds[j](x, y); if (v < m) m = v; } return m; }, [ucx, ucy, ur]];
      var mx = cx + (ucx * ca - ucy * sa) * s, my = cy + (ucx * sa + ucy * ca) * s, rad = ur * s + halo + 9 * k + 4;
      var x0 = Math.max(0, trunc(mx - rad)), x1 = Math.min(pic.w, trunc(mx + rad) + 1), y0 = Math.max(0, trunc(my - rad)), y1 = Math.min(pic.h, trunc(my + rad) + 1);
      if (glass > 0 && x1 > x0 && y1 > y0) {
        var W = pic.w, buf = pic.buf, raw = [], sum = 0, cnt = 0, y;
        for (y = y0; y < y1; y++) raw.push(buf.slice((y * W + x0) * 3, (y * W + x1) * 3));
        for (y = 0; y < raw.length; y += 4) {
          var r = raw[y], ssum = 0, sn = 0;
          for (var q = 1; q < r.length; q += 9) { ssum += r[q]; sn++; }
          sum += ssum / Math.max(1, sn); cnt++;
        }
        var lightness = sum / Math.max(1, cnt), dark = 1.0 - Math.min(1.0, Math.max(0.4, lightness / 130.0));
        var frost = new Uint8Array(256);
        for (var v = 0; v < 256; v++) frost[v] = trunc(v + (255 - v) * (0.34 + 0.5 * dark) * glass + 0.5);
        raw = raw.map(function (r) { var o = new Uint8Array(r.length); for (var j = 0; j < r.length; j++) o[j] = frost[r[j]]; return o; });
        box = [x0, x1, y0, y1, raw, 1.0 - dark];
        for (y = y0; y < y1; y++) pic.own.fill(0, y * W + x0, y * W + x1);
      }
      pic.cur = 0;
      if (fx === "Neon glow") {                // a fluorescent light all round it
        var nc = C.sameCol(rim, WHITE) ? NEON_RIMS[trunc((ph || 0) * NEON_RIMS.length) % NEON_RIMS.length] : rim;
        pic.draw(union, nc, 0.09, cx, cy, s, ca, sa, halo + 18 * k);
        pic.draw(union, nc, 0.16, cx, cy, s, ca, sa, halo + 10 * k);
        pic.draw(union, nc, 0.32, cx, cy, s, ca, sa, halo + 4 * k);
        pic.cur = 3;
        pic.draw(union, mix(nc, WHITE, 0.45), 0.97, cx, cy, s, ca, sa, halo);
      } else if (fx) {                         // rainbow, glossy, holographic or dichroic border
        if (C.sameCol(rim, WHITE)) pic.draw(union, [110, 50, 90], 0.16, cx, cy, s, ca, sa, halo + 3 * k, 3 * k, 6 * k);
        pic.cur = 3;
        pic.draw(union, fxFill(fx, rim, ucx, ucy, ur, ph || 0), 0.97, cx, cy, s, ca, sa, halo);
      } else if (C.sameCol(rim, WHITE)) pic.draw(union, [110, 50, 90], 0.16, cx, cy, s, ca, sa, halo + 3 * k, 3 * k, 6 * k);   // soft shadow
      else {                                                                                                      // neon glow around the border
        pic.draw(union, rim, 0.13, cx, cy, s, ca, sa, halo + 10 * k);
        pic.draw(union, rim, 0.2, cx, cy, s, ca, sa, halo + 5 * k);
      }
      if (!fx) { pic.cur = 3; pic.draw(union, rim, 0.95, cx, cy, s, ca, sa, halo); }                            // border (white, or neon)
    }
    for (i = 0; i < parts.length; i++) {
      pic.cur = parts[i][3] ? 1 : 2;
      pic.draw(parts[i][0], parts[i][1], parts[i][2], cx, cy, s, ca, sa);
    }
    if (box) {                                // glass: the background shines through the body (details stay solid)
      var bx0 = box[0], bx1 = box[1], by0 = box[2], by1 = box[3], snap = box[4], clear = box[5];
      var wb = 0.60 * glass * clear, wh = 0.20 * glass * clear, B = pic.buf, PW = pic.w, own = pic.own;
      for (var yy = by0; yy < by1; yy++) {
        var row = snap[yy - by0], base = yy * PW + bx0;
        for (var xi = 0; xi < bx1 - bx0; xi++) {
          var o = own[base + xi], a;
          if (o === 1) a = wb; else if (o === 3) a = wh; else continue;
          var ii = (base + xi) * 3, jj = xi * 3;
          B[ii] = trunc(B[ii] + (row[jj] - B[ii]) * a + 0.5);
          B[ii + 1] = trunc(B[ii + 1] + (row[jj + 1] - B[ii + 1]) * a + 0.5);
          B[ii + 2] = trunc(B[ii + 2] + (row[jj + 2] - B[ii + 2]) * a + 0.5);
        }
      }
    }
    if (shine > 0 && bodies.length) {        // a little glint on the sticker
      pic.cur = 2;
      pic.draw(star(ucx - 0.5 * (bb[1] - bb[0]) * 0.62, ucy - 0.5 * (bb[3] - bb[2]) * 0.62, 0.3 * (bb[1] - bb[0]) * (0.5 + shine * 0.5), 4, 0.26, 0.0),
               WHITE, 0.95, cx, cy, s, ca, sa);
    }
  }
  C.drawStickerPro = drawStickerPro;
  C.stickerBox = stickerBox;
  C.chromeSticker = chromeSticker;

  // ================================================================== patterns and frames (cute_wallpaper_mega.py)
  function hexRgb(s, fallback) {
    var n = parseInt(String(s || "").replace("#", ""), 16);
    return isNaN(n) ? fallback : [n >> 16 & 255, n >> 8 & 255, n & 255];
  }
  function decoColour(cfg, name, kind) {
    if (name === "My colour") return hexRgb(cfg[kind + "_rgb"], [255, 158, 207]);   // (the colour picker)
    if (DECO_RGB[name]) return DECO_RGB[name];
    var mid = midColour(cfg);
    if (kind === "pattern") return luma(mid) < 190 ? WHITE : mix(mid, [110, 60, 130], 0.4);
    var cands = cfg.acc.filter(function (c) { return Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]) > 40; });
    if (!cands.length) cands = [[255, 150, 190]];
    var best = cands[0];
    cands.forEach(function (c) { if (Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]) > Math.max(best[0], best[1], best[2]) - Math.min(best[0], best[1], best[2])) best = c; });
    return mix(best, WHITE, 0.08);
  }
  function frameThickness(cfg) { return (cfg.frame || "Off") !== "Off" ? 0.04 * Math.min(cfg.w, cfg.h) * cfg.frame_w : 0.0; }

  function drawPattern(pic, cfg) {
    var style = cfg.pattern || "Off";
    if (style === "Off" || cfg.pattern_str <= 0) return;
    var w = pic.w, h = pic.h, rel = w / cfg.w, sc = Math.min(cfg.w / 1920.0, cfg.h / 1080.0) * rel;
    var gap = Math.max(8.0 * rel, 60.0 * cfg.pattern_size * sc), a = Math.min(0.95, 0.9 * cfg.pattern_str), col = decoColour(cfg, cfg.pattern_col, "pattern");
    var y, x;
    pic.track = false;
    if (style === "Polka dots" || style === "Hearts" || style === "Stars") {
      var shape, r;
      if (style === "Polka dots") { shape = DOT; r = gap * 0.2; }
      else if (style === "Hearts") { shape = C.heart(0, 0, 1.0); r = gap * 0.27; }
      else { shape = star(0, 0, 1.0, 5, 0.5, 0.12); r = gap * 0.3; }
      var row = 0;
      for (y = gap / 2.0; y < h + gap; y += gap * 0.8, row++) {
        for (x = gap / 2.0 + (row % 2 ? gap / 2.0 : 0.0); x < w + gap; x += gap) pic.draw(shape, col, a, x, y, r, 1.0, 0.0);
      }
    } else if (style === "Stripes") {
      var period = gap * 1.1, band = gap * 0.5;
      for (y = 0; y < h; y++) for (var x0 = C.pyMod(-y, period) - period; x0 < w; x0 += period) tintRow(pic, y, col, a, x0, x0 + band);
    } else if (style === "Checkerboard") {
      for (y = 0; y < h; y++) {
        var j = trunc(C.pyFloorDiv(y, gap));
        for (x = (j % 2) * gap; x < w; x += 2 * gap) tintRow(pic, y, col, a, x, x + gap);
      }
    } else if (style === "Gingham") {
      var size = gap * 0.7;
      for (y = 0; y < h; y++) if (trunc(C.pyFloorDiv(y, size)) % 2 === 0) tintRow(pic, y, col, a * 0.7);
      for (var i = 0; i < trunc(C.pyFloorDiv(w, size)) + 1; i++) {
        if (i % 2 === 0) for (x = trunc(i * size); x < trunc((i + 1) * size); x++) tintCol(pic, x, col, a * 0.7);
      }
    }
  }
  function fillRect(pic, x0, y0, x1, y1, col) {
    x0 = Math.max(0, trunc(x0)); x1 = Math.min(pic.w, trunc(x1));
    if (x1 <= x0) return;
    var buf = pic.buf, AL = pic.alpha, w = pic.w;
    for (var y = Math.max(0, trunc(y0)); y < Math.min(pic.h, trunc(y1)); y++) {
      for (var x = x0, i = (y * w + x0) * 3; x < x1; x++, i += 3) { buf[i] = col[0]; buf[i + 1] = col[1]; buf[i + 2] = col[2]; }
      if (AL) AL.fill(255, y * w + x0, y * w + x1);
    }
  }
  function drawBand(pic, t, R, col) {         // a solid band along all four edges, rounded corners on the inside
    var w = pic.w, h = pic.h;
    t = trunc(C.pyRound(t));
    if (t <= 0) return;
    fillRect(pic, 0, 0, w, t, col);
    fillRect(pic, 0, h - t, w, h, col);
    fillRect(pic, 0, t, t, h - t, col);
    fillRect(pic, w - t, t, w, h - t, col);
    if (R > 1) {
      [[t + R, t + R, 1, 1], [w - t - R, t + R, -1, 1], [t + R, h - t - R, 1, -1], [w - t - R, h - t - R, -1, -1]].forEach(function (q) {
        var ccx = q[0], ccy = q[1], dx = q[2], dy = q[3];
        function sd(x, y) { return Math.max(R - hyp(x - ccx, y - ccy), (x - ccx) * dx, (y - ccy) * dy); }
        pic.draw([sd, [ccx - dx * R * 0.5, ccy - dy * R * 0.5, R * 1.2]], col, 1.0, 0.0, 0.0, 1.0, 1.0, 0.0);
      });
    }
  }
  function tapeShape(length, width, ang) {
    var hl = length / 2.0, hw = width / 2.0, zz = width * 0.12, n = 5, pts = [], i;
    for (i = 0; i < n + 1; i++) pts.push([-hl + (i % 2 ? zz : 0.0), -hw + width * i / n]);
    for (i = n; i > -1; i--) pts.push([hl - (i % 2 ? zz : 0.0), -hw + width * i / n]);
    var c = Math.cos(ang), s = Math.sin(ang);
    return polygon(pts.map(function (p) { return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; }), 0.0);
  }
  function drawTape(pic, x, y, length, width, ang, col, ks) {   // a strip of washi tape centred on (x, y)
    ks = ks === undefined ? 1.0 : ks;
    var shape = tapeShape(length, width, ang), light = mix(col, WHITE, 0.62), period = Math.max(6.0, width * 0.42);
    var fill = C.stripes(col, light, 0.7, 0.7, 1.0 / (period * 0.7), 2.0);
    pic.draw(shape, [110, 50, 90], 0.12, x, y, 1.0, 1.0, 0.0, 0.0, 2.0 * ks, 3.0 * ks);
    pic.draw(shape, fill, 0.9, x, y, 1.0, 1.0, 0.0);
  }
  // ---- the new frames: a band round a rounded window, drawn with shapes made from distances
  function sdBox(x, y, cx, cy, hw, hh, r) {
    var qx = abs(x - cx) - (hw - r), qy = abs(y - cy) - (hh - r);
    return hyp(Math.max(qx, 0.0), Math.max(qy, 0.0)) + Math.min(Math.max(qx, qy), 0.0) - r;
  }
  function Win(pic, l, t, r, b, rad) { return { cx: (l + pic.w - r) / 2, cy: (t + pic.h - b) / 2, hw: (pic.w - r - l) / 2, hh: (pic.h - b - t) / 2, r: rad }; }
  function whole(pic, sd) { return [sd, [pic.w / 2, pic.h / 2, hyp(pic.w, pic.h) / 2 + 4]]; }
  function bandAround(pic, W, fill, a) {     // everything outside the window W
    var w = pic.w, h = pic.h;
    pic.draw(whole(pic, function (x, y) { return Math.max(sdBox(x, y, w / 2, h / 2, w / 2 + 6, h / 2 + 6, 0), -sdBox(x, y, W.cx, W.cy, W.hw, W.hh, W.r)); }),
             fill, a === undefined ? 1.0 : a, 0, 0, 1.0, 1.0, 0.0);
  }
  function ringAround(pic, W, out, inn, fill, a) {   // a ring from inn inside the window's edge to out outside it
    pic.draw(whole(pic, function (x, y) { var d = sdBox(x, y, W.cx, W.cy, W.hw, W.hh, W.r); return Math.max(d - out, inn - d); }),
             fill, a === undefined ? 1.0 : a, 0, 0, 1.0, 1.0, 0.0);
  }
  function plateText(pic, text, x0, y0, x1, y1, col) {   // a name in the pixel font, centred in a box
    var tc = textCells(text);
    if (tc[1] <= 0) return;
    var cell = Math.min((y1 - y0) * 0.55 / tc[2], (x1 - x0) * 0.92 / tc[1]), tx = (x0 + x1) / 2 - tc[1] * cell / 2, ty = (y0 + y1) / 2 - tc[2] * cell / 2;
    tc[0].forEach(function (q) { pic.draw(PIXEL, q[2] ? [255, 150, 190] : col, 1.0, tx + (q[0] + 0.5) * cell, ty + (q[1] + 0.5) * cell, cell, 1.0, 0.0); });
  }
  function newFrame(pic, cfg, k, style, t, col) {
    var w = pic.w, h = pic.h, i, W, x, y;
    var dark = [36, 30, 48];
    if (style.indexOf("Trading card") === 0) {   // like a collectible card: a foil border, a fine line, a name plate, a tab, an emblem
      var b1 = t * 1.05, auto = cfg.frame_col === "Auto", onTop = style !== "Trading card", tall = cfg.phone_safe && h >= 1.6 * w;
      W = Win(pic, b1, b1, b1, b1, t * 0.35);
      bandAround(pic, W, sheened(cfg, w, h, function (x, y) {
        var v = 0.5 + 0.5 * Math.sin((x + y) / (0.05 * w));
        if (!auto) return mix(mix(col, [90, 70, 110], 0.18), mix(col, WHITE, 0.5), v);
        return mix(mix([190, 196, 216], [252, 252, 255], v), rgb255(C.hsvToRgb((((x - y) / (0.8 * w)) % 1 + 1) % 1, 0.25, 1)), 0.4);
      }));
      ringAround(pic, W, Math.max(1.5, t * 0.16), 0, dark);
      var tw = t * 0.9, ty0 = onTop ? h * 0.58 : b1 + 0.07 * h, ty1 = onTop ? h * 0.84 : b1 + 0.33 * h, tcx = onTop ? b1 + tw * 0.05 : w - b1 - tw * 0.05;
      pic.draw(C.rrect(tcx, (ty0 + ty1) / 2, tw / 2, (ty1 - ty0) / 2, tw * 0.15), WHITE, 1.0, 0, 0, 1.0, 1.0, 0.0, Math.max(1, t * 0.06));
      pic.draw(C.rrect(tcx, (ty0 + ty1) / 2, tw / 2, (ty1 - ty0) / 2, tw * 0.15), dark, 1.0, 0, 0, 1.0, 1.0, 0.0);
      for (i = 0; i < 3; i++) pic.draw(star(0, 0, 1.0, 5, 0.5, 0.1), WHITE, 0.9, tcx, ty0 + (ty1 - ty0) * (0.25 + 0.25 * i), tw * 0.22, 1.0, 0.0);
      var ph = t * 1.5, px0 = b1 + t * 0.6, px1 = w * 0.74, pyc = h - b1 - t * 0.1, plate;
      if (onTop) {                            // in the upper right corner (below the phone's clock bar)
        px0 = w * 0.3; px1 = w - b1 - t * 0.6; pyc = Math.max(b1 + ph * 0.5 + t * 0.15, tall ? 0.062 * h : 0);
        plate = C.polygon([[px0 + ph * 0.45, pyc - ph / 2], [px1, pyc - ph / 2], [px1, pyc + ph / 2], [px0, pyc + ph / 2]], t * 0.08);
      } else plate = C.polygon([[px0, pyc - ph / 2], [px1, pyc - ph / 2], [px1 - ph * 0.45, pyc + ph / 2], [px0, pyc + ph / 2]], t * 0.08);
      pic.draw(plate, WHITE, 1.0, 0, 0, 1.0, 1.0, 0.0, Math.max(1.5, t * 0.1));
      pic.draw(plate, dark, 1.0, 0, 0, 1.0, 1.0, 0.0);
      if (onTop) plateText(pic, (cfg.tag || "").trim(), px0 + ph * 0.6, pyc - ph / 2, px1 - t * 0.3, pyc + ph / 2, WHITE);
      else plateText(pic, (cfg.tag || "").trim(), px0 + t * 0.3, pyc - ph / 2, px1 - ph * 0.6, pyc + ph / 2, WHITE);
      var ex = onTop ? b1 + t * 1.6 : w - b1 - t * 1.6, ey = h - b1 - t * 0.3, er = t * 1.25;
      pic.draw(DOT, WHITE, 1.0, ex, ey, er + Math.max(1.5, t * 0.1), 1.0, 0.0);
      pic.draw(DOT, dark, 1.0, ex, ey, er, 1.0, 0.0);
      pic.draw(DOT, [228, 230, 240], 1.0, ex, ey, er * 0.78, 1.0, 0.0);
      pic.draw(C.heart(0, 0, 1.0), dark, 1.0, ex, ey, er * 0.36, 1.0, 0.0);
      for (i = 0; i < 4; i++) pic.draw(DOT, dark, 1.0, ex + er * 0.55 * Math.cos(i * Math.PI / 2 + 0.785), ey + er * 0.55 * Math.sin(i * Math.PI / 2 + 0.785), er * 0.1, 1.0, 0.0);
    } else if (style === "Game console") {   // a handheld game console: the picture is its screen
      var body = auto2(cfg, col, [205, 185, 245]), side = t * 1.25, top = t * 1.45, bot = Math.min(0.24 * h, t * 5.2);
      W = Win(pic, side, top, side, bot, t * 0.5);
      bandAround(pic, W, sheened(cfg, w, h, function (x, y) { return mix(mix(body, WHITE, 0.28), mix(body, [80, 60, 110], 0.14), y / h); }));
      ringAround(pic, W, t * 0.45, 0, [74, 66, 98]);
      pic.draw(DOT, [255, 90, 150], 1.0, side * 0.55, top + t * 1.1, t * 0.16, 1.0, 0.0);
      pic.draw(DOT, [255, 200, 225], 0.8, side * 0.55 - t * 0.04, top + t * 1.06, t * 0.06, 1.0, 0.0);
      var cy = h - bot * 0.5, ds = Math.min(bot * 0.34, 0.085 * w), dx = w * 0.22, pad = [74, 64, 98];
      [[1, 0], [0, 1]].forEach(function (q) {
        var sh = q[0] ? C.rrect(0, 0, ds, ds * 0.34, ds * 0.12) : C.rrect(0, 0, ds * 0.34, ds, ds * 0.12);
        pic.draw(sh, [110, 50, 90], 0.18, dx, cy, 1.0, 1.0, 0.0, 0, 0, ds * 0.12);
        pic.draw(sh, pad, 1.0, dx, cy, 1.0, 1.0, 0.0);
      });
      [[0.74, 0.28], [0.87, -0.28]].forEach(function (q) {
        var bx = w * q[0], by = cy + ds * q[1];
        pic.draw(DOT, [110, 50, 90], 0.18, bx, by + ds * 0.1, ds * 0.44, 1.0, 0.0);
        pic.draw(DOT, [200, 60, 120], 1.0, bx, by, ds * 0.42, 1.0, 0.0);
        pic.draw(DOT, [255, 120, 175], 1.0, bx - ds * 0.04, by - ds * 0.04, ds * 0.36, 1.0, 0.0);
        pic.draw(DOT, WHITE, 0.55, bx - ds * 0.14, by - ds * 0.15, ds * 0.1, 1.0, 0.0);
      });
      [0.43, 0.57].forEach(function (fx) { pic.draw(capsule(-ds * 0.32, 0, ds * 0.32, 0, ds * 0.09), pad, 1.0, w * fx, cy + ds * 0.95, 1.0, Math.cos(-0.45), Math.sin(-0.45)); });
      for (i = 0; i < 4; i++) pic.draw(capsule(-ds * 0.3, 0, ds * 0.3, 0, ds * 0.05), mix(body, [70, 50, 100], 0.45), 1.0, w * 0.86 + i * ds * 0.22, h - bot * 0.12 - ds * 0.05, 1.0, Math.cos(-1.0), Math.sin(-1.0));
    } else if (style === "Retro TV") {       // an old TV: a round-cornered screen, a speaker and two knobs below
      var tv = auto2(cfg, col, [255, 190, 210]), s2 = t * 1.5, botT = Math.min(0.2 * h, t * 3.6);
      W = Win(pic, s2, s2, s2, botT, t * 1.9);
      bandAround(pic, W, sheened(cfg, w, h, function (x, y) { return mix(mix(tv, WHITE, 0.2), mix(tv, [90, 60, 100], 0.12), 0.5 + 0.5 * Math.sin(y / (0.012 * h) + x / (0.3 * w))); }));
      for (i = 1; i <= 6; i++) ringAround(pic, W, 0, -i * t * 0.12, [20, 10, 30], 0.045);   // the screen's soft dark edge
      ringAround(pic, W, t * 0.35, 0, [62, 48, 74]);
      var ky = h - botT * 0.5, kr = Math.min(botT * 0.26, 0.07 * w);
      [0.72, 0.86].forEach(function (fx, j) {
        var kx = w * fx, a = j ? 0.9 : -0.6;
        pic.draw(DOT, [110, 50, 90], 0.2, kx, ky + kr * 0.12, kr * 1.05, 1.0, 0.0);
        pic.draw(DOT, [70, 56, 84], 1.0, kx, ky, kr, 1.0, 0.0);
        pic.draw(DOT, mix(tv, WHITE, 0.55), 1.0, kx, ky, kr * 0.8, 1.0, 0.0);
        pic.draw(capsule(0, 0, 0, -kr * 0.62, kr * 0.09), [70, 56, 84], 1.0, kx, ky, 1.0, Math.cos(a), Math.sin(a));
      });
      for (y = 0; y < 3; y++) for (x = 0; x < 9; x++) pic.draw(DOT, [70, 50, 84], 0.55, s2 + t * 0.9 + x * (w * 0.4 / 9), ky + (y - 1) * kr * 0.55, kr * 0.11, 1.0, 0.0);
    } else if (style === "Fancy gold") {     // an ornate frame: ridges in a metal, a row of pearls, ornaments in the corners
      var g1 = t * 1.35, met = METALS[cfg.frame_metal] || METALS.Gold, rainbow = cfg.frame_metal === "Rainbow";
      if (cfg.frame_metal === "My colour") {  // (the colour picker: its own dark and light ridges)
        var mc = hexRgb(cfg.frame_rgb, [201, 166, 255]);
        met = [mix(mc, [70, 40, 80], 0.32), mix(mc, WHITE, 0.6), mix(mc, [60, 30, 70], 0.55)];
      }
      W = Win(pic, g1, g1, g1, g1, t * 0.6);
      bandAround(pic, W, sheened(cfg, w, h, function (x, y) {
        var d = sdBox(x, y, W.cx, W.cy, W.hw, W.hh, W.r), rg = 0.5 + 0.5 * Math.cos(d / g1 * Math.PI * 3.2), sh = 0.5 + 0.5 * Math.sin((x - y) / (0.08 * w));
        var lo = met[0], hi = met[1];
        if (rainbow) {
          var cc = rgb255(C.hsvToRgb(((Math.atan2(y - h / 2, x - w / 2) / (2 * Math.PI)) % 1 + 1) % 1, 0.5, 1));
          lo = mix(cc, [90, 60, 110], 0.3); hi = mix(cc, WHITE, 0.45);
        }
        return mix(mix(lo, hi, rg), [255, 250, 235], 0.18 * sh);
      }));
      ringAround(pic, W, Math.max(1.5, t * 0.12), 0, met[2]);
      var pr = Math.max(1.5, t * 0.11), gap = t * 0.62, off = g1 * 0.5;
      for (x = g1 + gap; x < w - g1 - gap / 2; x += gap) { pic.draw(DOT, [255, 250, 238], 1.0, x, off, pr, 1.0, 0.0); pic.draw(DOT, [255, 250, 238], 1.0, x, h - off, pr, 1.0, 0.0); }
      for (y = g1 + gap; y < h - g1 - gap / 2; y += gap) { pic.draw(DOT, [255, 250, 238], 1.0, off, y, pr, 1.0, 0.0); pic.draw(DOT, [255, 250, 238], 1.0, w - off, y, pr, 1.0, 0.0); }
      if (cfg.frame_orn !== "Pearls only") {
        var osz = t * 0.8 * (cfg.frame_orn_size || 1), oi = Math.max(g1 * 0.5, osz * 1.3), ot = Math.max(g1 * 0.5, osz * 1.45);   // (big ones sit further in)
        var spots = [[oi, oi], [w - oi, oi], [oi, h - oi], [w - oi, h - oi]], mid = cfg.frame_orn_mid || "At the top";
        if (mid === "At the top") spots.push([w / 2, ot]);
        else if (mid === "At the bottom") spots.push([w / 2, h - ot]);
        else if (mid === "Both sides of the camera") spots.push([w / 2 - Math.max(0.12 * w, osz * 1.6), ot], [w / 2 + Math.max(0.12 * w, osz * 1.6), ot]);
        spots.forEach(function (q, j) {
          ornament(pic, cfg, k, cfg.frame_orn || "Hearts", q[0], q[1], osz * (j >= 4 ? 1.3 : 1), met, j);
        });
      }
    }
  }
  var METALS = {                             // [dark ridge, light ridge, edge line] of each metal
    "Gold": [[176, 124, 40], [255, 226, 135], [130, 86, 26]], "Silver": [[140, 148, 170], [246, 248, 255], [96, 102, 124]],
    "Rose gold": [[190, 112, 112], [255, 210, 198], [140, 72, 82]], "Pink": [[226, 118, 168], [255, 214, 232], [166, 70, 118]],
    "Lilac": [[150, 122, 212], [232, 218, 255], [100, 82, 162]], "Mint": [[92, 188, 158], [208, 250, 232], [52, 130, 110]],
    "Sky blue": [[92, 150, 220], [212, 236, 255], [52, 100, 170]], "Rainbow": [[150, 110, 190], [255, 240, 250], [120, 90, 140]]
  };
  function ornament(pic, cfg, k, kind, x, y, hs, met, j) {   // a corner ornament of the fancy frame
    var od = new PyRandom(cfg.seed * 977 + (cfg.frame_orn_seed || 0) * 7919 + j);   // (the ornaments' own dice: "Shuffle the ornaments")
    if (kind === "Shuffle (a mix)") {
      var pool = ["Hearts", "Stars", "Flowers", "Moons", "Butterflies", "Theme stickers"];
      if (cfg.mine.length) pool.push("My pictures", "My pictures");
      kind = od.choice(pool);
    }
    if (kind === "Hearts" || kind === "Stars") {   // in the frame's metal, with its sheen
      var sh = kind === "Hearts" ? C.heart(0, 0, 1.0) : star(0, 0, 1.0, 5, 0.5, 0.15), body = mix(met[1], met[0], 0.25);
      var sf = sheened(cfg, pic.w, pic.h, function () { return body; });
      pic.draw(sh, met[2], 1.0, x, y, hs * 1.18, 1.0, 0.0);
      pic.draw(sh, sf === null ? body : function (lx, ly) { return sf(x + lx * hs, y + ly * hs); }, 1.0, x, y, hs, 1.0, 0.0);
      pic.draw(DOT, [255, 250, 235], 0.8, x - hs * 0.32, y - hs * 0.3, hs * 0.16, 1.0, 0.0);
      return;
    }
    var maker = null;                         // a sticker: one kind, the theme's own, or your pictures from the Mine tab
    if (kind === "Flowers") maker = C.MAKERS.flower;
    else if (kind === "Moons") maker = C.MAKERS.moon;
    else if (kind === "Butterflies") maker = C.MAKERS.butterfly;
    else if (kind === "Theme stickers" && cfg.bigs.length) maker = od.choice(cfg.bigs);
    else if (kind === "My pictures" && cfg.mine.length) {
      var id = cfg.mine_all ? mineDeck(cfg)[j % cfg.mine.length] : cfg.frame_orn_seed ? od.choice(cfg.mine) : cfg.mine[j % cfg.mine.length];
      try { prepareImage(id); maker = mineMaker(id); } catch (e) { maker = null; }
    }
    if (!maker) { ornament(pic, cfg, k, "Hearts", x, y, hs, met, j); return; }
    var sr = new PyRandom(cfg.seed * 313 + j);
    sr.faces = cfg.faces;
    drawStickerPro(pic, maker(sr, cfg.acc), x, y, hs * 1.05, 0.0, Math.max(2.0, 0.07 * hs), k, 0.0, 0.0, WHITE, cfg.outline_fx, (j * 0.21) % 1);
  }
  // the new frames' sheen: holographic, glossy, glitter or pearl over the band's own colours
  function hash2(x, y) {
    var n = (Math.floor(x) * 374761393 + Math.floor(y) * 668265263) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  function sheened(cfg, w, h, fill) {
    var sh = cfg.frame_sheen;
    if (!sh || sh === "None") return fill;
    return function (x, y) { return sheenColour(sh, w, h, x, y, fill(x, y)); };
  }
  // a sheen over a colour c at (x, y) of a picture w x h (the new frames and the pattern)
  function sheenColour(sh, w, h, x, y, c) {
      if (sh === "Rainbow") return mix(c, rgb255(C.hsvToRgb((((x + y) / (0.7 * w)) % 1 + 1) % 1, 0.55, 1)), 0.7);
      if (sh === "Dichroic") {
        var t2 = 0.5 + 0.5 * Math.sin((x - y) / (0.12 * w) + y / (0.5 * h));
        return mix(c, t2 < 0.5 ? mix([40, 210, 255], [255, 60, 210], t2 * 2) : mix([255, 60, 210], [255, 205, 50], (t2 - 0.5) * 2), 0.62);
      }
      if (sh === "Holographic") {
        var hc = rgb255(C.hsvToRgb((((x + y) / (0.45 * w)) % 1 + 1) % 1, 0.5, 1));
        return mix(mix(c, hc, 0.55), WHITE, 0.22 * (0.5 + 0.5 * Math.sin((x - y) / (0.035 * w))));
      }
      if (sh === "Glossy") {
        var v = Math.max(0, Math.sin((x - y) / (0.055 * w)));
        return mix(mix(c, WHITE, 0.18 * (1 - y / h)), WHITE, 0.68 * Math.pow(v, 4));
      }
      if (sh === "Pearl") {
        var q = 0.5 + 0.5 * Math.sin((x + 2 * y) / (0.18 * w));
        return mix(mix(c, WHITE, 0.15), q < 0.5 ? mix([255, 190, 228], WHITE, q * 2) : mix(WHITE, [190, 222, 255], (q - 0.5) * 2), 0.5);
      }
      if (sh === "Glitter") {                  // flakes about 0.8 % of the picture's width: they show at any size
        var cell = Math.max(2, 0.008 * w), gx = Math.floor(x / cell), gy = Math.floor(y / cell), r = hash2(gx, gy);
        if (r < 0.62) return c;
        var fx = (gx + 0.25 + 0.5 * hash2(gy + 7, gx + 3)) * cell, fy = (gy + 0.25 + 0.5 * hash2(gx + 11, gy + 5)) * cell;
        var d = Math.sqrt((x - fx) * (x - fx) + (y - fy) * (y - fy)) / cell;
        if (d > 0.42) return c;
        var fl = r > 0.9 ? WHITE : rgb255(C.hsvToRgb((r * 37) % 1, 0.5, 1));
        return mix(c, fl, 0.9 * (1 - d / 0.42));
      }
      return c;
  }
  // the pattern with a sheen: drawn on its own see-through picture first, then every pixel of it gets the sheen
  function drawPatternSheen(pic, cfg) {
    var sh = cfg.pattern_sheen;
    if (!sh || sh === "None" || (cfg.pattern || "Off") === "Off") { drawPattern(pic, cfg); return; }
    var w = pic.w, h = pic.h, tmp = new C.Pic(w, h, true);
    drawPattern(tmp, cfg);
    var tb = tmp.buf, TA = tmp.alpha, buf = pic.buf, AL = pic.alpha;
    for (var y = 0, p = 0; y < h; y++) {
      for (var x = 0; x < w; x++, p++) {
        var a = TA[p];
        if (!a) continue;
        var i = 3 * p, k = 255 / a, c = sheenColour(sh, w, h, x + 0.5, y + 0.5, [Math.min(255, tb[i] * k), Math.min(255, tb[i + 1] * k), Math.min(255, tb[i + 2] * k)]), f = a / 255;
        buf[i] = trunc(buf[i] + (c[0] - buf[i]) * f + 0.5); buf[i + 1] = trunc(buf[i + 1] + (c[1] - buf[i + 1]) * f + 0.5); buf[i + 2] = trunc(buf[i + 2] + (c[2] - buf[i + 2]) * f + 0.5);
        if (AL) AL[p] = trunc(AL[p] + (255 - AL[p]) * f + 0.5);
      }
    }
  }
  function auto2(cfg, col, fallback) { return cfg.frame_col === "Auto" ? mix(col, fallback, 0.5) : col; }
  function drawFrame(pic, cfg, k) {
    var style = cfg.frame || "Off";
    if (style === "Off") return;
    if (["Trading card", "Trading card (name on top)", "Game console", "Retro TV", "Fancy gold"].indexOf(style) >= 0) {
      pic.track = false;
      newFrame(pic, cfg, k, style, frameThickness(cfg) * k, decoColour(cfg, cfg.frame_col, "frame"));
      return;
    }
    var w = pic.w, h = pic.h, t = frameThickness(cfg) * k, col = decoColour(cfg, cfg.frame_col, "frame"), light = mix(col, WHITE, 0.55);
    var i, n, x, y;
    pic.track = false;
    if (style === "Rounded card") { drawBand(pic, t * 1.2, t * 1.5, WHITE); drawBand(pic, t, t * 1.3, col); }
    else if (style === "Scalloped") {
      drawBand(pic, t, 0, col);
      var r = t * 0.8, step = r * 1.5;
      n = trunc(w / step) + 2;
      for (i = 0; i < n; i++) { x = i * w / (n - 1); pic.draw(DOT, col, 1.0, x, t, r, 1.0, 0.0); pic.draw(DOT, col, 1.0, x, h - t, r, 1.0, 0.0); }
      n = trunc(h / step) + 2;
      for (i = 0; i < n; i++) { y = i * h / (n - 1); pic.draw(DOT, col, 1.0, t, y, r, 1.0, 0.0); pic.draw(DOT, col, 1.0, w - t, y, r, 1.0, 0.0); }
    } else if (style === "Stitched") {
      drawBand(pic, t, t * 0.35, col);
      var dc = luma(col) < 215 ? WHITE : mix(col, [90, 50, 90], 0.55), th = Math.max(2, trunc(t * 0.09));
      var dash = Math.max(4, t * 0.5), gp = Math.max(3, t * 0.4), ins = t * 0.5;
      for (x = t * 1.3; x < w - t * 1.3; x += dash + gp) {
        fillRect(pic, x, ins - th / 2.0, x + dash, ins + th / 2.0, dc);
        fillRect(pic, x, h - ins - th / 2.0, x + dash, h - ins + th / 2.0, dc);
      }
      for (y = t * 1.3; y < h - t * 1.3; y += dash + gp) {
        fillRect(pic, ins - th / 2.0, y, ins + th / 2.0, y + dash, dc);
        fillRect(pic, w - ins - th / 2.0, y, w - ins + th / 2.0, y + dash, dc);
      }
    } else if (style === "Pixel") {
      var cell = Math.max(4, trunc(t / 2.0));
      for (var j = 0; j < 2; j++) {
        for (i = 0; i < floor(w / cell) + 1; i++) {
          var c1 = (i + j) % 2 === 0 ? col : light;
          fillRect(pic, i * cell, j * cell, (i + 1) * cell, (j + 1) * cell, c1);
          fillRect(pic, i * cell, h - (j + 1) * cell, (i + 1) * cell, h - j * cell, c1);
        }
        for (i = 2; i < floor(h / cell) - 1; i++) {
          var c2 = (i + j) % 2 === 0 ? col : light;
          fillRect(pic, j * cell, i * cell, (j + 1) * cell, (i + 1) * cell, c2);
          fillRect(pic, w - (j + 1) * cell, i * cell, w - j * cell, (i + 1) * cell, c2);
        }
      }
    } else if (style === "Hearts") {
      var shape = C.heart(0, 0, 1.0), sz = t * 0.8, stp = sz * 2.1;
      var put = function (x, y, i) { pic.draw(shape, WHITE, 0.9, x, y, sz * 1.22, 1.0, 0.0); pic.draw(shape, i % 2 === 0 ? col : light, 1.0, x, y, sz, 1.0, 0.0); };
      n = trunc(w / stp) + 1;
      for (i = 0; i < n; i++) { x = sz * 1.0 + i * (w - 2 * sz) / Math.max(1, n - 1); put(x, sz * 1.1, i); put(x, h - sz * 1.1, i); }
      n = trunc(h / stp) + 1;
      for (i = 1; i < n - 1; i++) { y = sz * 1.0 + i * (h - 2 * sz) / Math.max(1, n - 1); put(sz * 1.1, y, i); put(w - sz * 1.1, y, i); }
    } else if (style === "Taped corners") {
      var length = 0.2 * Math.min(w, h) * cfg.frame_w, width = length * 0.26, off = length * 0.32, P4 = Math.PI / 4;
      [[off, off, -P4], [w - off, off, P4], [off, h - off, P4], [w - off, h - off, -P4]].forEach(function (q, i) {
        drawTape(pic, q[0], q[1], length, width, q[2], i % 2 === 0 ? col : mix(col, [255, 214, 120], 0.5), k);
      });
    }
  }

  // ================================================================== the desk card
  var CELL_COLS = [null, [255, 100, 150], [255, 190, 60]], HEAD = [240, 110, 150];
  var CELL = [function (x, y) {
    var qx = abs(x) - 0.38, qy = abs(y) - 0.38;
    return hyp(Math.max(qx, 0.0), Math.max(qy, 0.0)) + Math.min(Math.max(qx, qy), 0.0) - 0.12;
  }, [0.0, 0.0, 0.75]];
  function addText(ops, text, x, y, cell, col, align) {
    var tc = textCells(text), cells = tc[0], wc = tc[1], hc = tc[2];
    if (!cells.length) return [0, 0];
    var x0 = (align || "center") === "center" ? x - wc * cell / 2.0 : x;
    cells.forEach(function (q) { ops.push(["cell", x0 + (q[0] + 0.5) * cell, y + (q[1] + 0.5) * cell, cell, q[2] === 0 ? col : CELL_COLS[q[2]]]); });
    return [wc, hc];
  }
  function dashes(ops, xl, xr, y, col) { for (var x = xl; x < xr - 5; x += 10) ops.push(["shape", capsule(x, y, x + 5, y, 0.9), col, 0.85]); }
  function moodFace(ops, idx, fx, fy, r) {
    var base = [[255, 224, 110], [190, 236, 150], [255, 210, 150], [255, 168, 168], [196, 184, 255]][idx];
    ops.push(["shape", circle(fx, fy, r), base, 1.0]);
    ops.push(["shape", C.ring(fx, fy, r, r - 1.3), mix(base, [120, 60, 100], 0.4), 0.5]);
    ops.push(["shape", C.ellipse(fx - r * 0.38, fy - r * 0.58, r * 0.26, r * 0.1), WHITE, 0.6]);
    [-1, 1].forEach(function (sx) { ops.push(["shape", C.ellipse(fx + sx * r * 0.62, fy + r * 0.2, r * 0.2, r * 0.12), C.BLUSH, 0.55]); });
    var ex = r * 0.36, ey = fy - r * 0.12, er = r * 0.12;
    if (idx === 0) {                            // yay: happy closed eyes and a big smile
      [-1, 1].forEach(function (sx) { ops.push(["shape", C.flipY(C.smile(fx + sx * ex, ey + er, er * 1.3, er * 0.36), ey + er), INK, 1.0]); });
      ops.push(["shape", C.smile(fx, fy + r * 0.08, r * 0.34, r * 0.075), INK, 1.0]);
    } else if (idx === 1 || idx === 2 || idx === 3) {
      [-1, 1].forEach(function (sx) {
        ops.push(["shape", circle(fx + sx * ex, ey, er), INK, 1.0]);
        ops.push(["shape", circle(fx + sx * ex - er * 0.3, ey - er * 0.35, er * 0.38), WHITE, 1.0]);
      });
      if (idx === 1) ops.push(["shape", C.smile(fx, fy + r * 0.2, r * 0.2, r * 0.065), INK, 1.0]);
      else if (idx === 2) ops.push(["shape", capsule(fx - r * 0.2, fy + r * 0.42, fx + r * 0.2, fy + r * 0.42, r * 0.065), INK, 1.0]);
      else {
        [-1, 1].forEach(function (sx) {
          ops.push(["shape", capsule(fx + sx * ex * 1.5, ey - er * 2.3 - sx * er * 0.5, fx + sx * ex * 0.5, ey - er * 2.3 + sx * er * 0.5, r * 0.05), INK, 0.9]);
        });
        ops.push(["shape", C.flipY(C.smile(fx, fy + r * 0.52, r * 0.2, r * 0.065), fy + r * 0.52), INK, 1.0]);
      }
    } else {                                     // monday: sleepy
      [-1, 1].forEach(function (sx) { ops.push(["shape", C.smile(fx + sx * ex, ey, er * 1.3, er * 0.36), INK, 1.0]); });
      ops.push(["shape", circle(fx, fy + r * 0.42, r * 0.09), INK, 1.0]);
      addText(ops, "Z", fx + r * 0.78, fy - r * 0.95, Math.max(1.3, r * 0.08), [110, 100, 190]);
    }
  }
  function faceOrSticker(ops, cfg, i, fx, fy, r) {
    var mk = null;
    if (cfg.card_faces === "My pictures" && cfg.mine.length) {
      var id = cfg.mine[i % cfg.mine.length];
      try { prepareImage(id); mk = mineMaker(id); } catch (e) { mk = null; }
    } else if (cfg.card_faces === "Theme stickers" && cfg.bigs.length) mk = new PyRandom(cfg.seed * 551 + i).choice(cfg.bigs);
    if (mk) ops.push(["sticker", mk, fx, fy, r * 0.95, i]); else moodFace(ops, i, fx, fy, r);
  }
  function maxWidth(list) { var m = 0; list.forEach(function (t) { m = Math.max(m, textCells(t)[1]); }); return m; }
  function buildCard(cfg, W, y0, padl, padr, topExtra) {
    var ops = [], xl = -W / 2.0 + padl, xr = W / 2.0 - padr, inner = xr - xl, cxm = (xl + xr) / 2.0, y = y0 + 22 + topExtra;
    var divider = [235, 170, 195], first = true, wh, meta = {};
    if (cfg.card_style === "Photo note") {   // a polaroid: the photo on top (the page makes it: CW.IMAGES.win4)
      var phh = Math.round(inner / 1.25);
      meta.photo = { x: cxm, y: y0 + 14 + phh / 2, w: inner, h: phh };
      y = y0 + 14 + phh + 14;
    }
    if (cfg.card_date) {                      // today's date and the week; the live wallpaper draws them every day itself
      var dt = C.cardDateText(cfg.card_date_lang, new Date()), dcb = Math.min(2.6, inner / longestDate(cfg.card_date_lang)), wc = 2.0, step = Math.min(inner / 7, 30);
      meta.date = { x: cxm, y: y, cell: dcb, w: inner };
      if (!cfg._liveCard) addText(ops, dt.line, cxm, y, dcb, INK);
      y += 7 * dcb + 9;
      meta.week = { x0: cxm - step * 3, step: step, y: y, cell: wc };
      if (!cfg._liveCard) dt.week.forEach(function (ch, i) {
        if (i === dt.today) ops.push(["shape", circle(cxm - step * 3 + i * step, y + 3.5 * wc, 5.6 * wc), HEAD, 1.0]);
        addText(ops, ch, cxm - step * 3 + i * step, y, wc, i === dt.today ? WHITE : [120, 90, 120]);
      });
      y += 7 * wc + 12;
      first = false;
    }
    if (cfg.show_msg) {
      if (!first) { dashes(ops, xl, xr, y, divider); y += 12; }
      var lines = cfg.card_own.split("|").map(function (t) { return t.trim(); }).filter(function (t) { return t; }).slice(0, 4);
      if (!lines.length) lines = C.MESSAGES[cfg.card_msg] || C.MESSAGES[C.MSG_NAMES[0]];
      var cb = Math.min(3.3, inner / (maxWidth(lines) || 1));
      lines.forEach(function (t) { wh = addText(ops, t, cxm, y, cb, INK); y += wh[1] * cb + 7; });
      y += 2;
      first = false;
    }
    if (cfg.show_mood) {
      if (!first) { dashes(ops, xl, xr, y, divider); y += 12; }
      wh = addText(ops, "MOOD OF THE DAY", cxm, y, 2.0, HEAD);
      y += wh[1] * 2.0 + 8;
      var slot = inner / 5.0, r = Math.min(slot * 0.36, 24.0);
      var words = cfg.mood_words.split(",").map(function (t) { return t.trim().toUpperCase(); }).slice(0, 5);
      while (words.length < 5) words.push("");
      var widest = maxWidth(words.filter(function (t) { return t; })) || 1, cc = Math.min(2.0, (slot - 5) / widest);
      for (var i = 0; i < 5; i++) {
        var fx = xl + slot * (i + 0.5);
        faceOrSticker(ops, cfg, i, fx, y + r, r);
        if (words[i]) addText(ops, words[i], fx, y + 2 * r + 6, cc, [120, 80, 110]);
      }
      y += 2 * r + 6 + 7 * cc + 8;
      first = false;
    }
    if (cfg.show_rem) {
      var rems = cfg.rems.map(function (t) { return (t || "").trim(); }).filter(function (t) { return t; }).slice(0, 4);
      if (rems.length) {
        if (!first) { dashes(ops, xl, xr, y, divider); y += 12; }
        wh = addText(ops, "LITTLE REMINDERS", cxm, y, 2.0, HEAD);
        y += wh[1] * 2.0 + 8;
        var cr = Math.min(2.5, (inner - 24) / (maxWidth(rems) || 1));
        rems.forEach(function (t) {
          var hh = Math.max(11.0, 7 * cr), bx = xl + 6, by = y + hh / 2.0;
          ops.push(["shape", C.minus(C.rrect(bx, by, 5.5, 5.5, 1.6), C.rrect(bx, by, 3.7, 3.7, 0.9)), HEAD, 1.0]);
          addText(ops, t, xl + 20, y + (hh - 7 * cr) / 2.0, cr, INK, "left");
          y += hh + 6;
        });
        first = false;
      }
    }
    return [ops, y + 16 - y0, meta];
  }
  // the note's paper: its outline (in the note's own units) and how far it reaches round the text box W x H
  function heartFit(W, H) {                  // the smallest heart that holds the text (the box's edges are only padding)
    var a = W / 2 - 12, b = H / 2 - 8, pts = [[-a, -b], [a, -b], [-a, b], [a, b], [0, b], [-a, 0], [a, 0], [0, -b]], best = null;
    for (var f = 0; f <= 0.6001; f += 0.05) {
      var hcy = H * f, hs = Math.max(W, H) * 0.4;
      for (var n = 0; n < 80; n++) {
        var sd = C.heart(0, hcy, hs)[0];
        if (pts.every(function (q) { return sd(q[0], q[1]) < -4; })) break;
        hs *= 1.03;
      }
      if (!best || hs < best.hs) best = { hs: hs, hcy: hcy };
    }
    return best;
  }
  function cardBody(L) {
    var W = L.W, H = L.H, st = L.style;
    if (st === "Heart note") return C.heart(0, L.heart.hcy, L.heart.hs);
    if (st === "Cloud note") {               // bumps all round
      var bumps = [], R = 17, x, y;
      for (x = -W / 2; x <= W / 2 + 1; x += 30) bumps.push([x, -H / 2], [x, H / 2]);
      for (y = -H / 2 + 30; y < H / 2 - 10; y += 30) bumps.push([-W / 2, y], [W / 2, y]);
      var box = C.rrect(0, 0, W / 2, H / 2, 10)[0];
      return [function (px, py) {
        var d = box(px, py);
        for (var i = 0; i < bumps.length; i++) d = Math.min(d, hyp(px - bumps[i][0], py - bumps[i][1]) - R);
        return d;
      }, [0, 0, hyp(W / 2 + R, H / 2 + R)]];
    }
    if (st === "Ticket") {                    // round notches in both sides
      var tb = C.rrect(0, 0, W / 2, H / 2, 8)[0];
      return [function (px, py) { return Math.max(tb(px, py), 15 - hyp(abs(px) - W / 2, py)); }, [0, 0, hyp(W / 2, H / 2)]];
    }
    return C.rrect(0, 0, W / 2, H / 2, (st === "Notebook page" || st === "Index card") ? 12.0 : st === "Photo note" ? 4.0 : 6.0);
  }
  function cardReach(L) {                    // [left, top, right, bottom] of the paper (and an envelope's open flap)
    var W = L.W, H = L.H;
    if (L.style === "Heart note") { var k2 = L.heart.hs / 0.6036, by = L.heart.hcy + 0.552 * k2; return [-L.heart.hs * 1.02, by - 1.15 * k2, L.heart.hs * 1.02, by + 4]; }
    if (L.style === "Cloud note") return [-W / 2 - 18, -H / 2 - 18, W / 2 + 18, H / 2 + 18];
    if (L.style === "Envelope") return [-W / 2, -H / 2 - Math.min(90, 0.3 * W), W / 2, H / 2];
    return [-W / 2, -H / 2, W / 2, H / 2];
  }
  var CARD_PAPER = { "Photo note": [255, 226, 238], "Heart note": [255, 214, 230], "Cloud note": [242, 247, 255], "Envelope": [255, 236, 214], "Ticket": [255, 241, 200] };
  function cardLayout(cfg) {                  // where the desk card goes and what is on it (null if off or empty)
    if (!cfg.card) return null;
    if (cfg._card !== undefined) return cfg._card || null;
    var style = cfg.card_style, W = style === "Photo note" ? 300.0 : 340.0, padl, padr, topExtra;   // (the photo note a little smaller)
    if (style === "Notebook page") { padl = 46.0; padr = 22.0; topExtra = 0.0; }
    else { padl = 22.0; padr = 22.0; topExtra = style === "Index card" ? 12.0 : 0.0; }
    var b = buildCard(cfg, W, 0.0, padl, padr, topExtra);
    if (!b[0].length && !b[2].photo && !b[2].date) { cfg._card = false; return null; }
    b = buildCard(cfg, W, -b[1] / 2.0, padl, padr, topExtra);
    var ops = b[0], H = b[1], w = cfg.w, h = cfg.h, F = Math.min(w / 1920.0, h / 1080.0) * cfg.card_size, ang = cfg.card_tilt * (Math.PI / 180);
    var L0 = { W: W, H: H, style: style, heart: style === "Heart note" ? heartFit(W, H) : null }, rc = cardReach(L0);
    var rw = 2 * Math.max(-rc[0], rc[2]) * F, rh = 2 * Math.max(-rc[1], rc[3]) * F, bw = abs(rw * Math.cos(ang)) + abs(rh * Math.sin(ang)), bh = abs(rw * Math.sin(ang)) + abs(rh * Math.cos(ang));
    var tall = isTall(cfg), ft = frameThickness(cfg), mx = 0.025 * w + ft, my = (tall ? 0.06 : 0.035) * h + ft, pos = cfg.card_pos;
    var cx = pos.indexOf("right") >= 0 ? w - mx - bw / 2.0 : mx + bw / 2.0;
    var cy = pos.indexOf("Top") >= 0 ? my + bh / 2.0 : pos.indexOf("Middle") >= 0 ? h / 2.0 : h - my - (tall ? 0.115 : 0.04) * h - bh / 2.0;
    function inside(y) { return Math.max(bh / 2.0, Math.min(h - bh / 2.0, y)); }
    if (cfg.card_y) cy = inside(cy + cfg.card_y * h);   // moved up or down by hand
    var T = tagLayout(cfg), gap = 0.015 * Math.min(w, h);
    if (T && cx - bw / 2.0 < T.x1 + gap && cx + bw / 2.0 > T.x0 - gap && cy - bh / 2.0 < T.y1 + gap && cy + bh / 2.0 > T.y0 - gap) {
      // it would sit on the name tag: it moves past it (down if it is lower than the tag, else up; the other way if
      // there is no room)
      var down = T.y1 + gap + bh / 2.0, up = T.y0 - gap - bh / 2.0, goDown = cy >= (T.y0 + T.y1) / 2.0;
      if (goDown && down > h - bh / 2.0) goDown = false;
      else if (!goDown && up < bh / 2.0) goDown = true;
      cy = inside(goDown ? down : up);
    }
    var L = { ops: ops, W: W, H: H, F: F, cx: cx, cy: cy, ang: ang, style: style, padl: padl, rect: [cx - bw / 2.0, cy - bh / 2.0, cx + bw / 2.0, cy + bh / 2.0],
              meta: b[2], heart: L0.heart };
    cfg._card = L;
    return L;
  }
  function drawCard(pic, cfg, k, decoPic) {
    var L = cardLayout(cfg);
    if (!L) return;
    var W = L.W, H = L.H, F = L.F, style = L.style, ca = Math.cos(L.ang), sa = Math.sin(L.ang), X = L.cx * k, Y = L.cy * k, s = F * k;
    pic.track = false;
    var body = cardBody(L), top = -H / 2.0, left = -W / 2.0, bottom = H / 2.0, yy;
    var paper = NOTE_RGB[style] || CARD_PAPER[style] || (style === "Notebook page" ? [255, 253, 247] : [255, 255, 252]);
    function shape(sh, fill, alpha) { pic.draw(sh, fill, alpha === undefined ? 1.0 : alpha, X, Y, s, ca, sa); }
    if (style === "Envelope") {               // the open flap behind the letter
      var fh = Math.min(90, 0.3 * W), flap = C.polygon([[left, top + 2], [W / 2.0, top + 2], [0, top - fh]], 6);
      pic.draw(flap, [110, 50, 90], 0.15, X, Y, s, ca, sa, 2.0 * k, 3.0 * k, 5.0 * k);
      shape(flap, mix(paper, [230, 140, 150], 0.35));
    }
    pic.draw(body, [110, 50, 90], 0.17, X, Y, s, ca, sa, 2.0 * k, 4.0 * k, 7.0 * k);
    pic.draw(body, paper, 1.0, X, Y, s, ca, sa);
    if (NOTE_RGB[style]) shape(C.rrect(0, top + 6, W / 2.0, 6, 5.0), mix(paper, [120, 80, 60], 0.18), 0.55);
    else if (style === "Heart note" || style === "Cloud note") { /* (just the paper) */ }
    else if (style === "Photo note") {        // the photo's place (the photo itself comes below, or in the live wallpaper)
      var ph = L.meta.photo;
      shape(C.rrect(ph.x, ph.y, ph.w / 2 + 3, ph.h / 2 + 3, 3), WHITE);   // (a thin white edge round the photo)
      shape(C.rrect(ph.x, ph.y, ph.w / 2, ph.h / 2, 2), [246, 236, 248]);
      shape(C.heart(ph.x, ph.y, 18), [225, 200, 230]);
    } else if (style === "Envelope") {         // the folds of the pocket
      shape(capsule(left + 6, bottom - 6, 0, bottom - 0.32 * H, 1.2), mix(paper, [200, 120, 120], 0.35), 0.7);
      shape(capsule(W / 2.0 - 6, bottom - 6, 0, bottom - 0.32 * H, 1.2), mix(paper, [200, 120, 120], 0.35), 0.7);
    } else if (style === "Ticket") {           // a dashed line all round, inside
      var dc = [240, 150, 170], ins = 11;
      for (yy = left + ins + 4; yy < W / 2.0 - ins - 6; yy += 12) { shape(capsule(yy, top + ins, yy + 6, top + ins, 1.1), dc, 0.8); shape(capsule(yy, bottom - ins, yy + 6, bottom - ins, 1.1), dc, 0.8); }
      for (yy = top + ins + 4; yy < bottom - ins - 6; yy += 12) {
        if (abs(yy + 3) < 22) continue;   // (the notches)
        shape(capsule(left + ins, yy, left + ins, yy + 6, 1.1), dc, 0.8); shape(capsule(W / 2.0 - ins, yy, W / 2.0 - ins, yy + 6, 1.1), dc, 0.8);
      }
    }
    else if (style === "Notebook page") {
      for (yy = top + 40; yy < bottom - 10; yy += 22) shape(capsule(left + 12, yy, W / 2.0 - 10, yy, 0.8), [150, 185, 240], 0.38);
      shape(capsule(left + 36, top + 6, left + 36, bottom - 6, 1.0), [255, 140, 160], 0.65);
      [-0.3, 0.0, 0.3].forEach(function (fy) { shape(circle(left + 13, fy * H, 5.5), [205, 205, 222], 1.0); shape(circle(left + 13, fy * H + 1.2, 4.2), [232, 232, 242], 1.0); });
    } else if (style === "Index card") {
      shape(capsule(left + 8, top + 30, W / 2.0 - 8, top + 30, 1.4), [255, 130, 150], 0.8);
      for (yy = top + 52; yy < bottom - 10; yy += 21) shape(capsule(left + 8, yy, W / 2.0 - 8, yy, 0.8), [150, 185, 240], 0.35);
    }
    function stick(maker, lx, ly, size, j) {   // a sticker on the note
      var sr = new PyRandom(cfg.seed * 733 + j);
      sr.faces = cfg.faces;
      drawStickerPro(pic, maker(sr, cfg.acc), X + (lx * ca - ly * sa) * s, Y + (lx * sa + ly * ca) * s, size * s, L.ang, Math.max(2.0, 0.07 * size * s), k, 0.0, 0.0, WHITE, cfg.outline_fx, (j * 0.3) % 1);
    }
    L.ops.forEach(function (op) {
      if (op[0] === "shape") shape(op[1], op[2], op[3]);
      else if (op[0] === "sticker") stick(op[1], op[2], op[3], op[4], op[5]);
      else {
        var lx = op[1], ly = op[2], cell = op[3], col = op[4];
        pic.draw(CELL, col, 1.0, X + (lx * ca - ly * sa) * s, Y + (lx * sa + ly * ca) * s, cell * s, ca, sa);
      }
    });
    var im4 = C.IMAGES.win4;
    if (style === "Photo note" && im4 && !cfg._liveCard) {   // the photo (the live wallpaper plays it itself)
      var pp = L.meta.photo;
      blitRot(pic, im4, X + (pp.x * ca - pp.y * sa) * s, Y + (pp.x * sa + pp.y * ca) * s, pp.w * s, pp.h * s, L.ang);
    }
    if (decoPic) pic = decoPic;               // (live: the decorations and the tape lie over the photo and the date)
    var deco = cfg.card_deco || "None";
    if (deco === "Push pin") {
      shape(circle(3, top + 9, 11), [110, 50, 90], 0.2);
      shape(circle(0, top + 6, 11), [235, 70, 120]);
      shape(circle(-3, top + 3, 4), WHITE, 0.7);
    } else if (deco === "Paperclip") {
      var px2 = left + 46, py2 = top + 8;
      shape(C.minus(C.rrect(px2, py2, 9, 30, 9), C.rrect(px2, py2, 6.6, 27.6, 6.6)), [168, 176, 198]);
      shape(C.minus(C.rrect(px2, py2 + 5, 5.4, 20, 5.4), C.rrect(px2, py2 + 5, 3.2, 17.8, 3.2)), [168, 176, 198]);
    } else if (deco === "Bow") {
      [-1, 1].forEach(function (sx) {
        shape(capsule(0, top + 4, sx * 12, top + 26, 4), [230, 100, 150]);
        shape(C.ellipse(sx * 16, top + 2, 15, 10), [255, 130, 175]);
        shape(C.ellipse(sx * 15, top + 2, 7, 4.5), [225, 90, 140]);
      });
      shape(circle(0, top + 2, 6.5), [235, 105, 155]);
    } else if (deco === "Mini stickers" && cfg.bigs.length) {
      [[W / 2.0 - 14, top + 14], [left + 14, bottom - 14], [W / 2.0 - 16, bottom - 16]].forEach(function (q, j) {
        stick(new PyRandom(cfg.seed * 557 + j).choice(cfg.bigs), q[0], q[1], 15, 20 + j);
      });
    } else if (deco === "Doodles") {
      [[W / 2.0 - 16, top + 16, 0], [left + 14, bottom - 16, 1], [W / 2.0 - 18, bottom - 18, 1], [left + 16, top + 18, 0]].forEach(function (q, j) {
        var dcol = j % 2 ? [120, 170, 240] : HEAD;
        if (q[2]) shape(C.minus(C.heart(q[0], q[1], 9), C.heart(q[0], q[1] + 0.8, 5.6)), dcol, 0.9);
        else shape(C.minus(star(q[0], q[1], 10, 5, 0.5, 0.1), star(q[0], q[1], 5.2, 5, 0.5, 0.1)), dcol, 0.9);
      });
    }
    if (cfg.card_tape) {
      var tcol = TAPE_RGB[style] || [255, 160, 195], tx = X + (0.0 * ca - top * sa) * s, ty = Y + (0.0 * sa + top * ca) * s;
      drawTape(pic, tx, ty, 116.0 * s, 30.0 * s, L.ang + 3.0 * (Math.PI / 180), tcol, k);
    }
  }

  // ================================================================== your own pictures as stickers
  var PREPARED = {}, MINE_MAKERS = {};
  function chamfer(target, gw, gh) {          // distance (in thirds of a pixel) from every pixel to the nearest target pixel
    var INF = 1000000, d = new Int32Array(gw * gh), i, j, v, a;
    for (i = 0; i < d.length; i++) d[i] = target[i] ? 0 : INF;
    for (j = 0; j < gh; j++) {
      var row = j * gw, up = (j - 1) * gw;
      for (i = 0; i < gw; i++) {
        v = d[row + i];
        if (v === 0) continue;
        if (i > 0) { a = d[row + i - 1] + 3; if (a < v) v = a; }
        if (j > 0) {
          a = d[up + i] + 3; if (a < v) v = a;
          if (i > 0) { a = d[up + i - 1] + 4; if (a < v) v = a; }
          if (i < gw - 1) { a = d[up + i + 1] + 4; if (a < v) v = a; }
        }
        d[row + i] = v;
      }
    }
    for (j = gh - 1; j >= 0; j--) {
      var row2 = j * gw, dn = (j + 1) * gw;
      for (i = gw - 1; i >= 0; i--) {
        v = d[row2 + i];
        if (v === 0) continue;
        if (i < gw - 1) { a = d[row2 + i + 1] + 3; if (a < v) v = a; }
        if (j < gh - 1) {
          a = d[dn + i] + 3; if (a < v) v = a;
          if (i < gw - 1) { a = d[dn + i + 1] + 4; if (a < v) v = a; }
          if (i > 0) { a = d[dn + i - 1] + 4; if (a < v) v = a; }
        }
        d[row2 + i] = v;
      }
    }
    return d;
  }
  function prepareImage(id) {                 // a picture becomes a sticker; one with see-through parts is cut along its outline
    if (PREPARED[id]) return PREPARED[id];
    var im = C.IMAGES[id];
    if (!im) throw new Error("the picture is missing - please add it again");
    var w = im.w, h = im.h, px = im.px;
    if (Math.max(w, h) > 160) { var sm = C.shrinkImage(w, h, px, 160); w = sm.w; h = sm.h; px = sm.px; }
    var n = w * h, i, j, q, alpha = new Uint8Array(n), opaque = 0, clear = 0;
    for (i = 0; i < n; i++) { alpha[i] = px[4 * i + 3]; if (alpha[i] === 255) opaque++; if (alpha[i] === 0) clear++; }
    if (clear === n) throw new Error("this picture is completely see-through - there is nothing to show");
    var cell = 1.9 / Math.max(w, h), cols = [];
    for (i = 0; i < n; i++) cols.push([px[4 * i], px[4 * i + 1], px[4 * i + 2]]);
    function fill(x, y) {
      var a = Math.min(w - 1, Math.max(0, trunc(x / cell + w / 2.0))), b = Math.min(h - 1, Math.max(0, trunc(y / cell + h / 2.0)));
      return cols[b * w + a];
    }
    var shape;
    if (opaque >= 0.985 * n) {                // a normal picture: a sticker with rounded corners
      var hx = w * cell / 2.0, hy = h * cell / 2.0;
      shape = C.rrect(0, 0, hx, hy, 0.12 * Math.min(hx, hy) + 0.02);
    } else {                                  // a cut-out: the outline of the see-through picture
      var pad = 4, gw = w + 2 * pad, gh = h + 2 * pad, inside = new Uint8Array(gw * gh);
      for (j = 0; j < h; j++) for (i = 0; i < w; i++) inside[(j + pad) * gw + i + pad] = alpha[j * w + i] >= 128 ? 1 : 0;
      var dout = chamfer(inside, gw, gh), notIn = new Uint8Array(gw * gh);
      for (q = 0; q < gw * gh; q++) notIn[q] = inside[q] ? 0 : 1;
      var din = chamfer(notIn, gw, gh), grid = new Float64Array(gw * gh);
      for (q = 0; q < gw * gh; q++) grid[q] = (inside[q] ? (din[q] * -1 + 1.5) : (dout[q] - 1.5)) / 3.0 * cell;
      for (var pass = 0; pass < 2; pass++) {  // the colours bleed outwards so the edge has no dark fringe
        var have = new Uint8Array(n), nw = [];
        for (q = 0; q < n; q++) have[q] = alpha[q] >= 128 ? 1 : 0;
        for (j = 0; j < h; j++) for (i = 0; i < w; i++) {
          if (have[j * w + i]) continue;
          var sr = 0, sg = 0, sb = 0, c = 0;
          for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) {
            var jj = j + dj, ii = i + di;
            if (jj >= 0 && jj < h && ii >= 0 && ii < w && have[jj * w + ii]) { var cc = cols[jj * w + ii]; sr += cc[0]; sg += cc[1]; sb += cc[2]; c++; }
          }
          if (c) nw.push([j * w + i, [floor(sr / c), floor(sg / c), floor(sb / c)]]);
        }
        nw.forEach(function (e) { cols[e[0]] = e[1]; alpha[e[0]] = 255; });
      }
      var ox = w / 2.0 + pad, oy = h / 2.0 + pad;
      var sd = function (x, y) {
        var u = x / cell + ox - 0.5, v = y / cell + oy - 0.5, far = 0.0;
        if (u < 0 || v < 0 || u > gw - 1.001 || v > gh - 1.001) {
          far = hyp(Math.max(-u, 0.0, u - (gw - 1.001)), Math.max(-v, 0.0, v - (gh - 1.001))) * cell;
          u = Math.min(Math.max(u, 0.0), gw - 1.002); v = Math.min(Math.max(v, 0.0), gh - 1.002);
        }
        var a = trunc(u), b = trunc(v), fu = u - a, fv = v - b, k = b * gw + a;
        return (grid[k] * (1 - fu) + grid[k + 1] * fu) * (1 - fv) + (grid[k + gw] * (1 - fu) + grid[k + gw + 1] * fu) * fv + far;
      };
      shape = [sd, [0.0, 0.0, hyp(w, h) * cell / 2.0 + 0.06]];
    }
    return (PREPARED[id] = [shape, fill]);
  }
  function mineDeck(cfg) {                    // your pictures in a shuffled order (for the frame's ornaments: each before any comes again)
    return cfg._mdeck || (cfg._mdeck = new PyRandom(cfg.seed * 61 + (cfg.frame_orn_seed || 0) * 31 + 9).shuffle(cfg.mine.slice()));
  }
  function mineMaker(id) {
    if (!MINE_MAKERS[id]) {
      var m = function () { var p = prepareImage(id); return [[p[0], p[1], 1.0, true]]; };
      m.mine = true; m.key = "mine";
      MINE_MAKERS[id] = m;
    }
    return MINE_MAKERS[id];
  }
  C.forgetImage = function (id) { WIN_SMALL = {}; delete PREPARED[id]; delete MINE_MAKERS[id]; Object.keys(LOGO_SMALL).forEach(function (k) { if (k.indexOf(id + ":") === 0) delete LOGO_SMALL[k]; }); };
  function useMine(cfg, jobs) {               // swaps some stickers for your own pictures (same places, the layout stays)
    if (!cfg.mine.length || cfg.mine_share <= 0) return jobs;
    var makers = [];
    cfg.mine.forEach(function (id) {
      try { prepareImage(id); makers.push(mineMaker(id)); }
      catch (e) { C.MINE_ERRORS.push((C.IMAGES[id] && C.IMAGES[id].name || "a picture") + ": " + e.message); }
    });
    if (!makers.length) return jobs;
    if (cfg.mine_all) {                       // every one of your pictures before any comes again: dealt like cards into the
      var rd = new PyRandom(cfg.seed * 59 + 3), bigI = [], tinyI = [];   // places (big ones first; Shuffle deals them anew)
      jobs.forEach(function (j, i) { if (j[5]) bigI.push(i); else if (cfg.mine_tiny) tinyI.push(i); });
      rd.shuffle(bigI); rd.shuffle(tinyI);
      var spots = bigI.concat(tinyI), n = Math.min(spots.length, Math.max(Math.round(cfg.mine_share * spots.length), makers.length));
      var out = jobs.slice(), deck = [];
      for (var k = 0; k < n; k++) {
        if (!deck.length) deck = rd.shuffle(makers.slice());
        var jj = out[spots[k]];
        out[spots[k]] = [deck.pop(), jj[1], jj[2], jj[3], jj[4], jj[5]];
      }
      return out;
    }
    var rr = new PyRandom(cfg.seed * 53 + 7);
    return jobs.map(function (j) {
      var maker = j[0];
      if ((j[5] || cfg.mine_tiny) && rr.random() < cfg.mine_share) maker = rr.choice(makers);
      return [maker, j[1], j[2], j[3], j[4], j[5]];
    });
  }
  C.allJobs = function (cfg) { return useMine(cfg, makeJobs(cfg)); };

  // ================================================================== settings -> everything the drawing needs
  function parseSize(txt) {
    var m = /^\s*(\d+)\s*x\s*(\d+)/.exec(txt || "");
    if (m) return [parseInt(m[1], 10), parseInt(m[2], 10)];
    return C.SCREEN;
  }
  C.parseSize = parseSize;
  function pick(v, allowed, fallback) { return allowed.indexOf(v) >= 0 ? v : fallback; }
  C.SCENE_STICKERS = ["Fewer", "As usual", "None"];
  function sceneStk(S) {                    // with a big scene on: fewer stickers (or none), so the scene shows
    if (!C.sceneName || C.sceneName(S.scene) === "Off") return 1;
    return { "As usual": 1, "None": 0 }[S.scene_stk] !== undefined ? { "As usual": 1, "None": 0 }[S.scene_stk] : 0.35;
  }
  C.makeCfg = function (S0, size) {
    var S = {}, k;
    for (k in C.DEFAULTS) S[k] = C.DEFAULTS[k];
    for (k in S0) if ((S0[k] !== null && S0[k] !== undefined) || k === "cols" || k === "kinds") S[k] = S0[k];
    var base = C.THEMES[S.base] ? S.base : "pink", th = C.THEMES[base], world = th[0], acc = th[2];
    var cols = (S.cols && S.cols.length ? S.cols : th[1]).map(function (c) { return [trunc(+c[0]), trunc(+c[1]), trunc(+c[2])]; });
    var names = C.WORLDS[world].filter(function (n) { return S.kinds === null || S.kinds === undefined || S.kinds.indexOf(n) >= 0; });
    var wh = size || parseSize(S.res), look = C.THEME_LOOK[base] || {};
    function pc(key) { return parseFloat(S[key]) / 100.0; }
    var bigs = [], smalls = [];
    names.forEach(function (n) { (C.BIG[n] || []).forEach(function (m) { bigs.push(m); }); });
    names.forEach(function (n) { (C.SMALL[n] || []).forEach(function (m) { smalls.push(m); }); });
    return {
      w: wh[0], h: wh[1], seed: trunc(+S.seed), colours: cols, acc: acc, base: base, world: world, smooth: pc("smooth"), waves: trunc(+S.waves), wave_size: pc("wave"), stripes: !!S.stripes,
      size: pc("size"), big: pc("big") * sceneStk(S), tiny: pc("tiny") * sceneStk(S), huge: pc("huge") || 0, faces: !!S.faces,
      glass: pc("glass"), holo: pc("holo"), shine: pc("shine"), chrome: pc("chrome"), glitter: pc("glitter"),
      scan: pc("scan"), split: pc("split"), glitch: pc("glitch"), grain: pc("grain"), vig: pc("vig"),
      horizon: !!S.horizon, scene: C.sceneName ? C.sceneName(S.scene) : "Off", scene_cols: S.scene_cols, zones: (S.zones || []).slice(), tag: S.tag || "", tag_pos: S.tag_pos, tag_size: pc("tag_size"), tag_y: pc("tag_y") || 0, tag_x: pc("tag_x") || 0, tag_layer: S.tag_layer, frame_orn_mid: S.frame_orn_mid,
      logo: C.LOGOS.indexOf(S.logo) >= 0 ? S.logo : "None", logo_side: S.logo_side, logo_file: S.logo_file || "",
      paper: pick(S.paper, C.PAPER_STYLES, "Off"), paper_col: S.paper_col, paper_gap: parseFloat(S.paper_gap),
      paper_str: pc("paper_str"), paper_thick: pc("paper_thick"), foam: look.foam || null, rims: outlineRims(S, look, acc),
      wave_shade: pc("wave_shade") || 0, edge: edgeCfg(S, acc), edge_fx: S.wave_fx, edge_glow: pc("wave_glow") || 0,
      edge_w: isNaN(pc("wave_edge_w")) ? 1 : Math.max(0, pc("wave_edge_w")), foil_on: pick(S.foil_on, C.FOIL_ON, "Everything"),
      scene_sky: S.scene_sky, scene_mid: S.scene_mid, scene_gnd: S.scene_gnd, scene_fx: S.scene_fx,
      bigs: bigs, smalls: smalls,
      pattern: pick(S.pattern, C.PATTERNS, "Off"), pattern_col: S.pattern_col, pattern_size: pc("pattern_size"), pattern_str: pc("pattern_str"),
      pattern_sheen: S.pattern_sheen, pattern_rgb: S.pattern_rgb, frame_rgb: S.frame_rgb,
      frame: pick(S.frame, C.FRAMES, "Off"), frame_col: S.frame_col, frame_w: pc("frame_w"), frame_under: !!S.frame_under,
      frame_metal: S.frame_metal, frame_sheen: S.frame_sheen, frame_orn: S.frame_orn, frame_orn_size: (parseFloat(S.frame_orn_size) || 100) / 100, frame_orn_seed: parseInt(S.frame_orn_seed, 10) || 0,
      outline_fx: S.outline_fx, tag_fx: S.tag_fx,
      card: !!S.card, card_pos: pick(S.card_pos, C.CARD_POS, "Top right"), card_style: pick(S.card_style, C.CARD_STYLES, "Yellow note"),
      card_size: pc("card_size"), card_tilt: parseFloat(S.card_tilt), card_tape: !!S.card_tape,
      card_deco: S.card_deco, card_faces: S.card_faces, card_date: !!S.card_date, card_date_lang: S.card_date_lang, card_y: pc("card_y") || 0, phone_safe: S.phone_safe !== false,
      card_msg: S.card_msg, card_own: S.card_own || "", show_msg: !!S.show_msg, show_mood: !!S.show_mood, show_rem: !!S.show_rem,
      mood_words: S.mood_words || "", rems: [S.rem1, S.rem2, S.rem3, S.rem4],
      mine: (S.mine || "").split("|").filter(function (p) { return p; }), mine_share: pc("mine_share"), mine_tiny: !!S.mine_tiny, mine_all: !!S.mine_all,
      windows: [1, 2, 3].map(function (n) {
        return { n: n, shape: S["w" + n + "_shape"], pic: S["w" + n + "_pic"], pos: S["w" + n + "_pos"], size: (parseFloat(S["w" + n + "_size"]) || 45) / 100,
                 dx: (parseFloat(S["w" + n + "_dx"]) || 0) / 100, dy: (parseFloat(S["w" + n + "_dy"]) || 0) / 100 };
      }),
      win_float: S.win_float !== false, win_calm: S.win_calm !== false
    };
  };

  // ================================================================== the whole picture
  C.render = function (cfg, k, progress) {
    k = k === undefined ? 1.0 : k;
    var w = cfg.w, h = cfg.h, seed = cfg.seed, pic = new C.Pic(Math.max(1, trunc(w * k)), Math.max(1, trunc(h * k)));
    C.LOGO_ERROR[0] = "";
    C.MINE_ERRORS.length = 0;
    background(pic, cfg, k);
    drawPatternSheen(pic, cfg);
    drawPaper(pic, cfg);
    if (cfg.horizon) horizon(pic);
    if (cfg.scene !== "Off" && C.drawScene) C.drawScene(pic, cfg);   // (over the synthwave sun, like the live wallpaper)
    var glass = cfg.glass, shine = cfg.shine, chrome = cfg.chrome, rims = cfg.rims, foil = cfg.holo > 0 ? cfg.foil_on : "";
    if (foil === "Only the background") holographic(pic, cfg.holo);
    var winMask = drawWindows(pic, cfg, k);   // (picture windows: behind the stickers, never under the foil)
    pic.track = glass > 0 || chrome > 0 || foil === "Only the stickers";
    if (pic.track) pic.own.fill(0);
    var jobs = useMine(cfg, makeJobs(cfg));
    jobs.forEach(function (j, idx) {
      var maker = j[0], x = j[1], y = j[2], s = j[3], ang = j[4], big = j[5];
      var sr = new PyRandom(seed * 100003 + idx);
      sr.faces = cfg.faces;
      var rim = rims ? new PyRandom(seed * 911 + idx).choice(rims) : WHITE, halo = Math.max(3.0, 0.07 * s) * k;
      var parts = maker(sr, cfg.acc);
      drawStickerPro(pic, parts, x * k, y * k, s * k, ang, halo, k, glass, big ? shine : 0.0, rim, cfg.outline_fx, (idx * 0.618034) % 1);
      if (chrome > 0 && !maker.mine) {
        var box = stickerBox(pic, parts, x * k, y * k, s * k, ang, halo, k);
        if (box) chromeSticker(pic, box, Math.min(1.0, chrome), (idx % 7) * 0.9);
      }
      if (progress && idx % 8 === 7) progress(idx + 1, jobs.length);
    });
    pic.track = false;
    if (foil === "Everything") {
      if (winMask) { for (var wp = 0; wp < winMask.length; wp++) winMask[wp] = winMask[wp] ? 0 : 1; holographic(pic, cfg.holo, winMask); }
      else holographic(pic, cfg.holo);
    }
    else if (foil === "Only the stickers") holographic(pic, cfg.holo, pic.own);
    if (shine > 0) shiny(pic, shine);
    glints(pic, cfg, k);
    if (cfg.glitter > 0) glitter(pic, cfg, k, cfg.glitter);
    var tagUnder = cfg.tag_layer === "Under the frame";
    if (tagUnder) drawTag(pic, cfg, k);
    drawFrame(pic, cfg, k);
    if (!tagUnder) drawTag(pic, cfg, k);
    drawCard(pic, cfg, k);
    if (cfg.glitch > 0) glitchBands(pic, cfg.glitch, seed);
    if (cfg.split > 0) rgbSplit(pic, cfg.split);
    if (cfg.scan > 0) scanlines(pic, cfg.scan);
    if (cfg.grain > 0) filmGrain(pic, cfg.grain, seed);
    if (cfg.vig > 0) vignette(pic, cfg.vig);
    pic.stickers = jobs.length;
    return pic;
  };

  // ================================================================== the live wallpaper's layers
  // Everything that stays still is drawn once into see-through layers; every sticker becomes its own little
  // picture (a sprite) that the live player can move. The layers stack exactly like the still picture.
  function layer(cfg) { return new C.Pic(cfg.w, cfg.h, true); }
  C.cropLayer = function (p) { return crop(p); };
  function crop(pic) {                        // the smallest box that holds everything drawn in a see-through layer
    var w = pic.w, h = pic.h, AL = pic.alpha, x0 = w, x1 = -1, y0 = h, y1 = -1;
    for (var y = 0; y < h; y++) {
      var row = y * w, any = false;
      for (var x = 0; x < w; x++) if (AL[row + x]) { any = true; if (x < x0) x0 = x; if (x > x1) x1 = x; }
      if (any) { if (y < y0) y0 = y; y1 = y; }
    }
    if (x1 < 0) return null;
    var cw = x1 - x0 + 1, ch = y1 - y0 + 1, out = new C.Pic(cw, ch, true);
    for (y = 0; y < ch; y++) {
      out.buf.set(pic.buf.subarray(((y + y0) * w + x0) * 3, ((y + y0) * w + x1 + 1) * 3), y * cw * 3);
      out.alpha.set(AL.subarray((y + y0) * w + x0, (y + y0) * w + x1 + 1), y * cw);
    }
    return { x: x0, y: y0, w: cw, h: ch, data: out.imageData() };
  }
  function sprite(cfg, maker, j, idx, blink) {
    var x = j[1], y = j[2], s = j[3], ang = j[4], big = j[5], k = 1.0, seed = cfg.seed;
    var sr = new PyRandom(seed * 100003 + idx);
    sr.faces = cfg.faces; sr.blink = blink;
    var parts = maker(sr, cfg.acc);
    var bodies = parts.filter(function (q) { return q[3]; }).map(function (q) { return q[0]; });
    var halo = Math.max(3.0, 0.07 * s), rad;
    if (bodies.length) {
      var b = bodyBounds(bodies), ucx = (b[0] + b[1]) / 2, ucy = (b[2] + b[3]) / 2, ur = hyp(b[1] - b[0], b[3] - b[2]) / 2;
      rad = hyp(ucx, ucy) * s + ur * s + halo + 14;
    } else rad = 1.8 * s + 14;
    var size = Math.ceil(2 * rad), ox = Math.floor(x - rad), oy = Math.floor(y - rad);
    var pic = new C.Pic(size, size, true), rims = cfg.rims;
    var rim = rims ? new PyRandom(seed * 911 + idx).choice(rims) : WHITE;
    pic.track = cfg.glass > 0 || cfg.chrome > 0;
    drawStickerPro(pic, parts, x - ox, y - oy, s, ang, halo, k, 0.0, big ? cfg.shine : 0.0, rim, cfg.outline_fx, (idx * 0.618034) % 1);
    if (cfg.chrome > 0 && !maker.mine) {      // the metal shine is measured on the part inside the picture, like the still picture
      var box = stickerBox({ w: cfg.w, h: cfg.h }, parts, x, y, s, ang, halo, k);
      if (box) chromeSticker(pic, [box[0] - ox, box[1] - ox, box[2] - oy, box[3] - oy], Math.min(1.0, cfg.chrome), (idx % 7) * 0.9);
    }
    if (cfg.glass > 0) {                      // glass: the body lets the (frosted) background through
      var G = cfg._liveG, gy = G[Math.max(0, Math.min(G.length - 1, Math.round(y)))];
      var dark = 1.0 - Math.min(1.0, Math.max(0.4, gy[1] / 130.0)), clear = 1.0 - dark, f = (0.34 + 0.5 * dark) * cfg.glass;
      var wb = 0.60 * cfg.glass * clear, wh = 0.20 * cfg.glass * clear, buf = pic.buf, AL = pic.alpha, own = pic.own;
      for (var p = 0; p < size * size; p++) {
        var a = own[p] === 1 ? wb : own[p] === 3 ? wh : 0;
        if (!a) continue;
        for (var ch = 0; ch < 3; ch++) buf[3 * p + ch] = trunc(buf[3 * p + ch] * (1 - a) + 255 * f * a + 0.5);
        AL[p] = trunc(AL[p] * (1 - a) + 255 * f * a + 0.5);
      }
    }
    return { x: ox, y: oy, w: size, h: size, data: pic.imageData(), hadEyes: !!sr.hadEyes };
  }
  C.PARTICLES = {                              // the little things that drift past in the live wallpaper, for every world
    Candy: [["heart", 0.55, "up"], ["sparkle", 0.45, "up"]], Space: [["sparkle", 0.6, "twinkle"], ["star", 0.4, "twinkle"]],
    Nature: [["leaf", 0.6, "down"], ["sparkle", 0.4, "up"]], Cyberpunk: [["sparkle", 0.6, "up"], ["bolt", 0.4, "up"]],
    Ocean: [["bubble", 1.0, "up"]], Halloween: [["sparkle", 0.7, "up"], ["star", 0.3, "twinkle"]],
    Winter: [["snowflake", 0.75, "down"], ["dot", 0.25, "down"]], Sakura: [["blossom", 1.0, "down"]],
    Unicorn: [["star", 0.4, "up"], ["heart", 0.3, "up"], ["sparkle", 0.3, "up"]], Arcade: [["coin", 0.5, "twinkle"], ["sparkle", 0.5, "twinkle"]],
    Stationery: [["heart", 0.5, "up"], ["sparkle", 0.5, "up"]]
  };
  C.buildLive = function (cfg, progress) {
    var t0 = Date.now(), out = { w: cfg.w, h: cfg.h, seed: cfg.seed, world: cfg.world, mine: cfg.mine.slice(), mine_all: cfg.mine_all };   // (mine: for the jar)
    cfg._liveCard = true;                     // (the note's date and photo: the player draws them, every day / every frame)
    C.LOGO_ERROR[0] = "";
    C.MINE_ERRORS.length = 0;
    var ws = waveSetup(cfg, cfg.h);
    cfg._liveG = ws.G;
    out.gradient = ws.G;
    var dr = edgeDrop(cfg);
    out.waves = ws.waves.map(function (wv) {
      return { y0: wv.y0, amp: wv.amp, wl: wv.wl, phs: wv.phs, drop: dr, cols: wv.cols, light: wv.light };
    });
    out.waveFx = dr > 0 ? edgeStrokes(cfg) : [];   // (the glow and the shine along the waves)
    var under = layer(cfg);                   // pattern, paper lines and the synthwave horizon (between the waves and the stickers)
    drawPatternSheen(under, cfg);
    drawPaper(under, cfg);
    if (cfg.horizon) horizon(under);
    out.under = crop(under);
    out.scene = cfg.scene !== "Off" && C.sceneLive ? C.sceneLive(cfg) : null;   // a big scene: its still and moving parts
    out.windows = windowLayout(cfg);           // the picture windows' places (the page has their pictures and plays them)
    if (progress) progress("stickers", 0);
    var jobs = useMine(cfg, makeJobs(cfg));
    out.sprites = jobs.map(function (j, idx) {
      var sp = sprite(cfg, j[0], j, idx, false);
      sp.kind = j[0].key || "mine"; sp.big = j[5]; sp.cx = j[1]; sp.cy = j[2]; sp.s = j[3]; sp.ang = j[4];
      if (sp.hadEyes && cfg.faces) sp.blink = sprite(cfg, j[0], j, idx, true).data;
      if (progress && idx % 8 === 7) progress("stickers", (idx + 1) / jobs.length);
      return sp;
    });
    var sheen = layer(cfg), foil = cfg.holo > 0 ? cfg.foil_on : "";   // holographic foil and shiny light over everything below
    if (foil && foil !== "Only the stickers") holographic(sheen, cfg.holo);
    if (cfg.shine > 0) shiny(sheen, cfg.shine);
    var gl = cfg.glitter > 0 ? glitterSpecs(cfg, cfg.glitter) : { dots: [], stars: [] };
    gl.dots.forEach(function (d) { drawGlitterDot(sheen, d, 1.0); });
    out.sheen = crop(sheen);
    out.sheenStk = null;                      // (the stickers' own sheen, when the foil is only on them or only behind them)
    if (foil && foil !== "Everything") {
      var s2 = layer(cfg);
      if (foil === "Only the stickers") holographic(s2, cfg.holo);
      if (cfg.shine > 0) shiny(s2, cfg.shine);
      gl.dots.forEach(function (d) { drawGlitterDot(s2, d, 1.0); });
      out.sheenStk = crop(s2);
      out.stkOwn = true;
    }
    function twinkle(x, y, s, draw) {         // every glint and glitter star becomes a little sprite that can twinkle
      var size = Math.ceil(2 * 1.4 * s) + 6, p = new C.Pic(size, size, true);
      draw(p, size / 2, size / 2);
      return { cx: x, cy: y, w: size, h: size, data: p.imageData() };
    }
    out.twinkles = glintSpecs(cfg).map(function (g) { return twinkle(g[0], g[1], g[2], function (p, x, y) { drawGlint(p, g, x, y, g[2]); }); })
      .concat(gl.stars.map(function (q) { return twinkle(q[0], q[1], q[2], function (p, x, y) { drawGlitterStar(p, q, 1.0, x, y, q[2]); }); }));
    var topL = layer(cfg);                    // frame, name tag and desk card
    var tagUnder = cfg.tag_layer === "Under the frame" && cfg.frame !== "Off";
    if (!cfg.frame_under) { if (tagUnder) drawTag(topL, cfg, 1.0); drawFrame(topL, cfg, 1.0); }
    out.frameL = null;
    if (cfg.frame_under && cfg.frame !== "Off") {   // (under the water)
      var fl = layer(cfg);
      if (tagUnder) drawTag(fl, cfg, 1.0);
      drawFrame(fl, cfg, 1.0);
      out.frameL = crop(fl);
    }
    if (!tagUnder) drawTag(topL, cfg, 1.0);
    var CL = cardLayout(cfg), cm = CL && CL.meta, cardTopL = null;   // the note's photo and today's date: the player draws them
    out.cardLive = CL && (cm.date || cm.photo) ? { cx: CL.cx, cy: CL.cy, ang: CL.ang, F: CL.F, photo: cm.photo || null, date: cm.date || null,
                                                   week: cm.week || null, lang: cfg.card_date_lang || "English", ink: INK, head: HEAD } : null;
    if (out.cardLive) cardTopL = layer(cfg);  // (and then the pin, clip, bow and tape go over them: a layer of their own)
    drawCard(topL, cfg, 1.0, cardTopL);
    out.top = crop(topL);
    out.cardTop = cardTopL ? crop(cardTopL) : null;
    var screen = null;                        // scanlines, film grain and dark corners lie over the whole screen
    if (cfg.scan > 0 || cfg.grain > 0 || cfg.vig > 0) {
      screen = layer(cfg);
      if (cfg.scan > 0) scanlines(screen, cfg.scan);
      if (cfg.grain > 0) filmGrain(screen, cfg.grain, cfg.seed);
      if (cfg.vig > 0) vignette(screen, cfg.vig);
      screen = crop(screen);
    }
    out.screen = screen;
    out.glitch = cfg.glitch;
    out.split = cfg.split;
    var base = Math.min(cfg.w / 1920.0, cfg.h / 1080.0);   // the drifting things: a few small sprites of the world's own stickers
    out.particles = (C.PARTICLES[cfg.world] || C.PARTICLES.Candy).map(function (q, i) {
      var maker = C.MAKERS[q[0]], variants = [];
      for (var v = 0; v < 4; v++) {
        var s = (q[0] === "bubble" ? 16 : 12) * base * (0.8 + 0.15 * v);
        var sr = new PyRandom(cfg.seed * 71 + i * 13 + v);
        sr.faces = false;
        var pic = new C.Pic(Math.ceil(s * 3.4) + 8, Math.ceil(s * 3.4) + 8, true);
        drawStickerPro(pic, maker(sr, cfg.acc), pic.w / 2, pic.h / 2, s, 0.0, Math.max(2.0, 0.07 * s), base, 0.0, 0.0, WHITE);
        variants.push({ w: pic.w, h: pic.h, data: pic.imageData() });
      }
      return { kind: q[0], share: q[1], move: q[2], variants: variants };
    });
    var spark = new C.Pic(64, 64, true);      // one white sparkle sprite for the twinkles and the little shines
    spark.draw(SPARK, [190, 170, 220], 0.35, 32, 32, 24 * 1.35, 1.0, 0.0);
    spark.draw(SPARK, WHITE, 0.97, 32, 32, 24, 1.0, 0.0);
    out.spark = { w: 64, h: 64, data: spark.imageData() };
    delete cfg._liveG;
    out.ms = Date.now() - t0;
    out.logoError = C.LOGO_ERROR[0];
    out.mineErrors = C.MINE_ERRORS.slice();
    return out;
  };

  // ================================================================== Surprise me! - Calm, Balanced or Wild
  var R = C.random;
  function wildSettings(S0) {                 // anything goes: the old surprise of the desktop app
    var r = R, S = Object.assign({}, S0), i;
    S.base = r.choice(C.THEME_NAMES); S.cols = null; S.kinds = null; S.seed = r.randrange(1, 10000);
    if (r.random() < 0.45) {
      var mode = r.choice(["pastel", "deep", "neon"]), h0 = r.random(), d = r.choice([-1, 1]) * r.uniform(0.05, 0.22), cols = [];
      for (i = 0; i < 3; i++) {
        var sat, val;
        if (mode === "pastel") { sat = r.uniform(0.2, 0.45); val = r.uniform(0.93, 1.0); }
        else if (mode === "deep") { sat = r.uniform(0.5, 0.9); val = r.uniform(0.22, 0.55); }
        else { sat = r.uniform(0.75, 1.0); val = r.uniform(0.55, 1.0); }
        var c = C.hsvToRgb(C.pyMod(h0 + d * i, 1.0), sat, val);
        cols.push([trunc(c[0] * 255), trunc(c[1] * 255), trunc(c[2] * 255)]);
      }
      S.cols = cols;
    }
    function rng(a, b, st) { var o = []; for (var v = a; v < b; v += st) o.push(v); return o; }
    var papers = ["Off", "Off", "Off", "Off", "Off", "Lined", "Handwriting", "Grid", "Dots", "School"];
    S.smooth = r.choice([0, 0, 30, 60]); S.waves = r.randint(4, 12); S.wave = r.choice(rng(60, 190, 10));
    S.size = r.choice(rng(80, 135, 5)); S.big = r.choice(rng(70, 135, 5)); S.tiny = r.choice(rng(60, 150, 10));
    S.holo = r.choice([0, 0, 20, 40, 60]); S.glass = r.choice([0, 0, 0, 30, 50]); S.shine = r.choice([0, 25, 45]);
    S.chrome = r.choice([0, 0, 0, 40, 70]); S.glitter = r.choice([0, 0, 30, 60]);
    S.scan = r.choice([0, 0, 0, 50]); S.split = r.choice([0, 0, 0, 35]); S.glitch = r.choice([0, 0, 0, 0, 30]);
    S.grain = r.choice([0, 0, 20, 35]); S.vig = r.choice([0, 20, 35]); S.horizon = r.random() < 0.15;
    S.paper = r.choice(papers); S.paper_col = "Auto";
    S.pattern = r.choice(["Off", "Off", "Off", "Off", "Off"].concat(C.PATTERNS.slice(1))); S.pattern_col = "Auto";
    S.frame = r.choice(["Off", "Off", "Off", "Off", "Off", "Off"].concat(SURPRISE_FRAMES.slice(1))); S.frame_col = "Auto";
    return S;
  }
  // What Calm and Balanced may pick. [lo, hi, step] = a number from lo to hi, a list = one of these.
  var TAME = {
    Calm: {
      themes: "soft", palettes: ["pastel", "pastel", "deep"], spread: [0.03, 0.12], deep: [[0.35, 0.60], [0.30, 0.50]],
      big: [20, 40, 5], tiny: [0, 30, 5], size: [90, 130, 5], kinds: [2, 3],
      smooth: { any: [30, 60] }, waves: [4, 7, 1], wave: [50, 90, 10],
      holo: { any: [0, 0, 10, 20] }, shine: { any: [0, 15, 25] }, grain: { any: [0, 0, 10, 20] }, vig: { any: [0, 0, 15, 25] },
      glass: { any: [0] }, chrome: { any: [0] }, glitter: { any: [0] }, scan: { any: [0] }, split: { any: [0] }, glitch: { any: [0] }, horizon: 0.0,
      extras: [0, 0, 1],
      patterns: ["Polka dots", "Hearts", "Stars"], pattern_str: [10, 20, 5], pattern_size: [100, 160, 10],
      frames: ["Rounded card", "Scalloped", "Stitched", "Taped corners"], frame_w: [40, 70, 10],
      papers: ["Lined", "Dots", "Handwriting"], paper_str: [15, 25, 5], paper_thick: [70, 100, 10]
    },
    Balanced: {
      themes: "all", palettes: ["pastel", "pastel", "deep", "deep", "neon"], spread: [0.05, 0.17], deep: [[0.40, 0.75], [0.22, 0.52]],
      big: [40, 85, 5], tiny: [25, 85, 5], size: [85, 130, 5], kinds: [3, 5],
      smooth: { any: [0, 30, 30, 60] }, waves: [4, 9, 1], wave: [60, 140, 10],
      holo: { any: [0, 0, 20, 35] }, shine: { any: [0, 25, 35] }, grain: { any: [0, 0, 15, 25] }, vig: { any: [0, 15, 25] },
      glass: { any: [0, 0, 0, 0, 30] }, chrome: { any: [0, 0, 0, 0, 0, 40] }, glitter: { any: [0, 0, 0, 30] },
      scan: { any: [0, 0, 0, 0, 0, 0, 0, 30] }, split: { any: [0, 0, 0, 0, 0, 0, 0, 20] }, glitch: { any: [0, 0, 0, 0, 0, 0, 0, 0, 0, 20] }, horizon: 0.07,
      extras: [0, 1, 1, 2],
      patterns: C.PATTERNS.slice(1), pattern_str: [20, 40, 5], pattern_size: [80, 160, 10],
      frames: SURPRISE_FRAMES.slice(1), frame_w: [60, 110, 10],
      papers: C.PAPER_STYLES.slice(1), paper_str: [25, 40, 5], paper_thick: [80, 120, 10]
    }
  };
  var NEON_THEMES = ["cyberpunk", "arcade"], GENERIC_KINDS = ["Hearts", "Stars", "Sparkles & dots"];
  function num(r, spec) { return spec.any ? r.choice(spec.any) : r.randrange(spec[0], spec[1] + 1, spec[2]); }
  function tamePalette(r, T) {
    var mode = r.choice(T.palettes), hc = mode === "deep" ? r.uniform(0.40, 0.97) : r.random();
    var d = r.choice([-1, 1]) * r.uniform(T.spread[0], T.spread[1]), h0 = hc - d, cols = [];
    for (var i = 0; i < 3; i++) {
      var sat, val;
      if (mode === "pastel") { sat = r.uniform(0.18, 0.42); val = r.uniform(0.93, 1.0); }
      else if (mode === "deep") { sat = r.uniform(T.deep[0][0], T.deep[0][1]); val = r.uniform(T.deep[1][0], T.deep[1][1]); }
      else { sat = r.uniform(0.75, 1.0); val = r.uniform(0.55, 1.0); }
      var c = C.hsvToRgb(C.pyMod(h0 + d * i, 1.0), sat, val);
      cols.push([trunc(c[0] * 255), trunc(c[1] * 255), trunc(c[2] * 255)]);
    }
    return cols;
  }
  function tameKinds(r, world, lo, hi) {      // a few kinds - always at least one big sticker that belongs to the theme
    var kinds = C.WORLDS[world].slice(), withBig = kinds.filter(function (k) { return (C.BIG[k] || []).length; });
    var own = withBig.filter(function (k) { return GENERIC_KINDS.indexOf(k) < 0; });
    if (!own.length) own = withBig.length ? withBig : kinds;
    var first = r.choice(own), rest = kinds.filter(function (k) { return k !== first; });
    r.shuffle(rest);
    var chosen = [first].concat(rest.slice(0, r.randint(lo, hi) - 1));
    return kinds.filter(function (k) { return chosen.indexOf(k) >= 0; });
  }
  function tameExtras(r, T) {                 // pattern, frame and paper lines: mostly off, subtle when on, never pattern + paper
    var out = { pattern: "Off", pattern_col: "Auto", frame: "Off", frame_col: "Auto", paper: "Off", paper_col: "Auto" };
    var want = r.choice(T.extras), picked = [], order = ["pattern", "frame", "paper"];
    r.shuffle(order);
    order.forEach(function (name) {
      var clash = (name === "pattern" || name === "paper") && (picked.indexOf("pattern") >= 0 || picked.indexOf("paper") >= 0);
      if (picked.length < want && !clash) picked.push(name);
    });
    if (picked.indexOf("pattern") >= 0) { out.pattern = r.choice(T.patterns); out.pattern_str = num(r, T.pattern_str); out.pattern_size = num(r, T.pattern_size); }
    if (picked.indexOf("frame") >= 0) { out.frame = r.choice(T.frames); out.frame_w = num(r, T.frame_w); }
    if (picked.indexOf("paper") >= 0) { out.paper = r.choice(T.papers); out.paper_str = num(r, T.paper_str); out.paper_thick = num(r, T.paper_thick); }
    return out;
  }
  function tameSettings(S0, T) {              // a tidy new look; keeps size, name tag, logo, desk card, own stickers and calm zones
    var r = R, S = Object.assign({}, S0);
    var themes = C.THEME_NAMES.filter(function (n) { return T.themes === "all" || NEON_THEMES.indexOf(n) < 0; });
    S.base = r.choice(themes); S.cols = null; S.seed = r.randrange(1, 10000);
    if (r.random() < 0.45) S.cols = tamePalette(r, T);
    S.kinds = tameKinds(r, C.THEMES[S.base][0], T.kinds[0], T.kinds[1]);
    ["smooth", "waves", "wave", "size", "big", "tiny", "holo", "glass", "shine", "chrome", "glitter", "scan", "split", "glitch", "grain", "vig"]
      .forEach(function (key) { S[key] = num(r, T[key]); });
    S.horizon = r.random() < T.horizon;
    return Object.assign(S, tameExtras(r, T));
  }
  C.randomSettings = function (S0) {          // Surprise me! - S0.surprise_style says how wild (Calm is the default)
    var style = S0.surprise_style;
    if (style === "Wild") return wildSettings(S0);
    return tameSettings(S0, TAME[style] || TAME.Calm);
  };
  C.TAME = TAME;
})(CW);
