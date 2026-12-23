import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newGame, tick, serve, pet, adopt, buy, buyMenu, tableCount, MAX_CATS } from '../js/sim.js';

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
assert.equal(s.cats[0].mood, 22);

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
assert.equal(s.cats[0].mood, 25); // +12 base + 3 from treats Lv.1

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

console.log('sim tests passed');
