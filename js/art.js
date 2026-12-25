// The teahouse room: one cached layer covering all of WORLD, plus a few live extras.
// Light comes from the window at the upper right.
import { PAL, WORLD, CAST_SHADOW as SHADOW, shade, washGrad, inkPath, heartPath, sprite } from './ink.js';
import { drawDrinkIcon } from './props.js';

export const INK = PAL.ink;
export const CAST_SHADOW = SHADOW;

const SCALE = 2;
const TAU = Math.PI * 2;
const dark = c => shade(c, -28);
const light = c => shade(c, 30);
// honey oak for scratching posts and cat trees, apart from the rosy walnut furniture
const POST_OAK = '#cc9a66', OAK_ROPE = '#e8c592', OAK_LINE = '#ac7a4c';
let roomCache = null;
let roomKey = '';

function makeRng(seed = 1337) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

// ---- small drawing helpers ----

function oval(g, x, y, rx, ry, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, TAU);
}

function fill(g, colour) {
  g.fillStyle = colour;
  g.fill();
}

function stroke(g, colour, width) {
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.stroke();
}

function blob(g, x, y, rx, ry, colour, lw = 1.6, rot = 0) {
  oval(g, x, y, rx, ry, rot);
  if (lw) inkPath(g, colour, lw);
  else fill(g, colour);
}

const shadow = (g, x, y, rx, ry) => blob(g, x - 4, y + 3, rx, ry, SHADOW, 0);

// rectangle with rounded corners and gently bowed edges
function soft(g, x, y, w, h, r = 6, bow = 1.2) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + r, y);
  g.quadraticCurveTo(x + w / 2, y - bow, x + w - r, y);
  g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.quadraticCurveTo(x + w + bow, y + h / 2, x + w, y + h - r);
  g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.quadraticCurveTo(x + w / 2, y + h + bow, x + r, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.quadraticCurveTo(x - bow, y + h / 2, x, y + r);
  g.quadraticCurveTo(x, y, x + r, y);
  g.closePath();
}

function box(g, x, y, w, h, r, colour, lw = 1.6, bow) {
  soft(g, x, y, w, h, r, bow);
  if (lw) inkPath(g, colour, lw);
  else fill(g, colour);
}

function line(g, pts, colour, width) {
  g.beginPath();
  g.moveTo(pts[0], pts[1]);
  if (pts.length === 4) g.lineTo(pts[2], pts[3]);
  else if (pts.length === 6) g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]);
  else g.bezierCurveTo(pts[2], pts[3], pts[4], pts[5], pts[6], pts[7]);
  stroke(g, colour, width);
}

function leaf(g, x, y, len, angle, colour, lw = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(len * 0.45, -len * 0.42, len, 0);
  g.quadraticCurveTo(len * 0.45, len * 0.42, 0, 0);
  if (lw) inkPath(g, colour, lw);
  else fill(g, colour);
  g.restore();
}

function pot(g, x, y, w, colour) {
  const h = w * 0.8;
  g.beginPath();
  g.moveTo(x - w / 2, y);
  g.quadraticCurveTo(x - w * 0.46, y + h, x - w * 0.28, y + h);
  g.quadraticCurveTo(x, y + h + 2, x + w * 0.28, y + h);
  g.quadraticCurveTo(x + w * 0.46, y + h, x + w / 2, y);
  g.closePath();
  inkPath(g, colour, 1.6);
  box(g, x - w / 2 - 2, y - 3, w + 4, 5, 2.5, light(colour), 1.4, 0.6);
}

function cushion(g, x, y, rx, ry, colour) {
  shadow(g, x, y + 2, rx, ry);
  blob(g, x, y, rx, ry, dark(colour), 2);
  blob(g, x, y - ry * 0.2, rx * 0.82, ry * 0.68, colour, 1);
  blob(g, x - rx * 0.3, y - ry * 0.45, rx * 0.3, ry * 0.2, light(colour), 0);
  blob(g, x, y - ry * 0.2, 1.8, 1.4, dark(colour), 0);
}

function yarn(g, x, y, r, colour) {
  shadow(g, x, y + r * 0.8, r * 1.1, r * 0.4);
  blob(g, x, y, r, r, colour, 1.6);
  for (const [a, b] of [[-0.7, 0.2], [0, 0.7], [0.6, -0.1]]) {
    line(g, [x - r * 0.8, y + r * a * 0.5, x + r * b, y - r, x + r * 0.8, y + r * a], light(colour), 1);
  }
  line(g, [x + r * 0.6, y + r * 0.7, x + r * 2, y + r * 1.4, x + r * 1.6, y + r * 0.1, x + r * 2.8, y + r * 0.6], colour, 1.2);
}

// ---- wall ----

const RAIL = -34;

// ---- themes ----

// what js/themes.js lookOf() returns; the default paints the room as it always was
const DEFAULT_LOOK = { theme: 'cream', tier: 0 };
// room woods: a deeper walnut for the counter and door, honey oak for the shelving
const WALNUT = '#ab776b', WALNUT_PANEL = '#8f5b58', OAK = '#e3b681', OAK_BOARD = '#d29f6b', OAK_DARK = '#a8774f';
const POWDER = '#cde1f4';
const ROOM_THEMES = {
  cream: { wall: [PAL.plasterTop, PAL.plaster], sky: POWDER, hills: ['#b3d9c9', '#a2caba', '#88b6a3'], side: [POWDER, '#b7dbc0', '#aad2b6'] },
  autumn: { wall: ['#f3e3d0', '#ead5bd'], sky: '#d3dadb', hills: ['#c9c6a8', '#bdb89c', '#a9a78a'], side: ['#d3dadb', '#d8ab85', '#cf9a76'] },
  winter: { wall: ['#e9ecec', '#dbe2e4'], sky: '#dfe7ec', hills: ['#f4f6f5', '#f4f6f5', '#f4f6f5'], side: ['#dfe7ec', '#f4f6f5', '#f4f6f5'] },
  bookshop: { wall: ['#dbe2d2', '#ccd6c2'], sky: POWDER, hills: ['#b3d9c9', '#a2caba', '#88b6a3'], side: [POWDER, '#b7dbc0', '#aad2b6'] },
};
const themeOf = look => ROOM_THEMES[look.theme] || ROOM_THEMES.cream;

// rust leaf swag above the window
function leafGarland(g) {
  line(g, [436, -42, 470, -52, 506, -62, 542, -52, 576, -42], PAL.walnutDark, 1.2);
  for (let i = 0; i <= 14; i++) {
    const x = 436 + i * 10, y = -42 - 20 * (1 - ((i - 7) / 7) ** 2);
    leaf(g, x, y, 10, i % 2 ? 2.2 : 0.9, ['#cf9a76', '#d9b06a', '#c07f6e'][i % 3], 0.9);
  }
}

function bookRow(g, x) {
  [[5, 16, PAL.rose], [6, 19, PAL.leaf], [4, 14, PAL.honey], [6, 17, PAL.walnut], [5, 15, PAL.gold]].forEach(([w, h, c]) => {
    box(g, x, -2 - h, w, h, 1.5, c, 1.2, 0.3);
    line(g, [x + 1, 1 - h, x + w - 1, 1 - h], PAL.paper, 1);
    x += w + 0.6;
  });
}

// ---- milestone awards ----

function awardFrame(g, x, y, w, h) {
  line(g, [x - w / 4, y + 1, x, y - 5, x + w / 4, y + 1], PAL.inkSoft, 0.9);
  box(g, x - w / 2, y, w, h, 3, PAL.walnut, 1.6, 0.6);
  box(g, x - w / 2 + 3, y + 3, w - 6, h - 6, 2, PAL.paper, 1, 0.4);
}

// tiers add up: each one stays when the next arrives
function paintMilestones(g, tier) {
  if (tier >= 1) { // two extra mugs on hooks under the shelf
    for (const [x, c] of [[86, PAL.leaf], [100, PAL.honey]]) {
      line(g, [x, 5, x, 10], PAL.ink, 1);
      oval(g, x + 5, 13.5, 2.6, 2.8); stroke(g, PAL.ink, 1.2);
      box(g, x - 4.5, 9, 9, 9, 3, c, 1.3, 0.4);
    }
  }
  if (tier >= 2) { // framed paw print
    awardFrame(g, 292, -27, 20, 24);
    blob(g, 292, -12, 4.2, 3.4, PAL.roseDeep, 0);
    for (const [dx, dy] of [[-4.4, -5], [0, -7], [4.4, -5]]) blob(g, 292 + dx, -12 + dy, 1.7, 2, PAL.roseDeep, 0);
  }
  if (tier >= 3) { // little fern on the shelf
    for (const a of [-2.9, -2.4, -1.9, -1.2, -0.7, -0.2]) leaf(g, 186, -10, 10, a, PAL.leaf, 0.8);
    pot(g, 186, -11, 10, PAL.terracotta);
  }
  if (tier >= 4) { // framed ribbon
    awardFrame(g, 292, 4, 20, 24);
    line(g, [290, 16, 288, 23], PAL.rose, 2.6);
    line(g, [294, 16, 296, 23], PAL.rose, 2.6);
    flower(g, 292, 13.5, 4.6, PAL.gold);
  }
  if (tier >= 5) { // a second plant and a teapot on their own shelf
    box(g, 575, 17, 33, 5, 2, OAK_BOARD, 1.4, 0.4);
    for (const a of [-2.5, -1.9, -1.3, -0.7]) leaf(g, 600, 7, 10, a, PAL.leaf, 0.8);
    pot(g, 600, 6, 11, PAL.rose);
    line(g, [579, 11, 574, 7], PAL.walnutDark, 2.4);
    oval(g, 590, 10, 3.5, 4); stroke(g, PAL.walnutDark, 1.4);
    blob(g, 584, 10.5, 7, 6.2, PAL.paper, 1.4);
    blob(g, 584, 4.5, 4, 1.6, PAL.honey, 1);
    blob(g, 584, 2.6, 1.4, 1.4, PAL.honey, 0.8);
    heartPath(g, 584, 11, 3); fill(g, PAL.rose);
  }
  if (tier >= 6) { // the big gold star
    awardFrame(g, 353.5, -27, 26, 30);
    g.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = k / 10 * TAU - Math.PI / 2, r = k % 2 ? 4 : 8.5;
      g.lineTo(353.5 + Math.cos(a) * r, -11.5 + Math.sin(a) * r);
    }
    g.closePath();
    inkPath(g, PAL.gold, 1.2);
  }
}

function paintWall(g, rng, theme) {
  const wash = g.createLinearGradient(0, WORLD.y, 0, 72);
  wash.addColorStop(0, theme.wall[0]);
  wash.addColorStop(1, theme.wall[1]);
  g.fillStyle = wash;
  g.fillRect(WORLD.x, WORLD.y, WORLD.w, 72 - WORLD.y);

  // soft limewash blooms
  g.save();
  for (let i = 0; i < 130; i++) {
    g.globalAlpha = 0.14;
    blob(g, WORLD.x + rng() * WORLD.w, WORLD.y + rng() * (64 - WORLD.y), 24 + rng() * 44, 10 + rng() * 18,
      ['#fffbf4', '#efd4c3', '#fff7e8'][i % 3], 0, rng() - 0.5);
  }
  g.restore();

  // slim picture rail
  box(g, WORLD.x - 6, RAIL - 2, WORLD.w + 12, 4, 2, '#e6c1ac', 1, 0.5);

  // pale wood wainscot
  g.fillStyle = washGrad(g, 0, 46, 27, '#e6c1ac', '#d5a289');
  g.fillRect(WORLD.x, 46, WORLD.w, 27);
  for (let x = 6 - 44 * 7; x < WORLD.x + WORLD.w; x += 44) {
    soft(g, x, 54, 34, 12, 4, 1);
    stroke(g, 'rgba(255,251,245,.45)', 1.2);
  }
  box(g, WORLD.x - 6, 43, WORLD.w + 12, 5.5, 3, '#e1b59e', 1.2, 0.6);
  line(g, [WORLD.x, 45, WORLD.x + WORLD.w, 45], 'rgba(255,251,245,.6)', 1);
  box(g, WORLD.x - 6, 69, WORLD.w + 12, 5.5, 2, '#d1a28b', 1, 0.4);
}

function paintDoor(g, decor) {
  const arch = (x, y, w, h) => {
    g.beginPath();
    g.moveTo(x, y + h);
    g.lineTo(x, y + w / 2);
    g.bezierCurveTo(x, y - w * 0.14, x + w, y - w * 0.14, x + w, y + w / 2);
    g.lineTo(x + w, y + h);
    g.closePath();
  };
  arch(222, -18, 56, 92); inkPath(g, WALNUT, 2);
  arch(227, -12, 46, 86); inkPath(g, WALNUT_PANEL, 1.6);
  line(g, [231, 68, 231, 20, 232, 0], light(WALNUT_PANEL), 2);
  // round window with warm light
  blob(g, 250, 14, 13, 13, WALNUT, 1.6);
  blob(g, 250, 14, 9.5, 9.5, PAL.goldPale, 1);
  blob(g, 253, 11, 4, 4, '#fff1d8', 0);
  line(g, [240.5, 14, 259.5, 14], WALNUT, 1.6);
  line(g, [250, 4.5, 250, 23.5], WALNUT, 1.6);
  box(g, 234, 45, 32, 20, 6, shade(WALNUT_PANEL, -10), 1, 1.5);
  // cat-eared OPEN sign
  line(g, [242, 29, 250, 25, 258, 29], PAL.ink, 1);
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(250 + s * 13, 33); g.lineTo(250 + s * 11, 25); g.lineTo(250 + s * 4, 30);
    g.closePath();
    inkPath(g, PAL.paper, 1.4);
  }
  box(g, 235, 29, 30, 14, 6, PAL.paper, 1.4, 1);
  g.fillStyle = PAL.roseDeep;
  g.font = 'bold 8.5px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('OPEN', 250, 36.5);
  blob(g, 266, 38, 3, 3, PAL.gold, 1.2);
  // bell
  line(g, [250, -30, 250, -22], PAL.ink, 1.4);
  g.beginPath();
  g.moveTo(243, -16);
  g.quadraticCurveTo(246, -18, 246, -21);
  g.bezierCurveTo(246, -27, 254, -27, 254, -21);
  g.quadraticCurveTo(254, -18, 257, -16);
  g.closePath();
  inkPath(g, PAL.gold, 1.4);
  blob(g, 250, -14.5, 2, 2, PAL.goldInk, 0);
  if (decor >= 4) flowerGarland(g);
}

function flower(g, x, y, r, colour) {
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * TAU;
    blob(g, x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, r * 0.6, r * 0.6, colour, 0.9);
  }
  blob(g, x, y, r * 0.5, r * 0.5, PAL.gold, 0.8);
}

function flowerGarland(g) {
  const pts = [[222, 26], [221, 10], [226, -6], [237, -16], [263, -16], [274, -6], [279, 10], [278, 26]];
  for (const [x, y] of pts) {
    leaf(g, x, y, 11, 2.4, PAL.leaf);
    leaf(g, x, y, 11, 0.4, PAL.leaf);
  }
  pts.forEach(([x, y], i) => flower(g, x, y, 3.8, i % 2 ? PAL.blush : PAL.rose));
}

function paintCounter(g, up, menu, look) {
  const esp = up.espresso || 0, treats = up.treats || 0;
  // arched shelf unit on the wall
  shadow(g, 122, 2, 98, 6);
  box(g, 20, -2, 196, 7, 3, OAK_BOARD, 1.6, 0.8);
  line(g, [26, 0, 210, 0], light(OAK_BOARD), 1.2);
  for (const x of [38, 196]) line(g, [x - 6, 5, x - 4, 14, x + 6, 5], OAK_DARK, 2.4);
  // jars
  [[30, '#eef7f3', PAL.walnut], [46, PAL.goldPale, PAL.rose], [62, '#eef7f3', PAL.leaf]].forEach(([x, c, lid], i) => {
    box(g, x - 6, -18 + i % 2 * 3, 12, 16 - i % 2 * 3, 4, c, 1.4, 0.8);
    blob(g, x, -8, 3.6, 4, lid, 0);
    box(g, x - 5, -21 + i % 2 * 3, 10, 4, 1.5, PAL.walnut, 1.2, 0.3);
  });
  // cups, or a row of books in the bookshop
  if (look.theme === 'bookshop') bookRow(g, 72);
  else [[78, PAL.rose], [91, PAL.honey]].forEach(([x, c]) => {
    oval(g, x + 5.5, -8, 3, 3); stroke(g, PAL.ink, 1.4);
    box(g, x - 5, -12, 10, 10, 4, c, 1.4, 0.5);
    line(g, [x - 2.5, -9, x - 2.5, -6], light(c), 1.4);
  });
  // menu board with the unlocked drinks
  line(g, [130, -26, 141, RAIL, 152, -26], PAL.ink, 1);
  box(g, 104, -28, 74, 26, 6, WALNUT, 2, 1.4);
  box(g, 108, -25, 66, 20, 4, '#767063', 1, 0.8);
  g.fillStyle = PAL.paper;
  g.font = 'italic bold 6.5px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('today', 141, -21.5);
  const list = (menu || []).slice(0, 6);
  const step = Math.min(15, 64 / Math.max(1, list.length));
  list.forEach((id, i) => {
    const x = 141 + (i - (list.length - 1) / 2) * step;
    blob(g, x, -12, 5.6, 5.6, PAL.paper, 0);
    drawDrinkIcon(g, id, x, -11.8, Math.min(0.4, step / 34));
  });
  // trailing plant
  pot(g, 200, -13, 14, PAL.terracotta);
  line(g, [205, -12, 216, -6, 213, 22], PAL.leafInk, 1.2);
  line(g, [196, -12, 186, -8, 188, 8], PAL.leafInk, 1.2);
  for (const [x, y, a] of [[210, -9, 0.5], [214, 1, 2.5], [213, 11, 0.6], [213, 21, 2], [189, -7, 2.6], [188, 3, 0.9], [198, -16, -2.3], [202, -16, -0.8]]) {
    leaf(g, x, y, 8, a, PAL.leaf, 0.9);
  }

  // counter body with rounded ends
  shadow(g, 116, 69, 104, 6);
  box(g, 16, 36, 196, 35, 13, WALNUT, 2, 0.8);
  for (let p = 0; p < 3; p++) {
    const x = 26 + p * 60;
    box(g, x, 46, 55, 19, 7, shade(WALNUT, 12), 1, 1.6);
    for (let t = 1; t < 5; t++) line(g, [x + t * 11, 47, x + t * 11 + 1, 56, x + t * 11, 64.5], dark(WALNUT), 0.9);
    line(g, [x + 3, 60, x + 3, 49, x + 12, 48], light(WALNUT), 1.4);
    heartPath(g, x + 27.5, 55.5, 8);
    inkPath(g, PAL.gold, 1.1);
  }
  // cream marble top
  box(g, 12, 29, 204, 12, 6, PAL.paper, 2, 0.8);
  line(g, [20, 37.5, 110, 39, 208, 37], '#eaceb9', 2.4);
  line(g, [40, 32, 52, 36, 66, 33], '#e1c3b2', 0.9);
  line(g, [150, 34, 166, 31, 180, 35], '#e1c3b2', 0.9);

  paintEspresso(g, esp);
  // grinder
  const grind = esp >= 2 ? PAL.gold : PAL.honey;
  box(g, 61, 18, 14, 16, 4, grind, 1.6, 0.8);
  g.beginPath();
  g.moveTo(60, 7); g.quadraticCurveTo(68, 5, 76, 7); g.lineTo(72, 18); g.lineTo(64, 18); g.closePath();
  inkPath(g, '#eef7f3', 1.4);
  blob(g, 68, 14, 4, 2.4, '#895c67', 0);
  blob(g, 68, 6.5, 8.5, 2.4, PAL.walnutDark, 1.2);
  blob(g, 68, 27, 2.6, 2.6, PAL.paper, 1);
  // mugs
  for (const [x, c] of [[86, PAL.rose], [100, PAL.paper]]) {
    oval(g, x + 5.5, 31, 2.6, 3); stroke(g, PAL.ink, 1.4);
    box(g, x - 5, 27, 10, 9, 3.5, c, 1.4, 0.5);
    blob(g, x, 27.5, 4.4, 1.4, '#895c67', 1);
  }
  if (esp >= 4) { // syrup bottles
    [PAL.rose, PAL.gold, PAL.leaf].forEach((c, i) => {
      const x = 113 + i * 7;
      box(g, x - 3, 24, 6, 12, 2.5, c, 1.2, 0.3);
      box(g, x - 1.5, 19, 3, 5, 1, PAL.paper, 1, 0.2);
    });
  }
  // tip jar
  box(g, 134, 21, 13, 15, 5, 'rgba(238,247,243,0.9)', 1.4, 1);
  blob(g, 140, 32, 4.4, 2, PAL.gold, 0.8);
  box(g, 135, 18, 11, 4, 1.5, PAL.walnut, 1.2, 0.3);
  if (treats >= 1) { // treat jar with a fish label
    box(g, 150, 17, 15, 19, 6, '#eef7f3', 1.6, 1);
    for (const [x, y] of [[154, 31], [160, 32], [157, 27]]) blob(g, x, y, 3, 2.2, PAL.gold, 0.8);
    box(g, 151, 13, 13, 5, 2, PAL.rose, 1.4, 0.4);
  }
  if (treats >= 3) { // tiered cake stand
    line(g, [179, 34, 179, 12], PAL.ink, 1.8);
    blob(g, 179, 11, 2, 2, PAL.gold, 1);
    for (const [y, w] of [[32, 14], [21, 10]]) {
      blob(g, 179, y, w, 3, PAL.paper, 1.4);
      for (let i = -1; i <= 1; i++) {
        blob(g, 179 + i * w * 0.55, y - 3, 3.2, 3, [PAL.rose, PAL.goldPale, PAL.leafPale][i + 1], 1);
      }
    }
  } else if (treats >= 2) { // pastry cloche
    blob(g, 179, 34, 14, 3, PAL.paper, 1.4);
    for (const [x, c] of [[173, '#f2a3b7'], [184, PAL.gold]]) {
      box(g, x - 4, 28, 9, 6, 2, '#dc9e80', 1, 0.4);
      blob(g, x + 0.5, 28, 5, 3, c, 1);
    }
    g.beginPath();
    g.moveTo(166, 33); g.bezierCurveTo(166, 14, 192, 14, 192, 33);
    inkPath(g, 'rgba(238,247,243,0.35)', 1.4);
    blob(g, 179, 18, 2.4, 2.4, PAL.walnut, 1);
  }
  // register
  box(g, 196, 24, 17, 12, 4, PAL.rose, 1.6, 0.6);
  box(g, 199, 18, 11, 7, 2, PAL.paper, 1.2, 0.4);
  for (const x of [200, 204.5, 209]) blob(g, x, 30, 1.5, 1.5, PAL.goldPale, 0.7);

  if (treats >= 4) { // hanging cookie basket beside the shelf
    line(g, [14, RAIL, 8, -14, 12, -8], PAL.ink, 1);
    line(g, [14, RAIL, 22, -20, 18, -8], PAL.ink, 1);
    for (const [x, y] of [[10, -9], [17, -11], [20, -7]]) blob(g, x, y, 4, 3.6, '#dc9e80', 1);
    g.beginPath();
    g.moveTo(5, -7); g.lineTo(26, -7); g.quadraticCurveTo(22, 7, 15, 7); g.quadraticCurveTo(7, 7, 5, -7);
    inkPath(g, PAL.walnut, 1.4);
  }
  if (treats >= 5) { // fish treat sign on the counter front
    g.beginPath();
    g.moveTo(98, 55); g.quadraticCurveTo(112, 43, 126, 55); g.lineTo(134, 48); g.lineTo(132, 62); g.lineTo(126, 55);
    g.quadraticCurveTo(112, 67, 98, 55);
    inkPath(g, PAL.gold, 1.6);
    blob(g, 105, 53.5, 1.5, 1.5, PAL.ink, 0);
    line(g, [113, 50, 117, 55, 113, 60], PAL.goldInk, 1);
  }
}

function paintEspresso(g, esp) {
  const body = esp >= 1 ? PAL.gold : '#cf7d6e';
  shadow(g, 42, 34, 22, 4);
  box(g, 22, 27, 36, 8, 3, PAL.walnutDark, 1.6, 0.6);
  box(g, 41, 15, 15, 14, 4, dark(body), 1.6, 0.6);
  // round boiler
  blob(g, 36, 16, 14, 13, body, 2);
  oval(g, 36, 16, 10.5, 9.5); stroke(g, dark(body), 1.2);
  line(g, [27, 16, 27, 9, 34, 6], light(body), 2.4);
  blob(g, 40, 14, 4.4, 4.4, PAL.paper, 1.2);
  line(g, [40, 14, 42, 12], PAL.urgent, 1);
  blob(g, 36, 3, 4, 3, dark(body), 1.4);
  box(g, 44, 23, 10, 4, 1.5, PAL.walnutDark, 1.2, 0.3);
  line(g, [54, 25, 59, 28], PAL.ink, 2);
  box(g, 45, 28, 7, 6, 2.5, PAL.paper, 1.2, 0.3);
  if (esp >= 3) { // cups warming on top
    for (const [x, c] of [[50, PAL.paper], [50, PAL.cream]].map((v, i) => [v[0], v[1], i])) {
      const i = c === PAL.paper ? 0 : 1;
      box(g, x - 4.5, 10 - i * 5, 9, 5, 2, c, 1.1, 0.3);
    }
  }
  if (esp >= 5) { // award rosette
    line(g, [18, 18, 14, 30], PAL.rose, 3.4);
    line(g, [20, 18, 23, 30], PAL.rose, 3.4);
    flower(g, 19, 15, 6, PAL.gold);
    heartPath(g, 19, 15, 4); fill(g, PAL.roseDeep);
  }
}

function portrait(g, x, kind) {
  const y = 8;
  line(g, [x - 8, y - 4, x, RAIL, x + 8, y - 4], PAL.inkSoft, 0.9);
  const frame = d => {
    g.beginPath();
    if (kind === 0) g.ellipse(x, y + 17, 15 - d, 19 - d, 0, 0, TAU);
    else if (kind === 1) {
      g.moveTo(x - 15 + d, y + 35 - d);
      g.lineTo(x - 15 + d, y + 12);
      g.bezierCurveTo(x - 15 + d, y - 8 + d * 1.6, x + 15 - d, y - 8 + d * 1.6, x + 15 - d, y + 12);
      g.lineTo(x + 15 - d, y + 35 - d);
      g.quadraticCurveTo(x, y + 37 - d, x - 15 + d, y + 35 - d);
    } else {
      for (let k = 0; k <= 12; k++) {
        const a = k / 12 * TAU, m = a - TAU / 24;
        const px = x + Math.cos(a) * (15 - d), py = y + 17 + Math.sin(a) * (17 - d);
        if (!k) g.moveTo(px, py);
        else g.quadraticCurveTo(x + Math.cos(m) * (19.5 - d), y + 17 + Math.sin(m) * (21.5 - d), px, py);
      }
    }
    g.closePath();
  };
  frame(0); inkPath(g, [PAL.gold, PAL.walnut, PAL.honey][kind], 1.8);
  frame(3.6); inkPath(g, [PAL.cream, PAL.blush, PAL.goldPale][kind], 1.1);
  // Mochi (calico), Nori (black), Biscuit (ginger)
  const fur = ['#ffe8e2', '#7e656b', '#e69673'][kind];
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(x + s * 9, y + 17); g.lineTo(x + s * 8, y + 7); g.lineTo(x + s * 2, y + 13);
    g.closePath();
    inkPath(g, kind === 0 && s > 0 ? '#d98267' : fur, 1.1);
  }
  blob(g, x, y + 19, 9.5, 8.2, fur, 1.2);
  if (kind === 0) blob(g, x - 4.5, y + 15.5, 4, 3, '#8a666f', 0, -0.4);
  if (kind === 2) for (const d of [-2.5, 0, 2.5]) line(g, [x + d, y + 11.5, x + d * 0.8, y + 14.5], '#c47258', 1.2);
  const eye = kind === 1 ? PAL.goldPale : PAL.ink;
  for (const s of [-1, 1]) blob(g, x + s * 3.6, y + 18.5, 1.4, 1.7, eye, 0);
  blob(g, x, y + 21.5, 1.3, 0.9, PAL.rose, 0);
  line(g, [x - 2.5, y + 23.5, x, y + 25, x + 2.5, y + 23.5], kind === 1 ? PAL.goldPale : PAL.ink, 0.8);
  box(g, x - 6, y + 27.5, 12, 3.5, 1.7, [PAL.rose, PAL.gold, PAL.honey][kind], 0.9, 0.3);
}

function windowArch(g, d) {
  g.beginPath();
  g.moveTo(450 + d, 56 - d);
  g.lineTo(450 + d, 2);
  g.bezierCurveTo(450 + d, -41 + d * 1.3, 562 - d, -41 + d * 1.3, 562 - d, 2);
  g.lineTo(562 - d, 56 - d);
  g.closePath();
}

function paintWindow(g, decor, treats, look) {
  const arch = d => windowArch(g, d);
  const theme = themeOf(look), winter = look.theme === 'winter', autumn = look.theme === 'autumn';
  arch(-3); inkPath(g, PAL.walnut, 2);
  arch(3); fill(g, theme.sky);
  g.save();
  g.clip();
  if (!autumn) blob(g, 536, -10, 11, 11, '#ffe9c4', 0);
  for (const [x, y] of [[476, -8], [520, 6]]) {
    for (const [dx, dy, r] of [[-8, 1, 5], [0, -2, 7], [8, 1, 5.5]]) blob(g, x + dx, y + dy, r, r * 0.8, '#fff3f0', 0);
  }
  blob(g, 478, 58, 52, 33, theme.hills[0], 0);
  blob(g, 548, 60, 48, 30, theme.hills[1], 0);
  if (autumn) { // rust trees
    for (const [x, y, r] of [[466, 28, 9], [478, 36, 7], [546, 32, 10], [556, 42, 6]]) {
      line(g, [x, y, x, y + 16], PAL.walnutDark, 2);
      blob(g, x, y, r, r * 1.15, '#cf9a76', 0.8);
    }
  }
  // small town
  for (const [x, y, w, h, roof] of [[486, 30, 11, 14, PAL.rose], [500, 24, 9, 22, PAL.terracotta], [512, 31, 13, 14, PAL.honey], [528, 35, 9, 10, PAL.gold]]) {
    box(g, x, y, w, h, 1.5, PAL.paper, 0.8, 0.2);
    g.beginPath(); g.moveTo(x - 2, y + 1); g.lineTo(x + w / 2, y - 7); g.lineTo(x + w + 2, y + 1); g.closePath();
    inkPath(g, winter ? '#f4f6f5' : roof, 0.8);
    blob(g, x + w / 2, y + 6, 1.6, 2, PAL.gold, 0);
  }
  blob(g, 500, 70, 80, 26, theme.hills[2], 0);
  if (winter) { // frost in the corners
    for (const [x, y, rx, ry] of [[455, 52, 17, 9], [454, 42, 6, 12], [557, 52, 17, 9], [558, 42, 6, 12], [462, -14, 11, 6], [550, -14, 11, 6]]) {
      blob(g, x, y, rx, ry, 'rgba(255,255,255,0.75)', 0);
    }
  }
  g.restore();
  arch(3); stroke(g, PAL.ink, 1.6);
  // mullions
  line(g, [506, -26, 506, 53], PAL.ink, 4.4);
  line(g, [506, -26, 506, 53], PAL.paper, 2);
  line(g, [453, 9, 506, 7, 559, 9], PAL.ink, 4.4);
  line(g, [453, 9, 506, 7, 559, 9], PAL.paper, 2);
  line(g, [460, -2, 462, -18, 478, -25], '#ffffff', 1.8);
  // sill and berry cushion
  box(g, 442, 55, 128, 8, 4, PAL.walnut, 1.8, 0.8);
  box(g, 472, 48, 68, 10, 5, PAL.rose, 1.6, 1.6);
  line(g, [478, 51.5, 506, 50, 532, 51.5], light(PAL.rose), 1.4);
  line(g, [478, 55, 506, 56.5, 534, 55], PAL.gold, 1);

  if (decor >= 2) {
    line(g, [436, -30, 576, -30], PAL.walnutDark, 3);
    for (const x of [436, 576]) blob(g, x, -30, 3.4, 3.4, PAL.gold, 1.2);
    for (const s of [-1, 1]) {
      const x = 506 + s * 60;
      g.beginPath();
      g.moveTo(x + s * 8, -30);
      g.lineTo(x - s * 24, -30);
      g.bezierCurveTo(x - s * 20, -6, x - s * 6, 14, x + s * 1, 22);
      g.bezierCurveTo(x - s * 8, 34, x - s * 10, 46, x - s * 8, 52);
      g.quadraticCurveTo(x, 55, x + s * 9, 52);
      g.closePath();
      inkPath(g, PAL.rose, 1.6);
      line(g, [x - s * 14, -27, x - s * 8, 0, x + s * 2, 18], dark(PAL.rose), 1.4);
      line(g, [x - s * 2, -27, x + s * 3, -4, x + s * 6, 18], light(PAL.rose), 1.6);
      box(g, x - 5, 19, 11, 5, 2.5, PAL.gold, 1.2, 0.3);
    }
  }
  if (decor >= 4) { // flower box under the sill
    for (let i = 0; i < 7; i++) {
      leaf(g, 462 + i * 6, 68, 9, -2.2, PAL.leaf, 0.8);
      flower(g, 461 + i * 7, 65 + i % 2 * 2, 3, i % 2 ? PAL.blush : PAL.rose);
    }
    box(g, 455, 68, 52, 9, 4, PAL.terracotta, 1.4, 0.6);
  }
  if (treats >= 5) box(g, 547, 49, 12, 7, 3, PAL.goldPale, 1.2, 0.5);
  if (autumn) leafGarland(g);
}

function hangingPlant(g, x) {
  line(g, [x - 8, 2, x, RAIL, x + 8, 2], PAL.ink, 0.9);
  for (const [dx, len, a] of [[-7, 18, 2.2], [7, 24, 0.9]]) {
    line(g, [x + dx, 3, x + dx * 2, 8, x + dx * 1.5, len + 3], PAL.leafInk, 1);
    for (let y = 8; y < len + 6; y += 6) leaf(g, x + dx * 1.6, y, 7, y % 12 ? a : Math.PI - a, PAL.leaf, 0.8);
  }
  for (const a of [-2.6, -2, -1.2, -0.5]) leaf(g, x, 3, 12, a, PAL.leaf);
  pot(g, x, 2, 17, PAL.terracotta);
}

function paintWallDecor(g, up) {
  const decor = up.decor || 0;
  portrait(g, 334, 0);
  portrait(g, 373, 1);
  portrait(g, 412, 2);
  hangingPlant(g, 620);
  if (decor >= 5) { // little paper stars
    for (const [x, y] of [[80, -68], [240, -66], [585, -66]]) {
      line(g, [x, WORLD.y, x, y - 9], PAL.inkSoft, 1);
      g.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = k / 10 * TAU - Math.PI / 2, r = k % 2 ? 4.5 : 9;
        g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      g.closePath();
      inkPath(g, PAL.goldPale, 1.2);
    }
  }
}

// ---- floor and furniture ----

function paintFloor(g, rng) {
  g.save();
  g.fillStyle = washGrad(g, 0, 72, 432, '#f5d9c6', '#f1d4b5');
  g.fillRect(WORLD.x, 72, WORLD.w, BOTTOM() - 72);
  // soft sun wash from the window
  const sun = g.createRadialGradient(488, 124, 18, 438, 168, 260);
  sun.addColorStop(0, 'rgba(248,218,197,.9)');
  sun.addColorStop(0.55, 'rgba(248,218,197,.36)');
  sun.addColorStop(1, 'rgba(248,218,197,0)');
  g.fillStyle = sun;
  g.fillRect(WORLD.x, 72, WORLD.w, BOTTOM() - 72);
  // long pale planks with soft seams and a little grain
  for (let row = 0, y = 72; y < BOTTOM(); row++, y += 26) {
    for (let x = (row % 2) * 56 - 336; x < RIGHT(); x += 112) {
      const v = rng();
      g.fillStyle = v > 0.45 ? `rgba(186,125,99,${0.025 + (v - 0.45) * 0.06})`
        : `rgba(255,248,236,${0.04 + (0.45 - v) * 0.09})`;
      g.fillRect(x, y, 112, 26);
      g.fillStyle = 'rgba(172,121,102,0.112)';
      g.fillRect(x, y, 1.1, 26);
      g.fillStyle = 'rgba(255,251,245,.24)';
      g.fillRect(x + 1.1, y, 0.8, 26);
      const gx = x + 12 + rng() * 20, gw = 38 + rng() * 44, gy = y + 6 + rng() * 14, bend = (rng() - 0.5) * 5;
      g.strokeStyle = `rgba(145,91,105,${0.08 + rng() * 0.06})`;
      g.lineWidth = 0.9;
      g.beginPath();
      g.moveTo(gx, gy);
      g.quadraticCurveTo(gx + gw / 2, gy + bend, gx + gw, gy + bend * 0.25);
      g.stroke();
    }
    g.fillStyle = 'rgba(172,121,102,0.112)';
    g.fillRect(WORLD.x, y, WORLD.w, 1.1);
    g.fillStyle = 'rgba(255,251,245,.28)';
    g.fillRect(WORLD.x, y + 1.1, WORLD.w, 0.9);
  }
  g.restore();
  // gentle shade under the wall
  const top = g.createLinearGradient(0, 74, 0, 96);
  top.addColorStop(0, 'rgba(152,104,116,0.144)');
  top.addColorStop(1, 'rgba(152,104,116,0)');
  g.fillStyle = top;
  g.fillRect(WORLD.x, 74, WORLD.w, 24);
}

// quiet beige table runner with scalloped ends
function runner(g, y) {
  const x = 62, w = 516, h = 70;
  const shape = () => {
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + w / 2, y - 3, x + w, y);
    for (let k = 0; k < 5; k++) g.quadraticCurveTo(x + w + 15, y + h * (k + 0.5) / 5, x + w, y + h * (k + 1) / 5);
    g.quadraticCurveTo(x + w / 2, y + h + 3, x, y + h);
    for (let k = 4; k >= 0; k--) g.quadraticCurveTo(x - 15, y + h * (k + 0.5) / 5, x, y + h * k / 5);
    g.closePath();
  };
  g.save();
  g.globalAlpha = 0.55;
  shape(); fill(g, washGrad(g, 0, y, h, '#bfe3d2', '#a6d5c0'));
  g.globalAlpha = 0.9;
  g.setLineDash([5, 4]);
  soft(g, x + 9, y + 8, w - 18, h - 16, 16, 2);
  stroke(g, 'rgba(154,106,118,0.224)', 1.2);
  g.restore();
}

function paintRugs(g) {
  runner(g, 130);
  runner(g, 250);
  // oval beige lounge rug with a paw motif
  g.save();
  g.globalAlpha = 0.85;
  blob(g, 320, 366, 168, 40, washGrad(g, 0, 326, 80, '#e6dcf4', '#d8cbee'), 0);
  oval(g, 320, 366, 155, 33); stroke(g, '#fff3f0', 2);
  g.setLineDash([4, 3]);
  oval(g, 320, 366, 148, 28.5); stroke(g, 'rgba(154,106,118,0.32)', 0.9);
  g.setLineDash([]);
  blob(g, 250, 372, 14, 10, '#fff3f0', 0);
  for (const [dx, dy] of [[-16, -9], [-6, -16], [6, -16], [16, -9]]) blob(g, 250 + dx, 372 + dy, 5, 6, '#fff3f0', 0);
  g.restore();
}

function catBed(g, x, y, colour) {
  shadow(g, x, y + 4, 27, 11);
  blob(g, x, y, 27, 13, colour, 2);
  blob(g, x, y - 2.5, 20, 8, dark(colour), 1.2);
  blob(g, x + 2, y - 1.5, 15, 5.5, PAL.paper, 0);
  line(g, [x - 22, y + 3, x, y + 14, x + 20, y + 4], light(colour), 2);
}

function paintPlantCorner(g, x, y, big) {
  shadow(g, x, y + 16 * big, 17 * big, 5 * big);
  const leaves = [[-2.5, 26], [-2.05, 33], [-1.65, 38], [-1.2, 32], [-0.7, 27], [-2.9, 20], [-0.2, 19]];
  for (const [a, len] of leaves) {
    leaf(g, x, y, len * big, a, a < -1.6 ? shade(PAL.leaf, -16) : PAL.leaf, 1.6);
    line(g, [x, y, x + Math.cos(a) * len * big * 0.7, y + Math.sin(a) * len * big * 0.7], PAL.leafInk, 1);
  }
  pot(g, x, y - 1, 22 * big, PAL.terracotta);
}

function paintFurniture(g, up) {
  const toys = up.toys || 0, decor = up.decor || 0;
  paintPlantCorner(g, 586, 50, 0.95);
  paintPlantCorner(g, 20, 222, 1);
  paintPlantCorner(g, 624, 196, 0.9);

  // beds under the window and on the rug (cats sleep on these)
  catBed(g, 455, 104, '#b7dbc0');
  catBed(g, 196, 375, '#eda69a');
  catBed(g, 440, 385, '#ebbfa1');

  // Mochi's play cushion and toy mouse
  cushion(g, 322, 272, 17, 9, PAL.gold);
  blob(g, 338, 281, 6, 3.8, '#c4aeaa', 1.2);
  blob(g, 342, 277.5, 2.2, 2.2, PAL.blush, 0.9);
  line(g, [332, 281, 325, 286, 328, 279], PAL.inkSoft, 1);

  // scratching post
  shadow(g, 326, 396, 17, 5);
  blob(g, 326, 394, 15, 5.5, POST_OAK, 1.6);
  box(g, 320.5, 368, 11, 26, 3, OAK_ROPE, 1.6, 0.6);
  for (let y = 373; y < 393; y += 4.5) line(g, [321, y, 326, y + 2, 331, y], OAK_LINE, 1);
  blob(g, 326, 367, 11, 4.5, PAL.rose, 1.6);

  yarn(g, 368, 383, 7, PAL.rose);

  // food and water bowls
  shadow(g, 114, 378, 26, 8);
  box(g, 90, 368, 48, 17, 8, PAL.walnut, 1.6, 1);
  for (const [x, c, inside] of [[102, PAL.honey, '#b7765f'], [125, PAL.rose, PAL.sky]]) {
    blob(g, x, 374, 9.5, 6, c, 1.4);
    blob(g, x, 372.5, 7, 3.6, inside, 1);
  }

  cushion(g, 386, 376, 15, 8, PAL.honey);
  cushion(g, 404, 388, 13, 7, PAL.gold);

  if (decor >= 3) { // A-frame sign
    shadow(g, 36, 372, 17, 5);
    line(g, [28, 344, 20, 374], PAL.walnutDark, 3.4);
    line(g, [46, 344, 54, 374], PAL.walnutDark, 3.4);
    box(g, 22, 340, 30, 29, 6, PAL.walnut, 1.8, 1);
    box(g, 25.5, 344, 23, 21, 3, '#767063', 1, 0.5);
    heartPath(g, 37, 352, 8); fill(g, PAL.rose);
    line(g, [30, 359, 37, 357, 44, 359], PAL.paper, 1.2);
    line(g, [32, 362.5, 37, 361.5, 42, 362.5], PAL.paper, 1);
  }
  if (toys >= 1) {
    yarn(g, 505, 360, 8, PAL.honey);
    yarn(g, 520, 367, 5.5, PAL.gold);
  }
  if (toys >= 2) { // cat tree
    shadow(g, 601, 364, 30, 7);
    box(g, 576, 355, 50, 10, 4, POST_OAK, 1.8, 0.8);
    for (const [x, y, h] of [[586, 318, 38], [606, 300, 56]]) {
      box(g, x - 4, y, 8, h, 2, OAK_ROPE, 1.6, 0.4);
      for (let k = y + 6; k < y + h - 3; k += 6) line(g, [x - 3.5, k, x + 3.5, k + 2], OAK_LINE, 1);
    }
    box(g, 573, 316, 30, 9, 4.5, PAL.honey, 1.8, 0.8);
    box(g, 592, 296, 33, 10, 5, PAL.rose, 1.8, 0.8);
    blob(g, 617, 345, 11, 12, PAL.honey, 1.8);
    blob(g, 615, 346, 6, 7, PAL.ink, 0);
    line(g, [578, 325, 576, 334], PAL.ink, 1);
    blob(g, 576, 337, 3.4, 3.4, PAL.gold, 1.2);
  }
  if (toys >= 3) catBed(g, 54, 372, '#f0b8b7');
  if (toys >= 4) { // feather wand
    shadow(g, 538, 364, 16, 3);
    line(g, [526, 362, 536, 352, 550, 348], PAL.walnutDark, 2.6);
    line(g, [550, 348, 556, 352, 552, 360], PAL.ink, 0.9);
    leaf(g, 552, 359, 13, 0.3, PAL.rose, 1);
    leaf(g, 552, 359, 12, 1.2, PAL.gold, 1);
    leaf(g, 552, 359, 11, 2.2, PAL.honey, 1);
  }
  if (toys >= 5) { // wall perch
    line(g, [292, 48, 296, 58, 304, 48], PAL.walnutDark, 2.4);
    box(g, 286, 43, 30, 7, 3, PAL.walnut, 1.6, 0.6);
    box(g, 289, 37, 24, 7, 3.5, PAL.gold, 1.4, 1);
  }

  // shop edge below the lounge: bookshelf, cushions, fern, yarn basket
  shadow(g, 86, 482, 66, 8);
  box(g, 24, 438, 120, 46, 9, OAK_BOARD, 2, 1);
  box(g, 31, 445, 106, 32, 4, OAK_DARK, 1.2, 0.5);
  const spines = [PAL.rose, PAL.honey, PAL.gold, PAL.paper, PAL.leaf, PAL.terracotta, PAL.cream];
  for (let i = 0, x = 34; x < 128; i++) {
    const w = 7 + (i * 5) % 4, h = 22 + (i * 7) % 9;
    box(g, x, 477 - h, w, h, 2, spines[i % 7], 1, 0.3);
    line(g, [x + 1.5, 481 - h, x + w - 1.5, 481 - h], PAL.walnutDark, 0.9);
    x += w + 0.6;
  }
  box(g, 20, 434, 128, 8, 4, OAK, 1.8, 0.8);
  pot(g, 44, 424, 15, PAL.honey);
  for (const a of [-2.5, -1.9, -1.2, -0.6]) leaf(g, 44, 423, 13, a, PAL.leaf);

  // big fern
  shadow(g, 592, 488, 34, 9);
  for (const [a, len] of [[-3, 46], [-2.6, 58], [-2.15, 64], [-1.7, 66], [-1.25, 60], [-0.8, 50], [-0.35, 36]]) {
    const ex = 594 + Math.cos(a) * len, ey = 468 + Math.sin(a) * len;
    const mx = 594 + Math.cos(a) * len * 0.6, my = 468 + Math.sin(a) * len * 0.6 - 9;
    line(g, [594, 468, mx, my, ex, ey], PAL.leafInk, 1.6);
    for (let t = 0.22; t < 1; t += 0.13) {
      const u = 1 - t;
      const x = u * u * 594 + 2 * u * t * mx + t * t * ex, y = u * u * 468 + 2 * u * t * my + t * t * ey;
      for (const s of [-1, 1]) leaf(g, x, y, 13 * (1.1 - t * 0.6), a + s * 1.1, a < -1.7 ? shade(PAL.leaf, -14) : PAL.leaf, 0.8);
    }
  }
  pot(g, 594, 467, 32, PAL.terracotta);
}

// ---- the rest of the room, shown when the screen is wider or taller than CORE ----

const RIGHT = () => WORLD.x + WORLD.w, BOTTOM = () => WORLD.y + WORLD.h;

function sideWindow(g, x, [sky, far, near]) {
  box(g, x - 4, -22, 80, 84, 26, PAL.walnut, 2);
  box(g, x + 2, -16, 68, 72, 22, sky, 1.4);
  blob(g, x + 20, 42, 20, 12, far, 0);
  blob(g, x + 52, 46, 22, 14, near, 0);
  blob(g, x + 50, 2, 8, 8, PAL.goldPale, 0);
  line(g, [x + 36, -16, x + 36, 56], PAL.walnut, 2);
  line(g, [x + 2, 20, x + 70, 20], PAL.walnut, 2);
  for (const s of [0, 1]) { // tied-back curtains
    const cx = s ? x + 66 : x + 6, d = s ? 1 : -1;
    blob(g, cx + d * 3, 6, 9, 30, PAL.blush, 1.4, d * 0.18);
    blob(g, cx, 40, 8, 16, PAL.blush, 1.4, -d * 0.3);
    line(g, [cx - 8, 30, cx + 8, 32], PAL.walnut, 1.6);
  }
  box(g, x - 10, 58, 92, 7, 3, '#e1b59e', 1.4);
}

function jarShelf(g, x, y, w) {
  const colours = [PAL.honey, PAL.blush, '#b7dbc0', PAL.caramel, PAL.goldPale];
  for (let i = 0, cx = x + 12; cx < x + w - 8; i++, cx += 21) {
    if (i % 3 === 2) { pot(g, cx, y - 13, 13, PAL.terracotta); for (const a of [-2.3, -1.6, -0.9]) leaf(g, cx, y - 13, 12, a, PAL.leaf); continue; }
    const h = i % 2 ? 17 : 13;
    box(g, cx - 7, y - h, 14, h, 5, colours[i % colours.length], 1.2);
    box(g, cx - 6, y - h - 4, 12, 5, 2, OAK_BOARD, 1);
  }
  box(g, x, y, w, 5, 2, OAK_BOARD, 1.4);
  line(g, [x + 10, y + 5, x + 16, y + 14], OAK_DARK, 1.4);
  line(g, [x + w - 10, y + 5, x + w - 16, y + 14], OAK_DARK, 1.4);
}

function bookcase(g, x, y) {
  shadow(g, x + 52, y + 56, 60, 9);
  box(g, x, y, 104, 56, 6, OAK, 2);
  const colours = [PAL.rose, '#b7dbc0', PAL.honey, PAL.blush, PAL.caramel];
  for (let shelf = 0; shelf < 2; shelf++) {
    const by = y + 26 + shelf * 25;
    for (let i = 0, bx = x + 7; bx < x + 92; i++, bx += 9) box(g, bx, by - 17 - (i * 7 % 5), 7, 17 + (i * 7 % 5), 2, colours[(i + shelf * 2) % 5], 0.9);
    box(g, x + 3, by, 98, 4, 1, OAK_BOARD, 1);
  }
}

function ovalRug(g, x, y, rx, ry, colour) {
  g.save();
  g.globalAlpha = 0.8;
  blob(g, x, y, rx, ry, colour, 0);
  oval(g, x, y, rx - 10, ry - 7); stroke(g, '#fff3f0', 2);
  g.setLineDash([4, 3]);
  oval(g, x, y, rx - 18, ry - 13); stroke(g, 'rgba(154,106,118,0.32)', 0.9);
  g.restore();
}

function pouf(g, x, y, colour) {
  shadow(g, x, y + 10, 32, 11);
  blob(g, x - 2, y + 11, 29, 10, 'rgba(134,84,106,0.2)', 0); // contact shadow
  blob(g, x, y + 3, 28, 16, shade(colour, -34), 1.8);
  blob(g, x, y - 3, 28, 13, colour, 1.8);
  blob(g, x, y - 3, 3, 2, shade(colour, -26), 0);
}

function sofa(g, x, y) {
  shadow(g, x, y + 40, 112, 14);
  box(g, x - 100, y - 28, 200, 50, 22, '#b7dbc0', 2);
  box(g, x - 108, y + 2, 216, 34, 14, '#a6ceb1', 2);
  for (const d of [-1, 1]) {
    box(g, x + d * 108 - 14, y - 6, 28, 44, 13, '#b7dbc0', 2);
    cushion(g, x + d * 68, y - 2, 20, 13, d < 0 ? PAL.blush : PAL.honey);
  }
  line(g, [x, y + 6, x, y + 32], shade('#a6ceb1', -24), 1.4);
}

function catTree(g, x, y) {
  shadow(g, x, y + 4, 34, 9);
  box(g, x - 28, y - 6, 56, 11, 5, POST_OAK, 1.6);
  box(g, x - 6, y - 66, 12, 62, 4, OAK_ROPE, 1.6);
  for (let k = y - 60; k < y - 8; k += 6) line(g, [x - 6, k, x + 6, k + 2], OAK_LINE, 0.8);
  blob(g, x - 8, y - 68, 27, 9, '#eda69a', 1.8);
  blob(g, x + 22, y - 36, 18, 6, POST_OAK, 1.6);
  line(g, [x + 30, y - 32, x + 31, y - 18], PAL.inkSoft, 0.9);
  blob(g, x + 31, y - 15, 4, 4, PAL.rose, 1);
}

function sideTable(g, x, y) {
  shadow(g, x, y + 22, 24, 8);
  box(g, x - 3, y, 6, 22, 2, '#d1a28b', 1.4);
  blob(g, x, y + 22, 14, 4, '#d1a28b', 1.4);
  blob(g, x, y, 24, 10, '#e1b59e', 1.8);
  box(g, x - 10, y - 13, 10, 11, 3, PAL.paper, 1.2);
  pot(g, x + 9, y - 10, 11, PAL.terracotta);
  for (const a of [-2.2, -1.6, -1]) leaf(g, x + 9, y - 10, 13, a, PAL.leaf);
}

function lamp(g, x, y) {
  line(g, [x, WORLD.y, x, y], PAL.inkSoft, 1);
  g.beginPath();
  g.moveTo(x - 19, y + 18);
  g.quadraticCurveTo(x - 16, y - 2, x, y - 2);
  g.quadraticCurveTo(x + 16, y - 2, x + 19, y + 18);
  g.closePath();
  inkPath(g, '#eda69a', 1.6);
  blob(g, x, y + 19, 7, 4, PAL.goldPale, 1);
}

// everything outside CORE, so a wide or tall view never shows bare wall or floor
function paintWings(g, theme) {
  // high on the wall: bunting, lamps and shelves
  const flags = [PAL.blush, PAL.goldPale, '#b7dbc0', '#eda69a'];
  for (let x = WORLD.x, k = 0; x < RIGHT(); x += 150) {
    line(g, [x, -150, x + 75, -126, x + 150, -150], PAL.inkSoft, 1);
    for (let i = 1; i < 6; i++, k++) {
      const t = i / 6, fx = x + 150 * t, fy = -150 + 48 * t * (1 - t);
      g.beginPath();
      g.moveTo(fx - 7, fy); g.lineTo(fx + 7, fy); g.lineTo(fx, fy + 13);
      g.closePath();
      inkPath(g, flags[k % 4], 1.1);
    }
  }
  for (const x of [-170, 20, 185, 455, 620, 810]) lamp(g, x, x % 2 ? -196 : -182);
  jarShelf(g, -110, -186, 90);
  jarShelf(g, 270, -184, 100);
  jarShelf(g, 670, -188, 90);

  // left wing
  jarShelf(g, -252, -20, 76);
  sideWindow(g, -150, theme.side);
  portrait(g, -214, 1);
  hangingPlant(g, -34);
  ovalRug(g, -130, 285, 96, 40, '#cbe8d9');
  bookcase(g, -205, 74);
  paintPlantCorner(g, -40, 112, 0.9);
  pouf(g, -172, 270, PAL.blush);
  sideTable(g, -122, 262);
  pouf(g, -72, 290, '#b7dbc0');
  catTree(g, -190, 440);
  paintPlantCorner(g, -56, 432, 1.15);
  yarn(g, -116, 400, 8, PAL.rose);

  // right wing
  hangingPlant(g, 668);
  sideWindow(g, 710, theme.side);
  jarShelf(g, 812, -8, 80);
  ovalRug(g, 772, 290, 98, 42, '#ffe2a8');
  catTree(g, 708, 160);
  paintPlantCorner(g, 852, 118, 1.1);
  sideTable(g, 772, 268);
  pouf(g, 722, 296, '#eda69a');
  pouf(g, 826, 298, PAL.honey);
  bookcase(g, 752, 398);
  paintPlantCorner(g, 690, 450, 0.9);

  // the near end of the room (tall screens)
  ovalRug(g, 320, 650, 196, 70, '#e0d5f2');
  sofa(g, 320, 584);
  sideTable(g, 150, 596);
  sideTable(g, 492, 596);
  pouf(g, 232, 676, PAL.blush);
  pouf(g, 410, 682, '#b7dbc0');
  yarn(g, 318, 668, 9, PAL.gold);
  paintPlantCorner(g, 62, 580, 1.25);
  paintPlantCorner(g, 580, 592, 1.2);
  catTree(g, 80, 716);
  bookcase(g, 500, 690);
  for (const [x, y] of [[-150, 600], [790, 610]]) { ovalRug(g, x, y + 50, 90, 38, '#edc5af'); catBed(g, x, y + 46, '#ebbfa1'); paintPlantCorner(g, x + 70, y, 1); }
}

// cutesy extras: a scalloped awning over the counter, wall hearts and sparkles, flower pots
function awning(g, x, y, w) {
  const n = 9, sw = w / n;
  for (let i = 0; i < n; i++) {
    const a = x + i * sw;
    g.beginPath();
    g.moveTo(a, y);
    g.lineTo(a + sw, y);
    g.lineTo(a + sw, y + 13);
    g.arc(a + sw / 2, y + 13, sw / 2, 0, Math.PI);
    g.closePath();
    inkPath(g, i % 2 ? PAL.paper : PAL.rose, 1.3);
  }
  box(g, x - 4, y - 7, w + 8, 9, 4.5, PAL.walnut, 1.4, 0.4);
}

function sparkle(g, x, y, r, color) {
  g.beginPath();
  g.moveTo(x, y - r);
  g.quadraticCurveTo(x, y, x + r, y);
  g.quadraticCurveTo(x, y, x, y + r);
  g.quadraticCurveTo(x, y, x - r, y);
  g.quadraticCurveTo(x, y, x, y - r);
  g.fillStyle = color;
  g.fill();
}

function flowerPot(g, x, y) {
  for (const a of [-2.3, -1.6, -0.8]) leaf(g, x, y - 12, 13, a, PAL.leaf, 0.9);
  for (const [dx, dy, c] of [[-8, -20, PAL.rose], [1, -27, PAL.goldPale], [9, -19, PAL.blush]]) flower(g, x + dx, y + dy, 4.6, c);
  pot(g, x, y - 13, 19, PAL.terracotta);
  heartPath(g, x, y - 6, 6);
  g.fillStyle = PAL.blush;
  g.fill();
}

function paintCute(g) {
  awning(g, 16, -74, 186);
  for (const [x, y, s] of [[262, -74, 11], [430, -62, 9], [596, -92, 10], [-70, -96, 10], [736, -100, 11], [108, -110, 8]]) {
    heartPath(g, x, y, s);
    inkPath(g, PAL.rose, 1.1);
  }
  for (const [x, y, r] of [[280, -88, 6], [414, -48, 5], [578, -76, 6], [-92, -74, 5], [756, -78, 6], [128, -98, 5], [228, -106, 5], [644, -118, 6]]) {
    sparkle(g, x, y, r, PAL.gold);
  }
  for (const [x, y] of [[-96, 176], [666, 232], [214, 646], [430, 646]]) flowerPot(g, x, y);
}

// window beam, lamps and grain, over everything static
function paintLight(g, rng) {
  g.save();
  const beam = g.createLinearGradient(520, 30, 360, 280);
  beam.addColorStop(0, 'rgba(255,231,190,0.30)');
  beam.addColorStop(1, 'rgba(255,231,190,0)');
  g.fillStyle = beam;
  g.beginPath();
  g.moveTo(456, 58); g.lineTo(556, 58); g.lineTo(458, 268); g.lineTo(314, 262);
  g.closePath();
  g.fill();
  for (const [x, y, r] of [[250, 14, 36], [506, 10, 80]]) {
    const glow = g.createRadialGradient(x, y, 2, x, y, r);
    glow.addColorStop(0, 'rgba(255,226,150,0.24)');
    glow.addColorStop(1, 'rgba(255,226,150,0)');
    g.fillStyle = glow;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.restore();
  // paper grain
  for (let i = 0; i < 16000; i++) {
    g.fillStyle = i % 2 ? 'rgba(255,255,255,0.09)' : 'rgba(131,94,103,0.048)';
    g.fillRect(WORLD.x + rng() * WORLD.w, WORLD.y + rng() * WORLD.h, 1, 1);
  }
}

function paintRoom(g, up, menu, look) {
  const rng = makeRng(1337);
  const decor = up.decor || 0, treats = up.treats || 0;
  paintFloor(g, rng);
  paintWall(g, rng, themeOf(look));
  paintWallDecor(g, up);
  paintWindow(g, decor, treats, look);
  paintDoor(g, decor);
  paintRugs(g);
  // half-round doormat
  g.beginPath();
  g.moveTo(224, 75); g.quadraticCurveTo(226, 92, 250, 92); g.quadraticCurveTo(274, 92, 276, 75);
  g.closePath();
  inkPath(g, '#e7bda6', 1.4);
  line(g, [231, 77, 235, 86, 250, 86.5, 269, 77], PAL.paper, 1.2);
  paintCounter(g, up, menu, look);
  paintMilestones(g, look.tier);
  paintFurniture(g, up);
  paintWings(g, themeOf(look));
  paintCute(g);
  paintLight(g, rng);
}

export function drawCachedRoom(ctx, up, menu, look = DEFAULT_LOOK) {
  const key = `${up.decor}|${up.treats}|${up.espresso}|${up.toys}|${menu}|${look.theme}|${look.tier}`;
  if (!roomCache || key !== roomKey) {
    roomKey = key;
    if (!roomCache) {
      roomCache = document.createElement('canvas');
      roomCache.width = WORLD.w * SCALE;
      roomCache.height = WORLD.h * SCALE;
    }
    const g = roomCache.getContext('2d');
    g.setTransform(SCALE, 0, 0, SCALE, -WORLD.x * SCALE, -WORLD.y * SCALE);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    paintRoom(g, up, menu, look);
  }
  ctx.drawImage(roomCache, WORLD.x, WORLD.y, WORLD.w, WORLD.h);
}

// ---- live extras ----

// one of two twinkle frames of the fairy light string
function fairyFrame(n) {
  return sprite(`fairy-${n}`, 244, 24, g => {
    g.translate(-204, 0);
    g.lineCap = 'round';
    line(g, [212, 4, 270, 20, 328, 5], PAL.inkSoft, 1);
    line(g, [328, 5, 386, 20, 444, 4], PAL.inkSoft, 1);
    for (let i = 0; i < 12; i++) {
      const t = (i % 6 + 0.5) / 6, x0 = i < 6 ? 212 : 328;
      const x = x0 + 116 * t, y = 4 + 31 * t * (1 - t) + 4;
      const on = i % 2 === n;
      if (on) blob(g, x, y, 6.5, 6.5, 'rgba(255,224,130,0.42)', 0);
      blob(g, x, y, 2.6, 3.4, on ? '#ffe5b8' : [PAL.gold, PAL.rose, PAL.honey][i % 3], 0.9);
    }
  });
}

const RAIN_DROPS = 14, SNOW_FLAKES = 12;
const RAIN_SPEED = 0.5, SNOW_SPEED = 0.07; // window heights per second
const SKY_TOP = -30, SKY_DEPTH = 76;

// rain or snow behind the glass; keeps clear of the curtains once they are up
function drawWeather(ctx, up, theme, t) {
  if (theme !== 'autumn' && theme !== 'winter') return;
  const rain = theme === 'autumn';
  const left = (up.decor || 0) >= 2 ? 470 : 458, width = 1012 - left * 2;
  ctx.save();
  windowArch(ctx, 3);
  ctx.clip();
  ctx.beginPath();
  for (let i = 0; i < (rain ? RAIN_DROPS : SNOW_FLAKES); i++) {
    const p = (t * (rain ? RAIN_SPEED : SNOW_SPEED) + i * 0.618) % 1;
    const x = left + (i * 0.381 % 1) * width + (rain ? 0 : Math.sin(t + i) * 3);
    const y = SKY_TOP + p * SKY_DEPTH;
    if (rain) {
      ctx.moveTo(x, y);
      ctx.lineTo(x - 2, y + 7);
    } else {
      ctx.moveTo(x + 1.8, y);
      ctx.arc(x, y, 1.2 + i % 3 * 0.3, 0, TAU);
    }
  }
  if (rain) {
    ctx.strokeStyle = '#8fa3b0';
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    ctx.stroke();
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
  ctx.restore();
}

export function drawRoomAtmosphere(ctx, up, ui, look = DEFAULT_LOOK) {
  const t = ui.reduced ? 0 : ui.time;
  const alpha = ctx.globalAlpha;
  drawWeather(ctx, up, look.theme, t);
  if ((up.decor || 0) >= 1) {
    const mix = ui.reduced ? 0 : (Math.sin(t * 2) + 1) / 2;
    ctx.drawImage(fairyFrame(0), 204, -55, 244, 24);
    ctx.globalAlpha = alpha * mix;
    ctx.drawImage(fairyFrame(1), 204, -55, 244, 24);
    ctx.globalAlpha = alpha;
  }
  // dust motes in the window light
  ctx.fillStyle = '#ffedcf';
  for (let i = 0; i < 8; i++) {
    const p = (t * 0.035 + i * 0.137) % 1;
    ctx.globalAlpha = alpha * 0.7 * Math.sin(p * Math.PI);
    ctx.beginPath();
    ctx.arc(505 - p * 130 + (i % 4) * 14 + Math.sin(t + i) * 3, 70 + p * 170 + (i % 3) * 9, 1 + i % 2 * 0.5, 0, TAU);
    ctx.fill();
  }
  // two steam curls: espresso machine and mugs
  ctx.strokeStyle = '#fff3f0';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const p = (t * 0.45 + i * 0.5) % 1;
    const x = i ? 86 : 48, y = (i ? 24 : 24) - p * 14;
    ctx.globalAlpha = alpha * 0.8 * (1 - p);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x - 4, y - 3, x + 4, y - 6, x, y - 10);
    ctx.stroke();
  }
  ctx.globalAlpha = alpha;
}
