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
// Spots cats climb to: on the windowsill, or behind the corner plant
export const PERCH_SPOTS = { sill: [[490, 58], [522, 58]], plant: [[562, 78]], bed: [[440, 382]], bed2: [[455, 102]], bed3: [[595, 114]] };
export const WAITER_HOME = [150, 80];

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

// Click on a cat: pet it. Returns true when it was petted.
export function pet(s, id) {
  const cat = s.cats.find(k => k.id === id);
  if (!cat) return false;
  const treatsLv = s.up.treats || 0;
  cat.mood = Math.min(100, cat.mood + 12 + treatsLv * 3);
  cat.affection++;
  cat.pause = 1.5;
  const [px, py] = [cat.x, cat.y - 22];
  say(s, px, py, '♥');
  if (cat.affection % 10 === 0) {
    const bonus = 3 + treatsLv;
    s.coins += bonus;
    say(s, px, py - 14, '+' + bonus);
  }
  return true;
}

// Happy cats near a table raise the tip.
export function catBonus(s, table) {
  const [tx, ty] = TABLE_SPOTS[table];
  let b = 0;
  for (const c of s.cats) {
    if (Math.hypot(c.x - tx, c.y - ty) < PET_REACH + 10) b += c.mood / 100;
  }
  const decorMult = 1 + (s.up.decor || 0) * 0.1;
  return Math.min(b * decorMult, 3.0);
}

export function tick(s, dt) {
  s.time += dt;

  // cats
  const decay = 1.1 - s.up.toys * 0.15;
  for (const c of s.cats) {
    c.mood = Math.max(0, c.mood - decay * dt);
    c.pause -= dt;
    const d = Math.hypot(c.tx - c.x, c.ty - c.y);
    if (d < 3) {
      if (c.pause <= 0) {
        // sometimes climb to the windowsill or peek out from behind the corner plant
        const roll = rng(s);
        const taken = k => s.cats.some(o => o !== c && o.spot === k);
        const spotRoll = roll < 0.12 && !taken('sill') ? 'sill' : roll < 0.22 && !taken('plant') ? 'plant' : roll < 0.34 && !taken('bed') ? 'bed' : roll < 0.46 && !taken('bed2') ? 'bed2' : roll < 0.58 && !taken('bed3') ? 'bed3' : null;
        c.spot = spotRoll;
        if (spotRoll) {
          const [sx, sy] = PERCH_SPOTS[spotRoll][Math.floor(rng(s) * PERCH_SPOTS[spotRoll].length)];
          c.tx = sx;
          c.ty = sy;
          // long enough to walk there (about 34px/s) and then stay a while
          c.pause = Math.hypot(sx - c.x, sy - c.y) / 30 + (spotRoll.startsWith('bed') ? 16 : 6) + rng(s) * 6;
        } else {
          // pick a wander spot, preferring open floor away from the tables
          for (let tries = 0; tries < 5; tries++) {
            c.tx = 40 + rng(s) * (W - 80);
            c.ty = 90 + rng(s) * (H - 140);
            if (!TABLE_SPOTS.some(([x, y]) => Math.abs(c.tx - x) < 52 && Math.abs(c.ty - y) < 34)) break;
          }
          c.pause = 1 + rng(s) * 4;
        }
      }
    } else if (c.pause <= 0 || d > 3) {
      const sp = (c.mood > 20 ? 34 : 18) * dt;
      c.x += (c.tx - c.x) / d * Math.min(sp, d);
      c.y += (c.ty - c.y) / d * Math.min(sp, d);
    }
  }

  // customers arrive
  s.spawn -= dt;
  if (s.spawn <= 0) {
    const t = freeTable(s);
    if (t >= 0) {
      const item = s.menu[Math.floor(rng(s) * s.menu.length)];
      s.customers.push({ id: s.nextId++, table: t, state: 'waiting', item, patience: patienceMax(s), eat: 0 });
    }
    const pace = Math.max(1.8, 7 - s.rep * 0.05 - tableCount(s) * 0.2 - (s.up.decor || 0) * 0.35);
    s.spawn = pace + rng(s) * 3;
  }

  // barista serves the longest waiting order
  if (s.up.barista > 0) {
    s.baristaClock += dt;
    const every = 7 - s.up.barista;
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
    const [gx, gy] = t ? [TABLE_SPOTS[t.table][0] + 34, TABLE_SPOTS[t.table][1] + 6] : [320 + Math.sin(s.time * 0.35) * 190, 208];
    const d = Math.hypot(gx - w.x, gy - w.y);
    const step = (60 + s.up.server * 18) * dt * (t ? 1 : 0.5);
    w.moving = d > 1;
    if (d > 1) {
      w.x += (gx - w.x) / d * Math.min(step, d);
      w.y += (gy - w.y) / d * Math.min(step, d);
      w.dir = gx >= w.x ? 1 : -1;
    }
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
    if (c.state === 'waiting') {
      c.patience -= dt;
      if (c.patience <= 0) {
        c.state = 'gone';
        s.rep = Math.max(0, s.rep - 1);
        s.lost++;
        say(s, x, y - 40, '😾');
      }
    } else if (c.state === 'eating') {
      c.eat -= dt;
      if (c.eat <= 0) {
        const m = MENU.find(k => k.id === c.item);
        const basePrice = m.price + (s.up.espresso || 0) * 2;
        const rush = 0.5 + 0.5 * Math.max(0, c.patience) / patienceMax(s);
        const tip = Math.round(basePrice * catBonus(s, c.table) * 0.5 * rush);
        const pay = basePrice + tip;
        s.coins += pay;
        s.served++;
        s.rep++;
        c.state = 'gone';
        say(s, x, y - 40, '+' + pay + (tip ? ' 😸' : ''));
      }
    }
  }
  s.customers = s.customers.filter(c => c.state !== 'gone');

  for (const f of s.fx) f.age += dt;
  s.fx = s.fx.filter(f => f.age < 1.2);
}
