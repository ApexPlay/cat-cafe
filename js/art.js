// Cached 2x HiDPI storybook diorama room & furniture renderer.
// Warm sepia ink outlines (#5c3b28) + two-tone cel-shading + grounded contact shadows.

export const INK = '#5c3b28';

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

function inkRoundRect(g, x, y, w, h, r, fill, lw = 1.5) {
  g.fillStyle = fill;
  g.strokeStyle = INK;
  g.lineWidth = lw;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
  g.stroke();
}

function drawLeaf(g, x, y, rx, ry, angle, fill, vein = true) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.fillStyle = fill;
  g.strokeStyle = INK;
  g.lineWidth = 1.3;
  g.beginPath();
  g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  if (vein) {
    g.strokeStyle = 'rgba(255, 250, 235, 0.35)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(-rx * 0.65, 0);
    g.lineTo(rx * 0.65, 0);
    g.stroke();
  }
  g.restore();
}

function drawFloor(g, W, H) {
  // Warm honey-oak floorboards
  const floorGrad = g.createLinearGradient(0, 72, 0, H);
  floorGrad.addColorStop(0, '#f4e0c4');
  floorGrad.addColorStop(0.55, '#f6e6cf');
  floorGrad.addColorStop(1, '#ecd2b0');
  g.fillStyle = floorGrad;
  g.fillRect(0, 72, W, H - 72);

  // Plank seams + subtle wood grain streaks
  for (let row = 0, y = 72; y < H - 6; row++, y += 26) {
    g.fillStyle = 'rgba(138, 92, 54, 0.16)';
    g.fillRect(0, y, W, 1.3);
    g.fillStyle = 'rgba(255, 250, 240, 0.35)';
    g.fillRect(0, y + 1.3, W, 1);

    const seamH = Math.min(26, H - 6 - y);
    const off = (row % 2) * 56;
    for (let x = off; x < W; x += 112) {
      g.fillStyle = 'rgba(138, 92, 54, 0.14)';
      g.fillRect(x, y, 1.2, seamH);
      // Subtle wood grain line
      if (seamH > 12) {
        g.strokeStyle = 'rgba(176, 124, 78, 0.14)';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(x + 16, y + 9);
        g.quadraticCurveTo(x + 48, y + 12, x + 82, y + 8);
        g.stroke();
      }
    }
  }

  // Subtle 3/4 side wall trim strips for diorama depth
  g.fillStyle = '#dfc09a';
  g.fillRect(0, 0, 10, H - 6);
  g.fillRect(W - 10, 0, 10, H - 6);
  g.strokeStyle = INK;
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(10, 72);
  g.lineTo(10, H - 6);
  g.moveTo(W - 10, 72);
  g.lineTo(W - 10, H - 6);
  g.stroke();

  // Subtle 6px horizontal oak cutaway bevel along the bottom edge
  g.fillStyle = '#c89b6e';
  g.fillRect(0, H - 6, W, 6);
  g.fillStyle = '#a87651';
  g.fillRect(0, H - 6, W, 2);
  g.strokeStyle = INK;
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(0, H - 6);
  g.lineTo(W, H - 6);
  g.stroke();
}

function drawBackWall(g, W, up) {
  // Cream plaster wall + oak wainscoting
  const wallGrad = g.createLinearGradient(0, 0, 0, 72);
  wallGrad.addColorStop(0, '#f4e8d6');
  wallGrad.addColorStop(1, '#ead7bc');
  g.fillStyle = wallGrad;
  g.fillRect(0, 0, W, 72);

  // Wainscoting panels
  g.fillStyle = '#d4ab80';
  g.fillRect(10, 52, W - 20, 14);
  g.fillStyle = '#a87651';
  g.fillRect(10, 65, W - 20, 7);
  g.strokeStyle = INK;
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(10, 52);
  g.lineTo(W - 10, 52);
  g.moveTo(10, 65);
  g.lineTo(W - 10, 65);
  g.moveTo(10, 72);
  g.lineTo(W - 10, 72);
  g.stroke();

  // Menu chalkboards above counter with cat doodles
  for (const [idx, cx] of [74, 126].entries()) {
    inkRoundRect(g, cx, 5, 42, 22, 3, '#7c4f37', 1.5);
    g.fillStyle = '#38403b';
    g.fillRect(cx + 3, 8, 36, 16);
    g.strokeStyle = 'rgba(255, 250, 240, 0.72)';
    g.lineWidth = 1.1;
    g.beginPath();
    g.moveTo(cx + 7, 12);
    g.lineTo(cx + 26, 12);
    g.moveTo(cx + 7, 16);
    g.lineTo(cx + 33, 16);
    g.moveTo(cx + 7, 20);
    g.lineTo(cx + 21, 20);
    g.stroke();
    if (idx === 1) {
      // Tiny chalk cat head doodle
      g.beginPath();
      g.arc(cx + 31, 18, 3, 0, Math.PI * 2);
      g.stroke();
    }
  }

  // Cat portrait gallery wall (trio of framed cat art)
  const frames = [
    { x: 318, y: 12, w: 30, h: 28, cat: '#d98a54' },
    { x: 354, y: 8, w: 34, h: 34, cat: '#5e493d' },
    { x: 394, y: 15, w: 26, h: 24, cat: '#e69d55' },
  ];
  for (const fr of frames) {
    inkRoundRect(g, fr.x, fr.y, fr.w, fr.h, 3, '#fffaf2', 1.6);
    g.strokeStyle = '#9c6e4c';
    g.lineWidth = 1;
    g.strokeRect(fr.x + 3, fr.y + 3, fr.w - 6, fr.h - 6);
    const cx = fr.x + fr.w / 2;
    const cy = fr.y + fr.h / 2 + 2;
    g.fillStyle = fr.cat;
    g.strokeStyle = INK;
    g.lineWidth = 1;
    g.beginPath();
    g.arc(cx, cy, 5, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(cx - 4.5, cy - 3);
    g.lineTo(cx - 3.5, cy - 8.5);
    g.lineTo(cx - 0.5, cy - 4.5);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(cx + 0.5, cy - 4.5);
    g.lineTo(cx + 3.5, cy - 8.5);
    g.lineTo(cx + 4.5, cy - 3);
    g.fill();
    g.stroke();
  }

  // Hanging ferns
  for (const hx of [232, 432]) {
    g.strokeStyle = INK;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(hx, 0);
    g.lineTo(hx - 6, 14);
    g.moveTo(hx, 0);
    g.lineTo(hx + 6, 14);
    g.stroke();
    inkRoundRect(g, hx - 7, 13, 14, 9, 4, '#c46c49', 1.3);
    drawLeaf(g, hx - 6, 11, 5, 3, -0.5, '#5c915b', false);
    drawLeaf(g, hx + 6, 11, 5, 3, 0.5, '#6aa35b', false);
    drawLeaf(g, hx, 9, 5, 3.5, 0, '#4f824e', false);
  }

  // Sunlit Window + outdoor garden + ivy + curtains
  inkRoundRect(g, 450, 9, 112, 47, 6, '#d9f0e8', 2);
  g.save();
  g.beginPath();
  g.roundRect(451, 10, 110, 45, 5);
  g.clip();
  g.fillStyle = '#cbeaf5';
  g.fillRect(450, 10, 112, 46);
  g.fillStyle = '#a8d3a6';
  g.beginPath();
  g.arc(474, 46, 15, Math.PI, 0);
  g.arc(512, 43, 19, Math.PI, 0);
  g.arc(544, 47, 14, Math.PI, 0);
  g.fill();
  g.restore();

  // Window mullions
  g.strokeStyle = '#9c6e4c';
  g.lineWidth = 2.4;
  g.beginPath();
  g.moveTo(506, 10);
  g.lineTo(506, 55);
  g.moveTo(478, 10);
  g.lineTo(478, 55);
  g.moveTo(534, 10);
  g.lineTo(534, 55);
  g.moveTo(451, 33);
  g.lineTo(561, 33);
  g.stroke();

  // Window sill + succulents
  inkRoundRect(g, 446, 54, 120, 6, 2, '#b8835e', 1.4);
  inkRoundRect(g, 460, 48, 10, 7, 2, '#c46c49', 1.2);
  inkRoundRect(g, 542, 48, 10, 7, 2, '#c46c49', 1.2);
  drawLeaf(g, 465, 45, 4.5, 3, -0.3, '#5c915b', false);
  drawLeaf(g, 547, 45, 4.5, 3, 0.3, '#5c915b', false);

  // Cozy sage curtains when Cozy Decor >= 2
  if ((up.decor || 0) >= 2) {
    inkRoundRect(g, 443, 8, 14, 48, 4, '#7ea37d', 1.4);
    inkRoundRect(g, 555, 8, 14, 48, 4, '#7ea37d', 1.4);
  }

  // Ivy leaves
  for (const [vx, vy] of [[454, 12], [464, 10], [455, 22], [557, 12], [547, 10], [556, 22]]) {
    drawLeaf(g, vx, vy, 4.2, 2.5, 0.4, '#5c915b', false);
  }

  // Potted Monstera & Corner Fiddle-leaf Plants
  inkRoundRect(g, 258, 46, 22, 20, 4, '#c46c49', 1.5);
  drawLeaf(g, 258, 37, 10, 5.5, -0.5, '#5c915b');
  drawLeaf(g, 279, 36, 10, 5.5, 0.5, '#6aa35b');
  drawLeaf(g, 269, 28, 7.5, 9.5, 0, '#4f824e');

  inkRoundRect(g, 576, 46, 20, 20, 4, '#c46c49', 1.5);
  drawLeaf(g, 580, 35, 7, 10, -0.35, '#4e824d');
  drawLeaf(g, 592, 35, 7, 10, 0.35, '#6aa35b');
}

function drawCounter(g, up) {
  // Grounded shadow
  g.fillStyle = 'rgba(74, 49, 34, 0.16)';
  g.beginPath();
  g.roundRect(18, 38, 196, 36, 8);
  g.fill();

  // Panelled counter body
  inkRoundRect(g, 18, 34, 192, 36, 8, '#855338', 1.7);
  for (let px = 26; px <= 162; px += 44) {
    inkRoundRect(g, px, 44, 36, 20, 3, '#9c684a', 1.1);
  }
  // Beveled oak countertop with top highlight
  inkRoundRect(g, 16, 29, 196, 12, 5, '#bd8761', 1.6);
  g.fillStyle = 'rgba(255, 245, 225, 0.28)';
  g.fillRect(22, 31, 184, 3);

  // Pendant lamps
  for (const lx of [46, 188]) {
    g.strokeStyle = INK;
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(lx, 0);
    g.lineTo(lx, 7);
    g.stroke();
    g.fillStyle = '#d9952a';
    g.beginPath();
    g.moveTo(lx - 8, 11);
    g.lineTo(lx + 8, 11);
    g.lineTo(lx + 4, 6);
    g.lineTo(lx - 4, 6);
    g.closePath();
    g.fill();
    g.stroke();
  }

  // Espresso Machine (brass dual-group when Espresso Pro >= 1)
  const pro = (up.espresso || 0) >= 1;
  inkRoundRect(g, 28, 15, pro ? 38 : 34, 18, 4, pro ? '#e2b66b' : '#dfd5c9', 1.5);
  g.fillStyle = '#5a4940';
  g.fillRect(32, 25, pro ? 30 : 26, 5.5);
  // Cup warmer stack
  inkRoundRect(g, 34, 11, 7, 4, 1, '#fffaf2', 1);
  inkRoundRect(g, 43, 11, 7, 4, 1, '#fffaf2', 1);

  // Coffee grinder
  inkRoundRect(g, pro ? 69 : 66, 19, 12, 14, 3, '#6e5c52', 1.3);

  // Treat Jar when Cat Treats >= 1
  if ((up.treats || 0) >= 1) {
    inkRoundRect(g, 126, 19, 12, 13, 3, 'rgba(255, 255, 255, 0.8)', 1.2);
    g.fillStyle = '#d98a54';
    g.fillRect(128, 25, 8, 5);
    inkRoundRect(g, 127, 17, 10, 3, 1, '#c46c49', 1);
  }

  // Tiered Pastry Cloche + Cake
  inkRoundRect(g, 142, 28, 14, 4, 1, '#e8dfd3', 1);
  g.fillStyle = '#e07a84';
  g.beginPath();
  g.roundRect(142, 22, 14, 6, 2);
  g.fill();
  g.fillStyle = 'rgba(255, 255, 255, 0.55)';
  g.strokeStyle = INK;
  g.lineWidth = 1.2;
  g.beginPath();
  g.arc(149, 28, 12, Math.PI, 0);
  g.fill();
  g.stroke();

  // POS Register
  inkRoundRect(g, 174, 21, 18, 11, 2, '#4e433d', 1.3);
  g.fillStyle = '#a8d5ba';
  g.fillRect(177, 23, 12, 5);
}

function drawLoungeProps(g, up) {
  // Fringed woven rug
  inkRoundRect(g, 156, 330, 328, 70, 18, 'rgba(222, 178, 132, 0.45)', 1.5);
  g.strokeStyle = 'rgba(138, 89, 60, 0.35)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.roundRect(163, 336, 314, 58, 13);
  g.stroke();
  for (let rx = 200; rx <= 440; rx += 60) {
    g.beginPath();
    g.moveTo(rx, 355);
    g.lineTo(rx + 12, 365);
    g.lineTo(rx, 375);
    g.lineTo(rx - 12, 365);
    g.closePath();
    g.stroke();
  }
  g.strokeStyle = 'rgba(138, 89, 60, 0.45)';
  g.lineWidth = 1.4;
  for (let fy = 338; fy <= 392; fy += 6) {
    g.beginPath();
    g.moveTo(150, fy);
    g.lineTo(156, fy);
    g.moveTo(484, fy);
    g.lineTo(490, fy);
    g.stroke();
  }

  // Cat food & water bowls on wooden tray
  inkRoundRect(g, 92, 366, 44, 20, 5, '#b27c58', 1.4);
  g.fillStyle = '#fffaf2';
  g.strokeStyle = INK;
  g.lineWidth = 1.2;
  for (const bx of [104, 124]) {
    g.beginPath();
    g.arc(bx, 376, 7, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }
  g.fillStyle = '#b87646';
  g.beginPath();
  g.arc(104, 376, 4.5, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#8ecae6';
  g.beginPath();
  g.arc(124, 376, 4.5, 0, Math.PI * 2);
  g.fill();

  // Floor cushions
  g.fillStyle = '#e5b887';
  g.strokeStyle = INK;
  g.lineWidth = 1.3;
  g.beginPath();
  g.ellipse(416, 378, 16, 11, -0.15, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.fillStyle = '#f0a8b8';
  g.beginPath();
  g.ellipse(438, 382, 13, 9, 0.2, 0, Math.PI * 2);
  g.fill();
  g.stroke();

  // A-frame menu sign when Cozy Decor >= 3
  if ((up.decor || 0) >= 3) {
    inkRoundRect(g, 24, 344, 24, 32, 3, '#8a593c', 1.4);
    g.fillStyle = '#3b423d';
    g.fillRect(27, 348, 18, 22);
    g.fillStyle = '#fffaf2';
    g.fillRect(30, 353, 12, 2);
    g.fillRect(30, 358, 9, 2);
  }

  // Toys progression props
  if ((up.toys || 0) >= 1) {
    g.fillStyle = '#d96b78';
    g.strokeStyle = INK;
    g.lineWidth = 1.3;
    g.beginPath();
    g.arc(505, 360, 9, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.strokeStyle = '#f7c1c8';
    g.beginPath();
    g.arc(505, 360, 5, 0.2, 2.5);
    g.stroke();
  }
  if ((up.toys || 0) >= 2) {
    // Multi-tier cat tree (kept clear above bottom-right shop dock)
    inkRoundRect(g, 594, 308, 10, 52, 2, '#b58458', 1.3);
    inkRoundRect(g, 612, 326, 8, 34, 2, '#b58458', 1.3);
    inkRoundRect(g, 574, 356, 52, 10, 4, '#efe0cb', 1.5);
    inkRoundRect(g, 578, 328, 26, 22, 4, '#d9b38c', 1.4);
    g.fillStyle = '#5a3d2b';
    g.beginPath();
    g.arc(591, 340, 6, 0, Math.PI * 2);
    g.fill();
    inkRoundRect(g, 584, 300, 32, 10, 5, '#efe0cb', 1.4);
  }
  if ((up.toys || 0) >= 3) {
    g.fillStyle = '#7ea37d';
    g.strokeStyle = INK;
    g.lineWidth = 1.4;
    g.beginPath();
    g.ellipse(54, 370, 22, 13, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = '#f8ecdc';
    g.beginPath();
    g.ellipse(54, 369, 14, 7, 0, 0, Math.PI * 2);
    g.fill();
  }
  if ((up.toys || 0) >= 4) {
    g.strokeStyle = INK;
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(526, 360);
    g.lineTo(548, 348);
    g.stroke();
    drawLeaf(g, 553, 345.5, 6, 3, -0.4, '#5c915b', false);
  }
  if ((up.toys || 0) >= 5) {
    inkRoundRect(g, 286, 46, 30, 6, 3, '#a87651', 1.3);
    g.fillStyle = '#f8ecdc';
    g.fillRect(289, 43, 24, 3);
  }
}

export function drawCachedRoom(ctx, W, H, up) {
  const key = JSON.stringify([
    'horiz-v2',
    up.decor || 0,
    up.treats || 0,
    up.espresso || 0,
    up.toys || 0,
  ]);
  if (!roomCache || key !== roomKey) {
    const [c, g] = makeOffscreen(W, H);
    drawFloor(g, W, H);
    drawBackWall(g, W, up);
    drawCounter(g, up);
    drawLoungeProps(g, up);
    roomCache = c;
    roomKey = key;
  }
  ctx.drawImage(roomCache, 0, 0, W, H);
}

// Animated overlays on top of the cached room (sunbeam, fairy lights, pendant glow, steam, barista)
export function drawRoomAtmosphere(ctx, time, up, baristaClock, baristaWave, drawDrinkIcon) {
  // Sunbeam with window-bar shadow shafts
  const beam = ctx.createLinearGradient(455, 56, 355, 255);
  beam.addColorStop(0, 'rgba(255, 249, 224, 0.34)');
  beam.addColorStop(1, 'rgba(255, 249, 224, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(450, 60);
  ctx.lineTo(504, 60);
  ctx.lineTo(430, 248);
  ctx.lineTo(358, 248);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(510, 60);
  ctx.lineTo(562, 60);
  ctx.lineTo(486, 248);
  ctx.lineTo(436, 248);
  ctx.closePath();
  ctx.fill();

  // Floating sunlit dust motes
  for (let i = 0; i < 9; i++) {
    const mx = 418 + ((i * 29 + time * (5 + (i % 3))) % 120);
    const my = 76 + ((i * 37 + Math.sin(time * 0.9 + i) * 14 + time * 3) % 140);
    ctx.fillStyle = `rgba(255, 252, 232, ${0.34 + Math.sin(time * 2 + i) * 0.18})`;
    ctx.beginPath();
    ctx.arc(mx, my, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm pendant lamp pools
  for (const lx of [46, 188]) {
    const glow = ctx.createRadialGradient(lx, 14, 2, lx, 20, 24);
    glow.addColorStop(0, 'rgba(255, 224, 140, 0.32)');
    glow.addColorStop(1, 'rgba(255, 224, 140, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, 20, 24, 0, Math.PI * 2);
    ctx.fill();
  }

  // Twinkling fairy string lights when Cozy Decor >= 1
  if ((up.decor || 0) >= 1) {
    ctx.strokeStyle = 'rgba(92, 59, 40, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(212, 4);
    ctx.quadraticCurveTo(325, 16, 444, 4);
    ctx.stroke();
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const fx = 212 + t * 232;
      const fy = 4 + Math.sin(t * Math.PI) * 6;
      const glow = 0.65 + 0.35 * Math.sin(time * 3 + i);
      ctx.fillStyle = `rgba(255, 224, 130, ${glow})`;
      ctx.beginPath();
      ctx.arc(fx, fy + 2, 2.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Espresso machine steam
  const machSteam = (time * 14) % 10;
  ctx.strokeStyle = `rgba(255, 255, 255, ${0.45 * (1 - machSteam / 10)})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(45, 14 - machSteam);
  ctx.quadraticCurveTo(48, 10 - machSteam, 44, 6 - machSteam);
  ctx.stroke();

  // Animated Barista Character + Live Brew Timer Ring
  if ((up.barista || 0) > 0) {
    const bob = Math.sin(time * 4.5) * 1.3;
    const bx = 108;
    const by = 22 + bob;

    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.fillStyle = '#5c915b';
    ctx.beginPath();
    ctx.roundRect(bx - 12, by + 4, 24, 14, 5);
    ctx.fill();
    ctx.stroke();

    if (baristaWave > 0) {
      ctx.fillStyle = '#f2c6a0';
      ctx.beginPath();
      ctx.arc(bx + 15, by + 2 - Math.sin(baristaWave * 12) * 3, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#f2c6a0';
    ctx.beginPath();
    ctx.arc(bx, by, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#4a3122';
    ctx.beginPath();
    ctx.arc(bx, by - 3, 10, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = '#3c6e3b';
    ctx.beginPath();
    ctx.roundRect(bx - 8, by - 12, 16, 5, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#3c261b';
    ctx.beginPath();
    ctx.arc(bx - 3.5, by, 1.3, 0, Math.PI * 2);
    ctx.arc(bx + 3.5, by, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Live Brew Timer Ring
    const every = 7 - up.barista;
    const prog = Math.min(1, baristaClock / every);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bx + 24, 26, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(bx + 24, 26, 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
    ctx.stroke();
    drawDrinkIcon('coffee', bx + 24, 26, 0.52);
  }
}
