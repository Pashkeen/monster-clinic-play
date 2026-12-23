// Заставка, карточка ночи, итог смены и карта этажей.
import { FLOOR_NIGHTS, MONSTERS, TYPES, floorOf, nightLevel, nightMarks } from '../balance.js';
import { createPose, drawMonster, drawSilhouette } from './monsters.js';
import { flame } from './newcomers.js';
import { INK, circle, drawIcon, glow, roundRect } from './icons.js';
import { drawBolt, drawMute } from './scene.js';
import { drawConfetti, drawGoalIcon, drawMark, drawPadlock } from './level.js';
import { drawTitleDecor } from './decor.js';
import { drawPlate, drawQuestRow, drawRankUp, questTime, questsButton } from './quests.js';
import { setFont } from './font.js';
import { button, mapButton, panel, star, starCount, textBlock } from './ui.js';

const poses = TYPES.map((_, i) => {
  const p = createPose();
  p.t = i * 1.7;
  return p;
});

function posed(i, time, mood) {
  const p = poses[i];
  p.t = time + i * 1.7;
  p.mood = mood;
  p.blink = (time * 0.9 + i * 0.37) % 3 < 0.12 ? 1 : 0;
  p.lookX = Math.sin(time * 0.8 + i) > 0.4 ? 0.7 : Math.sin(time * 0.8 + i) < -0.6 ? -0.7 : 0;
  p.lookY = 0;
  p.tilt = Math.sin(time * 1.9 + i * 2) * 0.05;
  p.sq = Math.sin(time * 3.8 + i * 2) * 0.02;
  p.cured = p.shy = p.back = false;
  p.face = 1;
  return p;
}

/**
 * info: { night, types, stars, map, rank, doneToday, decor } — открытая ночь, кто уже знаком
 * (остальные силуэтами), сколько собрано звёзд, есть ли уже карта, ранг, сколько заданий дня
 * сделано и какие украшения открыты. pressed — id нажатой кнопки: 'main', 'map', 'quests'.
 */
export function drawTitle(ctx, L, strings, info, time, backdrop, pressed, muted) {
  const t = L.title;
  backdrop(ctx);
  ctx.fillStyle = 'rgba(18,20,48,.45)';
  ctx.fillRect(0, 0, L.w, L.h);
  drawTitleDecor(ctx, L, info.decor, time);
  glow(ctx, L.w / 2, t.footY - t.size * 0.45, Math.max(t.size * 1.7, L.w * 0.3), '#FFB65C', 0.35);
  textBlock(ctx, strings.title, L.w / 2, t.nameY, L.w * 0.92, t.nameSize, 900, L.portrait ? 2 : 1, '#FFE27A', true);
  textBlock(ctx, `${strings.night} ${info.night}`, L.w / 2, t.nightY, L.w * 0.8, t.nightSize, 900, 1, '#FFFFFF', true);
  for (let pass = 0; pass < 2; pass++) { // сначала дальний ряд зигзага, потом ближний
    for (let i = pass; i < TYPES.length; i += 2) {
      const type = TYPES[i];
      const x = L.w / 2 + (i - (TYPES.length - 1) / 2) * t.spread;
      const y = t.footY - (pass ? 0 : t.zigzag);
      ctx.fillStyle = 'rgba(8,8,26,.35)';
      ctx.beginPath();
      ctx.ellipse(x, y, t.size * 0.36, t.size * 0.07, 0, 0, Math.PI * 2);
      ctx.fill();
      const known = info.types.includes(type);
      const p = posed(i, known ? time : i, 'idle');
      if (known) drawMonster(ctx, type, x, y, t.size, p);
      else drawSilhouette(ctx, type, x, y, t.size, p);
    }
  }
  textBlock(ctx, strings.hint, L.w / 2, t.hintY, L.w * 0.88, Math.min(24, Math.max(16, L.h * 0.036)), 700, 3, '#FFFFFF', true);
  button(ctx, t.play, strings.play, time, pressed === 'main');
  drawPlate(ctx, info.rank, t.plate.x, t.plate.y, t.plate.w, strings.rank);
  questsButton(ctx, t.quests, info.doneToday, pressed === 'quests');
  if (info.map) {
    mapButton(ctx, t.map, pressed === 'map');
    starCount(ctx, info.stars, t.stars.x, t.stars.y, 26);
  }
  drawMute(ctx, L.mute, muted);
}

// --- карточка ночи ------------------------------------------------------------------

function badge(ctx, x, y, r, good) {
  circle(ctx, x, y, r);
  ctx.fillStyle = good ? '#3DBE73' : '#F0475B';
  ctx.fill();
  ctx.lineWidth = r * 0.2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  if (good) {
    ctx.moveTo(x - r * 0.45, y + r * 0.02);
    ctx.lineTo(x - r * 0.1, y + r * 0.4);
    ctx.lineTo(x + r * 0.5, y - r * 0.38);
  } else {
    ctx.moveTo(x - r * 0.38, y - r * 0.38);
    ctx.lineTo(x + r * 0.38, y + r * 0.38);
    ctx.moveTo(x + r * 0.38, y - r * 0.38);
    ctx.lineTo(x - r * 0.38, y + r * 0.38);
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = r * 0.3;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();
}

/** Кусочек скамьи: who — типы или '' (пустое место), scared — кто из них напуган. */
function miniBench(ctx, cx, footY, S, who, scared, time) {
  const step = S * 1.12;
  const w = step * who.length;
  roundRect(ctx, cx - w / 2, footY - S * 0.04, w, S * 0.17, S * 0.06);
  ctx.fillStyle = '#B8743F';
  ctx.fill();
  ctx.lineWidth = S * 0.05;
  ctx.strokeStyle = INK;
  ctx.stroke();
  who.forEach((type, i) => {
    const x = cx + (i - (who.length - 1) / 2) * step;
    roundRect(ctx, x - step * 0.42, footY - S * 0.08, step * 0.84, S * 0.12, S * 0.06);
    ctx.fillStyle = '#5FB8A5';
    ctx.fill();
    ctx.lineWidth = S * 0.04;
    ctx.stroke();
    if (!type) return;
    const p = posed(TYPES.indexOf(type), type === 'dragon' ? 1 : time, scared[i] ? 'scared' : 'idle');
    drawMonster(ctx, type, x + (scared[i] ? Math.sin(time * 50) * S * 0.015 : 0), footY, S, p);
  });
  return step;
}

/** Правило новичка без слов. Картинка выбирается по данным монстра. */
function drawScheme(ctx, type, b, time) {
  const rule = MONSTERS[type];
  const cx = b.x + b.w / 2;
  if (rule.crowd) { // между двумя — плохо, с краю — хорошо
    const stacked = b.h > b.w * 0.6; // друг под другом, если есть высота, иначе рядом
    const S = stacked ? Math.min(b.w / 4.6, b.h * 0.3) : Math.min(b.w / 6.5, b.h * 0.55);
    const badX = stacked ? cx + S * 0.45 : b.x + b.w * 0.5 - S * 1.25;
    const badY = stacked ? b.y + b.h * 0.44 : b.y + b.h * 0.5 + S * 0.68;
    const goodX = stacked ? badX : b.x + b.w * 0.5 + S * 1.85;
    const goodY = stacked ? b.y + b.h * 0.9 : badY;
    const step = miniBench(ctx, badX, badY, S, ['ghost', type, 'ghost'], [0, 1, 0], time);
    drawBolt(ctx, badX - step / 2, badY - S * 0.95, 1, S * 0.16);
    drawBolt(ctx, badX + step / 2, badY - S * 0.95, -1, S * 0.16);
    miniBench(ctx, goodX, goodY, S, stacked ? [type, 'ghost', 'ghost'] : [type, 'ghost'], [0, 0, 0], time);
    if (stacked) {
      badge(ctx, badX - S * 2.15, badY - S * 0.45, S * 0.28, false);
      badge(ctx, badX - S * 2.15, goodY - S * 0.45, S * 0.28, true);
    } else {
      badge(ctx, badX, badY - S * 1.4, S * 0.24, false);
      badge(ctx, goodX, goodY - S * 1.4, S * 0.24, true);
    }
  } else if (rule.scaresAll) { // огонёк в обе стороны, соседи напуганы
    const S = Math.min(b.w / 4.4, b.h * 0.62);
    const y = b.y + b.h * 0.5 + S * 0.62;
    const step = miniBench(ctx, cx, y, S, ['ghost', type, 'wolf'], [1, 0, 1], time);
    const k = S * (0.3 + Math.abs(Math.sin(time * 4)) * 0.08);
    flame(ctx, cx - step * 0.28, y - S * 0.6, 1.4, k, time);
    flame(ctx, cx + step * 0.28, y - S * 0.6, -1.4, k, time);
    badge(ctx, cx - step, y - S * 1.38, S * 0.2, false);
    badge(ctx, cx + step, y - S * 1.38, S * 0.2, false);
  } else { // рядом с тем, кого боится, нельзя
    const S = Math.min(b.w / 3.4, b.h * 0.66);
    const y = b.y + b.h * 0.5 + S * 0.5;
    const foe = rule.fears[0];
    const step = miniBench(ctx, cx, y, S, [type, foe], [1, 0], time);
    drawBolt(ctx, cx, y - S * 0.75, -1, S * 0.2);
    badge(ctx, cx + step * 0.5, y - S * 0.24, S * 0.27, false);
  }
}

/** Цель и значки особенностей по центру: одной строкой, а stacked — значки под целью. r — радиус цели. */
function goalRow(ctx, level, cx, cy, r, time, stacked = false) {
  let marks = nightMarks(level);
  if (stacked && marks.length) {
    const mr = r * 0.8;
    marks.forEach((mark, i) => drawMark(ctx, mark, cx + (i - (marks.length - 1) / 2) * mr * 2.5, cy + r * 1.3, mr, time));
    marks = [];
    cy -= r;
  }
  const text = String(level.goal.count);
  setFont(ctx, 900, r * 1.7);
  const textW = ctx.measureText(text).width;
  const mr = r * 0.86;
  const gap = r * 0.5;
  const total = r * 2.3 + textW + marks.length * (mr * 2 + gap);
  let x = cx - total / 2;
  drawGoalIcon(ctx, level.goal, x + r, cy, r);
  setFont(ctx, 900, r * 1.7);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = INK;
  ctx.fillText(text, x + r * 2.3, cy + r * 0.08);
  x += r * 2.3 + textW;
  for (const mark of marks) {
    drawMark(ctx, mark, x + gap + mr, cy, mr, time);
    x += gap + mr * 2;
  }
}

/** Новичок и его правило: в альбомной рядом, в портретной друг под другом. */
function drawNewcomer(ctx, L, type, body, time) {
  const tall = L.portrait;
  const who = tall
    ? { x: body.x, y: body.y, w: body.w, h: body.h * 0.44 }
    : { x: body.x, y: body.y, w: body.w * 0.36, h: body.h };
  const scheme = tall
    ? { x: body.x, y: body.y + body.h * 0.47, w: body.w, h: body.h * 0.53 }
    : { x: body.x + body.w * 0.38, y: body.y, w: body.w * 0.62, h: body.h };
  const S = Math.min(who.h * 0.8, who.w * 0.62);
  const x = who.x + who.w * 0.46;
  const y = who.y + who.h * 0.5 + S * 0.5;
  circle(ctx, x, y - S * 0.46, S * 0.6);
  ctx.fillStyle = '#C9CFF5';
  ctx.fill();
  drawMonster(ctx, type, x, y - Math.abs(Math.sin(time * 3)) * S * 0.05, S, posed(TYPES.indexOf(type), time, 'idle'));
  drawIcon(ctx, MONSTERS[type].room, x + S * 0.62, y - S * 0.82, S * 0.2, 0.5 + Math.sin(time * 5) * 0.4);
  roundRect(ctx, scheme.x, scheme.y, scheme.w, scheme.h, 18);
  ctx.fillStyle = '#4A5192';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  drawScheme(ctx, type, scheme, time);
}

/** info: { night, map } — номер ночи и показывать ли кнопку карты. */
export function drawNightCard(ctx, L, strings, info, time, backdrop, pressed) {
  const { card, headY, headSize, subY, body, strip, play, map } = L.card;
  const level = nightLevel(info.night);
  backdrop(ctx);
  ctx.fillStyle = 'rgba(14,15,38,.55)';
  ctx.fillRect(0, 0, L.w, L.h);
  const pop = Math.min(1, 0.85 + time * 0.9);
  ctx.save();
  ctx.translate(L.w / 2, L.h / 2);
  ctx.scale(pop, pop);
  ctx.translate(-L.w / 2, -L.h / 2);
  panel(ctx, card);
  textBlock(ctx, `${strings.night} ${info.night}`, L.w / 2, headY, card.w * 0.6, headSize, 900, 1, INK, false);
  if (level.newcomer) {
    textBlock(ctx, strings.newPatient, L.w / 2, subY, card.w * 0.6, headSize * 0.6, 900, 1, '#8450F0', false);
    drawNewcomer(ctx, L, level.newcomer, body, time);
    goalRow(ctx, level, L.w / 2, strip.y + strip.h / 2, strip.h * 0.4, time);
  } else {
    const h = strip.y + strip.h - body.y;
    const cy = body.y + h / 2;
    roundRect(ctx, body.x, body.y, body.w, h, 18);
    ctx.fillStyle = '#E9E4F4';
    ctx.fill();
    const r = Math.min(h * (L.portrait ? 0.17 : 0.24), body.w / (L.portrait ? 5 : 9.5));
    goalRow(ctx, level, L.w / 2, cy, r * (1 + Math.sin(time * 3) * 0.02), time, L.portrait);
  }
  button(ctx, play, strings.play, time, pressed === 'main');
  if (info.map) mapButton(ctx, map, pressed === 'map');
  ctx.restore();
}

// --- итог ----------------------------------------------------------------------------

/** Когда (в секундах от начала итога) прилетает звезда с номером i. */
export const starTime = (i) => 0.55 + i * 0.45;

/**
 * result: { won, outcome, stars, cured, fled, score, record, floorDone, goal, progress, types, news }.
 * types — кто танцует или грустит, news — задания и ранг (из quests.js), rankAt — когда
 * показать новый ранг. time — секунд с появления.
 */
export function drawResult(ctx, L, strings, result, time, pressed) {
  const { card, again, map } = L.result;
  const { won } = result;
  const k = Math.min(1, time / 0.35);
  const ease = 1 - (1 - k) * (1 - k);
  ctx.fillStyle = `rgba(14,15,38,${0.62 * ease})`;
  ctx.fillRect(0, 0, L.w, L.h);
  if (won) drawConfetti(ctx, L.w, L.h, time);
  ctx.save();
  ctx.translate(0, (1 - ease) * L.h * 0.25);
  ctx.globalAlpha = ease;

  const size = Math.min(card.w * 0.34, L.h * 0.26);
  for (let j = 0; j < 3; j++) { // в альбомной — по бокам карточки, в портрете выглядывают сверху
    const type = result.types[j % result.types.length];
    const i = TYPES.indexOf(type);
    const p = posed(i, time + j * 0.4, won ? 'cured' : 'sad');
    p.cured = won;
    p.shy = won && type === 'wolf';
    let hop = 0;
    if (won) { // пляшут: прыжок, наклон, поворот
      const beat = time * 6.5 + j * 1.1;
      hop = Math.abs(Math.sin(beat));
      p.tilt = Math.sin(beat) * 0.22;
      p.sq = (0.5 - hop) * 0.16;
      p.face = Math.sin(beat / 2) > 0 ? 1 : -1;
    }
    let x = card.x + card.w * (0.2 + j * 0.3);
    let y = card.y + size * 0.3;
    let S = size * 0.9;
    if (!L.portrait) {
      const room = card.x;
      if (room < size * 1.1) continue;
      x = j === 0 ? room * 0.5 : j === 1 ? L.w - room * 0.7 : L.w - room * 0.27;
      y = L.h * 0.86;
      S = Math.min(size * 1.25, room * (j ? 0.46 : 0.7));
    }
    drawMonster(ctx, type, x, y - hop * S * 0.22, S, p);
  }

  panel(ctx, card);
  const mid = card.x + card.w / 2;
  const u = card.h / 100;
  const head = won ? (result.floorDone ? strings.floorDone : strings.nightDone)
    : result.outcome === 'time' ? strings.timeOut : strings.closed;
  textBlock(ctx, head, mid, card.y + u * 11, card.w * 0.86, u * 8.5, 900, 1, INK, false);

  if (won) {
    for (let i = 0; i < 3; i++) {
      const x = mid + (i - 1) * u * 20;
      const y = card.y + u * (i === 1 ? 29 : 31);
      const tilt = (i - 1) * 0.12;
      star(ctx, x, y, u * 9.5, tilt, false);
      if (i >= result.stars) continue;
      const t = (time - starTime(i) + 0.25) / 0.25; // летит четверть секунды и шлёпается
      if (t <= 0) continue;
      const away = Math.max(0, 1 - t);
      const bounce = t > 1 ? Math.max(0, 0.35 - (t - 1) * 0.25) : 0;
      star(ctx, x + (i - 1) * away * u * 30, y - away * u * 45, u * 9.5 * (1 + away * 2 + bounce), tilt + away * 3, true);
    }
  } else { // сколько успели: цель, число и полоска
    const done = Math.min(result.goal.count, result.progress);
    const y = card.y + u * 27;
    const label = `${done}/${result.goal.count}`;
    setFont(ctx, 900, u * 10);
    const half = (u * 14 + ctx.measureText(label).width) / 2;
    drawGoalIcon(ctx, result.goal, mid - half + u * 6, y, u * 6);
    setFont(ctx, 900, u * 10);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = INK;
    ctx.fillText(label, mid - half + u * 14, y + u * 0.5);
    const w = card.w * 0.7;
    const h = u * 4;
    roundRect(ctx, mid - w / 2, y + u * 9.5, w, h, h / 2);
    ctx.fillStyle = '#D9D0C2';
    ctx.fill();
    if (done > 0) {
      roundRect(ctx, mid - w / 2, y + u * 9.5, Math.max(h, (w * done * ease) / result.goal.count), h, h / 2);
      ctx.fillStyle = '#3DBE73';
      ctx.fill();
    }
    roundRect(ctx, mid - w / 2, y + u * 9.5, w, h, h / 2);
    ctx.lineWidth = u * 0.8;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  const rows = [
    [strings.cured, result.cured, '#2E9E63'],
    [strings.fled, result.fled, '#D8435A'],
    [result.record ? strings.best : strings.score, result.score, result.record ? '#8450F0' : INK],
  ];
  rows.forEach(([label, value, color], i) => {
    const y = card.y + u * (45.5 + i * 7.2);
    setFont(ctx, 700, u * 5);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#5B5470';
    ctx.fillText(label, card.x + card.w * 0.13, y);
    setFont(ctx, 900, u * 5.8);
    ctx.textAlign = 'right';
    ctx.fillStyle = color;
    ctx.fillText(String(value), card.x + card.w * 0.87, y);
    if (i === 2 && result.record) star(ctx, card.x + card.w * 0.075, y - u * 0.4, u * 2.6, time, true);
  });
  button(ctx, again, won ? strings.next : strings.again, time, pressed === 'main');
  mapButton(ctx, map, pressed === 'map');
  drawQuestRow(ctx, result.news, mid, card.y + u * 71, u * 5, Math.min(u * 16, card.w * 0.235), time - questTime(result));
  ctx.restore();
  if (rankShown(result, time)) drawRankUp(ctx, L, strings, result.news, time - result.rankAt);
}

/** Видна ли вспышка нового ранга: она ждёт нажатия. */
export const rankShown = (result, time) => result.news.rankUp > 0 && !result.rankSeen && time >= result.rankAt;

// --- карта ----------------------------------------------------------------------------

function arrowButton(ctx, b, dir, pressed) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2 + (pressed ? 2 : 0);
  circle(ctx, cx, cy, b.w * 0.46);
  ctx.fillStyle = '#FFC93C';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - dir * b.w * 0.09, cy - b.w * 0.18);
  ctx.lineTo(cx + dir * b.w * 0.12, cy);
  ctx.lineTo(cx - dir * b.w * 0.09, cy + b.w * 0.18);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = b.w * 0.12;
  ctx.stroke();
}

function mapDoor(ctx, d, night, open, current, stars, time, pressed) {
  const cx = d.x + d.w / 2;
  const foot = d.y + d.h;
  const lw = Math.max(2.5, d.w * 0.035);
  if (current) glow(ctx, cx, d.y + d.h * 0.5, d.h * 0.95, '#FFE27A', 0.65 + Math.sin(time * 4) * 0.2);
  ctx.save();
  ctx.translate(cx, foot);
  if (current) ctx.rotate(Math.sin(time * 3.2) * 0.035);
  if (pressed) ctx.scale(0.95, 0.95);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  roundRect(ctx, -d.w / 2, -d.h, d.w, d.h, d.w * 0.12); // косяк
  ctx.fillStyle = open ? (current ? '#FFC93C' : '#F2E3C2') : '#4A5080';
  ctx.fill();
  ctx.stroke();
  roundRect(ctx, -d.w * 0.4, -d.h * 0.93, d.w * 0.8, d.h * 0.93, d.w * 0.08); // створка
  ctx.fillStyle = open ? '#5FB8A5' : '#373D6B';
  ctx.fill();
  ctx.stroke();
  const level = nightLevel(night);
  const r = d.w * 0.27;
  setFont(ctx, 900, d.w * 0.34);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = d.w * 0.075;
  ctx.strokeText(String(night), 0, -d.h * 0.76);
  ctx.fillStyle = open ? '#FFFFFF' : '#9AA1D6';
  ctx.fillText(String(night), 0, -d.h * 0.76);
  const mark = night % FLOOR_NIGHTS === 0 ? nightMarks(level)[0] : null;
  if (open) {
    if (mark) drawMark(ctx, mark, 0, -d.h * 0.4, r, time);
    else drawGoalIcon(ctx, level.goal, 0, -d.h * 0.4, r * 0.86);
  } else {
    drawPadlock(ctx, 0, -d.h * 0.4, d.w * 0.23);
    if (mark) drawMark(ctx, mark, d.w * 0.3, -d.h * 0.13, r * 0.62, 0);
  }
  ctx.restore();
  if (open) {
    for (let i = 0; i < 3; i++) {
      star(ctx, cx + (i - 1) * d.w * 0.3, d.y - d.w * (i === 1 ? 0.2 : 0.16), d.w * 0.14, (i - 1) * 0.12, i < stars);
    }
  }
}

/**
 * info: { floor, open, stars, total, doneToday } — какой этаж показан, последняя открытая ночь,
 * звёзды по ночам и всего, сделано заданий дня. pressed — 'prev', 'next', 'quests' или номер ночи.
 */
export function drawMap(ctx, L, strings, info, time, pressed) {
  const { doors, prev, next, headY, headSize, starsY, starsSize } = L.map;
  const wall = ctx.createLinearGradient(0, 0, 0, L.h);
  wall.addColorStop(0, '#2A2F5E');
  wall.addColorStop(1, '#4A5192');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, L.w, L.h);
  // пол коридора — под каждым рядом дверей
  const rows = [...new Set(doors.map((d) => Math.round(d.y + d.h)))];
  for (const y of rows) {
    const h = Math.max(10, L.h * 0.02);
    const deep = L.portrait ? h : L.h - y;
    ctx.fillStyle = '#8A5A3C';
    ctx.fillRect(0, y, L.w, deep);
    ctx.fillStyle = INK;
    ctx.fillRect(0, y - 2, L.w, 4);
    if (L.portrait) ctx.fillRect(0, y + deep, L.w, 3);
  }
  const first = (info.floor - 1) * FLOOR_NIGHTS + 1;
  doors.forEach((d, i) => {
    const night = first + i;
    mapDoor(ctx, d, night, night <= info.open, night === info.open, info.stars[night] || 0, time, pressed === night);
  });
  textBlock(ctx, `${strings.floor} ${info.floor}`, L.w / 2, headY, L.w * 0.6, headSize, 900, 1, '#FFE27A', true);
  setFont(ctx, 900, starsSize);
  const w = starsSize * 1.4 + ctx.measureText(String(info.total)).width;
  starCount(ctx, info.total, L.w / 2 - w / 2, starsY, starsSize);
  questsButton(ctx, L.map.quests, info.doneToday, pressed === 'quests');
  if (info.floor > 1) arrowButton(ctx, prev, -1, pressed === 'prev');
  if (info.floor <= floorOf(info.open)) arrowButton(ctx, next, 1, pressed === 'next');
}

/** Кадр загрузки, пока отвечает портал: привидение ждёт под лампой. Слов нет — язык ещё неизвестен. */
export function drawLoading(ctx, w, h, time) {
  ctx.fillStyle = '#1B1F3B';
  ctx.fillRect(0, 0, w, h);
  const size = Math.min(w, h) * 0.3;
  const x = w / 2;
  const y = h / 2 + size * 0.4;
  glow(ctx, x, y - size * 0.5, size * 1.3, '#FFB65C', 0.5);
  drawMonster(ctx, 'ghost', x, y - Math.abs(Math.sin(time * 3)) * size * 0.08, size, posed(TYPES.indexOf('ghost'), time, 'idle'));
  for (let i = 0; i < 3; i++) {
    circle(ctx, x + (i - 1) * size * 0.24, y + size * 0.3, size * (0.045 + Math.max(0, Math.sin(time * 5 - i * 0.9)) * 0.03));
    ctx.fillStyle = '#FFE27A';
    ctx.fill();
  }
}
