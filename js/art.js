// Cached 2x HiDPI 2D storybook "ink-and-wash" room & furniture renderer.
// Selective outlines (soft painted background, crisp espresso ink #4a352a on 3D props),
// top-to-bottom watercolor washes, warm down-left cast shadows, and subtle paper grain.

export const INK = '#4a352a';
export const CAST_SHADOW = 'rgba(110, 80, 55, 0.16)';

const SCALE = 2;
let roomCache = null;
let roomKey = '';
let paperCache = null;
let paperKey = '';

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

// Fast deterministic LCG PRNG for organic watercolor grain & plank variation
function makeRng(seed = 1337) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function washGrad(g, x, y, h, topCol, botCol) {
  const grad = g.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, topCol);
  grad.addColorStop(1, botCol);
  return grad;
}

function inkRoundRect(g, x, y, w, h, r, fill, lw = 1.6) {
  g.fillStyle = fill;
  g.strokeStyle = INK;
  g.lineWidth = lw;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
  g.stroke();
}

function castEllipse(g, x, y, rx, ry, rot = 0, col = CAST_SHADOW) {
  g.save();
  g.fillStyle = col;
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function castRoundRect(g, x, y, w, h, r, col = CAST_SHADOW) {
  g.save();
  g.fillStyle = col;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
  g.restore();
}

// Pre-rendered subtle watercolor paper tooth & ultra-faint pigment blooms (2x HiDPI)
export function drawPaperGrain(ctx, W, H) {
  const key = `${W}x${H}`;
  if (!paperCache || paperKey !== key) {
    const [c, g] = makeOffscreen(W, H);
    const rng = makeRng(42079);

    // Ultra-faint organic watercolor wash blooms
    const blooms = [
      { x: W * 0.18, y: H * 0.28, r: 150, col: 'rgba(186, 146, 104, 0.34)' },
      { x: W * 0.78, y: H * 0.22, r: 185, col: 'rgba(255, 248, 224, 0.42)' },
      { x: W * 0.56, y: H * 0.68, r: 195, col: 'rgba(168, 126, 86, 0.28)' },
      { x: W * 0.28, y: H * 0.80, r: 140, col: 'rgba(196, 152, 112, 0.24)' },
      { x: W * 0.86, y: H * 0.74, r: 130, col: 'rgba(155, 118, 86, 0.26)' },
    ];
    for (const b of blooms) {
      const grad = g.createRadialGradient(b.x, b.y, 12, b.x, b.y, b.r);
      grad.addColorStop(0, b.col);
      grad.addColorStop(0.65, b.col.replace(/[\d.]+\)$/, '0.09)'));
      grad.addColorStop(1, 'rgba(255, 253, 247, 0)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      g.fill();
    }

    // Fine warm paper tooth speckles (#7d5d3f and #fffdf7)
    const count = Math.floor((W * H) / 42);
    for (let i = 0; i < count; i++) {
      const px = rng() * W;
      const py = rng() * H;
      const sz = 0.7 + rng() * 1.3;
      const dark = rng() < 0.52;
      g.fillStyle = dark ? '#7d5d3f' : '#fffdf7';
      g.globalAlpha = dark ? 0.28 + rng() * 0.42 : 0.35 + rng() * 0.48;
      g.beginPath();
      g.arc(px, py, sz * 0.55, 0, Math.PI * 2);
      g.fill();
    }

    // A handful of delicate horizontal cold-press paper fibers
    g.globalAlpha = 0.22;
    g.lineWidth = 0.7;
    for (let i = 0; i < 65; i++) {
      const fx = rng() * W;
      const fy = rng() * H;
      const flen = 5 + rng() * 14;
      g.strokeStyle = rng() < 0.5 ? '#7d5d3f' : '#fffdf7';
      g.beginPath();
      g.moveTo(fx, fy);
      g.quadraticCurveTo(fx + flen * 0.5, fy + (rng() - 0.5) * 2.2, fx + flen, fy + (rng() - 0.5) * 1.4);
      g.stroke();
    }

    g.globalAlpha = 1;
    paperCache = c;
    paperKey = key;
  }

  ctx.save();
  ctx.globalAlpha = 0.032;
  ctx.drawImage(paperCache, 0, 0, W, H);
  ctx.restore();
}

// Lush sage foliage leaf with top-to-bottom watercolor wash & crisp warm espresso ink
function drawLeaf(g, x, y, rx, ry, angle, topCol = '#94ba83', botCol = '#628754', lw = 1.5, vein = true) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.fillStyle = washGrad(g, 0, -ry, ry * 2, topCol, botCol);
  g.strokeStyle = INK;
  g.lineWidth = lw;
  g.beginPath();
  g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  if (vein) {
    g.strokeStyle = 'rgba(255, 252, 240, 0.38)';
    g.lineWidth = 0.95;
    g.beginPath();
    g.moveTo(-rx * 0.62, 0);
    g.quadraticCurveTo(0, -ry * 0.14, rx * 0.62, 0);
    g.stroke();
  }
  g.restore();
}

function drawFloor(g, W, H) {
  const rng = makeRng(9021);

  // Soft honey-oak watercolor floor wash (no harsh outlines on flat background)
  const floorGrad = g.createLinearGradient(0, 72, 0, H);
  floorGrad.addColorStop(0, '#f1e3ce');
  floorGrad.addColorStop(0.55, '#ede0c9');
  floorGrad.addColorStop(1, '#e8d5b8');
  g.fillStyle = floorGrad;
  g.fillRect(0, 72, W, H - 72);

  // Brighter sunlit watercolor wash pooling from the top-right window
  const sunWash = g.createRadialGradient(488, 124, 18, 438, 168, 260);
  sunWash.addColorStop(0, 'rgba(247, 236, 218, 0.92)');
  sunWash.addColorStop(0.55, 'rgba(247, 236, 218, 0.36)');
  sunWash.addColorStop(1, 'rgba(247, 236, 218, 0)');
  g.fillStyle = sunWash;
  g.fillRect(0, 72, W, H - 72);

  // Subtle per-plank watercolor tone variation, soft painted seams & organic grain
  for (let row = 0, y = 72; y < H - 6; row++, y += 26) {
    const seamH = Math.min(26, H - 6 - y);
    const off = (row % 2) * 56;

    for (let x = off - 112; x < W; x += 112) {
      const px = Math.max(0, x);
      const pw = Math.min(W, x + 112) - px;
      if (pw <= 0) continue;

      // Very gentle plank tint shift (warm honey ↔ cream oak)
      const v = rng();
      if (v > 0.45) {
        g.fillStyle = `rgba(176, 134, 92, ${0.025 + (v - 0.45) * 0.06})`;
      } else {
        g.fillStyle = `rgba(255, 249, 236, ${0.04 + (0.45 - v) * 0.09})`;
      }
      g.fillRect(px, y, pw, seamH);

      // Soft vertical seam glaze
      if (x > 0) {
        g.fillStyle = 'rgba(150, 112, 76, 0.11)';
        g.fillRect(x, y, 1.1, seamH);
        g.fillStyle = 'rgba(255, 252, 245, 0.24)';
        g.fillRect(x + 1.1, y, 0.8, seamH);
      }

      // Delicate curved organic wood-grain streaks
      if (seamH > 12 && pw > 38) {
        const gx1 = px + 10 + rng() * 14;
        const gx2 = Math.min(px + pw - 8, gx1 + 38 + rng() * 44);
        const gy = y + 6 + rng() * (seamH - 12);
        const bend = (rng() - 0.5) * 5.2;
        g.strokeStyle = `rgba(150, 112, 76, ${0.08 + rng() * 0.06})`;
        g.lineWidth = 0.9;
        g.beginPath();
        g.moveTo(gx1, gy);
        g.quadraticCurveTo((gx1 + gx2) * 0.5, gy + bend, gx2, gy + bend * 0.25);
        g.stroke();

        if (rng() > 0.48) {
          const hy = y + 4 + rng() * (seamH - 8);
          g.strokeStyle = 'rgba(255, 252, 245, 0.24)';
          g.lineWidth = 0.75;
          g.beginPath();
          g.moveTo(gx1 + 8, hy);
          g.quadraticCurveTo((gx1 + gx2) * 0.5, hy - bend * 0.5, gx2 - 6, hy);
          g.stroke();
        }
      }
    }

    // Soft painted horizontal plank seam + faint cream catchlight
    g.fillStyle = 'rgba(150, 112, 76, 0.11)';
    g.fillRect(0, y, W, 1.1);
    g.fillStyle = 'rgba(255, 252, 245, 0.28)';
    g.fillRect(0, y + 1.1, W, 0.9);
  }

  // Soft side wall trim glazes for diorama depth (NO harsh INK strokes)
  const leftTrim = g.createLinearGradient(0, 0, 12, 0);
  leftTrim.addColorStop(0, '#dfc7a8');
  leftTrim.addColorStop(0.75, '#e8d4b8');
  leftTrim.addColorStop(1, 'rgba(140, 102, 68, 0.18)');
  g.fillStyle = leftTrim;
  g.fillRect(0, 0, 10, H - 6);

  const rightTrim = g.createLinearGradient(W - 10, 0, W, 0);
  rightTrim.addColorStop(0, 'rgba(140, 102, 68, 0.16)');
  rightTrim.addColorStop(0.25, '#e8d4b8');
  rightTrim.addColorStop(1, '#dfc7a8');
  g.fillStyle = rightTrim;
  g.fillRect(W - 10, 0, 10, H - 6);

  // Soft interior ambient glaze along side wall edges
  const leftShadow = g.createLinearGradient(10, 0, 24, 0);
  leftShadow.addColorStop(0, 'rgba(140, 102, 68, 0.14)');
  leftShadow.addColorStop(1, 'rgba(140, 102, 68, 0)');
  g.fillStyle = leftShadow;
  g.fillRect(10, 72, 14, H - 78);

  const rightShadow = g.createLinearGradient(W - 24, 0, W - 10, 0);
  rightShadow.addColorStop(0, 'rgba(140, 102, 68, 0)');
  rightShadow.addColorStop(1, 'rgba(140, 102, 68, 0.12)');
  g.fillStyle = rightShadow;
  g.fillRect(W - 24, 72, 14, H - 78);

  // Softly painted horizontal cutaway bevel along the bottom edge (NO harsh ink line)
  g.fillStyle = washGrad(g, 0, H - 6, 6, '#d7b993', '#c49e74');
  g.fillRect(0, H - 6, W, 6);
  g.fillStyle = 'rgba(140, 102, 68, 0.18)';
  g.fillRect(0, H - 6, W, 1.4);
  g.fillStyle = 'rgba(255, 250, 240, 0.28)';
  g.fillRect(0, H - 4.6, W, 0.9);
}

function drawBackWall(g, W, up) {
  // Sunny cream plaster watercolor wash (no harsh ink border)
  g.fillStyle = washGrad(g, 0, 0, 72, '#faf2e4', '#f0e2cb');
  g.fillRect(0, 0, W, 72);

  // Faint watercolor plaster blooms along the wall
  for (const [bx, by, br, col] of [
    [180, 28, 65, 'rgba(255, 252, 244, 0.45)'],
    [350, 20, 75, 'rgba(232, 212, 184, 0.25)'],
    [510, 32, 90, 'rgba(255, 250, 232, 0.5)'],
  ]) {
    const grad = g.createRadialGradient(bx, by, 6, bx, by, br);
    grad.addColorStop(0, col);
    grad.addColorStop(1, 'rgba(250, 242, 228, 0)');
    g.fillStyle = grad;
    g.fillRect(bx - br, 0, br * 2, 72);
  }

  // Soft painted oak wainscoting wash + subtle glaze dividers (NO harsh ink)
  g.fillStyle = washGrad(g, 0, 52, 20, '#dec4a2', '#cca87e');
  g.fillRect(10, 52, W - 20, 20);

  // Soft subtle wainscot molding highlight & recessed panel glazes
  g.fillStyle = 'rgba(255, 252, 245, 0.42)';
  g.fillRect(10, 52, W - 20, 1.8);
  g.fillStyle = 'rgba(140, 102, 68, 0.16)';
  g.fillRect(10, 51, W - 20, 1.2);

  for (let wx = 20; wx < W - 40; wx += 44) {
    g.fillStyle = 'rgba(255, 252, 245, 0.16)';
    g.fillRect(wx, 55, 34, 10);
    g.strokeStyle = 'rgba(140, 102, 68, 0.11)';
    g.lineWidth = 1;
    g.strokeRect(wx, 55, 34, 10);
  }

  // Soft baseboard wash + floor junction glaze
  g.fillStyle = washGrad(g, 0, 66, 6, '#d0b088', '#bfa079');
  g.fillRect(10, 66, W - 20, 6);
  const wallEdgeGlaze = g.createLinearGradient(0, 71, 0, 82);
  wallEdgeGlaze.addColorStop(0, 'rgba(140, 102, 68, 0.18)');
  wallEdgeGlaze.addColorStop(1, 'rgba(140, 102, 68, 0)');
  g.fillStyle = wallEdgeGlaze;
  g.fillRect(10, 71, W - 20, 11);

  // Menu chalkboards above counter with soft cast shadow & cat doodles
  for (const [idx, cx] of [74, 126].entries()) {
    castRoundRect(g, cx - 2.5, 7.5, 42, 22, 3);
    inkRoundRect(g, cx, 5, 42, 22, 3, washGrad(g, cx, 5, 22, '#9c6e4c', '#764e34'), 1.6);
    g.fillStyle = washGrad(g, cx + 3, 8, 16, '#48524b', '#333b36');
    g.beginPath();
    g.roundRect(cx + 3, 8, 36, 16, 1.5);
    g.fill();
    g.strokeStyle = 'rgba(255, 251, 242, 0.72)';
    g.lineWidth = 1.1;
    g.beginPath();
    g.moveTo(cx + 7, 12);
    g.lineTo(cx + 26, 12);
    g.moveTo(cx + 7, 16);
    g.lineTo(cx + 32, 16);
    g.moveTo(cx + 7, 20);
    g.lineTo(cx + 20, 20);
    g.stroke();
    if (idx === 1) {
      g.beginPath();
      g.arc(cx + 31, 18, 2.8, 0, Math.PI * 2);
      g.moveTo(cx + 28.5, 16);
      g.lineTo(cx + 29, 13.8);
      g.lineTo(cx + 30.3, 15.4);
      g.moveTo(cx + 31.7, 15.4);
      g.lineTo(cx + 33, 13.8);
      g.lineTo(cx + 33.5, 16);
      g.stroke();
    }
  }

  // Cat portrait gallery wall (3-frame trio with soft watercolor cat heads)
  const frames = [
    { x: 318, y: 12, w: 30, h: 28, top: '#e9a774', bot: '#d4824b', bg: '#fbf1e4' },
    { x: 354, y: 8, w: 34, h: 34, top: '#7a6354', bot: '#564236', bg: '#eef3ea' },
    { x: 394, y: 15, w: 26, h: 24, top: '#f0b672', bot: '#d8904a', bg: '#fdf2ee' },
  ];
  for (const fr of frames) {
    castRoundRect(g, fr.x - 2.5, fr.y + 2.5, fr.w, fr.h, 3);
    inkRoundRect(g, fr.x, fr.y, fr.w, fr.h, 3, washGrad(g, fr.x, fr.y, fr.h, '#b88b66', '#8d6445'), 1.6);
    g.fillStyle = washGrad(g, fr.x + 3, fr.y + 3, fr.h - 6, '#fffdf9', fr.bg);
    g.fillRect(fr.x + 3, fr.y + 3, fr.w - 6, fr.h - 6);
    const cx = fr.x + fr.w / 2;
    const cy = fr.y + fr.h / 2 + 2;
    const r = Math.min(fr.w, fr.h) * 0.19;
    g.fillStyle = washGrad(g, cx, cy - r - 2, r * 2.2, fr.top, fr.bot);
    g.strokeStyle = INK;
    g.lineWidth = 1.05;
    g.beginPath();
    g.moveTo(cx - r * 0.85, cy - r * 0.5);
    g.lineTo(cx - r * 0.7, cy - r * 1.65);
    g.lineTo(cx - r * 0.1, cy - r * 0.85);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(cx + r * 0.1, cy - r * 0.85);
    g.lineTo(cx + r * 0.7, cy - r * 1.65);
    g.lineTo(cx + r * 0.85, cy - r * 0.5);
    g.fill();
    g.stroke();
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    // Tiny sleepy dots
    g.fillStyle = INK;
    g.beginPath();
    g.arc(cx - r * 0.35, cy - r * 0.1, 0.8, 0, Math.PI * 2);
    g.arc(cx + r * 0.35, cy - r * 0.1, 0.8, 0, Math.PI * 2);
    g.fill();
  }

  // Hanging planters (1.5px ink + sage watercolor leaves)
  for (const hx of [232, 432]) {
    g.strokeStyle = 'rgba(74, 53, 42, 0.72)';
    g.lineWidth = 1.1;
    g.beginPath();
    g.moveTo(hx, 0);
    g.lineTo(hx - 6, 14);
    g.moveTo(hx, 0);
    g.lineTo(hx + 6, 14);
    g.stroke();
    castEllipse(g, hx - 2.5, 19, 7, 4);
    inkRoundRect(g, hx - 7.5, 13, 15, 9.5, 4, washGrad(g, hx, 13, 9.5, '#d98962', '#b5613e'), 1.5);
    drawLeaf(g, hx - 6.5, 11.5, 5.2, 3, -0.5, '#94ba83', '#628754', 1.3, false);
    drawLeaf(g, hx + 6.5, 11.5, 5.2, 3, 0.5, '#9ac088', '#698e5b', 1.3, false);
    drawLeaf(g, hx, 9, 5.2, 3.6, 0, '#94ba83', '#628754', 1.3, false);
  }

  // Sunlit Window + sky/mint garden watercolor wash + painted foliage puffs
  castRoundRect(g, 446, 12, 112, 47, 6);
  g.save();
  g.beginPath();
  g.roundRect(450, 9, 112, 47, 6);
  g.clip();
  // Soft sky-blue -> mint garden watercolor wash
  const skyGrad = g.createLinearGradient(0, 9, 0, 56);
  skyGrad.addColorStop(0, '#d9f2f6');
  skyGrad.addColorStop(0.6, '#e2f4ee');
  skyGrad.addColorStop(1, '#e7f6e6');
  g.fillStyle = skyGrad;
  g.fillRect(450, 9, 112, 47);

  // Soft sunlit cloud wisps
  g.fillStyle = 'rgba(255, 255, 255, 0.55)';
  g.beginPath();
  g.ellipse(478, 22, 14, 5, 0, 0, Math.PI * 2);
  g.ellipse(534, 19, 16, 4.5, 0, 0, Math.PI * 2);
  g.fill();

  // Painted outdoor foliage puffs (#8fc38c back, #a7d4a1 sunny front)
  g.fillStyle = '#8fc38c';
  g.beginPath();
  g.arc(468, 49, 16, Math.PI, 0);
  g.arc(504, 46, 20, Math.PI, 0);
  g.arc(542, 49, 18, Math.PI, 0);
  g.fill();
  g.fillStyle = '#a7d4a1';
  g.beginPath();
  g.arc(477, 50, 13, Math.PI, 0);
  g.arc(518, 48, 15, Math.PI, 0);
  g.arc(552, 51, 12, Math.PI, 0);
  g.fill();
  g.restore();

  // Window mullions (soft oak wash inside frame)
  g.strokeStyle = '#9e7552';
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

  // Window outer frame with crisp 1.8px warm espresso ink
  g.strokeStyle = INK;
  g.lineWidth = 1.8;
  g.beginPath();
  g.roundRect(450, 9, 112, 47, 6);
  g.stroke();

  // Window sill + cast shadow + succulents
  castRoundRect(g, 442, 57, 120, 6, 2);
  inkRoundRect(g, 446, 54, 120, 6, 2, washGrad(g, 446, 54, 6, '#cda47c', '#aa7c55'), 1.6);
  // Sill succulents
  castEllipse(g, 463, 55, 6, 2.2);
  castEllipse(g, 545, 55, 6, 2.2);
  inkRoundRect(g, 460, 48, 10, 7, 2, washGrad(g, 460, 48, 7, '#d98962', '#b5613e'), 1.5);
  inkRoundRect(g, 542, 48, 10, 7, 2, washGrad(g, 542, 48, 7, '#d98962', '#b5613e'), 1.5);
  drawLeaf(g, 465, 45, 4.8, 3.2, -0.3, '#94ba83', '#628754', 1.3, false);
  drawLeaf(g, 547, 45, 4.8, 3.2, 0.3, '#94ba83', '#628754', 1.3, false);

  // Cozy sage curtains when Cozy Decor >= 2
  if ((up.decor || 0) >= 2) {
    castRoundRect(g, 440, 10, 14, 48, 4);
    castRoundRect(g, 552, 10, 14, 48, 4);
    inkRoundRect(g, 443, 8, 14, 48, 4, washGrad(g, 443, 8, 48, '#8db37c', '#7ba16b'), 1.5);
    inkRoundRect(g, 555, 8, 14, 48, 4, washGrad(g, 555, 8, 48, '#8db37c', '#7ba16b'), 1.5);
    g.strokeStyle = 'rgba(255, 252, 240, 0.28)';
    g.lineWidth = 1.1;
    g.beginPath();
    g.moveTo(448, 12);
    g.lineTo(448, 52);
    g.moveTo(560, 12);
    g.lineTo(560, 52);
    g.stroke();
  }

  // Ivy leaves framing the window corners
  for (const [vx, vy, ang] of [
    [454, 12, 0.35],
    [464, 10, -0.25],
    [455, 22, 0.5],
    [557, 12, -0.35],
    [547, 10, 0.25],
    [556, 22, -0.5],
  ]) {
    drawLeaf(g, vx, vy, 4.2, 2.5, ang, '#94ba83', '#628754', 1.2, false);
  }

  // Potted Monstera (center-left) with directional down-left cast shadow
  castEllipse(g, 265, 67, 14, 4.8);
  inkRoundRect(g, 258, 46, 22, 20, 4, washGrad(g, 258, 46, 20, '#d98b64', '#b4603c'), 1.6);
  g.fillStyle = washGrad(g, 256, 44, 5, '#e29872', '#c06d48');
  g.strokeStyle = INK;
  g.lineWidth = 1.5;
  g.beginPath();
  g.roundRect(256, 44, 26, 5, 2.5);
  g.fill();
  g.stroke();
  drawLeaf(g, 258, 37, 10.5, 5.8, -0.52, '#94ba83', '#628754', 1.5);
  drawLeaf(g, 279, 36, 10.5, 5.8, 0.52, '#9bc189', '#678d59', 1.5);
  drawLeaf(g, 269, 27.5, 7.8, 9.8, 0, '#94ba83', '#628754', 1.5);

  // Corner Fiddle-leaf Plant (top-right next to window)
  castEllipse(g, 581, 67, 13, 4.6);
  inkRoundRect(g, 576, 46, 20, 20, 4, washGrad(g, 576, 46, 20, '#d98b64', '#b4603c'), 1.6);
  g.fillStyle = washGrad(g, 574, 44, 5, '#e29872', '#c06d48');
  g.strokeStyle = INK;
  g.lineWidth = 1.5;
  g.beginPath();
  g.roundRect(574, 44, 24, 5, 2.5);
  g.fill();
  g.stroke();
  drawLeaf(g, 580, 34.5, 7.2, 10.2, -0.35, '#94ba83', '#628754', 1.5);
  drawLeaf(g, 592, 34.5, 7.2, 10.2, 0.35, '#9bc189', '#678d59', 1.5);
}

function drawCounter(g, up) {
  // Warm directional down-left cast shadow onto the floor (shifted away from top-right window)
  castRoundRect(g, 11, 39, 196, 36, 9, 'rgba(110, 80, 55, 0.18)');

  // Panelled counter body (chestnut/oak top-to-bottom watercolor wash, 1.8px ink)
  inkRoundRect(g, 18, 34, 192, 36, 8, washGrad(g, 18, 34, 36, '#9c684a', '#754932'), 1.8);
  for (let px = 26; px <= 162; px += 44) {
    inkRoundRect(g, px, 44, 36, 20, 3, washGrad(g, px, 44, 20, '#b07b5a', '#8d5d41'), 1.2);
    g.strokeStyle = 'rgba(255, 248, 234, 0.22)';
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(px + 3, 46);
    g.lineTo(px + 33, 46);
    g.stroke();
  }

  // Beveled sunlit oak countertop (1.8px ink)
  inkRoundRect(g, 16, 29, 196, 12, 5, washGrad(g, 16, 29, 12, '#cf9d76', '#ad7955'), 1.8);
  // Soft sunlit counter highlight wash
  const topHighlight = g.createLinearGradient(20, 30, 208, 30);
  topHighlight.addColorStop(0, 'rgba(255, 250, 238, 0.16)');
  topHighlight.addColorStop(0.75, 'rgba(255, 250, 238, 0.38)');
  topHighlight.addColorStop(1, 'rgba(255, 250, 238, 0.45)');
  g.fillStyle = topHighlight;
  g.beginPath();
  g.roundRect(20, 30.8, 188, 3.2, 2);
  g.fill();

  // Pendant lamps (1.6px ink + warm brass wash)
  for (const lx of [46, 188]) {
    g.strokeStyle = INK;
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(lx, 0);
    g.lineTo(lx, 6.5);
    g.stroke();
    g.fillStyle = washGrad(g, lx, 6, 5.5, '#f0be59', '#c98827');
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(lx - 8.5, 11.5);
    g.lineTo(lx + 8.5, 11.5);
    g.lineTo(lx + 4.2, 6);
    g.lineTo(lx - 4.2, 6);
    g.closePath();
    g.fill();
    g.stroke();
  }

  // Espresso Machine (brushed cream/brass wash + 1.6px ink + small cast shadow)
  const pro = (up.espresso || 0) >= 1;
  const mw = pro ? 38 : 34;
  castRoundRect(g, 25, 29, mw, 5, 2.5);
  inkRoundRect(
    g,
    28,
    15,
    mw,
    18,
    4,
    pro
      ? washGrad(g, 28, 15, 18, '#f1cf88', '#cfa052')
      : washGrad(g, 28, 15, 18, '#f2eae0', '#d2c4b4'),
    1.6,
  );
  // Subtle specular highlight across top edge
  g.fillStyle = 'rgba(255, 255, 250, 0.36)';
  g.fillRect(32, 16.5, mw - 8, 2.6);
  g.fillStyle = washGrad(g, 32, 25, 5.5, '#6b574c', '#4a3b34');
  g.fillRect(32, 25, mw - 8, 5.5);
  // Cup warmer stack
  inkRoundRect(g, 34, 10.5, 7, 4.5, 1.5, washGrad(g, 34, 10.5, 4.5, '#fffdf9', '#e8dfd3'), 1.2);
  inkRoundRect(g, 43, 10.5, 7, 4.5, 1.5, washGrad(g, 43, 10.5, 4.5, '#fffdf9', '#e8dfd3'), 1.2);

  // Coffee grinder
  const gx = pro ? 69 : 66;
  castRoundRect(g, gx - 2, 30, 12, 4, 2);
  inkRoundRect(g, gx, 19, 12, 14, 3, washGrad(g, gx, 19, 14, '#877266', '#5c4b42'), 1.5);
  g.fillStyle = 'rgba(255, 252, 244, 0.25)';
  g.fillRect(gx + 2, 20.5, 3, 10);

  // Treat Jar when Cat Treats >= 1
  if ((up.treats || 0) >= 1) {
    castRoundRect(g, 124, 29, 12, 4, 2);
    inkRoundRect(g, 126, 19, 12, 13, 3, 'rgba(255, 252, 245, 0.82)', 1.5);
    g.fillStyle = washGrad(g, 128, 25, 5, '#e89d68', '#c67340');
    g.fillRect(128, 25, 8, 5);
    inkRoundRect(g, 127, 16.5, 10, 3.2, 1.2, washGrad(g, 127, 16.5, 3.2, '#d98962', '#b5613e'), 1.3);
  }

  // Tiered Pastry Cloche + Cake + glossy curved glass highlight arc
  castEllipse(g, 147, 31.5, 12, 3.2);
  inkRoundRect(g, 138, 28, 22, 4, 1.5, washGrad(g, 138, 28, 4, '#f5eee5', '#d9ccc0'), 1.3);
  g.fillStyle = washGrad(g, 142, 22, 6, '#f6a2ad', '#d96f7d');
  g.beginPath();
  g.roundRect(142, 22, 14, 6, 2);
  g.fill();
  g.fillStyle = 'rgba(255, 253, 250, 0.44)';
  g.strokeStyle = INK;
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(149, 28, 12, Math.PI, 0);
  g.fill();
  g.stroke();
  // Glossy curved glass highlight arc
  g.strokeStyle = 'rgba(255, 255, 255, 0.82)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.arc(149, 28, 9, Math.PI * 1.15, Math.PI * 1.52);
  g.stroke();

  // POS Register
  castRoundRect(g, 172, 29, 18, 4, 2);
  inkRoundRect(g, 174, 21, 18, 11, 2.5, washGrad(g, 174, 21, 11, '#6a5b52', '#473c36'), 1.5);
  g.fillStyle = washGrad(g, 177, 23, 5, '#cbe8ce', '#9ac7a8');
  g.fillRect(177, 23, 12, 5);
}

function drawCounterProps(g) {
  // Stacked mugs
  for (let k = 0; k < 3; k++) {
    const mx = k === 2 ? 87 : 84 + k * 7;
    const my = k === 2 ? 17 : 24;
    inkRoundRect(g, mx, my, 8, 7, 2, washGrad(g, mx, my, 7, k === 1 ? '#f4c6c0' : '#fffdf9', k === 1 ? '#d9908a' : '#e3d8ca'), 1.2);
  }
  // Tip jar
  castRoundRect(g, 100, 29, 12, 4, 2);
  inkRoundRect(g, 102, 20, 12, 12, 3, 'rgba(255, 252, 245, 0.78)', 1.4);
  g.fillStyle = '#e0b23c';
  g.beginPath();
  g.arc(105, 29, 1.7, 0, Math.PI * 2);
  g.arc(110, 28.5, 1.7, 0, Math.PI * 2);
  g.arc(107.5, 26, 1.7, 0, Math.PI * 2);
  g.fill();
  inkRoundRect(g, 101, 18, 14, 3, 1.2, washGrad(g, 101, 18, 3, '#d98962', '#b5613e'), 1.2);
}

function drawLoungeProps(g, up) {
  drawCounterProps(g);
  // Mini lounge nook: yarn ball and scratching post beside the cushions
  castEllipse(g, 368, 388, 7, 3.5);
  g.fillStyle = washGrad(g, 364, 378, 12, '#f7a1ae', '#d96f7d');
  g.strokeStyle = INK;
  g.lineWidth = 1.4;
  g.beginPath();
  g.arc(368, 383, 6.5, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.strokeStyle = 'rgba(255, 245, 240, 0.55)';
  g.lineWidth = 1;
  g.beginPath();
  g.arc(368, 383, 4, 0.3, 2.4);
  g.moveTo(364, 387);
  g.quadraticCurveTo(368, 380, 373, 381);
  g.stroke();
  g.strokeStyle = '#d98962';
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(374, 386);
  g.quadraticCurveTo(384, 392, 392, 389);
  g.stroke();
  castEllipse(g, 330, 396, 12, 4);
  inkRoundRect(g, 318, 391, 16, 5, 2.5, washGrad(g, 318, 391, 5, '#c29068', '#986a46'), 1.4);
  inkRoundRect(g, 323, 370, 6, 22, 1.5, washGrad(g, 323, 370, 22, '#e4cfa0', '#c9ac74'), 1.4);
  g.strokeStyle = 'rgba(120, 85, 50, 0.45)';
  g.lineWidth = 1;
  for (let y = 374; y < 391; y += 3.5) {
    g.beginPath();
    g.moveTo(323.5, y);
    g.lineTo(328.5, y + 1.5);
    g.stroke();
  }
  inkRoundRect(g, 319, 366, 14, 5, 2.5, washGrad(g, 319, 366, 5, '#c29068', '#986a46'), 1.4);
  // Three cat beds: lounge floor, window, and the plant corner
  for (const [bx, by, bl1, bl2] of [[0, 0, '#b9d3a6', '#8fb07c'], [15, -280, '#bcd2e8', '#88a8c8'], [155, -270, '#f5c9a8', '#e0a07a']]) {
    g.save();
    g.translate(bx, by);
  castEllipse(g, 438, 390, 27, 8, 0.1);
  g.strokeStyle = INK;
  g.lineWidth = 1.5;
  g.fillStyle = washGrad(g, 416, 372, 20, '#d9b68c', '#b08756');
  g.beginPath();
  g.ellipse(440, 384, 26, 12, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.fillStyle = washGrad(g, 418, 372, 14, '#f2dfc2', '#dcc09a');
  g.beginPath();
  g.ellipse(440, 382, 21, 8.5, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  // Pillow (blush) at the back-left
  g.fillStyle = washGrad(g, 424, 374, 10, '#f7c3cc', '#e59aa8');
  g.beginPath();
  g.roundRect(424, 374, 14, 9, 4);
  g.fill();
  g.stroke();
  g.strokeStyle = 'rgba(255, 245, 240, 0.6)';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(427, 377);
  g.quadraticCurveTo(431, 375.5, 435, 377);
  g.stroke();
  // Blanket (sage, striped) draped over the right side
  g.strokeStyle = INK;
  g.lineWidth = 1.4;
  g.fillStyle = washGrad(g, 440, 376, 12, bl1, bl2);
  g.beginPath();
  g.moveTo(440, 377);
  g.quadraticCurveTo(452, 373, 459, 380);
  g.quadraticCurveTo(455, 391, 444, 390);
  g.quadraticCurveTo(438, 384, 440, 377);
  g.closePath();
  g.fill();
  g.stroke();
  g.strokeStyle = 'rgba(255, 252, 240, 0.65)';
  g.lineWidth = 1.2;
  for (const k of [0, 1, 2]) {
    g.beginPath();
    g.moveTo(443 + k * 4, 376 + k * 1.5);
    g.lineTo(442 + k * 4, 387 + k * 0.5);
    g.stroke();
  }
    g.restore();
  }
  // Mochi's play spot between the rows: small cushion and a toy mouse
  castEllipse(g, 318, 273, 15, 8, 0.1);
  g.fillStyle = washGrad(g, 322, 262, 18, '#cfe0c0', '#9fbf8e');
  g.strokeStyle = INK;
  g.lineWidth = 1.5;
  g.beginPath();
  g.ellipse(322, 270, 15, 9, 0.1, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.fillStyle = '#c9c2bb';
  g.beginPath();
  g.ellipse(332, 268, 5, 3.4, -0.3, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(327, 270);
  g.quadraticCurveTo(318, 276, 312, 272);
  g.stroke();
  // Soft seating-area runners under each table row to warm the open floor
  for (const [ry, a, b] of [[128, '#e6c9a4', '#d9b68c'], [248, '#dfc7a8', '#cfae86']]) {
    g.fillStyle = washGrad(g, 62, ry, 74, a, b);
    g.globalAlpha = 0.55;
    g.beginPath();
    g.roundRect(62, ry, 536, 74, 22);
    g.fill();
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(145, 102, 68, 0.22)';
    g.lineWidth = 1.2;
    g.setLineDash([5, 4]);
    g.beginPath();
    g.roundRect(68, ry + 6, 524, 62, 17);
    g.stroke();
    g.setLineDash([]);
  }

  // Woven rug — flat background surface: soft painted watercolor wash, NO heavy dark INK outline
  g.fillStyle = washGrad(g, 156, 330, 70, '#ebd5b7', '#dfc19c');
  g.beginPath();
  g.roundRect(156, 330, 328, 70, 18);
  g.fill();

  // Gentle inner watercolor border glow
  g.strokeStyle = 'rgba(255, 252, 245, 0.35)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.roundRect(159, 333, 322, 64, 15);
  g.stroke();

  // Delicate stitched inner border & diamond motifs in soft warm brown
  g.strokeStyle = 'rgba(145, 102, 68, 0.28)';
  g.lineWidth = 1.4;
  g.setLineDash([4, 3]);
  g.beginPath();
  g.roundRect(164, 337, 312, 56, 12);
  g.stroke();
  g.setLineDash([]);

  for (let rx = 200; rx <= 440; rx += 60) {
    g.beginPath();
    g.moveTo(rx, 355);
    g.lineTo(rx + 12, 365);
    g.lineTo(rx, 375);
    g.lineTo(rx - 12, 365);
    g.closePath();
    g.stroke();
  }

  // Soft fringe tassels
  g.strokeStyle = 'rgba(145, 102, 68, 0.28)';
  g.lineWidth = 1.3;
  for (let fy = 338; fy <= 392; fy += 6) {
    g.beginPath();
    g.moveTo(149, fy);
    g.lineTo(156, fy);
    g.moveTo(484, fy);
    g.lineTo(491, fy);
    g.stroke();
  }

  // Cat food & water bowls on wooden tray (1.5px ink + down-left cast shadow)
  castRoundRect(g, 88, 369, 44, 20, 5);
  inkRoundRect(g, 92, 366, 44, 20, 5, washGrad(g, 92, 366, 20, '#c7926b', '#9e6c4b'), 1.5);
  for (const bx of [104, 124]) {
    g.fillStyle = washGrad(g, bx, 369, 14, '#fffdf9', '#e5dacb');
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(bx, 376, 7, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }
  g.fillStyle = washGrad(g, 104, 371.5, 9, '#cf8953', '#a36438');
  g.beginPath();
  g.arc(104, 376, 4.4, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = washGrad(g, 124, 371.5, 9, '#a7d9ef', '#76b5d6');
  g.beginPath();
  g.arc(124, 376, 4.4, 0, Math.PI * 2);
  g.fill();

  // Plush floor cushions (soft honey & blush watercolor washes + 1.5px ink + down-left cast shadow)
  g.save();
  g.translate(-32, -6);
  castEllipse(g, 412, 381, 16, 11, -0.15);
  g.fillStyle = washGrad(g, 416, 367, 22, '#f3cfa0', '#d9a772');
  g.strokeStyle = INK;
  g.lineWidth = 1.5;
  g.beginPath();
  g.ellipse(416, 378, 16, 11, -0.15, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.strokeStyle = 'rgba(255, 252, 245, 0.35)';
  g.lineWidth = 1.1;
  g.beginPath();
  g.ellipse(414, 375, 10, 5.5, -0.15, Math.PI * 1.1, Math.PI * 1.9);
  g.stroke();

  g.save();
  g.translate(-9, -3);
  castEllipse(g, 434, 385, 13, 9, 0.2);
  g.fillStyle = washGrad(g, 438, 373, 18, '#f8bfcc', '#e290a3');
  g.strokeStyle = INK;
  g.lineWidth = 1.5;
  g.beginPath();
  g.ellipse(438, 382, 13, 9, 0.2, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.strokeStyle = 'rgba(255, 252, 245, 0.35)';
  g.lineWidth = 1.1;
  g.beginPath();
  g.ellipse(436, 379.5, 8, 4.2, 0.2, Math.PI * 1.1, Math.PI * 1.9);
  g.stroke();
  g.restore();
  g.restore();

  // A-frame menu sign when Cozy Decor >= 3
  if ((up.decor || 0) >= 3) {
    castRoundRect(g, 20, 347, 24, 32, 3);
    inkRoundRect(g, 24, 344, 24, 32, 3, washGrad(g, 24, 344, 32, '#a37150', '#7a5036'), 1.5);
    g.fillStyle = washGrad(g, 27, 348, 22, '#4a534c', '#333b35');
    g.fillRect(27, 348, 18, 22);
    g.fillStyle = 'rgba(255, 251, 242, 0.85)';
    g.fillRect(30, 353, 12, 2);
    g.fillRect(30, 358, 9, 2);
  }

  // Toys progression props
  if ((up.toys || 0) >= 1) {
    // Yarn ball
    castEllipse(g, 501, 366, 9, 4.5);
    g.fillStyle = washGrad(g, 505, 351, 18, '#eb8693', '#c85868');
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(505, 360, 9, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.strokeStyle = 'rgba(255, 226, 232, 0.72)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(505, 360, 5.2, 0.25, 2.6);
    g.stroke();
    g.beginPath();
    g.arc(505, 360, 6.8, -2.5, -0.7);
    g.stroke();
  }
  if ((up.toys || 0) >= 2) {
    // Multi-tier cat tree (kept clear above bottom-right shop dock at y: 300..366)
    castEllipse(g, 594, 365, 28, 7);
    inkRoundRect(g, 594, 308, 10, 52, 2.5, washGrad(g, 594, 308, 52, '#cca073', '#a3754d'), 1.5);
    inkRoundRect(g, 612, 326, 8, 34, 2.5, washGrad(g, 612, 326, 34, '#cca073', '#a3754d'), 1.5);
    inkRoundRect(g, 574, 356, 52, 10, 4, washGrad(g, 574, 356, 10, '#f7ecdc', '#dfccb2'), 1.6);
    inkRoundRect(g, 578, 328, 26, 22, 4, washGrad(g, 578, 328, 22, '#e6c5a1', '#c79f77'), 1.5);
    g.fillStyle = washGrad(g, 591, 334, 12, '#6d4b37', '#4a3224');
    g.beginPath();
    g.arc(591, 340, 6, 0, Math.PI * 2);
    g.fill();
    inkRoundRect(g, 584, 300, 32, 10, 5, washGrad(g, 584, 300, 10, '#faf0e1', '#e0cdb3'), 1.6);
  }
  if ((up.toys || 0) >= 3) {
    // Cat bed
    castEllipse(g, 49, 374, 23, 12.5);
    g.fillStyle = washGrad(g, 54, 357, 26, '#94ba83', '#628754');
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    g.beginPath();
    g.ellipse(54, 370, 22, 13, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = washGrad(g, 54, 362, 14, '#fffaf2', '#eadbc4');
    g.beginPath();
    g.ellipse(54, 369, 14, 7, 0, 0, Math.PI * 2);
    g.fill();
  }
  if ((up.toys || 0) >= 4) {
    // Feather wand (kept clear of yarn/tree/dock)
    g.strokeStyle = CAST_SHADOW;
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(523, 363);
    g.lineTo(545, 351);
    g.stroke();
    g.strokeStyle = INK;
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(526, 360);
    g.lineTo(548, 348);
    g.stroke();
    drawLeaf(g, 553, 345.5, 6.2, 3.2, -0.4, '#94ba83', '#628754', 1.4, false);
  }
  if ((up.toys || 0) >= 5) {
    // Cat wall perch
    castRoundRect(g, 283, 49, 30, 6, 3);
    inkRoundRect(g, 286, 46, 30, 6, 3, washGrad(g, 286, 46, 6, '#c29068', '#986a46'), 1.5);
    g.fillStyle = washGrad(g, 289, 43, 3, '#fffdf9', '#ebd9c2');
    g.fillRect(289, 43, 24, 3);
  }
}

export function drawCachedRoom(ctx, W, H, up) {
  const key = JSON.stringify([
    'inkwash-v10',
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

// Animated overlays on top of the cached room (sunbeam, dust motes, pendant halos, fairy lights, double-wisp steam, barista)
export function drawRoomAtmosphere(ctx, time, up, baristaClock, baristaWave, drawDrinkIcon) {
  // Soft golden-cream diagonal sunlit rays streaming down-left from the window
  const beam = ctx.createLinearGradient(455, 56, 338, 265);
  beam.addColorStop(0, 'rgba(255, 250, 228, 0.34)');
  beam.addColorStop(0.55, 'rgba(255, 248, 220, 0.14)');
  beam.addColorStop(1, 'rgba(255, 248, 220, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(450, 60);
  ctx.lineTo(504, 60);
  ctx.lineTo(426, 252);
  ctx.lineTo(350, 252);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(510, 60);
  ctx.lineTo(562, 60);
  ctx.lineTo(484, 252);
  ctx.lineTo(432, 252);
  ctx.closePath();
  ctx.fill();

  // Gently drifting sunlit dust motes
  for (let i = 0; i < 10; i++) {
    const mx = 408 + ((i * 29 + time * (4.5 + (i % 3))) % 130);
    const my = 74 + ((i * 37 + Math.sin(time * 0.85 + i) * 14 + time * 2.8) % 145);
    const a = 0.28 + Math.sin(time * 1.9 + i) * 0.16;
    ctx.fillStyle = `rgba(255, 253, 238, ${a})`;
    ctx.beginPath();
    ctx.arc(mx, my, 1.4 + (i % 2) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft warm pendant lamp halos
  for (const lx of [46, 188]) {
    const glow = ctx.createRadialGradient(lx, 14, 2, lx, 20, 28);
    glow.addColorStop(0, 'rgba(255, 229, 152, 0.34)');
    glow.addColorStop(0.55, 'rgba(255, 226, 145, 0.12)');
    glow.addColorStop(1, 'rgba(255, 224, 140, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, 20, 28, 0, Math.PI * 2);
    ctx.fill();
  }

  // Twinkling fairy lights when Cozy Decor >= 1
  if ((up.decor || 0) >= 1) {
    ctx.strokeStyle = 'rgba(74, 53, 42, 0.48)';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(212, 4);
    ctx.quadraticCurveTo(325, 16, 444, 4);
    ctx.stroke();
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const fx = 212 + t * 232;
      const fy = 4 + Math.sin(t * Math.PI) * 6;
      const glow = 0.65 + 0.35 * Math.sin(time * 3 + i);
      ctx.fillStyle = `rgba(255, 229, 145, ${glow * 0.42})`;
      ctx.beginPath();
      ctx.arc(fx, fy + 2, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 232, 148, ${glow})`;
      ctx.beginPath();
      ctx.arc(fx, fy + 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Wavy steam wisps rising from the tip-jar-side mugs and espresso spout
  ctx.lineCap = 'round';
  for (let w = 0; w < 3; w++) {
    const t = (time * 9 + w * 7) % 22;
    const sx = 56 + w * 3 + Math.sin(time * 2 + w * 1.7 + t * 0.35) * 2.5;
    ctx.strokeStyle = `rgba(255, 253, 248, ${0.38 * (1 - t / 22)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx, 8 - t);
    ctx.quadraticCurveTo(sx + 3, 3 - t, sx - 1, -2 - t);
    ctx.stroke();
  }
  // Delicate double-wisp steam from espresso machine
  ctx.lineCap = 'round';
  for (let w = 0; w < 2; w++) {
    const steam = (time * 13 + w * 5.5) % 11;
    const alpha = 0.44 * (1 - steam / 11);
    const sx = w === 0 ? 41 : 49;
    const drift = Math.sin(time * 2.8 + w * 2.1) * 2;
    ctx.strokeStyle = `rgba(255, 253, 248, ${alpha})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(sx, 14 - steam);
    ctx.quadraticCurveTo(sx + drift + 2, 9.5 - steam, sx - drift * 0.6, 5 - steam);
    ctx.stroke();
  }

  // Animated Barista Character with top-to-bottom apron/skin wash + 1.5px espresso ink
  if ((up.barista || 0) > 0) {
    const bob = Math.sin(time * 4.5) * 1.3;
    const bx = 108;
    const by = 22 + bob;

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;

    // Sage apron torso
    ctx.fillStyle = washGrad(ctx, bx, by + 4, 14, '#8db37c', '#688f59');
    ctx.beginPath();
    ctx.roundRect(bx - 12, by + 4, 24, 14, 5);
    ctx.fill();
    ctx.stroke();

    // Waving hand
    if (baristaWave > 0) {
      const wy = by + 2 - Math.sin(baristaWave * 12) * 3;
      ctx.fillStyle = washGrad(ctx, bx + 15, wy - 4, 8, '#fae0c4', '#e8b992');
      ctx.beginPath();
      ctx.arc(bx + 15, wy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Head with top-to-bottom warm skin wash
    ctx.fillStyle = washGrad(ctx, bx, by - 10, 20, '#fae0c4', '#e8b992');
    ctx.beginPath();
    ctx.arc(bx, by, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair wash
    ctx.fillStyle = washGrad(ctx, bx, by - 13, 10, '#634332', '#422c20');
    ctx.beginPath();
    ctx.arc(bx, by - 3, 10, Math.PI, 0);
    ctx.fill();

    // Cap
    ctx.fillStyle = washGrad(ctx, bx, by - 12, 5, '#7ea56e', '#567a48');
    ctx.beginPath();
    ctx.roundRect(bx - 8, by - 12, 16, 5, 3);
    ctx.fill();
    ctx.stroke();

    // Eyes & tiny rosy cheeks
    ctx.fillStyle = 'rgba(232, 134, 146, 0.38)';
    ctx.beginPath();
    ctx.arc(bx - 5.5, by + 2.2, 1.8, 0, Math.PI * 2);
    ctx.arc(bx + 5.5, by + 2.2, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(bx - 3.5, by, 1.3, 0, Math.PI * 2);
    ctx.arc(bx + 3.5, by, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Live Brew Timer Ring
    const every = 7 - up.barista;
    const prog = Math.min(1, baristaClock / every);
    ctx.strokeStyle = 'rgba(255, 252, 245, 0.48)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bx + 24, 26, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(bx + 24, 26, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
    ctx.stroke();
    drawDrinkIcon('coffee', bx + 24, 26, 0.44);
    ctx.restore();
  }
}
