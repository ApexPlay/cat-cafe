import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { THEMES, ownsTheme, buyTheme, setTheme, lookOf } from '../js/themes.js';

const state = extra => ({ coins: 5000, rep: 30, ...extra });

// star and coin gates
assert.equal(buyTheme(state({ rep: 29 }), 'autumn'), false);
assert.equal(buyTheme(state({ coins: 399 }), 'autumn'), false);
assert.equal(buyTheme(state(), 'nope'), false);
let s = state({ coins: 400 });
assert.equal(buyTheme(s, 'autumn'), true);
assert.deepEqual([s.coins, s.theme, s.themes], [0, 'autumn', ['autumn']]);

// no double charge
s.coins = 1000;
assert.equal(buyTheme(s, 'autumn'), true);
assert.equal(s.coins, 1000);

// switching needs ownership
assert.equal(setTheme(s, 'winter'), false);
assert.equal(s.theme, 'autumn');
assert.equal(setTheme(s, 'cream'), true);
assert.equal(setTheme(s, 'autumn'), true);
assert.equal(setTheme(s, 'toString'), false);

// Bookshop is free at Legend
assert.equal(ownsTheme(state({ rep: 59 }), 'bookshop'), false);
s = state({ rep: 60, coins: 0 });
assert.equal(buyTheme(s, 'bookshop'), true);
assert.equal(s.coins, 0);
assert.equal(lookOf(s).theme, 'bookshop');
assert.equal(THEMES.bookshop.cost, 1000);

// old or odd saves give Cream
assert.deepEqual(lookOf({ rep: 0 }), { theme: 'cream', tier: 0 });
assert.equal(lookOf({ rep: 40, theme: 'gone' }).theme, 'cream');
assert.equal(lookOf({ rep: 40, theme: 'winter' }).theme, 'cream');

// award tiers, and the best count survives a rep drop
for (const [rep, tier] of [[5, 0], [6, 1], [11, 1], [12, 2], [20, 3], [30, 4], [45, 5], [59, 5], [60, 6]]) {
  assert.equal(lookOf({ rep }).tier, tier, `tier at ${rep}`);
}
assert.equal(lookOf({ rep: 3, best: 12 }).tier, 2);

const src = readFileSync(new URL('../js/themes.js', import.meta.url), 'utf8');
assert.doesNotMatch(src, /Math\.random|Date\.now|document\.|window\./);

console.log('themes: all passed');
