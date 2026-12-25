// Where guests are on screen. The sim seats them at once; this only adds the walk in and out,
// so it never delays play.
import { TABLE_SPOTS, W, FEET, PET_TIME, furniture, findPath } from './sim.js';

const DOOR = [250, 84];
const AISLE_Y = 98;
const WALK_IN = 0.8;
const SIT = 0.15;
const BUBBLE_AT = 0.45;
const BUBBLE_POP = 0.2;
const FADE_IN = 0.15;
const FADE_OUT = 0.2;
const BESIDE = 31;      // how far from the cat a guest crouches
const HOME_SPEED = 170; // px/s from the cat to the door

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
  return { seats: new Map(), ghosts: [], petters: [], seen: new WeakSet(), primed: false };
}

// door -> along the aisle to the gap beside the table's column -> down the gap -> seat
export function route(table) {
  const [x, y] = TABLE_SPOTS[table];
  const gap = x < 200 ? 180 : x < 450 ? 320 : 460;
  return [DOOR, [DOOR[0], AISLE_Y], [gap, AISLE_Y], [gap, y + 8], [x, y]];
}

const legLengths = points => points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));

// The way between two spots on the floor, round the furniture
function walkway(s, [ax, ay], [bx, by]) {
  return [[ax, ay], ...findPath(s, [ax, ay - FEET], [bx, by - FEET]).map(([x, y]) => [x, y + FEET])];
}

// A guest leaves the table to stroke a cat: beside it on the near side if there is room there
function petter(s, seat, id, f, cat) {
  const [x, y] = TABLE_SPOTS[seat.table];
  const near = x < cat.x ? -1 : 1;
  const boxes = furniture(s);
  const open = side => {
    const px = cat.x + side * BESIDE;
    const py = cat.y + FEET;
    return px > 14 && px < W - 14 && !boxes.some(([a, b, c, d]) => px > a - 8 && px < c + 8 && py > b - 4 && py < d + 4);
  };
  const side = open(near) || !open(-near) ? near : -near;
  return {
    guest: snapshot({ id, item: seat.item }, 'waiting'), table: seat.table, cat, side,
    out: walkway(s, [x, y], [cat.x + side * BESIDE, cat.y + FEET]),
    walk: f.wait, t: 0, x, y, dir: 1, mood: 'arrive', alpha: 1, stroke: 0,
    leaving: false, happy: true, home: null,
  };
}

// where the petter is now; false once they are back in their chair or out of the door
function movePetter(s, p, dt) {
  p.t += dt;
  const done = p.walk + PET_TIME;
  if (p.t < p.walk) {
    p.mood = 'arrive';
    Object.assign(p, along(p.out, p.t / p.walk));
    return true;
  }
  if (p.t < done) {
    const end = p.out[p.out.length - 1];
    Object.assign(p, { x: end[0], y: end[1], dir: -p.side, mood: 'pet', stroke: (p.t - p.walk) / PET_TIME });
    return true;
  }
  if (!p.leaving) {
    const u = (p.t - done) / p.walk;
    p.mood = 'arrive';
    Object.assign(p, along([...p.out].reverse(), u));
    return u < 1;
  }
  if (!p.home) {
    p.home = [...walkway(s, [p.x, p.y], [DOOR[0], AISLE_Y]), DOOR];
    p.homeStart = p.t - dt;
    p.homeTime = legLengths(p.home).reduce((a, b) => a + b, 0) / HOME_SPEED;
  }
  const left = p.t - p.homeStart;
  p.mood = p.happy ? 'happy' : 'unhappy';
  p.alpha = left < p.homeTime ? 1 : 1 - (left - p.homeTime) / FADE_OUT;
  Object.assign(p, along(p.home, left / p.homeTime));
  return p.alpha > 0;
}

// point at fraction u of the whole route, and which way the walker faces there
function along(points, u) {
  const lengths = legLengths(points);
  let left = Math.max(0, Math.min(1, u)) * lengths.reduce((a, b) => a + b, 0);
  let i = 0;
  while (i < lengths.length - 1 && left > lengths[i]) left -= lengths[i++];
  const [ax, ay] = points[i];
  const [bx, by] = points[i + 1];
  const k = lengths[i] ? Math.min(1, left / lengths[i]) : 1;
  return { x: ax + (bx - ax) * k, y: ay + (by - ay) * k, dir: bx < ax ? -1 : 1 };
}

const snapshot = (c, state) => ({ id: c.id, state, item: c.item, f: 1, charmed: false, reach: null });

export function syncActors(actors, customers, dt, reduced, s) {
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

  // guests who have just gone over to a cat (nobody does with reduced motion or after time away)
  for (const f of s ? s.fx : []) {
    if (!f.visit || actors.seen.has(f)) continue;
    actors.seen.add(f);
    if (!actors.primed || reduced || dt > 0.5) continue;
    const seat = actors.seats.get(f.guest);
    const cat = s.cats.find(c => c.id === f.cat);
    if (!seat || !cat) continue;
    actors.ghosts = actors.ghosts.filter(g => g.guest.id !== f.guest);
    actors.petters.push(petter(s, seat, f.guest, f, cat));
  }

  for (const [id, seat] of actors.seats) {
    if (present.has(id)) continue;
    actors.seats.delete(id);
    effects.delete(id);
    // someone who never sat down just disappears
    const away = actors.petters.find(p => p.guest.id === id);
    if (away) {
      away.leaving = true;
      away.happy = seat.state === 'eating';
      continue;
    }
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
  actors.petters = reduced ? [] : actors.petters.filter(p => movePetter(s, p, dt));
  actors.primed = true;
}

export function seatState(actors, id) {
  const seat = actors.seats.get(id) || { seated: true, x: 0, y: 0, dir: 1, bubble: 1 };
  // the chair is empty while its guest is over with a cat
  return actors.petters.some(p => p.guest.id === id) ? { ...seat, seated: false } : seat;
}

export function ghostList(actors) {
  return actors.petters.length ? actors.ghosts.concat(actors.petters) : actors.ghosts;
}

// the guest stroking this cat right now, if any
export function petterOf(actors, catId) {
  return actors.petters.find(p => p.cat.id === catId && p.mood === 'pet');
}
