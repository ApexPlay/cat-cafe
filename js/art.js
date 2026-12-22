// Cached 2x HiDPI 2D Isometric Diorama renderer for Cat Cafe.
// Maps deterministic simulation coordinates (x: 30..610, y: 75..385) into 2:1 isometric space.

export const INK = '#5c3b28';

const CX = 320;
const CY = 230;
const OX = 320;
const OY = 250;
export const ISO_X = 0.62;
export const ISO_Y = 0.31;

export function toIso(x, y, z = 0) {
  const u = x - CX;
  const v = y - CY;
  return [OX + (u - v) * ISO_X, OY + (u + v) * ISO_Y - z];
}

export function fromIso(sx, sy) {
  const dx = (sx - OX) / ISO_X;
  const dy = (sy - OY) / ISO_Y;
  const u = (dx + dy) * 0.5;
  const v = (dy - dx) * 0.5;
  return [u + CX, v + CY];
}

const SCALE = 2;
let roomCache = null;
let roomKey = '';

function makeOffscreen(w, h) {
  const c = document.createElement('canvas');
  c.width = w * SCALE;
  c.height = h * SCALE;
  const g = c.getContext('2d');
  g.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  return [c, g];
}

function poly(g, pts, fill, stroke = INK, lw = 1.5) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = lw;
    g.stroke();
  }
}

// Draw a 3D isometric box from sim bounds [x1..x2, y1..y2] and height [z1..z2]
function isoBox(g, x1, y1, x2, y2, z1, z2, topCol, leftCol, rightCol, lw = 1.4) {
  const t1 = toIso(x1, y1, z2);
  const t2 = toIso(x2, y1, z2);
  const t3 = toIso(x2, y2, z2);
  const t4 = toIso(x1, y2, z2);
  const b2 = toIso(x2, y1, z1);
  const b3 = toIso(x2, y2, z1);
  const b4 = toIso(x1, y2, z1);

  // Left-front face (y = y2)
  poly(g, [t4, t3, b3, b4], leftCol, INK, lw);
  // Right-front face (x = x2)
  poly(g, [t3, t2, b2, b3], rightCol, INK, lw);
  // Top face (z = z2)
  poly(g, [t1, t2, t3, t4], topCol, INK, lw);
}

// Draw a flat isometric quad on a wall (x = const or y = const)
function wallQuadX(g, x, y1, y2, z1, z2, fill, lw = 1.3) {
  poly(g, [toIso(x, y1, z2), toIso(x, y2, z2), toIso(x, y2, z1), toIso(x, y1, z1)], fill, INK, lw);
}

function wallQuadY(g, y, x1, x2, z1, z2, fill, lw = 1.3) {
  poly(g, [toIso(x1, y, z2), toIso(x2, y, z2), toIso(x2, y, z1), toIso(x1, y, z1)], fill, INK, lw);
}

function drawLeaf(g, sx, sy, rx, ry, angle, fill) {
  g.save();
  g.translate(sx, sy);
  g.rotate(angle);
  g.fillStyle = fill;
  g.strokeStyle = INK;
  g.lineWidth = 1.2;
  g.beginPath();
  g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.restore();
}

function drawIsoDioramaShell(g, W, H, up) {
  // Soft warm paper backdrop
  const bg = g.createRadialGradient(320, 210, 40, 320, 210, 380);
  bg.addColorStop(0, '#fdf7ee');
  bg.addColorStop(1, '#f0e1cc');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  const X1 = 30, X2 = 610, Y1 = 75, Y2 = 385;
  const WALL_H = 74;

  // Soft drop shadow beneath floating isometric slab
  const sh1 = toIso(X1, Y2, -16);
  const sh2 = toIso(X2, Y2, -16);
  const sh3 = toIso(X2, Y1, -16);
  g.fillStyle = 'rgba(74, 49, 34, 0.14)';
  g.beginPath();
  g.moveTo(sh1[0], sh1[1] + 8);
  g.lineTo(sh2[0], sh2[1] + 10);
  g.lineTo(sh3[0], sh3[1] + 8);
  g.lineTo(sh3[0], sh3[1] - 4);
  g.lineTo(sh2[0], sh2[1] - 2);
  g.lineTo(sh1[0], sh1[1] - 4);
  g.closePath();
  g.fill();

  // Floor slab (oak top + wooden cutaway thickness)
  isoBox(g, X1, Y1, X2, Y2, -12, 0, '#f4dfc2', '#c89b6e', '#a97950', 1.7);

  // Isometric oak floor planks
  g.save();
  const f1 = toIso(X1, Y1, 0), f2 = toIso(X2, Y1, 0), f3 = toIso(X2, Y2, 0), f4 = toIso(X1, Y2, 0);
  g.beginPath();
  g.moveTo(f1[0], f1[1]);
  g.lineTo(f2[0], f2[1]);
  g.lineTo(f3[0], f3[1]);
  g.lineTo(f4[0], f4[1]);
  g.closePath();
  g.clip();

  g.strokeStyle = 'rgba(138, 92, 54, 0.18)';
  g.lineWidth = 1.1;
  for (let y = Y1 + 24; y < Y2; y += 24) {
    const a = toIso(X1, y, 0);
    const b = toIso(X2, y, 0);
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.stroke();
  }
  for (let row = 0, y = Y1; y < Y2; row++, y += 24) {
    const off = (row % 2) * 45;
    for (let x = X1 + off + 45; x < X2; x += 90) {
      const a = toIso(x, y, 0);
      const b = toIso(x, Math.min(Y2, y + 24), 0);
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.lineTo(b[0], b[1]);
      g.stroke();
    }
  }
  g.restore();

  // Back-Left Wall (along x = X1, y = Y2 -> Y1)
  wallQuadX(g, X1, Y1, Y2, 0, WALL_H, '#ebd7bd', 1.6);
  wallQuadX(g, X1, Y1, Y2, 0, 16, '#c89b6e', 1.2); // wainscoting
  // Top wall cap along x = X1
  isoBox(g, X1 - 6, Y1 - 6, X1, Y2, WALL_H, WALL_H + 5, '#d9b38c', '#b58458', '#966844', 1.4);

  // Back-Right Wall (along y = Y1, x = X1 -> X2)
  wallQuadY(g, Y1, X1, X2, 0, WALL_H, '#f5e8d4', 1.6);
  wallQuadY(g, Y1, X1, X2, 0, 16, '#d4ab80', 1.2); // wainscoting
  // Top wall cap along y = Y1
  isoBox(g, X1 - 6, Y1 - 6, X2, Y1, WALL_H, WALL_H + 5, '#d9b38c', '#b58458', '#966844', 1.4);

  // -------------------------------------------------------------------------
  // BACK-LEFT WALL: Menu Chalkboard & Shelves
  // -------------------------------------------------------------------------
  wallQuadX(g, X1 + 0.5, 130, 210, 38, 62, '#734a34', 1.4);
  wallQuadX(g, X1 + 0.8, 135, 205, 41, 59, '#38403b', 1.0);
  // Chalk lines
  g.strokeStyle = 'rgba(255, 250, 240, 0.72)';
  g.lineWidth = 1.1;
  for (const z of [54, 49, 44]) {
    const a = toIso(X1 + 1, 142, z);
    const b = toIso(X1 + 1, 196, z);
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.stroke();
  }

  // Wall shelf with jars
  isoBox(g, X1, 235, X1 + 12, 310, 42, 46, '#c89b6e', '#a87651', '#8a593c', 1.2);
  for (const jy of [248, 270, 292]) {
    isoBox(g, X1 + 2, jy, X1 + 9, jy + 8, 46, 54, '#fffaf2', '#e8dfd3', '#d4c6b4', 1.0);
  }

  // -------------------------------------------------------------------------
  // BACK-RIGHT WALL: Portrait Gallery + Sunlit Window + Ivy
  // -------------------------------------------------------------------------
  const frames = [
    { x1: 95, x2: 140, z1: 36, z2: 60, cat: '#d98a54' },
    { x1: 155, x2: 210, z1: 32, z2: 64, cat: '#5e493d' },
    { x1: 225, x2: 268, z1: 38, z2: 60, cat: '#e69d55' },
  ];
  for (const fr of frames) {
    wallQuadY(g, Y1 + 0.5, fr.x1, fr.x2, fr.z1, fr.z2, '#fffaf2', 1.4);
    const [cx, cy] = toIso((fr.x1 + fr.x2) * 0.5, Y1 + 1, (fr.z1 + fr.z2) * 0.5);
    g.fillStyle = fr.cat;
    g.strokeStyle = INK;
    g.lineWidth = 1;
    g.beginPath();
    g.arc(cx, cy, 4.5, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }

  // Sunlit Isometric Window
  const wx1 = 330, wx2 = 520, wz1 = 22, wz2 = 64;
  wallQuadY(g, Y1 + 0.5, wx1, wx2, wz1, wz2, '#cceaf5', 1.8);
  // Distant greenery inside window
  const wPts = [toIso(wx1 + 2, Y1 + 0.8, wz2 - 2), toIso(wx2 - 2, Y1 + 0.8, wz2 - 2), toIso(wx2 - 2, Y1 + 0.8, wz1 + 2), toIso(wx1 + 2, Y1 + 0.8, wz1 + 2)];
  g.save();
  g.beginPath();
  g.moveTo(wPts[0][0], wPts[0][1]);
  for (let i = 1; i < 4; i++) g.lineTo(wPts[i][0], wPts[i][1]);
  g.closePath();
  g.clip();
  for (const gx of [365, 425, 485]) {
    const [px, py] = toIso(gx, Y1 + 1, wz1 + 6);
    g.fillStyle = '#a8d3a6';
    g.beginPath();
    g.arc(px, py, 16, Math.PI, 0);
    g.fill();
  }
  g.restore();

  // Window mullions
  g.strokeStyle = '#9c6e4c';
  g.lineWidth = 2;
  for (const mx of [393, 456]) {
    const a = toIso(mx, Y1 + 1, wz1);
    const b = toIso(mx, Y1 + 1, wz2);
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.stroke();
  }
  const mhA = toIso(wx1, Y1 + 1, (wz1 + wz2) * 0.5);
  const mhB = toIso(wx2, Y1 + 1, (wz1 + wz2) * 0.5);
  g.beginPath();
  g.moveTo(mhA[0], mhA[1]);
  g.lineTo(mhB[0], mhB[1]);
  g.stroke();

  // Window sill
  isoBox(g, wx1 - 6, Y1, wx2 + 6, Y1 + 9, wz1 - 4, wz1, '#b8835e', '#966844', '#7a5235', 1.2);

  // Cozy sage curtains when Cozy Decor >= 2
  if ((up.decor || 0) >= 2) {
    wallQuadY(g, Y1 + 1.5, wx1 - 10, wx1 + 14, wz1 - 4, wz2 + 2, '#7ea37d', 1.3);
    wallQuadY(g, Y1 + 1.5, wx2 - 14, wx2 + 10, wz1 - 4, wz2 + 2, '#7ea37d', 1.3);
  }

  // Ivy leaves along top of window
  for (const ix of [336, 355, 376, 480, 502, 518]) {
    const [lx, ly] = toIso(ix, Y1 + 1, wz2 + 1);
    drawLeaf(g, lx, ly, 4.5, 2.5, 0.4, '#5c915b');
  }

  // -------------------------------------------------------------------------
  // ESPRESSO BAR COUNTER (Back-left corner)
  // -------------------------------------------------------------------------
  isoBox(g, 34, 82, 128, 114, 0, 22, '#bd8761', '#855338', '#6b412b', 1.5);
  // Espresso Machine (brass dual-group when Espresso Pro >= 1)
  const pro = (up.espresso || 0) >= 1;
  isoBox(g, 44, 86, pro ? 80 : 74, 108, 22, 37, pro ? '#e2b66b' : '#dfd5c9', pro ? '#c4964c' : '#b8aea2', '#8a7e72', 1.3);
  // Treat Jar when Cat Treats >= 1
  if ((up.treats || 0) >= 1) {
    isoBox(g, 88, 92, 99, 103, 22, 32, '#c46c49', 'rgba(255,255,255,0.8)', 'rgba(225,225,225,0.8)', 1.1);
  }
  // Glass Pastry Cloche on counter
  const [clx, cly] = toIso(114, 98, 22);
  g.fillStyle = '#e07a84';
  g.strokeStyle = INK;
  g.lineWidth = 1.1;
  g.beginPath();
  g.roundRect(clx - 6, cly - 5, 12, 5, 2);
  g.fill();
  g.stroke();
  g.fillStyle = 'rgba(255, 255, 255, 0.52)';
  g.beginPath();
  g.arc(clx, cly, 9.5, Math.PI, 0);
  g.fill();
  g.stroke();

  // Potted Monstera & Corner Fiddle-leaf Plants
  for (const [px, py, col] of [[156, 94, '#5c915b'], [566, 96, '#4e824d']]) {
    isoBox(g, px - 10, py - 10, px + 10, py + 10, 0, 14, '#d98a54', '#c46c49', '#9e5033', 1.3);
    const [lx, ly] = toIso(px, py, 20);
    drawLeaf(g, lx - 7, ly - 2, 7.5, 4, -0.5, col);
    drawLeaf(g, lx + 7, ly - 2, 7.5, 4, 0.5, '#6aa35b');
    drawLeaf(g, lx, ly - 7, 6, 8, 0, col);
  }

  // -------------------------------------------------------------------------
  // LOUNGE RUG, BOWLS, CUSHIONS & UPGRADE PROPS
  // -------------------------------------------------------------------------
  // Isometric woven rug in front lounge
  const r1 = toIso(185, 315, 0.5), r2 = toIso(425, 315, 0.5), r3 = toIso(425, 370, 0.5), r4 = toIso(185, 370, 0.5);
  poly(g, [r1, r2, r3, r4], 'rgba(222, 178, 132, 0.48)', 'rgba(138, 89, 60, 0.45)', 1.5);
  const ri1 = toIso(196, 322, 0.6), ri2 = toIso(414, 322, 0.6), ri3 = toIso(414, 363, 0.6), ri4 = toIso(196, 363, 0.6);
  poly(g, [ri1, ri2, ri3, ri4], null, 'rgba(138, 89, 60, 0.3)', 1.2);

  // Entrance doormat at bottom-left
  const m1 = toIso(65, 362, 0.5), m2 = toIso(125, 362, 0.5), m3 = toIso(125, 385, 0.5), m4 = toIso(65, 385, 0.5);
  poly(g, [m1, m2, m3, m4], '#b58458', INK, 1.3);

  // Cat food & water bowls on wooden tray
  isoBox(g, 138, 342, 176, 364, 0, 3, '#b8835e', '#966844', '#7a5235', 1.2);
  for (const [bx, col] of [[149, '#b87646'], [165, '#8ecae6']]) {
    const [sx, sy] = toIso(bx, 353, 3.5);
    g.fillStyle = '#fffaf2';
    g.strokeStyle = INK;
    g.lineWidth = 1.2;
    g.beginPath();
    g.ellipse(sx, sy, 6.5, 3.6, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(sx, sy, 4.2, 2.2, 0, 0, Math.PI * 2);
    g.fill();
  }

  // Floor cushions
  for (const [cx, cy, col] of [[448, 348, '#e5b887'], [470, 358, '#f0a8b8']]) {
    const [sx, sy] = toIso(cx, cy, 2);
    g.fillStyle = col;
    g.strokeStyle = INK;
    g.lineWidth = 1.3;
    g.beginPath();
    g.ellipse(sx, sy, 12, 6.5, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }

  // A-frame sign when Cozy Decor >= 3
  if ((up.decor || 0) >= 3) {
    isoBox(g, 48, 326, 62, 346, 0, 22, '#8a593c', '#38403b', '#734a34', 1.3);
  }

  // Toys progression props
  if ((up.toys || 0) >= 1) {
    const [yx, yy] = toIso(502, 340, 5);
    g.fillStyle = '#d96b78';
    g.strokeStyle = INK;
    g.lineWidth = 1.3;
    g.beginPath();
    g.arc(yx, yy, 6.5, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }
  if ((up.toys || 0) >= 2) {
    // 3D Isometric Multi-tier Cat Tree in right corner
    isoBox(g, 535, 305, 582, 348, 0, 6, '#efe0cb', '#d4c2aa', '#b8a58d', 1.4);
    isoBox(g, 552, 318, 566, 332, 6, 46, '#c89b6e', '#a87651', '#8a593c', 1.2);
    isoBox(g, 540, 310, 574, 342, 22, 40, '#e5c49f', '#c89b6e', '#a87651', 1.3);
    isoBox(g, 544, 312, 574, 340, 46, 52, '#efe0cb', '#d4c2aa', '#b8a58d', 1.3);
  }
  if ((up.toys || 0) >= 3) {
    const [bx, by] = toIso(66, 260, 2);
    g.fillStyle = '#7ea37d';
    g.strokeStyle = INK;
    g.lineWidth = 1.3;
    g.beginPath();
    g.ellipse(bx, by, 16, 8.5, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = '#f8ecdc';
    g.beginPath();
    g.ellipse(bx, by, 10, 5, 0, 0, Math.PI * 2);
    g.fill();
  }
  if ((up.toys || 0) >= 4) {
    const a = toIso(485, 355, 1), b = toIso(505, 345, 5);
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.stroke();
    drawLeaf(g, b[0] + 3, b[1] - 2, 5, 2.5, -0.4, '#5c915b');
  }
  if ((up.toys || 0) >= 5) {
    isoBox(g, 280, Y1, 316, Y1 + 12, 44, 49, '#a87651', '#8a593c', '#734a34', 1.2);
  }
}

export function drawCachedRoom(ctx, W, H, up) {
  const key = JSON.stringify([
    'iso-v1',
    up.decor || 0,
    up.treats || 0,
    up.espresso || 0,
    up.toys || 0,
  ]);
  if (!roomCache || key !== roomKey) {
    const [c, g] = makeOffscreen(W, H);
    drawIsoDioramaShell(g, W, H, up);
    roomCache = c;
    roomKey = key;
  }
  ctx.drawImage(roomCache, 0, 0, W, H);
}

// Animated overlays on top of the isometric diorama
export function drawRoomAtmosphere(ctx, time, up, baristaClock, baristaWave, drawDrinkIcon) {
  // Sunbeam shafts from back-right isometric window onto the floor
  const w1 = toIso(335, 75, 22);
  const w2 = toIso(420, 75, 22);
  const w3 = toIso(435, 75, 22);
  const w4 = toIso(515, 75, 22);
  const f1 = toIso(260, 240, 0);
  const f2 = toIso(345, 240, 0);
  const f3 = toIso(360, 240, 0);
  const f4 = toIso(440, 240, 0);

  const beam = ctx.createLinearGradient(w2[0], w2[1], f2[0], f2[1]);
  beam.addColorStop(0, 'rgba(255, 249, 224, 0.34)');
  beam.addColorStop(1, 'rgba(255, 249, 224, 0)');
  ctx.fillStyle = beam;

  ctx.beginPath();
  ctx.moveTo(w1[0], w1[1]);
  ctx.lineTo(w2[0], w2[1]);
  ctx.lineTo(f2[0], f2[1]);
  ctx.lineTo(f1[0], f1[1]);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w3[0], w3[1]);
  ctx.lineTo(w4[0], w4[1]);
  ctx.lineTo(f4[0], f4[1]);
  ctx.lineTo(f3[0], f3[1]);
  ctx.closePath();
  ctx.fill();

  // Floating sunlit dust motes
  for (let i = 0; i < 9; i++) {
    const sx = 350 + ((i * 25 + time * (4 + (i % 3))) % 120);
    const sy = 115 + ((i * 21 + Math.sin(time * 0.9 + i) * 10 + time * 3) % 105);
    const [mx, my] = toIso(sx, sy, 12);
    ctx.fillStyle = `rgba(255, 252, 232, ${0.36 + Math.sin(time * 2 + i) * 0.18})`;
    ctx.beginPath();
    ctx.arc(mx, my, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Twinkling fairy string lights along back-right wall when Cozy Decor >= 1
  if ((up.decor || 0) >= 1) {
    const pStart = toIso(75, 76, 66);
    const pEnd = toIso(315, 76, 66);
    ctx.strokeStyle = 'rgba(92, 59, 40, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pStart[0], pStart[1]);
    ctx.quadraticCurveTo((pStart[0] + pEnd[0]) * 0.5, (pStart[1] + pEnd[1]) * 0.5 + 10, pEnd[0], pEnd[1]);
    ctx.stroke();
    for (let i = 0; i <= 7; i++) {
      const t = i / 7;
      const fx = pStart[0] + (pEnd[0] - pStart[0]) * t;
      const fy = pStart[1] + (pEnd[1] - pStart[1]) * t + Math.sin(t * Math.PI) * 5;
      const glow = 0.65 + 0.35 * Math.sin(time * 3 + i);
      ctx.fillStyle = `rgba(255, 224, 130, ${glow})`;
      ctx.beginPath();
      ctx.arc(fx, fy + 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Espresso machine steam
  const [stx, sty] = toIso(60, 96, 38);
  const machSteam = (time * 14) % 10;
  ctx.strokeStyle = `rgba(255, 255, 255, ${0.48 * (1 - machSteam / 10)})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(stx, sty - machSteam);
  ctx.quadraticCurveTo(stx + 3, sty - 4 - machSteam, stx - 1, sty - 8 - machSteam);
  ctx.stroke();

  // Animated Barista behind the counter
  if ((up.barista || 0) > 0) {
    const bob = Math.sin(time * 4.5) * 1.2;
    const [bx, byBase] = toIso(90, 92, 24);
    const by = byBase + bob;

    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.fillStyle = '#5c915b';
    ctx.beginPath();
    ctx.roundRect(bx - 10, by - 4, 20, 14, 5);
    ctx.fill();
    ctx.stroke();

    if (baristaWave > 0) {
      ctx.fillStyle = '#f2c6a0';
      ctx.beginPath();
      ctx.arc(bx + 13, by - 4 - Math.sin(baristaWave * 12) * 3, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#f2c6a0';
    ctx.beginPath();
    ctx.arc(bx, by - 10, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#4a3122';
    ctx.beginPath();
    ctx.arc(bx, by - 13, 9, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = '#3c6e3b';
    ctx.beginPath();
    ctx.roundRect(bx - 7, by - 21, 14, 4.5, 2.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#3c261b';
    ctx.beginPath();
    ctx.arc(bx - 3, by - 10, 1.2, 0, Math.PI * 2);
    ctx.arc(bx + 3, by - 10, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Live Brew Timer Ring
    const every = 7 - up.barista;
    const prog = Math.min(1, baristaClock / every);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(bx + 21, by - 6, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(bx + 21, by - 6, 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
    ctx.stroke();
    drawDrinkIcon('coffee', bx + 21, by - 6, 0.48);
  }
}
