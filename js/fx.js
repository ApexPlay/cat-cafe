// Hearts, ripples, flying drinks, floating text, confetti.
import { drawDrinkIcon } from './props.js';

const ORDER = ['ripple', 'drink', 'heart', 'text', 'confetti'];

export function createFx() {
  return [];
}

// kinds: 'ripple' {color}, 'hearts', 'drink' {sx, sy, item} flying to x, y,
// 'text' {text, color, big}, 'confetti'
export function addFx(fx, kind, x, y, data = {}) {
  if (kind === 'ripple') {
    fx.push({ kind, x, y, color: data.color || '#c96d4b', age: 0, life: 0.42 });
  } else if (kind === 'hearts') {
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i - 2.5) * 0.42;
      const sp = 34 + (i % 3) * 12;
      fx.push({ kind: 'heart', x: x + (i - 2.5) * 3, y: y - 14, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, size: 9 + (i % 3) * 3, age: -i * 0.05, life: 1.1 });
    }
  } else if (kind === 'drink') {
    fx.push({ kind, x, y, sx: data.sx, sy: data.sy, item: data.item, age: 0, life: 0.34 });
  } else if (kind === 'text') {
    fx.push({ kind, x, y, text: data.text, color: data.color || '#5c915b', big: !!data.big, age: 0, life: 1.4 });
  } else if (kind === 'confetti') {
    const colors = ['#d9607a', '#eab04a', '#6fa36a', '#4f857f'];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const sp = 40 + (i % 4) * 16;
      fx.push({ kind, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, color: colors[i % 4], age: 0, life: 1.2 });
    }
  }
}

export function updateFx(fx, dt) {
  for (let i = fx.length - 1; i >= 0; i--) {
    fx[i].age += dt;
    if (fx[i].age >= fx[i].life) fx.splice(i, 1);
  }
}

const DRAW = {
  ripple(ctx, r) {
    const p = r.age / r.life;
    ctx.globalAlpha = Math.max(0, 0.55 * (1 - p));
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 2.5 * (1 - p * 0.5);
    ctx.beginPath();
    ctx.arc(r.x, r.y, 10 + p * 26, 0, Math.PI * 2);
    ctx.stroke();
  },
  drink(ctx, d) {
    const p = Math.min(1, d.age / d.life);
    const x = d.sx + (d.x - d.sx) * p;
    const y = d.sy + (d.y - d.sy) * p - Math.sin(p * Math.PI) * 44;
    drawDrinkIcon(ctx, d.item, x, y, 1.05);
  },
  heart(ctx, h) {
    if (h.age < 0) return;
    const k = h.age / h.life;
    ctx.globalAlpha = Math.max(0, 1 - k * k);
    ctx.fillStyle = '#e05a7a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${h.size * (0.7 + 0.5 * Math.min(1, k * 4))}px system-ui`;
    ctx.fillText('♥', h.x + h.vx * h.age + Math.sin(h.age * 9 + h.size) * 3, h.y + h.vy * h.age - 10 * h.age * h.age * 8);
  },
  text(ctx, f) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = f.big ? 'bold 14px system-ui' : 'bold 12px system-ui';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 250, 242, 0.92)';
    ctx.strokeText(f.text, f.x, f.y - f.age * 26);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - f.age * 26);
  },
  confetti(ctx, c) {
    ctx.globalAlpha = Math.max(0, 1 - c.age / c.life);
    ctx.fillStyle = c.color;
    ctx.fillRect(c.x + c.vx * c.age, c.y + c.vy * c.age + 80 * c.age * c.age, 4, 4);
  },
};

export function drawFx(ctx, fx, ui) {
  for (const kind of ORDER) {
    for (const item of fx) {
      if (item.kind !== kind) continue;
      ctx.save();
      DRAW[kind](ctx, item, ui);
      ctx.restore();
    }
  }
}
