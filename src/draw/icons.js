// Значки кабинетов и мелкие фигуры. Рисуются вокруг точки (x, y) радиусом r.
export const INK = '#1A1433';
export const COLORS = { lamp: '#F6C945', juice: '#E5484D', scissors: '#4BA3F2' };
const TAU = Math.PI * 2;

export function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
}

export function roundRect(ctx, x, y, w, h, r) {
  const q = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + q, y);
  ctx.lineTo(x + w - q, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + q);
  ctx.lineTo(x + w, y + h - q);
  ctx.quadraticCurveTo(x + w, y + h, x + w - q, y + h);
  ctx.lineTo(x + q, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - q);
  ctx.lineTo(x, y + q);
  ctx.quadraticCurveTo(x, y, x + q, y);
  ctx.closePath();
}

export function starPath(ctx, x, y, r, turn = 0) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = turn - Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? r * 0.5 : r;
    if (i) ctx.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
    else ctx.moveTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  ctx.closePath();
}

export function heartPath(ctx, x, y, s) {
  const k = s / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + k * 0.9);
  ctx.bezierCurveTo(x - k * 1.6, y - k * 0.1, x - k * 0.9, y - k * 1.3, x, y - k * 0.4);
  ctx.bezierCurveTo(x + k * 0.9, y - k * 1.3, x + k * 1.6, y - k * 0.1, x, y + k * 0.9);
  ctx.closePath();
}

/** Мягкое сияние без градиента: несколько прозрачных кругов. */
export function glow(ctx, x, y, r, color, power) {
  const a = ctx.globalAlpha;
  ctx.fillStyle = color;
  const n = r > 110 ? 14 : 7;
  for (let i = 1; i <= n; i++) {
    ctx.globalAlpha = (a * power * 0.8) / n;
    circle(ctx, x, y, (r * i) / n);
    ctx.fill();
  }
  ctx.globalAlpha = a;
}

/** Сам предмет, без цветного кружка. Размер — в единицах r = 10. */
export function drawSymbol(ctx, icon, x, y, r, open = 0.5) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r / 10, r / 10);
  ctx.lineWidth = 1.5;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  if (icon === 'lamp') {
    ctx.beginPath(); // ножка и подставка
    ctx.moveTo(0, 1);
    ctx.lineTo(0, 6);
    ctx.moveTo(-3.4, 6.3);
    ctx.lineTo(3.4, 6.3);
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-2.6, -6.4);
    ctx.lineTo(2.6, -6.4);
    ctx.lineTo(6, 1.2);
    ctx.lineTo(-6, 1.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (icon === 'juice') {
    ctx.beginPath(); // трубочка
    ctx.moveTo(0.6, -2);
    ctx.lineTo(2.4, -7.4);
    ctx.lineTo(5.2, -7.4);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-4.8, -4.4);
    ctx.lineTo(4.8, -4.4);
    ctx.lineTo(3.6, 7);
    ctx.lineTo(-3.6, 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#C21F33';
    ctx.beginPath();
    ctx.moveTo(-4.4, -1);
    ctx.lineTo(4.4, -1);
    ctx.lineTo(3.6, 7);
    ctx.lineTo(-3.6, 7);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-4.8, -4.4);
    ctx.lineTo(4.8, -4.4);
    ctx.lineTo(3.6, 7);
    ctx.lineTo(-3.6, 7);
    ctx.closePath();
    ctx.stroke();
  } else {
    const a = 0.42 + open * 0.3;
    for (let s = -1; s <= 1; s += 2) {
      ctx.save();
      ctx.rotate(a * s);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); // лезвие
      ctx.moveTo(-1.5, 1.6);
      ctx.lineTo(-1.4, -6.4);
      ctx.quadraticCurveTo(-0.6 * s, -10, 1.4, -6.4);
      ctx.lineTo(1.5, 1.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 2.1;
      ctx.beginPath(); // кольцо
      ctx.ellipse(0, 4.9, 2.3, 2.9, 0, 0, TAU);
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.restore();
    }
    ctx.fillStyle = INK;
    circle(ctx, 0, 0.4, 1);
    ctx.fill();
  }
  ctx.restore();
}

/** Цветной кружок со значком. */
export function drawIcon(ctx, icon, x, y, r, open) {
  circle(ctx, x, y, r);
  ctx.fillStyle = COLORS[icon];
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, r * 0.12);
  ctx.strokeStyle = INK;
  ctx.stroke();
  drawSymbol(ctx, icon, x, y, r * 0.88, open);
}
