// Цикл, экраны, холст. Правила — в sim.js, движение на экране — в view.js.
import { createGame, drainEvents, goalProgress, moveToRoom, moveToSeat, update } from './sim.js';
import { FLOOR_NIGHTS, NIGHTS, TYPES, floorOf, nightLevel } from './balance.js';
import { clearSave, loadSave, recordResult, totalStars, writeSave } from './save.js';
import { decorOf, listQuests, rankInfo, rankOf, refreshQuests, settle } from './quests.js';
import { computeLayout } from './layout.js';
import { createBot, stepBot } from './bot.js';
import { applyEvents, createView, resetView, stepView } from './view.js';
import { drawBackdrop, drawGame } from './draw/scene.js';
import { drawLoading, drawMap, drawNightCard, drawResult, drawTitle, rankShown, starTime } from './draw/screens.js';
import { drawQuests, questTime, rankTime } from './draw/quests.js';
import { attachPointer, createController } from './input.js';
import { createSfx } from './sfx.js';
import { getStrings } from './strings.js';
import { createPortal } from './portal.js';

const STEP = 1 / 60;
const END_PAUSE = 1.6; // дать доиграть последней сценке перед итогом

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// --- портал: пока он отвечает, показываем кадр загрузки ------------------------

const portal = createPortal();
let loading = true;
const loadingFrom = performance.now();
function loadingFrame() {
  if (!loading) return;
  canvas.width = Math.max(1, innerWidth);
  canvas.height = Math.max(1, innerHeight);
  drawLoading(ctx, canvas.width, canvas.height, (performance.now() - loadingFrom) / 1000);
  requestAnimationFrame(loadingFrame);
}
loadingFrame();
await portal.init();
loading = false;

const strings = getStrings(params.get('lang') || portal.locale || navigator.language); // ?lang=ru — язык по ссылке
document.title = strings.title;
document.documentElement.lang = strings === getStrings('ru') ? 'ru' : 'en';

const sfx = createSfx();
sfx.block(portal.muted);
portal.onMute((on) => sfx.block(on));
const view = createView();
const fixedSeed = params.has('seed') ? Number(params.get('seed')) >>> 0 : null;
let speed = Math.min(20, Math.max(0.1, Number(params.get('speed')) || 1));

let L = computeLayout(innerWidth, innerHeight);
let state = createGame(1);
let bot = null;
let screen = 'title'; // title, card, play, result, map, quests
let screenTime = 0;
let overTime = 0;
let result = null;
let pressed = null; // id нажатой кнопки: 'main', 'map', 'prev', 'next', 'quests', 'back' или номер ночи на карте
let mapFloor = 1;
let questsFrom = 'title'; // куда вернуться с экрана заданий

// --- память -----------------------------------------------------------------

let storage = null;
try {
  storage = portal.storage;
} catch { /* хранилище закрыто — живём без памяти */ }
if (params.get('reset') === '1') clearSave(storage);

const debugNight = Math.max(0, Math.floor(Number(params.get('night'))) || 0); // ?night=4 — сыграть эту ночь
const unlock = Math.max(0, Math.floor(Number(params.get('unlock'))) || 0); // ?unlock=12 — открыть ночи до 12-й
const debugRep = params.has('rep') ? Math.max(0, Math.floor(Number(params.get('rep'))) || 0) : -1; // ?rep=50 — показать этот ранг
const keepSave = debugNight > 0 || unlock > 0 || debugRep >= 0; // отладка сохранение не меняет
const skipIntro = params.get('start') === '1';
let save = loadSave(storage);
if (debugRep >= 0) save.rep = debugRep;
const openNight = () => Math.max(save.night, unlock); // последняя открытая
let night = debugNight || openNight();
const firstTime = () => openNight() === 1 && !debugNight; // ни одна ночь ещё не пройдена

/** Номер местных суток. ?day=20500 — считать сегодняшним этот день, ?day=+1 — завтрашний. */
function today() {
  const now = new Date();
  const real = Math.round(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  const text = params.get('day');
  const n = Math.trunc(Number(text));
  if (!text || !Number.isFinite(n)) return real;
  return Math.max(0, /^[ +-]/.test(text) ? real + n : n); // «+» в адресе читается как пробел
}

/** Сменился день или неделя — новые задания. */
function freshQuests() {
  const quests = refreshQuests(save.quests, today(), openNight());
  if (quests === save.quests) return;
  save = { ...save, quests };
  if (!keepSave) writeSave(storage, save);
}
freshQuests();

// --- холст ----------------------------------------------------------------

const back = document.createElement('canvas');
const backdrop = (c) => c.drawImage(back, 0, 0, L.w, L.h);
let dpr = 1;

function resize() {
  L = computeLayout(innerWidth, innerHeight, screen === 'play' || screen === 'result' ? state.level : nightLevel(night));
  dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = back.width = Math.max(1, Math.round(L.w * dpr));
  canvas.height = back.height = Math.max(1, Math.round(L.h * dpr));
  const b = back.getContext('2d');
  b.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawBackdrop(b, L);
}

// --- экраны ----------------------------------------------------------------

function show(name) {
  screen = name;
  screenTime = 0;
}

/** Карточка ночи; с ?start=1 — сразу в смену. */
function openCard(atNight) {
  night = atNight;
  if (skipIntro) start();
  else show('card');
}

function openMap(floor) {
  mapFloor = Math.min(floorOf(openNight()) + 1, Math.max(1, floor));
  show('map');
}

let inShift = false;
/** Смена кончилась или брошена. */
function leaveShift() {
  if (!inShift) return;
  inShift = false;
  portal.stop();
  portal.leaveNight();
}

function openQuests() {
  freshQuests();
  questsFrom = screen;
  show('quests');
}

function start(seed, atNight = night) {
  leaveShift(); // если прошлая смена брошена на середине
  night = Math.max(1, Math.floor(atNight) || 1);
  const s = seed ?? fixedSeed ?? (Math.random() * 4294967296) >>> 0;
  controller.cancel();
  state = createGame(s, { night });
  bot = createBot(params.get('bot'), s);
  resetView(view);
  overTime = 0;
  show('play');
  resize(); // число мест и сердец — от ночи
  inShift = true;
  portal.enterNight(night);
  portal.play();
}

function showResult() {
  const record = state.won && state.score > (save.best[state.night] || 0);
  freshQuests();
  const stars = totalStars(save);
  const { night: before } = save;
  save = recordResult(save, state);
  if (state.won) {
    portal.progress(Math.min(100, Math.round(((save.night - 1) / NIGHTS.length) * 100)));
    if (state.night % FLOOR_NIGHTS === 0 && state.night >= before) portal.celebrate(); // этаж пройден впервые
  }
  const { quests, rep, news } = settle(save.quests, save.rep, state, totalStars(save) - stars);
  save = { ...save, quests, rep };
  if (!keepSave) writeSave(storage, save);
  const cured = TYPES.filter((t) => state.curedBy[t] > 0).sort((a, b) => state.curedBy[b] - state.curedBy[a]);
  result = {
    won: state.won, outcome: state.outcome, stars: state.stars, cured: state.cured, fled: state.fled,
    score: state.score, record, floorDone: state.night % FLOOR_NIGHTS === 0,
    goal: state.level.goal, progress: goalProgress(state),
    types: state.won && cured.length ? cured : state.level.types,
    news, rankAt: 0, rankSeen: false,
  };
  result.rankAt = rankTime(result);
  show('result');
}

/** «Дальше» после победы: следующая ночь, а с последней ночи этажа — карта. «Ещё раз» — та же смена. */
function afterResult() {
  if (!result.won) start();
  else if (result.floorDone) openMap(floorOf(state.night + 1));
  else openCard(state.night + 1);
}

const SOUND = {
  cured: 'cured', wrongRoom: 'wrong', roomBusy: 'wrong', roomClosed: 'wrong', panic: 'panic', turnedAway: 'panic',
};

function flushEvents() {
  if (!state.events.length) return;
  const events = drainEvents(state);
  applyEvents(view, events, state, L);
  for (const e of events) {
    if (e.type === 'end') sfx.play(state.won ? 'win' : 'lose');
    else if (SOUND[e.type]) sfx.play(SOUND[e.type]);
  }
}

function stepPlay(dt) {
  if (bot) stepBot(bot, state, dt);
  update(state, dt);
  flushEvents();
  stepView(view, state, L, dt);
  if (state.over) {
    leaveShift();
    overTime += dt;
    if (screen === 'play' && overTime >= END_PAUSE) showResult();
  }
}

// --- нажатия -----------------------------------------------------------------

const controller = createController({
  layout: () => L,
  state: () => state,
  view: () => view,
  toRoom: (id, room) => moveToRoom(state, id, room),
  toSeat: (id, seat) => moveToSeat(state, id, seat),
  onGrab: () => sfx.play('grab'),
});

const inside = (r, x, y, pad = 0) => x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;

/** Кнопки текущего экрана: { id, r, go }. */
function buttons() {
  if (screen === 'title') {
    const list = [
      { id: 'main', r: L.title.play, go: () => (firstTime() ? start() : openCard(night)) }, // новичок играет с одного нажатия
      { id: 'quests', r: L.title.quests, go: openQuests },
    ];
    if (hasMap()) list.push({ id: 'map', r: L.title.map, go: () => openMap(floorOf(night)) });
    return list;
  }
  if (screen === 'card') {
    const list = [{ id: 'main', r: L.card.play, go: () => start() }];
    if (hasMap()) list.push({ id: 'map', r: L.card.map, go: () => openMap(floorOf(night)) });
    return list;
  }
  if (screen === 'result') {
    if (rankShown(result, screenTime)) { // вспышку ранга закрывает любое нажатие
      return [{ id: 'rank', r: { x: 0, y: 0, w: L.w, h: L.h }, go: () => { result.rankSeen = true; } }];
    }
    const leave = (go) => () => { // торопится — ранг показываем сразу, чтобы не пропустил
      if (result.news.rankUp && !result.rankSeen) result.rankAt = Math.min(result.rankAt, screenTime + 0.01);
      else go();
    };
    return [
      { id: 'main', r: L.result.again, go: leave(afterResult) },
      { id: 'map', r: L.result.map, go: leave(() => openMap(floorOf(state.night))) },
    ];
  }
  if (screen === 'quests') return [{ id: 'back', r: L.quests.back, go: () => show(questsFrom) }];
  const list = [{ id: 'quests', r: L.map.quests, go: openQuests }];
  if (mapFloor > 1) list.push({ id: 'prev', r: L.map.prev, go: () => openMap(mapFloor - 1) });
  if (mapFloor <= floorOf(openNight())) list.push({ id: 'next', r: L.map.next, go: () => openMap(mapFloor + 1) });
  L.map.doors.forEach((r, i) => {
    const n = (mapFloor - 1) * FLOOR_NIGHTS + 1 + i;
    if (n <= openNight()) list.push({ id: n, r, go: () => openCard(n) });
  });
  return list;
}
const hasMap = () => openNight() > 1; // карта появляется после первой победы

attachPointer(canvas, {
  down(x, y) {
    sfx.unlock();
    if ((screen === 'title' || screen === 'play') && inside(L.mute, x, y, 4)) {
      sfx.toggle();
      return;
    }
    if (screen === 'play') {
      controller.down(x, y);
      return;
    }
    const list = buttons();
    const hit = list.find((b) => inside(b.r, x, y)) || list.find((b) => inside(b.r, x, y, 6));
    pressed = hit ? hit.id : null;
  },
  move(x, y) {
    if (screen === 'play') controller.move(x, y);
    else if (pressed !== null) {
      const b = buttons().find((one) => one.id === pressed);
      if (!b || !inside(b.r, x, y, 24)) pressed = null;
    }
  },
  up(x, y) {
    if (screen === 'play') {
      controller.up(x, y);
      return;
    }
    const b = buttons().find((one) => one.id === pressed);
    pressed = null;
    if (!b) return;
    sfx.play('grab');
    b.go();
  },
  cancel() {
    pressed = null;
    controller.cancel();
  },
});

// --- цикл ---------------------------------------------------------------------

let last = 0;
let raf = 0;

function advance(real) {
  const before = screenTime;
  screenTime += real;
  if (screen === 'result') {
    for (let i = 0; i < result.stars; i++) {
      if (before < starTime(i) && screenTime >= starTime(i)) sfx.play('star', i);
    }
    const passed = (at) => before < at && screenTime >= at;
    if (result.news.items.some((t) => t.justDone) && passed(questTime(result) + 0.6)) sfx.play('star', 2);
    if (result.news.rankUp && !result.rankSeen && passed(result.rankAt)) sfx.play('rank');
  }
  if (screen === 'play' || screen === 'result') {
    let rest = real * speed;
    while (rest > 1e-6) {
      const dt = Math.min(STEP, rest);
      stepPlay(dt);
      rest -= dt;
    }
  }
}

function frame(now) {
  raf = requestAnimationFrame(frame);
  const real = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  advance(real);
  sfx.tick();
  draw();
}

function draw() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = 1;
  if (screen === 'title') {
    const info = { night, types: nightLevel(night).types, stars: totalStars(save), map: hasMap() };
    Object.assign(info, { rank: rankOf(save.rep), doneToday: listQuests(save.quests).doneToday, decor: decorOf(rankOf(save.rep)) });
    drawTitle(ctx, L, strings, info, screenTime, backdrop, pressed, sfx.muted);
  } else if (screen === 'card') {
    drawNightCard(ctx, L, strings, { night, map: hasMap() }, screenTime, backdrop, pressed);
  } else if (screen === 'map') {
    const info = { floor: mapFloor, open: openNight(), stars: save.stars, total: totalStars(save) };
    info.doneToday = listQuests(save.quests).doneToday;
    drawMap(ctx, L, strings, info, screenTime, pressed);
  } else if (screen === 'quests') {
    drawQuests(ctx, L, strings, listQuests(save.quests), rankInfo(save.rep), screenTime, backdrop, pressed);
  } else {
    ctx.fillStyle = '#1B1F3B'; // край, который открывает дрожь экрана
    ctx.fillRect(0, 0, L.w, L.h);
    drawGame(ctx, L, state, view, backdrop, sfx.muted, strings.night, decorOf(rankOf(save.rep)));
    if (screen === 'result') drawResult(ctx, L, strings, result, screenTime, pressed);
  }
}

function resume() {
  if (raf) return;
  last = performance.now();
  raf = requestAnimationFrame(frame);
}
function pause() {
  cancelAnimationFrame(raf);
  raf = 0;
  pressed = null;
  controller.cancel();
}

document.addEventListener('visibilitychange', () => (document.hidden ? pause() : resume()));
addEventListener('resize', resize);
for (const name of ['touchend', 'pointerup']) addEventListener(name, () => sfx.resume());

window.__game = {
  get state() { return state; },
  get view() { return view; },
  get layout() { return L; },
  get screen() { return screen; },
  get night() { return night; },
  get mapFloor() { return mapFloor; },
  get save() { return save; },
  get quests() { return listQuests(save.quests); },
  get rank() { return rankOf(save.rep); },
  get speed() { return speed; },
  set speed(v) { speed = Math.max(0, Number(v) || 0); },
  start,
  // Отладка: прожить `seconds` секунд без requestAnimationFrame и нарисовать кадр.
  // Нужна там, где страница в фоне и кадры не идут.
  step(seconds = 1 / 60) {
    for (let rest = seconds; rest > 1e-6; rest -= 1 / 60) advance(Math.min(1 / 60, rest));
    draw();
  },
  moveToRoom: (id, room) => moveToRoom(state, id, room),
  moveToSeat: (id, seat) => moveToSeat(state, id, seat),
};

resize();
portal.loaded();
if (params.get('map') === '1') openMap(floorOf(night)); // ?map=1 — сразу карта
else if (skipIntro) start();
if (!document.hidden) resume();
