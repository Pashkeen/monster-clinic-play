// Монстры. Единицы: рост примерно 100, точка (0, 0) — между ступнями, вверх — минус.
import { INK, circle, glow, roundRect } from './icons.js';
import {
  LW, PINK, TAU, armsUp, brows, createPose, dot, eye, ink, limb, mouth, oval, sweat,
} from './parts.js';
import { dragon, dragonHead, mummy, mummyHead, skeleton, skull } from './newcomers.js';

export { createPose };

// --- привидение -----------------------------------------------------------

function ghost(ctx, p) {
  const lit = p.cured || p.mood === 'treat';
  const body = lit ? '#FFF7D2' : '#F1EEFF';
  const wave = p.t * 5;
  const up = armsUp(p);
  const float = Math.sin(p.t * 2.6) * 2 - 3;
  ctx.translate(0, float);
  if (p.cured) glow(ctx, 0, -46, 74, '#FFE27A', 0.55 + Math.sin(p.t * 6) * 0.12);

  const ay = up ? -70 + Math.sin(p.t * 13) * 5 : p.mood === 'scared' ? -44 : -34;
  const ax = p.mood === 'scared' ? 30 : 46;
  limb(ctx, -28, -42, -40, -42, -ax, ay, 10, body);
  limb(ctx, 28, -42, 40, -42, ax, up ? -70 - Math.sin(p.t * 13) * 5 : ay, 10, body);

  const sway = p.swing * 10;
  ctx.beginPath();
  ctx.moveTo(-34 + sway, -5);
  ctx.bezierCurveTo(-39, -44, -38, -92, 0, -92);
  ctx.bezierCurveTo(38, -92, 39, -44, 34 + sway, -5);
  for (let i = 0; i < 3; i++) { // подол волной
    const x = 34 - i * 22.7;
    const d = Math.sin(wave + i * 1.7) * 2.5;
    ctx.quadraticCurveTo(x - 5 + sway, 7 + d, x - 11.3 + sway, 5 + d);
    ctx.quadraticCurveTo(x - 18 + sway, 3 + d, x - 22.7 + sway, i === 2 ? -5 : -9);
  }
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  ink(ctx);
  ctx.beginPath(); // тень сбоку
  ctx.moveTo(30 + sway, -9);
  ctx.bezierCurveTo(36, -44, 33, -78, 14, -86);
  ctx.bezierCurveTo(26, -66, 26, -40, 20 + sway, -11);
  ctx.closePath();
  ctx.fillStyle = lit ? 'rgba(240,170,60,.28)' : 'rgba(126,108,220,.26)';
  ctx.fill();

  // ночной колпак
  const flop = Math.sin(p.t * 3) * 3 - p.swing * 14;
  ctx.beginPath();
  ctx.moveTo(-29, -74);
  ctx.bezierCurveTo(-24, -110, 14, -116, 45 + flop, -92);
  ctx.bezierCurveTo(30, -96, 26, -88, 29, -74);
  ctx.quadraticCurveTo(0, -86, -29, -74);
  ctx.closePath();
  ctx.fillStyle = '#5F7BFF';
  ctx.fill();
  ink(ctx);
  ctx.beginPath();
  ctx.moveTo(-10, -99);
  ctx.quadraticCurveTo(-6, -90, -9, -82);
  ctx.moveTo(11, -103);
  ctx.quadraticCurveTo(14, -92, 12, -82);
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#A9B8FF';
  ctx.stroke();
  limb(ctx, -29, -75, 0, -87, 29, -75, 6, '#FFFFFF');
  circle(ctx, 46 + flop, -90, 7.5);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ink(ctx, 3.6);

  dot(ctx, -22, -43, 6, 4, PINK);
  dot(ctx, 22, -43, 6, 4, PINK);
  const m = p.mood;
  if (m === 'idle' || m === 'worry' || m === 'sad' || m === 'no') {
    if (p.blink > 0.5) {
      eye(ctx, -12, -55, 7, 0, p);
      eye(ctx, 12, -55, 7, 1, p);
    } else {
      for (let s = -1; s <= 1; s += 2) { // глаза-бусины
        const x = s * 12 + p.lookX * 2.5;
        const y = -55 + p.lookY * 2;
        dot(ctx, x, y, 6.2, 8.6, INK);
        dot(ctx, x - 1.8, y - 3.2, 2.3, 2.8, '#FFFFFF');
        dot(ctx, x + 2, y + 3.4, 1.2, 1.4, '#FFFFFF');
      }
    }
    if (m !== 'idle') brows(ctx, 12, -69, 5, p, 3.4, 0);
  } else {
    eye(ctx, -12, -55, 7.6, 0, p);
    eye(ctx, 12, -55, 7.6, 1, p);
    if (m === 'scared' || m === 'panic') brows(ctx, 13, -66, 5, p, 3.4, 0);
  }
  mouth(ctx, -38, 8, p, 0);
}

// --- вампир ---------------------------------------------------------------

const VAMP_SKIN = '#D3F2DF';

function vampireHead(ctx, p) {
  for (let s = -1; s <= 1; s += 2) { // уши
    ctx.beginPath();
    ctx.moveTo(s * 19, -9);
    ctx.quadraticCurveTo(s * 30, -14, s * 36, -15);
    ctx.quadraticCurveTo(s * 32, 2, s * 19, 6);
    ctx.closePath();
    ctx.fillStyle = VAMP_SKIN;
    ctx.fill();
    ink(ctx, 4);
  }
  ctx.beginPath(); // лицо с острым подбородком
  ctx.moveTo(-24, -4);
  ctx.bezierCurveTo(-24, -30, 24, -30, 24, -4);
  ctx.bezierCurveTo(24, 12, 12, 23, 0, 23);
  ctx.bezierCurveTo(-12, 23, -24, 12, -24, -4);
  ctx.closePath();
  ctx.fillStyle = VAMP_SKIN;
  ctx.fill();
  ink(ctx);
  ctx.beginPath(); // волосы мысиком
  ctx.moveTo(-25, -2);
  ctx.bezierCurveTo(-31, -39, 31, -39, 25, -2);
  ctx.quadraticCurveTo(21, -14, 11, -16);
  ctx.lineTo(0, -7);
  ctx.lineTo(-11, -16);
  ctx.quadraticCurveTo(-21, -14, -25, -2);
  ctx.closePath();
  ctx.fillStyle = '#6A4FD0';
  ctx.fill();
  ink(ctx);
  ctx.beginPath();
  ctx.moveTo(-14, -23);
  ctx.quadraticCurveTo(-5, -30, 8, -27);
  ctx.lineWidth = 3.6;
  ctx.strokeStyle = '#B9A8FF';
  ctx.stroke();
  dot(ctx, -16, 8, 5, 3, PINK);
  dot(ctx, 16, 8, 5, 3, PINK);
  eye(ctx, -9.5, 0, 7, 0, p, VAMP_SKIN);
  eye(ctx, 9.5, 0, 7, 1, p, VAMP_SKIN);
  brows(ctx, 10, -10, 5.5, p, 3.6, -2.5);
  mouth(ctx, 12, p.cured ? 10 : 8, p, 1);
}

function vampire(ctx, p) {
  const stride = p.walk * 5;
  const flap = Math.sin(p.t * 3) * 1.5 + p.swing * 12;
  ctx.scale(1.1, 1.1);
  const up = armsUp(p) && !p.cured;
  dot(ctx, -10, -3 - Math.max(0, stride), 10, 5.5, '#2A2050');
  ink(ctx, 4);
  dot(ctx, 10, -3 + Math.min(0, stride), 10, 5.5, '#2A2050');
  ink(ctx, 4);

  ctx.beginPath(); // воротник
  ctx.moveTo(0, -40);
  ctx.quadraticCurveTo(-30, -48, -39, -82);
  ctx.quadraticCurveTo(-26, -78, -18, -66);
  ctx.lineTo(18, -66);
  ctx.quadraticCurveTo(26, -78, 39, -82);
  ctx.quadraticCurveTo(30, -48, 0, -40);
  ctx.closePath();
  ctx.fillStyle = '#E5484D';
  ctx.fill();
  ink(ctx);

  const wide = up ? 12 : 0;
  ctx.beginPath(); // плащ
  ctx.moveTo(-17, -48);
  if (up) ctx.lineTo(-44, -62 + Math.sin(p.t * 14) * 4);
  ctx.quadraticCurveTo(-34 - wide, -28, -35 - wide * 0.4 + flap, -6);
  ctx.quadraticCurveTo(-26 + flap, -13, -19 + flap, -5);
  ctx.quadraticCurveTo(-10 + flap * 0.6, -12, 0, -6);
  ctx.quadraticCurveTo(10 + flap * 0.6, -12, 19 + flap, -5);
  ctx.quadraticCurveTo(26 + flap, -13, 35 + wide * 0.4 + flap, -6);
  if (up) {
    ctx.quadraticCurveTo(34 + wide, -28, 44, -62 - Math.sin(p.t * 14) * 4);
    ctx.lineTo(17, -48);
  } else ctx.quadraticCurveTo(34, -28, 17, -48);
  ctx.closePath();
  ctx.fillStyle = '#8450F0';
  ctx.fill();
  ink(ctx);
  ctx.beginPath(); // жилет
  ctx.moveTo(-9, -47);
  ctx.lineTo(9, -47);
  ctx.quadraticCurveTo(17, -26, 13, -11);
  ctx.quadraticCurveTo(0, -8, -13, -11);
  ctx.quadraticCurveTo(-17, -26, -9, -47);
  ctx.closePath();
  ctx.fillStyle = '#33265F';
  ctx.fill();
  ink(ctx, 3);
  ctx.beginPath();
  ctx.moveTo(-8, -46);
  ctx.lineTo(8, -46);
  ctx.lineTo(0, -22);
  ctx.closePath();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  if (p.mood === 'faint') { // руки крест-накрест
    limb(ctx, -20, -40, -4, -34, 11, -27, 6, '#8450F0');
    limb(ctx, 20, -40, 4, -34, -11, -27, 6, '#8450F0');
  } else if (p.mood === 'scared') {
    const j = Math.sin(p.t * 40);
    limb(ctx, -24, -28, -22, -38, -11, -38 + j, 7, '#8450F0');
    limb(ctx, 24, -28, 22, -38, 11, -38 - j, 7, '#8450F0');
    dot(ctx, -9, -39 + j, 5, 4.5, VAMP_SKIN);
    dot(ctx, 9, -39 - j, 5, 4.5, VAMP_SKIN);
  }

  ctx.save();
  ctx.translate(0, -67);
  ctx.rotate(-p.tilt * 0.35);
  ctx.scale(1.08, 1.08);
  vampireHead(ctx, p);
  ctx.restore();
  if (p.mood !== 'scared') { // бабочка
    ctx.beginPath();
    ctx.moveTo(0, -42);
    ctx.lineTo(-10, -47);
    ctx.lineTo(-10, -36);
    ctx.lineTo(10, -47);
    ctx.lineTo(10, -36);
    ctx.closePath();
    ctx.fillStyle = '#E5484D';
    ctx.fill();
    ink(ctx, 3);
  }

  if (p.cured) { // пакет томатного сока
    const y = -34 + Math.sin(p.t * 9) * 2;
    limb(ctx, 20, -36, 30, -28, 33, y + 6, 7, '#8450F0');
    ctx.beginPath();
    ctx.moveTo(36, y - 14);
    ctx.quadraticCurveTo(35, -56, 14, -53);
    ink(ctx, 5.4);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
    roundRect(ctx, 25, y - 14, 23, 29, 3);
    ctx.fillStyle = '#E5484D';
    ctx.fill();
    ink(ctx, 3.6);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(27, y - 12, 19, 6);
    dot(ctx, 36.5, y + 4, 6, 5.5, '#FF8A5C');
    dot(ctx, 36.5, y - 1, 3, 1.6, '#5FCB6B');
    dot(ctx, 27, y + 8, 5, 4, VAMP_SKIN);
  }
}

// --- оборотень --------------------------------------------------------------

const FUR = '#C9793C';
const FUR_LIGHT = '#F3C893';
const BALD = '#FFB1BE';
const BALD_DARK = '#F58CA2';

/** Мохнатый контур: зубцы шерсти вокруг овала, посчитан один раз. */
function furry(rx, ry, n, depth) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU - Math.PI / 2;
    const b = ((i + 0.62) / n) * TAU - Math.PI / 2;
    const d = depth * (0.75 + 0.5 * Math.abs(Math.sin(i * 2.3)));
    pts.push(Math.cos(a) * rx, Math.sin(a) * ry, Math.cos(b) * (rx + d), Math.sin(b) * (ry + d));
  }
  return pts;
}
const FUR_BODY = furry(27, 26, 13, 7);
const FUR_HEAD = furry(27, 22, 14, 7);

function furPath(ctx, pts, x, y) {
  ctx.beginPath();
  ctx.moveTo(x + pts[0], y + pts[1]);
  for (let i = 2; i < pts.length - 2; i += 4) {
    ctx.lineTo(x + pts[i], y + pts[i + 1]);
    ctx.lineTo(x + pts[i + 2], y + pts[i + 3]);
  }
  ctx.closePath();
}

function wolfHead(ctx, p) {
  const bald = p.cured;
  const fur = bald ? BALD : FUR;
  const droop = p.mood === 'scared' || p.mood === 'sad' || p.mood === 'worry' ? 9 : 0;
  for (let s = -1; s <= 1; s += 2) { // уши
    ctx.beginPath();
    ctx.moveTo(s * 7, -16);
    ctx.lineTo(s * (27 + droop), -42 + droop * 1.4);
    ctx.lineTo(s * 28, -7);
    ctx.closePath();
    ctx.fillStyle = fur;
    ctx.fill();
    ink(ctx);
    ctx.beginPath();
    ctx.moveTo(s * 14, -18);
    ctx.lineTo(s * (24 + droop * 0.8), -33 + droop * 1.2);
    ctx.lineTo(s * 24, -13);
    ctx.closePath();
    ctx.fillStyle = bald ? BALD_DARK : '#FFB9A6';
    ctx.fill();
  }
  if (bald) {
    oval(ctx, 0, 0, 25, 21);
  } else furPath(ctx, FUR_HEAD, 0, 0);
  ctx.fillStyle = fur;
  ctx.fill();
  ink(ctx);
  if (bald) { // тот самый хохолок
    const s = Math.sin(p.t * 7) * 4;
    ctx.beginPath();
    ctx.moveTo(-9, -18);
    ctx.quadraticCurveTo(-13, -30, -9 + s, -40);
    ctx.quadraticCurveTo(-4, -33, -2, -30);
    ctx.quadraticCurveTo(0, -42, 7 + s, -49);
    ctx.quadraticCurveTo(7, -37, 8, -31);
    ctx.quadraticCurveTo(12, -36, 18 + s, -37);
    ctx.quadraticCurveTo(12, -28, 9, -18);
    ctx.quadraticCurveTo(0, -23, -9, -18);
    ctx.closePath();
    ctx.fillStyle = FUR;
    ctx.fill();
    ink(ctx, 4);
    dot(ctx, -19, 5, 7, 4.5, '#FF5F7E');
    dot(ctx, 19, 5, 7, 4.5, '#FF5F7E');
  }
  const howl = p.mood === 'howl' ? -5 : 0;
  oval(ctx, 0, 10 + howl, 15, 11);
  ctx.fillStyle = bald ? '#FFD9DF' : FUR_LIGHT;
  ctx.fill();
  ink(ctx, 3.4);
  eye(ctx, -11, -5, 7, 0, p);
  eye(ctx, 11, -5, 7, 1, p);
  brows(ctx, 12, -15, 6, p, bald ? 3 : 5.5, 1);
  mouth(ctx, 13 + howl, 8, p, -1);
  dot(ctx, 0, 3 + howl * 1.6, 6.5, 4.8, INK);
  dot(ctx, -2, 1.6 + howl * 1.6, 2, 1.2, '#FFFFFF');
}

function wolf(ctx, p) {
  const bald = p.cured;
  const fur = bald ? BALD : FUR;
  const happy = p.mood === 'idle' || p.mood === 'held';
  const wag = Math.sin(p.t * (happy ? 7 : 3)) * (happy ? 8 : 3) + p.swing * 10;
  const stride = p.walk * 7;

  if (bald) { // хвост-верёвочка с кисточкой
    limb(ctx, 16, -14, 36, -8, 38 + wag * 0.6, -30, 4, BALD);
    dot(ctx, 38 + wag * 0.6, -34, 6, 8, FUR, 0.3);
    ink(ctx, 3.4);
  } else {
    const low = p.mood === 'scared' ? 16 : 0;
    ctx.beginPath();
    ctx.moveTo(18, -10);
    ctx.quadraticCurveTo(40, -4, 44 + wag * 0.5, -28 + low);
    ctx.lineTo(48 + wag, -46 + low * 1.6);
    ctx.lineTo(37 + wag * 0.7, -41 + low * 1.4);
    ctx.quadraticCurveTo(26, -38, 18, -26);
    ctx.closePath();
    ctx.fillStyle = FUR;
    ctx.fill();
    ink(ctx);
  }
  for (let s = -1; s <= 1; s += 2) { // лапы
    const lift = Math.max(0, s * stride);
    if (bald) {
      ctx.beginPath();
      ctx.moveTo(s * 9, -14);
      ctx.lineTo(s * 9, -5 - lift);
      ink(ctx, 11);
      ctx.lineWidth = 5.5;
      ctx.strokeStyle = BALD;
      ctx.stroke();
    }
    dot(ctx, s * (bald ? 12 : 15), -4 - lift, bald ? 9 : 12, 6, fur);
    ink(ctx, 4);
  }
  if (bald) {
    oval(ctx, 0, -30, 19, 21);
    ctx.fillStyle = BALD;
    ctx.fill();
    ink(ctx);
    ctx.beginPath(); // трусы в горошек
    ctx.moveTo(-19.5, -28);
    ctx.quadraticCurveTo(0, -23, 19.5, -28);
    ctx.lineTo(19, -10);
    ctx.lineTo(3, -8);
    ctx.lineTo(0, -13);
    ctx.lineTo(-3, -8);
    ctx.lineTo(-19, -10);
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ink(ctx, 3.8);
    dot(ctx, -12, -20, 2.8, 2.8, '#4BA3F2');
    dot(ctx, -2, -18, 2.8, 2.8, '#4BA3F2');
    dot(ctx, 9, -20, 2.8, 2.8, '#4BA3F2');
    dot(ctx, -9, -12, 2.2, 2.2, '#4BA3F2');
    dot(ctx, 12, -13, 2.2, 2.2, '#4BA3F2');
    limb(ctx, -17, -40, -28, -26, -7, -33, 6, BALD); // прикрывается лапами
    limb(ctx, 17, -40, 28, -24, 6, -29, 6, BALD);
  } else {
    furPath(ctx, FUR_BODY, 0, -30);
    ctx.fillStyle = FUR;
    ctx.fill();
    ink(ctx);
    dot(ctx, 0, -25, 16, 17, FUR_LIGHT);
    const up = armsUp(p);
    if (up || p.mood === 'howl') {
      const f = Math.sin(p.t * 15) * 5;
      limb(ctx, -25, -38, -38, -42, -42, -58 + f, 10, FUR);
      limb(ctx, 25, -38, 38, -42, 42, -58 - f, 10, FUR);
    } else if (p.mood !== 'scared') {
      const f = Math.sin(p.t * 2.2) * 1.5;
      limb(ctx, -25, -38, -35, -28, -25, -18 + f, 10, FUR);
      limb(ctx, 25, -38, 35, -28, 25, -18 + f, 10, FUR);
    }
  }
  ctx.save();
  ctx.translate(0, bald ? -63 : -67);
  ctx.rotate(-p.tilt * 0.35 + (p.mood === 'howl' ? -0.35 : 0));
  wolfHead(ctx, p);
  ctx.restore();
  if (!bald && p.mood === 'scared') { // грызёт когти
    const j = Math.sin(p.t * 40);
    limb(ctx, -26, -34, -26, -44, -10, -45 + j, 9, FUR);
    limb(ctx, 26, -34, 26, -44, 10, -45 - j, 9, FUR);
  }
}

// --- общее --------------------------------------------------------------

const DRAW = { ghost, vampire, wolf, skeleton, mummy, dragon };

export function drawMonster(ctx, type, x, y, size, p) {
  const breath = Math.sin(p.t * 2.7) * 0.018;
  const k = size / 100;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.translate(x, y - p.pivot * size);
  if (p.tilt) ctx.rotate(p.tilt);
  ctx.translate(0, p.pivot * size);
  ctx.scale(k * p.face * (1 - p.sq * 0.75 - breath), k * (1 + p.sq + breath));
  DRAW[type](ctx, p);
  if ((p.mood === 'scared' || p.mood === 'panic') && !p.fall) sweat(ctx, p, 30, -78);
  ctx.restore();
}

const MUG = createPose();
MUG.t = 0.3;

/** Мордочка для облачка страха, вписана в круг радиусом r. */
export function drawMug(ctx, type, x, y, r) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.translate(x, y);
  if (type === 'ghost') {
    ctx.scale(r / 56, r / 56);
    ctx.translate(0, 56);
    ghost(ctx, MUG);
  } else {
    ctx.scale(r / 38, r / 38);
    ctx.translate(0, type === 'vampire' ? 5 : 9);
    if (type === 'wolf') wolfHead(ctx, MUG);
    else if (type === 'dragon') dragonHead(ctx, MUG, 0);
    else if (type === 'mummy') mummyHead(ctx, MUG);
    else if (type === 'skeleton') skull(ctx, MUG, '#FFF8E7');
    else vampireHead(ctx, MUG);
  }
  ctx.restore();
}

/** Обёртка холста, которая красит всё одним цветом: силуэт ещё не открытого монстра. */
function plainContext(ctx) {
  const plain = {};
  for (const name of ['save', 'restore', 'translate', 'rotate', 'scale', 'beginPath', 'closePath', 'moveTo', 'lineTo',
    'quadraticCurveTo', 'bezierCurveTo', 'arc', 'ellipse', 'rect', 'fill', 'stroke', 'fillRect']) {
    plain[name] = (...args) => ctx[name](...args);
  }
  for (const name of ['lineWidth', 'lineCap', 'lineJoin', 'globalAlpha']) {
    Object.defineProperty(plain, name, { get: () => ctx[name], set: (v) => { ctx[name] = v; } });
  }
  plain.fillStyle = plain.strokeStyle = ''; // сюда монстр пишет свои цвета, а холст их не видит
  return plain;
}

let plainFor = null;
let plain = null;

export function drawSilhouette(ctx, type, x, y, size, p) {
  if (plainFor !== ctx) {
    plainFor = ctx;
    plain = plainContext(ctx);
  }
  ctx.save();
  ctx.fillStyle = ctx.strokeStyle = '#5D64A8'; // светлая кромка
  drawMonster(plain, type, x, y + size * 0.02, size * 1.05, p);
  ctx.fillStyle = ctx.strokeStyle = '#12142E';
  drawMonster(plain, type, x, y, size, p);
  ctx.restore();
}
