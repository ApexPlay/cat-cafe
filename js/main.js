import {
  MENU, CAT_NAMES, TABLE_SPOTS, UPGRADES, EAT_TIME, PET_REACH, MAX_CATS, TOYS, FAV_TOY, PERKS, SNACK_COST, SULKY,
  newGame, normalize, tick, serve, pet, play, snack, mousePos, catReach, adopt, adoptCost, buy, buyMenu,
  tableCount, patienceMax, catBonus, PET_TIME, startRush
} from './sim.js';
import {
  isSoundEnabled, toggleSound, playServe, playPet, playCoin, playBuy, playLeave,
} from './audio.js';
import { PAL, INK, CORE, WORLD, sprite } from './ink.js';
import { drawCachedRoom, drawRoomAtmosphere } from './art.js';
import { THEMES, THEMES_FROM, ownsTheme, buyTheme, setTheme, lookOf } from './themes.js';
import { drawDrinkIcon, drawChair, drawTable, drawOrderBubble, drawTipBadge, drawPawTrail } from './props.js';
import { drawGuestBack, drawGuestFront, drawGuestWalking, drawServer, drawBarista } from './people.js';
import { CAT_BREEDS, getBreed, drawCat, drawCatOverlay, drawCatPortrait, drawToy, petPoint, drawPetHand } from './cats.js';
import { createActors, syncActors, seatState, ghostList, petterOf } from './actors.js';
import { createFx, addFx, updateFx, drawFx } from './fx.js';
import { icon } from './icons.js';

const SAVE_KEY = 'cat-cafe-save-1';
const META_KEY = 'cat-cafe-meta-1';

const UPGRADE_META = {
  tables: { icon: 'table', delta: n => `${4 + n} → ${5 + n} tables` },
  chairs: { icon: 'chair', delta: n => `Patience ${22 + n * 5}s → ${27 + n * 5}s` },
  server: { icon: 'server', delta: n => (n === 0 ? 'Delivers, +1 tip' : `+${n + 1} coins, faster`) },
  barista: { icon: 'barista', delta: n => (n === 0 ? 'A drink every 6s' : `Drinks ${7 - n}s → ${6 - n}s`) },
  toys: { icon: 'yarn', delta: n => `Moods last +${15 * (n + 1)}%` },
  decor: { icon: 'plant', delta: n => `+${(n + 1) * 10}% tips, quick guests` },
  treats: { icon: 'fish', delta: n => `+${35 + (n + 1) * 3} mood, +${3 + n + 1} coins per 10 hearts` },
  espresso: { icon: 'espresso', delta: n => `+${(n + 1) * 2} coins a drink` },
};
const RANKS = [
  { at: 0, name: 'Cozy Corner', short: 'Cozy' },
  { at: 12, name: 'Neighborhood Gem', short: 'Gem' },
  { at: 30, name: 'Cat Haven', short: 'Haven' },
  { at: 60, name: 'Legendary Cat Haven', short: 'Legend' },
];
const TAB_TITLES = { upgrades: 'Upgrades', menu: 'Menu', cats: 'Cats' };

const $ = id => document.getElementById(id);
const cv = $('cv');
const ctx = cv.getContext('2d');
const frameEl = cv.parentElement;
const homeCv = $('home-cv');
const panel = $('panel');
const statCoins = $('stat-coins');
const statRep = $('stat-rep');
const statCats = $('stat-cats');
const statServed = $('stat-served');
const pillCoins = $('pill-coins');
const cafeRank = $('cafe-rank');
const rankFill = $('rank-fill');
const rankNext = $('rank-next');
const toast = $('onboarding-toast');
const toastText = $('onboarding-text');
const pointerEl = $('pointer');
const catchupBanner = $('catchup-banner');
const btnPause = $('btn-pause');
const pauseOverlay = $('pause-overlay');
const homeScreen = $('home-screen');
const helpSheet = $('help-sheet');
const resetModal = $('reset-modal');
const shopDrawer = $('shop-drawer');
const goalEl = $('goal');
const panelBtn = $('btn-panel');
// wide screens have room for the panel beside the cafe; others lay it over
const dockedMq = matchMedia('(min-width: 1100px)');
const goalName = $('goal-name');
const goalNum = $('goal-num');
const goalFill = $('goal-fill');
const liveEl = $('live');
const drawerTabs = [...document.querySelectorAll('.drawer-tab')];
const inertBehind = [document.querySelector('.hud'), document.querySelector('.workspace')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

for (const el of document.querySelectorAll('[data-icon]')) {
  el.innerHTML = icon(el.dataset.icon, Number(el.dataset.size) || 24);
}

// write the DOM only when a value changes
const written = new Map();
function setOnce(el, key, value, apply) {
  let m = written.get(el);
  if (!m) written.set(el, m = {});
  if (m[key] === value) return;
  m[key] = value;
  apply(el, value);
}
const setText = (el, v) => setOnce(el, 'text', String(v), (e, x) => { e.textContent = x; });
const setHidden = (el, v) => setOnce(el, 'hidden', !!v, (e, x) => { e.classList.toggle('hidden', x); });

// Purely visual UI state (kept out of deterministic sim state)
let activeTab = 'upgrades';
let shopOpen = false;
let hoverTarget = null;
let heldToy = null; // the toy waiting for a cat
let heldAt = null;  // where the mouse pointer is, to carry the toy along
const TOY_NAMES = { yarn: 'Yarn', mouse: 'Mouse', feather: 'Feather' };
let previewNextTable = false;
let panelSig = '';
let baristaWave = 0;
let shownCoins = 0;
let countStart = 0;
let lastRank = 0;
let lastGoalAt = 0;
let lastRender = 0;
const catVisuals = new Map();
const fx = createFx();
let actors = createActors();
let seenSimFx = new WeakSet();
const announced = new Map();
// part of the world (ink.js WORLD) shown on the canvas
const view = { ...CORE };
let cssScale = 1;
let labelPx = 13;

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
normalize(s);

const newMeta = () => ({ savedAt: Date.now(), didServe: false, didPet: false, didBuy: false, skippedTips: false });
let meta = newMeta();
try {
  const m = JSON.parse(localStorage.getItem(META_KEY));
  if (m && typeof m === 'object') {
    meta = {
      savedAt: typeof m.savedAt === 'number' ? m.savedAt : Date.now(),
      didServe: Boolean(m.didServe),
      didPet: Boolean(m.didPet),
      didBuy: Boolean(m.didBuy),
      skippedTips: Boolean(m.skippedTips),
    };
  }
} catch {}
// a cafe that has been serving for a while knows the basics
if (s.served > 0 && hadExistingSave) {
  meta.didServe = true;
  if (s.served >= 10) meta.didBuy = true;
}

// Offline catch-up for up to 30 seconds away
if (hadExistingSave && meta.savedAt) {
  const catchupSecs = Math.min(30, Math.max(0, (Date.now() - meta.savedAt) / 1000));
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
      if (earned > 0) parts.push(`earned +${earned} coins`);
      $('catchup-text').textContent = `Welcome back! While you were away, your cafe ${parts.join(' and ')}.`;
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

// ============================================================================
// ANNOUNCEMENTS (at most one per 2s)
// ============================================================================
// the last few things that happened, under the shop list
function logLine(text) {
  const list = $('cafe-log');
  if (list.firstChild?.textContent === text) return;
  const li = document.createElement('li');
  li.textContent = text;
  list.prepend(li);
  while (list.children.length > 3) list.lastChild.remove();
}

const sulking = new Set();
let liveNext = '';
let liveTimer = 0;
function announce(text) {
  logLine(text);
  liveNext = text;
  if (liveTimer) return;
  const flush = () => {
    if (!liveNext) {
      liveTimer = 0;
      return;
    }
    liveEl.textContent = liveNext;
    liveNext = '';
    liveTimer = setTimeout(flush, 2000);
  };
  flush();
}

// ============================================================================
// CANVAS SIZE
// ============================================================================
function layoutView() {
  // the view takes the shape of the space it has: the core room always shows, and
  // the painted room around it fills the rest. Phones trim the plain side walls.
  const { clientWidth: sw, clientHeight: sh } = frameEl.parentElement;
  if (!sw || !sh) return;
  const narrow = innerWidth <= 640 && innerHeight > innerWidth;
  const baseW = narrow ? 592 : CORE.w;
  const ar = sw / sh;
  const wide = ar >= baseW / CORE.h;
  view.w = wide ? Math.min(CORE.h * ar, WORLD.w) : baseW;
  view.h = wide ? CORE.h : Math.min(baseW / ar, WORLD.h);
  view.x = CORE.x + (CORE.w - view.w) / 2;
  // spare height goes mostly below the room, some up the wall
  view.y = Math.max(WORLD.y, Math.min(CORE.y - Math.min(164, (view.h - CORE.h) * 0.35),
    WORLD.y + WORLD.h - view.h));
  frameEl.style.setProperty('--ar', (view.w / view.h).toFixed(4));
}

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssW = cv.clientWidth || view.w;
  const w = Math.round(cssW * dpr);
  const h = Math.round(cssW * view.h / view.w * dpr);
  if (cv.width !== w || cv.height !== h) {
    cv.width = w;
    cv.height = h;
  }
  const sx = w / view.w;
  ctx.setTransform(sx, 0, 0, sx, -view.x * sx, -view.y * sx);
  cssScale = cssW / view.w;
  // canvas labels stay at least 13 units and 11 CSS px
  labelPx = Math.max(13, Math.ceil(11 / cssScale));
}

function syncShop() {
  shopDrawer.classList.toggle('open', shopOpen);
  panelBtn.setAttribute('aria-expanded', String(shopOpen));
  panelBtn.setAttribute('aria-label', shopOpen ? 'Close the shop panel' : 'Open the shop panel');
  syncTabs();
}

function onResize() {
  layoutView();
  resizeCanvas();
  lastRender = 0;
  if (!homeScreen.classList.contains('hidden')) drawHomeRoom();
}

// ============================================================================
// EFFECTS
// ============================================================================
function getCatVisual(c) {
  let v = catVisuals.get(c.id);
  if (!v) {
    v = { facing: 1, squish: 0, showRing: 0, stroke: 0, lastX: c.x };
    catVisuals.set(c.id, v);
  }
  return v;
}

function toWorld(clientX, clientY) {
  const r = cv.getBoundingClientRect();
  return [view.x + (clientX - r.left) * view.w / r.width, view.y + (clientY - r.top) * view.h / r.height];
}
function coinPillSpot() {
  const r = pillCoins.getBoundingClientRect();
  return toWorld(r.left + r.width / 2, r.top + r.height / 2);
}

function popCoins() {
  pillCoins.classList.remove('pulse');
  void pillCoins.offsetWidth;
  pillCoins.classList.add('pulse');
}

function flyCoins(x, y, n) {
  const [tx, ty] = coinPillSpot();
  addFx(fx, 'coins', x, y, { tx, ty, n });
}

function launchDrink(tableIdx, itemId, fromBarista, waiter = null) {
  const [tx, ty] = TABLE_SPOTS[tableIdx];
  const sx = waiter ? waiter.x : fromBarista ? 112 : 96;
  const sy = waiter ? waiter.y - 14 : 52;
  if (fromBarista && !waiter) baristaWave = 0.7;
  addFx(fx, 'drink', tx, ty - 4, { sx, sy, item: itemId });
}

// guest pets whose guest is still on the way over to the cat
let onTheWay = [];

// a guest petting a cat: quieter than the player's own pet
function cheerGuestPet(f) {
  addFx(fx, 'hearts', f.x, f.y + 22, { n: 1 });
  if (f.text !== '♥') {
    flyCoins(f.x, f.y, 1);
    addFx(fx, 'text', f.x, f.y - 10, { text: f.text });
  }
}

// turn the sim's floating texts into drawings, once each
function readSimFx() {
  for (const f of s.fx) {
    if (seenSimFx.has(f)) continue;
    seenSimFx.add(f);
    if (f.visit) {
      // with reduced motion nobody walks over: a still hand rests on the cat instead
      const cat = s.cats.find(c => c.id === f.cat);
      if (reducedMotion.matches && cat) {
        getCatVisual(cat).stroke = PET_TIME;
        cheerGuestPet(f);
      } else onTheWay.push({ f, t: f.wait });
    } else if (f.text.startsWith('+')) {
      const amount = f.text.split(' ')[0];
      flyCoins(f.x, f.y, Number(amount) > 2 ? 3 : 1);
      addFx(fx, 'text', f.x, f.y, { text: amount, big: true });
    } else if (f.text !== '♥') {
      addFx(fx, 'puff', f.x, f.y);
      addFx(fx, 'text', f.x, f.y - 14, { text: '-1', color: PAL.roseDeep, big: true, star: true });
    }
  }
}

// ============================================================================
// FIRST STEPS
// ============================================================================
function nextStep() {
  if (meta.skippedTips) return null;
  if (!meta.didServe) return 'serve';
  if (!meta.didPet) return 'pet';
  if (!meta.didBuy) return 'buy';
  return null;
}

function pointAt(x, y) {
  setHidden(pointerEl, false);
  setOnce(pointerEl, 'pos', `${Math.round(x)},${Math.round(y)}`, () => {
    pointerEl.style.left = `${Math.round(x) + 6}px`;
    pointerEl.style.top = `${Math.round(y) + 6}px`;
  });
}

function updateOnboarding() {
  const step = layer() ? null : nextStep();
  let target = null;
  let text = '';
  if (step === 'serve') {
    const c = s.customers.find(cu => cu.state === 'waiting');
    text = 'Tap an order bubble to serve a guest.';
    if (c) target = { x: TABLE_SPOTS[c.table][0], y: TABLE_SPOTS[c.table][1] - 70 };
  } else if (step === 'pet') {
    const c = s.cats[0];
    text = 'Now pet a cat. Happy cats raise tips.';
    if (c) target = { x: c.x, y: c.y - 6 };
  } else if (step === 'buy') {
    const goal = findGoal();
    if (goal && s.coins >= goal.cost) {
      text = 'You can afford something new. Buy it!';
      const btn = !shopOpen
        ? $(`tab-${goal.tab}`)
        : panel.querySelector(`[data-id="${goal.id}"]`) || $(`tab-${goal.tab}`);
      target = { el: btn };
    }
  }
  setHidden(toast, !text);
  if (text) setText(toastText, text);
  if (!target) {
    setHidden(pointerEl, true);
  } else if (target.el) {
    const r = target.el.getBoundingClientRect();
    if (r.width) pointAt(r.left + r.width / 2, r.top + r.height / 2);
    else setHidden(pointerEl, true);
  } else {
    const r = cv.getBoundingClientRect();
    const x = r.left + (target.x - view.x) * cssScale;
    const y = r.top + (target.y - view.y) * cssScale;
    // a panel laid over the cafe: don't point through it
    const over = shopOpen && !dockedMq.matches && shopDrawer.getBoundingClientRect();
    if (over && x > over.left && y > over.top) setHidden(pointerEl, true);
    else pointAt(x, y);
  }
}

function finishStep(flag) {
  if (meta[flag]) return;
  meta[flag] = true;
  updateOnboarding();
}

$('btn-skip-step').addEventListener('click', () => {
  meta.skippedTips = true;
  updateOnboarding();
  save();
});

// ============================================================================
// LAYERS: home, pause, help, reset (the game waits while any is open)
// ============================================================================
const LAYERS = [resetModal, helpSheet, pauseOverlay, homeScreen];
const returnFocus = new Map();
function layer() {
  return LAYERS.find(el => !el.classList.contains('hidden')) || null;
}

function syncLayers() {
  const top = layer();
  for (const el of inertBehind) el.inert = !!top;
  for (const el of LAYERS) el.inert = !!top && el !== top;
  const paused = !pauseOverlay.classList.contains('hidden');
  btnPause.innerHTML = icon(paused ? 'play' : 'pause');
  btnPause.setAttribute('aria-pressed', String(paused));
  btnPause.setAttribute('aria-label', paused ? 'Resume game' : 'Pause game (Space)');
  hoverTarget = null;
  lastRender = 0;
  updateOnboarding();
}
// LAYERS share the .hidden class with setHidden, so they are toggled directly
function openLayer(el, focusEl) {
  returnFocus.set(el, document.activeElement);
  el.classList.remove('hidden');
  syncLayers();
  focusEl?.focus();
}
function closeLayer(el) {
  if (el.classList.contains('hidden')) return;
  el.classList.add('hidden');
  syncLayers();
  const back = returnFocus.get(el);
  if (back && back !== document.body && back.offsetParent !== null) back.focus();
}

function setPaused(next) {
  if (next) {
    statServed.textContent = String(s.served);
    openLayer(pauseOverlay, $('btn-resume'));
  } else {
    closeLayer(pauseOverlay);
  }
}
const openHelp = () => openLayer(helpSheet, $('btn-close-help'));
const openReset = () => openLayer(resetModal, $('btn-cancel-reset'));

function syncSoundUI() {
  const on = isSoundEnabled();
  const btn = $('btn-sound');
  btn.innerHTML = icon(on ? 'sound-on' : 'sound-off');
  btn.setAttribute('aria-pressed', String(on));
  btn.title = on ? 'Mute sound (M)' : 'Turn sound on (M)';
  $('pause-sound-label').textContent = on ? 'Sound: on' : 'Sound: off';
}
function flipSound() {
  toggleSound();
  syncSoundUI();
}

// The version is the ?v= number this script was loaded with, so it never drifts from index.html
$('home-version').textContent = `Version ${new URL(import.meta.url).searchParams.get('v') || 'dev'}`;

function homeCats() {
  return [0, 1].map(i => s.cats[i] || { id: i + 1, name: CAT_NAMES[i] });
}
function drawHomeCats() {
  const t = performance.now() / 1000;
  const cats = homeCats();
  [$('home-cat-a'), $('home-cat-b')].forEach((el, i) => {
    const g = el.getContext('2d');
    g.clearRect(0, 0, 180, 180);
    drawCatPortrait(g, cats[i], 90, 104, 180, { time: t + i * 1.7, reduced: reducedMotion.matches });
  });
}
function drawHomeRoom() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  homeCv.width = Math.round(innerWidth * dpr);
  homeCv.height = Math.round(innerHeight * dpr);
  const g = homeCv.getContext('2d');
  const k = Math.max(homeCv.width / CORE.w, homeCv.height / CORE.h) * 1.15;
  g.setTransform(k, 0, 0, k,
    homeCv.width / 2 - (CORE.x + CORE.w / 2) * k,
    homeCv.height / 2 - (CORE.y + CORE.h / 2) * k);
  drawCachedRoom(g, s.up, s.menu, lookOf(s));
}

let homeTimer = 0;
function showHome() {
  pauseOverlay.classList.add('hidden');
  const saved = hadExistingSave || s.served > 0;
  $('btn-play').textContent = saved ? 'Continue' : 'Open the cafe';
  $('btn-home-new').classList.toggle('hidden', !saved);
  $('home-rank').textContent = RANKS[rankIndex()].name;
  $('home-stats').textContent = s.served > 0
    ? `${s.served} served · ${s.cats.length} ${s.cats.length === 1 ? 'cat' : 'cats'} · ${Math.floor(s.coins)} coins`
    : 'Your cozy corner is waiting.';
  openLayer(homeScreen, $('btn-play'));
  drawHomeRoom();
  drawHomeCats();
  clearInterval(homeTimer);
  homeTimer = setInterval(drawHomeCats, 120);
}
function hideHome() {
  clearInterval(homeTimer);
  closeLayer(homeScreen);
}

$('btn-play').addEventListener('click', hideHome);
$('btn-home-new').addEventListener('click', openReset);
$('btn-home-help').addEventListener('click', openHelp);
$('btn-help').addEventListener('click', openHelp);
$('btn-pause-help').addEventListener('click', openHelp);
$('btn-close-help').addEventListener('click', () => closeLayer(helpSheet));
$('btn-home').addEventListener('click', showHome);
btnPause.addEventListener('click', () => setPaused(pauseOverlay.classList.contains('hidden')));
$('btn-resume').addEventListener('click', () => setPaused(false));
$('btn-sound').addEventListener('click', flipSound);
$('btn-pause-sound').addEventListener('click', flipSound);
$('btn-dismiss-catchup').addEventListener('click', () => catchupBanner.classList.add('hidden'));
$('btn-reset').addEventListener('click', openReset);
$('btn-cancel-reset').addEventListener('click', () => closeLayer(resetModal));
for (const el of [resetModal, helpSheet]) {
  el.addEventListener('click', e => {
    if (e.target === el) closeLayer(el);
  });
}
$('btn-confirm-reset').addEventListener('click', () => {
  s = newGame(Date.now() % 100000 || 1);
  meta = newMeta();
  hadExistingSave = false;
  holdToy(null);
  catVisuals.clear();
  onTheWay = [];
  announced.clear();
  actors = createActors();
  seenSimFx = new WeakSet();
  fx.length = 0;
  baristaWave = 0;
  shownCoins = s.coins;
  lastRank = 0;
  lastGoalAt = 0;
  catchupBanner.classList.add('hidden');
  panelSig = '';
  activeTab = 'upgrades';
  syncShop();
  clearInterval(homeTimer);
  for (const el of LAYERS) el.classList.add('hidden');
  syncLayers();
  save();
  updateHUD(performance.now());
  buildPanel();
});

// ============================================================================
// INPUT
// ============================================================================
function findTarget(x, y) {
  // a tap right on a cat below the order bubble pets it rather than serving
  const onCat = s.cats.find(c => Math.hypot(c.x - x, c.y - y) < 20);
  for (const c of s.customers) {
    const [tx, ty] = TABLE_SPOTS[c.table];
    if (onCat && y > ty - 45) continue;
    if (c.state === 'waiting' && x > tx - 40 && x < tx + 58 && y > ty - 84 && y < ty + 18) {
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
  const toy = Object.keys(TOYS).find(name => {
    const p = name === 'mouse' ? mousePos(s) : TOYS[name];
    return Math.hypot(p.x - x, p.y - y) < 24;
  });
  return toy ? { type: 'toy', entity: toy } : null;
}

function holdToy(toy) {
  heldToy = toy;
  const chip = $('held-chip');
  chip.classList.toggle('hidden', !toy);
  if (toy) {
    chip.innerHTML = `${icon(toy, 20)}<span>Holding: ${TOY_NAMES[toy]}</span>${icon('close', 14)}`;
    announce(`Holding ${TOY_NAMES[toy].toLowerCase()}. Tap a cat.`);
  }
  for (const b of panel.querySelectorAll('[data-id^="toy:"]')) {
    b.setAttribute('aria-pressed', String(b.dataset.id === `toy:${toy}`));
  }
}

function handleServe(customer) {
  if (!customer || customer.state !== 'waiting') return false;
  if (!serve(s, customer.id)) return false;
  const [tx, ty] = TABLE_SPOTS[customer.table];
  addFx(fx, 'ripple', tx, ty - 70, { color: PAL.terracotta });
  launchDrink(customer.table, customer.item, false);
  playServe();
  finishStep('didServe');
  return true;
}

// pet, play or snack: `act` applies the rule, the rest is the same happy fuss
function handlePet(catObj, act, cost = 0) {
  if (!catObj) return false;
  const beforeCoins = s.coins - cost;
  if (!(act ? act() : pet(s, catObj.id))) {
    getCatVisual(catObj).showRing = 1; // had enough for now: just show its name
    return false;
  }
  const v = getCatVisual(catObj);
  v.squish = 1;
  v.showRing = 2.0;
  // another tap mid-stroke carries on rather than starting the hand over
  if (!act && v.stroke < 0.35) v.stroke = PET_TIME;
  const bonus = s.coins > beforeCoins;
  addFx(fx, 'ripple', catObj.x, catObj.y, { color: PAL.rose });
  addFx(fx, 'hearts', catObj.x, catObj.y, { n: bonus ? 8 : 3 });
  if (bonus) {
    popCoins();
    playCoin();
  } else {
    playPet();
  }
  readSimFx();
  finishStep('didPet');
  return true;
}

function handlePlay(catObj) {
  const toy = heldToy;
  let liked = '';
  if (!handlePet(catObj, () => (liked = play(s, catObj.id, toy)))) return;
  if (liked === 'fav') addFx(fx, 'hearts', catObj.x, catObj.y - 8, { n: 6 });
  holdToy(null);
}

const handleSnack = catObj => catObj && handlePet(catObj, () => snack(s, catObj.id), SNACK_COST);

cv.addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') return;
  heldAt = toWorld(e.clientX, e.clientY);
  hoverTarget = findTarget(...toWorld(e.clientX, e.clientY));
  cv.style.cursor = hoverTarget ? 'pointer' : 'default';
});
cv.addEventListener('pointerleave', () => {
  hoverTarget = null;
  heldAt = null;
  cv.style.cursor = 'default';
});
cv.addEventListener('pointerdown', e => {
  if (layer()) return;
  const [x, y] = toWorld(e.clientX, e.clientY);
  const hit = findTarget(x, y);
  if (e.pointerType === 'touch') heldAt = null;
  if (!hit) {
    addFx(fx, 'paw', x, y);
    holdToy(null);
  } else if (hit.type === 'customer') handleServe(hit.entity);
  else if (hit.type === 'toy') holdToy(hit.entity);
  else if (heldToy) handlePlay(hit.entity);
  else handlePet(hit.entity);
  updateHUD(performance.now());
});

// A tap anywhere outside the menu closes it. This runs after the canvas has
// read the tap, so a tap on the cafe still lands where it was aimed.
addEventListener('pointerdown', e => {
  if (shopOpen && !layer() && !e.target.closest('.shop, .dock')) setShop(false);
});

// 1-8 serve a table, Space pause, M sound, H help, Escape close
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const top = layer();
  if (e.key === 'Escape') {
    if (top && top !== homeScreen) closeLayer(top);
    else if (!top && heldToy) holdToy(null);
    else if (!top && shopOpen) {
      if (shopDrawer.contains(document.activeElement)) panelBtn.focus();
      setShop(false);
    }
    else if (!top) setPaused(true);
    return;
  }
  if (e.key === 'm' || e.key === 'M') {
    flipSound();
    return;
  }
  if (e.key === 'h' || e.key === 'H') {
    if (top === helpSheet) closeLayer(helpSheet);
    else if (top !== resetModal) openHelp();
    return;
  }
  if (e.code === 'Space' && document.activeElement?.tagName !== 'BUTTON' && (!top || top === pauseOverlay)) {
    e.preventDefault();
    setPaused(!top);
    return;
  }
  if (!top && (e.key === 'r' || e.key === 'R')) handleRush();
  if (!top && e.key >= '1' && e.key <= '8') {
    const idx = Number(e.key) - 1;
    if (idx < tableCount(s)) handleServe(s.customers.find(c => c.table === idx && c.state === 'waiting'));
  }
});

// ============================================================================
// ROOM DRAWING
// ============================================================================
function drawRoom(ui) {
  const look = lookOf(s);
  drawCachedRoom(ctx, s.up, s.menu, look);
  drawRoomAtmosphere(ctx, s.up, ui, look);
  const level = s.up.barista || 0;
  if (level > 0) drawBarista(ctx, Math.min(1, s.baristaClock / (7 - level)), baristaWave, level, ui);

  // soft floor mats where the next tables will go
  const count = tableCount(s);
  const mat = sprite('mat-empty', 80, 48, g => paintMat(g, 'rgba(255,248,234,.28)', 'rgba(142,103,81,0.272)'));
  for (let i = count; i < TABLE_SPOTS.length; i++) {
    ctx.drawImage(mat, TABLE_SPOTS[i][0] - 40, TABLE_SPOTS[i][1] - 16, 80, 48);
  }

  if (previewNextTable && count < TABLE_SPOTS.length) {
    const [nx, ny] = TABLE_SPOTS[count];
    ctx.save();
    const next = sprite('mat-next', 80, 48, g => paintMat(g, PAL.paper, PAL.terracotta));
    ctx.drawImage(next, nx - 45, ny - 27, 90, 54);
    ctx.fillStyle = INK;
    ctx.font = `bold ${labelPx}px system-ui`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('New table', nx, ny);
    ctx.restore();
  }
}

// scalloped oval, centred in an 80 x 48 sprite
function paintMat(g, fill, edge) {
  const n = 22;
  g.beginPath();
  for (let k = 0; k <= n; k++) {
    const a = k / n * Math.PI * 2, m = (k - 0.5) / n * Math.PI * 2;
    const x = 40 + Math.cos(a) * 33, y = 24 + Math.sin(a) * 18;
    if (!k) g.moveTo(x, y);
    else g.quadraticCurveTo(40 + Math.cos(m) * 38, 24 + Math.sin(m) * 22, x, y);
  }
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = edge;
  g.lineWidth = 1.6;
  g.lineJoin = 'round';
  g.stroke();
}

// warm pool of light under a table that cats are helping
function paintAura(g) {
  for (const [rx, ry, alpha] of [[54, 31, 0.16], [47, 27, 0.2], [40, 22, 0.24]]) {
    g.globalAlpha = alpha;
    g.fillStyle = PAL.gold;
    g.beginPath();
    g.ellipse(56, 33, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 0.9;
  for (let k = 0; k < 20; k++) {
    const a = k / 20 * Math.PI * 2;
    g.fillStyle = k % 2 ? PAL.goldPale : PAL.gold;
    g.beginPath();
    g.arc(56 + Math.cos(a) * 49, 33 + Math.sin(a) * 28, k % 2 ? 1.4 : 2.1, 0, Math.PI * 2);
    g.fill();
  }
}

const boostingCats = new Set();
function drawTipAuras(ui) {
  boostingCats.clear();
  for (const c of s.customers) {
    if (catBonus(s, c.table) <= 0) continue;
    const [tx, ty] = TABLE_SPOTS[c.table];
    const pulse = ui.reduced ? 0.84 : 0.84 + Math.sin(ui.time * 4 + c.id) * 0.16;
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.drawImage(sprite('tip-aura', 112, 66, paintAura), tx - 56, ty - 31, 112, 66);
    ctx.restore();

    for (const cat of s.cats) {
      if (cat.mood > 10 && Math.hypot(cat.x - tx, cat.y - ty) < catReach(s)) {
        boostingCats.add(cat.id);
        drawPawTrail(ctx, cat.x, cat.y, tx, ty, ui);
      }
    }
  }
}

function visualFor(cat, boosting) {
  const v = getCatVisual(cat);
  // own: the player's hand is on the cat; otherwise a guest may be stroking it
  const own = v.stroke > 0;
  const guest = own ? null : petterOf(actors, cat.id);
  if (guest) v.facing = guest.side;
  const petting = own ? 1 - v.stroke / PET_TIME : guest ? guest.stroke : null;
  return { facing: v.facing, squish: v.squish, petted: v.showRing, boosting, petting, own };
}

function guestOf(c) {
  return {
    id: c.id,
    state: c.state,
    f: c.state === 'waiting' ? c.patience / patienceMax(s, c) : 1,
    charmed: catBonus(s, c.table) > 0.25,
    item: c.item,
    reach: nearestBooster(c.table),
  };
}

// position of the closest cat helping this table, or null
function nearestBooster(table) {
  const [tx, ty] = TABLE_SPOTS[table];
  let best = null;
  let bd = catReach(s);
  for (const cat of s.cats) {
    const d = Math.hypot(cat.x - tx, cat.y - ty);
    if (cat.mood > 10 && d < bd) {
      bd = d;
      best = cat;
    }
  }
  return best && { x: best.x, y: best.y };
}

const isHovered = (type, entity) => !!hoverTarget && hoverTarget.type === type && hoverTarget.entity === entity;

function drawSeat(i, c, ui) {
  const [x, y] = TABLE_SPOTS[i];
  const guest = c && seatState(actors, c.id).seated ? guestOf(c) : null;
  drawChair(ctx, x, y, s.up.chairs, ui);
  if (guest) drawGuestBack(ctx, x, y, guest, ui);
  ui.hovered = !!c && isHovered('customer', c);
  drawTable(ctx, i, x, y, !!c, ui);
  ui.hovered = false;
  if (guest) {
    drawGuestFront(ctx, x, y, guest, ui);
  }
}

// table number, then the order bubble or tip badge
function drawOrderOverlay(i, c, ui) {
  const [x, y] = TABLE_SPOTS[i];
  const h = labelPx + 3;
  ctx.fillStyle = PAL.paper;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x - h / 2 - 1, y + 25 - h / 2, h + 2, h, h / 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = `bold ${labelPx}px system-ui`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(i + 1), x, y + 25.5);
  if (!c) return;

  if (c.state === 'eating') {
    // how far through the meal, as a ring around the number
    ctx.strokeStyle = PAL.leaf;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y + 25, h / 2 + 3.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - Math.max(0, c.eat) / EAT_TIME));
    ctx.stroke();
  }

  if (c.state === 'waiting') {
    ui.hovered = isHovered('customer', c);
    drawOrderBubble(ctx, x, y, { id: c.id, item: c.item, f: c.patience / patienceMax(s, c), vip: c.vip, pop: seatState(actors, c.id).bubble }, ui);
    ui.hovered = false;
  } else if (c.state === 'eating') {
    const bonus = catBonus(s, c.table);
    if (bonus > 0) drawTipBadge(ctx, x, y, Math.round(bonus * 50), ui);
  }
}

const drawables = [];
const byTable = [];
function render() {
  const ui = { time: s.time, reduced: reducedMotion.matches, hovered: false };
  drawRoom(ui);
  drawTipAuras(ui);

  // Y-sorted depth pass across tables/guests, cats, server and walkers
  const count = tableCount(s);
  byTable.length = 0;
  for (const c of s.customers) byTable[c.table] = c;
  drawables.length = 0;
  for (let i = 0; i < count; i++) drawables.push({ y: TABLE_SPOTS[i][1], seat: i });
  for (const cat of s.cats) drawables.push({ y: cat.y, cat });
  const mouse = ui.reduced ? TOYS.mouse : mousePos(s);
  drawables.push({ y: mouse.y, mouse });
  if (s.up.server > 0 && s.waiter) drawables.push({ y: s.waiter.y, waiter: true });
  for (const ghost of ghostList(actors)) drawables.push({ y: ghost.y, ghost });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) {
    if (d.cat) {
      ui.hovered = isHovered('cat', d.cat);
      drawCat(ctx, d.cat, visualFor(d.cat, boostingCats.has(d.cat.id)), ui);
      ui.hovered = false;
    } else if (d.mouse) {
      drawToy(ctx, 'mouse', d.mouse.x, d.mouse.y);
    } else if (d.ghost) {
      const g = d.ghost;
      ctx.save();
      ctx.globalAlpha = g.alpha;
      const reach = g.mood === 'pet' ? petPoint(g.cat, g.side, g.stroke, ui.reduced) : null;
      drawGuestWalking(ctx, g.x, g.y, g.guest, g.dir, g.mood, ui, reach);
      ctx.restore();
    } else if (d.waiter) {
      const order = s.customers.find(c => c.id === s.waiter.target);
      drawServer(ctx, s.waiter, order ? order.item : null, ui);
    } else {
      drawSeat(d.seat, byTable[d.seat], ui);
    }
  }

  // Labels, order bubbles and effects stay crisp above the furniture
  for (const cat of s.cats) {
    ui.hovered = isHovered('cat', cat);
    drawCatOverlay(ctx, cat, visualFor(cat, false), ui);
  }
  ui.hovered = false;
  for (let i = 0; i < count; i++) drawOrderOverlay(i, byTable[i], ui);
  for (const cat of s.cats) {
    const v = visualFor(cat, false);
    if (v.own) drawPetHand(ctx, cat, v.facing, v.petting, ui);
  }
  drawFx(ctx, fx, ui);
  if (heldToy && heldAt) drawToy(ctx, heldToy, heldAt[0] + 14, heldAt[1] + 14, 1.2);
}

// ============================================================================
// HUD, GOAL AND SHOP
// ============================================================================
function rankIndex() {
  let i = 0;
  while (i + 1 < RANKS.length && s.rep >= RANKS[i + 1].at) i++;
  return i;
}

// the cheapest thing not owned yet
function findGoal() {
  let best = null;
  const offer = (tab, id, name, cost) => {
    if (!best || cost < best.cost) best = { tab, id, name, cost };
  };
  for (const [k, u] of Object.entries(UPGRADES)) {
    if (s.up[k] < u.max) offer('upgrades', `up:${k}`, u.name, u.cost(s.up[k]));
  }
  for (const m of MENU) {
    if (!s.menu.includes(m.id)) offer('menu', `menu:${m.id}`, `Add ${m.name}`, m.cost);
  }
  if (s.cats.length < MAX_CATS) offer('cats', 'adopt', `Adopt ${CAT_NAMES[s.cats.length]}`, adoptCost(s));
  return best;
}

function updateBadges() {
  let up = 0;
  for (const [k, u] of Object.entries(UPGRADES)) {
    if (s.up[k] < u.max && s.coins >= u.cost(s.up[k])) up++;
  }
  let menu = 0;
  for (const m of MENU) {
    if (!s.menu.includes(m.id) && s.coins >= m.cost) menu++;
  }
  const cats = s.cats.length < MAX_CATS && s.coins >= adoptCost(s) ? 1 : 0;
  for (const [el, n] of [[$('badge-upgrades'), up], [$('badge-menu'), menu], [$('badge-cats'), cats]]) {
    setText(el, n || '');
    setHidden(el, !n);
  }
}

function updateGoal() {
  const goal = findGoal();
  setHidden(goalEl, !goal);
  if (!goal) return;
  setText(goalName, goal.name);
  setText(goalNum, `${Math.min(Math.floor(s.coins), goal.cost)} / ${goal.cost}`);
  setOnce(goalFill, 'w', `${Math.min(100, Math.round(s.coins / goal.cost * 100))}%`, (e, w) => { e.style.width = w; });
}

// gains count up over 0.4s, spending shows at once
function updateCoins(now) {
  if (s.coins <= shownCoins || reducedMotion.matches) {
    shownCoins = s.coins;
    countStart = 0;
  } else {
    if (!countStart) countStart = now;
    const k = Math.min(1, (now - countStart) / 400);
    if (k >= 1) {
      shownCoins = s.coins;
      countStart = 0;
    } else {
      setText(statCoins, Math.round(shownCoins + (s.coins - shownCoins) * k));
      return;
    }
  }
  setText(statCoins, shownCoins);
}

function updateHUD(now) {
  updateCoins(now);
  updateRush();
  setText(statRep, s.rep);
  setText(statCats, `${s.cats.length}/${MAX_CATS}`);
  setOnce($('pill-cats'), 'title', s.cats.length >= MAX_CATS
    ? 'All 8 cats adopted. Happy cats near a table raise its tips.'
    : `Cats adopted: ${s.cats.length} of ${MAX_CATS}. Next cat costs ${adoptCost(s)} coins.`,
  (e, v) => { e.title = v; });

  const r = rankIndex();
  const next = RANKS[r + 1];
  setText(cafeRank, RANKS[r].name);
  setText(rankNext, next ? `${next.short} at ${next.at}` : 'Top rank');
  const pct = next ? Math.round(Math.max(0, s.rep - RANKS[r].at) / (next.at - RANKS[r].at) * 100) : 100;
  setOnce(rankFill, 'w', `${pct}%`, (e, w) => { e.style.width = w; });
  if (r > lastRank) {
    addFx(fx, 'ribbon', view.x + view.w / 2, view.y + 90, { text: RANKS[r].name });
    if (!reducedMotion.matches) addFx(fx, 'confetti', view.x + view.w / 2, view.y + 60);
    announce(`Your cafe is now a ${RANKS[r].name}.`);
  }
  lastRank = r;

  if (now - lastGoalAt >= 250) {
    lastGoalAt = now;
    updateGoal();
    updateBadges();
    buildPanel();
  }
}

function syncTabs() {
  for (const t of drawerTabs) {
    const active = t.dataset.tab === activeTab && shopOpen;
    t.classList.toggle('active', active);
    t.setAttribute('aria-selected', String(active));
  }
  $('drawer-title').textContent = TAB_TITLES[activeTab];
  panel.setAttribute('aria-labelledby', `tab-${activeTab}`);
}

function setShop(open, tab = activeTab) {
  shopOpen = open;
  activeTab = tab;
  previewNextTable = false;
  syncShop();
  buildPanel();
  updateOnboarding();
}

for (const tab of drawerTabs) {
  tab.addEventListener('click', () => {
    const target = tab.dataset.tab;
    setShop(!(shopOpen && activeTab === target), target);
  });
}
panelBtn.addEventListener('click', () => setShop(!shopOpen));
$('btn-close-drawer').addEventListener('click', () => {
  setShop(false);
  panelBtn.focus();
});
goalEl.addEventListener('click', () => {
  const goal = findGoal();
  if (!goal) return;
  setShop(true, goal.tab);
  const row = panel.querySelector(`[data-row="${goal.id}"]`);
  if (!row) return;
  row.scrollIntoView({ block: 'nearest' });
  row.classList.remove('flash');
  void row.offsetWidth;
  row.classList.add('flash');
  row.querySelector('button')?.focus({ preventScroll: true });
});

function buyButton(id, cost) {
  return `<button type="button" class="buy-btn" data-id="${id}" data-cost="${cost}"><span>${icon('coin', 18)}${cost}</span><small></small></button>`;
}
const doneTag = label => `<div class="done">${icon('check')}<span>${label}</span></div>`;

function cardHtml(rowId, art, name, sub, end, extra = '') {
  return `<div class="card" data-row="${rowId}"><div class="card-art">${art}</div><div class="card-main"><div class="card-name">${name}</div><div class="card-sub">${sub}</div>${extra}</div>${end}</div>`;
}

function upgradesHtml() {
  return Object.entries(UPGRADES).map(([k, u]) => {
    const n = s.up[k];
    const maxed = n >= u.max;
    let paws = '';
    for (let i = 0; i < u.max; i++) paws += `<span${i < n ? '' : ' class="off"'}>${icon('paw', 14)}</span>`;
    return cardHtml(`up:${k}`, icon(UPGRADE_META[k].icon, 36), u.name,
      maxed ? '' : UPGRADE_META[k].delta(n),
      maxed ? doneTag('Max') : buyButton(`up:${k}`, u.cost(n)),
      `<div class="paws" role="img" aria-label="Level ${n} of ${u.max}">${paws}</div>`);
  }).join('') + themesHtml();
}

// wall and window colours for each row's little swatch, and a few words on the look
const THEME_META = {
  cream: ['#ffefdd', '#cde1f4', 'Sunny, as it began'],
  autumn: ['#ead5bd', '#cf9a76', 'Rain and a leaf garland'],
  winter: ['#dbe2e4', '#f4f6f5', 'Snow and frosty panes'],
  bookshop: ['#ccd6c2', '#a8774f', 'Sage wall and books'],
};
const themesShown = () => (s.best || s.rep) >= THEMES_FROM;

function themesHtml() {
  if (!themesShown()) return `<div class="panel-note">Themes at ${THEMES_FROM} stars</div>`;
  const current = lookOf(s).theme;
  return `<h3 class="panel-group">Themes</h3><div class="panel-note">A new look for the room. Buy once, switch any time.</div>`
    + Object.entries(THEMES).map(([id, t]) => {
      const [wall, view, words] = THEME_META[id];
      const end = id === current ? doneTag('In use')
        : ownsTheme(s, id) ? `<button type="button" class="buy-btn" data-id="theme:${id}" aria-label="Use ${t.name}"><span>Use</span></button>`
          : buyButton(`theme:${id}`, t.cost);
      const sub = t.freeAt && !ownsTheme(s, id) ? `${words}. Free at ${t.freeAt} stars` : words;
      return cardHtml(`theme:${id}`, `<span class="swatch" style="background:${wall}"><i style="background:${view}"></i></span>`,
        t.name, sub, end);
    }).join('');
}

function menuHtml() {
  const extra = (s.up.espresso || 0) * 2;
  return MENU.map(m => {
    const owned = s.menu.includes(m.id);
    return cardHtml(`menu:${m.id}`, `<canvas width="88" height="88" style="width:36px;height:36px" data-drink="${m.id}" aria-hidden="true"></canvas>`,
      m.name, `${m.price + extra} coins + tips`,
      owned ? doneTag('On menu') : buyButton(`menu:${m.id}`, m.cost));
  }).join('');
}

function catsHtml() {
  const full = s.cats.length >= MAX_CATS;
  const breed = CAT_BREEDS[s.cats.length % CAT_BREEDS.length];
  let html = full
    ? cardHtml('adopt', icon('paw', 36), 'Full house', 'All adopted', doneTag('Max'))
    : cardHtml('adopt', icon('paw', 36), `Adopt ${CAT_NAMES[s.cats.length]}`,
      `${breed.label} · ${PERKS[CAT_NAMES[s.cats.length]].label}`, buyButton('adopt', adoptCost(s)));
  html = `<div class="toy-row" role="group" aria-label="Toys">${Object.entries(TOY_NAMES).map(([toy, name]) =>
    `<button type="button" class="toy-btn" data-id="toy:${toy}" aria-pressed="${heldToy === toy}">${icon(toy, 22)}${name}</button>`).join('')}</div>` + html;
  html += `<div class="panel-note">10 hearts = +${3 + (s.up.treats || 0)} coins</div>`;
  for (const c of s.cats) {
    let hearts = '';
    for (let i = 0; i < 10; i++) hearts += `<span>${icon('heart', 12)}</span>`;
    html += `<div class="card cat-card" data-cat="${c.id}"><canvas class="portrait" width="112" height="112" aria-hidden="true"></canvas>`
      + `<div class="card-main"><div class="card-name">${c.name}</div>`
      + `<div class="card-sub">Loves ${TOY_NAMES[FAV_TOY[c.name]].toLowerCase()}</div><div class="card-sub cat-perk"></div>`
      + `<div class="card-sub cat-mood"></div><div class="hearts10" role="img">${hearts}</div></div>`
      + `<div class="cat-actions"><button type="button" class="buy-btn" data-id="pet:${c.id}" aria-label="Pet ${c.name}"><span>${icon('heart', 18)}Pet</span><small></small></button>`
      + `<button type="button" class="buy-btn" data-id="snack:${c.id}" aria-label="Fish snack for ${c.name}, ${SNACK_COST} coins"><span>${icon('fish', 18)}Snack</span><small></small></button></div></div>`;
  }
  return html;
}

// rebuild only when the rows change; prices and moods are updated in place
function buildPanel() {
  const sig = JSON.stringify([activeTab, s.up, s.menu, s.cats.length,
    themesShown(), lookOf(s).theme, s.themes, ownsTheme(s, 'bookshop')]);
  if (sig !== panelSig) {
    panelSig = sig;
    const focused = panel.contains(document.activeElement) ? document.activeElement.dataset.id : null;
    const top = panel.scrollTop;
    panel.innerHTML = activeTab === 'upgrades' ? upgradesHtml() : activeTab === 'menu' ? menuHtml() : catsHtml();
    panel.scrollTop = top;
    for (const el of panel.querySelectorAll('canvas[data-drink]')) {
      const g = el.getContext('2d');
      g.setTransform(3, 0, 0, 3, 0, 0);
      drawDrinkIcon(g, el.dataset.drink, 44 / 3, 44 / 3, 1);
    }
    for (const card of panel.querySelectorAll('[data-cat]')) {
      const cat = s.cats.find(c => c.id === Number(card.dataset.cat));
      if (cat) drawCatPortrait(card.querySelector('canvas').getContext('2d'), cat, 56, 62, 112, { time: 0, reduced: true });
    }
    if (focused) panel.querySelector(`[data-id="${focused}"]`)?.focus({ preventScroll: true });
  }
  refreshPanel();
}

function refreshPanel() {
  const goal = findGoal();
  for (const row of panel.querySelectorAll('[data-row]')) row.classList.toggle('best', row.dataset.row === goal?.id);
  for (const b of panel.querySelectorAll('[data-cost]')) {
    const need = Math.max(0, Math.ceil(Number(b.dataset.cost) - s.coins));
    if (b.dataset.need === String(need)) continue;
    b.dataset.need = String(need);
    b.setAttribute('aria-disabled', String(need > 0));
    b.querySelector('small').innerHTML = need > 0 ? `${icon('lock', 13)} ${need} more` : '';
  }
  for (const card of panel.querySelectorAll('[data-cat]')) {
    const cat = s.cats.find(c => c.id === Number(card.dataset.cat));
    if (!cat) continue;
    const word = cat.mood < 25 ? 'Sulky' : cat.mood > 80 ? 'Happy' : 'Content';
    const face = word === 'Happy' ? '^ᴗ^' : word === 'Sulky' ? '-︵-' : '•ᴗ•';
    const moodEl = card.querySelector('.cat-mood');
    const mood = `${face} ${word}`;
    if (moodEl.textContent !== mood) moodEl.textContent = mood;
    const perk = PERKS[cat.name];
    const perkText = cat.mood < SULKY ? `Resting: cheer ${cat.name} up` : `${perk.label}: ${perk.text}`;
    const perkEl = card.querySelector('.cat-perk');
    if (perkEl.textContent !== perkText) perkEl.textContent = perkText;
    const full = cat.rest > 0 && cat.mood >= 100;
    setAction(card, `pet:${cat.id}`, full, full ? 'Full' : '');
    const wait = Math.ceil(cat.snackCd || 0);
    setAction(card, `snack:${cat.id}`, wait > 0 || s.coins < SNACK_COST, wait > 0 ? `${wait}s` : `${SNACK_COST} coins`);
    const hearts = card.querySelector('.hearts10');
    const n = cat.affection % 10;
    if (hearts.dataset.n !== String(n)) {
      hearts.dataset.n = String(n);
      [...hearts.children].forEach((h, i) => h.classList.toggle('off', i >= n));
      hearts.setAttribute('aria-label', `${n} of 10 hearts`);
    }
  }
}

function setAction(card, id, off, note) {
  const btn = card.querySelector(`[data-id="${id}"]`);
  const small = btn.querySelector('small');
  if (small.textContent !== note) small.textContent = note;
  if (btn.getAttribute('aria-disabled') !== String(off)) btn.setAttribute('aria-disabled', String(off));
}

function previewFrom(e) {
  previewNextTable = Boolean(e.target.closest('[data-row="up:tables"]') && tableCount(s) < TABLE_SPOTS.length);
}
panel.addEventListener('pointerover', previewFrom);
panel.addEventListener('focusin', previewFrom);
panel.addEventListener('pointerleave', () => {
  previewNextTable = false;
});

function purchased(rowId, spot, message) {
  playBuy();
  const [px, py] = coinPillSpot();
  addFx(fx, 'coins', px, py, { tx: spot[0], ty: spot[1], n: 3 });
  addFx(fx, 'splash', spot[0], spot[1]);
  addFx(fx, 'ripple', spot[0], spot[1], { color: PAL.gold });
  announce(message);
  previewNextTable = false;
  finishStep('didBuy');
  buildPanel();
  panel.querySelector(`[data-row="${rowId}"]`)?.classList.add('pop');
}

$('held-chip').addEventListener('click', () => holdToy(null));

const rushChip = $('rush-chip');
function updateRush() {
  const phase = s.rush?.phase || '';
  setHidden(rushChip, !phase);
  setOnce(rushChip, 'phase', phase, () => {
    if (!phase) return;
    rushChip.innerHTML = `${icon('cup', 20)}<span></span>`;
    rushChip.setAttribute('aria-disabled', String(phase === 'on'));
    if (phase === 'offer') announce('Coffee rush offered. Press R to start.');
  });
  if (!phase) return;
  setText(rushChip.lastElementChild, phase === 'offer' ? 'Coffee rush: start' : `Coffee rush ${Math.ceil(s.rush.t)}s`);
}
function handleRush() {
  if (!startRush(s)) return;
  playServe();
  updateRush();
  save();
}
rushChip.addEventListener('click', handleRush);

panel.addEventListener('click', e => {
  const b = e.target.closest('button[data-id]');
  if (!b || b.getAttribute('aria-disabled') === 'true') return;
  const [kind, arg] = b.dataset.id.split(':');

  if (kind === 'adopt') {
    const name = CAT_NAMES[s.cats.length];
    if (adopt(s)) {
      const cat = s.cats[s.cats.length - 1];
      purchased('adopt', [cat.x, cat.y], `${name} joined the cafe.`);
      addFx(fx, 'hearts', cat.x, cat.y, { n: 6 });
    }
  } else if (kind === 'up') {
    if (buy(s, arg)) {
      const spot = arg === 'tables' ? TABLE_SPOTS[tableCount(s) - 1]
        : arg === 'barista' ? [112, 52]
          : arg === 'server' && s.waiter ? [s.waiter.x, s.waiter.y - 20]
            : [320, 60];
      purchased(`up:${arg}`, spot, `Bought ${UPGRADES[arg].name}, level ${s.up[arg]}.`);
    }
  } else if (kind === 'menu') {
    if (buyMenu(s, arg)) {
      purchased(`menu:${arg}`, [96, 52], `${MENU.find(x => x.id === arg).name} is on the menu.`);
    }
  } else if (kind === 'theme') {
    const owned = ownsTheme(s, arg);
    if (owned ? setTheme(s, arg) : buyTheme(s, arg)) {
      if (owned) announce(`${THEMES[arg].name} theme is on.`);
      else purchased(`theme:${arg}`, [506, 20], `Bought the ${THEMES[arg].name} theme.`);
    }
  } else if (kind === 'pet') {
    handlePet(s.cats.find(c => c.id === Number(arg)));
  } else if (kind === 'snack') {
    handleSnack(s.cats.find(c => c.id === Number(arg)));
    refreshPanel();
  } else if (kind === 'toy') {
    holdToy(heldToy === arg ? null : arg);
    if (heldToy) setShop(false); // the cats are behind the menu
  }

  lastGoalAt = 0;
  updateHUD(performance.now());
  save();
});

// ============================================================================
// MAIN LOOP
// ============================================================================
function announceGuests() {
  for (const c of s.cats) {
    if (c.mood >= 25) sulking.delete(c.id);
    else if (!sulking.has(c.id)) {
      sulking.add(c.id);
      announce(`${c.name} wants a pet!`);
    }
  }
  for (const c of s.customers) {
    if (c.state !== 'waiting') continue;
    const urgent = c.patience / patienceMax(s, c) < 0.25;
    const told = announced.get(c.id);
    if (told === undefined) {
      announced.set(c.id, 0);
      announce(`Table ${c.table + 1}${c.vip ? ', a VIP,' : ''} ordered ${MENU.find(m => m.id === c.item)?.name || c.item}.`);
    } else if (urgent && !told) {
      announced.set(c.id, 1);
      announce(`Table ${c.table + 1} is getting impatient.`);
    }
  }
}

let last = performance.now();
let lastTips = 0;

function step(dt) {
  const prevWaiting = new Set();
  for (const c of s.customers) {
    if (c.state === 'waiting') prevWaiting.add(c.id);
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
  if (s.lost > prevLost) playLeave();
  readSimFx();
  announceGuests();

  baristaWave = Math.max(0, baristaWave - dt);
  for (const c of s.cats) {
    const v = getCatVisual(c);
    const dx = c.x - v.lastX;
    if (Math.abs(dx) > 0.15) v.facing = dx >= 0 ? 1 : -1;
    v.lastX = c.x;
    v.squish = Math.max(0, v.squish - dt * 3.5);
    v.showRing = Math.max(0, v.showRing - dt);
    v.stroke = Math.max(0, v.stroke - dt);
    // a ripple when a full cat is ready to be petted again
    const resting = c.rest > 0;
    if (v.resting && !resting) addFx(fx, 'ripple', c.x, c.y, { color: PAL.rose });
    v.resting = resting;
  }
  onTheWay = onTheWay.filter(p => {
    if ((p.t -= dt) > 0) return true;
    cheerGuestPet(p.f);
    return false;
  });
  updateFx(fx, dt);
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  const paused = !!layer();

  if (!paused) {
    step(dt);
    updateHUD(now);
    if (now - lastTips >= 100) {
      lastTips = now;
      updateOnboarding();
    }
  }

  syncActors(actors, s.customers, paused ? 0 : dt, reducedMotion.matches, s);
  // behind a sheet the room only needs an occasional repaint
  if (paused && now - lastRender < 200) return;
  lastRender = now;
  render();
}

for (const f of s.fx) seenSimFx.add(f);
shownCoins = s.coins;
lastRank = rankIndex();
addEventListener('resize', onResize);
// opening or closing the panel changes the room's space
new ResizeObserver(onResize).observe(frameEl.parentElement);
new ResizeObserver(() => {
  resizeCanvas();
  lastRender = 0;
}).observe(cv);
syncShop();
onResize();
syncSoundUI();
buildPanel();
updateHUD(performance.now());
showHome();
requestAnimationFrame(frame);
