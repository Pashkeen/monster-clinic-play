// Экранная сторона смены: где монстр нарисован, как летит, приседает и пугается.
// Правила (sim.js) знают только место; всё плавное живёт здесь. DOM не нужен.
import { MONSTERS, SQUEEZED } from './balance.js';
import { createPose } from './draw/monsters.js';
import { breakHeart, burst, clearFx, createFx, dust, floatText, fluff, scrap, spawn, stepFx } from './draw/effects.js';

const FINGER = 0.6; // за какую долю роста держим монстра

export function createView() {
  return {
    actors: [],
    fx: createFx(),
    time: 0,
    shake: 0,
    door: 0,
    crack: [9, 9, 9, 9, 9, 9, 9, 9], // сколько секунд назад треснуло сердце i
    rooms: [0, 1, 2].map(() => ({ curtain: 0, nope: 0, busy: 0, hot: 0 })),
    score: 0,
    scorePop: 0,
    goalPop: 0, // счётчик цели только что вырос
    party: false, // цель достигнута: все на скамье радуются
    held: 0, // id монстра под пальцем
    selected: 0, // id выбранного нажатием
    dragging: false,
    px: 0,
    py: 0,
    hoverRoom: -1,
    hoverSeat: -1,
  };
}

export function resetView(v) {
  v.actors.length = 0;
  clearFx(v.fx);
  v.crack.fill(9);
  v.party = false;
  v.score = v.scorePop = v.goalPop = v.shake = v.door = 0;
  for (const r of v.rooms) r.curtain = r.nope = r.busy = r.hot = 0;
  releaseHeld(v);
  v.selected = 0;
}

export function releaseHeld(v) {
  v.held = 0;
  v.dragging = false;
  v.hoverRoom = v.hoverSeat = -1;
}

export function findActor(v, id) {
  for (const a of v.actors) if (a.id === id) return a;
  return null;
}

function addActor(v, monster, type, id, L) {
  const a = {
    id, type, m: monster, mode: 'bench', t: 0,
    x: L.door.cx, y: L.door.footY, vx: 0, vy: 0, size: L.size * 0.75, sqV: 0, tiltV: 0,
    alpha: 1, lift: 0, seat: -1, room: -1, walking: true, air: false,
    fear: 0, cause: '', lean: 0, nope: 0, blinkIn: 1 + Math.random() * 3, side: 1, landed: false,
    ox: 0, oy: 0, grab: 0, pose: createPose(),
  };
  a.pose.t = Math.random() * 10;
  v.actors.push(a);
  return a;
}

function setMode(a, mode) {
  a.mode = mode;
  a.t = 0;
  a.ox = a.x;
  a.oy = a.y;
  a.walking = false;
  a.air = false;
  a.landed = false;
}

function loseHeart(v, hearts, x, y, L) {
  v.crack[hearts] = 0;
  v.shake = 1;
  breakHeart(v.fx, x, y, L.size);
}

/** Перенести события правил на экран. */
export function applyEvents(v, events, state, L) {
  for (const e of events) {
    const a = findActor(v, e.id);
    if (e.type === 'arrive') {
      addActor(v, state.seats[e.seat], e.monster, e.id, L);
      v.door = 1;
    } else if (e.type === 'turnedAway') {
      setMode(addActor(v, null, e.monster, e.id, L), 'away');
      v.door = 1;
      loseHeart(v, e.hearts, L.door.cx, L.door.y + L.size * 0.3, L);
    } else if (e.type === 'end') {
      releaseHeld(v);
      v.selected = 0;
      if (e.outcome === 'win') {
        v.party = true;
        for (const r of L.rooms) burst(v.fx, r.cx, r.y + r.h * 0.3, L.size * 1.2);
      }
    }
    if (!a) continue;
    if (e.type === 'wrongRoom') {
      a.nope = 0.7;
      v.rooms[e.room].nope = 0.6;
    } else if (e.type === 'roomBusy' || e.type === 'roomClosed') {
      v.rooms[e.room].busy = 0.5;
    } else if (e.type === 'enter') {
      setMode(a, 'room');
      a.room = e.room;
      a.air = true;
    } else if (e.type === 'seat') {
      a.walking = false;
      a.air = true;
    } else if (e.type === 'cured') {
      setMode(a, 'cured');
      a.pose.cured = true;
      a.pose.shy = a.type === 'wolf';
      const room = L.rooms[e.room];
      burst(v.fx, room.cx, room.footY - L.size * 0.5, L.size);
      floatText(v.fx, '+' + e.points, room.cx, room.y + room.h * 0.42, L.size * 0.46);
      v.scorePop = 1;
      const { goal } = state.level;
      if (goal.kind !== 'cureType' || goal.type === e.monster) v.goalPop = 1;
      v.rooms[e.room].curtain = Math.min(v.rooms[e.room].curtain, 0.5);
    } else if (e.type === 'panic') {
      setMode(a, 'panic');
      a.side = a.x < L.w * 0.5 ? 1 : -1;
      if (v.selected === a.id) v.selected = 0;
      if (v.held === a.id) releaseHeld(v);
      loseHeart(v, e.hearts, a.x, a.y - L.size * 1.35, L);
    }
  }
}

function spring(a, tx, ty, k, c, dt) {
  a.vx += ((tx - a.x) * k - a.vx * c) * dt;
  a.vy += ((ty - a.y) * k - a.vy * c) * dt;
  a.x += a.vx * dt;
  a.y += a.vy * dt;
}

function land(v, a, S, power) {
  a.sqV -= power;
  dust(v.fx, a.x, a.y, S, 6);
}

function stepBench(v, a, state, L, dt) {
  const S = L.size;
  const p = a.pose;
  const seat = state.seats.indexOf(a.m);
  if (seat < 0) return;
  if (a.seat !== seat) {
    if (a.seat >= 0 && !a.walking) a.air = true;
    a.seat = seat;
  }
  const spot = L.seats[seat];
  const held = v.held === a.id;
  const scared = a.m.scared && !v.party;
  a.fear += ((scared ? 1 : 0) - a.fear) * (1 - Math.exp(-9 * dt));

  // от кого отодвигаться
  if (scared) a.cause = a.m.fear; // облачко гаснет плавно, причину помним
  const foe = a.m.fear;
  const l = state.seats[seat - 1];
  const r = state.seats[seat + 1];
  const lean = scared ? (l && l.type === foe ? 1 : 0) - (r && r.type === foe ? 1 : 0) : 0;
  a.lean += (lean - a.lean) * (1 - Math.exp(-9 * dt));

  let size = S;
  let tilt = a.lean * 0.13;
  let stretch = scared && foe === SQUEEZED ? 0.05 : 0; // сжали с боков — вытянулся
  p.walk = 0;
  p.pivot = 0;
  p.swing *= Math.exp(-6 * dt);
  a.lift = 0;

  if (held) {
    a.grab = Math.min(1, a.grab + dt * 7);
    size = S * 1.22;
    const k = 1 - Math.exp(-(14 + 22 * a.grab) * dt);
    const nx = a.x + (v.px - a.x) * k;
    const ny = a.y + (v.py + size * FINGER - a.y) * k;
    const smooth = 1 - Math.exp(-16 * dt);
    a.vx += ((nx - a.x) / dt - a.vx) * smooth;
    a.vy += ((ny - a.y) / dt - a.vy) * smooth;
    a.x = nx;
    a.y = ny;
    a.walking = false;
    a.air = true;
    p.pivot = FINGER;
    tilt = Math.max(-0.55, Math.min(0.55, a.vx / (S * 11)));
    p.swing = Math.max(-1.3, Math.min(1.3, -a.vx / (S * 9)));
    stretch = Math.min(0.16, Math.hypot(a.vx, a.vy) / (S * 90)) + 0.04;
  } else {
    a.grab = 0;
    if (a.walking) { // вприпрыжку от двери до своего места
      const dx = spot.cx - a.x;
      const dy = spot.footY - a.y;
      const d = Math.hypot(dx, dy);
      const step = S * 5.2 * dt;
      p.walk = Math.sin(a.t * 17);
      a.lift = Math.abs(Math.sin(a.t * 8.5)) * S * 0.2;
      if (d <= step) {
        a.walking = false;
        a.x = spot.cx;
        a.y = spot.footY;
        a.vx = a.vy = 0;
        land(v, a, S, 3.4);
      } else {
        a.x += (dx / d) * step;
        a.y += (dy / d) * step;
      }
    } else {
      spring(a, spot.cx + a.lean * S * 0.09, spot.footY, 190, 21, dt);
      const far = Math.hypot(spot.cx - a.x, spot.footY - a.y);
      if (a.air) {
        stretch = Math.min(0.14, Math.hypot(a.vx, a.vy) / (S * 90));
        tilt = Math.max(-0.35, Math.min(0.35, a.vx / (S * 22)));
        if (far < S * 0.13) {
          a.air = false;
          land(v, a, S, 3.6);
        }
      } else {
        tilt += Math.sin(p.t * 1.9) * 0.035 * (1 - a.fear);
        if (v.selected === a.id) a.lift = Math.abs(Math.sin(v.time * 7)) * S * 0.13;
      }
    }
  }
  a.size += (size - a.size) * (1 - Math.exp(-16 * dt));
  p.sq += stretch * dt * 9;
  a.tiltV += ((tilt - p.tilt) * (held ? 210 : 260) - a.tiltV * (held ? 13 : 20)) * dt;
  p.tilt += a.tiltV * dt;

  const low = a.m.patience < 0.35;
  p.mood = held && v.dragging ? 'held' : a.nope > 0 ? 'no' : scared ? 'scared' : low ? 'worry' : 'idle';
  if (v.party) {
    p.mood = 'treat';
    if (!a.walking) a.lift = Math.abs(Math.sin(v.time * 8 + a.id)) * S * 0.18;
  }
  if (held) {
    p.lookX = Math.max(-1, Math.min(1, a.vx / (S * 5)));
    p.lookY = Math.max(-1, Math.min(1, a.vy / (S * 5)));
  } else if (scared && lean) { // косится на того, кого боится
    p.lookX = -lean;
    p.lookY = 0;
  } else {
    const slow = Math.sin(p.t * 0.7 + a.id);
    p.lookX = slow > 0.5 ? 0.8 : slow < -0.6 ? -0.8 : 0;
    p.lookY = low ? -0.4 : 0;
  }
}

function stepRoom(v, a, state, L, dt) {
  const room = L.rooms[a.room];
  const p = a.pose;
  spring(a, room.cx, room.footY, 170, 22, dt);
  a.size += (L.roomSize - a.size) * (1 - Math.exp(-10 * dt));
  a.fear = 0;
  a.lift = 0;
  p.pivot = 0;
  p.walk = 0;
  p.lookX = 0;
  p.swing *= Math.exp(-6 * dt);
  a.tiltV += ((a.air ? 0 : Math.sin(p.t * 4) * 0.04) - p.tilt) * 200 * dt - a.tiltV * 18 * dt;
  p.tilt += a.tiltV * dt;
  if (a.air && Math.hypot(room.cx - a.x, room.footY - a.y) < L.size * 0.15) {
    a.air = false;
    land(v, a, L.size, 3.4);
  }
  const cut = MONSTERS[a.type].room === 'scissors';
  p.mood = cut ? (a.air ? 'idle' : 'worry') : 'treat';
  if (cut && !a.air && v.rooms[a.room].curtain > 0.8 && Math.random() < dt * 13) {
    const trim = a.type === 'mummy' ? scrap : fluff; // клочья шерсти или обрезки бинтов
    trim(v.fx, room.cx + (Math.random() - 0.5) * room.w * 0.4, room.footY - L.roomSize * 0.75, L.size);
  }
}

function stepCured(v, a, L, dt) {
  const S = L.size;
  const p = a.pose;
  const t = a.t;
  const room = L.rooms[a.room];
  p.mood = 'cured';
  p.pivot = 0;
  a.size += (S * 1.22 - a.size) * (1 - Math.exp(-9 * dt));
  if (t < 0.4) { // выпрыгнул из кабинета
    const k = t / 0.4;
    a.x = a.ox + (room.cx - a.ox) * k;
    a.y = a.oy + (L.curedY - a.oy) * k;
    a.lift = Math.sin(k * Math.PI) * S * 0.45;
    p.sq += 0.5 * dt;
    p.tilt = Math.sin(k * Math.PI) * 0.12;
    p.lookX = 0;
    return;
  }
  if (!a.landed) {
    a.landed = true;
    land(v, a, S, 4.2);
  }
  if (a.type === 'ghost' && Math.random() < dt * 12) {
    spawn(v.fx, 'spark', a.x + (Math.random() - 0.5) * S * 1.3, a.y - Math.random() * S * 1.2, 0, -S * 0.4, 0.6, S * 0.05, '#FFE27A');
  }
  if (t < 1.6) {
    if (a.type === 'mummy') { // кружится, ленты развеваются
      const turn = (t - 0.4) * 9;
      p.face = spinFace(turn);
      p.back = Math.cos(turn) < 0;
      a.lift = Math.abs(Math.sin(turn / 2)) * S * 0.12;
    } else if (a.type === 'skeleton') { // не суетится: он загорел
      p.tilt = Math.sin(t * 4) * 0.12;
      a.lift = 0;
    } else if (p.shy) { // оборотень не прыгает, а мнётся и косится по сторонам
      p.lookX = Math.sin(t * 5) > 0 ? 0.95 : -0.95;
      p.lookY = 0.3;
      p.tilt = Math.sin(t * 7) * 0.09;
      a.lift = 0;
    } else {
      a.lift = Math.abs(Math.sin((t - 0.4) * 7.9)) * S * 0.2;
      p.tilt = Math.sin((t - 0.4) * 7.9) * 0.1;
    }
    return;
  }
  p.face = 1;
  p.back = false;
  const run = p.shy ? 6.5 : a.type === 'skeleton' ? 3.6 : 5;
  a.x += S * run * Math.min(1, (t - 1.6) * 3) * dt;
  if (a.type === 'skeleton') { // уверенная походка вразвалочку
    a.lift = 0;
    p.walk = Math.sin(t * 9);
    p.tilt = Math.sin(t * 9) * 0.13;
  } else {
    a.lift = Math.abs(Math.sin(t * 9)) * S * 0.16;
    p.walk = Math.sin(t * 18);
    p.tilt = 0.1;
  }
  p.lookX = 0.9;
  p.lookY = 0;
  if (a.x > L.w + S) a.mode = 'gone';
}

/** Ширина фигуры при вращении: не даём сплющиться в линию. */
function spinFace(turn) {
  return Math.max(0.16, Math.abs(Math.cos(turn)));
}

function panicSkeleton(v, a, S) { // затрясся — и рассыпался, череп укатился
  const p = a.pose;
  const t = a.t;
  if (t < 0.45) {
    a.x = a.ox + Math.sin(t * 90) * S * 0.04;
    return;
  }
  p.fall = Math.min(1, (t - 0.45) / 0.3);
  if (p.fall === 1) {
    if (!a.landed) {
      a.landed = true;
      v.shake = Math.max(v.shake, 0.5);
      dust(v.fx, a.x, a.y, S * 1.2, 10);
    }
    p.mood = 'faint';
    const k = t - 0.75;
    p.roll = a.side * 100 * (1 - Math.exp(-1.7 * k)); // в единицах монстра
  }
  a.alpha = Math.max(0, Math.min(1, (2.5 - t) * 2.5));
  if (t > 2.5) a.mode = 'gone';
}

function panicMummy(v, a, S, L, dt) { // раскручивается волчком и уносится
  const p = a.pose;
  const t = a.t;
  const turn = t * (6 + t * 11);
  p.face = spinFace(turn);
  p.back = Math.cos(turn) < 0;
  const k = Math.max(0, t - 0.5);
  a.x += Math.sin(t * 11) * S * 1.1 * dt + a.side * S * k * 9 * dt;
  a.y = a.oy - S * 0.9 * k * k;
  p.tilt = Math.sin(t * 9) * 0.2;
  if (Math.random() < dt * 16) scrap(v.fx, a.x, a.y - S * 0.5, S);
  if (a.x > L.w + S || a.x < -S || t > 4) a.mode = 'gone';
}

function panicDragon(v, a, S, dt) { // икает, икает — и взлетает ракетой
  const p = a.pose;
  const t = a.t;
  if (t < 0.6) {
    a.lift = Math.abs(Math.sin(t * 16)) * S * 0.16;
    p.tilt = Math.sin(t * 34) * 0.09;
    return;
  }
  const k = t - 0.6;
  p.rocket = true;
  a.lift = 0;
  a.y = a.oy - S * (0.5 * k + 5.5 * k * k);
  a.x = a.ox + Math.sin(k * 13) * S * 0.14 + a.side * S * 0.8 * k * k;
  p.tilt = Math.sin(k * 13) * 0.12 + a.side * 0.12;
  p.sq += 1.3 * dt;
  if (Math.random() < dt * 40) {
    spawn(v.fx, 'dust', a.x + (Math.random() - 0.5) * S * 0.3, a.y + S * 0.3, (Math.random() - 0.5) * S, S * 0.6, 0.6, S * 0.11, Math.random() < 0.4 ? '#FFB35C' : '#D5D8F2');
  }
  if (a.y < -S * 0.6) a.mode = 'gone';
}

function stepPanic(v, a, L, dt) {
  const S = L.size;
  const p = a.pose;
  const t = a.t;
  p.pivot = 0;
  p.mood = 'panic';
  a.fear = 0;
  a.size += (S * 1.1 - a.size) * (1 - Math.exp(-10 * dt));
  if (a.type === 'skeleton') panicSkeleton(v, a, S);
  else if (a.type === 'mummy') panicMummy(v, a, S, L, dt);
  else if (a.type === 'dragon') panicDragon(v, a, S, dt);
  else if (a.type === 'ghost') { // бледнеет и улетает винтом
    const k = Math.max(0, t - 0.35);
    a.y = a.oy - S * (0.25 * Math.sin(Math.min(1, t / 0.35) * Math.PI) + 2.4 * k * k + 0.6 * k);
    a.x = a.ox + Math.sin(k * 9) * S * 0.45 * Math.min(1, k * 2);
    a.alpha = Math.max(0, Math.min(0.75, 1 - t * 0.42));
    p.tilt = Math.cos(k * 9) * 0.3 * Math.min(1, k * 2);
    p.sq += (t > 0.35 ? 1.2 : -0.5) * dt;
    if (t > 2.1 || a.y < -S) a.mode = 'gone';
  } else if (a.type === 'vampire') { // замер — и доской на пол
    const fall = Math.max(0, Math.min(1, (t - 0.55) / 0.34));
    p.mood = t < 0.4 ? 'panic' : 'faint';
    p.tilt = a.side * (fall * fall * 1.5 + (t < 0.55 ? Math.sin(t * 16) * 0.05 : 0));
    a.x = a.ox - a.side * S * 0.35 * fall;
    a.y = a.oy - S * 0.06 * fall;
    if (fall === 1 && !a.landed) {
      a.landed = true;
      v.shake = Math.max(v.shake, 0.6);
      dust(v.fx, a.x + a.side * S * 0.5, a.y + S * 0.2, S * 1.4, 12);
    }
    a.lift = a.landed ? Math.max(0, Math.sin(Math.min(1, (t - 0.89) / 0.22) * Math.PI)) * S * 0.09 : 0;
    a.alpha = Math.max(0, Math.min(1, (2.5 - t) * 2.5));
    if (t > 2.5) a.mode = 'gone';
  } else if (t < 0.75) { // воет…
    p.mood = 'howl';
    p.tilt = -0.12;
    p.sq += 0.8 * dt;
    if (Math.random() < dt * 5) {
      spawn(v.fx, 'ring', a.x - S * 0.45, a.y - S * 1.05, -S * 0.9, -S * 0.9, 0.5, S * 0.3, '#FFFFFF');
    }
  } else { // …и удирает к двери
    v.door = Math.max(v.door, 0.7);
    const speed = S * Math.min(12, 3 + (t - 0.75) * 18);
    a.x -= speed * dt;
    a.y += (L.door.footY - a.y) * (1 - Math.exp(-5 * dt));
    a.lift = Math.abs(Math.sin(t * 16)) * S * 0.18;
    p.walk = Math.sin(t * 32);
    p.tilt = -0.28;
    p.lookX = -0.8;
    if (Math.random() < dt * 26) dust(v.fx, a.x + S * 0.3, a.y, S, 1);
    if (a.x < L.door.cx) {
      a.x = L.door.cx;
      a.alpha -= dt * 6;
      if (a.alpha <= 0) a.mode = 'gone';
    }
  }
}

function stepAway(v, a, L, dt) { // заглянул, увидел полную скамью, ушёл
  const S = L.size;
  const p = a.pose;
  const t = a.t;
  p.mood = 'sad';
  a.x = L.door.cx;
  a.y = L.door.footY;
  a.size += (S - a.size) * (1 - Math.exp(-10 * dt));
  p.lookX = t < 0.9 ? Math.sin(t * 13) * 0.9 : 0;
  p.tilt = Math.sin(t * 13) * 0.07;
  if (t < 1.3) v.door = Math.max(v.door, 0.9);
  a.alpha = Math.max(0, Math.min(1, (1.6 - t) * 3));
  if (t > 1.6) a.mode = 'gone';
}

export function stepView(v, state, L, dt) {
  if (!(dt > 0)) return;
  v.time += dt;
  v.shake = Math.max(0, v.shake - dt * 3);
  v.door = Math.max(0, v.door - dt * 1.3);
  v.scorePop = Math.max(0, v.scorePop - dt * 3.5);
  v.goalPop = Math.max(0, v.goalPop - dt * 2.5);
  v.score += (state.score - v.score) * (1 - Math.exp(-10 * dt));
  for (let i = 0; i < v.crack.length; i++) v.crack[i] += dt;
  for (let i = 0; i < v.rooms.length; i++) {
    const r = v.rooms[i];
    const busy = state.rooms[i].monster;
    const close = busy && state.rooms[i].elapsed > 0.3 ? 1 : 0;
    r.curtain += (close - r.curtain) * (1 - Math.exp(-(close ? 9 : 14) * dt));
    r.nope = Math.max(0, r.nope - dt);
    r.busy = Math.max(0, r.busy - dt);
    r.hot += ((v.hoverRoom === i ? 1 : 0) - r.hot) * (1 - Math.exp(-16 * dt));
  }

  let alive = 0;
  for (let i = 0; i < v.actors.length; i++) {
    const a = v.actors[i];
    const p = a.pose;
    a.t += dt;
    p.t += dt;
    a.nope = Math.max(0, a.nope - dt);
    a.blinkIn -= dt;
    if (a.blinkIn < 0) a.blinkIn = 1.6 + Math.random() * 3.4;
    p.blink = a.blinkIn < 0.13 ? 1 : 0;
    a.sqV += (-p.sq * 330 - a.sqV * 13) * dt;
    p.sq = Math.max(-0.35, Math.min(0.35, p.sq + a.sqV * dt));

    if (a.mode === 'bench') stepBench(v, a, state, L, dt);
    else if (a.mode === 'room') stepRoom(v, a, state, L, dt);
    else if (a.mode === 'cured') stepCured(v, a, L, dt);
    else if (a.mode === 'panic') stepPanic(v, a, L, dt);
    else if (a.mode === 'away') stepAway(v, a, L, dt);
    if (a.mode !== 'gone') v.actors[alive++] = a;
  }
  v.actors.length = alive;
  stepFx(v.fx, dt);
}
