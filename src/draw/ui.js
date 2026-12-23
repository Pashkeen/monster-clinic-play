// Общие детали экранов: текст, кнопки, звёзды, карточка.
import { INK, roundRect, starPath } from './icons.js';
import { drawMapIcon } from './level.js';
import { MIN_TEXT, setFont } from './font.js';

/** Текст по центру: переносит по словам, а если строк больше maxLines — уменьшает. */
export function textBlock(ctx, text, x, y, maxW, size, weight, maxLines, fill, outline) {
  const words = text.split(' ');
  let lines = [];
  for (let s = Math.max(size, MIN_TEXT); s >= MIN_TEXT; s *= 0.92) {
    size = s;
    setFont(ctx, weight, s);
    lines = [''];
    for (const word of words) {
      const next = lines[lines.length - 1] ? lines[lines.length - 1] + ' ' + word : word;
      if (ctx.measureText(next).width <= maxW || !lines[lines.length - 1]) lines[lines.length - 1] = next;
      else lines.push(word);
    }
    if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxW)) break;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  const step = size * 1.12;
  lines.forEach((line, i) => {
    const yy = y + (i - (lines.length - 1) / 2) * step;
    if (outline) {
      ctx.lineWidth = size * 0.24;
      ctx.strokeStyle = INK;
      ctx.strokeText(line, x, yy + size * 0.05);
    }
    ctx.fillStyle = fill;
    ctx.fillText(line, x, yy);
  });
}

export function button(ctx, b, label, time, pressed) {
  const k = pressed ? 0.95 : 1 + Math.sin(time * 3.4) * 0.018;
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h / 2 + (pressed ? 3 : 0));
  ctx.scale(k, k);
  const r = b.h * 0.36;
  roundRect(ctx, -b.w / 2, -b.h / 2 + 6, b.w, b.h, r);
  ctx.fillStyle = INK;
  ctx.fill();
  roundRect(ctx, -b.w / 2, -b.h / 2, b.w, b.h, r);
  ctx.fillStyle = '#FFC93C';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  roundRect(ctx, -b.w / 2 + 8, -b.h / 2 + 6, b.w - 16, b.h * 0.26, r * 0.5);
  ctx.fillStyle = 'rgba(255,255,255,.4)';
  ctx.fill();
  textBlock(ctx, label, 0, b.h * 0.04, b.w * 0.86, b.h * 0.46, 900, 1, INK, false);
  ctx.restore();
}

/** Квадратная кнопка с картой. */
export function mapButton(ctx, b, pressed) {
  const y = b.y + (pressed ? 3 : 0);
  roundRect(ctx, b.x, b.y + 5, b.w, b.h, b.h * 0.3);
  ctx.fillStyle = INK;
  ctx.fill();
  roundRect(ctx, b.x, y, b.w, b.h, b.h * 0.3);
  ctx.fillStyle = '#8FA2F0';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  drawMapIcon(ctx, b.x + b.w / 2, y + b.h / 2, b.h * 0.38);
}

export function star(ctx, x, y, r, tilt, on) {
  starPath(ctx, x, y, r, tilt);
  ctx.fillStyle = on ? '#FFC93C' : '#D9D0C2';
  ctx.fill();
  ctx.lineWidth = r * 0.16;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/** Звезда и число рядом: сколько звёзд собрано. x — левый край. */
export function starCount(ctx, n, x, y, size) {
  star(ctx, x + size * 0.6, y, size * 0.6, 0, true);
  setFont(ctx, 900, size);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.24;
  ctx.strokeStyle = INK;
  ctx.strokeText(String(n), x + size * 1.4, y + size * 0.05);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(String(n), x + size * 1.4, y + size * 0.05);
}

export function panel(ctx, c) {
  roundRect(ctx, c.x, c.y, c.w, c.h, 26);
  ctx.fillStyle = '#FBF4E6';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.stroke();
}
