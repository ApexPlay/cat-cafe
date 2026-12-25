// Feedback drawn over the room: flying drinks, coins, hearts, puffs, paw prints,
// numbers, the rank ribbon and confetti. At most MAX particles are alive.
import { PAL, heartPath } from './ink.js';
import { drawDrinkIcon } from './props.js';

const MAX = 60;
const ORDER = ['paw', 'ripple', 'puff', 'drink', 'splash', 'coin', 'heart', 'text', 'confetti', 'ribbon'];

export function createFx() {
  return [];
}

function push(fx, p) {
  p.age = p.age || 0;
  if (fx.length >= MAX) fx.shift();
  fx.push(p);
}

// kinds:
//   'drink' {sx, sy, item}  flies to x, y in 0.45s and splashes
//   'coins' {tx, ty, n}     n coins arc from x, y to tx, ty
//   'hearts' {n}            n hearts float up
//   'text' {text, color, big, star}  floating number on a paper outline
//   'ripple' {color}, 'splash', 'puff', 'paw', 'confetti'
//   'ribbon' {text}         banner centred on x, y for 2.2s
export function addFx(fx, kind, x, y, data = {}) {
  if (kind === 'drink') {
    push(fx, { kind, x, y, sx: data.sx, sy: data.sy, item: data.item, life: 0.45 });
  } else if (kind === 'coins') {
    for (let i = 0; i < (data.n || 3); i++) {
      push(fx, { kind: 'coin', x, y, tx: data.tx, ty: data.ty, age: -i * 0.08, life: 0.55 });
    }
  } else if (kind === 'hearts') {
    const n = data.n || 1;
    for (let i = 0; i < n; i++) {
      const spread = i - (n - 1) / 2;
      push(fx, {
        kind: 'heart', x: x + spread * 9, y: y - 16, vx: spread * 14,
        size: 11 + (i % 2) * 3, age: -i * 0.05, life: 1.1,
      });
    }
  } else if (kind === 'confetti') {
    const colors = [PAL.berry, PAL.gold, PAL.leaf, PAL.teal];
    for (let i = 0; i < 24; i++) {
      push(fx, {
        kind, x: x + (i - 12) * 16, y: y - (i % 3) * 8, vx: ((i * 7) % 11 - 5) * 7,
        vy: 10 + (i % 5) * 9, color: colors[i % 4], life: 1.8,
      });
    }
  } else if (kind === 'ribbon') {
    push(fx, { kind, x, y, text: data.text, life: 2.2 });
  } else if (kind === 'text') {
    push(fx, {
      kind, x, y, text: data.text, color: data.color || PAL.goldInk,
      size: data.big ? 17 : 15, star: !!data.star, life: 1.2,
    });
  } else if (kind === 'ripple') {
    push(fx, { kind, x, y, color: data.color || PAL.terracotta, life: 0.42 });
  } else if (kind === 'splash') {
    push(fx, { kind, x, y, life: 0.35 });
  } else if (kind === 'puff') {
    push(fx, { kind, x, y, life: 0.8 });
  } else if (kind === 'paw') {
    push(fx, { kind, x, y, life: 0.4 });
  }
}

export function updateFx(fx, dt) {
  let n = 0;
  const end = fx.length;
  for (let i = 0; i < end; i++) {
    const p = fx[i];
    p.age += dt;
    if (p.age < p.life) fx[n++] = p;
    else if (p.kind === 'drink') fx.landed = p;
  }
  fx.length = n;
  if (fx.landed) {
    push(fx, { kind: 'splash', x: fx.landed.x, y: fx.landed.y, life: 0.35 });
    fx.landed = null;
  }
}

function dot(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

const DRAW = {
  ripple(ctx, r, p) {
    ctx.globalAlpha = 0.55 * (1 - p);
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 2.5 * (1 - p * 0.5);
    ctx.beginPath();
    ctx.arc(r.x, r.y, 10 + p * 26, 0, Math.PI * 2);
    ctx.stroke();
  },
  paw(ctx, f, p) {
    ctx.globalAlpha = 0.6 * (1 - p);
    ctx.fillStyle = PAL.ink;
    ctx.beginPath();
    ctx.ellipse(f.x, f.y + 3, 5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 4; i++) dot(ctx, f.x + (i - 1.5) * 4, f.y - 3 - (i === 1 || i === 2 ? 2 : 0), 1.8);
  },
  puff(ctx, f, p, ui) {
    const r = ui.reduced ? 12 : 8 + p * 10;
    ctx.globalAlpha = 1 - p * p;
    ctx.strokeStyle = PAL.inkSoft;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let a = 0; a <= 22; a += 1) {
      const t = a * 0.86;
      const k = r * (0.35 + a / 30);
      const x = f.x + Math.cos(t) * k * 1.25;
      const y = f.y + Math.sin(t) * k * 0.8;
      if (a) ctx.quadraticCurveTo(x + 4, y - 3, x, y);
      else ctx.moveTo(x, y);
    }
    ctx.stroke();
  },
  drink(ctx, d, p, ui) {
    const x = ui.reduced ? d.x : d.sx + (d.x - d.sx) * p;
    const y = ui.reduced ? d.y : d.sy + (d.y - d.sy) * p - Math.sin(p * Math.PI) * 44;
    drawDrinkIcon(ctx, d.item, x, y, 1.05);
  },
  splash(ctx, f, p) {
    ctx.globalAlpha = 1 - p;
    ctx.fillStyle = PAL.tealDeep;
    for (let i = -1; i <= 1; i++) dot(ctx, f.x + i * (8 + p * 9), f.y - 8 - (i ? 0 : 6) - p * 8, 2.4);
  },
  coin(ctx, c, p, ui) {
    const e = p * p * (3 - 2 * p);
    const x = ui.reduced ? c.x : c.x + (c.tx - c.x) * e;
    const y = ui.reduced ? c.y - p * 12 : c.y + (c.ty - c.y) * e - Math.sin(p * Math.PI) * 50;
    ctx.fillStyle = PAL.gold;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y - 2.5);
    ctx.lineTo(x, y + 2.5);
    ctx.stroke();
  },
  heart(ctx, h, p, ui) {
    const move = ui.reduced ? 0 : 1;
    const x = h.x + move * (h.vx * h.age + Math.sin(h.age * 9 + h.size) * 3);
    const y = h.y - move * h.age * 34;
    ctx.globalAlpha = 1 - p * p;
    ctx.fillStyle = PAL.berry;
    ctx.strokeStyle = PAL.berryDeep;
    ctx.lineWidth = 1.5;
    heartPath(ctx, x, y, h.size * (0.7 + 0.3 * Math.min(1, p * 4)));
    ctx.fill();
    ctx.stroke();
  },
  text(ctx, f, p, ui) {
    const y = f.y - (ui.reduced ? 0 : f.age * 24);
    ctx.globalAlpha = Math.min(1, 2.5 * (1 - p));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${f.size}px system-ui`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = PAL.paper;
    ctx.strokeText(f.text, f.x, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, y);
    if (f.star) {
      const sx = f.x + ctx.measureText(f.text).width / 2 + 9;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 ? 3 : 7;
        ctx.lineTo(sx + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = PAL.gold;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.2;
      ctx.fill();
      ctx.stroke();
    }
  },
  confetti(ctx, c, p) {
    ctx.globalAlpha = 1 - p * p;
    ctx.fillStyle = c.color;
    ctx.fillRect(c.x + c.vx * c.age, c.y + c.vy * c.age + 40 * c.age * c.age, 5, 7);
  },
  ribbon(ctx, r, p, ui) {
    const pop = ui.reduced ? 1 : Math.min(1, r.age / 0.2);
    ctx.globalAlpha = Math.min(1, (1 - p) * 6);
    ctx.translate(r.x, r.y);
    ctx.scale(pop, 1);
    ctx.font = 'bold 22px system-ui';
    const w = ctx.measureText(r.text).width / 2 + 24;
    ctx.fillStyle = PAL.berryDeep;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * (w - 8), -10);
      ctx.lineTo(s * (w + 24), -10);
      ctx.lineTo(s * (w + 14), 6);
      ctx.lineTo(s * (w + 24), 22);
      ctx.lineTo(s * (w - 8), 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = PAL.paper;
    ctx.beginPath();
    ctx.rect(-w, -20, w * 2, 36);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.berryDeep;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.text, 0, -1);
  },
};

export function drawFx(ctx, fx, ui) {
  for (const kind of ORDER) {
    for (const item of fx) {
      if (item.kind !== kind || item.age < 0) continue;
      ctx.save();
      DRAW[kind](ctx, item, item.age / item.life, ui);
      ctx.restore();
    }
  }
}
