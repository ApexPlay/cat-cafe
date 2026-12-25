// Guests, the server and the barista.
import { washGrad, shade } from './ink.js';
import { drawDrinkIcon } from './props.js';

// old colours until this module is restyled from PAL in ink.js
const INK = '#4a352a';
const CAST_SHADOW = 'rgba(110, 80, 55, 0.16)';

const GUEST_PALETTES = [
  { hair: '#4a3122', shirt: '#5b8a72', skin: '#f2c6a0', style: 'bob', accessory: 'glasses' },
  { hair: '#2b2421', shirt: '#c96d4b', skin: '#e6b18a', style: 'crop', accessory: 'beanie' },
  { hair: '#b86f38', shirt: '#5b7699', skin: '#f7d4b6', style: 'bun', accessory: 'none' },
  { hair: '#8f8782', shirt: '#8f6b99', skin: '#ebc09b', style: 'puff', accessory: 'scarf' },
  { hair: '#593d2b', shirt: '#d49a42', skin: '#c68d63', style: 'part', accessory: 'glasses' },
  { hair: '#6a4a2a', shirt: '#d9a93c', skin: '#f0c19a', style: 'wavy', accessory: 'none' },
  { hair: '#2f2a30', shirt: '#9bb89a', skin: '#d9a77d', style: 'bun', accessory: 'glasses' },
  { hair: '#a8643a', shirt: '#7d98b3', skin: '#f5ccaa', style: 'wavy', accessory: 'scarf', scarf: '#f3e8cf' },
  { hair: '#3a2a22', shirt: '#d9a93c', skin: '#b9825a', style: 'crop', accessory: 'beanie' },
];

export function guestLook(id) {
  return GUEST_PALETTES[id % GUEST_PALETTES.length];
}

function drawGuestCharacter(ctx, x, y, c, isCharmed, ui) {
  const p = guestLook(c.id);
  const f = c.f;
  const urgent = c.state === 'waiting' && f < 0.25;
  const happy = c.state === 'eating' || isCharmed;
  const tms = performance.now();
  if (c.state === 'eating') y += Math.max(0, Math.sin(tms / 450 + c.id)) * -1.6; // sip bob
  const look = f < 0.5 && !urgent ? Math.sin(tms / 700 + c.id) * 1.4 : 0; // glancing around

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Back hair for bun/puff styles
  if (p.style === 'bun') {
    ctx.fillStyle = washGrad(ctx, x, y - 52.5, 11, shade(p.hair, 18), shade(p.hair, -12));
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y - 47, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (p.style === 'puff') {
    ctx.fillStyle = washGrad(ctx, x, y - 43, 12, shade(p.hair, 18), shade(p.hair, -12));
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x - 8, y - 37, 6, 0, Math.PI * 2);
    ctx.arc(x + 8, y - 37, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Torso / shirt with top-to-bottom watercolor wash + crisp 1.6px espresso ink
  ctx.fillStyle = washGrad(ctx, x, y - 28, 18, shade(p.shirt, 18), shade(p.shirt, -16));
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x - 15, y - 28, 30, 18, 9);
  ctx.fill();
  ctx.stroke();

  // Optional cozy scarf
  if (p.accessory === 'scarf') {
    ctx.fillStyle = washGrad(ctx, x, y - 27, 6, p.scarf || '#ec947a', p.scarf ? shade(p.scarf, -22) : '#ca674c');
    ctx.beginPath();
    ctx.roundRect(x - 10, y - 27, 20, 6, 3);
    ctx.fill();
    ctx.stroke();
  }

  // Head with gentle top-to-bottom skin wash + 1.6px ink outline
  ctx.fillStyle = washGrad(ctx, x, y - 45.2, 22.4, shade(p.skin, 12), shade(p.skin, -14));
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x, y - 34, 11.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair front with watercolor wash
  ctx.fillStyle = washGrad(ctx, x, y - 48.2, 16, shade(p.hair, 20), shade(p.hair, -10));
  ctx.beginPath();
  ctx.arc(x, y - 37, 11.2, Math.PI * 0.92, Math.PI * 0.08);
  ctx.fill();
  ctx.stroke();
  if (p.style === 'wavy') {
    ctx.beginPath();
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) ctx.arc(x + sx * 10.2, y - 36 + k * 3.8, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  if (p.style === 'bob') {
    ctx.fillRect(x - 11.2, y - 37, 3.2, 11);
    ctx.fillRect(x + 8, y - 37, 3.2, 11);
  }

  // Beanie hat with watercolor wash
  if (p.accessory === 'beanie') {
    ctx.fillStyle = washGrad(ctx, x, y - 50, 12, '#e88592', '#c55868');
    ctx.beginPath();
    ctx.arc(x, y - 39, 11, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = washGrad(ctx, x, y - 41, 4.5, '#f9b5c0', '#e38494');
    ctx.beginPath();
    ctx.roundRect(x - 11.5, y - 41, 23, 4.5, 2);
    ctx.fill();
    ctx.stroke();
  }

  // Subtle sunlit top highlight arc on hair/head
  ctx.strokeStyle = 'rgba(255, 252, 244, 0.34)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(x + 1, y - 38.5, 7.6, Math.PI * 1.18, Math.PI * 1.78);
  ctx.stroke();

  // Reactive Eyes & Mouth
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineWidth = 1.5;

  if (happy) {
    ctx.beginPath();
    ctx.arc(x - 4, y - 32.5, 2.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 4, y - 32.5, 2.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.fillStyle = 'rgba(232, 118, 144, 0.48)';
    ctx.beginPath();
    ctx.arc(x - 6.5, y - 30, 2, 0, Math.PI * 2);
    ctx.arc(x + 6.5, y - 30, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.arc(x, y - 30.5, 2.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (urgent) {
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 36.5);
    ctx.lineTo(x - 2.5, y - 35);
    ctx.moveTo(x + 6, y - 36.5);
    ctx.lineTo(x + 2.5, y - 35);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x - 4, y - 32.5, 1.4, 0, Math.PI * 2);
    ctx.arc(x + 4, y - 32.5, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - 27.5, 2.4, 1.2 * Math.PI, 1.8 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#89cbe3';
    ctx.beginPath();
    ctx.moveTo(x + 11, y - 42);
    ctx.quadraticCurveTo(x + 14, y - 38, x + 11, y - 36);
    ctx.quadraticCurveTo(x + 8, y - 38, x + 11, y - 42);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(x - 4 + look, y - 33, 1.4, 0, Math.PI * 2);
    ctx.arc(x + 4 + look, y - 33, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    if (f < 0.5) { ctx.moveTo(x - 2, y - 29.8); ctx.lineTo(x + 2, y - 29.8); }
    else ctx.arc(x, y - 30.5, 2, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  }

  // Round glasses
  if (p.accessory === 'glasses') {
    ctx.strokeStyle = '#6b4f3b';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(x - 4, y - 33, 3.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 4, y - 33, 3.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 0.8, y - 33);
    ctx.lineTo(x + 0.8, y - 33);
    ctx.stroke();
  }
}

// guest = {id, state, f, charmed, item, reach}; f = patience 0..1, reach = {x,y} or null
export function drawGuestBack(ctx, x, y, guest, ui) {
  drawGuestCharacter(ctx, x, y, guest, guest.charmed, ui);
}

// nothing of the current guest overlaps the table yet
export function drawGuestFront(ctx, x, y, guest, ui) {}

// mood 'arrive' | 'happy' | 'unhappy'
export function drawGuestWalking(ctx, x, y, guest, dir, mood, ui) {
  drawGuestCharacter(ctx, x, y, { ...guest, state: 'waiting', f: mood === 'unhappy' ? 0 : 1 }, mood === 'happy', ui);
}

export function drawServer(ctx, waiter, carriedItem, ui) {
  const w = waiter;
  const moving = Boolean(w.moving);
  const bob = moving ? Math.abs(Math.sin(ui.time * 11)) * 2.2 : Math.sin(ui.time * 3) * 0.8;
  const x = w.x, y = w.y - bob;
  ctx.save();
  // draw at guest size, scaled up around the feet
  ctx.translate(w.x, w.y + 9);
  ctx.scale(1.45, 1.45);
  ctx.translate(-w.x, -(w.y + 9));
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.fillStyle = CAST_SHADOW;
  ctx.beginPath();
  ctx.ellipse(x - 3, w.y + 9, 11, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = washGrad(ctx, x, y - 12, 18, '#e59a7b', '#c96d4b');
  ctx.beginPath();
  ctx.roundRect(x - 8, y - 12, 16, 18, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff6e3';
  ctx.beginPath();
  ctx.roundRect(x - 5, y - 6, 10, 11, 3);
  ctx.fill();
  ctx.fillStyle = '#e8b896';
  ctx.beginPath();
  ctx.arc(x, y - 19, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#593d2b';
  ctx.beginPath();
  ctx.arc(x, y - 22, 7, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  const dir = w.dir || 1;
  ctx.beginPath();
  ctx.arc(x + dir * 2.5 - 2, y - 19, 0.9, 0, Math.PI * 2);
  ctx.arc(x + dir * 2.5 + 2, y - 19, 0.9, 0, Math.PI * 2);
  ctx.fill();
  {
    ctx.fillStyle = '#f2e6d4';
    ctx.beginPath();
    ctx.ellipse(x + dir * 11, y - 8, 8, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

// clock 0..1 towards the next brew; wave = seconds left of the wave
export function drawBarista(ctx, clock, wave, level, ui) {
  if (!(level > 0)) return;
  const bob = Math.sin(ui.time * 4.5) * 1.3;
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
  if (wave > 0) {
    const wy = by + 2 - Math.sin(wave * 12) * 3;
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
  const prog = clock;
  ctx.strokeStyle = 'rgba(255, 252, 245, 0.48)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(bx + 24, 26, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(bx + 24, 26, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
  ctx.stroke();
  drawDrinkIcon(ctx, 'coffee', bx + 24, 26, 0.44);
  ctx.restore();
}
