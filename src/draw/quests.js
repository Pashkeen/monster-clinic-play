// Задания и ранг: значки, табличка, экран заданий, строка в итоге ночи, вспышка нового ранга.
import { QUESTS } from '../balance.js';
import { plateOf } from '../quests.js';
import { INK, circle, glow, heartPath, roundRect, starPath } from './icons.js';
import { drawDecorIcon } from './decor.js';
import { drawFlame, drawGoalIcon } from './level.js';
import { setFont } from './font.js';
import { panel, star, textBlock } from './ui.js';

const TAU = Math.PI * 2;
const GREEN = '#3DBE73';

function ink(ctx, w, color = INK) {
  ctx.lineWidth = w;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function tick(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x - r * 0.46, y + r * 0.04);
  ctx.lineTo(x - r * 0.1, y + r * 0.42);
  ctx.lineTo(x + r * 0.5, y - r * 0.4);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ink(ctx, r * 0.3, '#FFFFFF');
}

/** Зелёный кружок с галочкой: сделано. */
export function drawTick(ctx, x, y, r) {
  circle(ctx, x, y, r);
  ctx.fillStyle = GREEN;
  ctx.fill();
  ink(ctx, r * 0.2);
  tick(ctx, x, y, r);
}

/** Розетка-медаль: очко репутации. */
export function drawMedal(ctx, x, y, r) {
  ctx.lineJoin = 'round';
  for (const s of [-1, 1]) { // ленточки
    ctx.beginPath();
    ctx.moveTo(x + s * r * 0.1, y + r * 0.2);
    ctx.lineTo(x + s * r * 0.62, y + r * 1.05);
    ctx.lineTo(x + s * r * 0.28, y + r * 0.92);
    ctx.lineTo(x + s * r * 0.06, y + r * 1.12);
    ctx.closePath();
    ctx.fillStyle = '#D8435A';
    ctx.fill();
    ink(ctx, r * 0.12);
  }
  ctx.beginPath(); // розетка с волнистым краем
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * TAU;
    const q = r * (0.72 + Math.cos(a * 8) * 0.08);
    ctx.lineTo(x + Math.cos(a) * q, y - r * 0.18 + Math.sin(a) * q);
  }
  ctx.closePath();
  ctx.fillStyle = '#FF7C93';
  ctx.fill();
  ink(ctx, r * 0.14);
  circle(ctx, x, y - r * 0.18, r * 0.42);
  ctx.fillStyle = '#FFE27A';
  ctx.fill();
  ink(ctx, r * 0.1);
}

/** Значок вида задания внутри круга радиусом r. */
export function drawQuestIcon(ctx, task, x, y, r, time) {
  if (task.kind === 'cure' || task.kind === 'cureType') {
    drawGoalIcon(ctx, task, x, y, r);
    return;
  }
  circle(ctx, x, y, r);
  ctx.fillStyle = '#C9CFF5';
  ctx.fill();
  ink(ctx, r * 0.16);
  ctx.lineJoin = 'round';
  if (task.kind === 'win') { // дверь с галочкой
    roundRect(ctx, x - r * 0.48, y - r * 0.68, r * 0.8, r * 1.3, r * 0.1);
    ctx.fillStyle = '#C98A4B';
    ctx.fill();
    ink(ctx, r * 0.13);
    circle(ctx, x - r * 0.28, y + r * 0.02, r * 0.08);
    ctx.fillStyle = '#FFE27A';
    ctx.fill();
    drawTick(ctx, x + r * 0.38, y + r * 0.34, r * 0.4);
  } else if (task.kind === 'stars') {
    starPath(ctx, x, y + r * 0.02, r * 0.66, 0);
    ctx.fillStyle = '#FFC93C';
    ctx.fill();
    ink(ctx, r * 0.13);
  } else if (task.kind === 'perfect') { // сердце с галочкой: никто не убежал
    heartPath(ctx, x, y + r * 0.06, r * 1.25);
    ctx.fillStyle = '#FF5470';
    ctx.fill();
    ink(ctx, r * 0.13);
    tick(ctx, x, y - r * 0.02, r * 0.56);
  } else { // серия
    drawFlame(ctx, x, y + r * 0.66, r * 0.68, time);
  }
}

/** Планшет с листком. */
function clipboard(ctx, x, y, r) {
  ctx.lineJoin = 'round';
  roundRect(ctx, x - r * 0.66, y - r * 0.8, r * 1.32, r * 1.72, r * 0.16);
  ctx.fillStyle = '#B8743F';
  ctx.fill();
  ink(ctx, r * 0.13);
  roundRect(ctx, x - r * 0.48, y - r * 0.58, r * 0.96, r * 1.34, r * 0.06);
  ctx.fillStyle = '#FBF4E6';
  ctx.fill();
  roundRect(ctx, x - r * 0.3, y - r * 0.98, r * 0.6, r * 0.36, r * 0.12);
  ctx.fillStyle = '#C9CDF2';
  ctx.fill();
  ink(ctx, r * 0.11);
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const yy = y - r * 0.28 + i * r * 0.4;
    circle(ctx, x - r * 0.28, yy, r * 0.11);
    ctx.fillStyle = GREEN;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - r * 0.04, yy);
    ctx.lineTo(x + r * 0.32, yy);
    ink(ctx, r * 0.12, '#8F86A8');
  }
}

/** Плашка с коротким текстом. */
function pill(ctx, text, x, y, size, color, ground) {
  setFont(ctx, 900, size);
  const w = ctx.measureText(text).width + size * 0.8;
  roundRect(ctx, x - w / 2, y - size * 0.68, w, size * 1.36, size * 0.6);
  ctx.fillStyle = ground;
  ctx.fill();
  ink(ctx, size * 0.16);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + size * 0.05);
}

/** Кнопка заданий со счётчиком сделанных за день. */
export function questsButton(ctx, b, done, pressed) {
  const y = b.y + (pressed ? 3 : 0);
  const all = QUESTS.daily.count;
  roundRect(ctx, b.x, b.y + 5, b.w, b.h, b.h * 0.3);
  ctx.fillStyle = INK;
  ctx.fill();
  roundRect(ctx, b.x, y, b.w, b.h, b.h * 0.3);
  ctx.fillStyle = '#7CCFB9';
  ctx.fill();
  ink(ctx, 4);
  clipboard(ctx, b.x + b.w * 0.44, y + b.h * 0.48, b.h * 0.33);
  pill(ctx, `${done}/${all}`, b.x + b.w * 0.74, y + b.h * 0.82, b.h * 0.27, done >= all ? INK : '#FFFFFF', done >= all ? '#7CF29A' : '#2C3266');
}

const PLATE = {
  wood: ['#B8743F', '#8F5529', '#FFF1D6'],
  bronze: ['#D98B52', '#A85F2E', '#FFF1D6'],
  silver: ['#D5DBEE', '#98A2C4', '#2C3266'],
  gold: ['#FFD34F', '#D99A1F', '#4A2B0A'],
};

/** Табличка ранга; x, y — середина. */
export function drawPlate(ctx, rank, x, y, w, word) {
  const [face, edge, text] = PLATE[plateOf(rank)];
  const h = w * 0.56;
  roundRect(ctx, x - w / 2, y - h / 2 + h * 0.07, w, h, h * 0.2);
  ctx.fillStyle = INK;
  ctx.fill();
  roundRect(ctx, x - w / 2, y - h / 2, w, h, h * 0.2);
  ctx.fillStyle = edge;
  ctx.fill();
  ink(ctx, h * 0.07);
  roundRect(ctx, x - w * 0.43, y - h * 0.38, w * 0.86, h * 0.76, h * 0.12);
  ctx.fillStyle = face;
  ctx.fill();
  for (const s of [-1, 1]) { // винтики
    circle(ctx, x + s * w * 0.36, y, h * 0.05);
    ctx.fillStyle = edge;
    ctx.fill();
  }
  textBlock(ctx, word, x, y - h * 0.2, w * 0.6, h * 0.25, 800, 1, text, false);
  textBlock(ctx, String(rank), x, y + h * 0.13, w * 0.56, h * 0.48, 900, 1, text, false);
}

function bar(ctx, x, y, w, h, k, color) {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = '#D9D0C2';
  ctx.fill();
  if (k > 0) {
    roundRect(ctx, x, y, Math.max(h, w * Math.min(1, k)), h, h / 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  roundRect(ctx, x, y, w, h, h / 2);
  ink(ctx, Math.max(2, h * 0.18));
}

function label(ctx, text, x, y, size, color, align = 'left') {
  setFont(ctx, 900, size);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

/** «+3» и медаль; x — правый край. */
function reward(ctx, n, x, y, size) {
  drawMedal(ctx, x - size * 0.6, y, size * 0.62);
  label(ctx, `+${n}`, x - size * 1.35, y + size * 0.05, size, '#8450F0', 'right');
}

function questLine(ctx, task, r, time, weekly) {
  roundRect(ctx, r.x, r.y, r.w, r.h, r.h * 0.26);
  ctx.fillStyle = task.done ? '#D8F2DF' : weekly ? '#DDD6F6' : '#EFE6D6';
  ctx.fill();
  const q = r.h * 0.36;
  const size = Math.min(r.h * 0.38, r.w * 0.065);
  const cy = r.y + r.h / 2;
  drawQuestIcon(ctx, task, r.x + r.h * 0.5, cy, q, time);
  if (task.done) drawTick(ctx, r.x + r.h * 0.5 + q * 0.78, cy + q * 0.62, q * 0.46);
  const x = r.x + r.h * 1.08;
  const w = r.w - r.h * 1.08 - size * 4.4;
  label(ctx, `${task.progress}/${task.count}`, x, r.y + r.h * 0.32, size, INK);
  bar(ctx, x, r.y + r.h * 0.6, w, r.h * 0.2, task.progress / task.count, task.done ? GREEN : weekly ? '#8450F0' : '#FF9A3C');
  reward(ctx, task.reward, r.x + r.w - size * 0.35, cy, size);
}

/** quests — из listQuests, rank — из rankInfo (quests.js). */
export function drawQuests(ctx, L, strings, quests, rank, time, backdrop, pressed) {
  const { card, back, headY, headSize, plate, rep, todayY, weekY, labelSize, rows } = L.quests;
  backdrop(ctx);
  ctx.fillStyle = 'rgba(14,15,38,.55)';
  ctx.fillRect(0, 0, L.w, L.h);
  panel(ctx, card);
  textBlock(ctx, strings.tasks, card.x + card.w / 2, headY, card.w * 0.56, headSize, 900, 1, INK, false);

  const by = back.y + (pressed === 'back' ? 3 : 0);
  roundRect(ctx, back.x, by, back.w, back.h, back.h * 0.3);
  ctx.fillStyle = '#FFC93C';
  ctx.fill();
  ink(ctx, 4);
  const bx = back.x + back.w / 2;
  const s = back.w * 0.2;
  ctx.beginPath();
  ctx.moveTo(bx + s * 0.5, by + back.h / 2 - s);
  ctx.lineTo(bx - s * 0.6, by + back.h / 2);
  ctx.lineTo(bx + s * 0.5, by + back.h / 2 + s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ink(ctx, back.w * 0.12);

  drawPlate(ctx, rank.rank, plate.x, plate.y, plate.w, strings.rank);
  drawMedal(ctx, rep.x + labelSize * 0.55, plate.y - labelSize * 0.62, labelSize * 0.6);
  label(ctx, `${rank.rep}/${rank.to}`, rep.x + labelSize * 1.4, plate.y - labelSize * 0.6, labelSize, INK);
  bar(ctx, rep.x, plate.y + labelSize * 0.3, rep.w, labelSize * 0.7, (rank.rep - rank.from) / (rank.to - rank.from), '#FF7C93');

  label(ctx, strings.today, card.x + card.w * 0.06, todayY, labelSize, INK);
  const right = card.x + card.w * 0.94;
  reward(ctx, QUESTS.daily.bonus, right, todayY, labelSize); // за все три
  for (let i = 0; i < quests.daily.length; i++) {
    const x = right - labelSize * (3.6 + (quests.daily.length - 1 - i) * 1.05);
    circle(ctx, x, todayY, labelSize * 0.4);
    ctx.fillStyle = quests.daily[i].done ? GREEN : '#D9D0C2';
    ctx.fill();
    ink(ctx, labelSize * 0.1);
    if (quests.daily[i].done) tick(ctx, x, todayY, labelSize * 0.36);
  }
  quests.daily.forEach((task, i) => questLine(ctx, task, rows[i], time, false));
  label(ctx, strings.week, card.x + card.w * 0.06, weekY, labelSize, INK);
  questLine(ctx, quests.weekly, rows[rows.length - 1], time, true);
}

// --- итог ночи -------------------------------------------------------------------------

/** Когда (в секундах от начала итога) сдвигаются кольца заданий: после звёзд. */
export const questTime = (result) => 0.7 + result.stars * 0.45;
export const rankTime = (result) => questTime(result) + 1.3;

/** Три кружка дня и кружок недели. time — секунд от questTime, может быть меньше нуля. */
export function drawQuestRow(ctx, news, mid, y, r, step, time) {
  const n = news.items.length;
  news.items.forEach((task, i) => {
    const week = i === n - 1;
    const x = mid + (i - (n - 1) / 2) * step;
    const t = Math.min(1, Math.max(0, time / 0.6));
    const hop = task.moved && time > 0 && time < 0.9 ? Math.abs(Math.sin((time / 0.9) * TAU)) * r * 0.4 : 0;
    const cy = y - hop;
    circle(ctx, x, cy, r);
    ctx.fillStyle = week ? '#CFC4F3' : '#E4DAC8';
    ctx.fill();
    ink(ctx, r * 0.16);
    const k = (task.before + (task.progress - task.before) * t) / task.count;
    if (k > 0) {
      ctx.beginPath();
      ctx.arc(x, cy, r * 0.88, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, k));
      ctx.lineCap = 'butt';
      ink(ctx, r * 0.24, week ? '#8450F0' : k >= 1 ? GREEN : '#FF9A3C');
    }
    drawQuestIcon(ctx, task, x, cy, r * 0.62, Math.max(0, time));
    if (task.done && (!task.justDone || t >= 1)) drawTick(ctx, x + r * 0.7, cy + r * 0.62, r * 0.36);
    if (task.justDone && t >= 1) pill(ctx, `+${task.reward}`, x + r * 0.62, cy - r * 0.8, r * 0.62 * popIn(time - 0.6), INK, '#FFE27A');
  });
  if (news.bonus && time > 0.9) { // за все три: между днём и неделей
    pill(ctx, `+${news.bonus}`, mid + step * ((n - 1) / 2 - 0.5), y + r * 0.1, r * 0.7 * popIn(time - 0.9), INK, '#7CF29A');
  }
}

const popIn = (t) => 1 + Math.max(0, 0.5 - t * 2);

/** «Ранг N!» поверх итога. Закрывается нажатием. */
export function drawRankUp(ctx, L, strings, news, time) {
  const k = Math.min(1, time / 0.3);
  ctx.save();
  ctx.fillStyle = `rgba(14,15,38,${0.78 * k})`;
  ctx.fillRect(0, 0, L.w, L.h);
  const s = Math.min(L.w * 0.6, L.h * 0.42);
  const cx = L.w / 2;
  const cy = L.h * 0.45;
  glow(ctx, cx, cy, s * 1.3, '#FFE27A', 0.6 + Math.sin(time * 4) * 0.15);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + time * 0.5;
    star(ctx, cx + Math.cos(a) * s * 0.8 * k, cy + Math.sin(a) * s * 0.62 * k, s * (i % 2 ? 0.035 : 0.055), a, true);
  }
  textBlock(ctx, `${strings.rank} ${news.rankUp}!`, cx, cy - s * 0.52, L.w * 0.86, s * 0.24, 900, 1, '#FFE27A', true);
  const decor = news.decor;
  const zoom = k * popIn(time);
  ctx.translate(cx, cy);
  ctx.scale(zoom, zoom);
  drawPlate(ctx, news.rankUp, 0, decor.length ? -s * 0.1 : s * 0.05, s * 0.72, strings.rank);
  const box = s * 0.42;
  decor.forEach((id, i) => {
    const x = (i - (decor.length - 1) / 2) * box * 1.15;
    circle(ctx, x, s * 0.43, box * 0.56);
    ctx.fillStyle = '#4A5192';
    ctx.fill();
    ink(ctx, box * 0.05);
    drawDecorIcon(ctx, id, x, s * 0.43, box * 0.72, time);
  });
  ctx.restore();
}
