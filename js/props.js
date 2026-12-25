// Chairs, tables, drinks, order bubbles, tip badges and paw trails.
import { washGrad, shade } from './ink.js';

// old colours until this module is restyled from PAL in ink.js
const INK = '#4a352a';
const CAST_SHADOW = 'rgba(110, 80, 55, 0.16)';

export function drawChair(ctx, x, y, level, ui) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // Warm directional down-left cast shadow (offset -4, +3)
  ctx.fillStyle = CAST_SHADOW;
  ctx.beginPath();
  ctx.roundRect(x - 20, y - 47, 32, 22, level >= 3 ? 10 : 6);
  ctx.fill();

  // Curved wooden bistro chair behind table with top-to-bottom watercolor wash
  const chairLv = level;
  const chairTop = chairLv >= 5 ? '#b3627a' : chairLv >= 3 ? '#db8362' : chairLv >= 1 ? '#94b588' : '#caa07a';
  const chairBot = chairLv >= 5 ? '#873d54' : chairLv >= 3 ? '#b55a3b' : chairLv >= 1 ? '#6b8c60' : '#9f7552';
  ctx.fillStyle = washGrad(ctx, x, y - 50, 22, chairTop, chairBot);
  ctx.strokeStyle = chairLv >= 5 ? '#e8c170' : INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x - 16, y - 50, 32, 22, chairLv >= 3 ? 10 : 6);
  ctx.fill();
  ctx.stroke();
}

export function drawTable(ctx, i, x, y, occupied, ui) {
  const hovered = ui.hovered;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  ctx.fillStyle = CAST_SHADOW;
  ctx.beginPath();
  ctx.ellipse(x - 4, y + 17.5, 33, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 3D pedestal base & column with watercolor wash
  ctx.fillStyle = washGrad(ctx, x, y + 9.3, 10.4, '#8c5c40', '#6e4630');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(x, y + 14.5, 12, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = washGrad(ctx, x, y + 5, 10, '#8c5c40', '#6e4630');
  ctx.fillRect(x - 4, y + 5, 8, 10);
  ctx.strokeRect(x - 4, y + 5, 8, 10);

  // Warm chestnut tabletop rim & top with 1.8px espresso ink outline + sunlit wash
  const ty = y - 10;
  // Table shapes vary by seat: oval, rounded rectangle, small round
  const shape = ['oval', 'rect', 'round', 'hex', 'square', 'round', 'hex', 'rect'][i % 8];
  const tw = shape === 'round' ? 26 : shape === 'square' ? 28 : 34;
  const th = shape === 'round' ? 14 : 15;
  const topPath = (off, h) => {
    ctx.beginPath();
    if (shape === 'hex') {
      const hh = h - 0.5;
      ctx.moveTo(x - tw, ty + off);
      ctx.lineTo(x - tw * 0.55, ty + off - hh);
      ctx.lineTo(x + tw * 0.55, ty + off - hh);
      ctx.lineTo(x + tw, ty + off);
      ctx.lineTo(x + tw * 0.55, ty + off + hh);
      ctx.lineTo(x - tw * 0.55, ty + off + hh);
      ctx.closePath();
    } else if (shape === 'square') ctx.roundRect(x - tw, ty + off - h + 1, tw * 2, h * 2 - 2, 4);
    else if (shape === 'rect') ctx.roundRect(x - tw, ty + off - h + 1, tw * 2, h * 2 - 2, 9);
    else ctx.ellipse(x, ty + off, tw, h + (off ? 0.5 : 0), 0, 0, Math.PI * 2);
  };
  ctx.fillStyle = washGrad(ctx, x, ty - 12.5, 31, '#946346', '#7c4f36');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  topPath(3, th);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = hovered
    ? washGrad(ctx, x, ty - 15, 30, '#c89473', '#ac7959')
    : washGrad(ctx, x, ty - 15, 30, '#b58262', '#9c6b4e');
  topPath(0, th);
  ctx.fill();
  ctx.stroke();

  // Soft sunlit top-left highlight crescent
  ctx.strokeStyle = 'rgba(255, 250, 238, 0.36)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(x - 4, ty - 2, tw - 10, 9.5, 0, Math.PI * 1.05, Math.PI * 1.85);
  ctx.stroke();

  // Delicate doily (soft translucent wash, NO harsh ink outline)
  ctx.fillStyle = 'rgba(255, 251, 244, 0.72)';
  ctx.beginPath();
  ctx.ellipse(x, ty, 19, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft rim highlight arc along the front edge of the tabletop
  ctx.strokeStyle = 'rgba(255, 244, 225, 0.4)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(x, ty + 0.8, tw - 2, 13.8, 0, Math.PI * 0.18, Math.PI * 0.62);
  ctx.stroke();

  if (!occupied) {
    // Tiny table prop, varied per table
    const px = x + tw - 16, py = ty - 1;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    const kind = i % 3;
    if (kind === 0) { // sugar jar
      ctx.fillStyle = '#fffdf9';
      ctx.beginPath(); ctx.roundRect(px - 3, py - 5, 6, 6, 1.5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d98962';
      ctx.beginPath(); ctx.roundRect(px - 3.5, py - 7, 7, 2.5, 1); ctx.fill(); ctx.stroke();
    } else if (kind === 1) { // napkin holder
      ctx.fillStyle = '#e8dfd3';
      ctx.beginPath(); ctx.roundRect(px - 4, py - 4, 8, 5, 1); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fffdf9';
      ctx.beginPath(); ctx.moveTo(px - 3, py - 4); ctx.lineTo(px - 1, py - 8); ctx.lineTo(px + 3, py - 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else { // mini vase with a flower
      ctx.fillStyle = '#a7d9ef';
      ctx.beginPath(); ctx.roundRect(px - 2.5, py - 4, 5, 5, 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px, py - 4); ctx.lineTo(px, py - 8); ctx.stroke();
      ctx.fillStyle = i % 2 ? '#f08aa0' : '#f4c24a';
      ctx.beginPath(); ctx.arc(px, py - 9, 2.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(74, 53, 42, 0.85)';
    ctx.font = 'bold 11px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), x, ty);
    return;
  }
}

export function drawDrinkIcon(ctx, itemId, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (itemId === 'coffee') {
    // Saucer
    ctx.fillStyle = washGrad(ctx, 0, 2.5, 7, '#f2eae0', '#d8cbbe');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 6, 10, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Handle
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(6.5, 0, 3.2, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.strokeStyle = '#fffdf9';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Cup body with watercolor wash + 1.4px INK
    ctx.fillStyle = washGrad(ctx, 0, -5, 10, '#fffdf9', '#ebe0d2');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-7, -5, 14, 10, [2, 2, 6, 6]);
    ctx.fill();
    ctx.stroke();
    // Rich espresso crema top
    ctx.fillStyle = washGrad(ctx, 0, -6.8, 4.6, '#875436', '#5e3620');
    ctx.beginPath();
    ctx.ellipse(0, -4.5, 6, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (itemId === 'tea') {
    // Matcha ceramic cup
    ctx.fillStyle = washGrad(ctx, 0, -5, 11, '#fcf8f0', '#e3d9c8');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-7.5, -5, 15, 11, [2, 2, 7, 7]);
    ctx.fill();
    ctx.stroke();
    // Matcha green tea + foam swirl
    ctx.fillStyle = washGrad(ctx, 0, -6.7, 5, '#8db37c', '#628754');
    ctx.beginPath();
    ctx.ellipse(0, -4.2, 6.2, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e5f2dd';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.arc(0, -4.2, 2.6, 0.2, Math.PI * 1.5);
    ctx.stroke();
  } else if (itemId === 'cake') {
    // Plate
    ctx.fillStyle = washGrad(ctx, 0, 3.3, 6.4, '#fffaf8', '#ebd8dc');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 6.5, 10.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Sponge wedge
    ctx.fillStyle = washGrad(ctx, 0, -2, 7, '#f8dcaf', '#e5b77c');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-8, 5);
    ctx.lineTo(8, 5);
    ctx.lineTo(8, -2);
    ctx.lineTo(-8, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cream middle layer
    ctx.fillStyle = '#fffbf4';
    ctx.fillRect(-7.2, 1.5, 14.4, 2);
    // Pink strawberry frosting top
    ctx.fillStyle = washGrad(ctx, 0, -5.5, 6.5, '#f9b9c4', '#e58697');
    ctx.beginPath();
    ctx.moveTo(-8, 1);
    ctx.lineTo(8, -2);
    ctx.lineTo(5, -5.5);
    ctx.lineTo(-8, -1.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Strawberry on top
    ctx.fillStyle = washGrad(ctx, 2.5, -8.1, 5.2, '#e66070', '#c43b4c');
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(2.5, -5.5, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7ba16b';
    ctx.fillRect(1.5, -8.6, 2, 1.6);
  } else if (itemId === 'latte') {
    // Cozy blush mug handle
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(7, 0, 3.2, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.strokeStyle = '#f8d2c2';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Cup body
    ctx.fillStyle = washGrad(ctx, 0, -5, 11.5, '#fce4d6', '#e9bfa9');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-7.5, -5, 15, 11.5, [2, 2, 6, 6]);
    ctx.fill();
    ctx.stroke();
    // Milk foam + cute cat-ear latte art
    ctx.fillStyle = washGrad(ctx, 0, -7, 5.2, '#fffdf9', '#f2e8dc');
    ctx.beginPath();
    ctx.ellipse(0, -4.5, 6.2, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8c5c40';
    ctx.beginPath();
    ctx.arc(0, -4.3, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-2.2, -5);
    ctx.lineTo(-2.6, -7.2);
    ctx.lineTo(-0.8, -5.6);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(2.2, -5);
    ctx.lineTo(2.6, -7.2);
    ctx.lineTo(0.8, -5.6);
    ctx.fill();
  } else if (itemId === 'boba') {
    // Straw
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(1.5, -4);
    ctx.lineTo(4.5, -11);
    ctx.stroke();
    ctx.strokeStyle = '#d98260';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Cup with milk-tea watercolor wash + 1.4px INK
    ctx.fillStyle = washGrad(ctx, 0, -4, 12, '#faf0e0', '#e3c39b');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.lineTo(6, -4);
    ctx.lineTo(4.5, 8);
    ctx.lineTo(-4.5, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Tapioca pearls
    ctx.fillStyle = INK;
    for (const [px, py] of [[-2.5, 5.5], [0, 6], [2.5, 5.5], [-1.2, 3.8], [1.5, 3.8]]) {
      ctx.beginPath();
      ctx.arc(px, py, 1.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fffdf9';
    ctx.beginPath();
    ctx.ellipse(0, -4, 6, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  } else if (itemId === 'parfait') {
    // Parfait glass base
    ctx.fillStyle = washGrad(ctx, 0, -3, 9, '#f2fafc', '#d5e9ee');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-6.5, -3);
    ctx.lineTo(6.5, -3);
    ctx.lineTo(3.5, 6);
    ctx.lineTo(-3.5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-1.5, 6, 3, 2.5);
    ctx.strokeRect(-1.5, 6, 3, 2.5);
    ctx.fillRect(-4.5, 8.2, 9, 1.6);
    ctx.strokeRect(-4.5, 8.2, 9, 1.6);
    // Berry layer + whipped cream + strawberry
    ctx.fillStyle = washGrad(ctx, 0, 0, 3, '#f8b4c0', '#de7c8f');
    ctx.fillRect(-4.4, 0, 8.8, 3);
    ctx.fillStyle = washGrad(ctx, 0, -9, 5, '#fffdf9', '#efe5da');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, -4, 5, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = washGrad(ctx, 0, -9.7, 4.4, '#e66070', '#c43b4c');
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, -7.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

// order = {id, item, f, pop: 0..1}; x, y = table spot
export function drawOrderBubble(ctx, x, y, order, ui) {
  const hovered = ui.hovered;
  const f = order.f;
    const urgentShake = f < 0.25 ? Math.sin(ui.time * 24) * 2 : 0;
    const bx = x + urgentShake;
    const by = y - 75 + Math.sin(ui.time * 3 + order.id) * 1.4;

    ctx.save();
    if (f < 0.5) {
      const pulse = 1 + Math.sin(ui.time * (f < 0.25 ? 10 : 5)) * (f < 0.25 ? 0.06 : 0.035);
      ctx.translate(bx, by);
      ctx.scale(pulse, pulse);
      ctx.translate(-bx, -by);
    }
    ctx.shadowColor = 'rgba(60, 38, 27, 0.16)';
    ctx.shadowBlur = hovered ? 10 : 5;
    ctx.fillStyle = hovered ? '#fff6e3' : '#ffffff';
    ctx.strokeStyle = hovered ? '#c96d4b' : f < 0.25 ? '#d14d3a' : INK;
    ctx.lineWidth = hovered ? 2.5 : 1.8;
    ctx.beginPath();
    ctx.roundRect(bx - 24, by - 18, 48, 35, 12);
    ctx.fill();
    ctx.stroke();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    ctx.fillStyle = hovered ? '#fff6e3' : '#ffffff';
    ctx.beginPath();
    ctx.moveTo(bx - 5, by + 16);
    ctx.lineTo(bx + 5, by + 16);
    ctx.lineTo(bx, by + 22);
    ctx.fill();

    drawDrinkIcon(ctx, order.item, bx, by - 3, 1.0);
    if (order.item === 'coffee' || order.item === 'tea' || order.item === 'latte') {
      ctx.save();
      ctx.strokeStyle = 'rgba(120, 100, 88, 0.55)';
      ctx.lineWidth = 1.3;
      ctx.lineCap = 'round';
      for (let w = 0; w < 2; w++) {
        const ph = (ui.time * 0.9 + w * 0.5 + order.id * 0.3) % 1;
        ctx.globalAlpha = 0.7 * (1 - ph);
        const sx = bx - 4 + w * 8 + Math.sin(ph * 6 + w) * 1.5;
        ctx.beginPath();
        ctx.moveTo(sx, by - 8 - ph * 7);
        ctx.quadraticCurveTo(sx + 2, by - 11 - ph * 7, sx, by - 14 - ph * 7);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.fillStyle = '#efe3d4';
    ctx.beginPath();
    ctx.roundRect(bx - 18, by + 9.5, 36, 4.5, 2);
    ctx.fill();
    ctx.fillStyle = f > 0.5 ? '#5c915b' : f > 0.25 ? '#d9952a' : '#d14d3a';
    ctx.beginPath();
    ctx.roundRect(bx - 18, by + 9.5, Math.max(2, 36 * f), 4.5, 2);
    ctx.fill();
    ctx.restore();
}

export function drawTipBadge(ctx, x, y, percent, ui) {
      ctx.fillStyle = '#fff5db';
      ctx.strokeStyle = '#d9952a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x + 17, y - 46, 42, 18, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#8a5607';
      ctx.font = 'bold 10px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`+${percent}%`, x + 38, y - 37);
}

export function drawPawTrail(ctx, x0, y0, x1, y1, ui) {
  ctx.strokeStyle = 'rgba(224, 90, 122, 0.36)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - 14, x1, y1);
  ctx.stroke();
  ctx.setLineDash([]);
}
