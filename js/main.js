import {
  W, H, MENU, CAT_NAMES, TABLE_SPOTS, UPGRADES, EAT_TIME, PET_REACH, MAX_CATS,
  newGame, tick, serve, pet, adopt, adoptCost, buy, buyMenu, tableCount, patienceMax, catBonus,
} from './sim.js';
import {
  isSoundEnabled, toggleSound, playServe, playPet, playCoin, playBuy, playLeave,
} from './audio.js';
import { INK, drawCachedRoom, drawRoomAtmosphere } from './art.js';

const SAVE_KEY = 'cat-cafe-save-1';
const META_KEY = 'cat-cafe-meta-1';

// Visual coat & accessory definitions mapped 1:1 to CAT_NAMES in sim.js
const CAT_BREEDS = [
  { body: '#f7ebd9', accent: '#d98a54', ear: '#e8b496', collar: '#c96d4b', pattern: 'calico', label: 'Cream Calico' },
  { body: '#e69d55', accent: '#b86c2c', ear: '#f2c191', collar: '#5c915b', pattern: 'tabby', label: 'Ginger Tabby' },
  { body: '#e8c48b', accent: '#8f5d38', ear: '#f5dec0', collar: '#5b7699', pattern: 'spot', label: 'Caramel Spot' },
  { body: '#f0e4d4', accent: '#5e493d', ear: '#5e493d', collar: '#d96b78', pattern: 'siamese', label: 'Siamese Point' },
  { body: '#fffaf4', accent: '#e5d4c2', ear: '#f3c1c1', collar: '#d9952a', pattern: 'solid', label: 'Snow White' },
  { body: '#3e3836', accent: '#f7f3ee', ear: '#6b5e5a', collar: '#e05a7a', pattern: 'tuxedo', label: 'Tuxedo' },
  { body: '#cf7d44', accent: '#8c4820', ear: '#eab088', collar: '#4e8a87', pattern: 'tabby', label: 'Cinnamon Tabby' },
  { body: '#7c8a96', accent: '#5a6670', ear: '#a6b3be', collar: '#c98f6b', pattern: 'solid', label: 'Russian Blue' },
];

const GUEST_PALETTES = [
  { hair: '#4a3122', shirt: '#5b8a72', skin: '#f2c6a0', style: 'bob', accessory: 'glasses' },
  { hair: '#2b2421', shirt: '#c96d4b', skin: '#e6b18a', style: 'crop', accessory: 'beanie' },
  { hair: '#b86f38', shirt: '#5b7699', skin: '#f7d4b6', style: 'bun', accessory: 'none' },
  { hair: '#8f8782', shirt: '#8f6b99', skin: '#ebc09b', style: 'puff', accessory: 'scarf' },
  { hair: '#593d2b', shirt: '#d49a42', skin: '#c68d63', style: 'part', accessory: 'glasses' },
];

const UPGRADE_META = {
  tables: { icon: '🪑', delta: n => `${4 + n} → ${5 + n} tables` },
  chairs: { icon: '🛋️', delta: n => `${22 + n * 5}s → ${27 + n * 5}s patience` },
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
let hoverTarget = null;
let previewNextTable = false;
let panelSig = '';
let rosterTickBucket = -1;
let baristaWave = 0;
const catVisuals = new Map();
const flyingDrinks = [];
const tapRipples = [];
const uiFx = [];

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
s.up = { tables: 0, chairs: 0, barista: 0, toys: 0, decor: 0, treats: 0, espresso: 0, ...s.up };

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
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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

function getBreed(c) {
  const idx = CAT_NAMES.indexOf(c.name);
  return CAT_BREEDS[idx >= 0 ? idx % CAT_BREEDS.length : c.id % CAT_BREEDS.length];
}

function popCoins() {
  pillCoins.classList.remove('coin-pop');
  void pillCoins.offsetWidth;
  pillCoins.classList.add('coin-pop');
}

function addTapRipple(x, y, color = '#c96d4b') {
  tapRipples.push({ x, y, color, age: 0, dur: 0.42 });
}

function addUiFx(x, y, text, color = '#5c915b', big = false) {
  uiFx.push({ x, y, text, color, big, age: 0 });
}

function launchDrink(tableIdx, itemId, fromBarista) {
  const [tx, ty] = TABLE_SPOTS[tableIdx];
  const sx = fromBarista ? 112 : 96;
  const sy = 52;
  if (fromBarista) baristaWave = 0.7;
  flyingDrinks.push({
    sx,
    sy,
    tx,
    ty: ty - 4,
    item: itemId,
    t: 0,
    dur: 0.34,
  });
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
  flyingDrinks.length = 0;
  tapRipples.length = 0;
  uiFx.length = 0;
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
});

// Pointer interaction on Canvas
function toGame(e) {
  const r = cv.getBoundingClientRect();
  return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height];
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
function drawDrinkIcon(itemId, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (itemId === 'coffee') {
    // Saucer
    ctx.fillStyle = '#e8dfd3';
    ctx.beginPath();
    ctx.ellipse(0, 6, 10, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Handle
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(6.5, 0, 3.2, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    // Cup body
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#8a593c';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-7, -5, 14, 10, [2, 2, 6, 6]);
    ctx.fill();
    ctx.stroke();
    // Rich espresso crema top
    ctx.fillStyle = '#6f4228';
    ctx.beginPath();
    ctx.ellipse(0, -4.5, 6, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (itemId === 'tea') {
    // Matcha ceramic cup
    ctx.fillStyle = '#f5efe4';
    ctx.strokeStyle = '#6c8762';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-7.5, -5, 15, 11, [2, 2, 7, 7]);
    ctx.fill();
    ctx.stroke();
    // Matcha green tea + foam swirl
    ctx.fillStyle = '#6aa35b';
    ctx.beginPath();
    ctx.ellipse(0, -4.2, 6.2, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d9eed1';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, -4.2, 2.6, 0.2, Math.PI * 1.5);
    ctx.stroke();
  } else if (itemId === 'cake') {
    // Plate
    ctx.fillStyle = '#fff5f7';
    ctx.beginPath();
    ctx.ellipse(0, 6.5, 10.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Sponge wedge
    ctx.fillStyle = '#f5cfa0';
    ctx.beginPath();
    ctx.moveTo(-8, 5);
    ctx.lineTo(8, 5);
    ctx.lineTo(8, -2);
    ctx.lineTo(-8, 1);
    ctx.closePath();
    ctx.fill();
    // Cream middle layer
    ctx.fillStyle = '#fff9f2';
    ctx.fillRect(-7.5, 1.5, 15, 2);
    // Pink strawberry frosting top
    ctx.fillStyle = '#f29aa8';
    ctx.beginPath();
    ctx.moveTo(-8, 1);
    ctx.lineTo(8, -2);
    ctx.lineTo(5, -5.5);
    ctx.lineTo(-8, -1.5);
    ctx.closePath();
    ctx.fill();
    // Strawberry on top
    ctx.fillStyle = '#d9485b';
    ctx.beginPath();
    ctx.arc(2.5, -5.5, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5c915b';
    ctx.fillRect(1.5, -8.5, 2, 1.5);
  } else if (itemId === 'latte') {
    // Cozy blush mug
    ctx.strokeStyle = '#f2b8a2';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(7, 0, 3.2, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.fillStyle = '#f9d8c8';
    ctx.strokeStyle = '#9c5f46';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-7.5, -5, 15, 11.5, [2, 2, 6, 6]);
    ctx.fill();
    ctx.stroke();
    // Milk foam + cute cat-ear latte art!
    ctx.fillStyle = '#fffaf4';
    ctx.beginPath();
    ctx.ellipse(0, -4.5, 6.2, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a593c';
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
    ctx.strokeStyle = '#c96d4b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(1.5, -4);
    ctx.lineTo(4.5, -11);
    ctx.stroke();
    // Cup
    ctx.fillStyle = '#f5dec0';
    ctx.strokeStyle = '#8a593c';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.lineTo(6, -4);
    ctx.lineTo(4.5, 8);
    ctx.lineTo(-4.5, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Brown sugar swirl & tapioca pearls
    ctx.fillStyle = '#4a3122';
    for (const [px, py] of [[-2.5, 5.5], [0, 6], [2.5, 5.5], [-1.2, 3.8], [1.5, 3.8]]) {
      ctx.beginPath();
      ctx.arc(px, py, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fffaf4';
    ctx.beginPath();
    ctx.ellipse(0, -4, 6, 2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (itemId === 'parfait') {
    // Parfait glass base
    ctx.fillStyle = '#e8f4f8';
    ctx.strokeStyle = '#9db5c0';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-6.5, -3);
    ctx.lineTo(6.5, -3);
    ctx.lineTo(3.5, 6);
    ctx.lineTo(-3.5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-1.5, 6, 3, 2.5);
    ctx.fillRect(-4.5, 8.2, 9, 1.5);
    // Berry layer + whipped cream + strawberry
    ctx.fillStyle = '#f29aa8';
    ctx.fillRect(-4.5, 0, 9, 3);
    ctx.fillStyle = '#fffaf4';
    ctx.beginPath();
    ctx.arc(0, -4, 5, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#d9485b';
    ctx.beginPath();
    ctx.arc(0, -7.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawRoom() {
  drawCachedRoom(ctx, W, H, s.up);
  drawRoomAtmosphere(ctx, s.time, s.up, s.baristaClock, baristaWave, drawDrinkIcon);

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

function drawTipAuras() {
  let maxPct = 0;
  const boostingCats = new Set();

  for (const c of s.customers) {
    const [tx, ty] = TABLE_SPOTS[c.table];
    const bonus = catBonus(s, c.table);
    if (bonus <= 0) continue;
    const pct = Math.round(bonus * 50);
    if (pct > maxPct) maxPct = pct;

    const pulse = 0.84 + Math.sin(s.time * 4 + c.id) * 0.16;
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
        ctx.strokeStyle = 'rgba(224, 90, 122, 0.36)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(cat.x, cat.y);
        ctx.quadraticCurveTo((cat.x + tx) / 2, (cat.y + ty) / 2 - 14, tx, ty);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }
  tipReadout.textContent = maxPct > 0 ? `Active Tip Boost: +${maxPct}%` : 'Tip boost: +0%';
  return boostingCats;
}

function drawGuestCharacter(x, y, c, isCharmed) {
  const p = GUEST_PALETTES[c.id % GUEST_PALETTES.length];
  const f = c.state === 'waiting' ? Math.max(0, c.patience) / patienceMax(s) : 1;
  const urgent = c.state === 'waiting' && f < 0.25;
  const happy = c.state === 'eating' || isCharmed;

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Back hair for bun/puff styles
  if (p.style === 'bun') {
    ctx.fillStyle = p.hair;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x, y - 47, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (p.style === 'puff') {
    ctx.fillStyle = p.hair;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x - 8, y - 37, 6, 0, Math.PI * 2);
    ctx.arc(x + 8, y - 37, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Torso / shirt with warm ink outline + subtle cel shadow
  ctx.fillStyle = p.shirt;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x - 15, y - 28, 30, 18, 9);
  ctx.fill();
  ctx.stroke();

  // Optional cozy scarf
  if (p.accessory === 'scarf') {
    ctx.fillStyle = '#e07a5f';
    ctx.beginPath();
    ctx.roundRect(x - 10, y - 27, 20, 6, 3);
    ctx.fill();
    ctx.stroke();
  }

  // Head with warm ink outline
  ctx.fillStyle = p.skin;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y - 34, 11.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair front
  ctx.fillStyle = p.hair;
  ctx.beginPath();
  ctx.arc(x, y - 37, 11.2, Math.PI * 0.92, Math.PI * 0.08);
  ctx.fill();
  ctx.stroke();
  if (p.style === 'bob') {
    ctx.fillRect(x - 11.2, y - 37, 3.2, 11);
    ctx.fillRect(x + 8, y - 37, 3.2, 11);
  }

  // Beanie hat
  if (p.accessory === 'beanie') {
    ctx.fillStyle = '#d96b78';
    ctx.beginPath();
    ctx.arc(x, y - 39, 11, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f29aa8';
    ctx.beginPath();
    ctx.roundRect(x - 11.5, y - 41, 23, 4.5, 2);
    ctx.fill();
    ctx.stroke();
  }

  // Reactive Eyes & Mouth
  ctx.strokeStyle = '#3c261b';
  ctx.fillStyle = '#3c261b';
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
    ctx.strokeStyle = '#3c261b';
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
    ctx.arc(x, y - 28.5, 1.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#7ec8e3';
    ctx.beginPath();
    ctx.arc(x + 11, y - 39, 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(x - 4, y - 33, 1.4, 0, Math.PI * 2);
    ctx.arc(x + 4, y - 33, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - 30.5, 2, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  }

  // Round glasses
  if (p.accessory === 'glasses') {
    ctx.strokeStyle = '#6b4f3b';
    ctx.lineWidth = 1.2;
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

function drawTable(i, c) {
  const [x, y] = TABLE_SPOTS[i];
  const hovered = hoverTarget && hoverTarget.type === 'customer' && hoverTarget.entity === c;

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Curved wooden bistro chair behind table
  const chairLv = s.up.chairs;
  const chairCol = chairLv >= 5 ? '#9c4e66' : chairLv >= 3 ? '#c96d4b' : chairLv >= 1 ? '#7d9e7b' : '#b88c66';
  ctx.fillStyle = chairCol;
  ctx.strokeStyle = chairLv >= 5 ? '#e8c170' : INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x - 16, y - 50, 32, 22, chairLv >= 3 ? 10 : 6);
  ctx.fill();
  ctx.stroke();

  // Guest sits behind the table
  if (c) {
    const bonus = catBonus(s, c.table);
    drawGuestCharacter(x, y - 4, c, bonus > 0.25);
  }

  // Grounded contact shadow on horizontal floor
  ctx.fillStyle = 'rgba(74, 49, 34, 0.16)';
  ctx.beginPath();
  ctx.ellipse(x, y + 14.5, 32, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // 3D pedestal base & column
  ctx.fillStyle = '#734a34';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(x, y + 14.5, 12, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(x - 4, y + 5, 8, 10);
  ctx.strokeRect(x - 4, y + 5, 8, 10);

  // Wooden tabletop rim & top with warm ink outline + highlight
  const ty = y - 10;
  ctx.fillStyle = '#8a593c';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(x, ty + 3, 34, 15.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = hovered ? '#d19b74' : '#bc8660';
  ctx.beginPath();
  ctx.ellipse(x, ty, 34, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Subtle wood grain & top-left highlight arc
  ctx.strokeStyle = 'rgba(255, 248, 232, 0.35)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(x - 4, ty - 2, 24, 9.5, 0, Math.PI * 1.05, Math.PI * 1.85);
  ctx.stroke();

  // Cream table doily
  ctx.fillStyle = 'rgba(255, 250, 242, 0.72)';
  ctx.beginPath();
  ctx.ellipse(x, ty, 19, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!c) {
    ctx.fillStyle = 'rgba(120, 91, 73, 0.45)';
    ctx.font = 'bold 9px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), x, ty);
    return;
  }

  if (c.state === 'eating') {
    const prog = 1 - Math.max(0, c.eat) / EAT_TIME;
    ctx.strokeStyle = 'rgba(138, 89, 60, 0.24)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, ty - 1, 14.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#5c915b';
    ctx.beginPath();
    ctx.arc(x, ty - 1, 14.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
    ctx.stroke();

    const steamY = (s.time * 12 + c.id * 5) % 10;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.58 * (1 - steamY / 10)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - 3, ty - 9 - steamY);
    ctx.quadraticCurveTo(x, ty - 13 - steamY, x + 2, ty - 17 - steamY);
    ctx.stroke();

    drawDrinkIcon(c.item, x, ty - 1, 0.9);
  }
}

function drawOrderOverlay(i, c) {
  if (!c) return;
  const [x, y] = TABLE_SPOTS[i];
  const hovered = hoverTarget && hoverTarget.type === 'customer' && hoverTarget.entity === c;

  if (c.state === 'waiting') {
    const f = Math.max(0, c.patience) / patienceMax(s);
    const urgentShake = f < 0.25 ? Math.sin(s.time * 24) * 2 : 0;
    const bx = x + urgentShake;
    const by = y - 75 + Math.sin(s.time * 3 + c.id) * 1.4;

    ctx.save();
    ctx.shadowColor = 'rgba(60, 38, 27, 0.16)';
    ctx.shadowBlur = hovered ? 10 : 5;
    ctx.fillStyle = hovered ? '#fff6e3' : '#ffffff';
    ctx.strokeStyle = hovered ? '#c96d4b' : f < 0.25 ? '#d14d3a' : INK;
    ctx.lineWidth = hovered ? 2.5 : 1.8;
    ctx.beginPath();
    ctx.roundRect(bx - 24, by - 18, 48, 35, 12);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = hovered ? '#fff6e3' : '#ffffff';
    ctx.beginPath();
    ctx.moveTo(bx - 5, by + 16);
    ctx.lineTo(bx + 5, by + 16);
    ctx.lineTo(bx, by + 22);
    ctx.fill();

    drawDrinkIcon(c.item, bx, by - 3, 1.0);

    ctx.fillStyle = '#efe3d4';
    ctx.beginPath();
    ctx.roundRect(bx - 18, by + 9.5, 36, 4.5, 2);
    ctx.fill();
    ctx.fillStyle = f > 0.5 ? '#5c915b' : f > 0.25 ? '#d9952a' : '#d14d3a';
    ctx.beginPath();
    ctx.roundRect(bx - 18, by + 9.5, Math.max(2, 36 * f), 4.5, 2);
    ctx.fill();
  } else if (c.state === 'eating') {
    const bonus = catBonus(s, c.table);
    if (bonus > 0) {
      const tipPct = Math.round(bonus * 50);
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
      ctx.fillText(`+${tipPct}%`, x + 38, y - 37);
    }
  }
}

function drawCat(c, isBoosting) {
  const b = getBreed(c);
  const v = getCatVisual(c);
  const hovered = hoverTarget && hoverTarget.type === 'cat' && hoverTarget.entity === c;
  const dist = Math.hypot(c.tx - c.x, c.ty - c.y);
  const walking = dist > 3 && c.pause <= 0;
  const loafing = !walking && c.pause > 0.25;
  const bob = walking ? Math.abs(Math.sin(s.time * 10 + c.id)) * 2.5 : 0;
  const sx = 1 + v.squish * 0.16;
  const sy = 1 - v.squish * 0.14;
  const blinking = ((s.time * 1.3 + c.id * 2.1) % 4.3) > 4.12;
  const earTwitch = ((s.time * 1.7 + c.id * 1.4) % 5.1) > 4.92 ? 1.8 : 0;

  ctx.save();
  ctx.translate(c.x, c.y - bob + (loafing ? 2 : 0));

  // Soft shadow
  ctx.fillStyle = 'rgba(60, 38, 27, 0.14)';
  ctx.beginPath();
  ctx.ellipse(0, 14 + bob - (loafing ? 2 : 0), loafing ? 18 : 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();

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

  // Tail (warm ink border + colored fill stroke)
  const wagSpeed = c.mood > 60 ? 5.5 : 2.2;
  const tailCol = b.pattern === 'siamese' ? b.accent : b.body;
  ctx.beginPath();
  if (loafing) {
    ctx.moveTo(-13, 6);
    ctx.quadraticCurveTo(-20, 10, -14, 13 + Math.sin(s.time * wagSpeed + c.id) * 1.5);
  } else {
    ctx.moveTo(-13, 2);
    ctx.quadraticCurveTo(-24, -4 + Math.sin(s.time * wagSpeed + c.id) * 5, -20, -15);
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7.2;
  ctx.stroke();
  ctx.strokeStyle = tailCol;
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // Little paws when walking/standing (tucked in when loafing)
  if (!loafing) {
    const stride = walking ? Math.sin(s.time * 12 + c.id) * 2.5 : 0;
    ctx.fillStyle = b.pattern === 'tuxedo' ? '#f7f3ee' : b.body;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(-6 - stride, 13, 3.2, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(6 + stride, 13, 3.2, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Body with warm ink outline
  ctx.fillStyle = b.body;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, loafing ? 6 : 4, loafing ? 16.5 : 15, loafing ? 9.5 : 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Coat Pattern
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

  // Collar + tiny gold bell
  ctx.strokeStyle = b.collar;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(8, 1, 5.5, 0.2, 1.8);
  ctx.stroke();
  ctx.fillStyle = '#f2be42';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(12.5, 4, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head with warm ink outline
  const hy = loafing ? -4 : -6;
  ctx.fillStyle = b.body;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(10, hy, 9.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (b.pattern === 'siamese') {
    ctx.fillStyle = b.accent;
    ctx.beginPath();
    ctx.ellipse(12, hy + 1, 5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ears (with subtle twitch + warm ink outline)
  ctx.fillStyle = b.pattern === 'siamese' ? b.accent : b.body;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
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

  // Tiny pink nose + :3 smile
  ctx.fillStyle = '#e88b9c';
  ctx.beginPath();
  ctx.arc(11.3, hy + 1.5, 1.2, 0, Math.PI * 2);
  ctx.fill();

  // Whiskers
  ctx.strokeStyle = b.pattern === 'tuxedo' ? 'rgba(247, 235, 217, 0.45)' : 'rgba(60, 38, 27, 0.28)';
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

  ctx.restore();
}

function drawCatOverlay(c) {
  const v = getCatVisual(c);

  // Nameplate (rendered above Y-sorted furniture so it is never clipped)
  ctx.font = '700 10px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(255, 250, 242, 0.85)';
  ctx.strokeText(c.name, c.x, c.y + 23);
  ctx.fillStyle = '#4a3224';
  ctx.fillText(c.name, c.x, c.y + 23);

  // Purr musical note when happy, zZz when low mood
  if (v.squish > 0.15) {
    ctx.fillStyle = '#d0407a';
    ctx.font = 'bold 11px system-ui';
    ctx.fillText('♪', c.x + 17, c.y - 18 - v.squish * 6);
  } else if (c.mood < 25) {
    ctx.fillStyle = '#785b49';
    ctx.font = 'bold 9px system-ui';
    ctx.fillText('zZz', c.x + 16, c.y - 20 - Math.sin(s.time * 2 + c.id) * 2);
  }

  // Transient affection milestone pill right after petting
  if (v.showRing > 0) {
    const alpha = Math.min(1, v.showRing);
    const rem = c.affection % 10;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#fff';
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

function render() {
  drawRoom();
  const boostingCats = drawTipAuras();

  // True Y-sorted depth pass across tables/guests and roaming cats
  const count = tableCount(s);
  const drawables = [];
  for (let i = 0; i < count; i++) {
    const cust = s.customers.find(c => c.table === i);
    drawables.push({ y: TABLE_SPOTS[i][1], fn: () => drawTable(i, cust) });
  }
  for (const cat of s.cats) {
    drawables.push({ y: cat.y, fn: () => drawCat(cat, boostingCats.has(cat.id)) });
  }
  drawables.sort((a, b) => a.y - b.y).forEach(d => d.fn());

  // Order bubbles, tip badges, and cat labels always render above furniture
  for (const cat of s.cats) drawCatOverlay(cat);
  for (let i = 0; i < count; i++) {
    drawOrderOverlay(i, s.customers.find(c => c.table === i));
  }

  // Tap ripples
  for (const r of tapRipples) {
    const p = r.age / r.dur;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 0.55 * (1 - p));
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 2.5 * (1 - p * 0.5);
    ctx.beginPath();
    ctx.arc(r.x, r.y, 10 + p * 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Flying served drink arcs
  for (const d of flyingDrinks) {
    const p = Math.min(1, d.t / d.dur);
    const x = d.sx + (d.tx - d.sx) * p;
    const y = d.sy + (d.ty - d.sy) * p - Math.sin(p * Math.PI) * 44;
    drawDrinkIcon(d.item, x, y, 1.05);
  }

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

  // Extra UI celebratory FX (unlocks, adoptions)
  for (const f of uiFx) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1.4);
    ctx.font = f.big ? 'bold 14px system-ui' : 'bold 12px system-ui';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 250, 242, 0.92)';
    ctx.strokeText(f.text, f.x, f.y - f.age * 26);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - f.age * 26);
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
                <div class="card-title">${u.name}</div>
                <div class="card-desc">${maxed ? 'Fully upgraded!' : um.delta(n)}</div>
              </div>
            </div>
            <button type="button" class="buy-btn${maxed ? ' is-max' : ''}" data-id="up:${k}" ${ok ? '' : 'disabled'}>
              ${maxed ? 'Max' : `🪙 ${cost}`}
            </button>
          </div>
          <div class="pip-bar" aria-label="Level ${n} of ${u.max}">${pips}</div>
        </div>
      `;
    }
  } else if (activeTab === 'menu') {
    const extraPrice = (s.up.espresso || 0) * 2;
    for (const m of MENU) {
      const unlocked = s.menu.includes(m.id);
      const ok = !unlocked && s.coins >= m.cost;
      html += `
        <div class="shop-card${unlocked ? ' is-unlocked' : ok ? ' is-affordable' : ''}">
          <div class="card-row">
            <div class="card-main">
              <div class="card-icon" aria-hidden="true">${m.icon}</div>
              <div class="card-text">
                <div class="card-title">${m.name}</div>
                <div class="card-desc">Sells for 🪙 ${m.price + extraPrice} + tips</div>
              </div>
            </div>
            ${unlocked
              ? '<span class="unlocked-pill">✓ On Menu</span>'
              : `<button type="button" class="buy-btn" data-id="menu:${m.id}" ${ok ? '' : 'disabled'}>🪙 ${m.cost}</button>`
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
            ${full ? 'Max' : `🪙 ${cost}`}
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
        launchDrink(c.table, c.item, true);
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
    for (let i = flyingDrinks.length - 1; i >= 0; i--) {
      flyingDrinks[i].t += dt;
      if (flyingDrinks[i].t >= flyingDrinks[i].dur) flyingDrinks.splice(i, 1);
    }
    for (let i = tapRipples.length - 1; i >= 0; i--) {
      tapRipples[i].age += dt;
      if (tapRipples[i].age >= tapRipples[i].dur) tapRipples.splice(i, 1);
    }
    for (let i = uiFx.length - 1; i >= 0; i--) {
      uiFx[i].age += dt;
      if (uiFx[i].age >= 1.4) uiFx.splice(i, 1);
    }

    updateHUD();
    const nextRosterBucket = Math.floor(s.time * 2);
    if (activeTab === 'cats' && nextRosterBucket !== rosterTickBucket) {
      rosterTickBucket = nextRosterBucket;
    }
    buildPanel();
  }

  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
