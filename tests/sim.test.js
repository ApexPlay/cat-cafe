import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newGame, tick, serve, pet, adopt, buy, buyMenu, tableCount, MAX_CATS, findPath, furniture, FEET, IDLE_ZONES, PERCH_SPOTS, TABLE_SPOTS,
  play, snack, normalize, hasPerk, catReach, catBonus, mousePos, PERKS, FAV_TOY, CAT_NAMES, startRush, patienceMax, RUSH_FIRST, RUSH_OFFER, RUSH_TIME, VIP_REP, VIP_EVERY } from '../js/sim.js';
import { route, createActors, syncActors, petterOf } from '../js/actors.js';

// rules stay deterministic and browser-free
const src = readFileSync(new URL('../js/sim.js', import.meta.url), 'utf8');
assert.ok(!/Math\.random|Date\.now|document\.|window\./.test(src));

// same seed, same town
const run = seed => { const s = newGame(seed); for (let i = 0; i < 600; i++) tick(s, 0.1); return JSON.stringify(s); };
assert.equal(run(5), run(5));

// a customer arrives, is served, and pays
let s = newGame(3);
for (let i = 0; i < 60 && !s.customers.length; i++) tick(s, 0.1);
assert.ok(s.customers.length, 'customer arrives');
const c = s.customers[0];
const before = s.coins;
assert.ok(serve(s, c.id));
for (let i = 0; i < 80; i++) tick(s, 0.1);
assert.ok(s.coins > before, 'paid');
assert.equal(s.served, 1);

// ignored customers leave and cost reputation
s = newGame(3);
s.rep = 3;
for (let i = 0; i < 400; i++) tick(s, 0.1);
assert.ok(s.lost > 0 && s.rep < 3);

// petting raises mood
s = newGame(2);
s.cats[0].mood = 10;
pet(s, s.cats[0].id);
assert.equal(s.cats[0].mood, 45);

// buying needs coins and respects limits
s = newGame(1);
assert.ok(!adopt(s) && !buy(s, 'tables') && !buyMenu(s, 'cake'));
s.coins = 100000;
for (let i = 0; i < 10; i++) buy(s, 'tables');
assert.equal(tableCount(s), 8);
while (adopt(s));
assert.equal(s.cats.length, MAX_CATS);

// barista serves on its own
s = newGame(3);
s.up.barista = 5;
for (let i = 0; i < 300; i++) tick(s, 0.1);
assert.ok(s.served > 0 && s.lost === 0);

// server (waiter) walks orders to tables on its own
s = newGame(5);
s.up.server = 3;
for (let i = 0; i < 300; i++) tick(s, 0.1);
assert.ok(s.served > 0 && s.waiter && s.coins > 20);

// new upgrades and menu items work deterministically
s = newGame(4);
s.coins = 5000;
assert.ok(buy(s, 'decor') && buy(s, 'treats') && buy(s, 'espresso'));
assert.ok(buyMenu(s, 'boba') && buyMenu(s, 'parfait'));
s.cats[0].mood = 10;
pet(s, s.cats[0].id);
assert.equal(s.cats[0].mood, 48); // +35 base + 3 from treats Lv.1

// cats sometimes perch on the windowsill or peek from behind the plant, never two on one spot
s = newGame(6);
while (adopt(s) || s.coins < 1000) s.coins = 1000;
const seen = new Set();
for (let i = 0; i < 6000; i++) {
  tick(s, 0.1);
  for (const k of ['sill', 'plant']) assert.ok(s.cats.filter(c => c.spot === k).length <= 1);
  for (const c of s.cats) if (c.spot) seen.add(c.spot);
}
assert.ok(seen.has('sill') && seen.has('plant'));

// nobody walks through furniture
const onFurniture = (boxes, x, y) => boxes.find(([a, b, c, d]) => x > a && x < c && y > b && y < d);
const along = (points, visit) => points.slice(1).forEach(([bx, by], i) => {
  const [ax, ay] = points[i];
  const n = Math.ceil(Math.hypot(bx - ax, by - ay)) || 1;
  for (let k = 0; k <= n; k++) visit(ax + (bx - ax) * k / n, ay + (by - ay) * k / n);
});
for (const up of [{ tables: 0, toys: 0, decor: 0 }, { tables: 2, toys: 2, decor: 3 }, { tables: 4, toys: 5, decor: 5 }]) {
  s = newGame(2);
  Object.assign(s.up, up);
  const boxes = furniture(s);
  const spots = [[150, 80], ...Object.values(PERCH_SPOTS).flat(),
    ...IDLE_ZONES.flatMap(([x0, x1, y0, y1]) => [x0, (x0 + x1) / 2, x1].flatMap(x => [[x, y0], [x, y1]])),
    ...TABLE_SPOTS.slice(0, tableCount(s)).map(([x, y]) => [x + 52, y + 6])];
  for (const a of spots) {
    for (const b of spots) {
      const path = findPath(s, a, b);
      assert.deepEqual(path.at(-1), b);
      along([a, ...path], (x, y) => assert.ok(!onFurniture(boxes, x, y + FEET), `${a} to ${b} crosses at ${x | 0},${y + FEET | 0}`));
    }
  }
  // guests walk in to their own table and nowhere through another one
  for (let t = 0; t < tableCount(s); t++) {
    const [tx, ty] = TABLE_SPOTS[t];
    along(route(t), (x, y) => {
      const hit = onFurniture(boxes, x, y);
      assert.ok(!hit || (hit[0] === tx - 40 && hit[1] === ty - 16), `guest to table ${t + 1} crosses at ${x | 0},${y | 0}`);
    });
  }
}

// cats and the waiter stay off the furniture while they live their day, also from an old save
s = newGame(8);
while (adopt(s) || s.coins < 1000) s.coins = 1000;
Object.assign(s.up, { tables: 4, toys: 2, server: 1 });
for (const c of s.cats) { delete c.path; delete c.via; c.x = 320; c.y = 330; c.tx = 320; c.ty = 330; }
for (let i = 0; i < 6000; i++) {
  tick(s, 0.1);
  const boxes = furniture(s);
  for (const w of [...s.cats, s.waiter]) assert.ok(!onFurniture(boxes, w.x, w.y + FEET), `walked into furniture at ${w.x | 0},${w.y + FEET | 0}`);
}

// no wait below full; a full cat waits 4s, then takes another pet
s = newGame(2);
let cat = s.cats[0];
cat.mood = 10;
assert.ok(pet(s, cat.id) && pet(s, cat.id) && pet(s, cat.id));
assert.equal(cat.mood, 100);
assert.ok(!pet(s, cat.id) && cat.affection === 3);
for (let i = 0; i < 39; i++) tick(s, 0.1);
assert.ok(!pet(s, cat.id) && cat.mood === 100);
for (let i = 0; i < 2; i++) tick(s, 0.1);
assert.ok(pet(s, cat.id));

// a guest pets a passing cat: a heart and a small tip, mood and affection untouched
s = newGame(2);
cat = s.cats[0];
Object.assign(cat, { x: 110, y: 190, tx: 110, ty: 190, pause: 99 });
s.petJar = 1.2;
s.spawn = 99;
s.customers.push({ id: 99, table: 0, state: 'waiting', item: 'coffee', patience: 20, eat: 0 });
tick(s, 0.1);
assert.equal(s.coins, 21);

// the guest is seen to walk over and stroke the cat, which holds still for it
const visitFx = s.fx.find(f => f.visit);
assert.ok(visitFx.guest === 99 && visitFx.cat === cat.id && visitFx.wait > 0);
Object.assign(cat, { pause: 0, tx: 300 });
for (let i = 0; i < 8; i++) tick(s, 0.1);
assert.ok(cat.x === 110 && cat.hold > 0, 'a cat being petted stays put');
const actors = createActors();
syncActors(actors, [], 0.05, false, { ...s, fx: [] });
syncActors(actors, s.customers, 0.05, false, s);
let petted = false;
for (let i = 0; i < 200; i++) {
  syncActors(actors, s.customers, 0.05, false, s);
  petted ||= Boolean(petterOf(actors, cat.id));
}
assert.ok(petted && actors.petters.length === 0, 'the guest pets and then moves on');
assert.ok(s.fx.some(f => f.visit && f.text === '+1'));
assert.ok(cat.affection === 0 && cat.mood < 70);
tick(s, 0.1);
assert.equal(s.coins, 21);

// over a long day guests' tips stay under a tenth of sales, also from an old save
s = newGame(9);
while (adopt(s) || s.coins < 1000) s.coins = 1000;
Object.assign(s.up, { tables: 4, barista: 5 });
for (const k of s.cats) { delete k.rest; delete k.visit; }
delete s.petJar;
let sales = 0, tips = 0, hearts = 0;
const counted = new Set();
for (let i = 0; i < 12000; i++) {
  tick(s, 0.1);
  for (const f of s.fx) {
    if (counted.has(f) || !/^[+♥]/.test(f.text)) continue;
    counted.add(f);
    if (f.visit) { hearts++; tips += parseInt(f.text, 10) || 0; } else sales += parseInt(f.text, 10);
  }
}
assert.ok(hearts > 20 && tips > 0 && tips < sales * 0.1, `${hearts} visits, ${tips} of ${sales}`);

// ---- toys and fish snacks ----
s = newGame(4);
cat = s.cats[0]; // Mochi loves yarn
cat.mood = 30;
assert.equal(play(s, cat.id, 'yarn'), 'fav');
assert.ok(cat.mood === 75 && cat.affection === 2 && cat.glow === 20);
assert.equal(play(s, cat.id, 'mouse'), false, 'one play per wait');
for (let i = 0; i < 201; i++) tick(s, 0.1);
cat.mood = 30;
assert.equal(play(s, cat.id, 'mouse'), 'ok');
assert.ok(cat.mood === 40 && cat.affection === 3);
assert.equal(play(s, cat.id + 99, 'yarn'), false);
cat.playCd = 0;
assert.equal(play(s, cat.id, 'brick'), false);
s.coins = 7;
assert.equal(snack(s, cat.id), false);
assert.ok(s.coins === 7 && cat.mood === 40 && cat.affection === 3);
s.coins = 20;
s.up.treats = 1;
assert.ok(snack(s, cat.id));
assert.ok(s.coins === 12 && cat.mood === 73 && cat.affection === 5);
assert.equal(snack(s, cat.id), false);
for (let i = 0; i < 101; i++) tick(s, 0.1);
cat.mood = 99;
assert.ok(snack(s, cat.id));
assert.equal(cat.mood, 100);
// ten hearts pay once, even when a step jumps over the ten
s = newGame(4);
cat = s.cats[0];
cat.affection = 9;
play(s, cat.id, 'yarn');
assert.ok(cat.affection === 11 && s.coins === 23);

// ---- perks ----
// the same seed with and without one cat's perk (its mood held above or below sulking)
const only = (name, mood) => {
  const g = newGame(6);
  g.cats = [{ ...g.cats[0], name, mood, x: 110, y: 190, tx: 110, ty: 190, pause: 9999 }];
  g.spawn = 99;
  return g;
};
const pair = name => [only(name, 60), only(name, 24)];
const guest = (item, extra = {}) => ({ id: 99, table: 0, state: 'eating', item, patience: 20, eat: 0.05, ...extra });
assert.ok(hasPerk(only('Mochi', 25), 'Mochi') && !hasPerk(only('Mochi', 24), 'Mochi'));
assert.equal(Object.keys(PERKS).join(), CAT_NAMES.join());
assert.ok(CAT_NAMES.every(n => FAV_TOY[n]));

let [on, off] = pair('Mochi');
on.spawn = off.spawn = 0;
tick(on, 0.1);
tick(off, 0.1);
assert.ok(Math.abs(on.spawn - off.spawn * 0.92) < 1e-9, 'Greeter');

for (const [name, item] of [['Biscuit', 'latte'], ['Pudding', 'cake']]) {
  const got = pair(name).map(g => { g.up.espresso = 3; g.cats[0].glow = 99; g.customers.push(guest(item)); tick(g, 0.1); return g.coins; });
  assert.ok(got[0] > got[1], name);
}

[on, off] = pair('Miso');
for (const g of [on, off]) { g.customers.push(guest('coffee', { state: 'waiting' })); tick(g, 1); }
assert.ok(on.customers[0].patience > off.customers[0].patience, 'Calm host');

[on, off] = pair('Tofu');
for (const g of [on, off]) { g.cats.push({ ...g.cats[0], id: 50, name: 'Bean', mood: 60 }); tick(g, 1); }
assert.ok(on.cats[1].mood > off.cats[1].mood && on.cats[0].mood === 60 - 1.1, 'Peacemaker');

[on, off] = pair('Nori');
for (const g of [on, off]) { g.up.barista = 1; g.customers.push(guest('coffee', { state: 'waiting' })); for (let i = 0; i < 54; i++) tick(g, 0.1); }
assert.ok(on.customers[0]?.state !== 'waiting' && off.customers[0].state === 'waiting', 'Shift lead');

const lucky = pair('Waffles').map(g => { g.served = 7; g.cats[0].glow = 99; g.up.espresso = 3; g.customers.push(guest('coffee')); tick(g, 0.1); return g.coins; });
assert.ok(lucky[0] > lucky[1], 'Lucky paw');

[on, off] = pair('Bean');
assert.ok(catReach(on) === 130 && catReach(off) === 100);
for (const g of [on, off]) Object.assign(g.cats[0], { x: TABLE_SPOTS[0][0] + 115, y: TABLE_SPOTS[0][1] });
assert.ok(catBonus(on, 0) > catBonus(off, 0), 'Big purr');

s = newGame(1);
s.coins = 1e6;
for (let i = 0; i < 7; i++) assert.ok(adopt(s));
assert.ok(!adopt(s));

// ---- cats together ----
const couple = seed => {
  const g = newGame(seed);
  g.coins = 1000;
  adopt(g);
  return g;
};
const watch = (seed, seconds, each) => {
  const g = couple(seed);
  const kinds = new Set();
  for (let i = 0; i < seconds * 10; i++) {
    for (const k of g.cats) k.mood = Math.max(k.mood, 80);
    tick(g, 0.1);
    if (g.moment) kinds.add(g.moment.kind);
    each?.(g);
  }
  return { g, kinds };
};
const inside = p => p.x >= 0 && p.x <= 640 && p.y >= 0 && p.y <= 460;
let napped = false;
const day = watch(8, 200, g => {
  assert.ok(g.cats.every(inside) && inside(mousePos(g)));
  if (g.moment?.kind === 'nap' && g.moment.t < 1) napped ||= g.cats.every(k => k.spot === 'bed-nap' && Math.hypot(k.x - k.tx, k.y - k.ty) < 3);
});
assert.equal([...day.kinds].sort().join(), 'chase,nap');
assert.ok(napped, 'both cats reach the rug');
assert.equal(JSON.stringify(watch(8, 200).g), JSON.stringify(day.g));

s = couple(8);
s.nextMoment = 0;
tick(s, 0.1);
assert.ok(s.moment);
assert.ok(pet(s, s.moment.b));
assert.ok(!s.moment && s.cats.every(k => k.spot !== 'bed-nap'));

s = newGame(8);
s.nextMoment = 0;
tick(s, 0.1);
assert.ok(!s.moment && s.nextMoment === 15, 'one cat naps alone');
s = couple(8);
for (const k of s.cats) k.mood = 10;
s.nextMoment = 0;
tick(s, 0.1);
assert.ok(!s.moment);

// ---- old saves ----
s = couple(8);
for (const k of ['nextMoment', 'momentN', 'best']) delete s[k];
s.up = { tables: 2 };
s.rep = 7;
s.moment = { kind: 'nap', a: 1, b: 999, t: 5 };
normalize(s);
assert.ok(s.up.tables === 2 && s.up.treats === 0 && s.best === 7 && s.nextMoment === 75 && !s.moment);
assert.equal(s.coins, couple(8).coins);
for (let i = 0; i < 100; i++) tick(s, 0.1);
assert.ok(s.cats.every(k => Number.isFinite(k.mood) && Number.isFinite(k.x)));

// ---- coffee rush and VIPs ----
function serveAll(s, secs) {
  for (let i = 0; i < secs * 10; i++) {
    for (const c of s.customers) if (c.state === 'waiting') serve(s, c.id);
    tick(s, 0.1);
  }
}

{
  const s = newGame(5);
  assert.equal(startRush(s), false, 'no start before an offer');
  s.spawn = 1e9;
  s.nextRush = 0;
  const { coins, rep } = s;
  tick(s, 0.1);
  assert.equal(s.rush.phase, 'offer');
  for (let i = 0; i < (RUSH_OFFER + 1) * 10; i++) tick(s, 0.1);
  assert.equal(s.rush, null, 'an ignored offer goes away');
  assert.equal(s.coins, coins);
  assert.equal(s.rep, rep);
}

{
  const calm = newGame(5), busy = newGame(5);
  for (const s of [calm, busy]) {
    s.nextRush = 0;
    tick(s, 0.1);
  }
  assert.equal(RUSH_FIRST, 120);
  assert.equal(startRush(busy), true);
  assert.equal(startRush(busy), false);
  const before = [calm.nextId, busy.nextId];
  serveAll(calm, RUSH_TIME - 1);
  serveAll(busy, RUSH_TIME - 1);
  assert.ok(busy.nextId - before[1] > calm.nextId - before[0], 'more guests in a rush');
  serveAll(busy, 2);
  assert.equal(busy.rush, null, 'rush ends');
}

{
  const paid = f => {
    const s = newGame(5);
    s.spawn = 1e9;
    s.customers.push({ id: 1, table: 0, state: 'eating', item: 'coffee', patience: patienceMax(s) * f, eat: 0.05, vip: true });
    const coins = s.coins;
    tick(s, 0.1);
    return s.coins - coins;
  };
  const plain = f => {
    const s = newGame(5);
    s.spawn = 1e9;
    s.customers.push({ id: 1, table: 0, state: 'eating', item: 'coffee', patience: patienceMax(s) * f, eat: 0.05 });
    const coins = s.coins;
    tick(s, 0.1);
    return s.coins - coins;
  };
  assert.equal(paid(0.5), plain(0.5) * 2);
  assert.equal(paid(0.49), plain(0.49));

  const s = newGame(5);
  s.rep = 3;
  s.spawn = 1e9;
  s.customers.push({ id: 1, table: 0, state: 'waiting', item: 'coffee', patience: 0.05, eat: 0, vip: true });
  tick(s, 0.1);
  assert.equal(s.rep, 3, 'a lost VIP keeps the stars');
}

{
  const s = newGame(5);
  s.rep = VIP_REP - 1;
  s.nextVip = 0;
  s.spawn = 0;
  tick(s, 0.1);
  assert.ok(!s.customers[0].vip, 'no VIP below 12 stars');
  s.rep = VIP_REP;
  s.spawn = 0;
  tick(s, 0.1);
  assert.ok(s.customers.some(c => c.vip));
  assert.equal(s.nextVip, VIP_EVERY);
}

console.log('sim tests passed');
