// Room looks: themes bought with coins, and awards earned by stars. Pure; art.js draws them.
export const THEMES_FROM = 30; // Haven: the theme list is shown from here
export const LEGEND = 60;
export const AWARD_STARS = [6, 12, 20, 30, 45, LEGEND]; // award tiers 1-6
export const THEMES = {
  cream: { name: 'Cream', cost: 0 },
  autumn: { name: 'Rainy Autumn', cost: 400 },
  winter: { name: 'Winter Snow', cost: 700 },
  bookshop: { name: 'Bookshop', cost: 1000, freeAt: LEGEND },
};

const starsOf = s => s.best || s.rep || 0;
const known = id => Object.hasOwn(THEMES, id);
const freeFor = (s, id) => THEMES[id].cost === 0 || starsOf(s) >= (THEMES[id].freeAt ?? Infinity);

export const ownsTheme = (s, id) => known(id) && (freeFor(s, id) || !!s.themes?.includes(id));

export function setTheme(s, id) {
  if (!ownsTheme(s, id)) return false;
  s.theme = id;
  return true;
}

// Buys (once) and puts it on. An owned theme is just put on, free.
export function buyTheme(s, id) {
  if (!known(id)) return false;
  if (!ownsTheme(s, id)) {
    if (starsOf(s) < THEMES_FROM || s.coins < THEMES[id].cost) return false;
    s.coins -= THEMES[id].cost;
    s.themes = [...(s.themes || []), id];
  }
  return setTheme(s, id);
}

export function lookOf(s) {
  const theme = ownsTheme(s, s.theme) ? s.theme : 'cream';
  const tier = AWARD_STARS.filter(n => starsOf(s) >= n).length;
  return { theme, tier };
}
