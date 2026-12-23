// Сцена: коридор, кабинеты, скамья, монстры и полоса сверху.
import { BALANCE, MONSTERS, SQUEEZED } from '../balance.js';
import { INK, COLORS, circle, drawIcon, glow, heartPath, roundRect, starPath } from './icons.js';
import { drawMonster, drawMug } from './monsters.js';
import { drawFloats, drawParts } from './effects.js';
import { setFont } from './font.js';
import { drawFlame, drawGoalIcon, drawWrench } from './level.js';
import { drawBell, drawGarland, drawPortrait, drawRug } from './decor.js';
import { goalProgress } from '../sim.js';

const TAU = Math.PI * 2;

// Цвет терпения: 33 готовых ступени от красного к зелёному.
const PATIENCE = [];
for (let i = 0; i <= 32; i++) PATIENCE.push(`hsl(${Math.round((i / 32) * 128)}, 82%, ${i < 10 ? 58 : 52}%)`);
const patienceColor = (p) => PATIENCE[Math.max(0, Math.min(32, Math.round(p * 32)))];

const WALL = { lamp: '#8A6A86', juice: '#96476A', scissors: '#3F6FB5' };
const BACK = { lamp: '#584672', juice: '#6B3459', scissors: '#2F568F' };

function stroke(ctx, w, color = INK) {
  ctx.lineWidth = w;
  ctx.strokeStyle = color;
  ctx.stroke();
}

// --- неподвижный фон (main.js рисует его один раз на отдельный холст) --------

export function drawBackdrop(ctx, L) {
  const { w, h, floorY, size: S } = L;
  const wall = ctx.createLinearGradient(0, 0, 0, floorY);
  wall.addColorStop(0, '#1B1F3B');
  wall.addColorStop(1, '#343A70');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, w, floorY);
  ctx.fillStyle = 'rgba(255,255,255,.028)';
  const strip = S * 0.62;
  for (let x = 0; x < w; x += strip * 2) ctx.fillRect(x, 0, strip, floorY);

  // пол: шахматная плитка, ряды к зрителю выше
  ctx.fillStyle = '#343A6E';
  ctx.fillRect(0, floorY, w, h - floorY);
  ctx.fillStyle = '#454C88';
  const mid = w / 2;
  let y = floorY;
  let row = S * 0.2;
  let tile = S * 0.62;
  for (let j = 0; y < h; j++) {
    const n = Math.ceil(mid / tile) + 1;
    for (let i = -n; i < n; i++) if ((i + j) & 1) ctx.fillRect(mid + i * tile, y, tile, row + 0.5);
    y += row;
    row *= 1.16;
    tile *= 1.05;
  }
  ctx.fillStyle = '#1B1838'; // плинтус
  ctx.fillRect(0, floorY - S * 0.07, w, S * 0.09);
  ctx.fillStyle = '#6A62A8';
  ctx.fillRect(0, floorY - S * 0.07, w, S * 0.025);

  for (const r of L.rooms) lightPool(ctx, r.cx, L.curedY - S * 0.05, r.w * 0.62, S * 0.5, 'rgba(255,205,120,.42)');
  lightPool(ctx, L.bench.x + L.bench.w / 2, L.bench.y, L.bench.w * 0.62, S * 1.5, 'rgba(255,190,110,.26)');
}

function lightPool(ctx, x, y, rx, ry, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

function plant(ctx, x, y, S) {
  ctx.lineJoin = 'round';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    const tx = x + i * S * 0.24;
    const ty = y - S * (1.35 - Math.abs(i) * 0.22);
    ctx.moveTo(x, y - S * 0.42);
    ctx.quadraticCurveTo(x + i * S * 0.05 - S * 0.12, y - S * 0.9, tx, ty);
    ctx.quadraticCurveTo(x + i * S * 0.16 + S * 0.12, y - S * 0.8, x, y - S * 0.42);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? '#3FA37C' : '#56BF8E';
    ctx.fill();
    stroke(ctx, S * 0.04);
  }
  ctx.beginPath();
  ctx.moveTo(x - S * 0.28, y - S * 0.46);
  ctx.lineTo(x + S * 0.28, y - S * 0.46);
  ctx.lineTo(x + S * 0.2, y);
  ctx.lineTo(x - S * 0.2, y);
  ctx.closePath();
  ctx.fillStyle = '#D9773F';
  ctx.fill();
  stroke(ctx, S * 0.05);
}

// --- дверь -------------------------------------------------------------------

function drawDoor(ctx, L, open) {
  const d = L.door;
  const S = L.size;
  const lw = S * 0.05;
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath();
  ctx.ellipse(d.cx, d.footY, d.w * 0.6, S * 0.12, 0, 0, TAU);
  ctx.fill();
  roundRect(ctx, d.x, d.y, d.w, d.h, S * 0.16);
  ctx.fillStyle = '#7B5BB0';
  ctx.fill();
  stroke(ctx, lw);
  const ix = d.x + d.w * 0.12;
  const iw = d.w * 0.76;
  const iy = d.y + S * 0.16;
  const ih = d.h - S * 0.16;
  roundRect(ctx, ix, iy, iw, ih, S * 0.1); // ночь за дверью
  ctx.fillStyle = '#0F1230';
  ctx.fill();
  stroke(ctx, lw * 0.8);
  circle(ctx, ix + iw * 0.62, iy + ih * 0.2, S * 0.14);
  ctx.fillStyle = '#FFF1B8';
  ctx.fill();
  circle(ctx, ix + iw * 0.52, iy + ih * 0.17, S * 0.12);
  ctx.fillStyle = '#0F1230';
  ctx.fill();
  const k = Math.min(1, open * 2.2);
  const lw2 = iw * (1 - k * 0.78);
  const skew = S * 0.14 * k;
  ctx.beginPath(); // створка
  ctx.moveTo(ix, iy);
  ctx.lineTo(ix + lw2, iy + skew);
  ctx.lineTo(ix + lw2, iy + ih + skew * 0.5);
  ctx.lineTo(ix, iy + ih);
  ctx.closePath();
  ctx.fillStyle = '#C98A4B';
  ctx.fill();
  stroke(ctx, lw);
  if (k < 0.6) {
    circle(ctx, ix + lw2 * 0.5, iy + ih * 0.3, Math.min(lw2 * 0.26, S * 0.2));
    ctx.fillStyle = '#FFDF8F';
    ctx.fill();
    stroke(ctx, lw * 0.8);
  }
  circle(ctx, ix + lw2 * 0.84, iy + ih * 0.58, S * 0.045);
  ctx.fillStyle = '#FFE27A';
  ctx.fill();
  stroke(ctx, lw * 0.5);
}

// --- кабинеты ----------------------------------------------------------------

function drawRoomBack(ctx, L, i, view, state, decor) {
  const r = L.rooms[i];
  const v = view.rooms[i];
  const S = L.roomSize;
  const lw = Math.max(2, L.size * 0.05);
  const y = r.signY;
  const h = r.y + r.h - y;
  roundRect(ctx, r.x, y, r.w, h, L.size * 0.2);
  ctx.fillStyle = WALL[r.icon];
  ctx.fill();
  stroke(ctx, lw);
  const f = Math.min(r.w * 0.075, L.size * 0.16);
  const ix = r.x + f;
  const iw = r.w - f * 2;
  const iy = y + r.signR * 0.55;
  const ih = r.y + r.h - iy;
  roundRect(ctx, ix, iy, iw, ih, L.size * 0.16);
  ctx.fillStyle = BACK[r.icon];
  ctx.fill();
  stroke(ctx, lw * 0.8);
  ctx.fillStyle = 'rgba(0,0,0,.22)'; // пол кабинета
  ctx.fillRect(ix + lw * 0.4, r.footY - S * 0.12, iw - lw * 0.8, r.y + r.h - r.footY + S * 0.12 - lw * 0.5);

  drawWallpaper(ctx, r, ix, iw, iy, S, lw, r.icon === 'juice' && decor.includes('portrait'));
  const treating = state.rooms[i].monster ? 1 : 0;
  if (r.icon === 'lamp') drawLampRoom(ctx, r, ix, iw, S, treating, view.time, lw);
  else if (r.icon === 'juice') drawJuiceBack(ctx, r, ix, iw, iy, S, lw);
  else drawBarberBack(ctx, r, ix, iw, iy, S, view.time, treating, lw);

  if (v.hot > 0.02 || v.nope > 0) {
    ctx.save();
    ctx.globalAlpha = v.nope > 0 ? Math.min(1, v.nope * 2) * 0.35 : v.hot * 0.22;
    roundRect(ctx, ix, iy, iw, ih, L.size * 0.16);
    ctx.fillStyle = v.nope > 0 ? '#FF3B4E' : '#FFFFFF';
    ctx.fill();
    ctx.restore();
  }
}

/** Узор на стене, а в высоком кабинете — ещё и окошко с ночью. framed — висит портрет главврача. */
function drawWallpaper(ctx, r, ix, iw, iy, S, lw, framed) {
  const step = S * 0.36;
  const y0 = iy + r.signR * 0.75;
  const y1 = r.footY - S * 0.2;
  const nx = Math.max(2, Math.floor(iw / step));
  ctx.fillStyle = 'rgba(255,255,255,.075)';
  for (let j = 0; y0 + j * step * 0.8 < y1; j++) {
    for (let i = 0; i < nx; i++) {
      const x = ix + (iw * (i + (j % 2 ? 0.75 : 0.25))) / nx;
      const y = y0 + j * step * 0.8;
      if (r.icon === 'lamp') starPath(ctx, x, y, S * 0.045, 0);
      else if (r.icon === 'juice') circle(ctx, x, y, S * 0.032);
      else {
        ctx.beginPath();
        ctx.rect(x - S * 0.012, y - S * 0.06, S * 0.024, S * 0.12);
      }
      ctx.fill();
    }
  }
  if (r.footY - S * 1.55 - y0 < S * 0.62) { // окошку тесно; портрет — на свободной стене слева
    const pw = Math.min(iw * 0.24, S * 0.5);
    if (framed) drawPortrait(ctx, ix + iw * 0.17, iy + (r.footY - iy) * 0.42, pw, pw * 1.25);
    return;
  }
  const w = Math.min(iw * 0.62, S * 0.8);
  const h = Math.min(S * 0.8, r.footY - S * 1.6 - y0);
  const x = r.cx - w / 2;
  const y = y0 + (r.footY - S * 1.5 - y0 - h) * 0.45;
  if (framed) { // вместо окошка
    drawPortrait(ctx, r.cx, y + h / 2, w, h * 1.08);
    return;
  }
  roundRect(ctx, x, y, w, h, w * 0.4);
  ctx.fillStyle = '#141836';
  ctx.fill();
  stroke(ctx, lw * 2);
  stroke(ctx, lw, WALL[r.icon]);
  circle(ctx, x + w * 0.66, y + h * 0.36, w * 0.11);
  ctx.fillStyle = '#FFF1B8';
  ctx.fill();
  starPath(ctx, x + w * 0.3, y + h * 0.6, w * 0.06, 0);
  ctx.fill();
  starPath(ctx, x + w * 0.36, y + h * 0.28, w * 0.04, 0);
  ctx.fill();
}

function drawLampRoom(ctx, r, ix, iw, S, on, time, lw) {
  const x = ix + iw * 0.8;
  const y = r.footY;
  const pulse = on ? 0.75 + Math.sin(time * 4) * 0.25 : 0.25;
  const R = Math.min(iw * 0.5, S * 1.05);
  glow(ctx, x - (on ? iw * 0.3 : 0), y - S * 0.72, on ? R : S * 0.32, '#FFD75E', pulse * 0.6);
  const w = Math.min(iw * 0.3, S * 0.42);
  roundRect(ctx, x - w / 2, y - S * 0.42, w, S * 0.42, S * 0.05); // тумбочка
  ctx.fillStyle = '#9A6BC9';
  ctx.fill();
  stroke(ctx, lw * 0.8);
  circle(ctx, x, y - S * 0.24, S * 0.03);
  ctx.fillStyle = '#FFE27A';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y - S * 0.42);
  ctx.lineTo(x, y - S * 0.62);
  stroke(ctx, lw * 1.3);
  ctx.beginPath();
  ctx.moveTo(x - w * 0.26, y - S * 0.92);
  ctx.lineTo(x + w * 0.26, y - S * 0.92);
  ctx.lineTo(x + w * 0.52, y - S * 0.6);
  ctx.lineTo(x - w * 0.52, y - S * 0.6);
  ctx.closePath();
  ctx.fillStyle = on ? '#FFF0A8' : '#F6C945';
  ctx.fill();
  stroke(ctx, lw * 0.9);
}

function drawJuiceBack(ctx, r, ix, iw, iy, S, lw) {
  const y = r.footY - S * 1.18; // полка с помидорами
  if (y < iy + r.signR * 0.6) return;
  ctx.fillStyle = '#A8683F';
  ctx.fillRect(ix + iw * 0.08, y, iw * 0.84, S * 0.07);
  for (let k = 0; k < 4; k++) {
    const x = ix + iw * (k < 2 ? 0.17 + k * 0.17 : 0.66 + (k - 2) * 0.17);
    circle(ctx, x, y - S * 0.09, S * 0.09);
    ctx.fillStyle = '#F0564F';
    ctx.fill();
    stroke(ctx, lw * 0.6);
    circle(ctx, x, y - S * 0.17, S * 0.025);
    ctx.fillStyle = '#5FCB6B';
    ctx.fill();
  }
}

function drawBarberBack(ctx, r, ix, iw, iy, S, time, on, lw) {
  const x = ix + iw * 0.87; // парикмахерский столбик
  const w = Math.min(iw * 0.1, S * 0.16);
  const y0 = r.footY - S * 1.05;
  const h = S * 0.8;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x - w / 2, y0, w, h);
  const n = 5;
  const shift = on ? (time * 0.7) % 1 : 0;
  for (let k = 0; k < n; k++) {
    const yy = y0 + ((k + shift) / n) * h;
    ctx.fillStyle = k % 2 ? '#E5484D' : '#4BA3F2';
    ctx.fillRect(x - w / 2, yy, w, Math.min(h * 0.1, y0 + h - yy));
  }
  ctx.beginPath();
  ctx.rect(x - w / 2, y0, w, h);
  stroke(ctx, lw * 0.7);
  circle(ctx, x, y0 - w * 0.3, w * 0.6);
  ctx.fillStyle = '#FFE27A';
  ctx.fill();
  stroke(ctx, lw * 0.7);
}

function drawRoomFront(ctx, L, i, view, state, drag) {
  const r = L.rooms[i];
  const v = view.rooms[i];
  const S = L.roomSize;
  const lw = Math.max(2, L.size * 0.05);
  const room = state.rooms[i];
  const k = room.monster ? room.elapsed / room.duration : 0;
  const f = Math.min(r.w * 0.075, L.size * 0.16);
  const ix = r.x + f;
  const iw = r.w - f * 2;

  if (r.icon === 'juice') drawGlass(ctx, r, ix, iw, S, room.monster ? k : -1, view.time, lw);
  else if (r.icon === 'scissors') drawCurtain(ctx, r, ix, iw, S, v.curtain, view.time, lw);

  // вывеска: значок и кольцо прогресса
  const wrong = v.nope > 0 ? Math.sin(v.nope * 40) * r.signR * 0.16 : 0;
  const x = r.signX + wrong;
  const grow = 1 + v.hot * 0.14 + (v.busy > 0 ? Math.sin(v.busy * 25) * 0.08 : 0);
  const R = r.signR * grow;
  const own = drag === r.icon && !room.closed;
  if (own) glow(ctx, x, r.signY, R * 2, COLORS[r.icon], 0.8 + Math.sin(view.time * 7) * 0.2);
  circle(ctx, x, r.signY, R);
  ctx.fillStyle = INK;
  ctx.fill();
  drawIcon(ctx, r.icon, x, r.signY, R * 0.82, room.monster ? 0.5 + Math.sin(view.time * 14) * 0.5 : 0.5);
  if (room.monster) {
    ctx.beginPath();
    ctx.arc(x, r.signY, R * 0.93, -Math.PI / 2, -Math.PI / 2 + TAU * k);
    ctx.lineCap = 'round';
    stroke(ctx, R * 0.2, '#7CF29A');
  }
  if (room.closed > 0) drawRepair(ctx, r, room.closed / state.level.repair.seconds, R, v.busy, L.size, lw);
  if (v.nope > 0) {
    const q = R * 0.62;
    ctx.beginPath();
    ctx.moveTo(x - q, r.signY - q);
    ctx.lineTo(x + q, r.signY + q);
    ctx.moveTo(x + q, r.signY - q);
    ctx.lineTo(x - q, r.signY + q);
    ctx.lineCap = 'round';
    stroke(ctx, R * 0.46);
    stroke(ctx, R * 0.26, '#FF3B4E');
  }

  // пока тащим: свой кабинет светится, чужие тускнеют
  if (drag) {
    roundRect(ctx, r.x, r.signY, r.w, r.y + r.h - r.signY, L.size * 0.2);
    if (own) {
      stroke(ctx, lw * (2 + Math.sin(view.time * 7) * 0.5), COLORS[r.icon]);
    } else {
      ctx.fillStyle = 'rgba(16,18,42,.58)';
      ctx.fill();
      circle(ctx, x, r.signY, R);
      ctx.fill();
    }
  }
}

/** Табличка ремонта: гаечный ключ на двери и кольцо, сколько ещё закрыто. */
function drawRepair(ctx, r, left, R, busy, S, lw) {
  const y0 = r.signY + R * 0.5;
  const h = r.y + r.h - y0;
  ctx.save();
  roundRect(ctx, r.x, r.signY, r.w, r.y + r.h - r.signY, S * 0.2);
  ctx.fillStyle = 'rgba(16,18,42,.6)';
  ctx.fill();
  const tw = Math.min(r.w * 0.72, S * 1.5);
  const cy = y0 + h * 0.5;
  ctx.translate(r.cx, cy);
  ctx.rotate(-0.05 + Math.sin(busy * 25) * busy * 0.3);
  ctx.beginPath(); // верёвочка
  ctx.moveTo(-tw * 0.3, -tw * 0.32);
  ctx.lineTo(0, -tw * 0.56);
  ctx.lineTo(tw * 0.3, -tw * 0.32);
  ctx.lineJoin = 'round';
  stroke(ctx, lw * 0.9);
  roundRect(ctx, -tw / 2, -tw * 0.36, tw, tw * 0.76, S * 0.12);
  ctx.fillStyle = '#FFC93C';
  ctx.fill();
  stroke(ctx, lw * 1.1);
  drawWrench(ctx, 0, tw * 0.02, tw * 0.27, '#FFFFFF');
  ctx.restore();
  circle(ctx, r.signX, r.signY, R * 0.82);
  ctx.fillStyle = 'rgba(16,18,42,.55)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(r.signX, r.signY, R * 0.93, -Math.PI / 2, -Math.PI / 2 + TAU * left);
  ctx.lineCap = 'round';
  stroke(ctx, R * 0.24, '#FF9A3C');
}

function drawGlass(ctx, r, ix, iw, S, k, time, lw) {
  const x = ix + iw * 0.8;
  const w = Math.min(iw * 0.32, S * 0.42);
  const h = S * 0.62;
  const y = r.footY + S * 0.02;
  if (k >= 0) { // трубочка ко рту
    ctx.beginPath();
    ctx.moveTo(x, y - h * 0.4);
    ctx.lineTo(x - w * 0.1, y - S * 0.82);
    ctx.quadraticCurveTo(x - w * 0.2, y - S * 0.88, r.cx + S * 0.07, y - S * 0.52);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    stroke(ctx, S * 0.075);
    stroke(ctx, S * 0.035, '#FFFFFF');
  }
  const level = k >= 0 ? 0.86 * (1 - k) + 0.06 : 0.86;
  const top = y - h * level;
  const wAt = (t) => w * (0.36 + 0.14 * t);
  ctx.beginPath();
  ctx.moveTo(x - wAt(1), y - h);
  ctx.lineTo(x + wAt(1), y - h);
  ctx.lineTo(x + wAt(0), y);
  ctx.lineTo(x - wAt(0), y);
  ctx.closePath();
  ctx.fillStyle = 'rgba(225,235,255,.35)';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - wAt(level), top);
  ctx.lineTo(x + wAt(level), top);
  ctx.lineTo(x + wAt(0), y);
  ctx.lineTo(x - wAt(0), y);
  ctx.closePath();
  ctx.fillStyle = '#E5384A';
  ctx.fill();
  if (k >= 0) {
    ctx.fillStyle = '#FFC2C2';
    for (let i = 0; i < 6; i++) { // пузырьки, лопаются над стаканом
      const t = (time * 0.9 + i * 0.29) % 1;
      circle(ctx, x + Math.sin(i * 2.4 + t * 5) * w * 0.26, y - t * h * 1.45, S * 0.018 * (1 + (i % 3) * 0.6 + t));
      ctx.fill();
    }
  }
  ctx.beginPath();
  ctx.moveTo(x - wAt(1), y - h);
  ctx.lineTo(x + wAt(1), y - h);
  ctx.lineTo(x + wAt(0), y);
  ctx.lineTo(x - wAt(0), y);
  ctx.closePath();
  ctx.lineJoin = 'round';
  stroke(ctx, lw);
}

function drawCurtain(ctx, r, ix, iw, S, closed, time, lw) {
  const y = r.footY - S * 0.62; // поверх шторки видны уши и глаза
  const bottom = r.footY + S * 0.04;
  const w = iw * (0.16 + 0.84 * closed);
  ctx.beginPath();
  ctx.moveTo(ix, y);
  ctx.lineTo(ix + iw, y);
  ctx.lineCap = 'butt';
  stroke(ctx, lw * 1.7);
  stroke(ctx, lw * 0.8, '#FFE27A');
  const n = 7;
  const shake = closed > 0.8 ? Math.sin(time * 26) * S * 0.012 : 0;
  for (let i = 0; i < n; i++) {
    const x = ix + (w * i) / n;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w / n + 0.5, y);
    ctx.lineTo(x + w / n + 0.5 + shake, bottom);
    ctx.quadraticCurveTo(x + w / n / 2 + shake, bottom + S * 0.07, x + shake, bottom);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? '#EAF4FF' : '#4BA3F2';
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(ix, y);
  ctx.lineTo(ix + w, y);
  ctx.lineTo(ix + w + shake, bottom);
  ctx.lineTo(ix + shake, bottom);
  ctx.closePath();
  ctx.lineJoin = 'round';
  stroke(ctx, lw * 0.8);
}

// --- скамья --------------------------------------------------------------------

function drawBench(ctx, L, view) {
  const b = L.bench;
  const S = L.size;
  const lw = S * 0.05;
  const pad = Math.min(S * 0.08, L.margin * 0.5);
  ctx.fillStyle = 'rgba(0,0,0,.28)';
  ctx.beginPath();
  ctx.ellipse(b.x + b.w / 2, b.y + b.h, b.w * 0.5, S * 0.09, 0, 0, TAU);
  ctx.fill();
  for (let i = 0; i <= 4; i += 2) { // ножки
    const x = b.x + b.w * (0.06 + i * 0.22);
    ctx.beginPath();
    ctx.moveTo(x, b.y + b.h * 0.4);
    ctx.lineTo(x, b.y + b.h * 0.95);
    ctx.lineCap = 'round';
    stroke(ctx, S * 0.15);
    stroke(ctx, S * 0.07, '#8A5534');
  }
  roundRect(ctx, b.x + pad, b.y, b.w - pad * 2, b.h * 0.52, S * 0.1);
  ctx.fillStyle = '#B8743F';
  ctx.fill();
  stroke(ctx, lw);
  for (let i = 0; i < L.seats.length; i++) {
    const s = L.seats[i];
    const hot = view.hoverSeat === i && (view.held || view.selected);
    if (hot) glow(ctx, s.cx, s.footY - S * 0.4, S * 0.62, '#FFFFFF', 0.35);
    roundRect(ctx, s.cx - s.w * 0.4, b.y - S * 0.07 - (hot ? S * 0.03 : 0), s.w * 0.8, S * 0.15, S * 0.075);
    ctx.fillStyle = hot ? '#FFE27A' : '#5FB8A5';
    ctx.fill();
    stroke(ctx, lw * 0.85);
  }
}

// --- облачка -------------------------------------------------------------------

function drawNeed(ctx, L, a, time) {
  const S = L.size;
  const R = L.bubble.r;
  const p = Math.max(0, a.m.patience);
  const urgent = p < 0.3 ? Math.sin(time * 13) * 0.07 : 0;
  const r = R * (1 + urgent);
  const x = a.x - (L.bubble.stacked ? 0 : a.fear * S * 0.3);
  const y = a.y - a.lift - L.bubble.dy;
  circle(ctx, x + (L.bubble.stacked ? 0 : S * 0.06 * a.fear), y + r * 1.12, r * 0.17); // хвостик
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  circle(ctx, x, y, r);
  ctx.fill();
  stroke(ctx, r * 0.36);
  circle(ctx, x, y, r);
  stroke(ctx, r * 0.24, '#4A4F80');
  ctx.beginPath();
  ctx.arc(x, y, r, -Math.PI / 2 - TAU * p, -Math.PI / 2);
  ctx.lineCap = 'butt';
  stroke(ctx, r * 0.24, patienceColor(p));
  drawIcon(ctx, MONSTERS[a.type].room, x, y, r * 0.78);
}

function drawFear(ctx, L, a, time) {
  if (a.fear < 0.05) return;
  const S = L.size;
  const k = a.fear * (1 + Math.sin(time * 11) * 0.06);
  const r = S * 0.25 * k;
  const x = a.x + (L.bubble.stacked ? 0 : S * 0.33);
  const y = a.y - L.bubble.dy - S * (L.bubble.stacked ? 0.6 : 0.05);
  ctx.beginPath(); // колючее облачко
  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * TAU + 0.1;
    const q = i % 2 ? r * 1.32 : r * 1.04;
    if (i) ctx.lineTo(x + Math.cos(ang) * q, y + Math.sin(ang) * q);
    else ctx.moveTo(x + Math.cos(ang) * q, y + Math.sin(ang) * q);
  }
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.fillStyle = '#FF5A6E';
  ctx.fill();
  stroke(ctx, S * 0.035);
  if (a.cause === SQUEEZED) drawSqueeze(ctx, x, y, r * 0.86);
  else if (a.cause) drawMug(ctx, a.cause, x, y, r * 0.86);
}

/** Значок тесноты: кругляш, который сжимают стрелки с двух сторон. */
export function drawSqueeze(ctx, x, y, r) {
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.3, r * 0.68, 0, 0, TAU);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  stroke(ctx, r * 0.14);
  for (let s = -1; s <= 1; s += 2) {
    ctx.beginPath();
    ctx.moveTo(x + s * r * 0.4, y);
    ctx.lineTo(x + s * r * 0.8, y - r * 0.44);
    ctx.lineTo(x + s * r * 0.8, y - r * 0.17);
    ctx.lineTo(x + s * r * 1.08, y - r * 0.17);
    ctx.lineTo(x + s * r * 1.08, y + r * 0.17);
    ctx.lineTo(x + s * r * 0.8, y + r * 0.17);
    ctx.lineTo(x + s * r * 0.8, y + r * 0.44);
    ctx.closePath();
    ctx.fillStyle = '#FFE27A';
    ctx.fill();
    stroke(ctx, r * 0.13);
  }
}

/** Крупная молния остриём в сторону dir (-1 влево, 1 вправо); q — половина высоты. */
export function drawBolt(ctx, x, y, dir, q) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(-dir, 1);
  ctx.rotate(-0.5);
  ctx.beginPath();
  ctx.moveTo(-q * 0.15, -q);
  ctx.lineTo(q * 0.5, -q);
  ctx.lineTo(q * 0.12, -q * 0.22);
  ctx.lineTo(q * 0.52, -q * 0.22);
  ctx.lineTo(-q * 0.35, q * 1.1);
  ctx.lineTo(-q * 0.08, q * 0.12);
  ctx.lineTo(-q * 0.5, q * 0.12);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.fillStyle = '#FFD23F';
  ctx.fill();
  stroke(ctx, q * 0.15);
  ctx.restore();
}

/** Молнии между напуганным и тем, кого он боится (в тесноте — с обеих сторон). */
function drawFearLink(ctx, L, state, i, time, held) {
  const m = state.seats[i];
  if (!m || !m.scared || m.id === held) return;
  const foe = m.fear;
  const S = L.size;
  for (let d = -1; d <= 1; d += 2) {
    const n = state.seats[i + d];
    if (!n || (foe !== SQUEEZED && n.type !== foe) || n.id === held) continue;
    const x = (L.seats[i].cx + L.seats[i + d].cx) / 2;
    const y = L.seats[i].footY - S * 0.42;
    const q = S * (Math.floor(time * 7) % 2 ? 0.27 : 0.22);
    drawBolt(ctx, x, y, d, q);
  }
}

// --- монстры ---------------------------------------------------------------------

function drawShadow(ctx, x, y, r, alpha) {
  ctx.fillStyle = `rgba(8,8,26,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.26, 0, 0, TAU);
  ctx.fill();
}

function drawActor(ctx, a) {
  let dx = 0;
  if (a.fear > 0.05) dx += Math.sin(a.pose.t * 58) * a.size * 0.018 * a.fear;
  if (a.nope > 0) dx += Math.sin(a.nope * 34) * a.size * 0.09;
  if (a.alpha < 1) ctx.globalAlpha = a.alpha;
  drawMonster(ctx, a.type, a.x + dx, a.y - a.lift, a.size, a.pose);
  ctx.globalAlpha = 1;
}

// --- полоса сверху ------------------------------------------------------------------

let clockText = '';
let clockValue = -1;
let scoreText = '0';
let scoreValue = 0;
let streakText = '';
let streakValue = 0;

function drawBar(ctx, L, state, view, muted, nightWord) {
  const { bar, heart, clock, score } = L;
  ctx.fillStyle = 'rgba(16,18,42,.78)';
  ctx.fillRect(0, 0, bar.w, bar.h);
  ctx.fillStyle = INK;
  ctx.fillRect(0, bar.h - 2, bar.w, 3);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  for (let i = 0; i < state.level.hearts; i++) {
    const x = heart.x + i * heart.step;
    const t = view.crack[i];
    const alive = i < state.hearts;
    const beat = alive && state.hearts <= 2 ? 1 + Math.max(0, Math.sin(view.time * 8)) * 0.14 : 1;
    if (!alive && t < 0.7) { // трескается: половинки разъезжаются и падают
      for (let s = -1; s <= 1; s += 2) {
        ctx.save();
        ctx.globalAlpha = 1 - t / 0.7;
        ctx.translate(x + s * t * heart.size * 0.8, heart.y + t * t * heart.size * 3);
        ctx.rotate(s * t * 1.4);
        const k = heart.size / 2;
        ctx.beginPath();
        ctx.moveTo(0, k * 0.9);
        ctx.bezierCurveTo(s * k * 1.6, -k * 0.1, s * k * 0.9, -k * 1.3, 0, -k * 0.4);
        ctx.lineTo(s * k * 0.3, 0);
        ctx.closePath();
        ctx.fillStyle = '#FF5470';
        ctx.fill();
        stroke(ctx, heart.size * 0.1);
        ctx.restore();
      }
    }
    heartPath(ctx, x, heart.y, heart.size * beat);
    ctx.fillStyle = alive ? '#FF5470' : 'rgba(255,255,255,.10)';
    ctx.fill();
    stroke(ctx, heart.size * 0.12, alive ? INK : 'rgba(255,255,255,.22)');
    if (alive) {
      ctx.beginPath();
      ctx.ellipse(x - heart.size * 0.24, heart.y - heart.size * 0.2, heart.size * 0.1, heart.size * 0.07, -0.6, 0, TAU);
      ctx.fillStyle = '#FFD0D8';
      ctx.fill();
    }
  }

  // время смены: луна ползёт к рассвету
  const k = Math.min(1, state.time / state.level.seconds);
  const left = Math.ceil(state.level.seconds - state.time);
  if (left !== clockValue) {
    clockValue = left;
    clockText = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  }
  const ch = clock.h;
  roundRect(ctx, clock.x, clock.y, clock.w, ch, ch / 2);
  ctx.fillStyle = '#2C3266';
  ctx.fill();
  stroke(ctx, 2.5);
  const knob = clock.x + ch / 2 + (clock.w - ch) * k;
  roundRect(ctx, clock.x + 2, clock.y + 2, knob - clock.x + ch / 2 - 4, ch - 4, ch / 2);
  ctx.fillStyle = k > 0.8 ? '#F08A5D' : '#6C63C7';
  ctx.fill();
  setFont(ctx, 800, ch * 0.58);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = left <= 10 && Math.floor(view.time * 4) % 2 ? '#FFE27A' : '#FFFFFF';
  ctx.fillText(clockText, clock.x + clock.w * (k < 0.45 ? 0.8 : 0.2), clock.y + ch * 0.54); // не под луной
  const kr = ch * 0.52;
  circle(ctx, knob, clock.y + ch / 2, kr);
  ctx.fillStyle = k > 0.8 ? '#FFB84D' : '#FFF1B8';
  ctx.fill();
  stroke(ctx, 2.5);
  if (k <= 0.8) {
    ctx.fillStyle = '#E5D08A';
    circle(ctx, knob - kr * 0.25, clock.y + ch * 0.4, kr * 0.2);
    ctx.fill();
    circle(ctx, knob + kr * 0.3, clock.y + ch * 0.62, kr * 0.15);
    ctx.fill();
  }

  const label = L.nightLabel;
  setFont(ctx, 800, label.size);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#B9C0F2';
  ctx.fillText(`${nightWord} ${state.night}`, label.x, label.y);

  drawGoalCounter(ctx, L.goal, state, view);

  // счёт и серия
  const shown = Math.round(view.score);
  if (shown !== scoreValue) {
    scoreValue = shown;
    scoreText = String(shown);
  }
  const fs = Math.min(bar.h * 0.44, bar.w * 0.058);
  const pop = 1 + view.scorePop * 0.3;
  const streak = Math.min(state.streak, BALANCE.streakMax);
  const sy = score.y - (streak ? fs * 0.3 : 0);
  ctx.save();
  ctx.translate(score.x, sy);
  ctx.scale(pop, pop);
  setFont(ctx, 900, fs);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFE27A';
  ctx.fillText(scoreText, 0, 0);
  ctx.restore();
  if (streak) {
    if (streak !== streakValue) {
      streakValue = streak;
      streakText = `×${(1 + streak * BALANCE.streakStep).toFixed(1)}`;
    }
    setFont(ctx, 800, fs * 0.62);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#7CF29A';
    ctx.fillText(streakText, score.x, sy + fs * 0.86);
    drawFlame(ctx, score.x - fs * (0.3 + streakText.length * 0.36), sy + fs * 1.14, fs * 0.33, view.time);
  }
  drawMute(ctx, L.mute, muted);
}

let goalText = '';
let goalDone = -1;
let goalCount = -1;

/** «7/12» рядом с часами. Остался один — подпрыгивает. */
function drawGoalCounter(ctx, g, state, view) {
  const { goal } = state.level;
  const done = Math.min(goal.count, goalProgress(state));
  if (done !== goalDone || goal.count !== goalCount) {
    goalDone = done;
    goalCount = goal.count;
    goalText = `${done}/${goal.count}`;
  }
  const last = goal.count - done === 1;
  const hop = last ? Math.abs(Math.sin(view.time * 6)) * g.r * 0.35 : 0;
  const pop = 1 + view.goalPop * 0.35;
  ctx.save();
  ctx.translate(g.x, g.y - hop);
  ctx.scale(pop, pop);
  setFont(ctx, 900, g.r * 1.75);
  const half = (g.r * 2.3 + goalText.length * g.r * 0.98) / 2;
  drawGoalIcon(ctx, goal, -half + g.r, 0, g.r);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = last || done === goal.count ? '#FFE27A' : '#FFFFFF';
  ctx.fillText(goalText, -half + g.r * 2.3, g.r * 0.08);
  ctx.restore();
}

export function drawMute(ctx, b, muted) {
  const x = b.x + b.w * 0.42;
  const y = b.y + b.h / 2;
  const s = b.w * 0.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - s, y - s * 0.5);
  ctx.lineTo(x - s * 0.3, y - s * 0.5);
  ctx.lineTo(x + s * 0.4, y - s * 1.1);
  ctx.lineTo(x + s * 0.4, y + s * 1.1);
  ctx.lineTo(x - s * 0.3, y + s * 0.5);
  ctx.lineTo(x - s, y + s * 0.5);
  ctx.closePath();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  if (muted) {
    ctx.beginPath();
    ctx.moveTo(x + s * 0.9, y - s * 0.45);
    ctx.lineTo(x + s * 1.8, y + s * 0.45);
    ctx.moveTo(x + s * 1.8, y - s * 0.45);
    ctx.lineTo(x + s * 0.9, y + s * 0.45);
    stroke(ctx, 2.6, '#FF7C8C');
  } else {
    ctx.beginPath();
    ctx.arc(x + s * 0.5, y, s * 0.7, -0.8, 0.8);
    ctx.moveTo(x + s * 0.5 + Math.cos(0.8) * s * 1.35, y - Math.sin(0.8) * s * 1.35);
    ctx.arc(x + s * 0.5, y, s * 1.35, -0.8, 0.8);
    stroke(ctx, 2.6, '#FFFFFF');
  }
}

// --- всё вместе ------------------------------------------------------------------------

/**
 * backdrop — функция, рисующая готовый фон, или null (тогда фон рисуется заново).
 * decor — открытые украшения (decorOf в quests.js).
 */
export function drawGame(ctx, L, state, view, backdrop, muted, nightWord, decor = []) {
  const S = L.size;
  ctx.save();
  if (view.shake > 0) {
    const q = view.shake * view.shake * S * 0.09;
    ctx.translate(Math.sin(view.time * 71) * q, Math.cos(view.time * 57) * q);
  }
  if (backdrop) backdrop(ctx);
  else drawBackdrop(ctx, L);
  if (L.portrait) plant(ctx, L.content.x + L.content.w - S * 0.6, L.door.footY, S);
  if (decor.includes('garland')) {
    const [a, b, c] = L.rooms;
    drawGarland(ctx, [a.x, a.cx, b.cx, c.cx, c.x + c.w], a.y + 2, a.signR * 0.6, Math.max(3, S * 0.06), view.time);
  }
  ctx.lineJoin = 'round';

  const active = view.dragging ? view.held : view.selected;
  let drag = '';
  for (const a of view.actors) if (a.id === active && a.mode === 'bench') drag = MONSTERS[a.type].room;

  for (let i = 0; i < L.rooms.length; i++) {
    drawRoomBack(ctx, L, i, view, state, decor);
    for (const a of view.actors) if (a.mode === 'room' && a.room === i && !a.air) drawActor(ctx, a);
    drawRoomFront(ctx, L, i, view, state, drag);
  }
  const { door } = L;
  if (decor.includes('rug')) drawRug(ctx, door.cx, door.footY + S * 0.06, door.w * 1.05, S * 0.3);
  drawDoor(ctx, L, view.door);
  if (decor.includes('bell')) drawBell(ctx, door.cx, door.y - S * 0.06, S * 0.36, Math.sin(view.time * 15) * view.door * 0.5);
  for (const a of view.actors) if (a.mode === 'away') drawActor(ctx, a);

  drawBench(ctx, L, view);
  // Вылеченные — под сидящими: уходя, они не закрывают чужие облачка.
  for (const a of view.actors) {
    if (a.mode !== 'cured') continue;
    drawShadow(ctx, a.x, a.y, S * 0.34, 0.3);
    drawActor(ctx, a);
  }
  for (const a of view.actors) {
    if (a.mode !== 'bench' || a.id === view.held) continue;
    drawShadow(ctx, a.x, a.y + S * 0.01, S * 0.3, 0.3);
    drawActor(ctx, a);
  }
  if (!state.over) for (let i = 0; i < state.seats.length; i++) drawFearLink(ctx, L, state, i, view.time, view.held);
  for (const a of view.actors) {
    if (a.mode !== 'bench' || a.id === view.held) continue;
    drawFear(ctx, L, a, view.time);
    drawNeed(ctx, L, a, view.time);
  }

  for (const a of view.actors) {
    if (a.mode === 'panic' || (a.mode === 'room' && a.air)) {
      drawActor(ctx, a);
      if (a.type === 'vampire' && a.landed && a.mode === 'panic') { // звёздочки над лежащим
        for (let i = 0; i < 3; i++) {
          const q = view.time * 5 + i * 2.1;
          starPath(ctx, a.x + a.side * S * 0.75 + Math.cos(q) * S * 0.3, a.y - S * 0.42 + Math.sin(q) * S * 0.09, S * 0.09, q);
          ctx.fillStyle = '#FFE27A';
          ctx.fill();
          stroke(ctx, S * 0.025);
        }
      }
    }
  }
  drawParts(ctx, view.fx);

  for (const a of view.actors) {
    if (a.mode !== 'bench' || a.id !== view.held) continue;
    drawShadow(ctx, a.x, a.y + S * 0.2, S * 0.36, 0.34);
    drawActor(ctx, a);
    drawNeed(ctx, L, a, view.time);
  }
  drawFloats(ctx, view.fx);
  ctx.restore();
  drawBar(ctx, L, state, view, muted, nightWord);
}
