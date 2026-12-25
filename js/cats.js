// Cat breeds, drawing and labels.
import { H, CAT_NAMES } from './sim.js';
import { washGrad, shade } from './ink.js';

// old colours until this module is restyled from PAL in ink.js
const INK = '#4a352a';
const CAST_SHADOW = 'rgba(110, 80, 55, 0.16)';

export const CAT_BREEDS = [
  { body: '#f7ebd9', accent: '#d98a54', ear: '#e8b496', collar: '#c96d4b', pattern: 'calico', label: 'Cream Calico' },
  { body: '#e69d55', accent: '#b86c2c', ear: '#f2c191', collar: '#5c915b', pattern: 'tabby', label: 'Ginger Tabby' },
  { body: '#e8c48b', accent: '#8f5d38', ear: '#f5dec0', collar: '#5b7699', pattern: 'spot', label: 'Caramel Spot' },
  { body: '#f0e4d4', accent: '#5e493d', ear: '#5e493d', collar: '#d96b78', pattern: 'siamese', label: 'Siamese Point' },
  { body: '#fffaf4', accent: '#e5d4c2', ear: '#f3c1c1', collar: '#d9952a', pattern: 'solid', label: 'Snow White' },
  { body: '#3e3836', accent: '#f7f3ee', ear: '#6b5e5a', collar: '#e05a7a', pattern: 'tuxedo', label: 'Tuxedo' },
  { body: '#cf7d44', accent: '#8c4820', ear: '#eab088', collar: '#4e8a87', pattern: 'tabby', label: 'Cinnamon Tabby' },
  { body: '#7c8a96', accent: '#5a6670', ear: '#a6b3be', collar: '#c98f6b', pattern: 'solid', label: 'Russian Blue' },
];

export function getBreed(cat) {
  const idx = CAT_NAMES.indexOf(cat.name);
  return CAT_BREEDS[idx >= 0 ? idx % CAT_BREEDS.length : cat.id % CAT_BREEDS.length];
}

// visual = {facing, squish, petted}
export function drawCat(ctx, cat, visual, ui) {
  const c = cat;
  const v = visual;
  const isBoosting = visual.boosting; // optional extra field
  const b = getBreed(c);
  const hovered = ui.hovered;
  const dist = Math.hypot(c.tx - c.x, c.ty - c.y);
  const walking = dist > 3 && c.pause <= 0;
  const loafing = !walking && c.pause > 0.25;
  const bob = walking ? Math.abs(Math.sin(ui.time * 10 + c.id)) * 2.5 : 0;
  const breath = (loafing || c.mood < 25) ? Math.sin(ui.time * 2.5 + c.id) * 0.035 : 0;
  const sx = 1 + v.squish * 0.16 + breath * 0.6;
  const sy = 1 - v.squish * 0.14 - breath;
  const blinking = (!!c.spot && c.spot.startsWith('bed') && dist <= 3) || ((ui.time * 1.3 + c.id * 2.1) % 4.3) > 4.12;
  // Resting pose: 0 loaf, 1 curled ball, 2 belly-up stretch (by cat id + mood)
  const sleeping = !!c.spot && c.spot.startsWith('bed') && !walking;
  const pose = sleeping ? 1 : loafing && !c.spot ? (c.id + (c.mood > 60 ? 1 : 0)) % 3 : 0;
  const earTwitch = (((ui.time * 1.7 + c.id * 1.4) % 5.1) > 4.92 ? 1.8 : 0) + v.squish * 3;

  ctx.save();
  const perched = (c.spot === 'sill' || sleeping) && !walking;
  if (c.spot === 'plant' && !walking) {
    // peeking out from behind the plant: hide the half of the cat behind its pot
    ctx.beginPath();
    ctx.rect(0, 0, 573, H);
    ctx.clip();
  }
  ctx.translate(c.x, c.y - bob + (loafing ? 2 : 0));

  // Warm directional down-left cast shadow
  if (!perched) {
    ctx.fillStyle = CAST_SHADOW;
    ctx.beginPath();
    ctx.ellipse(-3, 15.5 + bob - (loafing ? 2 : 0), loafing ? 18.5 : 16.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm golden aura under cat when boosting a table's tip
  if (isBoosting) {
    ctx.strokeStyle = 'rgba(217, 149, 42, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 12 + bob - (loafing ? 2 : 0), 21, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (hovered) {
    ctx.strokeStyle = '#e05a7a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 12 + bob - (loafing ? 2 : 0), 20, 7.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.scale(v.facing * sx, sy);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Tail (warm espresso ink border + colored fill stroke)
  const wagSpeed = c.mood > 60 ? 5.5 : 2.2;
  const tailCol = b.pattern === 'siamese' ? b.accent : b.body;
  ctx.beginPath();
  const flick = ((ui.time * 0.9 + c.id * 1.7) % 6) > 5.6 ? Math.sin(ui.time * 30) * 2.5 : 0;
  if (loafing && pose === 1) {
    ctx.moveTo(-12, 8);
    ctx.quadraticCurveTo(-8, 17, 6, 15 + flick * 0.4);
  } else if (loafing) {
    ctx.moveTo(-13, 6);
    ctx.quadraticCurveTo(-20, 10 + flick * 0.5, -14 + flick * 0.3, 13 + Math.sin(ui.time * wagSpeed + c.id) * 1.5 + flick);
  } else {
    ctx.moveTo(-13, 2);
    ctx.quadraticCurveTo(-24, -4 + Math.sin(ui.time * wagSpeed + c.id) * 5, -20, -15);
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7.6;
  ctx.stroke();
  ctx.strokeStyle = tailCol;
  ctx.lineWidth = 4.6;
  ctx.stroke();

  // Little paws when walking/standing (tucked in when loafing)
  if (!loafing) {
    const stride = walking ? Math.sin(ui.time * 12 + c.id) * 2.5 : 0;
    const pawCol = b.pattern === 'tuxedo' ? '#f7f3ee' : b.body;
    ctx.fillStyle = washGrad(ctx, 0, 10.8, 4.4, shade(pawCol, 10), shade(pawCol, -12));
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-6 - stride, 13, 3.2, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(6 + stride, 13, 3.2, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Body with top-to-bottom watercolor coat shading + crisp 1.6px INK outline
  const bodyY = loafing ? 6 : 4;
  const bodyRx = loafing ? (pose === 1 ? 14 : pose === 2 ? 18 : 16.5) : 15;
  const bodyRy = loafing ? (pose === 1 ? 11.5 : pose === 2 ? 7.5 : 9.5) : 10.5;
  ctx.fillStyle = b.body;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, bodyY, bodyRx, bodyRy, 0, 0, Math.PI * 2);
  ctx.fill();

  // Coat Pattern (clipped cleanly inside body ellipse for soft watercolor look)
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, bodyY, bodyRx - 0.5, bodyRy - 0.5, 0, 0, Math.PI * 2);
  ctx.clip();

  if (b.pattern === 'calico' || b.pattern === 'spot') {
    ctx.fillStyle = b.accent;
    ctx.beginPath();
    ctx.ellipse(-4, loafing ? 4 : 2, 6, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (b.pattern === 'tabby') {
    ctx.strokeStyle = b.accent;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-6, -2);
    ctx.lineTo(-4, 5);
    ctx.moveTo(0, -3);
    ctx.lineTo(1, 4);
    ctx.stroke();
  } else if (b.pattern === 'tuxedo') {
    ctx.fillStyle = b.accent;
    ctx.beginPath();
    ctx.ellipse(8, 8, 5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle watercolor sunlit top highlight & warm underside glaze (keeps all 8 breed colors bright & accurate)
  const bodyWash = ctx.createLinearGradient(0, bodyY - bodyRy, 0, bodyY + bodyRy);
  bodyWash.addColorStop(0, 'rgba(255, 252, 244, 0.24)');
  bodyWash.addColorStop(0.5, 'rgba(255, 252, 244, 0)');
  bodyWash.addColorStop(1, 'rgba(110, 76, 50, 0.14)');
  ctx.fillStyle = bodyWash;
  ctx.fillRect(-bodyRx, bodyY - bodyRy, bodyRx * 2, bodyRy * 2);
  ctx.restore();

  // Crisp espresso ink body contour
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, bodyY, bodyRx, bodyRy, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Belly-up stretch: little paws in the air
  if (loafing && pose === 2) {
    ctx.fillStyle = b.pattern === 'tuxedo' ? '#f7f3ee' : b.body;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    for (const px of [-6, 3]) {
      ctx.beginPath();
      ctx.ellipse(px, 0 + Math.sin(ui.time * 2 + c.id) * 0.6, 2.6, 3.4, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Collar + tiny gold bell
  ctx.strokeStyle = b.collar;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(8, 1, 5.5, 0.2, 1.8);
  ctx.stroke();
  ctx.fillStyle = washGrad(ctx, 12.5, 2, 4, '#ffe182', '#d99e26');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(12.5, 4, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head with gentle watercolor coat wash + crisp 1.6px INK outline
  const hy = loafing ? (pose === 1 ? -1 : pose === 2 ? -2 : -4) : -6;
  ctx.fillStyle = b.body;
  ctx.beginPath();
  ctx.arc(10, hy, 9.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(10, hy, 8.8, 0, Math.PI * 2);
  ctx.clip();
  if (b.pattern === 'siamese') {
    ctx.fillStyle = b.accent;
    ctx.beginPath();
    ctx.ellipse(12, hy + 1, 5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const headWash = ctx.createLinearGradient(10, hy - 9.2, 10, hy + 9.2);
  headWash.addColorStop(0, 'rgba(255, 252, 244, 0.26)');
  headWash.addColorStop(0.55, 'rgba(255, 252, 244, 0)');
  headWash.addColorStop(1, 'rgba(110, 76, 50, 0.13)');
  ctx.fillStyle = headWash;
  ctx.fillRect(0, hy - 10, 20, 20);
  ctx.restore();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(10, hy, 9.2, 0, Math.PI * 2);
  ctx.stroke();

  // Ears (with subtle twitch + watercolor wash + crisp 1.6px INK)
  const earCol = b.pattern === 'siamese' ? b.accent : b.body;
  ctx.fillStyle = washGrad(ctx, 10, hy - 15, 11, shade(earCol, 12), shade(earCol, -10));
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(3, hy - 5);
  ctx.lineTo(5 + earTwitch, hy - 15);
  ctx.lineTo(10, hy - 7);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(11, hy - 7);
  ctx.lineTo(17, hy - 14);
  ctx.lineTo(19, hy - 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = b.ear;
  ctx.beginPath();
  ctx.moveTo(5, hy - 7);
  ctx.lineTo(6 + earTwitch * 0.6, hy - 12);
  ctx.lineTo(8.5, hy - 7.5);
  ctx.fill();

  // Eyes (happy arcs, blinking, sleepy, or alert)
  const eyeColor = b.pattern === 'tuxedo' ? '#f7ebd9' : '#2d1e17';
  ctx.strokeStyle = eyeColor;
  ctx.fillStyle = eyeColor;
  ctx.lineWidth = 1.6;
  if (v.squish > 0.2 || c.mood > 80) {
    ctx.beginPath();
    ctx.arc(8, hy, 2.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(14, hy, 2.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else if (blinking || c.mood < 25) {
    ctx.beginPath();
    ctx.moveTo(6.5, hy - 0.5);
    ctx.lineTo(9.5, hy - 0.5);
    ctx.moveTo(12.5, hy - 0.5);
    ctx.lineTo(15.5, hy - 0.5);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(8, hy - 1, 1.5, 0, Math.PI * 2);
    ctx.arc(14, hy - 1, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny pink nose
  ctx.fillStyle = '#e88b9c';
  ctx.beginPath();
  ctx.arc(11.3, hy + 1.5, 1.2, 0, Math.PI * 2);
  ctx.fill();

  // Whiskers
  ctx.strokeStyle = b.pattern === 'tuxedo' ? 'rgba(247, 235, 217, 0.45)' : 'rgba(74, 53, 42, 0.3)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(6, hy + 1.5);
  ctx.lineTo(1.5, hy + 0.5);
  ctx.moveTo(6, hy + 2.8);
  ctx.lineTo(1.8, hy + 3.6);
  ctx.moveTo(16.5, hy + 1.5);
  ctx.lineTo(20.5, hy + 0.5);
  ctx.moveTo(16.5, hy + 2.8);
  ctx.lineTo(20.2, hy + 3.6);
  ctx.stroke();

  // Soft blush cheeks
  ctx.fillStyle = 'rgba(232, 118, 144, 0.45)';
  ctx.beginPath();
  ctx.arc(6, hy + 2, 1.7, 0, Math.PI * 2);
  ctx.arc(16, hy + 2, 1.7, 0, Math.PI * 2);
  ctx.fill();

  if (sleeping) {
    // drifting Zzz
    ctx.fillStyle = 'rgba(90, 80, 120, 0.7)';
    ctx.font = 'bold 9px system-ui';
    ctx.textAlign = 'center';
    for (let k = 0; k < 2; k++) {
      const t = (ui.time * 0.5 + k * 0.5) % 1;
      ctx.globalAlpha = 1 - t;
      ctx.fillText('z', 20 + t * 8, hy - 8 - t * 14);
    }
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

export function drawCatOverlay(ctx, cat, visual, ui) {
  const c = cat;
  const v = visual;

  // Nameplate (rendered above Y-sorted furniture & paper grain so it is never clipped or muddied)
  ctx.font = '700 10px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(255, 250, 240, 0.88)';
  ctx.strokeText(c.name, c.x, c.y + 23);
  ctx.fillStyle = '#463227';
  ctx.fillText(c.name, c.x, c.y + 23);

  // Purr musical note when happy, 3 staggered floating z/Z/z arc when sleepy (c.mood < 25)
  if (v.squish > 0.15) {
    ctx.fillStyle = '#d0407a';
    ctx.font = 'bold 11px system-ui';
    ctx.fillText('♪', c.x + 17, c.y - 18 - v.squish * 6);
  } else if (c.mood < 25) {
    const glyphs = [
      { ch: 'z', size: 8, delay: 0.0 },
      { ch: 'Z', size: 10.5, delay: 0.33 },
      { ch: 'z', size: 7.5, delay: 0.66 },
    ];
    for (const g of glyphs) {
      const p = ((ui.time * 0.48 + c.id * 0.37 + g.delay) % 1);
      const gx = c.x + 12 + Math.sin(p * Math.PI * 1.4) * 7 + p * 6;
      const gy = c.y - 14 - p * 18;
      const alpha = Math.sin(p * Math.PI);
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.fillStyle = '#785b49';
      ctx.font = `bold ${g.size}px system-ui`;
      ctx.fillText(g.ch, gx, gy);
      ctx.restore();
    }
  }

  // Transient affection milestone pill right after petting
  if (v.petted > 0) {
    const alpha = Math.min(1, v.petted);
    const rem = c.affection % 10;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#fffdf7';
    ctx.strokeStyle = '#e05a7a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(c.x - 19, c.y - 40, 38, 16, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a63452';
    ctx.font = 'bold 9px system-ui';
    ctx.fillText(`${rem === 0 ? 10 : rem}/10 ♥`, c.x, c.y - 32);
    ctx.restore();
  }
}

// head only, centred on x, y
export function drawCatPortrait(ctx, cat, x, y, size, ui) {
  const b = getBreed(cat);
  const r = size * 0.36;
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.lineJoin = 'round';
  ctx.fillStyle = b.body;
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + d * r, y);
    ctx.lineTo(x + d * r * 0.85, y - r * 1.3);
    ctx.lineTo(x + d * r * 0.2, y - r * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x - r * 0.38, y, r * 0.12, 0, Math.PI * 2);
  ctx.arc(x + r * 0.38, y, r * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
