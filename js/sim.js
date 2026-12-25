// Cat Cafe rules. Deterministic and browser-free: seeded random only, no clock, no page access.

export const W = 640, H = 420;

export const MENU = [
  { id: 'coffee', name: 'Coffee', icon: '☕', price: 5, cost: 0 },
  { id: 'tea', name: 'Tea', icon: '🍵', price: 7, cost: 40 },
  { id: 'cake', name: 'Cake', icon: '🍰', price: 12, cost: 120 },
  { id: 'latte', name: 'Cat latte', icon: '🥛', price: 18, cost: 300 },
  { id: 'boba', name: 'Brown sugar boba', icon: '🧋', price: 24, cost: 480 },
  { id: 'parfait', name: 'Berry parfait', icon: '🍨', price: 32, cost: 750 },
];

export const CAT_NAMES = ['Mochi', 'Biscuit', 'Pudding', 'Miso', 'Tofu', 'Nori', 'Waffles', 'Bean'];
export const MAX_CATS = CAT_NAMES.length;
export const TABLE_SPOTS = [
  [110, 144], [250, 156], [390, 144], [530, 156],
  [110, 276], [250, 264], [390, 276], [530, 264],
];
export const EAT_TIME = 5;
export const PET_REACH = 90;
export const PET_MOOD = 35;        // one pet from the player, plus 3 per Cat treats level
export const FULL_REST = 4;        // seconds a cat at full mood stays full before the next pet
export const VISIT_REACH = 70;     // how close a cat wanders for a guest to reach it
export const VISIT_WAIT = 15;      // seconds before guests fuss the same cat again
export const VISIT_SHARE = 0.08;   // guests' pet tips are saved up from this share of sales
// Spots cats climb to: on the windowsill, or behind the corner plant
export const PERCH_SPOTS = { sill: [[490, 58], [522, 58]], plant: [[562, 78]], bed: [[440, 382]], bed2: [[455, 102]], bed3: [[196, 372]] };
export const WAITER_HOME = [150, 80];

// ---- toys and fish snacks ----
export const SULKY = 25;           // below this mood a cat sulks and its perk rests
export const PLAY_FAV = 45;        // mood from playing with the favourite toy
export const PLAY_OTHER = 10;
export const PLAY_WAIT = 20;       // seconds before the same cat plays again
export const SNACK_COST = 8;
export const SNACK_MOOD = 30;      // plus 3 per Cat treats level
export const SNACK_WAIT = 10;
export const DELIGHT_TIME = 20;    // a cat with its favourite toy counts extra for tips this long
export const DELIGHT_BONUS = 0.25;
export const TOYS = { yarn: { x: 368, y: 383 }, mouse: { x: 338, y: 281 }, feather: { x: 538, y: 358 } };
export const FAV_TOY = {
  Mochi: 'yarn', Biscuit: 'mouse', Pudding: 'feather', Miso: 'yarn',
  Tofu: 'mouse', Nori: 'mouse', Waffles: 'yarn', Bean: 'feather',
};

// ---- perks: one per cat, active anywhere while it is not sulking ----
export const PERKS = {
  Mochi: { label: 'Greeter', text: 'Guests arrive 8% sooner' },
  Biscuit: { label: 'Coffee pal', text: 'Coffee and latte tips +25%' },
  Pudding: { label: 'Sweet tooth', text: 'Cake and parfait tips +25%' },
  Miso: { label: 'Calm host', text: 'Guests wait 12% more calmly' },
  Tofu: { label: 'Peacemaker', text: 'Other cats stay happy longer' },
  Nori: { label: 'Shift lead', text: 'Barista and server 15% faster' },
  Waffles: { label: 'Lucky paw', text: 'Every 8th guest tips double' },
  Bean: { label: 'Big purr', text: 'Cats charm tables from further' },
};
export const hasPerk = (s, name) => s.cats.some(c => c.name === name && c.mood >= SULKY);
// how close a cat has to be to a table to raise its tips
export const catReach = s => (hasPerk(s, 'Bean') ? 130 : PET_REACH + 10);

// ---- cats together: now and then two happy cats nap side by side or chase the toy mouse ----
export const MOMENT_EVERY = 75;
export const MOMENT_RETRY = 15;    // when no two cats are in the mood
export const MOMENT_MOOD = 50;
export const NAP_TIME = 14;
export const CHASE_TIME = 8;
export const NAP_SPOTS = [[300, 360], [328, 364]];
const CHASE_SPEED = 70;
const CHASE_GAP = 30;
// floor points: from where the mouse rests, out onto open floor, round four points and home
const CHASE_RUN = [
  [TOYS.mouse.x, TOYS.mouse.y], [326, 342], [200, 345], [440, 336], [450, 370], [215, 372],
  [326, 342], [TOYS.mouse.x, TOYS.mouse.y],
];

// coffee rush: offered now and then, only the player starts it
export const RUSH_FIRST = 120;
export const RUSH_EVERY = 180;     // after a rush ends or an offer is ignored
export const RUSH_OFFER = 20;
export const RUSH_TIME = 25;
export const RUSH_TABLES = 3;
export const RUSH_COFFEE = 7;      // guests in every 10 who order coffee
export const RUSH_BONUS = 2;       // extra coins on those coffees
export const RUSH_PACE = 2;        // how much faster guests arrive
// VIP guest: served while the ring is still green, the whole payment doubles
export const VIP_REP = 12;
export const VIP_EVERY = 90;
export const VIP_PATIENCE = 0.5;

export const UPGRADES = {
  tables: { name: 'More tables', max: 4, cost: n => 60 + n * 70, desc: 'Seat more customers' },
  chairs: { name: 'Comfy chairs', max: 5, cost: n => 50 + n * 60, desc: 'Customers wait longer' },
  barista: { name: 'Barista', max: 5, cost: n => 100 + n * 100, desc: 'Serves orders for you' },
  server: { name: 'Server', max: 5, cost: n => 80 + n * 90, desc: 'A waiter walks orders to tables & earns tips' },
  toys: { name: 'Cat toys', max: 5, cost: n => 40 + n * 50, desc: 'Cats stay happy longer' },
  decor: { name: 'Cozy decor', max: 5, cost: n => 70 + n * 80, desc: 'Guests arrive faster & tip more' },
  treats: { name: 'Cat treats', max: 5, cost: n => 65 + n * 75, desc: 'Bigger mood & affection bonuses' },
  espresso: { name: 'Espresso pro', max: 5, cost: n => 90 + n * 95, desc: 'Higher-value craft drinks' },
};

export function rng(state) {
  state.seed = (state.seed + 0x6d2b79f5) >>> 0;
  let t = state.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function newGame(seed = 1) {
  const s = {
    seed, time: 0, coins: 20, rep: 0, served: 0, lost: 0, nextId: 1,
    up: { tables: 0, chairs: 0, barista: 0, server: 0, toys: 0, decor: 0, treats: 0, espresso: 0 },
    menu: ['coffee'], customers: [], cats: [], fx: [], spawn: 3, baristaClock: 0,
  };
  addCat(s);
  return normalize(s);
}

// Fills in whatever an older save is missing. Never resets anything.
export function normalize(s) {
  s.up = { tables: 0, chairs: 0, barista: 0, server: 0, toys: 0, decor: 0, treats: 0, espresso: 0, ...s.up };
  s.nextMoment ??= MOMENT_EVERY;
  s.rush ??= null;
  s.nextRush ??= RUSH_FIRST;
  s.nextVip ??= VIP_EVERY;
  s.momentN ??= 0;
  s.best ??= s.rep || 0;
  if (s.moment && ![s.moment.a, s.moment.b].every(id => s.cats.some(c => c.id === id))) delete s.moment;
  return s;
}

export const tableCount = s => 4 + s.up.tables;
export const patienceMax = s => 22 + s.up.chairs * 5;

export function addCat(s) {
  if (s.cats.length >= MAX_CATS) return false;
  const i = s.cats.length;
  s.cats.push({
    id: s.nextId++, name: CAT_NAMES[i], hue: (i * 47 + 20) % 360,
    x: 320 + (rng(s) - 0.5) * 200, y: 340, tx: 320, ty: 340,
    mood: 70, affection: 0, pause: rng(s) * 2,
  });
  return true;
}

export function adoptCost(s) { return 30 + s.cats.length * s.cats.length * 25; }

export function adopt(s) {
  const c = adoptCost(s);
  if (s.cats.length >= MAX_CATS || s.coins < c) return false;
  s.coins -= c;
  return addCat(s);
}

export function buy(s, key) {
  const u = UPGRADES[key];
  const n = s.up[key];
  if (!u || n >= u.max || s.coins < u.cost(n)) return false;
  s.coins -= u.cost(n);
  s.up[key]++;
  return true;
}

export function buyMenu(s, id) {
  const m = MENU.find(x => x.id === id);
  if (!m || s.menu.includes(id) || s.coins < m.cost) return false;
  s.coins -= m.cost;
  s.menu.push(id);
  return true;
}

function freeTable(s) {
  const used = new Set(s.customers.map(c => c.table));
  const free = [];
  for (let i = 0; i < tableCount(s); i++) if (!used.has(i)) free.push(i);
  return free.length ? free[Math.floor(rng(s) * free.length)] : -1;
}

function say(s, x, y, text) { s.fx.push({ x, y, text, age: 0 }); }

export function serve(s, id) {
  const c = s.customers.find(k => k.id === id);
  if (!c || c.state !== 'waiting') return false;
  c.state = 'eating';
  c.eat = EAT_TIME;
  return true;
}

// Affection pays a coin gift each time it passes a multiple of ten.
function addAffection(s, cat, n) {
  const before = Math.floor(cat.affection / 10);
  cat.affection += n;
  if (Math.floor(cat.affection / 10) === before) return;
  const bonus = 3 + (s.up.treats || 0);
  s.coins += bonus;
  say(s, cat.x, cat.y - 36, '+' + bonus);
}

// What petting, playing and snacks share: the cat brightens and stops to enjoy it.
function fuss(s, cat, mood, hearts) {
  if (s.moment && (s.moment.a === cat.id || s.moment.b === cat.id)) endMoment(s);
  cat.mood = Math.min(100, cat.mood + mood);
  cat.rest = cat.mood >= 100 ? FULL_REST : 0;
  cat.pause = 1.5;
  say(s, cat.x, cat.y - 22, '♥');
  addAffection(s, cat, hearts);
}

// The player pets a cat. Returns true when it was petted: only a cat that is still full says no.
export function pet(s, id) {
  const cat = s.cats.find(k => k.id === id);
  if (!cat || (cat.rest > 0 && cat.mood >= 100)) return false;
  fuss(s, cat, PET_MOOD + (s.up.treats || 0) * 3, 1);
  hold(cat, PET_TIME);
  return true;
}

// Play with a toy. Returns 'fav' or 'ok', or false while the cat has had enough for now.
export function play(s, id, toy) {
  const cat = s.cats.find(k => k.id === id);
  if (!cat || !Object.hasOwn(TOYS, toy) || cat.playCd > 0) return false;
  const fav = FAV_TOY[cat.name] === toy;
  fuss(s, cat, fav ? PLAY_FAV : PLAY_OTHER, fav ? 2 : 1);
  cat.playCd = PLAY_WAIT;
  if (fav) cat.glow = DELIGHT_TIME;
  return fav ? 'fav' : 'ok';
}

// A fish snack costs a few coins.
export function snack(s, id) {
  const cat = s.cats.find(k => k.id === id);
  if (!cat || cat.snackCd > 0 || s.coins < SNACK_COST) return false;
  s.coins -= SNACK_COST;
  fuss(s, cat, SNACK_MOOD + (s.up.treats || 0) * 3, 2);
  cat.snackCd = SNACK_WAIT;
  return true;
}

// A guest fusses over a cat: a heart, and a coin or so once enough has been saved from sales.
// Mood and affection are the player's alone.
// how long a stroke lasts, and how long a guest takes to reach the cat (px/s is 150)
export const PET_TIME = 1.4;
export const petWalkTime = (table, cat) =>
  0.3 + Math.hypot(TABLE_SPOTS[table][0] - cat.x, TABLE_SPOTS[table][1] - cat.y) / 150;
// a cat being petted stays put
const hold = (cat, time) => { cat.hold = Math.max(cat.hold || 0, time); };

function visit(s, guest, cat) {
  guest.petted = true;
  cat.visit = VISIT_WAIT;
  const wait = petWalkTime(guest.table, cat);
  hold(cat, wait + PET_TIME);
  const tip = Math.min(3, Math.floor(s.petJar || 0));
  if (tip) { s.petJar -= tip; s.coins += tip; }
  s.fx.push({ x: cat.x, y: cat.y - 22, text: tip ? '+' + tip : '♥', age: 0, visit: true, guest: guest.id, cat: cat.id, wait });
}

const free = cat => !(cat.visit > 0) && cat.spot !== 'sill' && cat.spot !== 'plant';
const onRug = ({ x, y }) => {
  const [x0, x1, y0, y1] = IDLE_ZONES[0];
  return x >= x0 && x <= x1 && y >= y0 - 4 && y <= y1 + 4;
};

// Happy cats near a table raise the tip.
export function catBonus(s, table) {
  const [tx, ty] = TABLE_SPOTS[table];
  const reach = catReach(s);
  let b = 0;
  for (const c of s.cats) {
    if (Math.hypot(c.x - tx, c.y - ty) < reach) b += c.mood / 100 + (c.glow > 0 ? DELIGHT_BONUS : 0);
  }
  const decorMult = 1 + (s.up.decor || 0) * 0.1;
  return Math.min(b * decorMult, 3.0);
}

// ---- getting about ----

// A walker's paws touch the floor this far below its position.
export const FEET = 12;
// Open places where an idling cat is easy to see and pet: the paw rug, the lane between
// the table rows and the runner by the door. [x0, x1, y0, y1, share]
export const IDLE_ZONES = [[175, 465, 318, 358, 0.6], [60, 580, 182, 198, 0.4]];

// Floor footprints [x0, y0, x1, y1] of everything solid in the room as it is now.
export function furniture(s) {
  const boxes = [
    [12, 29, 216, 73],     // counter
    [574, 50, 598, 68],    // potted plants
    [9, 222, 31, 240],
    [614, 196, 634, 214],
    [310, 384, 342, 400],  // scratching post
    [90, 368, 138, 386],   // food and water bowls
  ];
  for (const [x, y] of TABLE_SPOTS.slice(0, tableCount(s))) boxes.push([x - 40, y - 16, x + 40, y + 26]);
  if (s.up.decor >= 3) boxes.push([20, 362, 56, 376]);    // chalkboard sign
  if (s.up.toys >= 2) boxes.push([573, 350, 627, 368]);   // cat tree
  return boxes;
}

const inside = (b, x, y) => x > b[0] && x < b[2] && y > b[1] && y < b[3];

// does the straight line a-b go through the inside of box r?
function crosses(r, a, b) {
  let t0 = 0, t1 = 1;
  for (let k = 0; k < 2; k++) {
    const d = b[k] - a[k];
    if (d === 0) {
      if (a[k] <= r[k] || a[k] >= r[k + 2]) return false;
      continue;
    }
    const u = (r[k] - a[k]) / d, v = (r[k + 2] - a[k]) / d;
    t0 = Math.max(t0, Math.min(u, v));
    t1 = Math.min(t1, Math.max(u, v));
    if (t0 >= t1) return false;
  }
  return true;
}

// The nearest open floor to a point that is on or against a piece of furniture.
function stepOut(p, walls) {
  let from = p;
  for (let n = 0; n < 4; n++) {
    const b = walls.find(w => inside(w, from[0], from[1]));
    if (!b) break;
    const [x, y] = from;
    const exits = [[b[0], y], [b[2], y], [x, b[1]], [x, b[3]]]
      .filter(([ex, ey]) => ex >= 4 && ex <= W - 4 && ey >= 78 && ey <= H - 8)
      .sort((m, k) => Math.hypot(m[0] - x, m[1] - y) - Math.hypot(k[0] - x, k[1] - y));
    if (!exits.length) break;
    from = exits.find(e => !walls.some(w => inside(w, e[0], e[1]))) || exits[0];
  }
  return from;
}

// Shortest way from one position to another round the furniture, as the points to walk
// through (the start left out). The first and last legs may climb onto the spot itself.
export function findPath(s, from, to) {
  const walls = furniture(s).map(([a, b, c, d]) => [a - 10, b - 6, c + 10, d + 6]);
  const start = stepOut([from[0], from[1] + FEET], walls);
  const goal = stepOut([to[0], to[1] + FEET], walls);
  const clear = (a, b) => !walls.some(w => crosses(w, a, b));
  const nodes = [start, goal];
  if (!clear(start, goal)) {
    for (const [a, b, c, d] of walls) {
      for (const p of [[a, b], [c, b], [a, d], [c, d]]) {
        if (p[0] >= 4 && p[0] <= W - 4 && p[1] >= 78 && p[1] <= H - 8 && !walls.some(w => inside(w, p[0], p[1]))) nodes.push(p);
      }
    }
  }
  // Dijkstra over the corners that can see each other
  const cost = nodes.map((_, i) => (i ? Infinity : 0)), back = [], done = [];
  for (;;) {
    let i = -1;
    for (let k = 0; k < nodes.length; k++) if (!done[k] && cost[k] < Infinity && (i < 0 || cost[k] < cost[i])) i = k;
    if (i < 0 || i === 1) break;
    done[i] = true;
    for (let k = 1; k < nodes.length; k++) {
      if (done[k]) continue;
      const c = cost[i] + Math.hypot(nodes[k][0] - nodes[i][0], nodes[k][1] - nodes[i][1]);
      if (c < cost[k] && clear(nodes[i], nodes[k])) { cost[k] = c; back[k] = i; }
    }
  }
  const points = [];
  for (let i = back[1] ?? 0; i; i = back[i]) points.unshift(nodes[i]);
  return [start, ...points, goal, [to[0], to[1] + FEET]].map(([x, y]) => [x, y - FEET]);
}

const pathLength = (w, points) => points.reduce((sum, p, i) => {
  const [x, y] = i ? points[i - 1] : [w.x, w.y];
  return sum + Math.hypot(p[0] - x, p[1] - y);
}, 0);

// Move a cat or the waiter up to `step` along the way to (tx, ty). The path is worked out
// again when the goal or the furniture changes (old saves have none yet).
function walk(s, w, tx, ty, step) {
  const via = `${tx},${ty},${tableCount(s)},${s.up.toys},${s.up.decor}`;
  if (w.via !== via) { w.via = via; w.path = findPath(s, [w.x, w.y], [tx, ty]); }
  while (step > 0 && w.path.length) {
    const [px, py] = w.path[0];
    const d = Math.hypot(px - w.x, py - w.y);
    if (d > step) {
      w.x += (px - w.x) / d * step;
      w.y += (py - w.y) / d * step;
      return;
    }
    w.x = px;
    w.y = py;
    w.path.shift();
    step -= d;
  }
}

function idleSpot(u, v) {
  let i = 0;
  while (i < IDLE_ZONES.length - 1 && u > IDLE_ZONES[i][4]) u -= IDLE_ZONES[i++][4];
  const [x0, x1, y0, y1, share] = IDLE_ZONES[i];
  return [x0 + Math.min(1, u / share) * (x1 - x0), y0 + v * (y1 - y0)];
}

const runLength = i => Math.hypot(CHASE_RUN[i][0] - CHASE_RUN[i - 1][0], CHASE_RUN[i][1] - CHASE_RUN[i - 1][1]);
const RUN_TOTAL = CHASE_RUN.slice(1).reduce((sum, _, i) => sum + runLength(i + 1), 0);

// the floor point this far along the chase
function alongRun(d) {
  let left = Math.max(0, Math.min(RUN_TOTAL, d));
  for (let i = 1; i < CHASE_RUN.length; i++) {
    const len = runLength(i);
    if (left <= len) {
      const [x0, y0] = CHASE_RUN[i - 1], [x1, y1] = CHASE_RUN[i];
      return [x0 + (x1 - x0) * left / len, y0 + (y1 - y0) * left / len];
    }
    left -= len;
  }
  return [...CHASE_RUN[CHASE_RUN.length - 1]];
}
const chased = s => (CHASE_TIME - s.moment.t) / CHASE_TIME * RUN_TOTAL;

// Where the toy mouse is now: darting about during a chase, otherwise at rest.
export function mousePos(s) {
  if (s.moment?.kind !== 'chase') return { x: TOYS.mouse.x, y: TOYS.mouse.y };
  const [x, y] = alongRun(chased(s));
  return { x, y };
}

const momentCats = s => (s.moment ? [s.moment.a, s.moment.b].map(id => s.cats.find(c => c.id === id)) : []);

function endMoment(s) {
  for (const c of momentCats(s)) {
    if (!c) continue;
    c.tx = c.x;
    c.ty = c.y;
    c.spot = null;
    c.pause = 1;
  }
  delete s.moment;
}

function startMoment(s) {
  const keen = s.cats.filter(c => c.mood >= MOMENT_MOOD).sort((a, b) => b.mood - a.mood || a.id - b.id);
  if (keen.length < 2) {
    s.nextMoment = MOMENT_RETRY;
    return;
  }
  const kind = s.momentN % 2 ? 'chase' : 'nap';
  s.momentN++;
  s.moment = { kind, a: keen[0].id, b: keen[1].id, t: kind === 'nap' ? NAP_TIME : CHASE_TIME };
  s.nextMoment = MOMENT_EVERY;
  momentCats(s).forEach((c, i) => {
    c.spot = kind === 'nap' ? 'bed-nap' : null;
    [c.tx, c.ty] = kind === 'nap' ? NAP_SPOTS[i] : [c.x, c.y];
  });
}

function tickMoment(s, dt) {
  if (!s.moment) {
    s.nextMoment -= dt;
    if (s.nextMoment <= 0) startMoment(s);
    return;
  }
  s.moment.t -= dt;
  if (s.moment.t <= 0) return endMoment(s);
  if (s.moment.kind !== 'chase') return;
  momentCats(s).forEach((c, i) => {
    const [x, y] = alongRun(chased(s) - CHASE_GAP * (i + 1));
    c.tx = x;
    c.ty = y - FEET;
  });
}

export function startRush(s) {
  if (s.rush?.phase !== 'offer') return false;
  s.rush = { phase: 'on', t: RUSH_TIME };
  return true;
}

function rushStep(s, dt) {
  if (s.rush) {
    s.rush.t -= dt;
    if (s.rush.t > 0) return;
    s.rush = null;
    s.nextRush = RUSH_EVERY;
    return;
  }
  s.nextRush -= dt;
  if (s.nextRush <= 0 && tableCount(s) >= RUSH_TABLES) s.rush = { phase: 'offer', t: RUSH_OFFER };
}

export function tick(s, dt) {
  s.time += dt;

  tickMoment(s, dt);

  // cats
  const decay = 1.1 - s.up.toys * 0.15;
  const peace = hasPerk(s, 'Tofu');
  for (const c of s.cats) {
    for (const k of ['playCd', 'snackCd', 'glow']) if (c[k] > 0) c[k] = Math.max(0, c[k] - dt);
    // a full cat stays full while it rests
    if (c.rest > 0 && c.mood >= 100) c.rest = Math.max(0, c.rest - dt);
    else c.mood = Math.max(0, c.mood - decay * (peace && c.name !== 'Tofu' ? 0.8 : 1) * dt);
    if (c.visit > 0) c.visit -= dt;
    c.pause -= dt;
    if (c.hold > 0) c.hold -= dt;
    const d = Math.hypot(c.tx - c.x, c.ty - c.y);
    // a cat in a shared moment goes where that leads, and doesn't wander off
    if (s.moment && (s.moment.a === c.id || s.moment.b === c.id)) {
      const speed = s.moment.kind === 'chase' ? CHASE_SPEED : c.mood > 20 ? 34 : 18;
      if (d > 0.5 && !(c.hold > 0)) walk(s, c, c.tx, c.ty, speed * dt);
    } else if (d < 3) {
      if (c.pause <= 0) {
        // sometimes climb to the windowsill or sit beside the corner plant
        const roll = rng(s);
        const taken = k => s.cats.some(o => o !== c && o.spot === k);
        const spotRoll = roll < 0.12 && !taken('sill') ? 'sill' : roll < 0.22 && !taken('plant') ? 'plant' : roll < 0.34 && !taken('bed') ? 'bed' : roll < 0.46 && !taken('bed2') ? 'bed2' : roll < 0.58 && !taken('bed3') ? 'bed3' : null;
        c.spot = spotRoll;
        if (spotRoll) {
          const [sx, sy] = PERCH_SPOTS[spotRoll][Math.floor(rng(s) * PERCH_SPOTS[spotRoll].length)];
          c.tx = sx;
          c.ty = sy;
          // long enough to walk there (about 34px/s) and then stay a while
          const far = pathLength(c, findPath(s, [c.x, c.y], [sx, sy]));
          c.pause = far / 30 + (spotRoll.startsWith('bed') ? 16 : 6) + rng(s) * 6;
        } else {
          // wander to open floor, clear of the other cats
          for (let tries = 0; tries < 5; tries++) {
            [c.tx, c.ty] = idleSpot(rng(s), rng(s));
            if (!s.cats.some(o => o !== c && Math.hypot(o.tx - c.tx, o.ty - c.ty) < 50)) break;
          }
          c.pause = pathLength(c, findPath(s, [c.x, c.y], [c.tx, c.ty])) / 34 + 1 + rng(s) * 4;
        }
      }
    } else if (!(c.hold > 0)) {
      walk(s, c, c.tx, c.ty, (c.mood > 20 ? 34 : 18) * dt);
    }
  }

  // customers arrive
  rushStep(s, dt);
  if (s.rep >= VIP_REP) s.nextVip -= dt;
  const rushing = s.rush?.phase === 'on';
  s.spawn -= rushing ? dt * RUSH_PACE : dt;
  if (s.spawn <= 0) {
    const t = freeTable(s);
    if (t >= 0) {
      const item = s.menu[Math.floor(rng(s) * s.menu.length)];
      const guest = { id: s.nextId++, table: t, state: 'waiting', item, patience: patienceMax(s), eat: 0 };
      if (rushing) {
        guest.rush = true;
        if (guest.id % 10 < RUSH_COFFEE) guest.item = 'coffee';
      }
      if (s.nextVip <= 0 && s.rep >= VIP_REP) {
        guest.vip = true;
        s.nextVip = VIP_EVERY;
      }
      s.customers.push(guest);
    }
    const pace = Math.max(1.8, 7 - s.rep * 0.05 - tableCount(s) * 0.2 - (s.up.decor || 0) * 0.35);
    s.spawn = (pace + rng(s) * 3) * (hasPerk(s, 'Mochi') ? 0.92 : 1);
  }

  // barista serves the longest waiting order
  if (s.up.barista > 0) {
    s.baristaClock += dt;
    const every = (7 - s.up.barista) / (hasPerk(s, 'Nori') ? 1.15 : 1);
    if (s.baristaClock >= every) {
      const w = s.customers.filter(c => c.state === 'waiting').sort((a, b) => a.patience - b.patience)[0];
      if (w) { serve(s, w.id); s.baristaClock = 0; } else s.baristaClock = every;
    }
  }

  // server (waiter) walks to the longest-waiting guest, serves them and earns a small tip
  if (s.up.server > 0) {
    const w = s.waiter || (s.waiter = { x: WAITER_HOME[0], y: WAITER_HOME[1], target: 0 });
    let t = s.customers.find(c => c.id === w.target && c.state === 'waiting');
    if (!t) {
      t = s.customers.filter(c => c.state === 'waiting').sort((a, b) => a.patience - b.patience)[0];
      w.target = t ? t.id : 0;
    }
    // with no order to deliver, pace slowly along the aisle between the table rows
    const [gx, gy] = t ? [TABLE_SPOTS[t.table][0] + 52, TABLE_SPOTS[t.table][1] + 6] : [320 + Math.sin(s.time * 0.35) * 190, 208];
    const [wasX, wasY] = [w.x, w.y];
    w.moving = Math.hypot(gx - w.x, gy - w.y) > 1;
    if (w.moving) {
      walk(s, w, gx, gy, (60 + s.up.server * 18) * (hasPerk(s, 'Nori') ? 1.15 : 1) * dt * (t ? 1 : 0.5));
      if (w.x !== wasX || w.y !== wasY) w.dir = w.x >= wasX ? 1 : -1;
    }
    const d = Math.hypot(gx - w.x, gy - w.y);
    if (t && d <= 4 && serve(s, t.id)) {
      t.by = 'waiter';
      s.coins += s.up.server;
      say(s, w.x, w.y - 30, '+' + s.up.server);
      w.target = 0;
    }
  }

  // customers
  for (const c of s.customers) {
    const [x, y] = TABLE_SPOTS[c.table];
    // seated (not still walking in) and a cat strolls past
    if (!c.petted && (c.state === 'eating' || (c.state === 'waiting' && patienceMax(s) - c.patience > 1.5))) {
      const cat = s.cats.find(k => free(k) && Math.hypot(k.x - x, k.y - y) < VISIT_REACH);
      if (cat) visit(s, c, cat);
    }
    if (c.state === 'waiting') {
      c.patience -= dt * (hasPerk(s, 'Miso') ? 0.88 : 1);
      if (c.patience <= 0) {
        c.state = 'gone';
        s.lost++;
        // no star is lost for a VIP, or during a rush
        if (!c.vip && !rushing) {
          s.rep = Math.max(0, s.rep - 1);
          say(s, x, y - 40, '😾');
        }
      }
    } else if (c.state === 'eating') {
      c.eat -= dt;
      if (c.eat <= 0) {
        const m = MENU.find(k => k.id === c.item);
        const basePrice = m.price + (s.up.espresso || 0) * 2;
        const speed = 0.5 + 0.5 * Math.max(0, c.patience) / patienceMax(s);
        const liked = (['coffee', 'latte'].includes(c.item) && hasPerk(s, 'Biscuit'))
          || (['cake', 'parfait'].includes(c.item) && hasPerk(s, 'Pudding'));
        const lucky = (s.served + 1) % 8 === 0 && hasPerk(s, 'Waffles');
        const tip = Math.round(basePrice * catBonus(s, c.table) * 0.5 * speed * (liked ? 1.25 : 1)) * (lucky ? 2 : 1);
        const bonus = c.rush && c.item === 'coffee' ? RUSH_BONUS : 0;
        const vip = c.vip && c.patience / patienceMax(s) >= VIP_PATIENCE ? 2 : 1;
        const pay = (basePrice + tip + bonus) * vip;
        s.coins += pay;
        s.petJar = Math.min(5, (s.petJar || 0) + pay * VISIT_SHARE);
        s.served++;
        s.rep++;
        s.best = Math.max(s.best || 0, s.rep);
        c.state = 'gone';
        say(s, x, y - 40, '+' + pay + (tip ? ' 😸' : ''));
        // on the way out, a stop by a cat on the rug
        const cat = !c.petted && s.cats.find(k => free(k) && onRug(k));
        if (cat) visit(s, c, cat);
      }
    }
  }
  s.customers = s.customers.filter(c => c.state !== 'gone');

  for (const f of s.fx) f.age += dt;
  s.fx = s.fx.filter(f => f.age < 1.2);
}
