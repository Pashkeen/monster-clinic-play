// Общие части монстров: поза, лицо, руки. Единицы: рост примерно 100, точка (0, 0) — между ступнями, вверх — минус.
import { INK, circle } from './icons.js';

export const TAU = Math.PI * 2;
export const LW = 4.6;
export const PINK = '#FF9DB0';

/**
 * Поза. mood: idle, worry, scared, held, treat, cured, panic, howl, faint, sad, no.
 * Один объект на монстра, переиспользуется.
 */
export function createPose() {
  return {
    t: 0, mood: 'idle', blink: 0, lookX: 0, lookY: 0,
    sq: 0, tilt: 0, pivot: 0, swing: 0, walk: 0, face: 1, cured: false, shy: false,
    back: false, // повёрнут спиной (мумия кружится)
    fall: 0, roll: 0, // скелет рассыпался: 0..1 и куда укатился череп
    rocket: false, // дракончик летит на своём огне
  };
}

export function ink(ctx, w = LW) {
  ctx.lineWidth = w;
  ctx.strokeStyle = INK;
  ctx.stroke();
}
export function oval(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
}
export function dot(ctx, x, y, rx, ry, color, rot = 0) {
  oval(ctx, x, y, rx, ry, rot);
  ctx.fillStyle = color;
  ctx.fill();
}
/** Рука, лапа или хвост: толстая линия с контуром. */
export function limb(ctx, x1, y1, cx, cy, x2, y2, w, color) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(cx, cy, x2, y2);
  ink(ctx, w + LW * 1.7);
  ctx.lineWidth = w;
  ctx.strokeStyle = color;
  ctx.stroke();
}

// --- лицо ---------------------------------------------------------------

export const armsUp = (p) => p.mood === 'held' || p.mood === 'panic' || p.mood === 'cured';

export function eye(ctx, x, y, r, side, p, lid) {
  const mood = p.mood;
  if (mood === 'faint') {
    ctx.beginPath();
    ctx.moveTo(x - r * 0.7, y - r * 0.7);
    ctx.lineTo(x + r * 0.7, y + r * 0.7);
    ctx.moveTo(x + r * 0.7, y - r * 0.7);
    ctx.lineTo(x - r * 0.7, y + r * 0.7);
    ink(ctx, 3.6);
    return;
  }
  if (mood === 'treat' || (mood === 'cured' && !p.shy)) {
    ctx.beginPath();
    ctx.arc(x, y + r * 0.5, r * 0.95, Math.PI * 1.1, Math.PI * 1.9);
    ink(ctx, 3.8);
    return;
  }
  if (mood === 'howl' || p.blink > 0.5) {
    ctx.beginPath();
    ctx.arc(x, y - r * 0.3, r * 0.9, Math.PI * 0.12, Math.PI * 0.88);
    ink(ctx, 3.6);
    return;
  }
  const fright = mood === 'scared' || mood === 'panic';
  const R = fright ? r * 1.4 : mood === 'held' ? r * 1.18 : r;
  circle(ctx, x, y, R);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ink(ctx, 3);
  const pr = fright ? R * 0.27 : R * 0.6;
  const jitter = fright ? Math.sin(p.t * 47 + side) * 0.7 : 0;
  const px = x + p.lookX * (R - pr) * 0.75 + jitter;
  const py = y + p.lookY * (R - pr) * 0.75;
  dot(ctx, px, py, pr, pr, INK);
  if (!fright) dot(ctx, px - pr * 0.35, py - pr * 0.4, pr * 0.34, pr * 0.34, '#FFFFFF');
  if (lid && !fright && mood !== 'held' && mood !== 'worry') {
    ctx.beginPath(); // полуприкрытое веко
    ctx.arc(x, y, R, Math.PI * 1.03, Math.PI * 1.97);
    ctx.closePath();
    ctx.fillStyle = lid;
    ctx.fill();
    ink(ctx, 3);
  }
}

export function brows(ctx, x, y, w, p, width, normal) {
  const m = p.mood;
  if (m === 'treat' || m === 'cured' || m === 'howl' || m === 'faint') return;
  // k > 0 — «домиком», k < 0 — сердито
  const k = m === 'scared' || m === 'panic' || m === 'worry' || m === 'sad' ? 4 : m === 'no' ? -4 : normal;
  const up = m === 'scared' || m === 'panic' ? -5 : 0;
  ctx.beginPath();
  ctx.moveTo(-x - w, y + up + k * 0.5);
  ctx.lineTo(-x + w, y + up - k * 0.5);
  ctx.moveTo(x - w, y + up - k * 0.5);
  ctx.lineTo(x + w, y + up + k * 0.5);
  ink(ctx, width);
}

/** Рот. fangs: 0 — нет, 1 — клыки сверху, -1 — зубы снизу. */
export function mouth(ctx, y, w, p, fangs) {
  const m = p.mood;
  ctx.beginPath();
  if (m === 'scared') {
    ctx.moveTo(-w, y + 2);
    for (let i = 1; i <= 4; i++) {
      const x = -w + (w * i) / 2;
      ctx.quadraticCurveTo(x - w / 4, y + (i % 2 ? -4 : 7), x, y + 2);
    }
    ink(ctx, 3.4);
    return;
  }
  if (m === 'panic' || m === 'howl' || m === 'held') {
    const k = m === 'held' ? 0.55 : 1;
    oval(ctx, 0, y + 2, w * 0.75 * k, w * k * (m === 'howl' ? 1.1 : 0.95));
    ctx.fillStyle = '#7A1F3D';
    ctx.fill();
    ink(ctx, 3.4);
    if (k === 1) dot(ctx, 0, y + 2 + w * 0.45, w * 0.4, w * 0.3, '#FF7C93');
    return;
  }
  if (m === 'treat' || m === 'cured') {
    const grin = p.shy ? 0.6 : 1.25;
    const W = w * grin;
    ctx.moveTo(-W, y - 1);
    ctx.quadraticCurveTo(0, y + 2, W, y - 1);
    ctx.quadraticCurveTo(W * 0.7, y + W * 0.95, 0, y + W * 0.95);
    ctx.quadraticCurveTo(-W * 0.7, y + W * 0.95, -W, y - 1);
    ctx.closePath();
    ctx.fillStyle = '#7A1F3D';
    ctx.fill();
    ink(ctx, 3.4);
    if (fangs) teeth(ctx, y + 0.8, W * 0.55, 4.6, 1);
    return;
  }
  const bend = m === 'sad' || m === 'worry' || m === 'no' || m === 'faint' ? -4 : 5;
  ctx.moveTo(-w * 0.8, y - bend * 0.2);
  ctx.quadraticCurveTo(0, y + bend * (fangs < 0 ? 1.7 : 1), w * 0.8, y - bend * 0.2);
  ink(ctx, 3.4);
  if (fangs > 0 || (fangs && bend > 0)) teeth(ctx, y + (bend > 0 ? (fangs < 0 ? 2.6 : 1.4) : -1), w * 0.45, 3.2, fangs);
}

export function teeth(ctx, y, x, size, dir) {
  ctx.fillStyle = '#FFFFFF';
  for (let s = -1; s <= 1; s += 2) {
    ctx.beginPath();
    ctx.moveTo(s * x - size * 0.6, y);
    ctx.lineTo(s * x + size * 0.6, y);
    ctx.lineTo(s * x, y + size * 1.6 * dir);
    ctx.closePath();
    ctx.fill();
    ink(ctx, 1.6);
  }
}

export function sweat(ctx, p, x, y) {
  for (let i = 0; i < 3; i++) {
    const k = (p.t * 1.1 + i * 0.37) % 1;
    const s = i === 1 ? -1 : 1;
    const dx = s * (x + k * 9 + (i === 2 ? 3 : 0));
    const dy = y - 6 + k * k * 34 - i * 5;
    ctx.beginPath();
    ctx.moveTo(dx, dy - 8);
    ctx.quadraticCurveTo(dx + 6.5, dy + 3, dx, dy + 4);
    ctx.quadraticCurveTo(dx - 6.5, dy + 3, dx, dy - 8);
    ctx.closePath();
    ctx.fillStyle = '#7FD8FF';
    ctx.fill();
    ink(ctx, 2);
  }
}
