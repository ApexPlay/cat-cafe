// Chairs, tables, drinks, order bubbles, tip badges and paw trails.
// Every shape is a cached sprite; per frame only drawImage and a few strokes.
import { PAL, CAST_SHADOW, shade, inkPath, heartPath, sprite } from './ink.js';

const TAU = Math.PI * 2;
const dark = c => shade(c, -28);
const light = c => shade(c, 30);
const BASE = '#85575f'; // chair legs and table bases, a step under walnutDark
const TRIM = '#e6bcab'; // pale wood trim on seats and table rims

function oval(g, x, y, rx, ry, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, TAU);
}

// closed blob through corner points, corners rounded, every edge bowed outward
function bowed(g, pts, r, bow = 1.2) {
  const n = pts.length;
  g.beginPath();
  g.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
  for (let k = 0; k < n; k++) {
    const [ax, ay] = pts[k], [bx, by] = pts[(k + 1) % n];
    const mx = (ax + bx) / 2, my = (ay + by) / 2;
    const d = Math.hypot(bx - ax, by - ay) || 1;
    g.arcTo(ax, ay, mx, my, r);
    g.quadraticCurveTo(mx + (by - ay) / d * bow, my - (bx - ax) / d * bow, mx, my);
  }
  g.closePath();
}

function stroke(g, colour, width) {
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.stroke();
}

function fill(g, colour) {
  g.fillStyle = colour;
  g.fill();
}

// ---- chairs ----

function paintChair(g, level) {
  const x = 28, y = 70;
  const wood = PAL.walnut;
  const cushion = level >= 5 ? PAL.rose : level >= 3 ? '#d17168' : level >= 1 ? '#92c0a9' : null;
  oval(g, x - 4, y + 8, 21, 6);
  fill(g, CAST_SHADOW);

  // back legs
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(x + s * 15, y - 18);
    g.quadraticCurveTo(x + s * 19, y - 6, x + s * 17, y + 7);
    stroke(g, PAL.ink, 5.6);
    stroke(g, BASE, 2.8);
  }

  // bentwood hoop
  const hoop = () => {
    g.beginPath();
    g.moveTo(x - 17, y - 14);
    g.bezierCurveTo(x - 22, y - 38, x - 23, y - 61, x + 1, y - 60);
    g.bezierCurveTo(x + 23, y - 59, x + 22, y - 36, x + 17, y - 14);
  };
  hoop(); stroke(g, PAL.ink, 8);
  hoop(); stroke(g, wood, 4.8);
  g.beginPath();
  g.moveTo(x - 19, y - 36);
  g.bezierCurveTo(x - 20, y - 52, x - 14, y - 59, x - 2, y - 59.5);
  stroke(g, light(wood), 1.4);

  // two curved spindles
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(x + s * 7, y - 16);
    g.bezierCurveTo(x + s * 12, y - 28, x + s * 4, y - 38, x + s * 8, y - 56);
    stroke(g, PAL.ink, 4.4);
    stroke(g, wood, 2.2);
  }

  // seat
  oval(g, x, y - 13, 20, 7);
  inkPath(g, dark(wood), 2);
  g.beginPath();
  g.ellipse(x, y - 13.6, 17.5, 5.2, 0, 0.12 * Math.PI, 0.88 * Math.PI);
  stroke(g, TRIM, 1.5);

  if (cushion) {
    const pad = () => bowed(g, [[x - 14, y - 52], [x + 14, y - 53], [x + 12, y - 37], [x - 12, y - 36]], 7, 2);
    pad(); inkPath(g, cushion, 1.6);
    g.save();
    pad(); g.clip();
    oval(g, x + 9, y - 37, 17, 8, -0.2); fill(g, dark(cushion));
    oval(g, x - 7, y - 49, 8, 3.5, -0.3); fill(g, light(cushion));
    g.restore();
    pad(); stroke(g, PAL.ink, 1.6);
    if (level >= 5) {
      bowed(g, [[x - 11, y - 49.5], [x + 11, y - 50.5], [x + 9.5, y - 39.5], [x - 9.5, y - 39]], 5, 1.5);
      stroke(g, PAL.gold, 1.5);
    }
    if (level === 2 || level === 4) { // button tuft
      oval(g, x, y - 45, 2, 2);
      inkPath(g, light(cushion), 1);
    }
    if (level >= 3) {
      heartPath(g, x, y - 45, level >= 5 ? 6 : 5);
      fill(g, level >= 5 ? PAL.goldPale : PAL.paper);
    }
  } else {
    // bare wood splat with a small cut-out heart
    bowed(g, [[x - 8, y - 51], [x + 8, y - 52], [x + 6, y - 39], [x - 6, y - 38]], 5, 2);
    inkPath(g, light(wood), 1.6);
    heartPath(g, x, y - 45, 5);
    fill(g, PAL.walnutDark);
  }
  if (level >= 4) {
    for (const s of [-1, 1]) {
      oval(g, x + s * 18, y - 50, 3, 3);
      inkPath(g, PAL.gold, 1.4);
    }
  }
}

export function drawChair(ctx, x, y, level, ui) {
  const lv = Math.max(0, Math.min(5, level | 0));
  const c = sprite(`chair-${lv}`, 56, 84, g => paintChair(g, lv));
  ctx.drawImage(c, x - 28, y - 70, 56, 84);
}

// ---- tables ----

const SHAPES = ['oval', 'rect', 'round', 'hex', 'square', 'round', 'hex', 'rect'];

function tablePath(g, shape, x, y) {
  if (shape === 'hex') {
    bowed(g, [[x - 39, y], [x - 22, y - 15], [x + 22, y - 15], [x + 39, y], [x + 22, y + 15], [x - 22, y + 15]], 7, 1);
  } else if (shape === 'rect') {
    bowed(g, [[x - 37, y - 14], [x + 37, y - 14], [x + 37, y + 14], [x - 37, y + 14]], 11, 1.5);
  } else if (shape === 'square') {
    bowed(g, [[x - 30, y - 14.5], [x + 30, y - 14.5], [x + 30, y + 14.5], [x - 30, y + 14.5]], 8, 1.8);
  } else {
    oval(g, x, y, shape === 'round' ? 30 : 38, shape === 'round' ? 15.5 : 16);
  }
}

function paintTable(g, i, occupied, hovered) {
  const x = 48, y = 40, ty = y - 10;
  const shape = SHAPES[i % 8];
  const wood = hovered ? '#c27a66' : PAL.walnut;

  oval(g, x - 4, y + 21, 33, 9);
  fill(g, CAST_SHADOW);

  // three paw feet
  for (const [fx, fy] of [[-14, 19], [14, 19], [0, 23]]) {
    g.beginPath();
    g.moveTo(x, y + 13);
    g.quadraticCurveTo(x + fx * 0.7, y + 12, x + fx, y + fy);
    stroke(g, PAL.ink, 6.4);
    stroke(g, BASE, 3.4);
    oval(g, x + fx * 1.05, y + fy + 0.6, 4.6, 3);
    inkPath(g, PAL.walnutDark, 1.4);
    g.beginPath();
    g.moveTo(x + fx * 1.05 - 1.3, y + fy + 1.6); g.lineTo(x + fx * 1.05 - 1.3, y + fy + 3);
    g.moveTo(x + fx * 1.05 + 1.3, y + fy + 1.6); g.lineTo(x + fx * 1.05 + 1.3, y + fy + 3);
    stroke(g, PAL.ink, 0.9);
  }

  // turned pedestal
  g.beginPath();
  g.moveTo(x - 7, y + 4);
  g.bezierCurveTo(x - 1, y + 7, x - 3, y + 9, x - 6, y + 11);
  g.bezierCurveTo(x - 9, y + 14, x - 6, y + 17, x, y + 17);
  g.bezierCurveTo(x + 6, y + 17, x + 9, y + 14, x + 6, y + 11);
  g.bezierCurveTo(x + 3, y + 9, x + 1, y + 7, x + 7, y + 4);
  g.closePath();
  inkPath(g, BASE, 1.6);
  g.beginPath();
  g.moveTo(x - 4, y + 12.5);
  g.quadraticCurveTo(x - 6, y + 14.5, x - 2.5, y + 15.5);
  stroke(g, light(PAL.walnut), 1.4);

  // edge, then top
  tablePath(g, shape, x, ty + 5);
  inkPath(g, PAL.walnutDark, 2);
  tablePath(g, shape, x, ty);
  fill(g, wood);
  g.save();
  g.clip();
  oval(g, x + 8, ty + 14, 40, 9, -0.08); fill(g, dark(wood));
  oval(g, x - 17, ty - 9, 19, 5.5, -0.18); fill(g, light(wood));
  g.beginPath();
  g.moveTo(x - 40, ty + 6);
  g.bezierCurveTo(x - 14, ty + 14, x + 8, ty + 6, x + 40, ty + 8);
  stroke(g, PAL.walnutDark, 0.9);
  tablePath(g, shape, x, ty);
  stroke(g, TRIM, 4.4); // half of it is clipped off: a thin pale rim inside the outline
  g.restore();
  tablePath(g, shape, x, ty);
  stroke(g, PAL.ink, 2);

  // scalloped cream doily
  const rx = shape === 'round' ? 17 : 20, ry = 8;
  g.beginPath();
  for (let k = 0; k < 18; k++) {
    const a = k / 18 * TAU, b = (k + 1) / 18 * TAU, m = (a + b) / 2;
    if (!k) g.moveTo(x + Math.cos(a) * rx, ty + Math.sin(a) * ry);
    g.quadraticCurveTo(
      x + Math.cos(m) * (rx + 3.4), ty + Math.sin(m) * (ry + 2.4),
      x + Math.cos(b) * rx, ty + Math.sin(b) * ry);
  }
  inkPath(g, PAL.paper, 1);
  oval(g, x, ty, rx - 4, ry - 2.5);
  stroke(g, '#eaceb9', 1);
}

export function drawTable(ctx, i, x, y, occupied, ui) {
  const occ = occupied ? 1 : 0, hov = ui.hovered ? 1 : 0;
  const c = sprite(`table-${i}-${occ}-${hov}`, 96, 72, g => paintTable(g, i, occ, hov));
  ctx.drawImage(c, x - 48, y - 40, 96, 72);
}

// ---- drinks (drawn around 0,0; about 28 units across at scale 1) ----

function saucer(g, y, colour) {
  oval(g, 0, y, 13, 4.2);
  inkPath(g, colour, 1.6);
  oval(g, 0, y - 0.8, 8, 2);
  fill(g, dark(colour));
}

function handle(g, x, y, colour) {
  g.beginPath();
  g.arc(x, y, 4.4, -Math.PI * 0.55, Math.PI * 0.6);
  stroke(g, PAL.ink, 4.6);
  stroke(g, colour, 1.8);
}

function steam(g, y) {
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(s * 3, y);
    g.bezierCurveTo(s * 3 - 3, y - 2, s * 3 + 3, y - 4, s * 3, y - 6.5);
    stroke(g, PAL.inkSoft, 1.2);
  }
}

const DRINKS = {
  coffee(g) {
    saucer(g, 9, PAL.cream);
    handle(g, 8.5, 1, PAL.honey);
    const cup = () => {
      g.beginPath();
      g.moveTo(-10, -3);
      g.bezierCurveTo(-10, 6, -6, 10, 0, 10);
      g.bezierCurveTo(6, 10, 10, 6, 10, -3);
      g.closePath();
    };
    cup(); fill(g, PAL.honey);
    g.save(); cup(); g.clip();
    oval(g, 9, 7, 8, 11, 0.4); fill(g, PAL.caramel);
    oval(g, -6.5, 0, 1.8, 4.5, 0.25); fill(g, light(PAL.honey));
    g.restore();
    cup(); stroke(g, PAL.ink, 1.6);
    oval(g, 0, -3, 10, 3.4); inkPath(g, PAL.paper, 1.6);
    oval(g, 0, -2.8, 7.8, 2.3); fill(g, '#895c67');
    oval(g, -2, -3.3, 2.8, 0.9); fill(g, '#c27965');
    steam(g, -7.5);
  },
  tea(g) {
    // glass teapot with floating leaves
    g.beginPath();
    g.moveTo(-8, 1);
    g.quadraticCurveTo(-12, -1, -13.5, -7);
    stroke(g, PAL.ink, 4.6);
    stroke(g, '#eef7f3', 1.8);
    g.beginPath();
    g.arc(9.5, 0, 5, -Math.PI * 0.55, Math.PI * 0.6);
    stroke(g, PAL.ink, 4.4);
    stroke(g, PAL.walnut, 1.8);
    oval(g, 0, 2, 10.5, 9.5); fill(g, '#eef7f3');
    g.save(); oval(g, 0, 2, 10.5, 9.5); g.clip();
    g.beginPath();
    g.moveTo(-12, -1);
    g.quadraticCurveTo(0, 1.8, 12, -1);
    g.lineTo(12, 13); g.lineTo(-12, 13); g.closePath();
    fill(g, '#79d883');
    oval(g, 7, 9, 9, 6, -0.6); fill(g, '#65b76e');
    for (const [lx, ly, a] of [[-4, 4, 0.6], [2, 7, -0.5], [4, 2, 1.1]]) {
      oval(g, lx, ly, 3.4, 1.6, a); fill(g, PAL.leafInk);
    }
    g.restore();
    oval(g, 0, 2, 10.5, 9.5); stroke(g, PAL.ink, 1.6);
    g.beginPath(); g.arc(0, 2, 7.6, Math.PI * 0.95, Math.PI * 1.35); stroke(g, '#ffffff', 1.6);
    oval(g, 0, -7.2, 6, 2.2); inkPath(g, PAL.walnut, 1.4);
    oval(g, 0, -10, 2.2, 2); inkPath(g, PAL.gold, 1.2);
    oval(g, 0, 12, 7, 1.8); inkPath(g, PAL.walnutDark, 1);
  },
  cake(g) {
    saucer(g, 9, PAL.blush);
    const side = () => bowed(g, [[-11, -1], [10, -4], [10, 7], [-11, 10]], 2, 0.6);
    side(); fill(g, '#f1ccb1');
    g.save(); side(); g.clip();
    g.beginPath(); g.moveTo(-13, 3.4); g.lineTo(13, 0.4); stroke(g, PAL.paper, 3.4);
    g.beginPath(); g.moveTo(-13, 3.8); g.lineTo(13, 0.8); stroke(g, PAL.rose, 1.3);
    g.restore();
    side(); stroke(g, PAL.ink, 1.6);
    bowed(g, [[-11, -1], [2, -9], [10, -4]], 3, 1); inkPath(g, '#f2a3b7', 1.6);
    g.beginPath(); g.moveTo(-10, -0.6); g.lineTo(10, -3.6); stroke(g, '#f2a3b7', 2.4);
    g.beginPath();
    g.moveTo(1, -5);
    g.bezierCurveTo(-6, -9, -3, -13, 1, -11);
    g.bezierCurveTo(5, -13, 8, -9, 1, -5);
    inkPath(g, PAL.urgent, 1.4);
    oval(g, 1, -11.4, 3, 1.3); inkPath(g, PAL.leaf, 0.9);
    oval(g, -0.8, -9, 0.6, 0.9); fill(g, PAL.goldPale);
    oval(g, 3, -8.4, 0.6, 0.9); fill(g, PAL.goldPale);
  },
  latte(g) {
    // seen from above, with a cat in the foam
    oval(g, 0, 1.5, 13.5, 12.5); inkPath(g, PAL.cream, 1.6);
    handle(g, 9.5, 2, '#eea4a0');
    oval(g, -0.5, 0.5, 11, 10.5); inkPath(g, '#eea4a0', 1.6);
    oval(g, -0.5, 0.5, 8.6, 8.2); inkPath(g, '#c27a66', 1);
    // foam cat face
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(-0.5 + s * 6, 1);
      g.lineTo(-0.5 + s * 5.4, -6);
      g.lineTo(-0.5 + s * 1, -3);
      g.closePath();
      fill(g, PAL.paper);
    }
    oval(g, -0.5, 1.6, 6.2, 5); fill(g, PAL.paper);
    for (const s of [-1, 1]) {
      oval(g, -0.5 + s * 2.6, 0.6, 1, 1.1); fill(g, '#96636f');
      g.beginPath();
      g.moveTo(-0.5 + s * 2.6, 3); g.lineTo(-0.5 + s * 6.4, 2.4);
      stroke(g, '#96636f', 0.8);
    }
    oval(g, -0.5, 2.9, 1.1, 0.8); fill(g, PAL.rose);
  },
  boba(g) {
    g.beginPath(); g.moveTo(1, -6); g.lineTo(5.5, -15); stroke(g, PAL.ink, 5.4);
    stroke(g, PAL.rose, 2.4);
    const cup = () => bowed(g, [[-9, -6], [9, -6], [6.5, 12], [-6.5, 12]], 3, 0.8);
    cup(); fill(g, '#efc0a6');
    g.save(); cup(); g.clip();
    oval(g, 8, 6, 5, 13); fill(g, '#dc9e80');
    oval(g, -5, -1, 1.3, 5, 0.1); fill(g, '#ffe0d8');
    for (const [px, py] of [[-4, 9.5], [0, 10], [4, 9.3], [-2, 6.3], [2.3, 6.5], [-5.2, 6], [5, 5.6]]) {
      oval(g, px, py, 2, 2); fill(g, PAL.ink);
    }
    g.restore();
    cup(); stroke(g, PAL.ink, 1.6);
    g.beginPath();
    g.moveTo(-9.5, -6);
    g.bezierCurveTo(-8, -11.5, 8, -11.5, 9.5, -6);
    g.closePath();
    inkPath(g, '#eef7f3', 1.6);
    bowed(g, [[-10.5, -7], [10.5, -7], [10.5, -4.5], [-10.5, -4.5]], 1.2, 0.3);
    inkPath(g, PAL.honey, 1.2);
    heartPath(g, -0.3, 0, 6); fill(g, PAL.rose);
  },
  parfait(g) {
    oval(g, 0, 12.5, 7, 2.2); inkPath(g, '#eef7f3', 1.4);
    g.beginPath(); g.moveTo(0, 8); g.lineTo(0, 12); stroke(g, PAL.ink, 4);
    stroke(g, '#eef7f3', 1.4);
    const glass = () => {
      g.beginPath();
      g.moveTo(-8.5, -6);
      g.bezierCurveTo(-8, 4, -5, 9, 0, 9);
      g.bezierCurveTo(5, 9, 8, 4, 8.5, -6);
      g.closePath();
    };
    glass(); fill(g, '#eef7f3');
    g.save(); glass(); g.clip();
    g.fillStyle = PAL.rose; g.fillRect(-10, 3, 20, 8);
    g.fillStyle = PAL.goldPale; g.fillRect(-10, -1, 20, 4.2);
    g.fillStyle = '#9f6888'; g.fillRect(-10, -4.5, 20, 3.8);
    oval(g, -5, -1, 1.1, 5, -0.15); fill(g, 'rgba(255,255,255,0.7)');
    g.restore();
    glass(); stroke(g, PAL.ink, 1.6);
    g.beginPath();
    g.moveTo(-9, -5);
    g.bezierCurveTo(-11, -10, -5, -11, -4, -9);
    g.bezierCurveTo(-3, -14, 4, -14, 4, -9);
    g.bezierCurveTo(6, -11, 11, -10, 9, -5);
    g.quadraticCurveTo(0, -3.5, -9, -5);
    inkPath(g, PAL.paper, 1.4);
    g.beginPath(); g.moveTo(1, -13); g.quadraticCurveTo(2, -16, 5, -15.5); stroke(g, PAL.leafInk, 1.1);
    oval(g, 0, -11.5, 2.8, 2.8); inkPath(g, PAL.urgent, 1.3);
    oval(g, -0.9, -12.3, 0.8, 0.8); fill(g, PAL.blush);
  },
};

export function drawDrinkIcon(ctx, itemId, x, y, scale = 1) {
  if (!DRINKS[itemId]) return;
  const c = sprite(`drink-${itemId}`, 36, 36, g => {
    g.translate(18, 19);
    g.lineJoin = 'round';
    DRINKS[itemId](g);
  });
  ctx.drawImage(c, x - 18 * scale, y - 19 * scale, 36 * scale, 36 * scale);
}

// ---- order bubble ----

function paintBubble(g, zig, hovered) {
  const x = 30, y = 26;
  const edge = hovered ? PAL.caramel : zig ? PAL.urgent : PAL.ink;
  const body = () => {
    g.beginPath();
    if (zig) {
      for (let k = 0; k < 28; k++) {
        const a = k / 28 * TAU, r = k % 2 ? 20 : 23.5;
        g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      g.closePath();
    } else oval(g, x, y, 21, 20.5);
  };
  // soft offset shadow, then tail, then body so the tail joins cleanly
  oval(g, x - 3, y + 3, 21, 20.5); fill(g, CAST_SHADOW);
  g.beginPath();
  g.moveTo(x - 17, y + 7);
  g.quadraticCurveTo(x - 20, y + 18, x - 27, y + 23);
  g.quadraticCurveTo(x - 15, y + 23, x - 8, y + 17);
  inkPath(g, PAL.paper, hovered ? 2.4 : 1.8);
  if (hovered || zig) stroke(g, edge, 2);
  body();
  g.fillStyle = PAL.paper;
  g.fill();
  stroke(g, edge, hovered ? 2.4 : 1.8);
}

function paintBadge(g, urgent) {
  oval(g, 10, 10, 8, 8);
  inkPath(g, urgent ? PAL.urgent : PAL.goldPale, 1.6);
  if (urgent) {
    g.beginPath(); g.moveTo(10, 5.5); g.lineTo(10, 11); stroke(g, PAL.paper, 2.8);
    oval(g, 10, 14.3, 1.5, 1.5); fill(g, PAL.paper);
  } else {
    for (const dx of [-4, 0, 4]) { oval(g, 10 + dx, 10, 1.4, 1.4); fill(g, PAL.goldInk); }
  }
}

// gold bow over a "VIP" tag
function paintVip(g) {
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(17, 8);
    g.quadraticCurveTo(17 + side * 11, -1, 17 + side * 11, 8);
    g.quadraticCurveTo(17 + side * 11, 16, 17, 8);
    inkPath(g, PAL.gold, 1.6);
  }
  g.beginPath();
  g.roundRect(3, 11, 28, 15, 7.5);
  inkPath(g, PAL.goldPale, 1.6);
  oval(g, 17, 8.5, 3, 3);
  inkPath(g, PAL.gold, 1.4);
  g.fillStyle = PAL.ink;
  g.font = 'bold 11px system-ui';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('VIP', 17, 19);
}

const HOT = { coffee: true, tea: true, latte: true };

// order = {id, item, f, vip, pop: 0..1}; x, y = table spot
export function drawOrderBubble(ctx, x, y, order, ui) {
  const f = order.f, still = ui.reduced;
  const late = f < 0.25, waiting = f < 0.5;
  const hov = ui.hovered ? 1 : 0;
  const bx = x + 37 + (late && !still ? Math.sin(ui.time * 24) * 1.5 : 0);
  const by = y - 60 + (still ? 0 : Math.sin(ui.time * 3 + order.id) * 1.2);
  const p = Math.max(0, Math.min(1, order.pop ?? 1));
  const pop = still ? 1 : p + Math.sin(p * Math.PI) * 0.18;
  if (pop <= 0.01) return;

  ctx.save();
  ctx.translate(bx, by);
  const k = pop * (hov ? 1.08 : 1);
  ctx.scale(k, k);

  const body = sprite(`bubble-${late ? 1 : 0}-${hov}`, 60, 54, g => paintBubble(g, late, hov));
  ctx.drawImage(body, -30, -26, 60, 54);

  // patience ring, emptying clockwise
  ctx.lineCap = 'round';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#eaceb9';
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, TAU);
  ctx.stroke();
  if (f > 0) {
    ctx.strokeStyle = late ? PAL.urgent : waiting ? PAL.wait : PAL.calm;
    ctx.beginPath();
    ctx.arc(0, 0, 17, -Math.PI / 2 + TAU * (1 - Math.min(1, f)), Math.PI * 1.5);
    ctx.stroke();
  }

  drawDrinkIcon(ctx, order.item, 0, 1.5, HOT[order.item] ? 0.86 : 0.88);

  if (waiting) {
    const badge = sprite(`badge-${late ? 1 : 0}`, 20, 20, g => paintBadge(g, late));
    ctx.drawImage(badge, 6, -26, 20, 20);
  }
  if (order.vip) ctx.drawImage(sprite('vip-tag', 34, 28, paintVip), -33, -33, 34, 28);
  ctx.restore();
}

// ---- tip badge and paw trail ----

function paw(g, x, y, r, colour) {
  oval(g, x, y + r * 0.35, r * 0.62, r * 0.52); fill(g, colour);
  for (const [dx, dy] of [[-0.72, -0.2], [-0.26, -0.66], [0.26, -0.66], [0.72, -0.2]]) {
    oval(g, x + dx * r, y + dy * r, r * 0.23, r * 0.27); fill(g, colour);
  }
}

export function drawTipBadge(ctx, x, y, percent, ui) {
  const c = sprite(`tip-${percent}`, 58, 28, g => {
    bowed(g, [[6, 6], [55, 6], [55, 23], [6, 23]], 8, 1);
    fill(g, CAST_SHADOW);
    bowed(g, [[7, 3], [55, 3], [55, 21], [7, 21]], 9, 1.2);
    inkPath(g, PAL.goldPale, 1.8);
    paw(g, 17.5, 12, 6.5, PAL.goldInk);
    g.fillStyle = PAL.goldInk;
    g.font = 'bold 11px system-ui';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(`+${percent}%`, 39, 12.5);
  });
  const bob = ui.reduced ? 0 : Math.sin(ui.time * 2.2) * 1;
  ctx.drawImage(c, x + 37 - 29, y - 60 - 12 + bob, 58, 28);
}

export function drawPawTrail(ctx, x0, y0, x1, y1, ui) {
  const c = sprite('trail-paw', 16, 16, g => {
    paw(g, 8, 8, 7.4, PAL.ink);
    paw(g, 8, 8, 5.8, PAL.gold);
  });
  const a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2;
  const d = Math.hypot(x1 - x0, y1 - y0) || 1;
  const nx = -(y1 - y0) / d, ny = (x1 - x0) / d;
  const phase = ui.reduced ? 3 : (ui.time * 2.4) % 4;
  const alpha = ctx.globalAlpha;
  for (let k = 0; k < 3; k++) {
    if (phase < k) continue;
    const t = 0.24 + k * 0.2, side = k % 2 ? 4 : -4;
    ctx.save();
    ctx.globalAlpha = alpha * Math.min(1, (phase - k) * 3);
    ctx.translate(x0 + (x1 - x0) * t + nx * side, y0 + (y1 - y0) * t + ny * side);
    ctx.rotate(a);
    ctx.drawImage(c, -7, -7, 14, 14);
    ctx.restore();
  }
}
