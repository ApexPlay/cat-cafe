# Cat Cafe redesign: "Storybook teahouse at golden hour"

Design only. Rules in `js/sim.js` do not change, and neither do save keys or existing save fields.
All canvas sizes are in logical units (the 640x420 sim space). `(0,0)` in a drawing recipe is the entity's anchor, +y is down.

## 1. What is weak today

- **Everything is tan.** Floor, runners, rug, wall, frame and page share one beige, so cats and guests do not stand out.
- **People are heads behind tables.** No arms or hands, dot eyes, a cap of hair, near-identical bodies. They pop in and out. The server is drawn in another style.
- **Cats are small with tiny faces.** Name labels collide ("Pudding/Biscuit") and get covered by tables and bubbles.
- **Order bubbles sit above heads**, so row 1 covers the counter and row 2 covers the row 1 tables.
- **The shop hides the cafe.** On a laptop it covers tables 4 and 8 while about 180px each side is empty. On a phone the cafe is a 366x240 strip; with the shop closed half the screen is blank.
- **The home screen is an emoji on a gradient**, with no picture of the game and mismatched buttons.
- **Emoji icons** clash with the ink artwork and change with each device.
- **Help is one toast.** Mood, tips, hearts-to-coins, reputation and ranks are never explained.
- **Access:** patience legend is colour-only, 10px canvas text is about 6px on a phone, phone icon buttons are 32px, white on `#c96d4b` is 3.6:1, the canvas ignores reduced motion, and Restart sits beside Pause.

## 2. Art direction

Hand-inked storybook, kept airy and soft: warm afternoon light, pale cream and beige, a light plank floor, lots of breathing room, and chunky rounded figures with big readable faces in soft pastels.

### Palette (`js/ink.js` export `PAL`; the same values become CSS variables)

| Role | Hex | Role | Hex |
|---|---|---|---|
| ink (outline, canvas text) | `#7f6454` | caramel (accent) | `#9b7054` |
| ink soft (inner lines) | `#91725e` | honey | `#d0a56e` |
| paper (surfaces) | `#fffaf0` | cream | `#f5e6cc` |
| page background | `#f6ecdc` | rose deep | `#a86a55` |
| plaster wall | `#faf2e4` to `#f0e2cb` | rose | `#de9c87` |
| floor light / dark | `#ede0c9` / `#d9c19c` | blush | `#fbe4da` |
| walnut light / dark | `#b48567` / `#906a54` | soft border (HUD, cards) | `#e3d7c4` |
| peach (buttons, CSS `--terracotta`) | `#f3cbb6` | shadow | `rgba(140,110,86,.13)` |
| leaf / leaf ink / pale | `#87a271` / `#687a54` / `#e9f4e7` | sky | `#cfe6e6` |

Keep contrast soft: darks are light warm wood or taupe, accents are muted, and there are no large dark-brown masses. Shading is flat and gentle (`shade()` darkens at 60% strength). HTML text needs 4.5:1 at small sizes, so CSS uses deeper text tones than the canvas (`--ink #614b3f`, `--ink-soft #7b6355`, `--gold-ink #80591a`, `--leaf-ink #4a6e48`). Buttons are peach with ink text, never white text on a deep fill.

### Line, light and shape

- **Outline** `ink`, round caps and joins: silhouettes 2.0, limbs and props 1.6, inner detail 1.0 in ink soft. Never pure black.
- **Three tones per form:** base; one shade shape (base darkened 14%) on the lower right; one highlight (base lightened 16%) on the upper left. Use flat shapes, or a gradient only inside a cached sprite.
- **Light** comes from the window at upper right. Floor shadows are flat ellipses offset (-4,+3).
- **Shape:** no plain rectangles. Straight edges bow by 1-2 units (quadratic curves), corners are at least 5, and silhouettes are asymmetric.
- **Backdrop stays quiet:** floor and wall details use at most 12% contrast, no ink outline. Outlines belong to things that matter.

## 3. World and camera

The sim space stays 640x420, but the room is painted larger: `WORLD = {x:0, y:-96, w:640, h:600}` (y from -96 to 504). The extra is taller wall above and more floor below.

`main.js` picks a view rect and sets the transform from it:

- Wide layouts: `{x:0, y:-40, w:640, h:460}`.
- Phone portrait: `x:24, w:592`, `h = clamp(460, 592 * availH / availW, 590)`, `y = -40 - (h-460)*0.4`.

Pointer to game: `gx = view.x + (px - rect.left) * view.w / rect.width`, and the same for y.

## 4. People (`js/people.js`)

One rig for guests, server and barista. Chibi, about 2.6 heads tall. **Anchor for seated guests is the table centre** (`TABLE_SPOTS`); for standing figures it is the point between the feet.

### Seated guest, back layer (drawn after the chair, before the table)

1. **Torso:** bell shape. Start (-9,-36), curve to (-19,-20), then (-20,-8), across to (20,-8), mirror up. Outfit colour. Body types scale x by 0.9 / 1.0 / 1.14.
2. **Neck:** 7 wide, y -39 to -34, skin shade tone.
3. **Back hair** (long, bun, puffs, braids), before the head.
4. **Head:** centre (0,-50), a soft egg 28 wide and 26 high, widest at y -47 (cheeks), drawn with 4 beziers. Ears: circles r 3 at (±14,-48).
5. **Face** (live, not cached): see the table below.
6. **Front hair** 2.5 outside the skull with an uneven fringe of 3-4 scallops, plus one highlight arc from (-9,-60) to (2,-62), 1.6 wide.
7. **Accessory.**

### Seated guest, front layer (after the table top)

Arms are 6-wide strokes in outfit colour over an 8.5-wide ink stroke, shoulder (±15,-29) to elbow (±21,-20) to hand (±12,-15). Hands are r 3.6 skin circles with ink 1.4.

- waiting: both hands resting; past half patience, one hand props the chin (hand at (9,-37)).
- impatient: one hand taps the table (2 units, 5 Hz).
- eating: both hands hold the item at (0,-22). Every 2.4s it lifts to the mouth over 0.35s, holds 0.3s, returns.
- charmed: one arm reaches 8 units toward the nearest boosting cat.

### Faces

Eyes at (±5.5,-48): ink ovals 2.1 x 2.9 (half sizes) with a white dot r 0.9 at upper left. Brows 5 long, 1.5 thick, at y -54.5. Nose: 1.5 stroke at y -44.5. Cheeks: `#e8806f` at 35%, ovals 3.2x2 at (±9.5,-43). Mouth at y -40.5.

| State | Eyes | Brows | Mouth | Extra |
|---|---|---|---|---|
| Calm (patience >= .5) | open, blink every 3-5s for .12s | relaxed arc | small smile, 6 wide | |
| Waiting (.25-.5) | pupils glance ±1.4 | one raised 1.5 | flat, slightly skewed | chin on hand |
| Impatient (< .25) | half lids | inner ends down 2.5 | wavy frown | sweat drop at (13,-58), finger tapping |
| Eating | closed happy arcs | up 1 | chewing, or "o" when sipping | cheeks 60% |
| Charmed (cat bonus > .25) | sparkle: 2 white dots | up 1 | open smile, 7x4, rose tongue | small heart by cheek |
| Leaving unhappy | half lids | inner ends down | frown | grey scribble puff |

### Variety: `guestLook(id)`

Pure function of the id: hash with `Math.imul(id, 2654435761) >>> 0` and take different bits per field.

- Skin (6): `#fbdcc4 #f0c19c #dca377 #bd7f55 #935a3b #683d2a`.
- Hair colour (7): `#2b2120 #4b2f24 #7b4a2b #b5673a #d9a55b #b9b2ab #8c4a5e`.
- Hair style (9): bob, crop, long wave, high bun, two puffs, curls, side part, twin braids, hijab (uses an outfit colour, no hair drawn).
- Outfit (7), colour plus pattern: blue-grey dungarees, rose stripes, mustard knit with collar, sage cardigan, lilac hoodie, cream blouse with dots, slate with scarf. Colours `#8a9db4 #d98f84 #dcae5c #9bb89a #b39cb8 #f3e3c6 #7d98b3`.
- Accessory (7): none x2, round glasses, beanie, beret, headphones, flower clip. Hats never go on bun, puffs or hijab: use none.
- Beard on 1 in 8, only with crop, side part or curls.

### Server and barista

Same head and face. **Standing rig:** feet y 0, legs 6-wide strokes to y -16, torso y -16 to -38, head centre y -51, total 66.

- **Server:** auburn hair in a low ponytail that swings, caramel shirt, cream apron with a paw pocket, gold neckerchief. Carries a round tray (ellipse 13x4) at shoulder height with the ordered drink on it while moving to a table. Walk: legs swing ±6 at 9 rad/s, bob 1.8, lean 4 degrees in `dir`. Idle: weight shift, blink, tray under the arm.
- **Barista:** behind the counter at (108,29) as the clip line, head centre (108,2), broad build, short beard, rolled sleeves, terracotta apron, flat cap with cat ears. Loop from `clock`: 0-40% grinds (hand on lever), 40-80% pours milk, 80-100% lifts the finished cup; a wave when `wave > 0`. The timer ring becomes a r 9 cup icon filling from the bottom at (150,8).

### Arriving and leaving (visual only, `js/actors.js`)

The sim seats guests at once, so this must never delay play. `syncActors` compares customer ids each frame.

- **New id:** walk from the door (250,84) along y 98 to the column gap, then to the seat, with total time fixed at 0.8s, then a 0.15s sit squash. The bubble pops in at 0.45s. The table can be tapped or served from the keyboard from frame one; if served early, snap to the seat.
- **Id gone:** keep a ghost copy for 1.0s walking to the door, then fade 0.2s. Last state `eating` means happy (wave, small heart); `waiting` means unhappy (scribble puff, faster). Ghosts are never targets.
- **On load, after offline catch-up and for reduced motion:** no walking; 0.15s fade at the seat.

## 5. Cats (`js/cats.js`)

Overall 1.3x today's size. Anchor = `c.x, c.y`; paws rest at y +12. All recipes face right; flip with `facing`.

**Sit/stand base**
- Body: pear 34 long, 23 high, centre (-3,1), heavier at the rear.
- Head: centre (11,-10), wide rounded shape 26 x 22, flat on top, cheeks widest at y -7.
- Ears: curved triangles 9 wide, 10 high at (3,-19) and (18,-19), tip radius 1.5, inner ear in `ear`.
- Eyes: (6,-10) and (16,-10), ovals 2.9 x 3.5 half size, iris colour, ink pupil 1.7 x 2.8, white dot r 1.1. Dark coats get a 0.8 pale rim.
- Nose: rose rounded triangle 3 wide at (11.5,-6). Mouth: a "w" 6 wide. Two whiskers each side, 8 long, 0.9 thick. Cheeks 25%.
- Paws: four, 6x4.5 ovals with two toe ticks. Tail: tapered stroke from 7 to 4 with a curled tip, 24 long.
- Collar: 2.5 wide in the collar colour with a gold bell r 2.

**Silhouette and coat (names and base colours as `CAT_BREEDS` today)**

| Cat | Coat | Shape twist | Eyes |
|---|---|---|---|
| Mochi | cream calico, 3 organic patches | round, short tail | `#d9952a` |
| Biscuit | ginger tabby, forehead M, 4 stripes | largest, ringed tail | `#6f9a4e` |
| Pudding | caramel, one big spot over an eye | chubby (body x1.1), folded ears | `#a8662a` |
| Miso | siamese mask, dark ears, paws, tail | slim, long tail | `#4e9ccf` |
| Tofu | snow white | long fur: scalloped ruff, plume tail | one blue, one gold |
| Nori | tuxedo, white bib and socks | sleek, tall ears | `#e2c23c` |
| Waffles | cinnamon tabby, waffle grid on back | kitten: body x0.88, head x1.05 | `#5fa08a` |
| Bean | Russian blue, silver sheen | round cheeks, thick tail | `#8cc26a` |

**Poses**

| When | Pose |
|---|---|
| walking | diagonal leg pairs swing ±4.5 at 10 rad/s, tail up in a question mark, head bob 1.2 |
| paused under 0.25s | sit: body upright 20x26, front paws together, tail wrapped |
| paused longer, by `id % 4` | loaf, washing a paw, belly-up, stretch (rump up 5) |
| on a bed | curled: 32x20 crescent, tail over nose, closed eyes, breathing 3%, "z" drifting up every 2s |
| on the sill | loaf seen from behind, tail hanging 14 and swaying, head turning every 6s |
| at the plant | peeks from the right side as now (clip kept), eyes 1.15x |
| mood < 25 | sulk: ears turned out 25 degrees, half lids, flat mouth, tail thumping, small scribble above |
| mood > 80 | closed-arc smile every other blink, tail tip vibrating |
| being petted (`squish`) | squash as now, closed eyes, head pushes up 3, hearts |

**Labels:** no permanent names. Show the name chip (paper pill, 13px bold ink) when hovered, for 2s after petting, and when its roster row is focused. A cat at 9/10 affection shows a small heart, drawn 9/10 filled, above its head.

**Boosting a table:** three small gold paw prints appear in turn along the line from cat to table, replacing the dashed line.

## 6. Room, furniture and orders (`js/art.js`, `js/props.js`)

Static layer covers all of `WORLD`. The wall/floor line stays at y 72, so every perch and bed still lands correctly.

- **Wall (-96 to 72):** pale cream wash with soft blooms, a slim picture rail at y -34 and a light wood wainscot (`#dec4a2` to `#cca87e`) from y 44. No bunting or stencil.
- **Door (new), x 226-274, y -14 to 74:** arched door, round window, brass handle, a bell above, "OPEN" cat sign, half-round beige mat at (250,82). It replaces the floor plant there. Warm light glows in the window.
- **Counter (x 16-212, y 29-70):** walnut with rounded ends and three bowed tongue-and-groove panels, cream marble top. Above it an arched shelf at y -20 with jars, cups and a trailing plant, and a hand-lettered menu board showing the unlocked drinks as small icons. Espresso machine is copper with a round boiler.
- **Window (450-562):** arched top reaching y -30; layered hills, a small town, two clouds, and a sill cushion in soft rose. Curtains from decor 2 as now.
- **Portraits:** three different frames (oval, arch, scalloped), Mochi, Nori and Biscuit in the new style.
- **Floor:** long pale wood planks (26 high, 112 long), soft sun wash and a gentle shade at the top. No vignette.
- **Rugs:** beige runners under the tables and a beige oval lounge rug with a paw motif. The space below y 420 holds a low bookshelf and a big fern, with breathing room around them.
- **Upgrades must be seen:** keep the current decor, treats, toys, espresso and chairs thresholds; add one visible prop per level, so each purchase changes the room.

**Tables:** keep position and shape order. Half width 38 (round 30, square 31). Walnut top with one grain curve and an edge 5 deep, a turned pedestal (3 curves) and three paw feet. A scalloped cream doily is the centre. Empty table: a small standing card with the number. Occupied: number tag at (0,25), 13px bold.

**Chairs:** rounded bentwood back 40 wide, top y -60, two curved spindles, cushion colour by level: 0 bare wood, 1-2 sage, 3-4 terracotta, 5 rose with gold piping.

**Drinks:** redraw all six at 1.25x with ink 1.6: coffee (caramel cup, steam), tea (glass pot with leaves), cake (strawberry slice), latte (cup from above, cat latte art), boba (lidded cup, pearls, straw), parfait (tall glass, 3 layers, cherry). Each must read as a silhouette.

**Order bubble:** moved **beside** the head, so nothing behind is covered. Centre `(tx+37, ty-60)`, a soft blob 34x34 with a tail to the left, and the drink icon at 1.1x.
- The patience ring runs around the edge, 3.5 thick, on a `#e3cfae` track, emptying clockwise.
- The state has a shape as well as a colour: calm = plain ring; waiting = a badge with three dots at the upper right; impatient = a badge with "!" , a zigzag bubble edge, and a shake of 1.5.
- Hover or keyboard focus: 1.08x with a 2-unit caramel outline.
- Hit area in `findTarget`: `dx` -40 to +58, `dy` -84 to +18.
- Eating: no bubble. A tip badge ("+17%" with a paw) shows at (37,-60) while a cat helps.

**Light:** window beam is pre-rendered sprites. Live extras: 8 dust motes, 2 steam curls, fairy lights fading between two pre-drawn frames.

## 7. Interface

### Style

Cream cards, 1.5px soft border (`#d4c3aa`), radius `20px 18px 22px 16px`, soft shadow `0 3px 10px rgba(70,50,39,.09)`. Buttons are 48px high, terracotta, with a 4px darker lower edge (`#7f321b`) that presses in. Secondary buttons: cream with a soft border. Focus: 3px caramel ring, offset 2. Existing rounded font stack; body 15px, minimum 13px. **No emoji in the interface:** use `js/icons.js` SVG (24px grid, 2px ink stroke, one fill colour).

Icons: coin, star, paw, heart, cup, chair, table, barista, server, yarn, plant, fish, espresso, menu, help, sound-on, sound-off, pause, play, home, restart, close, lock, check, arrow. `icon.svg` becomes Mochi's face in a teacup.

### Layouts

**Wide (1100px and up): the shop is always open beside the cafe.**
```
[logo  Cat Haven ★52 ▓▓▓░ next rank]      [coins 907][cats 6/8]   [? help][sound][pause]
[ cafe canvas, as large as fits        ] [ shop, 340px: tabs, goal card, scrolling list  ]
```
At 1366x768 the canvas is about 960x690. The footer legend goes; its content moves to Help. Tip bonus shows on the tables.

**641-1099px:** canvas plus the existing drawer and tabs, restyled. The drawer is at most 340px wide and closes on Esc or an outside tap.

**Phone (640px and below):** HUD in one 56px row (coins, star with rank bar, cats, help, pause; sound moves to the pause sheet). Canvas is full width. The shop fills the rest of the screen and is always open, with the 56px tab bar fixed at the bottom plus `env(safe-area-inset-bottom)`. Height left for the canvas = screen - 56 - 56 - 240 minimum for the shop. Phone landscape uses the 641px layout.

### Shop

- **Goal card** pinned at the top: the current "Best next buy", its cost and a progress bar ("Adopt Waffles: 907 / 930"). Tapping it opens that tab and highlights the row.
- **Upgrade rows:** 44px drawn icon, name, one plain line of effect ("Guests wait 32s, then 37s"), level paws (filled/empty), price button. Cannot afford: the button stays readable, shows "13 more" and a lock, and has `aria-disabled`.
- **Menu:** drink art, sale price, unlocked check.
- **Cats:** live portrait, name and breed, mood as a face plus word (Sulky under 25, Content, Happy over 80), affection as 10 small hearts, "Pet" button 44px. Heading line: "10 hearts = +4 coins".
- Buying: the row pops, coins fly from the counter, and the new item in the room gets a sparkle.

### Home screen

The real room, drawn once to a canvas at the current upgrade level, fills the screen with a 1.15x crop. A paper sign hangs on two ropes from the top: SVG hand-lettered "Cat Cafe" (letters as paths, the C holding a tail), rank and stats. Under it "Open the cafe" / "Continue" (primary, 56px), "How to play", and "New cafe" (secondary, only if a save exists). Two of the player's own cats sit on the sign and blink. Version number small at the bottom; key hints only with a fine pointer.

### How to play and first steps

**Help sheet** (from home, the `?` button, and the pause sheet; pauses the game). Six cards with small drawings:
1. Guests order in a bubble. Tap it to serve.
2. The ring shows patience: plain, then dots, then "!". If it empties they leave and you lose 1 star.
3. Pet cats to lift their mood. Mood falls slowly.
4. A happy cat near a table adds a tip. Paw prints show who is helping.
5. Each time a cat reaches 10 hearts it brings coins.
6. Stars bring guests faster and raise your rank: Cozy Corner, Neighborhood Gem 12, Cat Haven 30, Legendary 60.

**First steps**, one at a time, with a drawn paw pointing at the real target: serve a guest, pet a cat, buy something. Each ends when done, never blocks play, and has "Skip". Keep using `didServe` and `didPet`, and add only `didBuy` and `skippedTips` to the meta record. If a save has `served > 0`, treat serve and buy as done.

### Pause sheet

Resume, How to play, Sound, Home, Restart (kept away from the others, still confirmed by the reset dialog), plus lifetime served.

### Feedback

| Event | Effect |
|---|---|
| serve | drink flies in 0.45s, cup lands with a 3-dot splash, guest perks up |
| paid | 3 coin sprites arc to the HUD coin, number counts up over 0.4s, "+17" in 15px bold gold ink on a paper outline |
| pet | drawn hearts (path, not a glyph), one per tap, plus "4/10" beside the name chip |
| 10 hearts | the cat hops, heart burst, coins |
| rank up | ribbon across the canvas for 2.2s, 24 paper confetti |
| guest lost | scribble puff, "-1" with a star; no screen shake |
| tap on nothing | small paw print fades over 0.4s |

`s.fx` text from the sim is mapped to these drawings; the sim text itself is unchanged.

### Accessibility

- Every state has a shape or word as well as a colour. Touch targets are 44px or more, 8px apart.
- Canvas text is at least 13 units, and on phones is scaled so it never shows below 11 CSS px.
- `prefers-reduced-motion` (watched live): no walking in, bobbing, confetti, shaking or parallax. Faces, rings and fades stay.
- A visually hidden `aria-live="polite"` region reports: new order with table number, guest impatient, purchase, rank up. At most one message per 2s.
- Help, pause and reset are `role="dialog"`, trap focus, and close on Esc. All current keys stay; add `H` for help.

## 8. Performance budget

Baseline measured on the current game in headless Edge with software drawing, busy cafe: laptop median 33 ms, p95 50 ms; phone median 50 ms, p95 83 ms. **The redesign must not exceed these; target 25% lower.** Compare on the same machine with the same scene.

- Static room: one offscreen canvas of `WORLD` at scale 2, rebuilt only when decor, treats, toys, espresso or menu change. Draw only the visible crop.
- Guests: cached back sprite (torso, head, hair, accessory) per look; cats: cached body per breed and pose. Sprite scale 3. Faces, arms, legs and tails are drawn live with flat fills. Guest cache is limited to 24 looks, oldest dropped.
- Tables, chairs, drinks, bubble shapes, glows: cached.
- Per frame: no `create*Gradient`, `shadowBlur`, `filter`, `getElementById`, or `innerHTML`. Reuse the drawables array; index customers by table once.
- Paper grain is baked into the room and sprites, and the full-screen grain pass goes.
- HUD and shop write to the DOM only when a value changes. The progress of the goal card updates at most 4 times a second.
- Home, help and pause: the canvas draws at 10 fps or less. Particles capped at 60.

## 9. Work packages

### Step 0: split first (one agent, alone, commit before the rest starts)

Move code, do not restyle; the game must look the same as before (screenshots before and after). Create these files with **exactly** these exports:

```js
// js/ink.js: shared, frozen after step 0 (ask the coordinator before changing it)
export const PAL, INK, CAST_SHADOW, WORLD;          // WORLD = {x:0,y:-96,w:640,h:600}
export function washGrad(g, x, y, h, top, bot);
export function shade(hex, amount);                 // replaces shadeHex, same maths
export function inkPath(g, fill, lineWidth = 2);    // fill + ink stroke of the current path
export function heartPath(g, x, y, size);
export function sprite(key, w, h, draw, scale = 3); // cached canvas; draw(g) in logical units
export function dropSprites(prefix);

// ui passed to character functions
// ui = { time, reduced, hovered }  time in seconds, reduced and hovered are booleans

// js/people.js
export function guestLook(id);
export function drawGuestBack(ctx, x, y, guest, ui);   // guest = {id, state, f, charmed, item, reach}
export function drawGuestFront(ctx, x, y, guest, ui);  // f = patience 0..1, reach = {x,y} or null
export function drawGuestWalking(ctx, x, y, guest, dir, mood, ui); // mood 'arrive' | 'happy' | 'unhappy'
export function drawServer(ctx, waiter, carriedItem, ui);          // carriedItem = menu id or null
export function drawBarista(ctx, clock, wave, level, ui);          // clock 0..1

// js/actors.js
export function createActors();                          // -> {seats: Map, ghosts: [], primed: false}
export function syncActors(actors, customers, dt, reduced);
export function seatState(actors, id);                   // -> {seated, x, y, dir, bubble: 0..1}
export function ghostList(actors);                       // -> [{guest, x, y, dir, mood, alpha}]

// js/cats.js
export const CAT_BREEDS;
export function getBreed(cat);
export function drawCat(ctx, cat, visual, ui);           // visual = {facing, squish, petted}
export function drawCatOverlay(ctx, cat, visual, ui);
export function drawCatPortrait(ctx, cat, x, y, size, ui); // head only, centred

// js/props.js
export function drawChair(ctx, x, y, level, ui);
export function drawTable(ctx, i, x, y, occupied, ui);
export function drawDrinkIcon(ctx, itemId, x, y, scale);
export function drawOrderBubble(ctx, x, y, order, ui);   // order = {id, item, f, pop: 0..1}
export function drawTipBadge(ctx, x, y, percent, ui);
export function drawPawTrail(ctx, x0, y0, x1, y1, ui);

// js/art.js (existing, trimmed)
export function drawCachedRoom(ctx, up, menu);           // paints all of WORLD
export function drawRoomAtmosphere(ctx, up, ui);         // no barista any more

// js/fx.js: hearts, ripples, flying drinks, floating text, confetti
export function createFx();
export function addFx(fx, kind, x, y, data);
export function updateFx(fx, dt);
export function drawFx(ctx, fx, ui);
```

Step 0 also:
- Adds the camera of section 3 to `main.js`, for now with the view `{0,0,640,420}`. Extra room area may be plain wall and floor.
- Writes `render()` to this order: room, atmosphere, barista; paw trails; then sorted by y: (chair, guest back, table, guest front), cats, server, walking guests and ghosts; then cat overlays, bubbles, tip badges, fx. Restyling later happens inside the modules only.
- Before step 0's own art exists, `actors.js` may return "seated" at once, and `drawCatPortrait`, `drawGuestWalking` and `drawPawTrail` may be simple working versions.
- Adds an import map in `index.html` before the module script, mapping `./js/ink.js`, `people`, `actors`, `cats`, `props`, `art`, `fx`, `icons`, `audio`, `sim` to the same path with `?v=14`. Without it a cached old module could break the new `main.js`. Creates `js/icons.js` with `export function icon(name, size = 24)`.

### Step 1: three packages in parallel, one worktree each, branched from step 0

| Package | Owns only these files | Builds | Done when |
|---|---|---|---|
| **A Characters** | `js/people.js`, `js/actors.js`, `js/cats.js` | Sections 4 and 5 | 12 guest ids look clearly different; all 6 faces, 8 cats and all poses checked on a contact sheet (kept out of the repo) |
| **B Room and props** | `js/art.js`, `js/props.js` | Section 6 | Room fills `WORLD`; levels 0 and max checked; six drinks readable at phone size |
| **C Interface** | `index.html`, `css/style.css`, `js/main.js`, `js/fx.js`, `js/icons.js`, `icon.svg` | Sections 3 (final views), 7, new hit area, reduced motion | 1366x768, 900x700, 390x844 and 844x390 have no overflow; every action works by touch and keyboard |

Nobody edits `js/sim.js`, `js/ink.js`, `js/audio.js` or `tests/`. A helper needed by one package lives in its own file. Signatures do not change; if one is wrong, stop and tell the coordinator.

### Step 2: join (one agent)

1. Merge A, B, then C. No conflicts are expected, since the files do not overlap.
2. Check the seams: guest hands on the table edge, bubble beside the head, cats on every perch, door aligned with the walking path.
3. Bump `style.css?v=29`, `main.js?v=14` and the import map together.
4. Run `npm test`, load an existing save (key `cat-cafe-save-1`), then measure frame times against section 8.
5. Update the file list in `CLAUDE.md` if it names files that moved.

If time is short, drop in this order: phone room extension props, confetti, washing and stretch poses, counter shelf details. Do not drop faces, arms, the side bubble, the docked shop or the help sheet.
