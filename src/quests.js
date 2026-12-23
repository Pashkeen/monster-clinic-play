// Задания дня и недели, репутация и ранг. Чистые функции: номер местного дня приходит снаружи.
// День — целое число суток, день 0 — четверг, 1 января 1970 года.
import { DECOR, PLATES, QUESTS, RANKS, STAR_REPUTATION, nightLevel } from './balance.js';
import { nextRandom } from './sim.js';

/** Номер недели; новая начинается в понедельник (день 4 — первый понедельник). */
export const weekOf = (day) => Math.floor((day + 3) / 7);

/** Случайность от номера: соседние номера дают несвязанные ряды. */
function dice(n, salt) {
  const s = { rng: (Math.imul(n, 0x9e3779b1) ^ salt) >>> 0 };
  nextRandom(s);
  return (list) => list[Math.floor(nextRandom(s) * list.length)];
}

const cycle = (list, n) => list[((n % list.length) + list.length) % list.length];

function makeTask(kind, table, night, pick) {
  const task = { kind, count: pick(table.kinds[kind]), reward: table.reward };
  if (kind === 'cureType') task.type = pick(nightLevel(night).types);
  return task;
}

/** Задания дня. night — открытая ночь: про тех, кто ещё не приходит, не спрашиваем. */
export function dailyTasks(day, night) {
  const table = QUESTS.daily;
  const pick = dice(day, 0x51ed270b);
  const kinds = [cycle(table.easy, day)];
  while (kinds.length < table.count) {
    kinds.push(pick(Object.keys(table.kinds).filter((k) => !table.easy.includes(k) && !kinds.includes(k))));
  }
  return kinds.map((kind) => makeTask(kind, table, night, pick));
}

export function weeklyTask(week, night) {
  const table = QUESTS.weekly;
  return makeTask(cycle(Object.keys(table.kinds), week), table, night, dice(week, 0x2f6e2b1));
}

const blank = () => ({ progress: 0, done: false });

/**
 * Состояние заданий на этот день. Ночь, под которую задания выданы, запоминается: новый
 * монстр посреди дня набор не меняет. Прошлый день и прошлая неделя сгорают молча.
 */
export function refreshQuests(quests, day, night) {
  const week = weekOf(day);
  if (quests && quests.day === day && quests.week === week) return quests;
  const next = quests ? { ...quests } : {};
  if (!quests || quests.day !== day) {
    Object.assign(next, { day, dayNight: night, daily: Array.from({ length: QUESTS.daily.count }, blank), bonus: false });
  }
  if (!quests || quests.week !== week) Object.assign(next, { week, weekNight: night, weekly: blank() });
  return next;
}

/** Задания с прогрессом для показа: три дневных и недельное. */
export function listQuests(quests) {
  const daily = dailyTasks(quests.day, quests.dayNight).map((task, i) => ({ ...task, ...quests.daily[i] }));
  const weekly = { ...weeklyTask(quests.week, quests.weekNight), ...quests.weekly };
  return { daily, weekly, doneToday: daily.filter((t) => t.done).length, bonus: quests.bonus };
}

/** Прогресс задания после смены. Победа нужна только ночам и звёздам. */
function advance(task, progress, shift) {
  switch (task.kind) {
    case 'cure': return progress + shift.cured;
    case 'cureType': return progress + shift.curedBy[task.type];
    case 'win': return progress + (shift.won ? 1 : 0);
    case 'stars': return progress + (shift.won ? shift.stars : 0);
    case 'perfect': return progress + (shift.won && shift.fled === 0 ? 1 : 0);
    case 'streak': return Math.max(progress, shift.bestStreak); // лучшая серия за одну ночь
    default: return progress;
  }
}

/**
 * Учесть смену. shift — состояние законченной игры, newStars — сколько звёзд ночи прибавилось.
 * Возвращает новые задания и репутацию и news — что показать в итоге ночи.
 */
export function settle(quests, rep, shift, newStars) {
  const seen = listQuests(quests);
  const items = [...seen.daily, seen.weekly].map((task) => {
    const progress = task.done ? task.progress : Math.min(task.count, advance(task, task.progress, shift));
    const done = progress >= task.count;
    return { ...task, progress, done, before: task.progress, moved: progress > task.progress, justDone: done && !task.done };
  });
  const daily = items.slice(0, -1);
  const weekly = items[items.length - 1];
  const bonus = !quests.bonus && daily.every((t) => t.done);
  let gained = newStars * STAR_REPUTATION + (bonus ? QUESTS.daily.bonus : 0);
  for (const t of items) if (t.justDone) gained += t.reward;
  const keep = ({ progress, done }) => ({ progress, done });
  const rank = rankOf(rep + gained);
  const up = rank > rankOf(rep);
  return {
    quests: { ...quests, daily: daily.map(keep), weekly: keep(weekly), bonus: quests.bonus || bonus },
    rep: rep + gained,
    news: {
      items, gained,
      bonus: bonus ? QUESTS.daily.bonus : 0,
      rankUp: up ? rank : 0,
      decor: up ? decorOf(rank).filter((id) => !decorOf(rankOf(rep)).includes(id)) : [],
    },
  };
}

// --- ранг ---------------------------------------------------------------------------

/** Сколько очков нужно на ранг. */
export function rankFrom(rank) {
  const { from, step } = RANKS;
  return rank <= from.length ? from[rank - 1] : from[from.length - 1] + (rank - from.length) * step;
}

export function rankOf(rep) {
  let rank = 1;
  while (rep >= rankFrom(rank + 1)) rank++;
  return rank;
}

/** Для полоски: ранг, очки, с какого числа он начался и на каком начнётся следующий. */
export function rankInfo(rep) {
  const rank = rankOf(rep);
  return { rank, rep, from: rankFrom(rank), to: rankFrom(rank + 1) };
}

export const plateOf = (rank) => PLATES.filter((p) => p.rank <= rank).pop().id;
export const decorOf = (rank) => DECOR.filter((d) => d.rank <= rank).map((d) => d.id);

/** Прочитанное из памяти: годится — вернуть чистую копию, испорчено — null. */
export function normalizeQuests(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const { day, dayNight, daily, bonus, week, weekNight, weekly } = raw;
  const int = (v, min) => Number.isInteger(v) && v >= min;
  const step = (t) => Boolean(t) && int(t.progress, 0);
  if (!int(day, 0) || !int(week, 0) || !int(dayNight, 1) || !int(weekNight, 1)) return null;
  if (!Array.isArray(daily) || daily.length !== QUESTS.daily.count || !daily.every(step) || !step(weekly)) return null;
  const copy = (t) => ({ progress: t.progress, done: t.done === true });
  return { day, dayNight, daily: daily.map(copy), bonus: bonus === true, week, weekNight, weekly: copy(weekly) };
}
