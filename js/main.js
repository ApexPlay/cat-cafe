import {
  W, H, MENU, TABLE_SPOTS, UPGRADES, PET_REACH, MAX_CATS,
  newGame, tick, serve, pet, adopt, adoptCost, buy, buyMenu, tableCount, patienceMax,
} from './sim.js';

const KEY = 'cat-cafe-save-1';
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const panel = document.getElementById('panel');
const stats = document.getElementById('stats');

let s;
try { s = JSON.parse(localStorage.getItem(KEY)); } catch { s = null; }
if (!s || !s.cats) s = newGame(Date.now() % 100000 || 1);
// catch up a little for time away, but never more than 30 seconds
function save() { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} }
setInterval(save, 5000);
addEventListener('pagehide', save);

function toGame(e) {
  const r = cv.getBoundingClientRect();
  return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height];
}

cv.addEventListener('pointerdown', e => {
  const [x, y] = toGame(e);
  // orders first
  for (const c of s.customers) {
    const [tx, ty] = TABLE_SPOTS[c.table];
    if (c.state === 'waiting' && Math.abs(x - tx) < 34 && y > ty - 80 && y < ty + 10) { serve(s, c.id); return render(); }
  }
  let best = null, bd = 34;
  for (const c of s.cats) {
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < bd) { bd = d; best = c; }
  }
  if (best) pet(s, best.id);
});

function room() {
  ctx.fillStyle = '#f6e3c8'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#e8c9a0';
  for (let y = 70; y < H; y += 40) for (let x = ((y / 40) % 2) * 40; x < W; x += 80) ctx.fillRect(x, y, 40, 40);
  ctx.fillStyle = '#c98f6b'; ctx.fillRect(0, 0, W, 70);
  ctx.fillStyle = '#8a5a44'; ctx.fillRect(0, 62, W, 8);
  ctx.fillStyle = '#6b4433'; ctx.fillRect(20, 20, 150, 30); // counter
  ctx.font = '22px serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillText('☕🍰', 28, 36);
  ctx.textAlign = 'center';
  ctx.fillText('🪴', 300, 36); ctx.fillText('🖼️', 420, 34); ctx.fillText('🪟', 540, 34);
  ctx.fillText('🪴', 610, 80);
}

function table(i, c) {
  const [x, y] = TABLE_SPOTS[i];
  ctx.fillStyle = '#7a4f3a'; ctx.beginPath(); ctx.ellipse(x, y, 34, 20, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#9a6a50'; ctx.beginPath(); ctx.ellipse(x, y - 3, 34, 19, 0, 0, 7); ctx.fill();
  if (!c) return;
  ctx.font = '30px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(['🧑', '👩', '🧔', '👵', '🧒'][c.id % 5], x, y - 34);
  if (c.state === 'waiting') {
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#6b4433'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x - 22, y - 86, 44, 30, 10); ctx.fill(); ctx.stroke();
    ctx.font = '20px serif'; ctx.fillStyle = '#000';
    ctx.fillText(MENU.find(m => m.id === c.item).icon, x, y - 70);
    const f = Math.max(0, c.patience) / patienceMax(s);
    ctx.fillStyle = f > 0.5 ? '#5bb85b' : f > 0.25 ? '#e0b030' : '#d04a3a';
    ctx.fillRect(x - 20, y - 54, 40 * f, 4);
  } else {
    ctx.font = '20px serif'; ctx.fillText(MENU.find(m => m.id === c.item).icon, x, y - 2);
  }
}

function cat(c) {
  const col = h => `hsl(${c.hue} 45% ${h}%)`;
  ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(c.x, c.y + 14, 17, 5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = col(62);
  ctx.beginPath(); ctx.ellipse(c.x, c.y + 4, 16, 11, 0, 0, 7); ctx.fill();            // body
  ctx.beginPath(); ctx.arc(c.x + 10, c.y - 6, 9, 0, 7); ctx.fill();                   // head
  ctx.beginPath(); ctx.moveTo(c.x + 3, c.y - 11); ctx.lineTo(c.x + 5, c.y - 22); ctx.lineTo(c.x + 10, c.y - 13); ctx.fill();
  ctx.beginPath(); ctx.moveTo(c.x + 11, c.y - 13); ctx.lineTo(c.x + 17, c.y - 21); ctx.lineTo(c.x + 19, c.y - 10); ctx.fill();
  ctx.strokeStyle = col(62); ctx.lineWidth = 5; ctx.lineCap = 'round';                // tail
  ctx.beginPath(); ctx.moveTo(c.x - 14, c.y + 2); ctx.quadraticCurveTo(c.x - 26, c.y - 4 + Math.sin(s.time * 3 + c.id) * 4, c.x - 22, c.y - 16); ctx.stroke();
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(c.x + 8, c.y - 7, 1.6, 0, 7); ctx.arc(c.x + 14, c.y - 7, 1.6, 0, 7); ctx.fill();
  ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#4a3326';
  ctx.fillText(c.name + (c.mood < 25 ? ' 😿' : c.mood > 75 ? ' 😸' : ''), c.x, c.y + 26);
}

function render() {
  room();
  const byY = [];
  for (let i = 0; i < tableCount(s); i++) table(i, s.customers.find(c => c.table === i));
  for (const c of s.cats) byY.push(c);
  byY.sort((a, b) => a.y - b.y).forEach(cat);
  ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#d0407a';
  for (const f of s.fx) { ctx.globalAlpha = 1 - f.age / 1.2; ctx.fillText(f.text, f.x, f.y - f.age * 30); }
  ctx.globalAlpha = 1;
  stats.textContent = `🪙 ${s.coins}   ⭐ ${s.rep}   🐱 ${s.cats.length}   Served ${s.served}`;
}

let sig = '';
function buildPanel() {
  const next = JSON.stringify([s.coins, s.up, s.menu, s.cats.length]);
  if (next === sig) return;
  sig = next;
  const row = (label, sub, cost, ok, fn, id) =>
    `<button data-id="${id}" ${ok ? '' : 'disabled'}><b>${label}</b><small>${sub}</small><span>${cost}</span></button>`;
  let h = '';
  h += row('Adopt a cat', s.cats.length >= MAX_CATS ? 'Full house!' : 'Happy cats mean bigger tips', s.cats.length >= MAX_CATS ? '' : '🪙 ' + adoptCost(s), s.cats.length < MAX_CATS && s.coins >= adoptCost(s), 0, 'adopt');
  for (const [k, u] of Object.entries(UPGRADES)) {
    const n = s.up[k];
    h += row(`${u.name} (${n}/${u.max})`, u.desc, n >= u.max ? 'Max' : '🪙 ' + u.cost(n), n < u.max && s.coins >= u.cost(n), 0, 'up:' + k);
  }
  for (const m of MENU) if (!s.menu.includes(m.id)) h += row(`${m.icon} ${m.name}`, `Sells for ${m.price}`, '🪙 ' + m.cost, s.coins >= m.cost, 0, 'menu:' + m.id);
  panel.innerHTML = h;
}
panel.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const [kind, arg] = b.dataset.id.split(':');
  if (kind === 'adopt') adopt(s); else if (kind === 'up') buy(s, arg); else if (kind === 'menu') buyMenu(s, arg);
  sig = ''; buildPanel(); save();
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  tick(s, dt);
  render();
  buildPanel();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
