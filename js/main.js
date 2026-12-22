import {
  W, H, MENU, CAT_NAMES, TABLE_SPOTS, UPGRADES, EAT_TIME, PET_REACH, MAX_CATS,
  newGame, tick, serve, pet, adopt, adoptCost, buy, buyMenu, tableCount, patienceMax, catBonus,
} from './sim.js';
import {
  isSoundEnabled, toggleSound, playServe, playPet, playCoin, playBuy, playLeave,
} from './audio.js';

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
const drawerTabs = document.querySelectorAll('.drawer-tab');
const badgeUpgrades = document.getElementById('badge-upgrades');
const badgeMenu = document.getElementById('badge-menu');
const badgeCats = document.getElementById('badge-cats');

// Purely visual UI state (kept out of deterministic sim state)
let activeTab = 'upgrades';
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
  if (fromBarista) baristaWave = 0.7;
  flyingDrinks.push({
    sx: fromBarista ? 112 : 96,
    sy: 52,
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
  // Warm sunlit oak floor planks
  ctx.fillStyle = '#f6e7d2';
  ctx.fillRect(0, 72, W, H - 72);
  ctx.fillStyle = '#ebd4b5';
  for (let y = 72; y < H; y += 26) {
    ctx.fillRect(0, y, W, 1.5);
    const off = (Math.floor(y / 26) % 2) * 56;
    for (let x = off; x < W; x += 112) ctx.fillRect(x, y, 1, 26);
  }

  // Cozy fringed woven rug in lower cat lounge
  ctx.fillStyle = 'rgba(214, 169, 122, 0.36)';
  ctx.beginPath();
  ctx.roundRect(156, 330, 328, 70, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(168, 118, 76, 0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(163, 336, 314, 58, 13);
  ctx.stroke();
  // Subtle woven diamond motifs
  ctx.strokeStyle = 'rgba(168, 118, 76, 0.25)';
  ctx.lineWidth = 1.4;
  for (let rx = 200; rx <= 440; rx += 60) {
    ctx.beginPath();
    ctx.moveTo(rx, 355);
    ctx.lineTo(rx + 12, 365);
    ctx.lineTo(rx, 375);
    ctx.lineTo(rx - 12, 365);
    ctx.closePath();
    ctx.stroke();
  }
  // Rug fringe tassels
  ctx.strokeStyle = 'rgba(186, 138, 92, 0.5)';
  ctx.lineWidth = 1.5;
  for (let fy = 338; fy <= 392; fy += 6) {
    ctx.beginPath();
    ctx.moveTo(150, fy);
    ctx.lineTo(156, fy);
    ctx.moveTo(484, fy);
    ctx.lineTo(490, fy);
    ctx.stroke();
  }

  // Cat food & water bowls on wooden tray (left of rug, clear of bottom toast)
  ctx.fillStyle = '#a87651';
  ctx.beginPath();
  ctx.roundRect(92, 366, 44, 20, 5);
  ctx.fill();
  ctx.fillStyle = '#fffaf2';
  ctx.beginPath();
  ctx.arc(104, 376, 7, 0, Math.PI * 2);
  ctx.arc(124, 376, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b87646';
  ctx.beginPath();
  ctx.arc(104, 376, 4.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8ecae6';
  ctx.beginPath();
  ctx.arc(124, 376, 4.8, 0, Math.PI * 2);
  ctx.fill();

  // Cozy floor cushions (lower-right lounge)
  ctx.fillStyle = '#e5b887';
  ctx.beginPath();
  ctx.ellipse(416, 378, 16, 11, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c48f5c';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#f0a8b8';
  ctx.beginPath();
  ctx.ellipse(438, 382, 13, 9, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Back wall & wooden wainscoting trim
  ctx.fillStyle = '#efe0ca';
  ctx.fillRect(0, 0, W, 72);
  ctx.fillStyle = '#d4ab80';
  ctx.fillRect(0, 54, W, 12);
  ctx.fillStyle = '#a87651';
  ctx.fillRect(0, 64, W, 8);

  // Menu chalkboards above espresso bar
  for (const cx of [74, 126]) {
    ctx.fillStyle = '#734a34';
    ctx.beginPath();
    ctx.roundRect(cx, 5, 42, 22, 3);
    ctx.fill();
    ctx.fillStyle = '#3b423d';
    ctx.fillRect(cx + 3, 8, 36, 16);
    ctx.strokeStyle = 'rgba(255, 250, 242, 0.65)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx + 7, 12);
    ctx.lineTo(cx + 27, 12);
    ctx.moveTo(cx + 7, 16);
    ctx.lineTo(cx + 33, 16);
    ctx.moveTo(cx + 7, 20);
    ctx.lineTo(cx + 22, 20);
    ctx.stroke();
  }

  // Sunlit Window + lush outdoor hint + ivy vines + sunbeam
  ctx.fillStyle = '#d9f0e8';
  ctx.strokeStyle = '#9c6e4c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(450, 10, 112, 46, 6);
  ctx.fill();
  // Soft distant trees outside window
  ctx.fillStyle = '#b9dcb8';
  ctx.beginPath();
  ctx.arc(474, 44, 14, Math.PI, 0);
  ctx.arc(512, 42, 18, Math.PI, 0);
  ctx.arc(544, 45, 13, Math.PI, 0);
  ctx.fill();
  // Sky tint
  ctx.fillStyle = 'rgba(215, 239, 248, 0.55)';
  ctx.fillRect(452, 12, 108, 28);
  ctx.strokeStyle = '#9c6e4c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(450, 10, 112, 46, 6);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(506, 10);
  ctx.lineTo(506, 56);
  ctx.moveTo(478, 10);
  ctx.lineTo(478, 56);
  ctx.moveTo(534, 10);
  ctx.lineTo(534, 56);
  ctx.moveTo(450, 33);
  ctx.lineTo(562, 33);
  ctx.stroke();
  // Window sill + tiny succulents
  ctx.fillStyle = '#b27c58';
  ctx.beginPath();
  ctx.roundRect(446, 54, 120, 6, 2);
  ctx.fill();
  ctx.fillStyle = '#c46c49';
  ctx.fillRect(460, 48, 10, 7);
  ctx.fillRect(542, 48, 10, 7);
  ctx.fillStyle = '#5c915b';
  ctx.beginPath();
  ctx.arc(465, 46, 4.5, 0, Math.PI * 2);
  ctx.arc(547, 46, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // Window ivy leaves
  for (const [vx, vy] of [[452, 12], [462, 10], [454, 22], [558, 12], [548, 10], [556, 22]]) {
    ctx.beginPath();
    ctx.ellipse(vx, vy, 4.5, 2.8, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const beam = ctx.createLinearGradient(455, 56, 355, 255);
  beam.addColorStop(0, 'rgba(255, 249, 224, 0.4)');
  beam.addColorStop(1, 'rgba(255, 249, 224, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(450, 60);
  ctx.lineTo(562, 60);
  ctx.lineTo(482, 250);
  ctx.lineTo(356, 250);
  ctx.closePath();
  ctx.fill();

  // Floating sunlit dust motes
  for (let i = 0; i < 9; i++) {
    const mx = 418 + ((i * 29 + s.time * (5 + (i % 3))) % 120);
    const my = 76 + ((i * 37 + Math.sin(s.time * 0.9 + i) * 14 + s.time * 3) % 140);
    ctx.fillStyle = `rgba(255, 252, 232, ${0.34 + Math.sin(s.time * 2 + i) * 0.18})`;
    ctx.beginPath();
    ctx.arc(mx, my, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cat portrait gallery wall (trio of framed cat art)
  const frames = [
    { x: 320, y: 12, w: 30, h: 28, cat: '#d98a54' },
    { x: 356, y: 8, w: 34, h: 34, cat: '#5e493d' },
    { x: 396, y: 15, w: 26, h: 24, cat: '#e69d55' },
  ];
  for (const fr of frames) {
    ctx.fillStyle = '#fffaf2';
    ctx.strokeStyle = '#8f5e3e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(fr.x, fr.y, fr.w, fr.h, 3);
    ctx.fill();
    ctx.stroke();
    const cx = fr.x + fr.w / 2;
    const cy = fr.y + fr.h / 2 + 2;
    ctx.fillStyle = fr.cat;
    ctx.beginPath();
    ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy - 3);
    ctx.lineTo(cx - 4, cy - 9);
    ctx.lineTo(cx - 1, cy - 5);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 1, cy - 5);
    ctx.lineTo(cx + 4, cy - 9);
    ctx.lineTo(cx + 5, cy - 3);
    ctx.fill();
  }

  // Hanging planters
  for (const hx of [232, 434]) {
    ctx.strokeStyle = '#9c6e4c';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(hx, 0);
    ctx.lineTo(hx - 6, 14);
    ctx.moveTo(hx, 0);
    ctx.lineTo(hx + 6, 14);
    ctx.stroke();
    ctx.fillStyle = '#c46c49';
    ctx.beginPath();
    ctx.roundRect(hx - 7, 13, 14, 9, 4);
    ctx.fill();
    ctx.fillStyle = '#5c915b';
    ctx.beginPath();
    ctx.arc(hx - 4, 12, 4, 0, Math.PI * 2);
    ctx.arc(hx + 4, 12, 4, 0, Math.PI * 2);
    ctx.arc(hx, 10, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Potted Monstera & Corner Fiddle-leaf Plants
  ctx.fillStyle = '#c46c49';
  ctx.beginPath();
  ctx.roundRect(258, 44, 22, 22, 4);
  ctx.fill();
  ctx.fillStyle = '#5c915b';
  ctx.beginPath();
  ctx.ellipse(260, 37, 10, 6, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(278, 36, 10, 6, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(269, 29, 8, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#c46c49';
  ctx.beginPath();
  ctx.roundRect(576, 44, 20, 22, 4);
  ctx.fill();
  ctx.fillStyle = '#4e824d';
  ctx.beginPath();
  ctx.ellipse(580, 35, 8, 11, -0.35, 0, Math.PI * 2);
  ctx.ellipse(592, 35, 8, 11, 0.35, 0, Math.PI * 2);
  ctx.fill();

  // Panelled Espresso Bar Counter
  ctx.fillStyle = '#825238';
  ctx.beginPath();
  ctx.roundRect(18, 34, 192, 36, 8);
  ctx.fill();
  // Recessed wood panels on counter front
  ctx.fillStyle = '#966346';
  for (let px = 26; px <= 162; px += 44) {
    ctx.beginPath();
    ctx.roundRect(px, 44, 36, 20, 3);
    ctx.fill();
  }
  // Beveled oak countertop
  ctx.fillStyle = '#b8835e';
  ctx.beginPath();
  ctx.roundRect(16, 29, 196, 12, 5);
  ctx.fill();

  // Warm Pendant Lamps flanking the chalkboards above counter
  for (const lx of [46, 188]) {
    const glow = ctx.createRadialGradient(lx, 12, 2, lx, 18, 22);
    glow.addColorStop(0, 'rgba(255, 224, 140, 0.35)');
    glow.addColorStop(1, 'rgba(255, 224, 140, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, 18, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#6b4433';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx, 7);
    ctx.stroke();
    ctx.fillStyle = '#d9952a';
    ctx.beginPath();
    ctx.moveTo(lx - 8, 11);
    ctx.lineTo(lx + 8, 11);
    ctx.lineTo(lx + 4, 6);
    ctx.lineTo(lx - 4, 6);
    ctx.closePath();
    ctx.fill();
  }

  // Warm fairy string lights when Cozy Decor >= 1
  if ((s.up.decor || 0) >= 1) {
    ctx.strokeStyle = 'rgba(138, 89, 60, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(212, 4);
    ctx.quadraticCurveTo(325, 16, 444, 4);
    ctx.stroke();
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const fx = 212 + t * 232;
      const fy = 4 + Math.sin(t * Math.PI) * 6;
      const glow = 0.65 + 0.35 * Math.sin(s.time * 3 + i);
      ctx.fillStyle = `rgba(255, 224, 130, ${glow})`;
      ctx.beginPath();
      ctx.arc(fx, fy + 2, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Cozy sage curtains when Cozy Decor >= 2
  if ((s.up.decor || 0) >= 2) {
    ctx.fillStyle = '#7ea37d';
    ctx.beginPath();
    ctx.roundRect(444, 8, 14, 48, 3);
    ctx.roundRect(554, 8, 14, 48, 3);
    ctx.fill();
  }

  // A-frame menu sign when Cozy Decor >= 3
  if ((s.up.decor || 0) >= 3) {
    ctx.fillStyle = '#8a593c';
    ctx.beginPath();
    ctx.roundRect(24, 344, 24, 32, 3);
    ctx.fill();
    ctx.fillStyle = '#3b423d';
    ctx.fillRect(27, 348, 18, 22);
    ctx.fillStyle = '#fffaf2';
    ctx.fillRect(30, 353, 12, 2);
    ctx.fillRect(30, 358, 9, 2);
  }

  // Espresso Machine + Grinder + Steam (upgrades to brass dual-group with Espresso Pro >= 1)
  const proMachine = (s.up.espresso || 0) >= 1;
  ctx.fillStyle = proMachine ? '#e0b368' : '#dcd2c6';
  ctx.beginPath();
  ctx.roundRect(28, 15, proMachine ? 38 : 34, 18, 4);
  ctx.fill();
  ctx.fillStyle = '#5a4940';
  ctx.fillRect(32, 25, proMachine ? 30 : 26, 6);
  ctx.fillStyle = '#6e5c52';
  ctx.beginPath();
  ctx.roundRect(proMachine ? 69 : 66, 19, 12, 14, 3);
  ctx.fill();
  const machSteam = (s.time * 14) % 10;
  ctx.strokeStyle = `rgba(255, 255, 255, ${0.45 * (1 - machSteam / 10)})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(45, 14 - machSteam);
  ctx.quadraticCurveTo(48, 10 - machSteam, 44, 6 - machSteam);
  ctx.stroke();

  // Glass Cat Treat Jar on counter when Cat Treats >= 1
  if ((s.up.treats || 0) >= 1) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.strokeStyle = '#9c6e4c';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(126, 19, 12, 13, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d98a54';
    ctx.fillRect(128, 25, 8, 5);
    ctx.fillStyle = '#c46c49';
    ctx.fillRect(127, 17, 10, 3);
  }

  // Tiered Pastry Cloche + POS Register
  ctx.fillStyle = '#e8dfd3';
  ctx.fillRect(142, 28, 14, 4);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
  ctx.beginPath();
  ctx.arc(149, 28, 12, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#e07a84';
  ctx.beginPath();
  ctx.roundRect(142, 22, 14, 6, 2);
  ctx.fill();
  // Register
  ctx.fillStyle = '#4e433d';
  ctx.beginPath();
  ctx.roundRect(174, 21, 18, 11, 2);
  ctx.fill();
  ctx.fillStyle = '#a8d5ba';
  ctx.fillRect(177, 23, 12, 5);

  // Animated Barista Character + Live Brew Timer Ring (when up.barista > 0)
  if (s.up.barista > 0) {
    const bob = Math.sin(s.time * 4.5) * 1.3;
    const bx = 108;
    const by = 22 + bob;

    ctx.fillStyle = '#5c915b';
    ctx.beginPath();
    ctx.roundRect(bx - 12, by + 4, 24, 14, 5);
    ctx.fill();
    if (baristaWave > 0) {
      ctx.fillStyle = '#f2c6a0';
      ctx.beginPath();
      ctx.arc(bx + 15, by + 2 - Math.sin(baristaWave * 12) * 3, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f2c6a0';
    ctx.beginPath();
    ctx.arc(bx, by, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a3122';
    ctx.beginPath();
    ctx.arc(bx, by - 3, 10, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#3c6e3b';
    ctx.beginPath();
    ctx.roundRect(bx - 8, by - 12, 16, 5, 3);
    ctx.fill();
    ctx.fillStyle = '#3c261b';
    ctx.beginPath();
    ctx.arc(bx - 3.5, by, 1.3, 0, Math.PI * 2);
    ctx.arc(bx + 3.5, by, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Live Brew Timer Ring
    const every = 7 - s.up.barista;
    const prog = Math.min(1, s.baristaClock / every);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bx + 24, 26, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(bx + 24, 26, 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
    ctx.stroke();
    drawDrinkIcon('coffee', bx + 24, 26, 0.52);
  }

  // Visual Cat Toys Progression Props
  if (s.up.toys >= 1) {
    ctx.fillStyle = '#d96b78';
    ctx.beginPath();
    ctx.arc(542, 376, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f7c1c8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(542, 376, 5, 0.2, 2.5);
    ctx.stroke();
  }
  if (s.up.toys >= 2) {
    // Multi-tier wooden cat tree in lower-right corner (clear of all 8 tables)
    ctx.fillStyle = '#b58458';
    ctx.fillRect(594, 326, 10, 56);
    ctx.fillRect(612, 344, 8, 38);
    ctx.fillStyle = '#efe0cb';
    ctx.strokeStyle = '#a87651';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(574, 376, 52, 10, 4);
    ctx.fill();
    ctx.stroke();
    // Cozy cat condo box
    ctx.fillStyle = '#d9b38c';
    ctx.beginPath();
    ctx.roundRect(578, 346, 26, 22, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5a3d2b';
    ctx.beginPath();
    ctx.arc(591, 358, 6, 0, Math.PI * 2);
    ctx.fill();
    // Top perch platform
    ctx.fillStyle = '#efe0cb';
    ctx.beginPath();
    ctx.roundRect(584, 318, 32, 10, 5);
    ctx.fill();
    ctx.stroke();
  }
  if (s.up.toys >= 3) {
    ctx.fillStyle = '#7ea37d';
    ctx.beginPath();
    ctx.ellipse(54, 370, 22, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8ecdc';
    ctx.beginPath();
    ctx.ellipse(54, 369, 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (s.up.toys >= 4) {
    ctx.strokeStyle = '#9c6e4c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(506, 388);
    ctx.lineTo(526, 376);
    ctx.stroke();
    ctx.fillStyle = '#5c915b';
    ctx.beginPath();
    ctx.ellipse(530, 374, 6, 3, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (s.up.toys >= 5) {
    ctx.fillStyle = '#a87651';
    ctx.beginPath();
    ctx.roundRect(286, 46, 30, 6, 3);
    ctx.fill();
    ctx.fillStyle = '#f8ecdc';
    ctx.beginPath();
    ctx.roundRect(289, 42, 24, 4, 2);
    ctx.fill();
  }

  // Optional Blueprint preview when hovering "More tables"
  const count = tableCount(s);
  if (previewNextTable && count < TABLE_SPOTS.length) {
    const [nx, ny] = TABLE_SPOTS[count];
    ctx.strokeStyle = 'rgba(201, 109, 75, 0.7)';
    ctx.fillStyle = 'rgba(201, 109, 75, 0.12)';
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

  // Back hair for bun/puff styles
  if (p.style === 'bun') {
    ctx.fillStyle = p.hair;
    ctx.beginPath();
    ctx.arc(x, y - 47, 5.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.style === 'puff') {
    ctx.fillStyle = p.hair;
    ctx.beginPath();
    ctx.arc(x - 8, y - 37, 6, 0, Math.PI * 2);
    ctx.arc(x + 8, y - 37, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Torso / shirt
  ctx.fillStyle = p.shirt;
  ctx.beginPath();
  ctx.roundRect(x - 15, y - 28, 30, 18, 9);
  ctx.fill();

  // Optional cozy scarf
  if (p.accessory === 'scarf') {
    ctx.fillStyle = '#e07a5f';
    ctx.beginPath();
    ctx.roundRect(x - 10, y - 27, 20, 6, 3);
    ctx.fill();
  }

  // Head
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.arc(x, y - 34, 11.2, 0, Math.PI * 2);
  ctx.fill();

  // Hair front
  ctx.fillStyle = p.hair;
  ctx.beginPath();
  ctx.arc(x, y - 37, 11.2, Math.PI * 0.92, Math.PI * 0.08);
  ctx.fill();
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
    ctx.fillStyle = '#f29aa8';
    ctx.beginPath();
    ctx.roundRect(x - 11.5, y - 41, 23, 4.5, 2);
    ctx.fill();
  }

  // Reactive Eyes & Mouth
  ctx.strokeStyle = '#3c261b';
  ctx.fillStyle = '#3c261b';
  ctx.lineWidth = 1.5;

  if (happy) {
    // Happy curved ^ ^ eyes + rosy cheeks
    ctx.beginPath();
    ctx.arc(x - 4, y - 32.5, 2.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 4, y - 32.5, 2.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.fillStyle = 'rgba(232, 118, 144, 0.45)';
    ctx.beginPath();
    ctx.arc(x - 6.5, y - 30, 2, 0, Math.PI * 2);
    ctx.arc(x + 6.5, y - 30, 2, 0, Math.PI * 2);
    ctx.fill();
    // Smile
    ctx.strokeStyle = '#3c261b';
    ctx.beginPath();
    ctx.arc(x, y - 30.5, 2.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (urgent) {
    // Worried eyes + furrowed brows + tiny sweat drop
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
    // Sweat drop
    ctx.fillStyle = '#7ec8e3';
    ctx.beginPath();
    ctx.arc(x + 11, y - 39, 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Relaxed friendly face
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

  // Comfy Chairs upgrade visual
  const chairLv = s.up.chairs;
  const chairCol = chairLv >= 5 ? '#9c4e66' : chairLv >= 3 ? '#c96d4b' : chairLv >= 1 ? '#7d9e7b' : '#b88c66';
  ctx.fillStyle = chairCol;
  ctx.beginPath();
  ctx.roundRect(x - 16, y - 47, 32, 22, chairLv >= 3 ? 10 : 6);
  ctx.fill();
  if (chairLv >= 5) {
    ctx.strokeStyle = '#e8c170';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Table shadow & tabletop
  ctx.fillStyle = 'rgba(60, 38, 27, 0.12)';
  ctx.beginPath();
  ctx.ellipse(x, y + 10, 36, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a593c';
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 34, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hovered ? '#c7936e' : '#b27c58';
  ctx.beginPath();
  ctx.ellipse(x, y - 2, 34, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cream table doily
  ctx.fillStyle = 'rgba(255, 250, 242, 0.65)';
  ctx.beginPath();
  ctx.ellipse(x, y - 2, 20, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!c) {
    ctx.fillStyle = 'rgba(120, 91, 73, 0.42)';
    ctx.font = 'bold 9px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), x, y - 2);
    return;
  }

  const bonus = catBonus(s, c.table);
  drawGuestCharacter(x, y, c, bonus > 0.25);

  if (c.state === 'waiting') {
    const f = Math.max(0, c.patience) / patienceMax(s);
    const urgentShake = f < 0.25 ? Math.sin(s.time * 24) * 2 : 0;
    const bx = x + urgentShake;
    const by = y - 73 + Math.sin(s.time * 3 + c.id) * 1.4;

    ctx.save();
    ctx.shadowColor = 'rgba(60, 38, 27, 0.16)';
    ctx.shadowBlur = hovered ? 10 : 5;
    ctx.fillStyle = hovered ? '#fff6e3' : '#ffffff';
    ctx.strokeStyle = hovered ? '#c96d4b' : f < 0.25 ? '#d14d3a' : '#8a593c';
    ctx.lineWidth = hovered ? 2.5 : 2;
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

    // Custom vector drink inside order bubble
    drawDrinkIcon(c.item, bx, by - 3, 1.0);

    // Smooth patience bar inside speech bubble
    ctx.fillStyle = '#efe3d4';
    ctx.beginPath();
    ctx.roundRect(bx - 18, by + 9.5, 36, 4.5, 2);
    ctx.fill();
    ctx.fillStyle = f > 0.5 ? '#5c915b' : f > 0.25 ? '#d9952a' : '#d14d3a';
    ctx.beginPath();
    ctx.roundRect(bx - 18, by + 9.5, Math.max(2, 36 * f), 4.5, 2);
    ctx.fill();
  } else if (c.state === 'eating') {
    const prog = 1 - Math.max(0, c.eat) / EAT_TIME;
    ctx.strokeStyle = 'rgba(138, 89, 60, 0.24)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y - 3, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#5c915b';
    ctx.beginPath();
    ctx.arc(x, y - 3, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
    ctx.stroke();

    // Gentle rising steam wisp
    const steamY = (s.time * 12 + c.id * 5) % 10;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.58 * (1 - steamY / 10)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - 3, y - 11 - steamY);
    ctx.quadraticCurveTo(x, y - 15 - steamY, x + 2, y - 19 - steamY);
    ctx.stroke();

    drawDrinkIcon(c.item, x, y - 3, 0.92);

    // Live tip boost badge beside eating guest
    if (bonus > 0) {
      const tipPct = Math.round(bonus * 50);
      ctx.fillStyle = '#fff5db';
      ctx.strokeStyle = '#d9952a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x + 17, y - 43, 42, 18, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#8a5607';
      ctx.font = 'bold 10px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`+${tipPct}%`, x + 38, y - 34);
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

  // Tail
  const wagSpeed = c.mood > 60 ? 5.5 : 2.2;
  ctx.strokeStyle = b.pattern === 'siamese' ? b.accent : b.body;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (loafing) {
    ctx.moveTo(-13, 6);
    ctx.quadraticCurveTo(-20, 10, -14, 13 + Math.sin(s.time * wagSpeed + c.id) * 1.5);
  } else {
    ctx.moveTo(-13, 2);
    ctx.quadraticCurveTo(-24, -4 + Math.sin(s.time * wagSpeed + c.id) * 5, -20, -15);
  }
  ctx.stroke();

  // Little paws when walking/standing (tucked in when loafing)
  if (!loafing) {
    const stride = walking ? Math.sin(s.time * 12 + c.id) * 2.5 : 0;
    ctx.fillStyle = b.pattern === 'tuxedo' ? '#f7f3ee' : b.body;
    ctx.beginPath();
    ctx.ellipse(-6 - stride, 13, 3.2, 2.2, 0, 0, Math.PI * 2);
    ctx.ellipse(6 + stride, 13, 3.2, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Body
  ctx.fillStyle = b.body;
  ctx.beginPath();
  ctx.ellipse(0, loafing ? 6 : 4, loafing ? 16.5 : 15, loafing ? 9.5 : 10.5, 0, 0, Math.PI * 2);
  ctx.fill();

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
  ctx.beginPath();
  ctx.arc(12.5, 4, 2, 0, Math.PI * 2);
  ctx.fill();

  // Head
  const hy = loafing ? -4 : -6;
  ctx.fillStyle = b.body;
  ctx.beginPath();
  ctx.arc(10, hy, 9.2, 0, Math.PI * 2);
  ctx.fill();
  if (b.pattern === 'siamese') {
    ctx.fillStyle = b.accent;
    ctx.beginPath();
    ctx.ellipse(12, hy + 1, 5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ears (with subtle twitch)
  ctx.fillStyle = b.pattern === 'siamese' ? b.accent : b.body;
  ctx.beginPath();
  ctx.moveTo(3, hy - 5);
  ctx.lineTo(5 + earTwitch, hy - 15);
  ctx.lineTo(10, hy - 7);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(11, hy - 7);
  ctx.lineTo(17, hy - 14);
  ctx.lineTo(19, hy - 4);
  ctx.fill();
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

  // Nameplate
  ctx.font = '700 10px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#4a3224';
  ctx.fillText(c.name, c.x, c.y + 24);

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

  const count = tableCount(s);
  for (let i = 0; i < count; i++) {
    drawTable(i, s.customers.find(c => c.table === i));
  }

  [...s.cats].sort((a, b) => a.y - b.y).forEach(c => drawCat(c, boostingCats.has(c.id)));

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

drawerTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    activeTab = tab.dataset.tab;
    drawerTabs.forEach(t => {
      const active = t.dataset.tab === activeTab;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });
    panel.setAttribute('aria-labelledby', `tab-${activeTab}`);
    panelSig = '';
    previewNextTable = false;
    buildPanel();
  });
});

function buildPanel() {
  updateTabBadges();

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
