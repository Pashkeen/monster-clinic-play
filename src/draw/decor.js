// Украшения клиники, открываются с рангом: коврик, гирлянда, портрет главврача, колокольчик.
import { INK, circle, glow, roundRect } from './icons.js';
import { drawMug } from './monsters.js';

const TAU = Math.PI * 2;
const BULBS = ['#FFE27A', '#FF7C93', '#7CF29A', '#8FE3FF'];

function ink(ctx, w, color = INK) {
  ctx.lineWidth = w;
  ctx.strokeStyle = color;
  ctx.stroke();
}

/** Овальный коврик с каймой; x, y — середина. */
export function drawRug(ctx, x, y, w, h) {
  const rings = [['#D8435A', 1], ['#FFE27A', 0.8], ['#D8435A', 0.68], ['#8FE3FF', 0.34]];
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) { // бахрома
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.24;
      ctx.beginPath();
      ctx.moveTo(x + side * Math.cos(a) * w * 0.47, y + Math.sin(a) * h * 0.47);
      ctx.lineTo(x + side * Math.cos(a) * w * 0.55, y + Math.sin(a) * h * 0.56);
      ink(ctx, w * 0.022, '#FFE27A');
    }
  }
  for (const [color, k] of rings) {
    ctx.beginPath();
    ctx.ellipse(x, y, (w / 2) * k, (h / 2) * k, 0, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
    if (k === 1) ink(ctx, Math.max(1.5, h * 0.09));
  }
}

/** Огоньки на провисшей верёвке через точки xs на высоте y. */
export function drawGarland(ctx, xs, y, sag, r, time, spacing = 6) {
  let n = 0;
  for (let i = 0; i + 1 < xs.length; i++) {
    const x0 = xs[i];
    const x1 = xs[i + 1];
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.quadraticCurveTo((x0 + x1) / 2, y + sag * 2, x1, y);
    ink(ctx, Math.max(1.5, r * 0.35), '#0F1230');
    const count = Math.max(2, Math.round((x1 - x0) / (r * spacing)));
    for (let k = 0; k < count; k++, n++) {
      const t = (k + 0.5) / count;
      const bx = x0 + (x1 - x0) * t;
      const by = y + sag * 4 * t * (1 - t) + r * 0.7;
      const on = Math.sin(time * 2.6 + n * 1.9) > -0.3;
      const color = BULBS[n % BULBS.length];
      if (on) glow(ctx, bx, by, r * 2.6, color, 0.55);
      ctx.beginPath();
      ctx.ellipse(bx, by, r * 0.75, r, 0, 0, TAU);
      ctx.fillStyle = on ? color : '#6A6796';
      ctx.fill();
      ink(ctx, Math.max(1, r * 0.25));
    }
  }
}

/** Главврач-привидение в золотой раме, со стетоскопом; x, y — середина. */
export function drawPortrait(ctx, x, y, w, h) {
  ctx.lineJoin = 'round';
  roundRect(ctx, x - w / 2, y - h / 2, w, h, w * 0.1);
  ctx.fillStyle = '#E9B23C';
  ctx.fill();
  ink(ctx, w * 0.055);
  roundRect(ctx, x - w * 0.38, y - h / 2 + w * 0.12, w * 0.76, h - w * 0.24, w * 0.05);
  ctx.fillStyle = '#6C8FC9';
  ctx.fill();
  ink(ctx, w * 0.035);
  drawMug(ctx, 'ghost', x, y - h * 0.04, Math.min(w * 0.33, h * 0.29));
  ctx.beginPath();
  ctx.arc(x, y + h * 0.13, w * 0.17, 0.15, Math.PI - 0.15);
  ctx.lineCap = 'round';
  ink(ctx, w * 0.075);
  ink(ctx, w * 0.035, '#FF7C93');
  circle(ctx, x, y + h * 0.13 + w * 0.19, w * 0.06);
  ctx.fillStyle = '#EDF1FF';
  ctx.fill();
  ink(ctx, w * 0.03);
}

/** Золотой колокольчик; x, y — где подвешен, swing — наклон. */
export function drawBell(ctx, x, y, s, swing) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(swing);
  ctx.lineJoin = 'round';
  circle(ctx, 0, s * 0.98, s * 0.17); // язычок
  ctx.fillStyle = '#B9771E';
  ctx.fill();
  ink(ctx, s * 0.09);
  ctx.beginPath();
  ctx.moveTo(-s * 0.58, s * 0.9);
  ctx.quadraticCurveTo(-s * 0.36, s * 0.7, -s * 0.36, s * 0.42);
  ctx.quadraticCurveTo(-s * 0.32, s * 0.08, 0, s * 0.08);
  ctx.quadraticCurveTo(s * 0.32, s * 0.08, s * 0.36, s * 0.42);
  ctx.quadraticCurveTo(s * 0.36, s * 0.7, s * 0.58, s * 0.9);
  ctx.closePath();
  ctx.fillStyle = '#FFC93C';
  ctx.fill();
  ink(ctx, s * 0.11);
  ctx.beginPath();
  ctx.moveTo(-s * 0.16, s * 0.3);
  ctx.lineTo(-s * 0.18, s * 0.6);
  ctx.lineCap = 'round';
  ink(ctx, s * 0.11, '#FFF3C4');
  circle(ctx, 0, 0, s * 0.12);
  ctx.fillStyle = '#FFC93C';
  ctx.fill();
  ink(ctx, s * 0.08);
  ctx.restore();
}

/** Одно украшение картинкой в квадрате со стороной size: для вспышки нового ранга. */
export function drawDecorIcon(ctx, id, x, y, size, time) {
  if (id === 'rug') drawRug(ctx, x, y, size * 0.95, size * 0.5);
  else if (id === 'garland') drawGarland(ctx, [x - size * 0.5, x + size * 0.5], y - size * 0.18, size * 0.17, size * 0.09, time, 2.8);
  else if (id === 'portrait') drawPortrait(ctx, x, y, size * 0.74, size * 0.92);
  else if (id === 'bell') drawBell(ctx, x, y - size * 0.45, size * 0.75, Math.sin(time * 6) * 0.2);
}

/** Украшения на заставке: стоят вокруг монстров. */
export function drawTitleDecor(ctx, L, decor, time) {
  const { size, footY, art } = L.title;
  if (decor.includes('garland')) drawGarland(ctx, [0, L.w / 3, (L.w * 2) / 3, L.w], 2, size * 0.09, Math.max(4, size * 0.045), time);
  if (decor.includes('rug')) drawRug(ctx, L.w / 2, footY + size * 0.03, Math.min(L.w * 0.8, size * 4.4), size * 0.36);
  if (decor.includes('portrait')) drawPortrait(ctx, art.left, art.y, art.h * 0.8, art.h);
  if (decor.includes('bell')) drawBell(ctx, art.right, art.y - art.h * 0.45, art.h * 0.8, Math.sin(time * 2.4) * 0.12);
}
