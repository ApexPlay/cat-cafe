// Where each guest is drawn. No walking yet: guests are seated at once.
import { TABLE_SPOTS } from './sim.js';

export function createActors() {
  return { seats: new Map(), ghosts: [], primed: false };
}

export function syncActors(actors, customers, dt, reduced) {
  const ids = new Set();
  for (const c of customers) {
    ids.add(c.id);
    if (!actors.seats.has(c.id)) {
      const [x, y] = TABLE_SPOTS[c.table];
      actors.seats.set(c.id, { seated: true, x, y, dir: 1, bubble: 1 });
    }
  }
  for (const id of actors.seats.keys()) {
    if (!ids.has(id)) actors.seats.delete(id);
  }
  actors.primed = true;
}

export function seatState(actors, id) {
  return actors.seats.get(id) || { seated: true, x: 0, y: 0, dir: 1, bubble: 1 };
}

// [{guest, x, y, dir, mood, alpha}]
export function ghostList(actors) {
  return actors.ghosts;
}
