// Боты для проверки баланса (tests/bot.test.js) и показа смены на экране (?bot=careful).
import { MONSTERS } from './balance.js';
import { countScared, moveToRoom, moveToSeat, nextRandom } from './sim.js';

const EVERY = { idle: Infinity, careless: 1.5, careful: 0.7 };

export function createBot(kind, seed = 1) {
  if (!(kind in EVERY)) return null;
  return { kind, every: EVERY[kind], wait: EVERY[kind], rng: (seed ^ 0x9e3779b9) >>> 0 };
}

const roomFor = (state, monster) => state.rooms.findIndex((r) => r.icon === MONSTERS[monster.type].room);

const isOpen = (room) => !room.monster && !room.closed;

function careless(bot, state) {
  const waiting = state.seats.filter(Boolean);
  if (!waiting.length) return;
  const m = waiting[Math.floor(nextRandom(bot) * waiting.length)];
  const room = roomFor(state, m);
  if (isOpen(state.rooms[room])) moveToRoom(state, m.id, room);
}

function careful(state) {
  let best = null;
  for (const m of state.seats) {
    if (!m || !isOpen(state.rooms[roomFor(state, m)])) continue;
    if (!best || m.patience < best.patience) best = m;
  }
  if (best) {
    moveToRoom(state, best.id, roomFor(state, best));
    return;
  }
  let fewest = countScared(state.seats);
  let from = -1;
  let to = -1;
  const seats = state.seats.slice();
  for (let i = 0; i < seats.length; i++) {
    for (let j = 0; j < seats.length; j++) {
      if (i === j || !seats[i]) continue;
      [seats[i], seats[j]] = [seats[j], seats[i]];
      const n = countScared(seats);
      [seats[i], seats[j]] = [seats[j], seats[i]];
      if (n < fewest) {
        fewest = n;
        from = i;
        to = j;
      }
    }
  }
  if (from >= 0) moveToSeat(state, seats[from].id, to);
}

export function stepBot(bot, state, dt) {
  if (state.over) return;
  bot.wait -= dt;
  if (bot.wait > 0) return;
  bot.wait += bot.every;
  if (bot.kind === 'careless') careless(bot, state);
  else if (bot.kind === 'careful') careful(state);
}
