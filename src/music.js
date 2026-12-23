// Фоновая музыка: вальс музыкальной шкатулки, сочинён для этой игры. Здесь только ноты —
// чистые данные без звука; играет их sfx.js. Доля — четверть, в такте три доли,
// шаг — восьмая (полдоли).
export const BEAT = 0.455; // секунд на долю: около 132 долей в минуту
export const STEP = BEAT / 2;
const STEPS_IN_BAR = 6;

// Мелодия по тактам. Нота — имя и октава; после неё h — половинная, w — на весь такт,
// e — восьмая, без буквы — четверть.
const MELODY = [
  // первая часть: ля минор, крадёмся по коридору
  'A5 C6 E6', 'D6h C6', 'A5 D6 F6', 'E6h D6', 'G#5 B5 E6', 'D6h B5', 'C6 B5 A5', 'A5w',
  'A5 C6 F6', 'E6h C6', 'G5 C6 E6', 'D6h C6', 'F6 E6 D6', 'E6 D6 B5', 'A5h C6e B5e', 'A5w',
  // вторая часть: светлее, потом обратно в минор
  'E6 G6 E6', 'C6h E6', 'D6 G6 D6', 'B5h D6', 'C6 E6 C6', 'A5h C6', 'B5 G#5 B5', 'E6w',
  'F6 E6e D6e C6', 'A5h C6', 'D6 C6e B5e A5', 'F5h A5', 'G#5 B5 D6', 'F6 E6 D6', 'C6 B5 G#5', 'A5w',
];

// Аккорд такта: бас на первую долю и два звука на вторую и третью («ум-па-па»).
const CHORDS = (
  'Am Am Dm Dm E7 E7 Am Am F F C C Dm E7 Am Am '
  + 'C C G G Am Am E E F F Dm Dm E7 E7 Am Am'
).split(' ');
const CHORD = {
  Am: ['A3', 'C4', 'E4'],
  Dm: ['D3', 'D4', 'F4'],
  E: ['E3', 'E4', 'G#4'],
  E7: ['E3', 'D4', 'G#4'],
  F: ['F3', 'A3', 'C4'],
  C: ['C3', 'E4', 'G4'],
  G: ['G3', 'B3', 'D4'],
};

const LENGTH = { '': 2, h: 4, w: 6, e: 1 }; // в шагах
const SEMITONE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Частота ноты по имени: 'A4' — 440 Гц. */
export function frequency(name) {
  const m = /^([A-G])(#?)(\d)$/.exec(name);
  if (!m) throw new Error(`не нота: ${name}`);
  const midi = 12 * (Number(m[3]) + 1) + SEMITONE[m[1]] + (m[2] ? 1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
}

/**
 * Мелодия по шагам, играется по кругу. В каждом шаге — ноты, которые на нём начинаются:
 * { voice: 'lead' | 'bass' | 'chord', freq, beats }.
 */
export function buildScore() {
  const steps = [];
  MELODY.forEach((bar, i) => {
    const at = i * STEPS_IN_BAR;
    for (let s = 0; s < STEPS_IN_BAR; s++) steps.push([]);
    let pos = 0;
    for (const token of bar.split(' ')) {
      const m = /^([A-G]#?\d)([hwe]?)$/.exec(token);
      if (!m || pos >= STEPS_IN_BAR) throw new Error(`такт ${i + 1}: ${bar}`);
      steps[at + pos].push({ voice: 'lead', freq: frequency(m[1]), beats: LENGTH[m[2]] / 2 });
      pos += LENGTH[m[2]];
    }
    if (pos !== STEPS_IN_BAR) throw new Error(`такт ${i + 1} не на три доли: ${bar}`);
    const [bass, ...upper] = CHORD[CHORDS[i]];
    steps[at].push({ voice: 'bass', freq: frequency(bass), beats: 1 });
    for (const s of [2, 4]) {
      for (const name of upper) steps[at + s].push({ voice: 'chord', freq: frequency(name), beats: 0.5 });
    }
  });
  return steps;
}

export const SCORE = buildScore();
