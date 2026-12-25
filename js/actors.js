// Where guests are on screen. The sim seats them at once; this only adds the walk in and out,
// so it never delays play.
import { TABLE_SPOTS } from './sim.js';

const DOOR = [250, 84];
const AISLE_Y = 98;
const WALK_IN = 0.8;
const SIT = 0.15;
const BUBBLE_AT = 0.45;
const BUBBLE_POP = 0.2;
const FADE_IN = 0.15;
const FADE_OUT = 0.2;

// sit squash and fade-in per guest id, read by people.js while drawing a seated guest
const effects = new Map();

export function squashOf(id) {
  const e = effects.get(id);
  return e && e.squash ? e.squash : 0;
}

export function fadeOf(id) {
  const e = effects.get(id);
  return e && e.fade != null ? e.fade : 1;
}

export function createActors() {
  return { seats: new Map(), ghosts: [], primed: false };
}

// door -> along the aisle to the gap beside the table's column -> down the gap -> seat
export function route(table) {
  const [x, y] = TABLE_SPOTS[table];
  const gap = x < 200 ? 180 : x < 450 ? 320 : 460;
  return [DOOR, [DOOR[0], AISLE_Y], [gap, AISLE_Y], [gap, y + 8], [x, y]];
}

// point at fraction u of the whole route, and which way the walker faces there
function along(points, u) {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  let left = Math.max(0, Math.min(1, u)) * lengths.reduce((a, b) => a + b, 0);
  let i = 0;
  while (i < lengths.length - 1 && left > lengths[i]) left -= lengths[i++];
  const [ax, ay] = points[i];
  const [bx, by] = points[i + 1];
  const k = lengths[i] ? Math.min(1, left / lengths[i]) : 1;
  return { x: ax + (bx - ax) * k, y: ay + (by - ay) * k, dir: bx < ax ? -1 : 1 };
}

const snapshot = (c, state) => ({ id: c.id, state, item: c.item, f: 1, charmed: false, reach: null });

export function syncActors(actors, customers, dt, reduced) {
  const present = new Set();
  let added = 0;
  for (const c of customers) {
    if (c.state === 'gone') continue;
    present.add(c.id);
    if (!actors.seats.has(c.id)) added++;
  }
  let removed = 0;
  for (const id of actors.seats.keys()) if (!present.has(id)) removed++;
  // first frame, a jump after time away, or reduced motion: nobody walks
  const instant = !actors.primed || reduced || dt > 0.5 || added > 2 || removed > 2;

  for (const c of customers) {
    if (c.state === 'gone') continue;
    let seat = actors.seats.get(c.id);
    if (!seat) {
      const [x, y] = TABLE_SPOTS[c.table];
      seat = { seated: instant, x, y, dir: 1, bubble: instant ? 1 : 0, t: 0, table: c.table, instant };
      actors.seats.set(c.id, seat);
      if (instant) effects.set(c.id, { fade: 0 });
      else actors.ghosts.push({ guest: snapshot(c, 'waiting'), x: DOOR[0], y: DOOR[1], dir: 1, mood: 'arrive', alpha: 0, t: 0, route: route(c.table) });
    } else {
      seat.t += dt;
    }
    seat.state = c.state;
    seat.item = c.item;

    if (seat.instant) {
      const fade = Math.min(1, seat.t / FADE_IN);
      if (fade < 1) effects.set(c.id, { fade });
      else effects.delete(c.id);
      continue;
    }
    // served before arriving: snap into the chair
    const served = c.state === 'eating';
    if (served && !seat.seated) seat.t = Math.max(seat.t, WALK_IN);
    seat.seated = seat.t >= WALK_IN;
    seat.bubble = served ? 1 : Math.max(0, Math.min(1, (seat.t - BUBBLE_AT) / BUBBLE_POP));
    const sit = (seat.t - WALK_IN) / SIT;
    if (sit >= 0 && sit < 1) effects.set(c.id, { squash: Math.sin(sit * Math.PI) });
    else effects.delete(c.id);
  }

  for (const [id, seat] of actors.seats) {
    if (present.has(id)) continue;
    actors.seats.delete(id);
    effects.delete(id);
    // someone who never sat down just disappears
    if (instant) continue;
    const happy = seat.state === 'eating';
    const points = route(seat.table).reverse();
    actors.ghosts = actors.ghosts.filter(g => g.guest.id !== id);
    actors.ghosts.push({
      guest: snapshot({ id, item: seat.item }, happy ? 'eating' : 'waiting'),
      x: points[0][0], y: points[0][1], dir: 1,
      mood: happy ? 'happy' : 'unhappy', alpha: 1, t: 0,
      walk: happy ? 1 : 0.8, route: points,
    });
  }

  actors.ghosts = actors.ghosts.filter(g => {
    g.t += dt;
    const arriving = g.mood === 'arrive';
    if (arriving) {
      const seat = actors.seats.get(g.guest.id);
      if (!seat || seat.seated || reduced) return false;
      g.alpha = Math.min(1, seat.t / 0.1);
      Object.assign(g, along(g.route, seat.t / WALK_IN));
      return true;
    }
    if (reduced || g.t >= g.walk + FADE_OUT) return false;
    g.alpha = g.t < g.walk ? 1 : 1 - (g.t - g.walk) / FADE_OUT;
    Object.assign(g, along(g.route, g.t / g.walk));
    return true;
  });
  actors.primed = true;
}

export function seatState(actors, id) {
  return actors.seats.get(id) || { seated: true, x: 0, y: 0, dir: 1, bubble: 1 };
}

export function ghostList(actors) {
  return actors.ghosts;
}
