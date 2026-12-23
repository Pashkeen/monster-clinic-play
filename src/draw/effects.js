// Частицы, всплывающие очки и дрожь экрана. Частицы лежат в готовом пуле.
import { setFont } from './font.js';
import { INK, circle, starPath } from './icons.js';

const POOL = 180;
const GRAVITY = { star: 260, fluff: 60, scrap: 90, dust: -20, spark: 0, half: 700, ring: 0, dizzy: 0 };

export function createFx() {
  const parts = [];
  for (let i = 0; i < POOL; i++) {
    parts.push({ on: false, kind: '', x: 0, y: 0, vx: 0, vy: 0, t: 0, life: 1, size: 1, color: '', turn: 0, spin: 0 });
  }
  const floats = [];
  for (let i = 0; i < 8; i++) floats.push({ on: false, text: '', x: 0, y: 0, t: 0, size: 1 });
  return { parts, floats, next: 0, nextFloat: 0 };
}

export function clearFx(fx) {
  for (const p of fx.parts) p.on = false;
  for (const f of fx.floats) f.on = false;
}

export function spawn(fx, kind, x, y, vx, vy, life, size, color) {
  const p = fx.parts[fx.next];
  fx.next = (fx.next + 1) % POOL;
  p.on = true;
  p.kind = kind;
  p.x = x;
  p.y = y;
  p.vx = vx;
  p.vy = vy;
  p.t = 0;
  p.life = life;
  p.size = size;
  p.color = color;
  p.turn = Math.random() * 6;
  p.spin = (Math.random() - 0.5) * 9;
}

const STAR_COLORS = ['#FFE27A', '#FFFFFF', '#FF9DB0', '#8FE3FF'];

export function burst(fx, x, y, S) {
  spawn(fx, 'ring', x, y, 0, 0, 0.45, S * 1.1, '#FFE27A');
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + Math.random() * 0.3;
    const v = S * (2.2 + Math.random() * 2.2);
    spawn(fx, 'star', x, y, Math.cos(a) * v, Math.sin(a) * v - S, 0.7 + Math.random() * 0.4,
      S * (0.08 + Math.random() * 0.09), STAR_COLORS[i % 4]);
  }
}

export function dust(fx, x, y, S, n) {
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1;
    spawn(fx, 'dust', x + side * S * 0.2, y, side * S * (0.4 + Math.random() * 1.1), -S * Math.random() * 0.35,
      0.35 + Math.random() * 0.2, S * (0.07 + Math.random() * 0.06), '#C9CDF2');
  }
}

export function fluff(fx, x, y, S) {
  const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6;
  const v = S * (1.2 + Math.random() * 1.6);
  spawn(fx, 'fluff', x, y, Math.cos(a) * v, Math.sin(a) * v, 0.9 + Math.random() * 0.5, S * (0.07 + Math.random() * 0.06),
    Math.random() < 0.7 ? '#C9793C' : '#F3C893');
}

/** Обрезок бинта. */
export function scrap(fx, x, y, S) {
  const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6;
  const v = S * (1.3 + Math.random() * 1.7);
  spawn(fx, 'scrap', x, y, Math.cos(a) * v, Math.sin(a) * v, 0.9 + Math.random() * 0.5, S * (0.13 + Math.random() * 0.08), '#F2DDB0');
}

export function floatText(fx, text, x, y, size) {
  const f = fx.floats[fx.nextFloat];
  fx.nextFloat = (fx.nextFloat + 1) % fx.floats.length;
  f.on = true;
  f.text = text;
  f.x = x;
  f.y = y;
  f.t = 0;
  f.size = size;
}

export function stepFx(fx, dt) {
  for (const p of fx.parts) {
    if (!p.on) continue;
    p.t += dt;
    if (p.t >= p.life) {
      p.on = false;
      continue;
    }
    p.vy += GRAVITY[p.kind] * dt;
    if (p.kind === 'fluff' || p.kind === 'star' || p.kind === 'scrap') {
      const drag = Math.exp(-2.6 * dt);
      p.vx *= drag;
      p.vy *= drag;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.turn += p.spin * dt;
  }
  for (const f of fx.floats) {
    if (!f.on) continue;
    f.t += dt;
    if (f.t > 1.3) f.on = false;
  }
}

export function drawParts(ctx, fx) {
  ctx.lineJoin = 'round';
  for (const p of fx.parts) {
    if (!p.on) continue;
    const k = p.t / p.life;
    ctx.globalAlpha = p.kind === 'half' ? 1 - k * k : Math.min(1, (1 - k) * 2.2);
    ctx.fillStyle = p.color;
    if (p.kind === 'star') {
      starPath(ctx, p.x, p.y, p.size, p.turn);
      ctx.fill();
      ctx.lineWidth = Math.max(1, p.size * 0.18);
      ctx.strokeStyle = INK;
      ctx.stroke();
    } else if (p.kind === 'ring') {
      circle(ctx, p.x, p.y, p.size * (0.25 + 0.75 * Math.sqrt(k)));
      ctx.lineWidth = p.size * 0.16 * (1 - k);
      ctx.strokeStyle = p.color;
      ctx.stroke();
    } else if (p.kind === 'fluff') { // клочок — три кружка
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = p.turn + i * 2.1;
        const x = p.x + Math.cos(a) * p.size * 0.6;
        const y = p.y + Math.sin(a) * p.size * 0.6;
        ctx.moveTo(x + p.size * 0.75, y);
        ctx.arc(x, y, p.size * 0.75, 0, Math.PI * 2);
      }
      ctx.fill();
    } else if (p.kind === 'scrap') { // извивающаяся ленточка
      const c = Math.cos(p.turn) * p.size;
      const s = Math.sin(p.turn) * p.size;
      ctx.beginPath();
      ctx.moveTo(p.x - c, p.y - s);
      ctx.bezierCurveTo(p.x - c * 0.3 - s, p.y - s * 0.3 + c, p.x + c * 0.3 + s, p.y + s * 0.3 - c, p.x + c, p.y + s);
      ctx.lineCap = 'round';
      ctx.lineWidth = p.size * 0.75;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.lineWidth = p.size * 0.45;
      ctx.strokeStyle = p.color;
      ctx.stroke();
    } else if (p.kind === 'half') {
      drawHalfHeart(ctx, p.x, p.y, p.size, p.turn, p.spin > 0 ? 1 : -1, p.color);
    } else {
      circle(ctx, p.x, p.y, p.size * (p.kind === 'dust' ? 0.7 + k : 1 - k * 0.5));
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawHalfHeart(ctx, x, y, s, turn, side, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(side * turn * 0.12);
  const k = s / 2;
  ctx.beginPath();
  ctx.moveTo(0, k * 0.9);
  ctx.bezierCurveTo(side * k * 1.6, -k * 0.1, side * k * 0.9, -k * 1.3, 0, -k * 0.4);
  ctx.lineTo(side * k * 0.3, -k * 0.05);
  ctx.lineTo(-side * k * 0.15, k * 0.3);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = s * 0.1;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.restore();
}

/** Большое сердце трескается над тем, кого потеряли. */
export function breakHeart(fx, x, y, S) {
  for (let s = -1; s <= 1; s += 2) {
    spawn(fx, 'half', x + s * S * 0.03, y, s * S * 0.9, -S * 1.6, 0.9, S * 0.5, '#FF5470');
    const p = fx.parts[(fx.next + POOL - 1) % POOL];
    p.spin = s * 8;
    p.turn = 0;
  }
}

export function drawFloats(ctx, fx) {
  for (const f of fx.floats) {
    if (!f.on) continue;
    const pop = f.t < 0.18 ? 0.5 + (f.t / 0.18) * 0.7 : 1.2 - Math.min(0.2, (f.t - 0.18) * 1.5);
    const y = f.y - f.size * 1.3 * (1 - Math.exp(-3 * f.t));
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1.3 - f.t) * 3);
    ctx.translate(f.x, y);
    ctx.scale(pop, pop);
    setFont(ctx, 900, f.size);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = f.size * 0.24;
    ctx.strokeStyle = INK;
    ctx.strokeText(f.text, 0, 0);
    ctx.fillStyle = '#FFE27A';
    ctx.fillText(f.text, 0, 0);
    ctx.restore();
  }
}

