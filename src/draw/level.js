// Значки уровней: цель, особенности ночи, замок, карта, конфетти.
import { INK, circle, drawIcon, heartPath, roundRect, starPath } from './icons.js';
import { setFont } from './font.js';
import { drawMug } from './monsters.js';

const TAU = Math.PI * 2;

function ink(ctx, w, color = INK) {
  ctx.lineWidth = w;
  ctx.strokeStyle = color;
  ctx.stroke();
}

/** Гаечный ключ внутри круга радиусом r. */
export function drawWrench(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) { // сначала контур, потом сам ключ
    const extra = pass ? 0 : r * 0.24;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.42);
    ctx.lineTo(0, r * 0.42);
    ink(ctx, r * 0.36 + extra, pass ? color : INK);
    ctx.lineCap = pass ? 'butt' : 'round';
    for (let s = -1; s <= 1; s += 2) { // раскрытые челюсти с двух концов
      const mid = (s * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(0, s * r * 0.74, r * 0.3, mid + 0.75, mid + TAU - 0.75);
      ink(ctx, r * 0.27 + extra, pass ? color : INK);
    }
  }
  ctx.restore();
}

/** Цель: любой вылеченный — зелёная галочка, вид — его мордочка. */
export function drawGoalIcon(ctx, goal, x, y, r) {
  circle(ctx, x, y, r);
  ctx.fillStyle = goal.kind === 'cureType' ? '#C9CFF5' : '#3DBE73';
  ctx.fill();
  ink(ctx, r * 0.16);
  if (goal.kind === 'cureType') {
    drawMug(ctx, goal.type, x, y, r * 0.84);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(x - r * 0.46, y + r * 0.04);
  ctx.lineTo(x - r * 0.1, y + r * 0.42);
  ctx.lineTo(x + r * 0.5, y - r * 0.4);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ink(ctx, r * 0.28, '#FFFFFF');
}

function number(ctx, n, x, y, size, color) {
  setFont(ctx, 900, size);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.26;
  ctx.strokeStyle = INK;
  ctx.strokeText(String(n), x, y);
  ctx.fillStyle = color;
  ctx.fillText(String(n), x, y);
}

/** Значок особенности ночи в тёмном кружке. mark — из nightMarks (balance.js). */
export function drawMark(ctx, mark, x, y, r, time) {
  circle(ctx, x, y, r);
  ctx.fillStyle = '#2C3266';
  ctx.fill();
  ink(ctx, r * 0.14);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (mark.icon === 'moon') {
    circle(ctx, x, y, r * 0.62);
    ctx.fillStyle = '#FFF1B8';
    ctx.fill();
    ink(ctx, r * 0.1);
    ctx.fillStyle = '#E5D08A';
    circle(ctx, x - r * 0.2, y - r * 0.18, r * 0.14);
    ctx.fill();
    circle(ctx, x + r * 0.22, y + r * 0.12, r * 0.18);
    ctx.fill();
    circle(ctx, x - r * 0.12, y + r * 0.32, r * 0.09);
    ctx.fill();
  } else if (mark.icon === 'clock') {
    circle(ctx, x, y, r * 0.62);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ink(ctx, r * 0.12);
    const a = time * 3;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y - r * 0.28);
    ink(ctx, r * 0.13, '#E5484D');
  } else if (mark.icon === 'crown') {
    ctx.beginPath();
    ctx.moveTo(x - r * 0.58, y + r * 0.4);
    ctx.lineTo(x - r * 0.64, y - r * 0.3);
    ctx.lineTo(x - r * 0.28, y + r * 0.02);
    ctx.lineTo(x, y - r * 0.52);
    ctx.lineTo(x + r * 0.28, y + r * 0.02);
    ctx.lineTo(x + r * 0.64, y - r * 0.3);
    ctx.lineTo(x + r * 0.58, y + r * 0.4);
    ctx.closePath();
    ctx.fillStyle = '#FFC93C';
    ctx.fill();
    ink(ctx, r * 0.12);
  } else if (mark.icon === 'seats') { // скамья с n подушками
    const w = r * 1.5;
    roundRect(ctx, x - w / 2, y + r * 0.1, w, r * 0.24, r * 0.08);
    ctx.fillStyle = '#B8743F';
    ctx.fill();
    ink(ctx, r * 0.09);
    const step = w / mark.n;
    for (let i = 0; i < mark.n; i++) {
      roundRect(ctx, x - w / 2 + step * (i + 0.12), y - r * 0.06, step * 0.76, r * 0.2, r * 0.07);
      ctx.fillStyle = '#5FB8A5';
      ctx.fill();
      ink(ctx, r * 0.07);
    }
    number(ctx, mark.n, x, y - r * 0.4, r * 0.66, '#FFFFFF');
  } else if (mark.icon === 'hearts') {
    heartPath(ctx, x, y + r * 0.04, r * 1.2);
    ctx.fillStyle = '#FF5470';
    ctx.fill();
    ink(ctx, r * 0.12);
    number(ctx, mark.n, x, y, r * 0.78, '#FFFFFF');
  } else if (mark.icon === 'repair') {
    drawWrench(ctx, x - r * 0.12, y - r * 0.1, r * 0.72, '#FFC93C');
    drawIcon(ctx, mark.room, x + r * 0.58, y + r * 0.56, r * 0.5);
  } else { // вид, который приходит чаще
    drawMug(ctx, mark.icon, x, y, r * 0.72);
  }
}

/** Огонёк серии: y — низ, r — половина высоты. */
export function drawFlame(ctx, x, y, r, time) {
  const lick = Math.sin(time * 9) * r * 0.1;
  for (const [k, color] of [[1, '#FF7A2F'], [0.52, '#FFE96B']]) {
    const q = r * k;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x - q * 1.05, y, x - q * 0.95, y - q * 0.95, x - q * 0.5, y - q * 1.3);
    ctx.quadraticCurveTo(x - q * 0.42, y - q * 0.95, x - q * 0.2, y - q * 0.95); // язычок слева
    ctx.quadraticCurveTo(x - q * 0.2, y - q * 1.6, x + q * 0.25 + lick, y - q * 2);
    ctx.bezierCurveTo(x + q * 0.2, y - q * 1.4, x + q * 1.35, y - q * 0.1, x, y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (k === 1) {
      ctx.lineJoin = 'round';
      ink(ctx, r * 0.2);
    }
  }
}

export function drawPadlock(ctx, x, y, r) {
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.arc(x, y - r * 0.25, r * 0.42, Math.PI, TAU);
  ctx.lineTo(x + r * 0.42, y);
  ctx.moveTo(x - r * 0.42, y - r * 0.25);
  ctx.lineTo(x - r * 0.42, y);
  ink(ctx, r * 0.42);
  ink(ctx, r * 0.18, '#C9CDF2');
  roundRect(ctx, x - r * 0.68, y - r * 0.12, r * 1.36, r * 1.02, r * 0.2);
  ctx.fillStyle = '#FFC93C';
  ctx.fill();
  ink(ctx, r * 0.14);
  circle(ctx, x, y + r * 0.28, r * 0.16);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.fillRect(x - r * 0.06, y + r * 0.3, r * 0.12, r * 0.32);
}

/** Значок карты: сложенный листок с дорожкой и флажком-звездой. */
export function drawMapIcon(ctx, x, y, r) {
  const w = r * 0.5;
  ctx.lineJoin = 'round';
  for (let i = -1; i <= 1; i++) {
    const up = i === 0 ? r * 0.16 : -r * 0.06;
    const dn = i === 0 ? -r * 0.06 : r * 0.16;
    const x0 = x + (i - 0.5) * w;
    ctx.beginPath();
    ctx.moveTo(x0, y - r * 0.62 + up);
    ctx.lineTo(x0 + w, y - r * 0.62 + dn);
    ctx.lineTo(x0 + w, y + r * 0.56 + dn);
    ctx.lineTo(x0, y + r * 0.56 + up);
    ctx.closePath();
    ctx.fillStyle = i === 0 ? '#E3F0D0' : '#FBF4E6';
    ctx.fill();
    ink(ctx, r * 0.11);
  }
  ctx.beginPath();
  ctx.moveTo(x - r * 0.52, y + r * 0.42);
  ctx.quadraticCurveTo(x - r * 0.1, y + r * 0.5, x - r * 0.05, y + r * 0.1);
  ctx.setLineDash([r * 0.16, r * 0.13]);
  ink(ctx, r * 0.11, '#4BA3F2');
  ctx.setLineDash([]);
  starPath(ctx, x + r * 0.26, y - r * 0.16, r * 0.34, 0);
  ctx.fillStyle = '#FFC93C';
  ctx.fill();
  ink(ctx, r * 0.09);
}

const CONFETTI = ['#FFE27A', '#FF7C93', '#7CF29A', '#8FE3FF', '#B9A8FF', '#FF9A4D'];
const PIECES = 90;
const noise = (i, k) => {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

/** Конфетти сверху: положение считается из времени, хранить нечего. */
export function drawConfetti(ctx, w, h, time) {
  const s = Math.min(w, h) * 0.018 + 3;
  for (let i = 0; i < PIECES; i++) {
    const y = -20 - noise(i, 1) * h * 0.9 + time * h * (0.34 + noise(i, 2) * 0.3);
    if (y < -20 || y > h + 20) continue;
    const x = noise(i, 3) * w + Math.sin(time * (1.5 + noise(i, 4) * 2) + i) * s * 3;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * (2 + noise(i, 5) * 4) + i);
    ctx.scale(1, Math.max(0.15, Math.abs(Math.cos(time * 5 + i)))); // листок кувыркается
    ctx.fillStyle = CONFETTI[i % CONFETTI.length];
    if (i % 3) ctx.fillRect(-s / 2, -s * 0.35, s, s * 0.7);
    else {
      circle(ctx, 0, 0, s * 0.42);
      ctx.fill();
    }
    ctx.restore();
  }
}
