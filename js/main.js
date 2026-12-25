import {
  W, H, MENU, CAT_NAMES, TABLE_SPOTS, UPGRADES, EAT_TIME, PET_REACH, MAX_CATS,
  newGame, tick, serve, pet, adopt, adoptCost, buy, buyMenu, tableCount, patienceMax, catBonus,
} from './sim.js';
import {
  isSoundEnabled, toggleSound, playServe, playPet, playCoin, playBuy, playLeave,
} from './audio.js';
import { INK, drawCachedRoom, drawRoomAtmosphere, drawPaperGrain } from './art.js';
import { drawDrinkIcon, drawChair, drawTable, drawOrderBubble, drawTipBadge, drawPawTrail } from './props.js';
import { drawGuestBack, drawGuestFront, drawGuestWalking, drawServer, drawBarista } from './people.js';
import { CAT_BREEDS, getBreed, drawCat, drawCatOverlay } from './cats.js';
import { createActors, syncActors, seatState, ghostList } from './actors.js';
import { createFx, addFx, updateFx, drawFx } from './fx.js';

const SAVE_KEY = 'cat-cafe-save-1';
const META_KEY = 'cat-cafe-meta-1';

// Visual coat & accessory definitions mapped 1:1 to CAT_NAMES in sim.js
const UPGRADE_META = {
  tables: { icon: '🪑', delta: n => `${4 + n} → ${5 + n} tables` },
  chairs: { icon: '🛋️', delta: n => `${22 + n * 5}s → ${27 + n * 5}s patience` },
  server: { icon: '🧑‍🍳', delta: n => (n === 0 ? 'Waiter delivers orders & +1 🪙 tips' : `+${n + 1} 🪙/order · +${Math.round(18 / (60 + 18 * n) * 100)}% walk speed`) },
  barista: { icon: '👩‍🍳', delta: n => (n === 0 ? 'Auto-serves every 6s' : `Every ${7 - n}s → ${6 - n}s`) },
  toys: { icon: '🧶', delta: n => `Mood lasts ${Math.round(15 * (n + 1))}% longer` },
  decor: { icon: '🪴', delta: n => `+${(n + 1) * 10}% tip aura & faster guests` },
  treats: { icon: '🐟', delta: n => `+${12 + (n + 1) * 3} mood & +${3 + n + 1} 🪙 / 10 ♥` },
  espresso: { icon: '✨', delta: n => `+${(n + 1) * 2} 🪙 per drink served` },
};

// DOM elements
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const panel = document.getElementById('panel');
const statCoins = document.getElementById('stat-coins');
const statRep = document.getElementById('stat-rep');
const statCats = document.getElementById('stat-cats');
const statServed = document.getElementById('stat-served');
const pillCoins = document.getElementById('pill-coins');
const cafeRank = document.getElementById('cafe-rank');
const tipReadout = document.getElementById('tip-readout');
const onboardingToast = document.getElementById('onboarding-toast');
const onboardingText = document.getElementById('onboarding-text');
const catchupBanner = document.getElementById('catchup-banner');
const catchupText = document.getElementById('catchup-text');
const btnDismissCatchup = document.getElementById('btn-dismiss-catchup');
const btnPause = document.getElementById('btn-pause');
const iconPause = document.getElementById('icon-pause');
const pauseOverlay = document.getElementById('pause-overlay');
const btnResume = document.getElementById('btn-resume');
const btnSound = document.getElementById('btn-sound');
const iconSound = document.getElementById('icon-sound');
const btnReset = document.getElementById('btn-reset');
const resetModal = document.getElementById('reset-modal');
const btnCancelReset = document.getElementById('btn-cancel-reset');
const btnConfirmReset = document.getElementById('btn-confirm-reset');
const shopDrawer = document.getElementById('shop-drawer');
const drawerTitle = document.getElementById('drawer-title');
const btnCloseDrawer = document.getElementById('btn-close-drawer');
const drawerTabs = document.querySelectorAll('.drawer-tab');
const badgeUpgrades = document.getElementById('badge-upgrades');
const badgeMenu = document.getElementById('badge-menu');
const badgeCats = document.getElementById('badge-cats');

// Purely visual UI state (kept out of deterministic sim state)
let activeTab = 'upgrades';
let drawerOpen = false;
let paused = false;
const homeScreen = document.getElementById('home-screen');
const btnPlay = document.getElementById('btn-play');
const btnHomeNew = document.getElementById('btn-home-new');
const btnHome = document.getElementById('btn-home');
let hoverTarget = null;
let previewNextTable = false;
let panelSig = '';
let rosterTickBucket = -1;
let baristaWave = 0;
const catVisuals = new Map();
const fx = createFx();
const actors = createActors();
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
// part of the world (ink.js WORLD) shown on the canvas
const view = { x: 0, y: 0, w: W, h: H };

// Load game state & meta
let s = null;
let hadExistingSave = false;
try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) {
    s = JSON.parse(raw);
    hadExistingSave = Boolean(s && Array.isArray(s.cats));
  }
} catch {
  s = null;
}
if (!s || !Array.isArray(s.cats)) {
  s = newGame(Date.now() % 100000 || 1);
  hadExistingSave = false;
}
s.up = { tables: 0, chairs: 0, barista: 0, server: 0, toys: 0, decor: 0, treats: 0, espresso: 0, ...s.up };

let meta = { savedAt: Date.now(), didServe: false, didPet: false };
try {
  const m = JSON.parse(localStorage.getItem(META_KEY));
  if (m && typeof m === 'object') {
    meta = {
      savedAt: typeof m.savedAt === 'number' ? m.savedAt : Date.now(),
      didServe: Boolean(m.didServe),
      didPet: Boolean(m.didPet),
    };
  }
} catch {}

// Offline catch-up for up to 30 seconds away
if (hadExistingSave && meta.savedAt) {
  const elapsed = (Date.now() - meta.savedAt) / 1000;
  const catchupSecs = Math.min(30, Math.max(0, elapsed));
  if (catchupSecs >= 5) {
    const beforeCoins = s.coins;
    const beforeServed = s.served;
    const steps = Math.floor(catchupSecs / 0.1);
    for (let i = 0; i < steps; i++) tick(s, 0.1);
    const earned = s.coins - beforeCoins;
    const servedDiff = s.served - beforeServed;
    if (earned > 0 || servedDiff > 0) {
      const parts = [];
      if (servedDiff > 0) parts.push(`served ${servedDiff} ${servedDiff === 1 ? 'guest' : 'guests'}`);
      if (earned > 0) parts.push(`earned +${earned} 🪙`);
      catchupText.textContent = `Welcome back! While you were away, your cafe ${parts.join(' and ')}.`;
      catchupBanner.classList.remove('hidden');
    }
  }
}

function save() {
  try {
    meta.savedAt = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
    localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {}
}
setInterval(save, 5000);
addEventListener('pagehide', save);

// HiDPI Canvas scaling
function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (cv.width !== W * dpr || cv.height !== H * dpr) {
    cv.width = W * dpr;
    cv.height = H * dpr;
  }
  const sx = cv.width / view.w;
  const sy = cv.height / view.h;
  ctx.setTransform(sx, 0, 0, sy, -view.x * sx, -view.y * sy);
}
resizeCanvas();
addEventListener('resize', resizeCanvas);

function getCatVisual(c) {
  let v = catVisuals.get(c.id);
  if (!v) {
    v = { facing: 1, squish: 0, showRing: 0, lastX: c.x };
    catVisuals.set(c.id, v);
  }
  return v;
}

function popCoins() {
  pillCoins.classList.remove('coin-pop');
  void pillCoins.offsetWidth;
  pillCoins.classList.add('coin-pop');
}

function addTapRipple(x, y, color = '#c96d4b') {
  addFx(fx, 'ripple', x, y, { color });
}

function addUiFx(x, y, text, color = '#5c915b', big = false) {
  addFx(fx, 'text', x, y, { text, color, big });
}

function launchDrink(tableIdx, itemId, fromBarista, waiter = null) {
  const [tx, ty] = TABLE_SPOTS[tableIdx];
  const sx = waiter ? waiter.x : fromBarista ? 112 : 96;
  const sy = waiter ? waiter.y - 14 : 52;
  if (fromBarista && !waiter) baristaWave = 0.7;
  addFx(fx, 'drink', tx, ty - 4, { sx, sy, item: itemId });
}

// Onboarding helper
function updateOnboarding() {
  if (meta.didServe && meta.didPet) {
    onboardingToast.classList.add('hidden');
    return;
  }
  if (s.served >= 3 && s.cats.some(c => c.affection > 0)) {
    meta.didServe = true;
    meta.didPet = true;
    onboardingToast.classList.add('hidden');
    return;
  }
  onboardingToast.classList.remove('hidden');
  if (!meta.didServe && !meta.didPet) {
    onboardingText.textContent = 'Tap an order bubble to serve · Pet cats for bonus tips!';
  } else if (meta.didServe && !meta.didPet) {
    onboardingText.textContent = 'Nice serve! Pet a cat near a table to boost tips.';
  } else {
    onboardingText.textContent = 'Happy cat! Now tap a waiting order bubble to serve.';
  }
}
updateOnboarding();

// Audio & Pause & Reset controls
function syncSoundUI() {
  const on = isSoundEnabled();
  iconSound.textContent = on ? '🔊' : '🔇';
  btnSound.setAttribute('aria-pressed', String(on));
  btnSound.title = on ? 'Mute cozy audio (M)' : 'Enable cozy audio (M)';
}
syncSoundUI();

btnSound.addEventListener('click', () => {
  toggleSound();
  syncSoundUI();
});

function setPaused(next) {
  paused = next;
  iconPause.textContent = paused ? '▶' : '⏸';
  btnPause.setAttribute('aria-pressed', String(paused));
  btnPause.setAttribute('aria-label', paused ? 'Resume game' : 'Pause game');
  pauseOverlay.classList.toggle('hidden', !paused);
}
btnPause.addEventListener('click', () => setPaused(!paused));

// Home screen: the game waits here until the player presses Play
// The version is the ?v= number this script was loaded with, so it never drifts from index.html
document.getElementById('home-version').textContent = `Version ${new URL(import.meta.url).searchParams.get('v') || 'dev'}`;

function showHome() {
  setPaused(false);
  paused = true;
  btnPlay.textContent = s.served > 0 || s.coins > 20 ? 'Continue' : 'Play';
  document.getElementById('home-stats').textContent = s.served > 0
    ? `${s.served} served · ${s.cats.length} ${s.cats.length === 1 ? 'cat' : 'cats'} · ${Math.floor(s.coins)} coins`
    : 'Your cozy corner is waiting.';
  homeScreen.classList.remove('hidden');
  btnPlay.focus();
}
function hideHome() {
  homeScreen.classList.add('hidden');
  setPaused(false);
}
btnPlay.addEventListener('click', hideHome);
btnHomeNew.addEventListener('click', openResetModal);
btnHome.addEventListener('click', showHome);

btnResume.addEventListener('click', () => setPaused(false));

btnDismissCatchup.addEventListener('click', () => {
  catchupBanner.classList.add('hidden');
});

function openResetModal() {
  resetModal.classList.remove('hidden');
  btnCancelReset.focus();
}
function closeResetModal() {
  resetModal.classList.add('hidden');
}
btnReset.addEventListener('click', openResetModal);
btnCancelReset.addEventListener('click', closeResetModal);
resetModal.addEventListener('click', e => {
  if (e.target === resetModal) closeResetModal();
});
btnConfirmReset.addEventListener('click', () => {
  s = newGame(Date.now() % 100000 || 1);
  meta = { savedAt: Date.now(), didServe: false, didPet: false };
  catVisuals.clear();
  fx.length = 0;
  baristaWave = 0;
  catchupBanner.classList.add('hidden');
  setPaused(false);
  setDrawerOpen(false, 'upgrades');
  panelSig = '';
  save();
  updateOnboarding();
  updateHUD();
  buildPanel();
  closeResetModal();
  hideHome();
});

// Pointer interaction on Canvas
function toGame(e) {
  const r = cv.getBoundingClientRect();
  return [view.x + (e.clientX - r.left) * view.w / r.width, view.y + (e.clientY - r.top) * view.h / r.height];
}

function findTarget(x, y) {
  for (const c of s.customers) {
    const [tx, ty] = TABLE_SPOTS[c.table];
    if (c.state === 'waiting' && Math.abs(x - tx) < 38 && y > ty - 94 && y < ty + 14) {
      return { type: 'customer', entity: c };
    }
  }
  let best = null;
  let bd = 34;
  for (const c of s.cats) {
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < bd) {
      bd = d;
      best = c;
    }
  }
  if (best) return { type: 'cat', entity: best };
  return null;
}

function handleServe(customer) {
  if (!customer || customer.state !== 'waiting') return false;
  if (!serve(s, customer.id)) return false;
  const [tx, ty] = TABLE_SPOTS[customer.table];
  addTapRipple(tx, ty - 70, '#c96d4b');
  launchDrink(customer.table, customer.item, false);
  playServe();
  if (!meta.didServe) {
    meta.didServe = true;
    updateOnboarding();
  }
  return true;
}

function handlePet(catObj) {
  if (!catObj) return false;
  const beforeCoins = s.coins;
  if (!pet(s, catObj.id)) return false;
  const v = getCatVisual(catObj);
  v.squish = 1;
  v.showRing = 2.0;
  addTapRipple(catObj.x, catObj.y, '#e05a7a');
  addFx(fx, 'hearts', catObj.x, catObj.y);
  if (s.coins > beforeCoins) {
    popCoins();
    playCoin();
  } else {
    playPet();
  }
  if (!meta.didPet) {
    meta.didPet = true;
    updateOnboarding();
  }
  panelSig = '';
  return true;
}

cv.addEventListener('pointermove', e => {
  if (paused) {
    hoverTarget = null;
    cv.style.cursor = 'default';
    return;
  }
  const [x, y] = toGame(e);
  hoverTarget = findTarget(x, y);
  cv.style.cursor = hoverTarget ? 'pointer' : 'default';
});

cv.addEventListener('pointerleave', () => {
  hoverTarget = null;
  cv.style.cursor = 'default';
});

cv.addEventListener('pointerdown', e => {
  if (paused) return;
  if (drawerOpen) setDrawerOpen(false);
  const [x, y] = toGame(e);
  const hit = findTarget(x, y);
  if (!hit) return;
  if (hit.type === 'customer') handleServe(hit.entity);
  else if (hit.type === 'cat') handlePet(hit.entity);
  render();
  updateHUD();
  buildPanel();
});

// Keyboard shortcuts: 1-8 serve table, Space pause, M audio, Escape close/resume
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape') {
    if (!resetModal.classList.contains('hidden')) {
      closeResetModal();
      return;
    }
    if (drawerOpen) {
      setDrawerOpen(false);
      return;
    }
    if (!homeScreen.classList.contains('hidden')) return;
    if (paused) {
      setPaused(false);
      return;
    }
  }
  if (!resetModal.classList.contains('hidden')) return;

  if (e.code === 'Space' && document.activeElement?.tagName !== 'BUTTON') {
    e.preventDefault();
    setPaused(!paused);
    return;
  }
  if (e.key === 'm' || e.key === 'M') {
    toggleSound();
    syncSoundUI();
    return;
  }
  if (!paused && e.key >= '1' && e.key <= '8') {
    const idx = Number(e.key) - 1;
    if (idx < tableCount(s)) {
      const cust = s.customers.find(c => c.table === idx && c.state === 'waiting');
      if (cust) {
        handleServe(cust);
        render();
      }
    }
  }
});

// ============================================================================
// CUSTOM ILLUSTRATED DRINKS & CHARACTERS
// ============================================================================
// Watercolor top-to-bottom wash gradient helpers
function drawRoom(ui) {
  drawCachedRoom(ctx, s.up, s.menu);
  drawRoomAtmosphere(ctx, s.up, ui);
  const level = s.up.barista || 0;
  if (level > 0) drawBarista(ctx, Math.min(1, s.baristaClock / (7 - level)), baristaWave, level, ui);

  // Faint dashed placeholders where the next tables will go
  ctx.save();
  ctx.strokeStyle = 'rgba(145, 102, 68, 0.28)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([4, 4]);
  for (let i = tableCount(s); i < TABLE_SPOTS.length; i++) {
    ctx.beginPath();
    ctx.ellipse(TABLE_SPOTS[i][0], TABLE_SPOTS[i][1] + 8, 30, 16, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Optional Blueprint preview when hovering "More tables"
  const count = tableCount(s);
  if (previewNextTable && count < TABLE_SPOTS.length) {
    const [nx, ny] = TABLE_SPOTS[count];
    ctx.strokeStyle = 'rgba(201, 109, 75, 0.75)';
    ctx.fillStyle = 'rgba(201, 109, 75, 0.14)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.ellipse(nx, ny, 34, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#a64d2e';
    ctx.font = 'bold 10px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('New Table', nx, ny);
  }
}

function drawTipAuras(ui) {
  let maxPct = 0;
  const boostingCats = new Set();

  for (const c of s.customers) {
    const [tx, ty] = TABLE_SPOTS[c.table];
    const bonus = catBonus(s, c.table);
    if (bonus <= 0) continue;
    const pct = Math.round(bonus * 50);
    if (pct > maxPct) maxPct = pct;

    const pulse = 0.84 + Math.sin(ui.time * 4 + c.id) * 0.16;
    ctx.strokeStyle = `rgba(217, 149, 42, ${0.46 * pulse})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.ellipse(tx, ty + 2, 46, 27, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    for (const cat of s.cats) {
      const dist = Math.hypot(cat.x - tx, cat.y - ty);
      if (dist < PET_REACH + 10 && cat.mood > 10) {
        boostingCats.add(cat.id);
        drawPawTrail(ctx, cat.x, cat.y, tx, ty, ui);
      }
    }
  }
  tipReadout.classList.toggle('is-idle', maxPct === 0);
  tipReadout.textContent = maxPct > 0 ? `Tip +${maxPct}%` : 'Tip +0%';
  return boostingCats;
}

function visualFor(cat, boosting) {
  const v = getCatVisual(cat);
  return { facing: v.facing, squish: v.squish, petted: v.showRing, boosting };
}

// progress ring, steam and drink of a guest who is eating
function drawEating(x, y, c, ui) {
  const ty = y - 10;
  ctx.lineCap = 'round';
  if (c.state === 'eating') {
    const prog = 1 - Math.max(0, c.eat) / EAT_TIME;
    ctx.strokeStyle = 'rgba(138, 89, 60, 0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, ty - 1, 14.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#7ba16b';
    ctx.beginPath();
    ctx.arc(x, ty - 1, 14.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
    ctx.stroke();

    // Dual rising steam wisps on served hot drinks (coffee, tea, latte)
    if (c.item === 'coffee' || c.item === 'tea' || c.item === 'latte') {
      for (let w = 0; w < 2; w++) {
        const steamY = (ui.time * 12 + c.id * 5 + w * 5.2) % 11;
        const alpha = 0.56 * (1 - steamY / 11);
        const sx = x + (w === 0 ? -3.5 : 3.2);
        const sway = Math.sin(ui.time * 3 + c.id + w * 2.2) * 1.8;
        ctx.strokeStyle = `rgba(255, 253, 248, ${alpha})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(sx, ty - 8 - steamY);
        ctx.quadraticCurveTo(sx + sway + 1.5, ty - 12.5 - steamY, sx - sway * 0.5, ty - 17 - steamY);
        ctx.stroke();
      }
    }

    drawDrinkIcon(ctx, c.item, x, ty - 1, 0.9);
  }
}

function guestOf(c) {
  return {
    id: c.id,
    state: c.state,
    f: c.state === 'waiting' ? c.patience / patienceMax(s, c) : 1,
    charmed: catBonus(s, c.table) > 0.25,
    item: c.item,
    reach: null,
  };
}

function drawSeat(i, c, ui) {
  const [x, y] = TABLE_SPOTS[i];
  const hovered = !!c && !!hoverTarget && hoverTarget.type === 'customer' && hoverTarget.entity === c;
  const seated = !!c && seatState(actors, c.id).seated;
  const guest = seated ? guestOf(c) : null;
  drawChair(ctx, x, y, s.up.chairs, ui);
  if (guest) drawGuestBack(ctx, x, y - 4, guest, ui);
  drawTable(ctx, i, x, y, !!c, { ...ui, hovered });
  if (guest) {
    drawGuestFront(ctx, x, y - 4, guest, ui);
    if (c.state === 'eating') drawEating(x, y, c, ui);
  }
}

// table number, then the order bubble or tip badge
function drawOrderOverlay(i, c, ui) {
  if (!c) return;
  const [x, y] = TABLE_SPOTS[i];
  ctx.fillStyle = 'rgba(255, 246, 227, 0.92)';
  ctx.strokeStyle = 'rgba(74, 53, 42, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x - 8, y + 19, 16, 12, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 10px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(i + 1), x, y + 25.5);

  if (c.state === 'waiting') {
    const hovered = !!hoverTarget && hoverTarget.type === 'customer' && hoverTarget.entity === c;
    const order = { id: c.id, item: c.item, f: c.patience / patienceMax(s, c), pop: 1 };
    drawOrderBubble(ctx, x, y, order, { ...ui, hovered });
  } else if (c.state === 'eating') {
    const bonus = catBonus(s, c.table);
    if (bonus > 0) drawTipBadge(ctx, x, y, Math.round(bonus * 50), ui);
  }
}

function render() {
  const ui = { time: s.time, reduced: reducedMotion.matches, hovered: false };
  drawRoom(ui);
  const boostingCats = drawTipAuras(ui);
  const catHovered = cat => !!hoverTarget && hoverTarget.type === 'cat' && hoverTarget.entity === cat;

  // True Y-sorted depth pass across tables/guests, cats, server and walkers
  const count = tableCount(s);
  const drawables = [];
  for (let i = 0; i < count; i++) {
    const cust = s.customers.find(c => c.table === i);
    drawables.push({ y: TABLE_SPOTS[i][1], fn: () => drawSeat(i, cust, ui) });
  }
  for (const cat of s.cats) {
    drawables.push({ y: cat.y, fn: () => drawCat(ctx, cat, visualFor(cat, boostingCats.has(cat.id)), { ...ui, hovered: catHovered(cat) }) });
  }
  if (s.up.server > 0 && s.waiter) drawables.push({ y: s.waiter.y, fn: () => drawServer(ctx, s.waiter, null, ui) });
  for (const g of ghostList(actors)) {
    drawables.push({
      y: g.y,
      fn: () => {
        ctx.save();
        ctx.globalAlpha = g.alpha;
        drawGuestWalking(ctx, g.x, g.y, g.guest, g.dir, g.mood, ui);
        ctx.restore();
      },
    });
  }
  drawables.sort((a, b) => a.y - b.y).forEach(d => d.fn());

  // Subtle ~3.2% watercolor paper grain across the painted scene (before crisp UI overlays)
  drawPaperGrain(ctx, W, H);

  // Order bubbles, tip badges, and cat labels always render crisp above furniture & paper grain
  for (const cat of s.cats) drawCatOverlay(ctx, cat, visualFor(cat, false), { ...ui, hovered: catHovered(cat) });
  for (let i = 0; i < count; i++) {
    drawOrderOverlay(i, s.customers.find(c => c.table === i), ui);
  }

  drawFx(ctx, fx, ui);

  // Simulation floating FX (hearts, payouts, lost guest)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of s.fx) {
    const alpha = Math.max(0, 1 - f.age / 1.2);
    const isCoin = f.text.startsWith('+');
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = isCoin ? 'bold 14px system-ui' : '17px sans-serif';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 250, 242, 0.9)';
    ctx.strokeText(f.text, f.x, f.y - f.age * 30);
    ctx.fillStyle = isCoin ? '#8a5607' : '#d0407a';
    ctx.fillText(f.text, f.x, f.y - f.age * 30);
    ctx.restore();
  }

}

// ============================================================================
// HUD & 3-TAB CAFE MANAGEMENT DRAWER
// ============================================================================
function updateHUD() {
  statCoins.textContent = String(s.coins);
  statRep.textContent = String(s.rep);
  statCats.textContent = `${s.cats.length}/${MAX_CATS}`;
  document.getElementById('pill-cats').dataset.tip = s.cats.length >= MAX_CATS
    ? 'All 8 cats adopted. Happy cats near a table raise its tips.'
    : `Cats adopted: ${s.cats.length} of ${MAX_CATS}. Happy cats near a table raise its tips. Next cat costs 🪙 ${adoptCost(s)}.`;
  statServed.textContent = String(s.served);

  let rank = 'Cozy Corner';
  if (s.rep >= 60) rank = 'Legendary Cat Haven';
  else if (s.rep >= 30) rank = 'Cat Haven';
  else if (s.rep >= 12) rank = 'Neighborhood Gem';
  cafeRank.textContent = rank;
}

function updateTabBadges() {
  let upAvail = 0;
  for (const [k, u] of Object.entries(UPGRADES)) {
    if (s.up[k] < u.max && s.coins >= u.cost(s.up[k])) upAvail++;
  }
  let menuAvail = 0;
  for (const m of MENU) {
    if (!s.menu.includes(m.id) && s.coins >= m.cost) menuAvail++;
  }
  const canAdopt = s.cats.length < MAX_CATS && s.coins >= adoptCost(s);

  badgeUpgrades.textContent = String(upAvail);
  badgeUpgrades.classList.toggle('hidden', upAvail === 0);

  badgeMenu.textContent = String(menuAvail);
  badgeMenu.classList.toggle('hidden', menuAvail === 0);

  badgeCats.classList.toggle('hidden', !canAdopt);
  document.querySelector('.shop-dock').classList.toggle('has-affordable', upAvail + menuAvail > 0 || canAdopt);
}

const DRAWER_TITLES = {
  upgrades: 'Upgrades',
  menu: 'Menu',
  cats: 'Cats',
};

function setDrawerOpen(open, tabName = activeTab) {
  drawerOpen = open;
  activeTab = tabName;
  shopDrawer.classList.toggle('is-collapsed', !drawerOpen);
  drawerTitle.textContent = DRAWER_TITLES[activeTab] || 'Upgrades';
  drawerTabs.forEach(t => {
    const active = drawerOpen && t.dataset.tab === activeTab;
    t.classList.toggle('is-active', active);
    t.setAttribute('aria-selected', String(active));
    t.setAttribute('aria-expanded', String(active));
  });
  panel.setAttribute('aria-labelledby', `tab-${activeTab}`);
  previewNextTable = false;
  panelSig = '';
  if (drawerOpen) buildPanel();
}

drawerTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.tab;
    if (drawerOpen && activeTab === target) {
      setDrawerOpen(false);
    } else {
      setDrawerOpen(true, target);
    }
  });
});

btnCloseDrawer.addEventListener('click', () => setDrawerOpen(false));

function buildPanel() {
  updateTabBadges();
  if (!drawerOpen) return;

  const rosterBucket = activeTab === 'cats' ? Math.floor(s.time * 2) : -1;
  const sig = JSON.stringify([activeTab, s.coins, s.up, s.menu, s.cats.length, rosterBucket]);
  if (sig === panelSig) return;
  panelSig = sig;

  let html = '';

  if (activeTab === 'upgrades') {
    // cheapest unmaxed upgrade is the suggested next buy
    let recKey = null;
    for (const [k, u] of Object.entries(UPGRADES)) {
      if (s.up[k] < u.max && (recKey === null || u.cost(s.up[k]) < UPGRADES[recKey].cost(s.up[recKey]))) recKey = k;
    }
    for (const [k, u] of Object.entries(UPGRADES)) {
      const n = s.up[k];
      const maxed = n >= u.max;
      const cost = maxed ? 0 : u.cost(n);
      const ok = !maxed && s.coins >= cost;
      const um = UPGRADE_META[k];
      let pips = '';
      for (let i = 0; i < u.max; i++) {
        pips += `<span class="pip${i < n ? ' is-filled' : ''}"></span>`;
      }
      html += `
        <div class="shop-card${ok ? ' is-affordable' : ''}" data-card-up="${k}">
          <div class="card-row">
            <div class="card-main">
              <div class="card-icon" aria-hidden="true">${um.icon}</div>
              <div class="card-text">
                <div class="card-title">${u.name} <span class="lv-tag">Lv ${n}/${u.max}</span>${k === recKey ? ' <span class="rec-tag">Best next buy</span>' : ''}</div>
                <div class="card-desc">${maxed ? 'Fully upgraded!' : um.delta(n)}</div>
              </div>
            </div>
            <button type="button" class="buy-btn${maxed ? ' is-max' : ''}" data-id="up:${k}" ${ok ? '' : 'disabled'}>
              ${maxed ? 'Max' : `🪙 ${cost}${ok ? '' : `<small class="need">need ${cost - s.coins} more</small>`}`}
            </button>
          </div>
          <div class="pip-bar" aria-label="Level ${n} of ${u.max}">${pips}</div>
        </div>
      `;
    }
  } else if (activeTab === 'menu') {
    const extraPrice = (s.up.espresso || 0) * 2;
    const owned = MENU.filter(x => s.menu.includes(x.id));
    const avgNow = owned.reduce((a, x) => a + x.price + extraPrice, 0) / Math.max(1, owned.length);
    for (const m of MENU) {
      const unlocked = s.menu.includes(m.id);
      const ok = !unlocked && s.coins >= m.cost;
      const gain = ((avgNow * owned.length + m.price + extraPrice) / (owned.length + 1)) - avgNow;
      const gainTag = !unlocked && gain > 0.05 ? ` <span class="gain-tag">+${gain.toFixed(1)}/order</span>` : '';
      html += `
        <div class="shop-card${unlocked ? ' is-unlocked' : ok ? ' is-affordable' : ''}">
          <div class="card-row">
            <div class="card-main">
              <div class="card-icon" aria-hidden="true">${m.icon}</div>
              <div class="card-text">
                <div class="card-title">${m.name}</div>
                <div class="card-desc">Sells for 🪙 ${m.price + extraPrice} + tips${gainTag}</div>
              </div>
            </div>
            ${unlocked
              ? '<span class="unlocked-pill">✓ On Menu</span>'
              : `<button type="button" class="buy-btn" data-id="menu:${m.id}" ${ok ? '' : 'disabled'}>🪙 ${m.cost}${ok ? '' : `<small class="need">need ${m.cost - s.coins} more</small>`}</button>`
            }
          </div>
        </div>
      `;
    }
  } else if (activeTab === 'cats') {
    const full = s.cats.length >= MAX_CATS;
    const cost = adoptCost(s);
    const ok = !full && s.coins >= cost;
    const nextName = full ? '' : CAT_NAMES[s.cats.length];
    const nextBreed = full ? null : CAT_BREEDS[s.cats.length % CAT_BREEDS.length];
    const petCoinBonus = 3 + (s.up.treats || 0);
    html += `
      <div class="shop-card is-adopt${ok ? ' is-affordable' : ''}">
        <div class="card-row">
          <div class="card-main">
            <div class="card-icon" aria-hidden="true">🐾</div>
            <div class="card-text">
              <div class="card-title">${full ? `Full House (${MAX_CATS}/${MAX_CATS})!` : `Adopt ${nextName}`}</div>
              <div class="card-desc">${full ? 'All cafe cats adopted' : `${nextBreed.label} · boosts nearby tips`}</div>
            </div>
          </div>
          <button type="button" class="buy-btn${full ? ' is-max' : ''}" data-id="adopt" ${ok ? '' : 'disabled'}>
            ${full ? 'Max' : `🪙 ${cost}${ok ? '' : `<small class="need">need ${cost - s.coins} more</small>`}`}
          </button>
        </div>
      </div>
      <div class="roster-heading">Your Cats (${s.cats.length}/${MAX_CATS}) · 10 ♥ = +${petCoinBonus} 🪙</div>
    `;

    for (const c of s.cats) {
      const b = getBreed(c);
      const moodPct = Math.round(c.mood);
      const affRem = c.affection % 10;
      const moodCol = moodPct > 65 ? '#5c915b' : moodPct > 30 ? '#d9952a' : '#d14d3a';
      html += `
        <div class="cat-row">
          <span class="cat-swatch" style="background:${b.body};border-color:${b.accent};color:${b.pattern === 'tuxedo' ? '#fff' : '#3c261b'}" aria-hidden="true">🐱</span>
          <div class="cat-info">
            <div class="cat-head">
              <span class="cat-name">${c.name}</span>
              <span class="cat-aff">${affRem}/10 ♥</span>
            </div>
            <div class="mood-track" title="Mood ${moodPct}%">
              <div class="mood-fill" style="width:${moodPct}%;background:${moodCol}"></div>
            </div>
          </div>
          <button type="button" class="pet-btn" data-id="pet:${c.id}">Pet ♥</button>
        </div>
      `;
    }
  }

  panel.innerHTML = html;
}

panel.addEventListener('pointerover', e => {
  const card = e.target.closest('[data-card-up="tables"]');
  previewNextTable = Boolean(card && tableCount(s) < TABLE_SPOTS.length);
});

panel.addEventListener('pointerleave', () => {
  previewNextTable = false;
});

panel.addEventListener('click', e => {
  const b = e.target.closest('button[data-id]');
  if (!b || b.disabled) return;
  const [kind, arg] = b.dataset.id.split(':');

  if (kind === 'adopt') {
    const nextName = CAT_NAMES[s.cats.length] || 'New Cat';
    if (adopt(s)) {
      playBuy();
      addUiFx(320, 320, `Welcome ${nextName}! 🐾`, '#c96d4b', true);
    }
  } else if (kind === 'up') {
    if (buy(s, arg)) {
      playBuy();
      const um = UPGRADE_META[arg];
      addUiFx(320, 120, `${um.icon} ${UPGRADES[arg].name} Lv.${s.up[arg]}!`, '#366435', true);
      if (arg === 'tables') previewNextTable = false;
    }
  } else if (kind === 'menu') {
    if (buyMenu(s, arg)) {
      playBuy();
      const m = MENU.find(x => x.id === arg);
      if (m) addUiFx(320, 120, `${m.icon} ${m.name} unlocked!`, '#366435', true);
    }
  } else if (kind === 'pet') {
    const catObj = s.cats.find(c => c.id === Number(arg));
    if (catObj) handlePet(catObj);
  }

  panelSig = '';
  updateHUD();
  buildPanel();
  save();
});

// ============================================================================
// MAIN LOOP
// ============================================================================
updateHUD();
setDrawerOpen(false, 'upgrades');
buildPanel();

let last = performance.now();
showHome();

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;

  if (!paused) {
    const prevWaiting = new Map();
    for (const c of s.customers) {
      if (c.state === 'waiting') prevWaiting.set(c.id, c);
    }
    const prevServed = s.served;
    const prevLost = s.lost;

    tick(s, dt);

    for (const c of s.customers) {
      if (c.state === 'eating' && prevWaiting.has(c.id)) {
        launchDrink(c.table, c.item, true, c.by === 'waiter' ? s.waiter : null);
        playServe();
      }
    }
    if (s.served > prevServed) {
      popCoins();
      playCoin();
    }
    if (s.lost > prevLost) {
      playLeave();
    }

    baristaWave = Math.max(0, baristaWave - dt);

    for (const c of s.cats) {
      const v = getCatVisual(c);
      const dx = c.x - v.lastX;
      if (Math.abs(dx) > 0.15) v.facing = dx >= 0 ? 1 : -1;
      v.lastX = c.x;
      v.squish = Math.max(0, v.squish - dt * 3.5);
      v.showRing = Math.max(0, v.showRing - dt);
    }
    updateFx(fx, dt);

    updateHUD();
    const nextRosterBucket = Math.floor(s.time * 2);
    if (activeTab === 'cats' && nextRosterBucket !== rosterTickBucket) {
      rosterTickBucket = nextRosterBucket;
    }
    buildPanel();
  }

  syncActors(actors, s.customers, paused ? 0 : dt, reducedMotion.matches);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
