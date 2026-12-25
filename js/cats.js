// Cat breeds, drawing and labels.
// All recipes face right with the anchor at the cat's position; the paws rest at y +12.
// Bodies and heads are cached sprites; tails, legs and faces are drawn live.
import { H, CAT_NAMES, FAV_TOY, PET_TIME } from './sim.js';
import { PAL, sprite, inkPath, heartPath } from './ink.js';

const INK = PAL.ink;
const SOFT = PAL.inkSoft;
const WHITE = '#fffaf0';
const PINK = '#e28e94';
const PAD = '#e89ba2';
const HAND = '#f4cba8';
const TAU = Math.PI * 2;
const FONT = 'ui-rounded, "Nunito", "Segoe UI", system-ui, sans-serif';

// hex colour moved towards black (k < 0) or white (k > 0) by the fraction k
function tone(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const t = k < 0 ? 0 : 255;
  const a = Math.abs(k);
  const mix = v => Math.round(v + (t - v) * a);
  return '#' + ((1 << 24) | (mix((n >> 16) & 255) << 16) | (mix((n >> 8) & 255) << 8) | mix(n & 255)).toString(16).slice(1);
}

export const CAT_BREEDS = [
  { body: '#f7ebd9', accent: '#d09064', ear: '#e7b496', collar: '#c27c5f', pattern: 'calico', label: 'Cream Calico',
    eyes: ['#cc994d', '#cc994d'], wide: 1.02, tall: 1.05, tail: 'short' },
  { body: '#dca065', accent: '#b27c50', ear: '#f2c191', collar: '#87a271', pattern: 'tabby', label: 'Ginger Tabby',
    eyes: ['#819c5d', '#819c5d'], size: 1.08, tail: 'ringed' },
  { body: '#e8c48b', accent: '#9d7355', ear: '#f5dec0', collar: '#939faf', pattern: 'spot', label: 'Caramel Spot',
    eyes: ['#a9794f', '#a9794f'], wide: 1.1, tall: 1.03, folded: true },
  { body: '#f0e4d4', accent: '#856b5a', ear: '#b58b7c', collar: '#db8e8d', pattern: 'siamese', label: 'Siamese Point',
    eyes: ['#6a9dbe', '#6a9dbe'], wide: 0.93, tall: 0.92, tail: 'long' },
  { body: '#fffaf4', accent: '#e5d4c2', ear: '#f3c1c1', collar: '#cc994d', pattern: 'solid', label: 'Snow White',
    eyes: ['#6a9dbe', '#d5a64f'], fluffy: true, tail: 'plume' },
  { body: '#7b695e', accent: '#f7f3ee', ear: '#bc8c8b', collar: '#db8e8d', pattern: 'tuxedo', label: 'Tuxedo',
    eyes: ['#dbc158', '#dbc158'], wide: 0.95, tall: 1.04, tallEars: true, dark: true },
  { body: '#c5875b', accent: '#996a4d', ear: '#e8b089', collar: '#c27c5f', pattern: 'waffle', label: 'Cinnamon Tabby',
    eyes: ['#71a28b', '#71a28b'], size: 0.92, wide: 0.96, tall: 0.96, head: 1.14 },
  { body: '#979da3', accent: '#828487', ear: '#d3a9ac', collar: '#c89372', pattern: 'silver', label: 'Russian Blue',
    eyes: ['#92c06f', '#92c06f'], cheeks: true, tail: 'thick', dark: true },
];

export function getBreed(cat) {
  const idx = CAT_NAMES.indexOf(cat.name);
  return CAT_BREEDS[idx >= 0 ? idx % CAT_BREEDS.length : cat.id % CAT_BREEDS.length];
}

// ---------- shapes ----------

function oval(g, x, y, rx, ry, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, TAU);
}

function fillOval(g, colour, x, y, rx, ry, rot = 0) {
  g.fillStyle = colour;
  oval(g, x, y, rx, ry, rot);
  g.fill();
}

// closed path from a start point and a list of bezier segments
function blob(g, x0, y0, segs) {
  g.moveTo(x0, y0);
  for (const s of segs) g.bezierCurveTo(...s);
  g.closePath();
}

// Fill a shape in three tones (coat markings go between the base and the shading) and ink it.
function solid(g, path, fill, marks, lineWidth = 1.6, drop = 3.4) {
  g.beginPath();
  path(g);
  g.fillStyle = fill;
  g.fill();
  g.save();
  g.clip();
  if (marks) marks(g);
  // shade crescent on the lower right: everything outside the shape moved up and left
  g.translate(-drop * 0.8, -drop);
  g.beginPath();
  g.rect(-60, -60, 140, 140);
  path(g);
  g.fillStyle = 'rgba(140,110,86,0.088)';
  g.fill('evenodd');
  // highlight crescent on the upper left
  g.translate(drop * 1.6, drop * 2);
  g.beginPath();
  g.rect(-60, -60, 140, 140);
  path(g);
  g.fillStyle = 'rgba(255,252,240,.22)';
  g.fill('evenodd');
  g.restore();
  g.beginPath();
  path(g);
  inkPath(g, null, lineWidth);
}

function softLine(g, width, x0, y0, cx, cy, x1, y1) {
  g.strokeStyle = SOFT;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x0, y0);
  g.quadraticCurveTo(cx, cy, x1, y1);
  g.stroke();
}

// a thick inked limb along a quadratic curve
function limb(g, fill, width, x0, y0, cx, cy, x1, y1) {
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x0, y0);
  g.quadraticCurveTo(cx, cy, x1, y1);
  g.strokeStyle = INK;
  g.lineWidth = width + 2.8;
  g.stroke();
  g.strokeStyle = fill;
  g.lineWidth = width;
  g.stroke();
}

const sockColour = b => (b.pattern === 'tuxedo' || b.pattern === 'siamese') ? b.accent : b.body;

function paw(g, b, x, y, rx = 3.5, ry = 2.6) {
  oval(g, x, y, rx, ry);
  inkPath(g, sockColour(b), 1.6);
  g.strokeStyle = SOFT;
  g.lineWidth = 0.8;
  g.beginPath();
  g.moveTo(x - 1.1, y + ry - 1.5);
  g.lineTo(x - 1.1, y + ry - 0.1);
  g.moveTo(x + 1.1, y + ry - 1.5);
  g.lineTo(x + 1.1, y + ry - 0.1);
  g.stroke();
}

// ---------- bodies ----------

const BODY = {
  walk: g => blob(g, -4, -13, [[6, -14, 14, -9, 14, -2], [14, 5, 8, 8, -2, 8.5], [-14, 9.5, -21, 5, -20.5, -2], [-20, -10, -13, -13, -4, -13]]),
  sit: g => blob(g, 3, -13, [[10, -13, 12.5, -4, 12.5, 3], [13.5, 10, 10, 13, 2, 13], [-10, 13.5, -15, 10, -13, 3], [-11, -5, -5, -13, 3, -13]]),
  loaf: g => blob(g, -4, -6.5, [[8, -7.5, 15.5, -2, 15.5, 4], [15.5, 11, 8, 12.5, -4, 12.5], [-17, 12.5, -21.5, 10, -21, 3.5], [-20.5, -4, -14, -6.5, -4, -6.5]]),
  curl: g => blob(g, -3, -9, [[10, -10, 17, -3, 16.5, 4], [16, 11, 8, 13, -2, 13], [-13, 13, -18.5, 9, -18, 3], [-17.5, -4, -12, -8.5, -3, -9]]),
  belly: g => blob(g, -5, -3, [[7, -4, 14, 0, 14, 5], [14, 11, 6, 13, -4, 13], [-15, 13, -21, 11, -20.5, 5], [-20, -1, -14, -2.5, -5, -3]]),
  stretch: g => blob(g, -10, -13, [[-1, -14, 3, -5, 9, -1], [16, 2, 19, 6, 15, 10], [11, 13, 3, 9, -5, 8], [-16, 8, -21, 4, -20.5, -3], [-20, -10, -16, -13, -10, -13]]),
  back: g => blob(g, 0, -9, [[10, -9, 15, 0, 15.5, 6], [16, 12, 9, 13, 0, 13], [-9, 13, -16, 12, -15.5, 6], [-15, 0, -10, -9, 0, -9]]),
};

function stripes(g, colour, list, width) {
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.lineCap = 'round';
  for (const s of list) {
    g.beginPath();
    g.moveTo(s[0], s[1]);
    g.quadraticCurveTo(s[2], s[3], s[4], s[5]);
    g.stroke();
  }
}

// coat markings, clipped to the body; the offsets line them up with each pose's back
function coat(g, b, pose) {
  const dy = { walk: -3, sit: 0, loaf: 3, curl: 1, belly: 6, stretch: -4, back: 0 }[pose];
  g.save();
  g.translate(pose === 'back' ? 3 : 0, dy);
  if (b.pattern === 'calico') {
    fillOval(g, b.accent, -12, -5, 9, 7, 0.3);
    fillOval(g, b.accent, -6, -8, 6, 5);
    fillOval(g, '#8d6b59', 5, -9, 6.5, 6, -0.4);
    fillOval(g, b.accent, -17, 9, 4.5, 4);
  } else if (b.pattern === 'spot') {
    fillOval(g, b.accent, -9, -4, 8, 6.5, 0.5);
    fillOval(g, b.accent, -2, -6, 4.5, 4);
  } else if (b.pattern === 'tabby') {
    stripes(g, b.accent, [
      [-16, -9, -12, -5, -13, 2], [-9, -12, -5, -7, -6, 1],
      [-2, -13, 2, -8, 1, -1], [5, -12, 9, -8, 8, -2],
    ], 2.8);
  } else if (b.pattern === 'waffle') {
    stripes(g, b.accent, [
      [-18, -5, -6, -10, 7, -6], [-19, 0, -6, -5, 7, -1], [-18, 5, -6, 0, 6, 4],
      [-13, -12, -14, -2, -11, 7], [-7, -13, -8, -3, -5, 6], [-1, -13, -1, -3, 1, 6],
    ], 1.4);
  } else if (b.pattern === 'silver') {
    stripes(g, 'rgba(225,238,250,.55)', [[-15, -4, -9, -10, 0, -9]], 2.6);
  } else if (b.pattern === 'siamese') {
    fillOval(g, 'rgba(163,128,103,0.176)', -13, 2, 9, 9);
  }
  g.restore();
  if (pose === 'back') return;
  // white or cream front
  const front = { walk: [12, -1, 5, 6], sit: [6, 0, 6, 9], loaf: [13, 5, 6, 8], curl: [13, 8, 5, 5], stretch: [13, 6, 6, 5] }[pose];
  if (front) {
    const colour = b.pattern === 'tuxedo' || b.fluffy ? b.accent
      : b.pattern === 'tabby' || b.pattern === 'waffle' ? 'rgba(255,240,214,.75)' : null;
    if (colour) fillOval(g, colour, ...front, -0.15);
  }
  if (pose === 'belly') fillOval(g, b.dark || b.pattern === 'siamese' ? tone(b.body, 0.3) : '#fff6e6', -3, 1, 13, 7.5);
}

// scalloped ruff of the long-haired cat
function ruff(g, x, y, w) {
  g.beginPath();
  g.moveTo(x - w, y - 4);
  g.quadraticCurveTo(x - w - 3, y + 3, x - w + 3, y + 3);
  g.quadraticCurveTo(x - w + 3, y + 9, x - 2, y + 6);
  g.quadraticCurveTo(x, y + 11, x + 3, y + 6);
  g.quadraticCurveTo(x + w - 2, y + 9, x + w - 2, y + 3);
  g.quadraticCurveTo(x + w + 3, y + 2, x + w, y - 4);
  inkPath(g, WHITE, 1.4);
}

function drawBody(g, b, pose) {
  if (pose === 'sit') paw(g, b, -7, 11.5, 5, 2.4); // hind foot peeking out
  solid(g, BODY[pose], b.body, gg => coat(gg, b, pose));
  if (pose === 'sit') {
    softLine(g, 1.1, -11, 8, -8, -1, 0, 4); // haunch
    softLine(g, 1.1, 0, 4, 2, 8, -2, 12);
    softLine(g, 1.1, 8.5, 4, 8.5, 8, 8.5, 11); // between the front legs
    if (b.fluffy) ruff(g, 5, -4, 9);
    paw(g, b, 5, 11.4);
    paw(g, b, 12, 11.4);
  } else if (pose === 'loaf') {
    softLine(g, 1.1, -15, 9, -13, -1, -3, 3);
    if (b.fluffy) ruff(g, 9, 1, 9);
    paw(g, b, 6, 11.6, 3.8, 2.2);
    paw(g, b, 13.5, 11.2, 3.8, 2.2);
  } else if (pose === 'curl') {
    softLine(g, 1.2, -14, 7, -13, -4, 0, -2);
    softLine(g, 1.2, 0, -2, 6, 0, 5, 5);
  } else if (pose === 'back') {
    softLine(g, 1.1, -12, 10, -13, 1, -5, 1);
    softLine(g, 1.1, 12, 10, 13, 1, 5, 1);
  } else if (b.fluffy && pose === 'walk') {
    ruff(g, 9, -5, 7);
  } else if (b.fluffy && pose === 'stretch') {
    ruff(g, 10, 1, 7);
  }
}

function stampBody(ctx, b, pose) {
  const img = sprite(`cat:body:${CAT_BREEDS.indexOf(b)}:${pose}`, 56, 44, g => {
    g.translate(30, 24);
    drawBody(g, b, pose);
  });
  ctx.drawImage(img, -30, -24, 56, 44);
}

// ---------- head ----------

function skull(b) {
  const w = b.cheeks ? 14 : 13;
  return g => blob(g, 0, -10.5, [
    [8, -11, 12, -6.5, w, 2], [w + 1, 8.5, 7, 11.5, 0, 11.5],
    [-7, 11.5, -w - 1, 8.5, -w, 2], [-12, -6.5, -8, -11, 0, -10.5],
  ]);
}

// one ear, side -1 left or 1 right; out = turned outwards (sulking)
function ear(g, b, side, out) {
  const fill = b.pattern === 'siamese' ? b.accent : b.pattern === 'calico' ? (side < 0 ? b.accent : '#8d6b59') : b.body;
  g.save();
  g.translate(side * 8, -7);
  g.scale(side, 1);
  if (out) g.rotate(0.5);
  if (b.folded) {
    g.beginPath();
    g.moveTo(-4, -2);
    g.bezierCurveTo(-1, -9, 8, -8, 8, 0);
    g.quadraticCurveTo(4, 1, -4, -2);
    inkPath(g, fill, 1.8);
    softLine(g, 1, -1, -4.5, 4, -3, 7, 0);
  } else {
    const h = b.tallEars ? 13.5 : 11;
    g.beginPath();
    g.moveTo(-5.5, -2);
    g.quadraticCurveTo(-1, -h, 3.4, -h - 0.6);
    g.quadraticCurveTo(5.4, -h - 0.6, 5.6, -h + 1.6);
    g.quadraticCurveTo(7, -4, 5.5, 3);
    inkPath(g, fill, 2);
    g.beginPath();
    g.moveTo(-2.2, -2.5);
    g.quadraticCurveTo(0.6, -h + 3.5, 3.6, -h + 2.4);
    g.quadraticCurveTo(5, -4, 3.6, 0);
    g.fillStyle = b.ear;
    g.fill();
  }
  g.restore();
}

function headMarks(g, b) {
  if (b.pattern === 'calico') {
    fillOval(g, b.accent, -10, -6, 9.5, 8, -0.4);
    fillOval(g, '#8d6b59', 9, -9, 7, 6, 0.5);
  } else if (b.pattern === 'spot') {
    fillOval(g, b.accent, 5.5, -2, 7, 8, -0.3);
  } else if (b.pattern === 'tabby' || b.pattern === 'waffle') {
    fillOval(g, 'rgba(255,240,214,.85)', 0, 7, 6.5, 4.5);
    g.strokeStyle = b.accent;
    g.lineWidth = 1.8;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(-5, -5);
    g.lineTo(-3.6, -9);
    g.lineTo(0, -6);
    g.lineTo(3.6, -9);
    g.lineTo(5, -5);
    g.stroke();
    stripes(g, b.accent, [[-14, 1, -11, 1, -9.5, 2], [-13.5, 5, -11, 4.6, -9.5, 5], [14, 1, 11, 1, 9.5, 2], [13.5, 5, 11, 4.6, 9.5, 5]], 1.6);
  } else if (b.pattern === 'siamese') {
    fillOval(g, 'rgba(138,110,92,0.36)', 0, 3, 10.5, 8.5);
    fillOval(g, b.accent, 0, 4.5, 7, 6);
  } else if (b.pattern === 'tuxedo') {
    g.fillStyle = b.accent;
    g.beginPath();
    g.moveTo(0, -8);
    g.quadraticCurveTo(1.6, 0, 9, 6);
    g.quadraticCurveTo(10, 14, 0, 13);
    g.quadraticCurveTo(-10, 14, -9, 6);
    g.quadraticCurveTo(-1.6, 0, 0, -8);
    g.fill();
  } else if (b.pattern === 'silver') {
    stripes(g, 'rgba(225,238,250,.5)', [[-9, -5, -6, -9, -1, -9]], 2);
    fillOval(g, 'rgba(225,235,244,.35)', 0, 7, 7, 4.5);
  }
}

// head with ears and collar, centred on 0, 0
function drawHead(g, b, out) {
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-8.5, 8.5);
  g.quadraticCurveTo(0, 16.5, 8.5, 8.5);
  g.strokeStyle = INK;
  g.lineWidth = 4.4;
  g.stroke();
  g.strokeStyle = b.collar;
  g.lineWidth = 2.5;
  g.stroke();
  ear(g, b, -1, out);
  ear(g, b, 1, out);
  if (b.fluffy || b.cheeks) {
    for (const s of [-1, 1]) { // cheek tufts
      g.beginPath();
      g.moveTo(s * 11, -1);
      g.quadraticCurveTo(s * 15, 3, s * 17, 3);
      g.lineTo(s * 13.5, 5.5);
      g.lineTo(s * 15.5, 8);
      g.quadraticCurveTo(s * 11, 10, s * 8, 9);
      inkPath(g, b.body, 1.6);
    }
  }
  solid(g, skull(b), b.body, gg => headMarks(gg, b), 1.6, 3);
  oval(g, 1, 13.2, 2.2, 2.2);
  inkPath(g, PAL.gold, 0.9);
  fillOval(g, '#fff6cf', 0.3, 12.5, 0.7, 0.7);
}

function stampHead(ctx, b, out) {
  const img = sprite(`cat:head:${CAT_BREEDS.indexOf(b)}:${out ? 'out' : 'up'}`, 44, 44, g => {
    g.translate(22, 25);
    drawHead(g, b, out);
  });
  ctx.drawImage(img, -22, -25, 44, 44);
}

// eyes: 'open' | 'happy' | 'closed' | 'half'; mouth: 'w' | 'flat' | 'smile'
function drawFace(g, b, eyes, mouth, big = 1) {
  const lid = b.dark ? '#fbf1dc' : INK;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const x = s * 5.6;
    if (eyes === 'happy' || eyes === 'closed') {
      g.strokeStyle = lid;
      g.lineWidth = 1.5;
      g.beginPath();
      if (eyes === 'happy') g.arc(x, 1.6, 2.9, Math.PI * 1.13, Math.PI * 1.87);
      else g.arc(x, -1.4, 2.9, Math.PI * 0.17, Math.PI * 0.83);
      g.stroke();
      continue;
    }
    const rx = 3 * big;
    const ry = 3.6 * big;
    g.save();
    if (eyes === 'half') {
      g.beginPath();
      g.rect(x - 6, -0.6, 12, 9);
      g.clip();
    }
    oval(g, x, 0, rx, ry);
    g.fillStyle = b.eyes[s < 0 ? 0 : 1];
    g.fill();
    g.strokeStyle = b.dark ? '#f4ead2' : INK;
    g.lineWidth = b.dark ? 0.8 : 1;
    g.stroke();
    fillOval(g, '#6a5548', x, 0.3, 1.8 * big, 2.7 * big);
    g.restore();
    fillOval(g, '#ffffff', x - 0.9, eyes === 'half' ? 0.6 : -1.2, 1.1, 1.1);
    if (eyes === 'half') {
      g.strokeStyle = lid;
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(x - rx - 0.5, -0.6 - s * 0.7);
      g.lineTo(x + rx + 0.5, -0.6 + s * 0.7);
      g.stroke();
    }
  }
  fillOval(g, 'rgba(224,128,144,0.352)', -9, 5, 3, 1.9);
  fillOval(g, 'rgba(224,128,144,0.352)', 9, 5, 3, 1.9);
  g.fillStyle = b.pattern === 'siamese' ? INK : PINK;
  g.beginPath();
  g.moveTo(-1.6, 3.4);
  g.quadraticCurveTo(0, 2.8, 1.6, 3.4);
  g.quadraticCurveTo(1, 5, 0, 5.4);
  g.quadraticCurveTo(-1, 5, -1.6, 3.4);
  g.fill();
  g.strokeStyle = b.pattern === 'siamese' ? '#f6e6d8' : INK;
  g.lineWidth = 1;
  g.beginPath();
  if (mouth === 'flat') {
    g.moveTo(-2.6, 7.6);
    g.lineTo(2.6, 7.3);
  } else if (mouth === 'smile') {
    g.moveTo(-3, 6.4);
    g.quadraticCurveTo(0, 11.4, 3, 6.4);
    g.quadraticCurveTo(0, 7.6, -3, 6.4);
    g.fillStyle = PAL.roseDeep;
    g.fill();
  } else {
    g.moveTo(0, 5.4);
    g.quadraticCurveTo(-0.4, 7.8, -3, 6.8);
    g.moveTo(0, 5.4);
    g.quadraticCurveTo(0.4, 7.8, 3, 6.8);
  }
  g.stroke();
  g.strokeStyle = b.dark ? 'rgba(255,248,232,.85)' : 'rgba(120,96,82,0.48)';
  g.lineWidth = 0.9;
  g.beginPath();
  for (const s of [-1, 1]) {
    g.moveTo(s * 8.5, 4);
    g.quadraticCurveTo(s * 13, 2.6, s * 16.5, 3);
    g.moveTo(s * 8.5, 6);
    g.quadraticCurveTo(s * 13, 6.2, s * 16, 7.8);
  }
  g.stroke();
}

// ---------- tail and legs (live) ----------

const TX = new Float32Array(15);
const TY = new Float32Array(15);
const NX = new Float32Array(15);
const NY = new Float32Array(15);

// tapered tail along a cubic curve [x0,y0, c1x,c1y, c2x,c2y, x1,y1]
function tail(g, b, p) {
  const plume = b.tail === 'plume';
  const thick = b.tail === 'thick';
  const w0 = plume ? 8 : thick ? 9 : 7;
  const w1 = plume ? 7 : thick ? 6 : 4.4;
  const short = b.tail === 'short' ? 0.82 : 1;
  const long = b.tail === 'long' ? 1.14 : 1;
  for (let i = 0; i < 15; i++) {
    const t = i / 14 * short;
    const u = 1 - t;
    const x = u * u * u * p[0] + 3 * u * u * t * p[2] + 3 * u * t * t * p[4] + t * t * t * p[6];
    const y = u * u * u * p[1] + 3 * u * u * t * p[3] + 3 * u * t * t * p[5] + t * t * t * p[7];
    TX[i] = p[0] + (x - p[0]) * long;
    TY[i] = p[1] + (y - p[1]) * long;
  }
  const half = i => (w0 + (w1 - w0) * i / 14) / 2 + (plume ? Math.sin(i / 14 * Math.PI) * 2.6 : 0);
  for (let i = 0; i < 15; i++) {
    const a = Math.max(0, i - 1);
    const z = Math.min(14, i + 1);
    const d = Math.hypot(TX[z] - TX[a], TY[z] - TY[a]) || 1;
    NX[i] = -(TY[z] - TY[a]) / d;
    NY[i] = (TX[z] - TX[a]) / d;
  }
  g.beginPath();
  for (let i = 0; i < 15; i++) g.lineTo(TX[i] + NX[i] * half(i), TY[i] + NY[i] * half(i));
  const ang = Math.atan2(NY[14], NX[14]);
  g.arc(TX[14], TY[14], half(14), ang, ang - Math.PI, true);
  for (let i = 14; i >= 0; i--) g.lineTo(TX[i] - NX[i] * half(i), TY[i] - NY[i] * half(i));
  inkPath(g, b.pattern === 'siamese' ? b.accent : b.body, 2);
  if (b.tail === 'ringed' || b.pattern === 'waffle') {
    g.strokeStyle = b.accent;
    g.lineWidth = 2.6;
    g.lineCap = 'butt';
    g.beginPath();
    for (const i of [5, 8, 11]) {
      const h = half(i) * 0.72;
      g.moveTo(TX[i] + NX[i] * h, TY[i] + NY[i] * h);
      g.lineTo(TX[i] - NX[i] * h, TY[i] - NY[i] * h);
    }
    g.stroke();
    g.lineCap = 'round';
  }
  if (b.pattern === 'tuxedo' || b.pattern === 'calico') {
    fillOval(g, b.accent, TX[13], TY[13], half(13) - 0.9, half(13) - 0.9);
  }
  if (plume) {
    g.strokeStyle = tone(b.accent, -0.1);
    g.lineWidth = 1.2;
    g.beginPath();
    for (const i of [3, 7, 11]) {
      g.moveTo(TX[i], TY[i]);
      g.lineTo(TX[i + 2] + 1.5, TY[i + 2] + 1);
    }
    g.stroke();
  }
}

// one walking leg from the hip to a paw
function leg(g, b, x, swing, lift, far) {
  const foot = 12 - lift;
  limb(g, far ? tone(b.body, -0.18) : b.body, 4.4, x, 3, x + swing * 0.4, 7, x + swing, foot - 1);
  oval(g, x + swing + 1, foot, 3.4, 2.4);
  inkPath(g, far ? tone(sockColour(b), -0.18) : sockColour(b), 1.4);
}

// ---------- the whole cat ----------

function poseOf(c) {
  // someone is stroking it: it stops and sits, unless it is already curled up or on the sill
  if (c.hold > 0) {
    const home = Math.hypot(c.tx - c.x, c.ty - c.y) < 3;
    return home && c.spot === 'sill' ? 'sill' : home && c.spot?.startsWith('bed') ? 'curl' : 'sit';
  }
  if (Math.hypot(c.tx - c.x, c.ty - c.y) > 3) return 'walk';
  if (c.spot) {
    if (c.spot.startsWith('bed')) return 'curl';
    return c.spot === 'sill' ? 'sill' : 'sit';
  }
  if (c.mood < 25) return 'loaf';
  if (!(c.pause > 0.25)) return 'sit';
  return ['loaf', 'wash', 'belly', 'stretch'][c.id % 4];
}

const HEAD_AT = {
  walk: [11, -12], sit: [5, -15], wash: [5, -13], loaf: [10, -7], curl: [7, 2],
  belly: [15, 0], stretch: [15, -1], sill: [0, -13],
};

// visual = {facing, squish, petted}
export function drawCat(ctx, cat, visual, ui) {
  const c = cat;
  const b = getBreed(c);
  const t = ui.reduced ? 0 : ui.time;
  const pose = poseOf(c);
  const size = b.size || 1;
  const squish = visual.squish || 0;
  const petting = visual.petting != null;
  const sulk = c.mood < 25 && squish < 0.2 && !petting;
  const phase = t * 10 + c.id;
  const bob = pose === 'walk' && !ui.reduced ? Math.abs(Math.sin(phase)) * 1.2 : 0;
  const facing = pose === 'sill' ? 1 : visual.facing;
  const perched = pose === 'sill' || pose === 'curl';

  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (!perched) fillOval(ctx, PAL.shadow, -4, 13.5, 20 * size * (pose === 'sit' || pose === 'wash' ? 0.85 : 1), 5);
  if (ui.hovered) {
    ctx.strokeStyle = PAL.rose;
    ctx.lineWidth = 2;
    oval(ctx, -1, 12.5, 25, 8);
    ctx.stroke();
  }

  // scale and squash about the paws
  const breath = pose === 'curl' && !ui.reduced ? Math.sin(t * 2.2 + c.id) * 0.03 : 0;
  ctx.translate(0, 12);
  ctx.scale(facing * size * (1 + squish * 0.14), size * (1 - squish * 0.13 + breath));
  ctx.translate(0, -12);

  const wide = b.wide || 1;
  const tall = b.tall || 1;
  const body = () => {
    ctx.save();
    ctx.translate(0, 12);
    ctx.scale(wide, tall);
    ctx.translate(0, -12);
    stampBody(ctx, b, pose === 'wash' ? 'sit' : pose === 'sill' ? 'back' : pose);
    ctx.restore();
  };

  const wag = ui.reduced ? 0 : Math.sin(t * (c.mood > 60 ? 4 : 2) + c.id);
  const buzz = c.mood > 80 && !ui.reduced ? Math.sin(t * 32) * 0.9 : 0;
  const thump = sulk && !ui.reduced ? Math.max(0, Math.sin(t * 5 + c.id)) * 7 : 0;

  if (pose === 'walk') {
    const s = ui.reduced ? 0 : Math.sin(phase) * 4.5;
    const lift = ui.reduced ? 0 : Math.cos(phase) * 2;
    tail(ctx, b, [-17 * wide, -5, -29, -8 + wag, -28 + wag * 2, -28, -18 + wag * 3 + buzz, -25]);
    leg(ctx, b, -10, -s, Math.max(0, -lift), true);
    leg(ctx, b, 6, s, Math.max(0, lift), true);
    body();
    leg(ctx, b, -14, s, Math.max(0, lift), false);
    leg(ctx, b, 9, -s, Math.max(0, -lift), false);
  } else if (pose === 'sit') {
    body();
    tail(ctx, b, [-11 * wide, 7, -22, 12 - thump, -10, 17, 4 + wag * 1.5 + buzz, 12.5 - thump * 0.4]);
  } else if (pose === 'wash') {
    body();
    tail(ctx, b, [-11 * wide, 7, -22, 12, -10, 17, 3, 13]);
  } else if (pose === 'loaf') {
    body();
    tail(ctx, b, [-19 * wide, 6, -25, 15 - thump, -10, 14, 1 + wag * 2 + buzz, 12 - thump]);
  } else if (pose === 'curl') {
    body();
  } else if (pose === 'belly') {
    tail(ctx, b, [-17 * wide, 8, -27, 12, -30, 4 + wag * 4, -23 + buzz, 1 + wag * 2]);
    body();
  } else if (pose === 'stretch') {
    tail(ctx, b, [-18 * wide, -8, -29, -14, -24 + wag * 3, -30, -15 + wag * 3 + buzz, -25]);
    leg(ctx, b, -9, -1, 0, true);
    body();
    leg(ctx, b, -14, 0, 0, false);
    // front legs reaching forward along the floor
    for (const [y, x] of [[8.5, 22], [11.5, 25]]) {
      limb(ctx, b.body, 4, 10, 6, 14, y + 1, x - 2, y);
      paw(ctx, b, x - 1, y, 3.4, 2.3);
    }
  } else {
    // on the sill, seen from behind
    body();
    const sway = ui.reduced ? 0 : Math.sin(t * 1.6 + c.id) * 5;
    tail(ctx, b, [8, 9, 14, 14, 8 + sway * 0.4, 18, 9 + sway, 27]);
  }

  if (pose === 'belly') {
    // paws in the air
    [[-13, -8], [-5, -10], [4, -9], [9, -5]].forEach(([x, y], i) => {
      const kick = ui.reduced ? 0 : Math.sin(t * 2.4 + i * 1.7) * 1.4;
      limb(ctx, i % 2 ? b.body : tone(b.body, -0.1), 4.2, x * 0.85, 2, x * 0.95, -2, x + kick, y);
      oval(ctx, x + kick, y, 3.3, 3);
      inkPath(ctx, sockColour(b), 1.4);
      fillOval(ctx, PAD, x + kick, y + 0.6, 1.5, 1.2);
      for (const d of [-1.6, 0, 1.6]) fillOval(ctx, PAD, x + kick + d, y - (d ? 1.3 : 1.9), 0.6, 0.6);
    });
  }

  // head
  const hs = b.head || 1;
  const [hx, hy] = HEAD_AT[pose];
  const headBob = pose === 'walk' && !ui.reduced ? Math.sin(phase * 2) * 0.6 : 0;
  let tilt = pose === 'belly' ? 0.4 : pose === 'curl' ? 0.3 : 0;
  if (pose === 'wash') tilt = 0.22 + (ui.reduced ? 0 : Math.sin(t * 8) * 0.06);
  const turned = pose === 'sill' && (t + c.id * 1.9) % 6 < 1.7;

  ctx.save();
  // leaning into the hand, and dipping a little as it presses down
  const press = petting ? stroke(visual.petting, ui.reduced).press : 0;
  if (petting) tilt -= 0.14;
  ctx.translate(hx * wide + (petting ? 1.5 : 0), 12 + (hy - 12) * tall - bob - headBob - squish * 3 + press * 1.8);
  ctx.rotate(tilt);
  ctx.scale(hs, hs);
  if (pose === 'sill' && !turned) {
    stampHeadBack(ctx, b);
  } else {
    stampHead(ctx, b, sulk);
    const beat = (t * 1.3 + c.id * 2.1) % 8.6;
    const blink = !ui.reduced && beat % 4.3 > 4.12;
    let eyes = 'open';
    let mouth = 'w';
    if (petting || squish > 0.15 || pose === 'belly') eyes = 'happy';
    else if (pose === 'curl' || pose === 'wash') eyes = 'closed';
    else if (sulk) { eyes = blink ? 'closed' : 'half'; mouth = 'flat'; }
    else if (c.mood > 80 && beat > 7.4) eyes = 'happy';
    else if (blink) eyes = 'closed';
    drawFace(ctx, b, eyes, mouth, 1);
    if (pose === 'wash') {
      // licking a raised paw
      const rub = ui.reduced ? 0 : Math.sin(t * 8) * 1.6;
      fillOval(ctx, PINK, 2.5, 8.5 + rub * 0.4, 1.5, 2);
      limb(ctx, b.body, 4.6, 8, 20, 10, 14, 6, 10 + rub);
      paw(ctx, b, 5.5, 10 + rub, 3.6, 3);
    }
  }
  ctx.restore();

  if (pose === 'curl') {
    // tail over the nose
    tail(ctx, b, [-15, 7, -13, 19, 8, 17, 15, 7 + Math.sin(t * 1.3 + c.id) * 0.8]);
  }
  ctx.restore();

  if (pose === 'curl') drawSnooze(ctx, c.x + facing * 14, c.y - 10, ui.reduced ? 0.7 : t + c.id);
}

// Where a stroking hand is, u running 0..1 over the whole pet: it glides from the face to the
// back of the head, lifts, and comes round again.
function stroke(u, reduced) {
  if (reduced) return { k: 0.4, lift: 0, press: 1 };
  const v = (u * 2.6) % 1;
  const ease = a => a * a * (3 - 2 * a);
  if (v < 0.7) return { k: ease(v / 0.7), lift: 0, press: Math.sin(v / 0.7 * Math.PI) };
  const back = (v - 0.7) / 0.3;
  return { k: 1 - ease(back), lift: Math.sin(back * Math.PI) * 5, press: 0 };
}

function headOf(c, facing) {
  const b = getBreed(c);
  const size = b.size || 1;
  const pose = poseOf(c);
  const [hx, hy] = HEAD_AT[pose];
  const turn = pose === 'sill' ? 1 : facing;
  return { x: c.x + turn * size * hx * (b.wide || 1), y: c.y + 12 + size * (hy - 12) * (b.tall || 1), size };
}

// the spot on the cat's head the palm touches
export function petPoint(c, facing, u, reduced) {
  const head = headOf(c, facing);
  const { k, lift } = stroke(u, reduced);
  return { x: head.x + facing * (6 - 15 * k), y: head.y - (12 - 4 * k * k) * head.size - lift };
}

// the player's own hand, reaching in from above
export function drawPetHand(ctx, c, facing, u, ui) {
  const p = petPoint(c, facing, u, ui.reduced);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, u / 0.1, (1 - u) / 0.15));
  ctx.translate(p.x, p.y);
  ctx.scale(facing, 1);
  ctx.rotate(ui.reduced ? 0 : (stroke(u, false).k - 0.5) * -0.3);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // sleeve and cuff
  ctx.beginPath();
  ctx.moveTo(6, -9);
  ctx.quadraticCurveTo(11, -15, 17, -20);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 11;
  ctx.stroke();
  ctx.strokeStyle = PAL.rose;
  ctx.lineWidth = 8.2;
  ctx.stroke();
  // thumb, then palm with soft fingers curling over the fur
  oval(ctx, 6, -1, 2.6, 3.6);
  ctx.fillStyle = HAND;
  ctx.fill();
  inkPath(ctx, null, 1.4);
  ctx.beginPath();
  ctx.moveTo(9, -9);
  ctx.bezierCurveTo(4, -13, -6, -9, -8, -3);
  ctx.quadraticCurveTo(-9.5, 1.5, -6, 1);
  ctx.quadraticCurveTo(-5, 3.5, -2, 1.5);
  ctx.quadraticCurveTo(0, 3.5, 2.5, 0.5);
  ctx.bezierCurveTo(8, -1, 11, -5, 9, -9);
  ctx.closePath();
  inkPath(ctx, HAND, 1.5);
  ctx.restore();
}

// tiny hearts drifting up beside a contented cat
function drawPurr(ctx, c, facing, u, ui) {
  const head = headOf(c, facing);
  ctx.save();
  for (let i = 0; i < 2; i++) {
    const v = ui.reduced ? 0.4 : (u * 1.7 + i * 0.5) % 1;
    ctx.globalAlpha = Math.max(0, Math.min(1, v * 5, (1 - v) * 2, (1 - u) * 6));
    heartPath(ctx, head.x + facing * (16 + i * 5) + Math.sin(v * 6) * 1.5, head.y - 2 - v * 20 - i * 3, 6);
    inkPath(ctx, PAL.rose, 1);
  }
  ctx.restore();
}

// back of the head, for the cat looking out of the window
function stampHeadBack(ctx, b) {
  const img = sprite(`cat:headback:${CAT_BREEDS.indexOf(b)}`, 44, 44, g => {
    g.translate(22, 25);
    ear(g, b, -1, false);
    ear(g, b, 1, false);
    solid(g, skull(b), b.body, m => {
      if (b.pattern === 'calico') {
        fillOval(m, b.accent, -8, -4, 9, 9);
        fillOval(m, '#8d6b59', 9, -8, 7, 7);
      } else if (b.pattern === 'spot') {
        fillOval(m, b.accent, 6, -4, 7, 7);
      } else if (b.pattern === 'siamese') {
        fillOval(m, 'rgba(138,110,92,0.28)', 0, -6, 12, 7);
      } else if (b.pattern === 'tabby' || b.pattern === 'waffle') {
        stripes(m, b.accent, [[-5, -11, -4, -5, -5, -1], [0, -11, 0, -5, 0, 1], [5, -11, 4, -5, 5, -1]], 2);
      }
    }, 2, 3);
    softLine(g, 1, -7, 9, 0, 12, 7, 9);
  });
  ctx.drawImage(img, -22, -25, 44, 44);
}

// ---------- toys ----------

function paintToy(g, toy) {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.translate(16, 16);
  g.strokeStyle = INK;
  if (toy === 'yarn') {
    oval(g, 0, 0, 7.5, 7.5);
    inkPath(g, PAL.rose, 1.6);
    g.strokeStyle = PAL.paper;
    g.lineWidth = 1;
    for (const [a, b] of [[-5, -2], [-1, 3], [3, -4]]) {
      g.beginPath();
      g.moveTo(-6, a);
      g.quadraticCurveTo(b, -6, 6, -a);
      g.stroke();
    }
    g.strokeStyle = PAL.rose;
    g.beginPath();
    g.moveTo(5, 5);
    g.bezierCurveTo(14, 11, 8, -1, 15, 3);
    g.stroke();
  } else if (toy === 'mouse') {
    g.lineWidth = 1.1;
    g.beginPath();
    g.moveTo(-5, 0);
    g.bezierCurveTo(-14, 6, -8, -3, -14, -2);
    g.stroke();
    oval(g, 0, 0, 6.5, 4.2);
    inkPath(g, '#c4aeaa', 1.3);
    oval(g, 3.5, -3.5, 2.4, 2.4);
    inkPath(g, PAL.blush, 1);
    oval(g, 4, 0, 0.9, 0.9);
    g.fillStyle = INK;
    g.fill();
  } else {
    g.strokeStyle = PAL.walnutDark;
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(-12, 9);
    g.quadraticCurveTo(-4, 1, 2, -2);
    g.stroke();
    for (const [angle, colour] of [[-1, PAL.honey], [0.5, PAL.gold], [-0.25, PAL.rose]]) {
      g.save();
      g.translate(2, -2);
      g.rotate(angle);
      oval(g, 6, 0, 6.5, 2.8);
      inkPath(g, colour, 1.1);
      g.restore();
    }
  }
}

// a yarn ball, toy mouse or feather wand centred on x, y
export function drawToy(ctx, toy, x, y, size = 1) {
  const half = 16 * size;
  ctx.drawImage(sprite(`toy-${toy}`, 32, 32, g => paintToy(g, toy)), x - half, y - half, half * 2, half * 2);
}

// z's drifting up from a sleeping cat
function drawSnooze(ctx, x, y, t) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  for (let k = 0; k < 2; k++) {
    const p = (t * 0.5 + k * 0.5) % 1;
    ctx.globalAlpha = Math.sin(p * Math.PI);
    ctx.font = `800 ${Math.round(10 + p * 5)}px ${FONT}`;
    const zx = x + p * 9;
    const zy = y - 6 - p * 18;
    ctx.strokeStyle = PAL.paper;
    ctx.lineWidth = 3;
    ctx.strokeText('z', zx, zy);
    ctx.fillStyle = PAL.caramel;
    ctx.fillText('z', zx, zy);
  }
  ctx.restore();
}

// name chip, mood and affection marks, above everything else
export function drawCatOverlay(ctx, cat, visual, ui) {
  const c = cat;
  const pose = poseOf(c);
  const petted = visual.petted || 0;
  const size = getBreed(c).size || 1;
  const headTop = c.y + 12 - (pose === 'curl' ? 32 : pose === 'loaf' || pose === 'belly' || pose === 'stretch' ? 38 : 46) * size - (visual.petting != null ? 14 : 0);
  const rem = c.affection % 10;
  if (visual.petting != null) drawPurr(ctx, c, visual.facing, visual.petting, ui);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (c.mood < 25 && petted <= 0 && !ui.hovered) {
    // sulking: thinks of its favourite toy
    const bx = c.x - 6;
    const by = headTop - 16 + (ui.reduced ? 0 : Math.sin(ui.time * 3 + c.id) * 1.2);
    for (const [dx, dy, r] of [[7, 17, 2], [3, 12.5, 3], [0, 0, 13]]) {
      oval(ctx, bx + dx, by + dy, r, r);
      inkPath(ctx, PAL.paper, 1.4);
    }
    drawToy(ctx, FAV_TOY[c.name], bx, by, 0.75);
  }

  if (c.rest > 0 && !ui.hovered && petted <= 0) {
    // full: a small heart that drains until the next pet
    const y = headTop - 6;
    const left = Math.min(1, c.rest / 4);
    heartPath(ctx, c.x, y, 12);
    ctx.fillStyle = PAL.paper;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = PAL.rose;
    ctx.fillRect(c.x - 10, y + 7 - 13 * left, 20, 14);
    ctx.restore();
    heartPath(ctx, c.x, y, 12);
    inkPath(ctx, null, 1.4);
  } else if (ui.hovered || petted > 0) {
    ctx.globalAlpha = ui.hovered ? 1 : Math.min(1, petted * 2);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = `700 13px ${FONT}`;
    const count = petted > 0 ? `${rem === 0 && c.affection > 0 ? 10 : rem}/10` : '';
    const nameW = ctx.measureText(c.name).width;
    const countW = count ? ctx.measureText(count).width + 18 : 0;
    const w = nameW + countW + 18;
    const x = Math.max(2, Math.min(638 - w, c.x - w / 2));
    const y = headTop - 18;
    ctx.beginPath();
    ctx.roundRect(x, y, w, 19, 9.5);
    inkPath(ctx, PAL.paper, 1.6);
    ctx.fillStyle = INK;
    ctx.fillText(c.name, x + 9, y + 10.5);
    if (count) {
      const cx = x + 9 + nameW + 9;
      heartPath(ctx, cx, y + 10, 9);
      ctx.fillStyle = PAL.rose;
      ctx.fill();
      ctx.fillStyle = PAL.roseDeep;
      ctx.fillText(count, cx + 7, y + 10.5);
    }
  } else if (rem === 9) {
    // one pet away from a gift: a heart filled to nine tenths
    const y = headTop - 6 + (ui.reduced ? 0 : Math.sin(ui.time * 3 + c.id));
    heartPath(ctx, c.x, y, 14);
    ctx.fillStyle = PAL.paper;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = PAL.rose;
    ctx.fillRect(c.x - 12, y - 4, 24, 20);
    ctx.restore();
    heartPath(ctx, c.x, y, 14);
    inkPath(ctx, null, 1.6);
  }
  ctx.restore();
}

// head only, centred on x, y
export function drawCatPortrait(ctx, cat, x, y, size, ui) {
  const b = getBreed(cat);
  const s = size / 36 * Math.min(1.06, b.head || 1);
  const mood = cat.mood ?? 70;
  ctx.save();
  ctx.translate(x, y - s); // ears to bell fit the canvas
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  drawHead(ctx, b, mood < 25);
  const blink = !ui?.reduced && ((ui?.time || 0) * 1.3 + (cat.id || 0) * 2.1) % 4.3 > 4.12;
  drawFace(ctx, b, blink ? 'closed' : mood < 25 ? 'half' : 'open', mood < 25 ? 'flat' : mood > 80 ? 'smile' : 'w');
  ctx.restore();
}
