import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newGame, tick, serve, pet, adopt, buy, buyMenu, tableCount, MAX_CATS, findPath, furniture, FEET, IDLE_ZONES, PERCH_SPOTS, TABLE_SPOTS } from '../js/sim.js';
import { route } from '../js/actors.js';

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

console.log('sim tests passed');
