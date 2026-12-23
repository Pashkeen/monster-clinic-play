// Правила игры. Чистый модуль: ни экрана, ни часов, ни внешней случайности.
import { BALANCE as B, MONSTERS, ROOMS, SQUEEZED, TYPES, nightLevel } from './balance.js';

/** Следующее число 0..1 (mulberry32). Состояние генератора — поле holder.rng. */
export function nextRandom(holder) {
  holder.rng = (holder.rng + 0x6d2b79f5) >>> 0;
  let t = holder.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const tally = () => Object.fromEntries(TYPES.map((t) => [t, 0]));

export function createGame(seed = 1, { night = 1 } = {}) {
  const level = nightLevel(night);
  return {
    night: Math.max(1, Math.floor(night) || 1),
    level, // запись ночи из balance.js
    seed: seed >>> 0,
    rng: seed >>> 0,
    time: 0,
    over: false,
    outcome: '', // чем кончилось: 'win' — цель достигнута, 'hearts' — нет сердец, 'time' — нет времени
    won: false,
    stars: 0,
    hearts: level.hearts,
    score: 0,
    streak: 0,
    bestStreak: 0,
    cured: 0,
    fled: 0, // все потерянные: убежали в панике или ушли от двери
    curedBy: tally(), // то же по видам
    fledBy: tally(),
    seats: new Array(level.seats).fill(null),
    // closed — сколько секунд ещё на ремонте, repairAt — когда ремонт по расписанию
    rooms: ROOMS.map((icon) => ({
      icon, monster: null, elapsed: 0, duration: 0, closed: 0,
      repairAt: level.repair && level.repair.room === icon ? level.repair.first : Infinity,
    })),
    arrivals: 0,
    nextArrivalAt: B.firstArrivalTimes[0],
    lastType: '',
    sameInRow: 0,
    nextId: 1,
    events: [],
  };
}

export function drainEvents(state) {
  const events = state.events;
  state.events = [];
  return events;
}

function emit(state, type, monster, extra) {
  state.events.push({ type, id: monster ? monster.id : 0, monster: monster ? monster.type : '', ...extra });
}

/**
 * Чего боится сидящий на месте index: тип соседа, 'squeezed' или '' (спокоен).
 * Старшинство: кто пугает всех, затем «свой» страх, затем теснота.
 */
export function fearCause(seats, index) {
  const m = seats[index];
  if (!m) return '';
  const rule = MONSTERS[m.type];
  const left = seats[index - 1];
  const right = seats[index + 1];
  const scary = (n) => Boolean(n && n.type !== m.type && MONSTERS[n.type].scaresAll);
  const feared = (n) => Boolean(n && rule.fears && rule.fears.includes(n.type));
  if (scary(left)) return left.type;
  if (scary(right)) return right.type;
  if (feared(left)) return left.type;
  if (feared(right)) return right.type;
  return rule.crowd && left && right ? SQUEEZED : '';
}

export function countScared(seats) {
  let n = 0;
  for (let i = 0; i < seats.length; i++) if (fearCause(seats, i)) n++;
  return n;
}

function refreshFear(state) {
  for (let i = 0; i < state.seats.length; i++) {
    const m = state.seats[i];
    if (!m) continue;
    const cause = fearCause(state.seats, i);
    const scared = cause !== '';
    const changed = scared !== m.scared;
    m.fear = cause;
    m.scared = scared;
    if (changed) emit(state, scared ? 'scared' : 'calm', m, { seat: i, of: cause });
  }
}

/** Отнять терпение, но не опустить ниже порога (и не поднять того, кто уже ниже). */
function drain(monster, amount, floor) {
  monster.patience = Math.min(monster.patience, Math.max(floor, monster.patience - amount));
}

function loseHeart(state, type) {
  state.hearts = Math.max(0, state.hearts - 1);
  state.streak = 0;
  state.fled++;
  state.fledBy[type]++;
}

function pickType(state) {
  const { types, newcomer, weights = {} } = state.level;
  const options = state.sameInRow >= B.maxSameInRow ? types.filter((t) => t !== state.lastType) : types;
  const weight = (t) => weights[t] || (t === newcomer ? B.newcomerWeight : 1);
  let roll = nextRandom(state) * options.reduce((sum, t) => sum + weight(t), 0);
  for (const t of options) {
    roll -= weight(t);
    if (roll < 0) return t;
  }
  return options[options.length - 1];
}

function arrive(state) {
  const { first, start, end } = state.level;
  const type = first[state.arrivals] || pickType(state);
  state.sameInRow = type === state.lastType ? state.sameInRow + 1 : 1;
  state.lastType = type;
  state.arrivals++;

  const monster = { id: state.nextId++, type, patience: 1, scared: false, fear: '' };
  const seat = state.seats.indexOf(null);
  if (seat >= 0) {
    state.seats[seat] = monster;
    emit(state, 'arrive', monster, { seat });
    refreshFear(state);
  } else {
    loseHeart(state, type);
    emit(state, 'turnedAway', monster, { hearts: state.hearts });
  }

  if (state.arrivals < B.firstArrivalTimes.length) {
    state.nextArrivalAt = B.firstArrivalTimes[state.arrivals];
  } else {
    const k = Math.min(1, state.nextArrivalAt / state.level.seconds);
    const base = start + (end - start) * k;
    state.nextArrivalAt += base * (1 + (nextRandom(state) * 2 - 1) * B.arrivalJitter);
  }
}

function panic(state, seat) {
  const monster = state.seats[seat];
  state.seats[seat] = null;
  loseHeart(state, monster.type);
  emit(state, 'panic', monster, { seat, hearts: state.hearts });
  for (const other of state.seats) if (other) drain(other, B.panicSplash, B.panicFloor);
  refreshFear(state);
}

function cure(state, index) {
  const room = state.rooms[index];
  const monster = room.monster;
  room.monster = null;
  room.elapsed = 0;
  const mult = 1 + B.streakStep * Math.min(state.streak, B.streakMax);
  const points = Math.round((B.curePoints + B.speedPoints * monster.patience) * mult);
  state.score += points;
  state.streak++;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  state.cured++;
  state.curedBy[monster.type]++;
  emit(state, 'cured', monster, { room: index, points, streak: state.streak });
}

/** Сколько уже засчитано в цель ночи. */
export function goalProgress(state) {
  const { goal } = state.level;
  return goal.kind === 'cureType' ? state.curedBy[goal.type] : state.cured;
}

/** Ремонт по расписанию: занятый кабинет закрывается, как только пациент вышел. */
function stepRepair(state, index, step) {
  const room = state.rooms[index];
  if (room.closed > 0) {
    room.closed = Math.max(0, room.closed - step);
    if (room.closed === 0) emit(state, 'repairEnd', null, { room: index });
  } else if (state.time >= room.repairAt && !room.monster) {
    room.closed = state.level.repair.seconds;
    room.repairAt += state.level.repair.every;
    emit(state, 'repairStart', null, { room: index });
  }
}

function finish(state, outcome) {
  state.over = true;
  state.outcome = outcome;
  state.won = outcome === 'win';
  if (!state.won) state.stars = 0;
  else if (state.fled <= B.threeStarsMaxFled) state.stars = 3;
  else if (state.fled <= B.twoStarsMaxFled) state.stars = 2;
  else state.stars = 1;
  emit(state, 'end', null, { outcome, stars: state.stars });
}

export function update(state, dt) {
  if (state.over || !(dt > 0)) return;
  const step = Math.min(dt, B.maxStep, state.level.seconds - state.time);
  state.time += step;

  for (let i = 0; i < state.rooms.length; i++) {
    const room = state.rooms[i];
    if (room.monster) {
      room.elapsed += step;
      if (room.elapsed >= room.duration - 1e-9) {
        cure(state, i);
        if (goalProgress(state) >= state.level.goal.count) return finish(state, 'win');
      }
    }
    stepRepair(state, i, step);
  }

  const loss = step / B.patienceSeconds;
  for (const m of state.seats) if (m) m.patience -= m.scared ? loss * B.scaredRate : loss;
  for (let i = 0; i < state.seats.length; i++) {
    const m = state.seats[i];
    if (m && m.patience <= 1e-9) {
      panic(state, i);
      if (state.hearts === 0) return finish(state, 'hearts');
    }
  }

  while (state.nextArrivalAt <= state.time && state.time < state.level.seconds) {
    arrive(state);
    if (state.hearts === 0) return finish(state, 'hearts');
  }

  if (state.time >= state.level.seconds - 1e-9) finish(state, 'time');
}

function seatOf(state, monsterId) {
  for (let i = 0; i < state.seats.length; i++) if (state.seats[i] && state.seats[i].id === monsterId) return i;
  return -1;
}

export function moveToRoom(state, monsterId, roomIndex) {
  const seat = seatOf(state, monsterId);
  const room = state.rooms[roomIndex];
  if (state.over || seat < 0 || !room) return false;
  const monster = state.seats[seat];
  if (room.closed > 0) { // ремонт: никого не пускаем и никого не штрафуем
    emit(state, 'roomClosed', monster, { room: roomIndex, seat });
    return false;
  }
  if (room.icon !== MONSTERS[monster.type].room) {
    drain(monster, B.wrongRoomCost, B.wrongRoomFloor);
    emit(state, 'wrongRoom', monster, { room: roomIndex, seat });
    return false;
  }
  if (room.monster) {
    emit(state, 'roomBusy', monster, { room: roomIndex, seat });
    return false;
  }
  state.seats[seat] = null;
  monster.scared = false;
  monster.fear = '';
  room.monster = monster;
  room.elapsed = 0;
  room.duration = MONSTERS[monster.type].treat;
  emit(state, 'enter', monster, { room: roomIndex, seat });
  refreshFear(state);
  return true;
}

export function moveToSeat(state, monsterId, seatIndex) {
  const from = seatOf(state, monsterId);
  if (state.over || from < 0 || from === seatIndex) return false;
  if (!Number.isInteger(seatIndex) || seatIndex < 0 || seatIndex >= state.seats.length) return false;
  const monster = state.seats[from];
  state.seats[from] = state.seats[seatIndex];
  state.seats[seatIndex] = monster;
  emit(state, 'seat', monster, { seat: seatIndex, from });
  refreshFear(state);
  return true;
}
