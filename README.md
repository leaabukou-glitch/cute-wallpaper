# Cute Wallpaper Maker

Make cute pastel wallpapers with stickers, waves and sparkles - as a picture, or as a **live wallpaper that moves**.

**Open it:** https://leaabukou-glitch.github.io/cute-wallpaper/

- 17 themes (pink, space, ocean, sakura, arcade, stationery ...) with their own stickers
- Surprise me! in three styles: Calm, Balanced or Wild
- holographic foil, glass, chrome, glitter, retro CRT looks, a synthwave sun
- big scenes behind the stickers that move in Live, made of the app's own stickers: kawaii skies (a smiling sun with
  turning rays and rising balloons, a castle on a floating cloud, candy land with sprinkles raining), landscapes that
  go from day to sunset to a starry night (hills sliding by, a seaside with a lighthouse), and little worlds at the
  bottom that sit inside the glitter jar (a snow village, an aquarium, a fairy garden). With a scene on there are
  fewer stickers (or as usual, or none). And synthwave scenes with a neon grid floor: the grid rolls toward you,
  a red galaxy turns, a neon city's windows blink, a moon goes round a ringed planet, stars twinkle around a smiling
  moon, northern lights wave over neon mountains, smiling clouds drift past a pastel rainbow (or just the synth sun)
- "My own mix": build a scene from parts - a sky (sun, day to night, galaxy, planet, moon, northern lights, rainbow...),
  something in the middle (clouds, balloons, cloud castle, neon city, hills, fish...), a ground (meadow, candy hills, snow
  village, seabed, fairy garden, seaside, neon grid...) and an extra on top (snow, sprinkles, fireflies, bubbles...)
- stickers up to 250%, and a few extra-big stickers if you like; outline colour (like the theme, white, pastel rainbow,
  neon, gold ...); the foil over everything, only the stickers or only the background; light and shade in each wave
- outline effects - rainbow, glossy, holographic, dichroic, neon glow - for the stickers, the name tag, the jar's
  trinkets and charms and the picture windows
- the wave edge (the light line along every wave's top): its colour (like the theme, white, neon green / cyan / pink,
  theme colours, your own ...), an effect (glossy, rainbow, holographic, dichroic), a neon glow and how thick it is
- new frames: a trading card (with the name tag's words on its name plate, at the bottom or on top), a game console,
  a retro TV, a fancy frame (gold, silver, rose gold, pink, lilac, mint, sky blue or rainbow; hearts, stars, flowers,
  moons, butterflies, the theme's stickers or your own pictures in its corners), each with a sheen (holographic,
  glossy, glitter, pearl, rainbow, dichroic);
- the pattern and the frame in any colour (a colour picker), and a sheen on the pattern too
- pride flag colours (trans, rainbow pride, lesbian, gay, bi, pan, nonbinary, genderfluid, genderqueer, agender,
  demigirl, demiboy, asexual, aromantic, aroace; real or pastel): the flag's colours become the gradient and its stripes
  the waves (Stripes: every wave one of the colours). Any 3 to 8 gradient colours of your own (+ a colour / - a colour)
  in the live wallpaper the frame can lie under the glitter jar's water
- writing-paper lines, patterns and frames, a name tag with a logo, a desk card with encouragements, a mood row and reminders;
  on a phone picture the tag and the card keep clear of the clock and the app dock, and the card steps out of the tag's way
- more sticky notes: a photo note (your photo or GIF on top, like an instant photo; the GIF plays in the live wallpaper),
  a heart, a cloud, an envelope and a ticket; a push pin, paperclip, bow, mini stickers or doodles on it; today's date
  and the week (English, Deutsch, Français - the live wallpaper writes the new date itself every day); mood faces
  can be the theme's stickers or your own pictures
- your own pictures as stickers (a PNG with a see-through background is cut out along its outline); "Show every one
  of my pictures" deals them like cards, so each of them shows before any comes again (Shuffle deals them anew). They
  are kept in the browser's own database (IndexedDB), so hundreds of them fit (pictures kept the old way, in
  localStorage, move over by themselves). The Mine tab is a library: every picture you added stays there, a tick says
  which ones this wallpaper uses (a favourite remembers the ticks), and only Delete takes a picture away
- make a sticker from a photo of a real one (Mine tab): cut out by itself (the table is learnt from the photo's edges;
  tap the sticker, drag a box, "how much to cut away"), as a circle or a rounded square, or along a line drawn round it
  with a finger (stickers on a sheet of the same colour); the colours put right (an orange lamp, a dim room: the
  sticker's whites become white), a cartoon look and a white sticker edge. One photo can give many stickers.
  Done by js/cutout.js, in the page - no AI, nothing uploaded
- even light for photos of real stickers: the light on a sticker is made even and neutral, as if it was scanned (its
  white or clear border shows how the light fell; that is taken out of the whole sticker). A check box does it to the
  pictures you add, "Even light" on a picture does one more pass each time, "Original" brings it back; the sticker
  maker does it too
- picture windows: up to three cut-outs (cloud, heart, star, circle, rounded square, arch, rainbow, flower) with your
  own picture or GIF inside - a GIF plays on the live wallpaper; the stickers keep out of them. Move each window by hand,
  and zoom and move the picture inside it. The pictures are kept
  in the browser's own database (IndexedDB) and are never part of links
- favourites, and links to a design
- Live: stickers bob, float, swim, flap and blink, the waves roll like the sea (or sway gently), bubbles / snow / petals
  drift by and glints twinkle; every sticker carries its own foil and shine as it moves
- Glitter jar (in Live): coloured water with shimmering light, glitter and cute holo sequins (stars, hearts, moons, flowers,
  dots, fish, butterflies, shells) that flutter down and settle on the bottom - and you can **shake it**: wiggle the mouse
  fast or click the picture, tap it, shake your phone, press the space bar, or let it shake itself once a loop.
  Bubbles: clear, pastel rainbow or in the glitter's colours; round, hearts, stars, little balloons or a mix.
  Water effects: a dichroic shimmer (cyan, magenta, gold - on the phone it shifts as you tilt it), a holographic shimmer drifting through it, colour-changing water (once round the rainbow a loop) and
  sparkles that twinkle in it (with a coloured glow); light rays shining down through it; floating glitter dust. The
  holographic water has soft swirls of rainbow flowing through it (like a soap bubble), the dichroic water big smooth
  bands of colour; both with twinkling glitter. The trinkets and sequins can float inside the water, so they take its
  colour, with a shine on them so they do not look too dark.
  Layers in the water: seven rainbow layers (or shades of the water's colour, or a pride flag's stripes) that lie level
  with the surface; a shake swirls them into marbled ribbons, then they float back into stripes. Glitter, sequins and
  trinkets can be in a flag's colours too.
  Depth of field (Soft / Dreamy) keeps the stickers sharp, softens the glitter behind them and turns a few pieces at the
  front glass into big round lights, like a camera's bokeh.
  Trinkets in the water: ice cream, jelly, gummy bears, keychains, plush bears and bunnies, little game consoles,
  cartridges and controllers (all our own designs), in mixed finishes (normal, clear, shiny, holo, glitter, pearl) - and
  your own pictures (from the Mine tab) can float in it too, as charms or as keychains with a ring

Everything happens in your browser. Your pictures and favourites stay there; nothing is uploaded.

## Live wallpaper on your desktop

In the **Live** tab:

- **Windows:** install the free app *Lively Wallpaper* (Microsoft Store), click *+* and paste the *live wallpaper link*.
- **Mac:** the free app *Plash* shows a website as the desktop background - paste the same link.
- **Phone or anywhere else:** *Make a looping video* (one loop, 16 to 48 seconds, MP4 or WebM) and use it with a video wallpaper app.

The link opens only the moving picture, filling the window (double-click for full screen). Own pictures are not part of links.
On the desktop the glitter jar shakes when the mouse reaches the wallpaper (in Lively that depends on its wallpaper input setting).

## How it is made

Plain HTML, CSS and JavaScript - no build step, no libraries. It also works offline when `index.html` is opened as a file.

| File | What it does |
| --- | --- |
| `js/py.js` | Python's random numbers (Mersenne Twister) and number rules, so the drawing matches the desktop app exactly |
| `js/pic.js` | the picture and the shapes the stickers are made of (signed distance shapes, soft edges) |
| `js/stickers.js` | every sticker, the themes and their worlds |
| `js/engine.js` | settings to picture: background, waves, paper, patterns, stickers, sheen, frames, tag, card, looks; Surprise me!; the live wallpaper's layers |
| `js/scenes.js` | the big synthwave scenes: their still layers, moving pictures, twinkling stars and rolling grid (the still picture is the start of the loop) |
| `js/live.js` | the live wallpaper player (movement, particles, twinkles, light sweep, video recording) |
| `js/trinkets.js` | the trinkets that can float in the glitter jar (drawn on a canvas, in the jar's colours) |
| `js/jar.js` | the glitter jar: water, glitter, sequins, trinkets, bubbles and shaking (mouse, touch, phone motion, keys) |
| `js/android.js` | only used inside the Android app (it bundles this page): hands the live wallpaper to the phone as its real wallpaper, saves downloads |
| `js/worker.js` | draws in the background so the page never freezes |
| `js/app.js` | the page: controls, preview, favourites, own pictures, downloads, links |

The engine is a port of the desktop app `cute_wallpaper_mega.py` (with `_ultra`, `_pro`, `_worlds`, `_stationery`, `cute_wallpaper.py`).
The same settings and picture number give the **same picture, pixel for pixel** - checked by rendering test settings in Python
and comparing every pixel in Chrome (14 of 14 test pictures identical, 120 of 120 surprise settings identical).
Only in the web app (the desktop app does not have them): the scenes, the big stickers, the card's middle spots, the new
note papers, decorations, date and sticker faces, the up / down sliders, and the phone placement of the tag and card. All but the last change nothing at their defaults; the
phone placement is on by default, so the tests switch it off (`phone_safe: false`).
The favourites file is the same format as the desktop app's `cute_wallpaper_favourites.json`.

Every movement in the live wallpaper repeats a whole number of times per loop (24 seconds at normal speed), so a recorded
video loops without a jump. The same design always gets the same dance. The glitter jar works out every flake's path from
the time since the last shake; when it shakes itself, it does so at the start of each loop and everything has settled again
before the loop ends, so the video still loops without a jump.
