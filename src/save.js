// Память игры: открытая ночь, звёзды и лучший счёт по ночам, задания и репутация. Логика чистая, хранилище
// (что-то с getItem/setItem/removeItem) передаётся снаружи; его поломка игре не мешает.
import { STAR_REPUTATION } from './balance.js';
import { normalizeQuests } from './quests.js';

export const SAVE_KEY = 'monster-clinic.save.v2';
export const OLD_KEY = 'monster-clinic.save.v1'; // этап 2: лучший счёт был один на всю игру

export const emptySave = () => ({ night: 1, stars: {}, best: {}, quests: null, rep: 0 });

const whole = (v, min) => (Number.isFinite(v) && v >= min ? Math.floor(v) : 0);

/** Таблица «ночь -> число» без мусора. */
function cleanTable(raw, max) {
  const table = {};
  if (!raw || typeof raw !== 'object') return table;
  for (const [night, value] of Object.entries(raw)) {
    if (Number.isInteger(Number(night)) && Number(night) >= 1 && whole(value, 1)) {
      table[Number(night)] = Math.min(max, whole(value, 1));
    }
  }
  return table;
}

/** Привести прочитанное к правильному виду. Общий лучший счёт этапа 2 (число) отбрасывается. */
export function normalizeSave(raw) {
  if (!raw || typeof raw !== 'object') return emptySave();
  const save = {
    night: whole(raw.night, 1) || 1,
    stars: cleanTable(raw.stars, 3),
    best: cleanTable(raw.best, Infinity),
    quests: normalizeQuests(raw.quests),
  };
  // до этапа 4 репутации не было: она начинается с уже собранных звёзд
  save.rep = Number.isFinite(raw.rep) && raw.rep >= 0 ? Math.floor(raw.rep) : totalStars(save) * STAR_REPUTATION;
  return save;
}

/** Новое сохранение после смены. result: { night, won, score, stars }. Поражение ничего не меняет. */
export function recordResult(save, result) {
  if (!result.won) return save;
  const n = result.night;
  return {
    ...save,
    night: Math.max(save.night, n + 1),
    stars: { ...save.stars, [n]: Math.max(save.stars[n] || 0, result.stars) },
    best: { ...save.best, [n]: Math.max(save.best[n] || 0, result.score) },
  };
}

export const totalStars = (save) => Object.values(save.stars).reduce((sum, n) => sum + n, 0);

export function loadSave(storage) {
  try {
    return normalizeSave(JSON.parse(storage.getItem(SAVE_KEY) ?? storage.getItem(OLD_KEY)));
  } catch {
    return emptySave();
  }
}

export function writeSave(storage, save) {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export function clearSave(storage) {
  try {
    storage.removeItem(SAVE_KEY);
    storage.removeItem(OLD_KEY);
  } catch { /* хранилище закрыто — и стирать нечего */ }
}
