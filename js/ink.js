// Shared colours and drawing helpers.
export const PAL = {
  ink: '#7a5566', inkSoft: '#8a6476', paper: '#fffaf6', page: '#fdeef0',
  plasterTop: '#fff0f0', plaster: '#fbdfe2', floor: '#fbeadc', floorDark: '#edc8b8',
  walnut: '#c48e88', walnutDark: '#996a6e', terracotta: '#b5637a',
  leaf: '#84bfa0', leafInk: '#4f7d66', leafPale: '#e4f6ec',
  // warm accents: caramel, honey, cream, terracotta and soft blush
  caramel: '#9c6470', honey: '#e9ac8a', cream: '#ffedd8',
  roseDeep: '#ad5b72', rose: '#ee9db0', blush: '#ffe0e8',
  gold: '#f0c873', goldInk: '#86591f', goldPale: '#ffedb4',
  sky: '#e0dcf6', calm: '#4f9576', wait: '#b67838', urgent: '#bb5670',
  shadow: 'rgba(150,100,128,0.128)',
};
export const INK = PAL.ink;
export const CAST_SHADOW = PAL.shadow;
// CORE is where the game happens. WORLD is everything painted: the room carries on
// around CORE so any screen shape can be filled without stretching.
export const CORE = { x: 0, y: -96, w: 640, h: 600 };
export const WORLD = { x: -260, y: -260, w: 1160, h: 1060 };

export function washGrad(g, x, y, h, top, bot) {
  const grad = g.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bot);
  return grad;
}

export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  if (amount < 0) amount *= 0.6;
  const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp(((n >> 16) & 255) + amount);
  const g = clamp(((n >> 8) & 255) + amount);
  const b = clamp((n & 255) + amount);
  return `rgb(${r}, ${g}, ${b})`;
}

// fill + ink stroke of the current path
export function inkPath(g, fill, lineWidth = 2) {
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  g.strokeStyle = INK;
  g.lineWidth = lineWidth;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.stroke();
}

// leaves a heart path of width size centred on x, y
export function heartPath(g, x, y, size) {
  const s = size / 2;
  g.beginPath();
  g.moveTo(x, y + s * 0.8);
  g.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.7, y - s * 1.3, x, y - s * 0.4);
  g.bezierCurveTo(x + s * 0.7, y - s * 1.3, x + s * 1.6, y - s * 0.2, x, y + s * 0.8);
  g.closePath();
}

const sprites = new Map();

// cached canvas of w x h logical units; draw it with drawImage(c, x, y, w, h)
export function sprite(key, w, h, draw, scale = 3) {
  let c = sprites.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = Math.ceil(w * scale);
    c.height = Math.ceil(h * scale);
    const g = c.getContext('2d');
    g.scale(scale, scale);
    draw(g);
    sprites.set(key, c);
  }
  return c;
}

export function dropSprites(prefix) {
  for (const key of sprites.keys()) {
    if (key.startsWith(prefix)) sprites.delete(key);
  }
}
