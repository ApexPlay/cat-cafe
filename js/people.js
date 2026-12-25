// Guests, server and barista: one chibi rig, about 2.6 heads tall.
// Torso, head, hair and accessory are cached per look; faces, arms and legs are live.
import { PAL, INK, shade, inkPath, heartPath, sprite, dropSprites } from './ink.js';
import { drawDrinkIcon } from './props.js';
import { squashOf, fadeOf } from './actors.js';

const TAU = Math.PI * 2;
const SKIN = ['#f7d4b6', '#f2c6a0', '#e5b18a', '#c5926c', '#a87b5d', '#916d57'];
const HAIR = ['#716059', '#7f6351', '#8a6b50', '#ab7756', '#cd9d62', '#ada299', '#9d716f'];
const STYLES = ['bob', 'crop', 'wave', 'bun', 'puffs', 'curls', 'part', 'braids', 'hijab'];
const OUTFITS = [
  { kind: 'dungarees', color: '#939faf' },
  { kind: 'stripes', color: '#d79286' },
  { kind: 'knit', color: '#d7ae68' },
  { kind: 'cardigan', color: '#9fb799' },
  { kind: 'hoodie', color: '#b69eb4' },
  { kind: 'blouse', color: '#f3e3c6' },
  { kind: 'scarf', color: '#899bae' },
];
const ACCESSORIES = ['none', 'glasses', 'beanie', 'none', 'beret', 'headphones', 'flower'];
const BODY_WIDTH = [0.9, 1, 1.14];
const CREAM = '#fbf0da';

export function guestLook(id) {
  const h = Math.imul(id, 2654435761) >>> 0;
  // different parts of the hash for each field; the multiplier keeps neighbours far apart
  const pick = (mul, n) => (Math.imul(h ^ (h >>> 15), mul) >>> 16) % n;
  const style = STYLES[pick(0x1d6136df, STYLES.length)];
  let accessory = ACCESSORIES[pick(0x297a2d39, ACCESSORIES.length)];
  if ((style === 'bun' || style === 'puffs' || style === 'hijab') && (accessory === 'beanie' || accessory === 'beret')) accessory = 'none';
  if (style === 'hijab' && (accessory === 'headphones' || accessory === 'flower')) accessory = 'none';
  const beard = (style === 'crop' || style === 'part' || style === 'curls') && pick(0x6051be9b, 3) === 0;
  return {
    skin: pick(0x552e8291, SKIN.length),
    hair: pick(0xada4bce1, HAIR.length),
    style,
    outfit: pick(0xa3204775, OUTFITS.length),
    accessory,
    beard,
    body: pick(0x4ef6a751, 3),
  };
}

// ---------- shared shapes ----------

function headPath(g) {
  g.beginPath();
  g.moveTo(0, -63);
  g.bezierCurveTo(8, -63, 14, -56, 14, -47);
  g.bezierCurveTo(14, -41, 8, -37, 0, -37);
  g.bezierCurveTo(-8, -37, -14, -41, -14, -47);
  g.bezierCurveTo(-14, -56, -8, -63, 0, -63);
  g.closePath();
}

// bell shape from the shoulders at `top` down to the hem at `bottom`
function torsoPath(g, w, top, bottom) {
  const h = bottom - top;
  g.beginPath();
  g.moveTo(-9 * w, top);
  g.bezierCurveTo(-15 * w, top + h * 0.1, -18.5 * w, top + h * 0.3, -19 * w, top + h * 0.57);
  g.quadraticCurveTo(-20.5 * w, bottom - 3, -20 * w, bottom);
  g.quadraticCurveTo(0, bottom + 2.5, 20 * w, bottom);
  g.quadraticCurveTo(20.5 * w, bottom - 3, 19 * w, top + h * 0.57);
  g.bezierCurveTo(18.5 * w, top + h * 0.3, 15 * w, top + h * 0.1, 9 * w, top);
  g.quadraticCurveTo(0, top - 2.5, -9 * w, top);
  g.closePath();
}

// three tones inside whatever path is current: shade lower right, highlight upper left
function tones(g, trace, color, sx, sy, hx, hy, r) {
  trace();
  g.fillStyle = color;
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = shade(color, -16);
  g.beginPath();
  g.arc(sx, sy, r, 0, TAU);
  g.rect(sx - r * 3, sy - r * 3, r * 6, r * 6);
  g.fill('evenodd');
  g.fillStyle = shade(color, 20);
  g.beginPath();
  g.ellipse(hx, hy, r * 0.28, r * 0.17, -0.6, 0, TAU);
  g.fill();
  g.restore();
}

function blob(g, x, y, rx, ry, color, line = 1.6, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, TAU);
  inkPath(g, color, line);
}

function stroke(g, color, width) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.stroke();
}

// ---------- outfit ----------

function paintTorso(g, look, top, bottom) {
  const w = BODY_WIDTH[look.body];
  const o = OUTFITS[look.outfit];
  const base = o.kind === 'dungarees' ? '#f3dfbd' : o.color;
  const h = bottom - top;
  if (o.kind === 'hoodie') blob(g, 0, top + 1, 15 * w, 7, shade(o.color, -18), 1.6);
  const trace = () => torsoPath(g, w, top, bottom);
  tones(g, trace, base, -6, top + 6, -11 * w, top + 9, 27 * w);
  g.save();
  trace();
  g.clip();
  if (o.kind === 'stripes') {
    g.fillStyle = 'rgba(255, 240, 225, .75)';
    for (let y = top + 5; y < bottom; y += 7) g.fillRect(-26, y, 52, 3);
  } else if (o.kind === 'blouse') {
    g.fillStyle = PAL.rose;
    for (let row = 0; row < 5; row++) {
      for (let col = -3; col <= 3; col++) {
        g.beginPath();
        g.arc(col * 7 + (row % 2) * 3.5, top + 6 + row * 6, 1.3, 0, TAU);
        g.fill();
      }
    }
    g.beginPath();
    g.moveTo(0, top + 3);
    g.lineTo(0, bottom);
    stroke(g, PAL.inkSoft, 1);
  } else if (o.kind === 'dungarees') {
    g.beginPath();
    g.moveTo(-10 * w, top + h * 0.35);
    g.quadraticCurveTo(0, top + h * 0.31, 10 * w, top + h * 0.35);
    g.lineTo(11 * w, top + h * 0.62);
    g.lineTo(24, top + h * 0.66);
    g.lineTo(24, bottom + 4);
    g.lineTo(-24, bottom + 4);
    g.lineTo(-24, top + h * 0.66);
    g.lineTo(-11 * w, top + h * 0.62);
    g.closePath();
    inkPath(g, o.color, 1.2);
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 8 * w, top + h * 0.37);
      g.lineTo(s * 11 * w, top - 1);
      stroke(g, o.color, 3.4);
      blob(g, s * 7.5 * w, top + h * 0.41, 1.4, 1.4, PAL.gold, 0.8);
    }
  } else if (o.kind === 'cardigan') {
    g.beginPath();
    g.moveTo(-7, top - 2);
    g.quadraticCurveTo(-3, top + 10, -1, top + 14);
    g.lineTo(-1, bottom + 3);
    g.lineTo(2, bottom + 3);
    g.lineTo(2, top + 14);
    g.quadraticCurveTo(4, top + 10, 7, top - 2);
    g.closePath();
    inkPath(g, CREAM, 1.2);
    for (const y of [top + 18, top + 24]) blob(g, 4.5, y, 1.5, 1.5, PAL.walnut, 0.8);
  } else if (o.kind === 'knit') {
    for (let x = -18; x <= 18; x += 6) {
      g.beginPath();
      g.moveTo(x, bottom - 6);
      g.lineTo(x, bottom + 2);
      stroke(g, shade(o.color, -45), 1);
    }
  } else if (o.kind === 'hoodie') {
    g.beginPath();
    g.moveTo(-10, bottom - 2);
    g.quadraticCurveTo(-9, bottom - 11, -4, bottom - 11);
    g.lineTo(5, bottom - 11);
    g.quadraticCurveTo(10, bottom - 11, 11, bottom - 2);
    stroke(g, shade(o.color, -55), 1);
  }
  g.restore();
  trace();
  inkPath(g, null, 1.6);
}

function paintNeckline(g, look, top) {
  const o = OUTFITS[look.outfit];
  if (o.kind === 'knit' || o.kind === 'blouse') {
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(0, top + 1.5);
      g.quadraticCurveTo(s * 4, top + 7, s * 9, top + 4.5);
      g.lineTo(s * 6, top - 1);
      g.closePath();
      inkPath(g, o.kind === 'knit' ? CREAM : '#fffaf0', 1.2);
    }
  } else if (o.kind === 'hoodie') {
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 3, top + 2);
      g.quadraticCurveTo(s * 4.5, top + 7, s * 3.5, top + 11);
      stroke(g, CREAM, 1.6);
      blob(g, s * 3.5, top + 11.5, 1.2, 1.5, CREAM, 0.8);
    }
  } else if (o.kind === 'scarf') {
    g.beginPath();
    g.moveTo(3, top + 2);
    g.quadraticCurveTo(9, top + 10, 8, top + 17);
    g.lineTo(2, top + 15);
    g.quadraticCurveTo(2, top + 8, -1, top + 4);
    g.closePath();
    inkPath(g, shade(PAL.gold, -18), 1.4);
    g.beginPath();
    g.moveTo(-10, top - 2);
    g.quadraticCurveTo(0, top + 3, 10, top - 2);
    g.quadraticCurveTo(12, top + 3, 8, top + 4.5);
    g.quadraticCurveTo(0, top + 7.5, -8, top + 4.5);
    g.quadraticCurveTo(-12, top + 3, -10, top - 2);
    g.closePath();
    inkPath(g, PAL.gold, 1.4);
  }
}

// ---------- hair ----------

const lighten = c => shade(c, 38);

function shine(g, color) {
  g.beginPath();
  g.moveTo(-10, -59.5);
  g.quadraticCurveTo(-5, -64, 2, -63);
  stroke(g, lighten(color), 1.6);
}

function hairBack(g, look, color) {
  const dark = shade(color, -18);
  const s = look.style;
  if (s === 'bob') {
    g.beginPath();
    g.moveTo(0, -66);
    g.bezierCurveTo(16, -66, 20, -54, 19.5, -44);
    g.quadraticCurveTo(20.5, -36, 14, -35);
    g.quadraticCurveTo(0, -39, -14, -35);
    g.quadraticCurveTo(-20.5, -36, -19.5, -44);
    g.bezierCurveTo(-20, -54, -16, -66, 0, -66);
    inkPath(g, dark);
  } else if (s === 'wave') {
    g.beginPath();
    g.moveTo(0, -66);
    g.bezierCurveTo(14, -66, 19, -57, 18, -48);
    g.bezierCurveTo(17, -41, 24, -39, 20, -33);
    g.bezierCurveTo(17, -29, 24, -25, 17, -22);
    g.quadraticCurveTo(11, -21, 9, -27);
    g.lineTo(-9, -27);
    g.quadraticCurveTo(-11, -21, -17, -22);
    g.bezierCurveTo(-24, -25, -17, -29, -20, -33);
    g.bezierCurveTo(-24, -39, -17, -41, -18, -48);
    g.bezierCurveTo(-19, -57, -14, -66, 0, -66);
    inkPath(g, dark);
    for (const k of [-1, 1]) {
      g.beginPath();
      g.moveTo(k * 16, -44);
      g.bezierCurveTo(k * 14, -37, k * 20, -34, k * 15, -27);
      stroke(g, lighten(color), 1.2);
    }
  } else if (s === 'bun') {
    blob(g, 3, -69, 7.5, 6.5, color, 2);
    g.beginPath();
    g.moveTo(-1, -71);
    g.quadraticCurveTo(4, -75, 8, -70);
    stroke(g, lighten(color), 1.4);
  } else if (s === 'puffs') {
    for (const k of [-1, 1]) {
      scallop(g, k * 15.5, -62, 8, 8, 9, 2);
      inkPath(g, color, 1.6);
      g.beginPath();
      g.arc(k * 15.5 - 2, -64, 3.5, Math.PI, Math.PI * 1.7);
      stroke(g, lighten(color), 1.4);
    }
  } else if (s === 'curls') {
    scallop(g, 0, -52, 18.5, 15, 13, 3.4);
    inkPath(g, dark, 1.6);
  }
}

// bumpy closed outline for curly hair
function scallop(g, cx, cy, rx, ry, n, bump) {
  g.beginPath();
  g.moveTo(cx + rx, cy);
  for (let i = 1; i <= n; i++) {
    const mid = (i - 0.5) / n * TAU;
    const a = i / n * TAU;
    g.quadraticCurveTo(cx + Math.cos(mid) * (rx + bump * 1.6), cy + Math.sin(mid) * (ry + bump * 1.6),
      cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
  }
  g.closePath();
}

function braid(g, k, color) {
  for (let i = 0; i < 4; i++) {
    blob(g, k * (15.5 + i * 0.9), -43 + i * 5.2, 4.3 - i * 0.3, 3.6, i % 2 ? shade(color, -14) : color, 1.4, k * -0.5);
  }
  blob(g, k * 18.8, -22.5, 2.4, 1.8, PAL.gold, 1);
  g.beginPath();
  g.moveTo(k * 17.5, -21);
  g.quadraticCurveTo(k * 18, -17, k * 21, -17.5);
  g.quadraticCurveTo(k * 21, -20, k * 20.5, -21.5);
  g.closePath();
  inkPath(g, color, 1.2);
}

function hairFront(g, look, color) {
  const s = look.style;
  if (s === 'curls') {
    // a row of curls over the brow
    for (const [x, y, r] of [[-12, -55, 5], [-7, -61, 5.5], [1, -63, 6], [9, -60, 5.5], [13, -54, 4.5]]) {
      blob(g, x, y, r, r * 0.9, color, 1.4);
    }
    g.beginPath();
    g.arc(-6, -62, 3, Math.PI, Math.PI * 1.7);
    stroke(g, lighten(color), 1.4);
    return;
  }
  g.beginPath();
  if (s === 'crop') {
    g.moveTo(-14.5, -49);
    g.bezierCurveTo(-18, -62, -9, -66, 1, -66);
    g.bezierCurveTo(11, -66.5, 17.5, -60, 14.5, -49);
    g.quadraticCurveTo(12, -57, 8, -58);
    g.quadraticCurveTo(5, -55.5, 1, -59);
    g.quadraticCurveTo(-3, -56, -6, -58.5);
    g.quadraticCurveTo(-13, -57, -14.5, -49);
  } else if (s === 'part') {
    g.moveTo(-15.5, -46);
    g.bezierCurveTo(-19, -61, -11, -68, -3, -66);
    g.bezierCurveTo(8, -69, 19, -60, 15.5, -46);
    g.quadraticCurveTo(14, -54, 11, -55);
    g.quadraticCurveTo(0, -53, -6, -62);
    g.quadraticCurveTo(-13, -57, -15.5, -46);
  } else {
    const side = s === 'bob' ? -40 : s === 'wave' ? -40 : -47;
    g.moveTo(-16, side);
    g.bezierCurveTo(-19, -59, -11, -66, 0, -66);
    g.bezierCurveTo(11, -66, 19, -59, 16, side);
    g.quadraticCurveTo(13, side - 2, 12.5, -51);
    g.quadraticCurveTo(9, -54, 7.5, -57);
    g.quadraticCurveTo(4, -54, 1, -57.5);
    g.quadraticCurveTo(-3, -54.5, -6, -58);
    g.quadraticCurveTo(-9, -55, -12, -54);
    g.quadraticCurveTo(-13, side - 3, -16, side);
  }
  g.closePath();
  inkPath(g, color, 1.5);
  shine(g, color);
}

function hijab(g, color) {
  const trace = () => {
    g.beginPath();
    g.moveTo(0, -67.5);
    g.bezierCurveTo(13, -67.5, 18, -58, 17.5, -47);
    g.bezierCurveTo(17, -38, 16, -35, 19, -29);
    g.quadraticCurveTo(8, -23, -2, -25);
    g.quadraticCurveTo(-13, -26, -19, -30);
    g.bezierCurveTo(-16, -36, -17, -39, -17.5, -47);
    g.bezierCurveTo(-18, -58, -13, -67.5, 0, -67.5);
    g.closePath();
    g.moveTo(11.8, -49);
    g.ellipse(0, -49, 11.8, 12.3, 0, 0, TAU);
  };
  trace();
  g.fillStyle = color;
  g.fill('evenodd');
  g.save();
  g.clip('evenodd');
  g.fillStyle = shade(color, -16);
  g.beginPath();
  g.moveTo(19, -60);
  g.quadraticCurveTo(10, -36, -14, -28);
  g.lineTo(22, -20);
  g.fill();
  g.restore();
  trace();
  stroke(g, INK, 1.8);
  g.beginPath();
  g.moveTo(-11, -38);
  g.quadraticCurveTo(-2, -32, 9, -30);
  stroke(g, PAL.inkSoft, 1);
  g.beginPath();
  g.moveTo(-12.5, -60);
  g.quadraticCurveTo(-7, -66, 1, -65);
  stroke(g, lighten(color), 1.6);
}

// ---------- head extras ----------

function beard(g, color) {
  g.beginPath();
  g.moveTo(-13.5, -47);
  g.bezierCurveTo(-15, -38, -8, -33.5, 0, -33.5);
  g.bezierCurveTo(8, -33.5, 15, -38, 13.5, -47);
  g.quadraticCurveTo(10, -40, 5, -43.5);
  g.quadraticCurveTo(0, -45, -5, -43.5);
  g.quadraticCurveTo(-10, -40, -13.5, -47);
  g.closePath();
  inkPath(g, color, 1.4);
}

function accessory(g, look) {
  const a = look.accessory;
  const tint = [PAL.rose, PAL.honey, '#cd9d54'][look.outfit % 3];
  if (a === 'glasses') {
    for (const k of [-1, 1]) {
      g.beginPath();
      g.ellipse(k * 6, -48, 5, 4.8, 0, 0, TAU);
      g.fillStyle = 'rgba(207, 227, 230, .35)';
      g.fill();
      stroke(g, INK, 1.2);
      g.beginPath();
      g.moveTo(k * 11, -49);
      g.lineTo(k * 14.5, -50);
      stroke(g, INK, 1);
    }
    g.beginPath();
    g.moveTo(-1.2, -49);
    g.quadraticCurveTo(0, -50.5, 1.2, -49);
    stroke(g, INK, 1);
  } else if (a === 'beanie') {
    g.beginPath();
    g.moveTo(-15.5, -57);
    g.bezierCurveTo(-16, -68, -7, -73, 1, -73);
    g.bezierCurveTo(10, -73, 17, -67, 15.5, -57);
    inkPath(g, tint, 1.5);
    g.beginPath();
    g.moveTo(-17, -59);
    g.quadraticCurveTo(0, -64, 17, -59);
    g.lineTo(16.5, -54.5);
    g.quadraticCurveTo(0, -59.5, -16.5, -54.5);
    g.closePath();
    inkPath(g, shade(tint.startsWith('#') ? tint : PAL.honey, 30), 1.6);
    blob(g, 1, -74, 4, 3.6, CREAM, 1.4);
  } else if (a === 'beret') {
    g.beginPath();
    g.moveTo(-17, -59);
    g.bezierCurveTo(-24, -68, -8, -73, 3, -71);
    g.bezierCurveTo(14, -70, 19, -64, 14, -60);
    g.quadraticCurveTo(-1, -66, -17, -59);
    inkPath(g, tint, 1.5);
    g.beginPath();
    g.moveTo(0, -71);
    g.quadraticCurveTo(0, -75, 3, -75);
    stroke(g, INK, 1.6);
    g.beginPath();
    g.moveTo(-15, -65);
    g.quadraticCurveTo(-10, -70, -3, -69.5);
    stroke(g, shade(tint, 40), 1.4);
  } else if (a === 'headphones') {
    g.beginPath();
    g.moveTo(-16.5, -50);
    g.bezierCurveTo(-20, -74, 20, -74, 16.5, -50);
    stroke(g, INK, 4.4);
    stroke(g, tint, 1.8);
    for (const k of [-1, 1]) {
      blob(g, k * 16, -47, 4.6, 6.2, tint, 1.8);
      blob(g, k * 17, -47, 1.8, 3, CREAM, 0.8);
    }
  } else if (a === 'flower') {
    for (let i = 0; i < 5; i++) {
      const an = i / 5 * TAU - 1.2;
      blob(g, 11 + Math.cos(an) * 3.2, -61 + Math.sin(an) * 3.2, 2.7, 2.7, '#fff2f4', 1);
    }
    blob(g, 11, -61, 2, 2, PAL.gold, 1);
  }
}

// ---------- cached body ----------

function paintGuest(g, look, standing) {
  const top = -36 - (standing ? 2 : 0);
  const bottom = standing ? -14 : -8;
  const lift = standing ? -1 : 0;
  const skin = SKIN[look.skin];
  const hair = HAIR[look.hair];
  const veil = look.style === 'hijab' ? OUTFITS[look.outfit === 5 ? 1 : look.outfit].color : null;
  const head = fn => {
    g.save();
    g.translate(0, lift);
    fn();
    g.restore();
  };
  if (!veil) head(() => hairBack(g, look, hair));
  g.beginPath();
  g.rect(-3.5, -40 + lift, 7, 8);
  inkPath(g, shade(skin, -28), 1.4);
  paintTorso(g, look, top, bottom);
  paintNeckline(g, look, top);
  head(() => {
    if (look.style === 'braids') for (const k of [-1, 1]) braid(g, k, hair);
    if (!veil) for (const k of [-1, 1]) {
      blob(g, k * 14, -47, 3.2, 3.4, skin, 1.4);
    }
    tones(g, () => headPath(g), skin, -3, -53, -8, -55, 17.5);
    headPath(g);
    inkPath(g, null, 1.6);
    if (veil) {
      // a strip of under cap, then the scarf around the face
      hijab(g, veil);
    } else {
      if (look.beard) beard(g, hair);
      hairFront(g, look, hair);
    }
    accessory(g, look);
  });
}

const SW = 60;
const SH = 92;
const OX = 30;
const OY = 82;
const MAX_LOOKS = 24;
const looks = new Map();

function lookKey(l) {
  return `guest:${l.skin}.${l.hair}.${l.style}.${l.outfit}.${l.accessory}.${+l.beard}.${l.body}|`;
}

function guestSprite(look, standing) {
  const key = lookKey(look);
  looks.delete(key);
  looks.set(key, 1);
  if (looks.size > MAX_LOOKS) {
    const oldest = looks.keys().next().value;
    looks.delete(oldest);
    dropSprites(oldest);
  }
  return sprite(key + (standing ? 'w' : 's'), SW, SH, g => {
    g.translate(OX, OY);
    paintGuest(g, look, standing);
  });
}

function blitGuest(ctx, look, standing) {
  ctx.drawImage(guestSprite(look, standing), -OX, -OY, SW, SH);
}

// ---------- faces ----------

function expression(guest) {
  if (guest.charmed) return 'charmed';
  if (guest.state === 'eating') return 'eating';
  if (guest.f >= 0.5) return 'calm';
  return guest.f >= 0.25 ? 'waiting' : 'impatient';
}

function line(ctx, x1, y1, cx, cy, x2, y2, color, width) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(cx, cy, x2, y2);
  stroke(ctx, color, width);
}

// drawn relative to the rig origin, over the cached head
function drawFace(ctx, expr, t, phase, look) {
  const skin = SKIN[look.skin];
  const lineColor = look.skin >= 4 ? '#6a5346' : INK;
  const browColor = look.style === 'hijab' || look.hair === 4 || look.hair === 5 ? PAL.inkSoft : shade(HAIR[look.hair], -20);

  ctx.save();
  ctx.globalAlpha *= expr === 'eating' ? 0.66 : 0.48;
  ctx.fillStyle = '#e08090';
  for (const k of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(k * 9.5, -43, 3.2, 2, 0, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha /= expr === 'eating' ? 0.6 : 0.35;

  // eyes
  const cycle = 3 + (phase % 3) * 0.8;
  const blink = (expr === 'calm' || expr === 'charmed') && (t + phase) % cycle < 0.12;
  const glance = expr === 'waiting' ? (Math.sin(t * 1.4 + phase) > 0 ? 1.4 : -1.4) : 0;
  for (const k of [-1, 1]) {
    const x = k * 5.5 + glance;
    const y = expr === 'charmed' ? -49 : -48;
    if (expr === 'eating') {
      line(ctx, x - 2.6, -47, x, -51, x + 2.6, -47, lineColor, 1.5);
    } else if (blink) {
      line(ctx, x - 2.2, -48, x, -46.8, x + 2.2, -48, lineColor, 1.4);
    } else {
      ctx.fillStyle = '#6f584b';
      ctx.beginPath();
      if (expr === 'impatient' || expr === 'unhappy') {
        ctx.ellipse(x, y, 2.3, 2.6, 0, 0, Math.PI);
        ctx.fill();
        line(ctx, x - 2.8, y - 0.2, x, y - 0.6, x + 2.8, y - 0.2, lineColor, 1.3);
      } else {
        ctx.ellipse(x, y, 2.1, 2.9, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x - 0.7, y - 1.1, 0.9, 0, TAU);
        if (expr === 'charmed') ctx.arc(x + 0.8, y + 1.1, 0.6, 0, TAU);
        ctx.fill();
      }
    }
  }

  // brows
  for (const k of [-1, 1]) {
    let inner = -54.5;
    let outer = -54;
    let lift = -1;
    if (expr === 'eating') { inner = -55.5; outer = -55; }
    else if (expr === 'charmed') { inner = -56; outer = -55; lift = -1.4; }
    else if (expr === 'impatient' || expr === 'unhappy') { inner = -52; outer = -55.5; lift = 0; }
    else if (expr === 'waiting') {
      if (k === 1) { inner = -56; outer = -55.5; }
      else { inner = -54; outer = -54; lift = 0; }
    }
    line(ctx, k * 3, inner, k * 5.5, (inner + outer) / 2 + lift, k * 8, outer, browColor, 1.5);
  }

  line(ctx, -0.4, -45.4, 1.4, -44, -0.4, -43.6, shade(skin, -60), 1.3);

  if (expr === 'calm') {
    line(ctx, -3, -41, 0, -38, 3, -41, lineColor, 1.5);
  } else if (expr === 'waiting') {
    line(ctx, -2.8, -40, 0, -40.4, 3, -41, lineColor, 1.4);
  } else if (expr === 'impatient') {
    ctx.beginPath();
    ctx.moveTo(-3.5, -39);
    ctx.quadraticCurveTo(-1.8, -42, 0, -40.2);
    ctx.quadraticCurveTo(1.8, -38.8, 3.5, -40);
    stroke(ctx, lineColor, 1.4);
  } else if (expr === 'unhappy') {
    line(ctx, -3, -39, 0, -42.5, 3, -39, lineColor, 1.5);
  } else if (expr === 'eating') {
    if (Math.floor((t + phase) * 2.5) % 3 === 0) {
      blob(ctx, 0, -40.2, 1.6, 1.8, '#9d635b', 1);
    } else {
      line(ctx, -3, -40.6, -1.2, -38.8, 0, -40.4, lineColor, 1.3);
      line(ctx, 0, -40.4, 1.4, -38.8, 3, -40.6, lineColor, 1.3);
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(-3.5, -41.6);
    ctx.quadraticCurveTo(0, -40.6, 3.5, -41.6);
    ctx.quadraticCurveTo(3, -37.4, 0, -37.4);
    ctx.quadraticCurveTo(-3, -37.4, -3.5, -41.6);
    ctx.closePath();
    inkPath(ctx, '#9c5f5d', 1.1);
    ctx.fillStyle = PAL.rose;
    ctx.beginPath();
    ctx.ellipse(0, -38.6, 1.8, 1, 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// marks around the head: sweat, heart, scribble puff
function drawSweat(ctx, t) {
  const y = -58 + (t * 4 % 3);
  ctx.beginPath();
  ctx.moveTo(15.5, y - 5);
  ctx.quadraticCurveTo(20, y + 1, 16.5, y + 2);
  ctx.quadraticCurveTo(12, y + 2, 15.5, y - 5);
  ctx.closePath();
  inkPath(ctx, '#aee0ee', 1.1);
}

function drawHeart(ctx, x, y, size) {
  heartPath(ctx, x, y, size);
  inkPath(ctx, PAL.rose, 1.2);
}

function drawPuff(ctx, x, y, t) {
  ctx.beginPath();
  for (let i = 0; i <= 26; i++) {
    const a = i * 0.9 + t * 3;
    const r = 3 + (i % 5) * 0.9;
    const px = x + Math.cos(a) * r * 1.3 + (i - 13) * 0.2;
    const py = y + Math.sin(a) * r * 0.8;
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  stroke(ctx, '#9a8a80', 1.3);
}

// ---------- arms ----------

function limb(ctx, x1, y1, cx, cy, x2, y2, color) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(cx, cy, x2, y2);
  stroke(ctx, INK, 8.5);
  stroke(ctx, color, 6);
}

function hand(ctx, x, y, skin) {
  blob(ctx, x, y, 3.6, 3.5, skin, 1.4);
}

function sleeveColor(look) {
  const o = OUTFITS[look.outfit];
  return o.kind === 'dungarees' ? '#f3dfbd' : o.color;
}

// s = -1 left, 1 right; hx, hy is where the hand ends up
function arm(ctx, look, s, hx, hy, ex, ey) {
  const w = BODY_WIDTH[look.body];
  const sx = s * 14 * w;
  limb(ctx, sx, -29, ex * 1.08, ey, hx, hy, sleeveColor(look));
  hand(ctx, hx, hy, SKIN[look.skin]);
}

// 0 on the table, 1 at the mouth
function sip(t) {
  const u = t % 2.4;
  const ease = v => v * v * (3 - 2 * v);
  if (u < 0.35) return ease(u / 0.35);
  if (u < 0.65) return 1;
  if (u < 1) return ease(1 - (u - 0.65) / 0.35);
  return 0;
}

// ---------- seated guest ----------

function seatTransform(ctx, x, y, id) {
  ctx.translate(x, y - 8);
  const s = squashOf(id);
  if (s) ctx.scale(1 + s * 0.08, 1 - s * 0.1);
  ctx.translate(0, 8);
  ctx.globalAlpha *= fadeOf(id);
}

export function drawGuestBack(ctx, x, y, guest, ui) {
  const look = guestLook(guest.id);
  const expr = expression(guest);
  const phase = (guest.id % 17) * 0.73;
  ctx.save();
  seatTransform(ctx, x, y, guest.id);
  blitGuest(ctx, look, false);
  drawFace(ctx, expr, ui.reduced && expr === 'calm' ? 1 : ui.time, phase, look);
  if (expr === 'impatient') drawSweat(ctx, ui.reduced ? 0 : ui.time);
  if (expr === 'charmed') drawHeart(ctx, 18.5, -43, 8);
  ctx.restore();
}

export function drawGuestFront(ctx, x, y, guest, ui) {
  const look = guestLook(guest.id);
  const expr = expression(guest);
  const t = ui.time + (guest.id % 17) * 0.31;
  const w = BODY_WIDTH[look.body];
  ctx.save();
  seatTransform(ctx, x, y, guest.id);
  if (guest.state === 'eating') {
    const up = ui.reduced ? 0 : sip(t);
    const iy = -20 - up * 13;
    for (const s of [-1, 1]) {
      limb(ctx, s * 14 * w, -29, s * 23 * w, -17 - up * 7, s * 9, iy + 3, sleeveColor(look));
    }
    if (guest.item) drawDrinkIcon(ctx, guest.item, 0, iy, 0.85);
    for (const s of [-1, 1]) hand(ctx, s * 8.5, iy + 3, SKIN[look.skin]);
  } else if (expr === 'charmed' && guest.reach) {
    const s = guest.reach.x < x ? -1 : 1;
    const sx = s * 14 * w;
    const dx = guest.reach.x - (x + sx);
    const dy = guest.reach.y - (y - 29);
    const d = Math.hypot(dx, dy) || 1;
    const hx = sx + dx / d * 17;
    const hy = -27 + dy / d * 17;
    arm(ctx, look, -s, -s * 12, -15, -s * 22 * w, -19);
    arm(ctx, look, s, hx, hy, (sx + hx) / 2 + s * 3, (-29 + hy) / 2 + 4);
  } else if (expr === 'waiting') {
    arm(ctx, look, -1, -10, -15, -22 * w, -18);
    arm(ctx, look, 1, 10, -36.5, 21 * w, -16);
  } else if (expr === 'impatient') {
    const tap = ui.reduced ? 0 : Math.max(0, Math.sin(t * TAU * 5)) * 2.4;
    arm(ctx, look, -1, -11, -15, -22 * w, -19);
    arm(ctx, look, 1, 11, -15 - tap, 22 * w, -20);
  } else {
    arm(ctx, look, -1, -10, -15, -23 * w, -19);
    arm(ctx, look, 1, 10, -15, 23 * w, -19);
  }
  ctx.restore();
}

// ---------- walking ----------

function legs(ctx, swing, color, shoe) {
  for (const s of [-1, 1]) {
    const fx = s * 5.5 + s * swing;
    const fy = -2 - Math.max(0, s * swing) * 0.4;
    limb(ctx, s * 5, -16, s * 5, -9, fx, fy, color);
    blob(ctx, fx + Math.sign(swing || 0) * 0.6, fy + 1, 4.8, 2.8, shoe, 1.4);
  }
}

function floorShadow(ctx, rx) {
  ctx.fillStyle = PAL.shadow;
  ctx.beginPath();
  ctx.ellipse(-4, 3, rx, 5, 0, 0, TAU);
  ctx.fill();
}

// Crouched beside a cat, one hand on its head. reach is where the palm goes, in room coordinates.
function drawGuestPetting(ctx, x, y, guest, dir, reach) {
  const look = guestLook(guest.id);
  const w = BODY_WIDTH[look.body];
  const skin = SKIN[look.skin];
  const sleeve = sleeveColor(look);
  const drop = 13;
  ctx.save();
  ctx.translate(x, y);
  floorShadow(ctx, 19 * w);
  ctx.save();
  ctx.scale(1.15, 0.5);
  legs(ctx, 0, look.outfit === 0 ? '#939faf' : ['#9b7f88', '#888c98', '#9e7d67'][guest.id % 3], '#856553');
  ctx.restore();
  ctx.translate(dir * 3, drop);
  blitGuest(ctx, look, true);
  ctx.save();
  ctx.translate(dir * 3, 0);
  drawFace(ctx, 'charmed', 0, guest.id % 7, look);
  ctx.restore();
  // the other hand rests on a knee
  limb(ctx, -dir * 13 * w, -30, -dir * 20 * w, -24, -dir * 11 * w, -15, sleeve);
  hand(ctx, -dir * 11 * w, -15, skin);
  const hx = reach.x - x - dir * 3;
  const hy = reach.y - y - drop - 3;
  const sx = dir * 13 * w;
  limb(ctx, sx, -29, (sx + hx) / 2, Math.min(-29, hy) - 2, hx, hy, sleeve);
  blob(ctx, hx + dir * 1.5, hy + 0.5, 4.8, 3.6, skin, 1.4);
  ctx.restore();
}

export function drawGuestWalking(ctx, x, y, guest, dir, mood, ui, reach) {
  if (mood === 'pet') return drawGuestPetting(ctx, x, y, guest, dir, reach);
  const look = guestLook(guest.id);
  const w = BODY_WIDTH[look.body];
  const still = ui.reduced;
  const phase = ui.time * (mood === 'unhappy' ? 13 : 9) + guest.id;
  const step = still ? 0 : Math.sin(phase);
  const bob = still ? 0 : -Math.abs(Math.cos(phase)) * 1.8;
  const skin = SKIN[look.skin];
  const sleeve = sleeveColor(look);

  ctx.save();
  ctx.translate(x, y);
  floorShadow(ctx, 17 * w);
  legs(ctx, step * 4.5, look.outfit === 0 ? '#939faf' : ['#9b7f88', '#888c98', '#9e7d67'][guest.id % 3], '#856553');
  ctx.translate(0, bob);
  if (!still) {
    ctx.translate(0, -16);
    ctx.rotate(dir * 0.07);
    ctx.translate(0, 16);
  }
  const waving = mood === 'happy';
  const armSwing = step * 3.5;
  const armAt = (s, hx, hy) => {
    limb(ctx, s * 13 * w, -30, s * 20 * w, (hy - 30) / 2 + 1, hx, hy, sleeve);
    hand(ctx, hx, hy, skin);
  };
  blitGuest(ctx, look, true);
  ctx.save();
  ctx.translate(dir * 1.8, -1);
  drawFace(ctx, mood === 'happy' ? 'charmed' : mood === 'unhappy' ? 'unhappy' : 'calm', ui.time, guest.id % 7, look);
  ctx.restore();
  for (const s of [-1, 1]) {
    if (waving && s === dir) {
      const wave = still ? 0 : Math.sin(ui.time * 12) * 3;
      armAt(s, s * 23 * w + wave, -45);
    } else {
      armAt(s, s * 19 * w + armSwing, -18 - s * armSwing * 0.4);
    }
  }
  if (mood === 'happy') drawHeart(ctx, -dir * 17, -70 - (still ? 0 : Math.sin(ui.time * 5) * 1.5), 10);
  if (mood === 'unhappy') drawPuff(ctx, -dir * 19, -68, still ? 0 : ui.time);
  ctx.restore();
}

// ---------- server ----------

const SERVER_LOOK = { skin: 1, hair: 3, style: 'none', outfit: 0, accessory: 'none', beard: false, body: 0 };
const APRON = '#f8ead0';

function paintServer(g) {
  const skin = SKIN[SERVER_LOOK.skin];
  const shirt = PAL.caramel;
  g.beginPath();
  g.rect(-3.5, -42, 7, 8);
  inkPath(g, shade(skin, -28), 1.4);
  tones(g, () => torsoPath(g, 0.86, -38, -14), shirt, -5, -32, -10, -30, 24);
  torsoPath(g, 0.86, -38, -14);
  inkPath(g, null, 1.6);
  // apron with a paw pocket
  g.beginPath();
  g.moveTo(-8, -32);
  g.quadraticCurveTo(0, -34, 8, -32);
  g.lineTo(9, -26);
  g.quadraticCurveTo(15, -25, 14, -12);
  g.quadraticCurveTo(0, -8.5, -14, -12);
  g.quadraticCurveTo(-15, -25, -9, -26);
  g.closePath();
  inkPath(g, APRON, 1.6);
  g.beginPath();
  g.moveTo(-7, -21);
  g.lineTo(7, -21);
  g.quadraticCurveTo(7.5, -13, 0, -13);
  g.quadraticCurveTo(-7.5, -13, -7, -21);
  inkPath(g, shade(APRON, -16), 1);
  g.fillStyle = PAL.walnut;
  g.beginPath();
  g.ellipse(0, -15.8, 2.3, 1.8, 0, 0, TAU);
  g.fill();
  for (const [x, y] of [[-3, -18.2], [0, -19.3], [3, -18.2]]) {
    g.beginPath();
    g.arc(x, y, 1, 0, TAU);
    g.fill();
  }
  // neckerchief
  g.beginPath();
  g.moveTo(-8, -38.5);
  g.quadraticCurveTo(0, -36, 8, -38.5);
  g.quadraticCurveTo(4, -32.5, 1, -30);
  g.quadraticCurveTo(-4, -33, -8, -38.5);
  g.closePath();
  inkPath(g, PAL.gold, 1.4);

  g.save();
  g.translate(0, -1);
  for (const k of [-1, 1]) blob(g, k * 14, -47, 3.2, 3.4, skin, 1.4);
  tones(g, () => headPath(g), skin, -3, -53, -8, -55, 17.5);
  headPath(g);
  inkPath(g, null, 1.6);
  hairFront(g, { style: 'part' }, HAIR[3]);
  g.restore();
}

function ponytail(ctx, dir, sway) {
  const s = -dir;
  ctx.beginPath();
  ctx.moveTo(s * 10, -54);
  ctx.bezierCurveTo(s * 25, -57, s * (23 + sway), -38, s * (19 + sway * 1.6), -31);
  ctx.bezierCurveTo(s * (17 + sway), -38, s * 13, -41, s * 11, -44);
  ctx.closePath();
  inkPath(ctx, HAIR[3], 1.5);
  blob(ctx, s * 14.5, -51, 2.2, 3.4, PAL.gold, 1, s * -0.5);
}

function tuckedTray(ctx, x, y, dir) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(dir * 1.3);
  blob(ctx, 0, 0, 12.5, 6, PAL.walnut, 1.6);
  blob(ctx, 0, -0.6, 9, 3.6, shade(PAL.walnut, 26), 1);
  ctx.restore();
}

function tray(ctx, x, y, item) {
  blob(ctx, x, y + 1.5, 13, 4, PAL.walnutDark, 1.4);
  blob(ctx, x, y, 13, 4, PAL.walnut, 1.4);
  if (item) drawDrinkIcon(ctx, item, x, y - 8, 0.8);
}

export function drawServer(ctx, waiter, carriedItem, ui) {
  const moving = !!waiter.moving;
  const delivering = moving && !!waiter.target;
  const dir = waiter.dir < 0 ? -1 : 1;
  const still = ui.reduced;
  const phase = ui.time * 9;
  const step = moving && !still ? Math.sin(phase) : 0;
  const bob = moving && !still ? -Math.abs(Math.cos(phase)) * 1.8 : 0;
  const shift = !moving && !still ? Math.sin(ui.time * 1.3) * 1.2 : 0;
  const skin = SKIN[SERVER_LOOK.skin];

  ctx.save();
  ctx.translate(waiter.x, waiter.y + 9);
  floorShadow(ctx, 16);
  legs(ctx, step * 5, '#826b6f', '#806151');
  ctx.translate(shift, bob);
  if (moving && !still) {
    ctx.translate(0, -16);
    ctx.rotate(dir * 0.07);
    ctx.translate(0, 16);
  }
  ponytail(ctx, dir, still ? 0 : moving ? Math.sin(phase - 1) * 3 : Math.sin(ui.time * 1.3 - 1));
  const c = sprite('server|', SW, SH, g => {
    g.translate(OX, OY);
    paintServer(g);
  });
  ctx.drawImage(c, -OX, -OY, SW, SH);
  ctx.save();
  ctx.translate(dir * 1.8, -1);
  drawFace(ctx, 'calm', still ? 1 : ui.time, 2, SERVER_LOOK);
  ctx.restore();

  const armAt = (s, hx, hy, ex, ey) => {
    limb(ctx, s * 11, -31, ex, ey, hx, hy, shade(PAL.caramel, 14));
    hand(ctx, hx, hy, skin);
  };
  if (delivering) {
    armAt(-dir, -dir * 17 - step * 3, -19, -dir * 18, -23);
    armAt(dir, dir * 24, -29, dir * 20, -18);
    tray(ctx, dir * 25, -34, carriedItem);
  } else {
    tuckedTray(ctx, -dir * 17, -23, dir);
    armAt(-dir, -dir * 15, -17, -dir * 23, -27);
    armAt(dir, dir * 15 + step * 3, -18, dir * 18, -24);
  }
  ctx.restore();
}

// ---------- barista ----------

const BARISTA_LOOK = { skin: 2, hair: 1, style: 'crop', outfit: 2, accessory: 'none', beard: true, body: 2 };
const CAP = PAL.honey;

// drawn around the barista's head centre at (0, -50)
function paintBarista(g) {
  const skin = SKIN[BARISTA_LOOK.skin];
  const hair = HAIR[BARISTA_LOOK.hair];
  g.beginPath();
  g.rect(-5, -40, 10, 8);
  inkPath(g, shade(skin, -28), 1.4);
  tones(g, () => torsoPath(g, 1.14, -36, -10), '#f3e3c6', -6, -30, -13, -28, 30);
  torsoPath(g, 1.14, -36, -10);
  inkPath(g, null, 1.6);
  g.beginPath();
  g.moveTo(-11, -30);
  g.quadraticCurveTo(0, -32, 11, -30);
  g.lineTo(14, -8);
  g.lineTo(-14, -8);
  g.closePath();
  inkPath(g, PAL.terracotta, 1.6);
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(s * 10, -30);
    g.lineTo(s * 8, -37);
    stroke(g, PAL.terracotta, 3);
  }
  for (const k of [-1, 1]) blob(g, k * 14, -47, 3.2, 3.4, skin, 1.4);
  tones(g, () => headPath(g), skin, -3, -53, -8, -55, 17.5);
  headPath(g);
  inkPath(g, null, 1.6);
  beard(g, hair);
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(s * 14.5, -57);
    g.quadraticCurveTo(s * 16, -50, s * 13, -46);
    g.lineTo(s * 12, -57);
    g.closePath();
    inkPath(g, hair, 1.2);
  }
  // flat cap with cat ears
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(s * 5, -65);
    g.lineTo(s * 13.5, -74);
    g.lineTo(s * 15, -60);
    g.closePath();
    inkPath(g, CAP, 1.5);
    g.beginPath();
    g.moveTo(s * 9, -65.5);
    g.lineTo(s * 12.5, -70);
    g.lineTo(s * 13, -64);
    g.closePath();
    g.fillStyle = PAL.blush;
    g.fill();
  }
  g.beginPath();
  g.moveTo(-16.5, -56);
  g.bezierCurveTo(-18, -66, -8, -69, 0, -69);
  g.bezierCurveTo(8, -69, 18, -66, 16.5, -56);
  g.quadraticCurveTo(0, -63, -16.5, -56);
  inkPath(g, CAP, 1.5);
  g.beginPath();
  g.moveTo(-11, -64.5);
  g.quadraticCurveTo(-6, -67, 0, -66.5);
  stroke(g, shade(CAP, 45), 1.4);
}

// one soft bend from shoulder to hand, so there is no elbow corner; the sleeve covers the first part
function baristaArm(ctx, s, bob, [hx, hy, ex, ey]) {
  const sx = s * 13;
  const sy = -30.5 + bob;
  const path = k => {
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + (ex - sx) * k, sy + (ey - sy) * k,
      (1 - k) * (1 - k) * sx + 2 * k * (1 - k) * ex + k * k * hx,
      (1 - k) * (1 - k) * sy + 2 * k * (1 - k) * ey + k * k * hy);
  };
  path(1);
  stroke(ctx, INK, 8.4);
  path(1);
  stroke(ctx, SKIN[BARISTA_LOOK.skin], 5.6);
  path(0.6);
  stroke(ctx, INK, 10);
  path(0.6);
  stroke(ctx, '#f3e3c6', 7.4);
}

// a mitten with a small thumb on the inner side, both inside one outline
function baristaHand(ctx, s, [hx, hy], tilt = 0) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(tilt);
  const shape = () => {
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.1, 3.8, 0, 0, TAU);
    ctx.moveTo(-s * 2.6 + 2, -2);
    ctx.ellipse(-s * 2.6, -2, 2, 2, 0, 0, TAU);
  };
  shape();
  stroke(ctx, INK, 2.6);
  shape();
  ctx.fillStyle = SKIN[BARISTA_LOOK.skin];
  ctx.fill();
  ctx.restore();
}

function mug(ctx, x, y, color) {
  ctx.beginPath();
  ctx.arc(x + 6, y - 0.5, 3, -1.5, 1.5);
  stroke(ctx, INK, 3.4);
  stroke(ctx, color, 1.4);
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 5);
  ctx.lineTo(x + 6, y - 5);
  ctx.quadraticCurveTo(x + 6, y + 5, x, y + 5);
  ctx.quadraticCurveTo(x - 6, y + 5, x - 6, y - 5);
  ctx.closePath();
  inkPath(ctx, color, 1.6);
  blob(ctx, x, y - 5, 5.4, 1.5, PAL.walnut, 1.2);
}

function grinder(ctx, x, turn) {
  blob(ctx, x, -25, 8, 2.6, PAL.walnutDark, 1.4);
  ctx.beginPath();
  ctx.moveTo(x - 6.5, -34);
  ctx.quadraticCurveTo(x, -36, x + 6.5, -34);
  ctx.quadraticCurveTo(x + 7.5, -25, x, -25);
  ctx.quadraticCurveTo(x - 7.5, -25, x - 6.5, -34);
  inkPath(ctx, PAL.walnut, 1.6);
  blob(ctx, x, -34.5, 5, 2, PAL.gold, 1.3);
  const knob = [x + Math.cos(turn) * 6, -40 + Math.sin(turn) * 2.2];
  ctx.beginPath();
  ctx.moveTo(x, -35);
  ctx.quadraticCurveTo(x, -40, knob[0], knob[1]);
  stroke(ctx, INK, 2);
  return knob;
}

function pitcher(ctx, x, y, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.beginPath();
  ctx.arc(6, 0, 3.6, -1.6, 1.6);
  stroke(ctx, INK, 3.6);
  stroke(ctx, '#dfe6e8', 1.6);
  ctx.beginPath();
  ctx.moveTo(-9, -7);
  ctx.quadraticCurveTo(0, -5, 6, -6);
  ctx.quadraticCurveTo(8, 6, 0, 6);
  ctx.quadraticCurveTo(-7, 6, -6, -3);
  ctx.quadraticCurveTo(-6.5, -5.5, -9, -7);
  inkPath(ctx, '#dfe6e8', 1.6);
  ctx.restore();
}

// each pose is [hand x, hand y, elbow x, elbow y] for the left and right arm on screen
const REST_L = [-17, -26, -23, -27];
const REST_R = [17, -26, 23, -27];

function baristaPose(name, t, bob) {
  if (name === 'grind') {
    const knob = [-30 + Math.cos(t * 6) * 6, -40 + Math.sin(t * 6) * 2.2];
    return { l: [knob[0], knob[1], -23 + Math.cos(t * 6) * 1.5, -27], r: REST_R };
  }
  if (name === 'pour') return { l: REST_L, r: [39, -43 + Math.sin(t * 2.2) * 0.8, 32, -25] };
  if (name === 'ready') return { l: [-7, -28 + bob, -21, -26], r: [7, -28 + bob, 21, -26] };
  return { l: REST_L, r: [28 + Math.sin(t * 11) * 3.5, -47 + Math.abs(Math.sin(t * 11)), 27, -32] };
}

const ease = v => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => ({ l: a.l.map((v, i) => v + (b.l[i] - v) * k), r: a.r.map((v, i) => v + (b.r[i] - v) * k) });

export function drawBarista(ctx, clock, wave, level, ui) {
  if (!(level > 0)) return;
  const still = ui.reduced;
  const t = still ? 0 : ui.time;
  const p = Math.max(0, Math.min(1, clock));
  const bob = still ? 0 : Math.sin(t * 2.4) * 0.8;

  // which job he is on, and how far the hands have travelled there from the last one
  const name = wave > 0 ? 'wave' : p < 0.4 ? 'grind' : p < 0.8 ? 'pour' : 'ready';
  let pose = baristaPose(name, t, bob);
  if (!still) {
    const from = { wave: 'ready', pour: 'grind', ready: 'pour', grind: 'wave' }[name];
    const k = name === 'wave' ? (0.7 - wave) / 0.16 : (p - { grind: 0, pour: 0.4, ready: 0.8 }[name]) / 0.05;
    // after a wave the hand is already on its way down, so grinding starts from there
    if (k < 1) pose = mix(baristaPose(from, t, bob), pose, ease(k));
    if (name === 'wave' && wave < 0.16) pose = mix(baristaPose('grind', t, bob), pose, ease(wave / 0.16));
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(40, -70, 140, 99);
  ctx.clip();
  // rig head centre (0, -50) lands on (108, 2)
  ctx.translate(108, 52);
  const c = sprite('barista|', SW + 8, SH, g => {
    g.translate(OX + 4, OY);
    paintBarista(g);
  });
  ctx.drawImage(c, -OX - 4, -OY + bob, SW + 8, SH);
  ctx.save();
  ctx.translate(0, bob);
  drawFace(ctx, wave > 0 ? 'charmed' : 'calm', still ? 1 : t, 4, BARISTA_LOOK);
  ctx.restore();

  // things standing on the counter stay put while he breathes
  if (name === 'grind') grinder(ctx, -30, t * 6);

  baristaArm(ctx, -1, bob, pose.l);
  baristaArm(ctx, 1, bob, pose.r);
  const [lx, ly] = pose.l;
  const [rx, ry] = pose.r;

  if (name === 'grind') {
    blob(ctx, lx, ly - 1, 2.2, 2.2, PAL.gold, 1.2);
    baristaHand(ctx, -1, [lx, ly + 1], -0.5);
    baristaHand(ctx, 1, [rx, ry], 0.9);
  } else if (name === 'pour') {
    baristaHand(ctx, -1, [lx, ly], -0.9);
    const sway = Math.sin(t * 9) * 0.5;
    ctx.beginPath();
    ctx.moveTo(rx - 17.5, ry - 3.5);
    ctx.quadraticCurveTo(rx - 20, ry, 21 + sway, -33);
    stroke(ctx, INK, 3.2);
    stroke(ctx, '#fffaf0', 1.8);
    pitcher(ctx, rx - 7, ry - 1, -0.4);
    baristaHand(ctx, 1, [rx, ry], -0.4);
    mug(ctx, 21, -28, PAL.paper);
  } else if (name === 'ready') {
    mug(ctx, (lx + rx) / 2, (ly + ry) / 2 - 1, PAL.paper);
    baristaHand(ctx, -1, [lx, ly + 1], 0.5);
    baristaHand(ctx, 1, [rx, ry + 1], -0.5);
    drawHeart(ctx, 24, -52 + Math.sin(t * 3) * 1.5, 8);
  } else {
    baristaHand(ctx, -1, [lx, ly], -0.9);
    baristaHand(ctx, 1, [rx, ry], Math.sin(t * 11) * 0.35);
  }
  ctx.restore();

  drawBrewTimer(ctx, 150, 8, p);
}

// cup icon that fills from the bottom as the next order brews
function drawBrewTimer(ctx, x, y, p) {
  blob(ctx, x, y, 9, 9, PAL.paper, 1.6);
  const cup = () => {
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 4.5);
    ctx.lineTo(x + 4, y - 4.5);
    ctx.quadraticCurveTo(x + 4, y + 5, x - 0.5, y + 5);
    ctx.quadraticCurveTo(x - 5, y + 5, x - 5, y - 4.5);
    ctx.closePath();
  };
  ctx.save();
  cup();
  ctx.clip();
  ctx.fillStyle = p >= 1 ? PAL.gold : PAL.walnut;
  ctx.fillRect(x - 6, y + 5 - p * 9.5, 12, p * 9.5);
  ctx.restore();
  cup();
  stroke(ctx, INK, 1.4);
  ctx.beginPath();
  ctx.arc(x + 4, y - 1, 2.5, -1.3, 1.6);
  stroke(ctx, INK, 1.4);
}
