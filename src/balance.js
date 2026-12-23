// Все числа механики. После правки — npm test (боты проверят границы баланса).

// Монстры: в какой кабинет ходят, сколько лечатся и чего боятся на скамье.
// fears — боится соседей этих типов; crowd — боится, когда заняты оба соседних места;
// scaresAll — пугает любого соседа, кроме своего типа.
export const MONSTERS = {
  ghost: { room: 'lamp', treat: 3.5, fears: ['vampire'] },
  vampire: { room: 'juice', treat: 4.5, fears: ['wolf'] },
  wolf: { room: 'scissors', treat: 5.5, fears: ['ghost'] },
  skeleton: { room: 'lamp', treat: 4.0, fears: ['wolf'] },
  mummy: { room: 'scissors', treat: 5.0, crowd: true },
  dragon: { room: 'juice', treat: 4.0, scaresAll: true },
};
export const TYPES = Object.keys(MONSTERS);
export const SQUEEZED = 'squeezed'; // причина испуга «теснота»

// Кабинеты слева направо.
export const ROOMS = ['lamp', 'juice', 'scissors'];

const THREE = ['ghost', 'vampire', 'wolf'];
const FOUR = [...THREE, 'skeleton'];
const FIVE = [...FOUR, 'mummy'];

// Ночи — таблица уровней, по записи на ночь.
// types — кто приходит; first — кто приходит первым (пусто — случайные); newcomer — новичок
// этой ночи ('' — нет); weights — во сколько раз вид встречается чаще (по умолчанию 1);
// goal — цель: cure — вылечить count любых, cureType — count монстров вида type;
// seconds — сколько времени дано; start и end — интервал между приходами в начале и в конце, с;
// seats и hearts — места на скамье и сердца; repair — кабинет room закрывается на seconds
// секунд, первый раз в first, дальше каждые every; marks — значки особенности для карты
// и карточки (места, сердца и ремонт значок получают сами, см. nightMarks).
export const NIGHTS = [
  { // 1: самая мягкая
    types: THREE, first: ['ghost', 'wolf', 'vampire'], newcomer: '',
    goal: { kind: 'cure', count: 8 },
    seconds: 60, start: 4, end: 2.6, seats: 5, hearts: 5,
  },
  { // 2
    types: THREE, first: [], newcomer: '',
    goal: { kind: 'cure', count: 12 },
    seconds: 70, start: 3.4, end: 2, seats: 5, hearts: 5,
  },
  { // 3: знакомство со скелетом
    types: FOUR, first: ['skeleton', 'wolf', 'ghost'], newcomer: 'skeleton',
    goal: { kind: 'cure', count: 12 },
    seconds: 70, start: 3.4, end: 2, seats: 5, hearts: 5,
  },
  { // 4
    types: FOUR, first: [], newcomer: '',
    goal: { kind: 'cureType', type: 'skeleton', count: 6 },
    weights: { skeleton: 2 },
    seconds: 75, start: 3, end: 1.7, seats: 5, hearts: 5,
  },
  { // 5: полнолуние
    types: FOUR, first: [], newcomer: '',
    goal: { kind: 'cureType', type: 'wolf', count: 8 },
    seconds: 85, start: 2.8, end: 1.7, seats: 5, hearts: 5,
    weights: { wolf: 4 }, marks: ['moon'],
  },
  { // 6: знакомство с мумией
    types: FIVE, first: ['mummy', 'ghost', 'vampire'], newcomer: 'mummy',
    goal: { kind: 'cure', count: 12 },
    seconds: 50, start: 2.6, end: 1, seats: 5, hearts: 5,
  },
  { // 7
    types: FIVE, first: [], newcomer: '',
    goal: { kind: 'cure', count: 16 },
    seconds: 65, start: 2.3, end: 1.65, seats: 5, hearts: 5,
  },
  { // 8: знакомство с дракончиком
    types: TYPES, first: ['dragon', 'ghost', 'wolf'], newcomer: 'dragon',
    goal: { kind: 'cure', count: 12 },
    seconds: 50, start: 2.1, end: 1.05, seats: 5, hearts: 5,
  },
  { // 9
    types: TYPES, first: [], newcomer: '',
    goal: { kind: 'cureType', type: 'dragon', count: 6 },
    weights: { dragon: 2 },
    seconds: 90, start: 2.8, end: 1.15, seats: 5, hearts: 5,
  },
  { // 10: час пик
    types: TYPES, first: [], newcomer: '',
    goal: { kind: 'cure', count: 19 },
    seconds: 60, start: 2.2, end: 1.75, seats: 5, hearts: 5,
    marks: ['clock'],
  },
  { // 11: тесная скамья
    types: TYPES, first: [], newcomer: '',
    goal: { kind: 'cure', count: 17 },
    seconds: 70, start: 2.8, end: 0.9, seats: 4, hearts: 5,
  },
  { // 12: мумии вдвое чаще
    types: TYPES, first: [], newcomer: '',
    goal: { kind: 'cureType', type: 'mummy', count: 7 },
    seconds: 110, start: 3, end: 1.3, seats: 5, hearts: 5,
    weights: { mummy: 2 }, marks: ['mummy'],
  },
  { // 13: ночник на ремонте
    types: TYPES, first: [], newcomer: '',
    goal: { kind: 'cure', count: 14 },
    seconds: 55, start: 2.7, end: 1.45, seats: 5, hearts: 5,
    repair: { room: 'lamp', first: 12, every: 22, seconds: 8 },
  },
  { // 14: три сердца
    types: TYPES, first: [], newcomer: '',
    goal: { kind: 'cure', count: 16 },
    seconds: 55, start: 2.2, end: 1.65, seats: 5, hearts: 3,
  },
  { // 15: ни одного не упусти
    types: TYPES, first: [], newcomer: '',
    goal: { kind: 'cure', count: 21 },
    seconds: 75, start: 3, end: 1.8, seats: 5, hearts: 1,
  },
  { // 16: сок на ремонте
    types: TYPES, first: [], newcomer: '',
    goal: { kind: 'cure', count: 16 },
    seconds: 70, start: 2.7, end: 1.35, seats: 5, hearts: 5,
    repair: { room: 'juice', first: 12, every: 22, seconds: 8 },
  },
  { // 17: тесная скамья и быстрый темп
    types: TYPES, first: [], newcomer: '',
    goal: { kind: 'cure', count: 17 },
    seconds: 65, start: 2.2, end: 1.45, seats: 4, hearts: 5,
    marks: ['clock'],
  },
  { // 18: оборотни вдвое чаще, лечить скелетов
    types: TYPES, first: [], newcomer: '',
    goal: { kind: 'cureType', type: 'skeleton', count: 8 },
    seconds: 120, start: 2.8, end: 1.35, seats: 5, hearts: 5,
    weights: { wolf: 2, skeleton: 2 }, marks: ['moon'],
  },
  { // 19: ножницы на ремонте, три сердца
    types: TYPES, first: [], newcomer: '',
    goal: { kind: 'cure', count: 14 },
    seconds: 55, start: 2.4, end: 2, seats: 5, hearts: 3,
    repair: { room: 'scissors', first: 12, every: 22, seconds: 8 },
  },
  { // 20: большая ночь
    types: TYPES, first: [], newcomer: '',
    goal: { kind: 'cure', count: 36 },
    seconds: 120, start: 2.4, end: 1.85, seats: 5, hearts: 5,
    marks: ['crown'],
  },
];

export const FLOOR_NIGHTS = 5; // ночей на этаже
export const floorOf = (night) => Math.ceil(night / FLOOR_NIGHTS);

// Дальше таблицы ночи идут по кругу её последнего этажа: с каждым этажом цель больше
// на единицу, интервалы чуть короче, а времени больше во столько же раз, во сколько выросла
// цель; через floors этажей рост останавливается.
const LATER = { shrink: 0.995, floors: 5 };

/** Запись ночи по номеру (с единицы). */
export function nightLevel(night) {
  const n = Math.max(1, Math.floor(night) || 1);
  if (n <= NIGHTS.length) return NIGHTS[n - 1];
  const beyond = n - NIGHTS.length - 1;
  const base = NIGHTS[NIGHTS.length - FLOOR_NIGHTS + (beyond % FLOOR_NIGHTS)];
  const up = Math.min(LATER.floors, Math.floor(beyond / FLOOR_NIGHTS) + 1);
  const k = LATER.shrink ** up;
  const count = base.goal.count + up;
  const seconds = Math.round((base.seconds * count) / base.goal.count);
  return { ...base, goal: { ...base.goal, count }, seconds, start: base.start * k, end: base.end * k };
}

const USUAL = { seats: 5, hearts: 5 };

/** Значки особенностей ночи: { icon, n } — луна, часы, корона, вид, скамья, сердце, ремонт. */
export function nightMarks(level) {
  const marks = (level.marks || []).map((icon) => ({ icon, n: 0 }));
  if (level.seats !== USUAL.seats) marks.push({ icon: 'seats', n: level.seats });
  if (level.hearts !== USUAL.hearts) marks.push({ icon: 'hearts', n: level.hearts });
  if (level.repair) marks.push({ icon: 'repair', room: level.repair.room, n: 0 });
  return marks;
}

export const BALANCE = {
  maxStep: 0.1,

  firstArrivalTimes: [0.6, 3.0, 6.0], // первые приходы, дальше — интервалы ночи
  newcomerWeight: 2, // новичок в ночь знакомства выпадает во столько раз чаще
  arrivalJitter: 0.2,
  maxSameInRow: 2,

  patienceSeconds: 28,
  scaredRate: 2.5,

  panicSplash: 0.1,
  panicFloor: 0.05,
  wrongRoomCost: 0.08,
  wrongRoomFloor: 0.02,

  curePoints: 10,
  speedPoints: 5,
  streakStep: 0.1,
  streakMax: 10,

  twoStarsMaxFled: 2,
  threeStarsMaxFled: 0,
};

// Задания. kinds — из каких чисел выбирается N; easy — лёгкие виды: одно из заданий дня всегда
// такое, и они чередуются по дням, поэтому соседние дни не повторяются.
export const QUESTS = {
  daily: {
    count: 3,
    reward: 3,
    bonus: 3, // ещё столько за все три
    easy: ['cure', 'win'],
    kinds: { cure: [25, 30, 35], cureType: [6, 8, 10], win: [3, 4], stars: [6, 8, 10], perfect: [2, 3], streak: [8, 10, 12] },
  },
  weekly: {
    reward: 15,
    kinds: { cure: [220, 250, 280], cureType: [35, 40, 45], win: [22, 25, 28], stars: [45, 50, 55], perfect: [10, 12, 14] },
  },
};

export const STAR_REPUTATION = 1; // за каждую новую звезду ночи

// Сколько очков репутации нужно на ранг: первый, второй и так далее; потом каждые step.
export const RANKS = { from: [0, 8, 25, 45, 67, 90, 114, 139, 165, 192], step: 28 };

// Материал таблички и украшения: с какого ранга.
export const PLATES = [{ rank: 1, id: 'wood' }, { rank: 3, id: 'bronze' }, { rank: 6, id: 'silver' }, { rank: 10, id: 'gold' }];
export const DECOR = [{ rank: 2, id: 'rug' }, { rank: 4, id: 'garland' }, { rank: 6, id: 'portrait' }, { rank: 8, id: 'bell' }];
