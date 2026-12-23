// Скелет, мумия и дракончик. Единицы те же, что в monsters.js: рост примерно 100.
import { INK, circle, heartPath } from './icons.js';
import { LW, PINK, armsUp, brows, dot, eye, ink, limb, mouth, oval } from './parts.js';

// --- скелет ---------------------------------------------------------------

const SCARF = '#E5383B';

/** Кость: тонкая палочка с шишечками на концах. */
function bone(ctx, x1, y1, x2, y2, w, color) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ink(ctx, w + LW * 1.6);
  circle(ctx, x2, y2, w * 0.85);
  ctx.fillStyle = color;
  ctx.fill();
  ink(ctx, 3.4);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineWidth = w;
  ctx.strokeStyle = color;
  ctx.stroke();
}

export function skull(ctx, p, color) {
  ctx.beginPath(); // широкий лоб, узкая челюсть
  ctx.moveTo(-14, 10);
  ctx.bezierCurveTo(-34, 8, -33, -31, 0, -31);
  ctx.bezierCurveTo(33, -31, 34, 8, 14, 10);
  ctx.lineTo(13, 20);
  ctx.quadraticCurveTo(0, 25, -13, 20);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ink(ctx);
  const m = p.mood;
  const shades = p.cured || m === 'treat';
  if (shades) { // тёмные очки
    for (let s = -1; s <= 1; s += 2) {
      ctx.beginPath();
      ctx.moveTo(s * 2, -12);
      ctx.lineTo(s * 24, -13);
      ctx.quadraticCurveTo(s * 24, 4, s * 12, 4);
      ctx.quadraticCurveTo(s * 3, 3, s * 2, -12);
      ctx.closePath();
      ctx.fillStyle = '#241C46';
      ctx.fill();
      ink(ctx, 3);
      ctx.beginPath(); // блик
      ctx.moveTo(s * 13 - 4, -9);
      ctx.lineTo(s * 13 - 8, -2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#8FE3FF';
      ctx.stroke();
    }
  } else if (m === 'faint') {
    eye(ctx, -11, -5, 8, 0, p);
    eye(ctx, 11, -5, 8, 1, p);
  } else {
    const fright = m === 'scared' || m === 'panic';
    const big = fright ? 1.3 : m === 'held' ? 1.14 : 1;
    for (let s = -1; s <= 1; s += 2) { // глазницы с огоньками
      if (p.blink > 0.5 || m === 'howl') {
        ctx.beginPath();
        ctx.moveTo(s * 11 - 7, -4);
        ctx.lineTo(s * 11 + 7, -4);
        ink(ctx, 4);
        continue;
      }
      dot(ctx, s * 11, -5, 8.2 * big, 9 * big, INK);
      const r = fright ? 2.4 : 3.8;
      const j = fright ? Math.sin(p.t * 47 + s) * 1.2 : 0;
      dot(ctx, s * 11 + p.lookX * 3.2 + j, -5 + p.lookY * 3, r, r, '#FFFFFF');
    }
    brows(ctx, 12, -20, 5, p, 3.2, 1);
  }
  ctx.beginPath(); // нос
  ctx.moveTo(0, 2);
  ctx.lineTo(-3, 8);
  ctx.lineTo(3, 8);
  ctx.closePath();
  ctx.fillStyle = INK;
  ctx.fill();
  if (m === 'panic' || m === 'held' || m === 'howl') {
    dot(ctx, 0, 15, 7, m === 'held' ? 4.5 : 7, INK);
    return;
  }
  const smile = m === 'idle' || shades ? 3.5 : m === 'scared' ? 0 : -3; // зубастая улыбка
  ctx.beginPath();
  ctx.moveTo(-11, 13 - smile * 0.5);
  ctx.quadraticCurveTo(0, 14 + smile, 11, 13 - smile * 0.5);
  for (let i = -2; i <= 2; i++) {
    const y = 13.5 + smile * 0.35 * (1 - Math.abs(i) * 0.4);
    ctx.moveTo(i * 4.4, y - 2.6);
    ctx.lineTo(i * 4.4, y + 3.4);
  }
  ink(ctx, 2.2);
}

function scarf(ctx, y, wave) {
  limb(ctx, 12, y, 22, y + 6, 23 + wave, y + 25, 8, SCARF);
  limb(ctx, -16, y - 1, 0, y + 8, 16, y - 1, 9, SCARF);
  ctx.beginPath(); // полоски на конце шарфа
  ctx.moveTo(19 + wave * 0.8, y + 18);
  ctx.lineTo(27 + wave * 0.8, y + 17);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#FFD9D9';
  ctx.stroke();
}

export function skeleton(ctx, p) {
  const color = p.cured ? '#F2B873' : p.mood === 'treat' ? '#FFE0AE' : '#FFF8E7';
  if (p.fall > 0) { // рассыпался: кучка костей, череп катится отдельно
    const drop = p.fall * p.fall;
    const h = (1 - drop) * 30;
    for (let i = 0; i < 6; i++) {
      const a = i * 1.1 + drop * (i % 2 ? 2.2 : -1.8);
      const x = (i - 2.5) * 9 * (0.4 + drop * 0.6);
      const y = -7 - (i % 3) * 5 - h * (0.4 + (i % 3) * 0.5);
      const c = Math.cos(a) * 12;
      const s = Math.sin(a) * 5;
      bone(ctx, x - c, y - s, x + c, y + s, 5, color);
    }
    scarf(ctx, -18 - h, 4);
    ctx.save();
    ctx.translate(p.roll, -26 - (1 - drop) * 42);
    ctx.rotate(p.roll / 26);
    skull(ctx, p, color);
    ctx.restore();
    return;
  }
  const up = armsUp(p) && !p.cured;
  const stride = p.walk * 7;
  const sway = p.swing * 9;
  for (let s = -1; s <= 1; s += 2) { // ноги
    const lift = Math.max(0, s * stride);
    bone(ctx, s * 6, -20, s * 10 + sway, -6 - lift, 4.6, color);
    dot(ctx, s * 13 + sway, -4 - lift, 8.5, 4.6, color);
    ink(ctx, 3.8);
  }
  const f = Math.sin(p.t * 14) * 5;
  const rest = Math.sin(p.t * 2.4) * 2;
  if (up) { // руки
    bone(ctx, -14, -41, -32, -46, 4.4, color);
    bone(ctx, -32, -46, -39, -66 + f, 4.4, color);
    bone(ctx, 14, -41, 32, -46, 4.4, color);
    bone(ctx, 32, -46, 39, -66 - f, 4.4, color);
  } else if (p.cured) { // одна рука в бок, другая машет
    bone(ctx, -14, -41, -31, -33, 4.4, color);
    bone(ctx, -31, -33, -15, -22, 4.4, color);
    bone(ctx, 14, -41, 31, -42, 4.4, color);
    bone(ctx, 31, -42, 40, -60 + f, 4.4, color);
  } else if (p.mood !== 'scared') {
    bone(ctx, -14, -41, -28, -33, 4.4, color);
    bone(ctx, -28, -33, -29, -17 + rest, 4.4, color);
    bone(ctx, 14, -41, 28, -33, 4.4, color);
    bone(ctx, 28, -33, 29, -17 - rest, 4.4, color);
  }
  ctx.beginPath(); // грудная клетка
  ctx.moveTo(-16, -45);
  ctx.quadraticCurveTo(-21, -27, -9, -17);
  ctx.lineTo(9, -17);
  ctx.quadraticCurveTo(21, -27, 16, -45);
  ctx.closePath();
  ctx.fillStyle = '#4B3F86';
  ctx.fill();
  ink(ctx);
  ctx.beginPath();
  ctx.moveTo(0, -44);
  ctx.lineTo(0, -19);
  for (let i = 0; i < 3; i++) {
    const w = 13 - i * 2;
    ctx.moveTo(-w, -39 + i * 7);
    ctx.quadraticCurveTo(0, -34 + i * 7, w, -39 + i * 7);
  }
  ctx.lineWidth = 3.8;
  ctx.strokeStyle = color;
  ctx.stroke();
  limb(ctx, -9, -17, 0, -13, 9, -17, 5, color); // таз

  ctx.save();
  ctx.translate(0, -70);
  ctx.rotate(-p.tilt * 0.4);
  skull(ctx, p, color);
  ctx.restore();
  scarf(ctx, -48, Math.sin(p.t * 3) * 3 - p.swing * 14 - (p.cured ? 5 : 0));
  if (p.mood === 'scared') { // держится за челюсть
    const j = Math.sin(p.t * 40);
    bone(ctx, -20, -34, -16, -51 + j, 4.4, color);
    bone(ctx, 20, -34, 16, -51 - j, 4.4, color);
  }
}

// --- мумия ------------------------------------------------------------------

const WRAP = '#F2DDB0';
const WRAP_LINE = '#C39A5E';
const TEAL = '#1FC7B6';

function ribbon(ctx, x, y, dx, dy, wave, w) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.bezierCurveTo(x + dx * 0.3, y + dy * 0.3 - wave, x + dx * 0.6, y + dy * 0.6 + wave, x + dx, y + dy);
  ctx.lineCap = 'butt';
  ink(ctx, w + LW * 1.5);
  ctx.lineWidth = w;
  ctx.strokeStyle = WRAP;
  ctx.stroke();
  ctx.lineCap = 'round';
}

function mummyEye(ctx, x, side, p) {
  const m = p.mood;
  if (m === 'faint' || m === 'treat' || m === 'cured' || m === 'howl' || p.blink > 0.5) {
    if (m === 'cured' || m === 'treat') { // довольный прищур — бирюзовой дугой
      ctx.beginPath();
      ctx.arc(x, 3, 6.5, Math.PI * 1.1, Math.PI * 1.9);
    } else {
      ctx.beginPath();
      ctx.moveTo(x - 6, 0);
      ctx.lineTo(x + 6, 0);
    }
    ctx.lineWidth = 4;
    ctx.strokeStyle = TEAL;
    ctx.stroke();
    return;
  }
  const fright = m === 'scared' || m === 'panic';
  const r = fright ? 9.6 : m === 'held' ? 8.6 : 7.4;
  circle(ctx, x, 0, r);
  ctx.fillStyle = fright ? '#D9FFFA' : TEAL;
  ctx.fill();
  ink(ctx, 2.6);
  const q = fright ? 2.6 : 3.6;
  const j = fright ? Math.sin(p.t * 47 + side) * 0.9 : 0;
  dot(ctx, x + p.lookX * 3 + j, p.lookY * 3, q, q, INK);
  if (!fright) dot(ctx, x + p.lookX * 3 - 2.2, p.lookY * 3 - 2.6, 1.8, 1.8, '#FFFFFF');
}

export function mummyHead(ctx, p) {
  const m = p.mood;
  ctx.beginPath(); // голова
  ctx.moveTo(-26, 0);
  ctx.bezierCurveTo(-28, -36, 28, -36, 26, 0);
  ctx.bezierCurveTo(25, 26, -25, 26, -26, 0);
  ctx.closePath();
  ctx.fillStyle = WRAP;
  ctx.fill();
  ink(ctx);
  ctx.beginPath();
  ctx.moveTo(-19, -18);
  ctx.quadraticCurveTo(4, -11, 20, -17);
  ctx.moveTo(-10, -25);
  ctx.quadraticCurveTo(6, -23, 14, -24);
  ctx.moveTo(-22, 13);
  ctx.quadraticCurveTo(-14, 16, -10, 16);
  ctx.moveTo(22, 13);
  ctx.quadraticCurveTo(14, 17, 10, 16);
  if (p.back) {
    ctx.moveTo(-25, -4);
    ctx.quadraticCurveTo(0, 6, 25, -6);
    ctx.moveTo(-24, 7);
    ctx.quadraticCurveTo(0, 2, 24, 6);
  }
  ctx.lineWidth = 3;
  ctx.strokeStyle = WRAP_LINE;
  ctx.stroke();
  if (!p.back) {
    ctx.beginPath(); // щель между бинтами, из неё смотрят глаза
    ctx.moveTo(-24, -7);
    ctx.quadraticCurveTo(0, -13, 24, -8);
    ctx.lineTo(24, 7);
    ctx.quadraticCurveTo(0, 10, -24, 7);
    ctx.closePath();
    ctx.fillStyle = '#33245C';
    ctx.fill();
    ink(ctx, 3);
    mummyEye(ctx, -11, 0, p);
    mummyEye(ctx, 11, 1, p);
    if (m === 'cured') dot(ctx, 0, 15, 5, 3.6, '#7A1F3D');
    else mouth(ctx, 14, 5, p, 0);
    dot(ctx, -19, 11, 4, 2.6, PINK);
    dot(ctx, 19, 11, 4, 2.6, PINK);
  }
}

export function mummy(ctx, p) {
  const m = p.mood;
  const loose = p.cured || m === 'panic';
  const stride = p.walk * 6;
  const wave = Math.sin(p.t * (loose ? 11 : 3)) * (loose ? 9 : 3);
  const squeeze = m === 'scared' ? 0.9 : 1;

  if (loose) { // распущенные ленты
    ribbon(ctx, -20, -36, -36, -8 + wave, wave, 8);
    ribbon(ctx, 20, -28, 38, 4 - wave, -wave, 8);
    ribbon(ctx, 12, -88, 32, -14 + wave, wave, 8);
  } else {
    ribbon(ctx, 16, -86, 20 - p.swing * 14, 9 + wave * 0.6, wave, 7); // хвостик на макушке
  }
  for (let s = -1; s <= 1; s += 2) {
    dot(ctx, s * 12, -5 - Math.max(0, s * stride), 11, 6.5, WRAP);
    ink(ctx, 4);
  }
  ctx.save();
  ctx.scale(squeeze, 1);
  ctx.beginPath(); // тело-кокон
  ctx.moveTo(-17, -52);
  ctx.bezierCurveTo(-31, -38, -28, -8, -13, -6);
  ctx.lineTo(13, -6);
  ctx.bezierCurveTo(28, -8, 31, -38, 17, -52);
  ctx.closePath();
  ctx.fillStyle = WRAP;
  ctx.fill();
  ink(ctx);
  ctx.beginPath(); // витки
  ctx.moveTo(-23, -36);
  ctx.quadraticCurveTo(0, -26, 23, -39);
  ctx.moveTo(-24, -26);
  ctx.quadraticCurveTo(2, -30, 24, -22);
  ctx.moveTo(-21, -15);
  ctx.quadraticCurveTo(0, -9, 21, -18);
  ctx.lineWidth = 3;
  ctx.strokeStyle = WRAP_LINE;
  ctx.stroke();
  ctx.restore();

  const f = Math.sin(p.t * 13) * 5;
  const rest = Math.sin(p.t * 2.2) * 2;
  if (armsUp(p)) {
    limb(ctx, -20, -42, -34, -44, -41, -60 + f, 10, WRAP);
    limb(ctx, 20, -42, 34, -44, 41, -60 - f, 10, WRAP);
  } else if (m === 'scared') { // прижал лапки: тесно
    limb(ctx, -20, -40, -24, -26, -7, -29, 9, WRAP);
    limb(ctx, 20, -40, 24, -26, 7, -34, 9, WRAP);
  } else { // руки вперёд, как положено мумии
    limb(ctx, -20, -42, -35, -42, -34, -29 + rest, 10, WRAP);
    limb(ctx, 20, -42, 35, -42, 34, -29 - rest, 10, WRAP);
  }

  ctx.save();
  ctx.translate(0, -68);
  ctx.rotate(-p.tilt * 0.35);
  ctx.scale(squeeze, 1);
  mummyHead(ctx, p);
  ctx.restore();
}

// --- дракончик -----------------------------------------------------------------

const SKIN = '#58C963';
const SKIN_LIGHT = '#A9EC8C';
const BELLY = '#FFE99B';
const WING = '#FF9A4D';
const HICCUP = 2.3; // раз в сколько секунд икает
const HICCUP_LENGTH = 0.42;

/** Язык пламени из точки (x, y) в сторону angle, 0 — вниз. */
export function flame(ctx, x, y, angle, size, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  for (let i = 0; i < 2; i++) {
    const k = size * (i ? 0.55 : 1);
    const lick = Math.sin(t * 31 + i) * k * 0.14;
    ctx.beginPath();
    ctx.moveTo(0, -k * 0.05);
    ctx.bezierCurveTo(-k * 0.62, k * 0.3, -k * 0.34, k * 0.75, lick, k * 1.25);
    ctx.bezierCurveTo(k * 0.34, k * 0.75, k * 0.62, k * 0.3, 0, -k * 0.05);
    ctx.closePath();
    ctx.fillStyle = i ? '#FFE96B' : '#FF7A2F';
    ctx.fill();
    if (!i) ink(ctx, 3.4);
  }
  ctx.restore();
}

/** hic: 0 — спокоен, до 1 — середина «ик». */
export function dragonHead(ctx, p, hic) {
  const m = p.mood;
  for (let s = -1; s <= 1; s += 2) { // ушки-плавники и рожки
    ctx.beginPath();
    ctx.moveTo(s * 20, -10);
    ctx.lineTo(s * 37, -17 + (m === 'scared' || m === 'sad' ? 9 : 0));
    ctx.lineTo(s * 33, -6);
    ctx.lineTo(s * 36, 2);
    ctx.lineTo(s * 22, 3);
    ctx.closePath();
    ctx.fillStyle = WING;
    ctx.fill();
    ink(ctx, 3.8);
    ctx.beginPath();
    ctx.moveTo(s * 7, -21);
    ctx.quadraticCurveTo(s * 9, -34, s * 18, -38);
    ctx.quadraticCurveTo(s * 20, -26, s * 18, -17);
    ctx.closePath();
    ctx.fillStyle = '#FFF3D0';
    ctx.fill();
    ink(ctx, 3.8);
  }
  ctx.beginPath(); // голова: сверху узкая, мордочка широкая
  ctx.moveTo(-22, -8);
  ctx.bezierCurveTo(-21, -31, 21, -31, 22, -8);
  ctx.bezierCurveTo(33, 4, 25, 23, 0, 23);
  ctx.bezierCurveTo(-25, 23, -33, 4, -22, -8);
  ctx.closePath();
  ctx.fillStyle = SKIN;
  ctx.fill();
  ink(ctx);
  dot(ctx, 0, 10, 21, 10.5, SKIN_LIGHT);
  dot(ctx, -21, 4, 5, 3.4, PINK);
  dot(ctx, 21, 4, 5, 3.4, PINK);
  dot(ctx, -5.5, 4, 2, 2.6, INK);
  dot(ctx, 5.5, 4, 2, 2.6, INK);
  if (hic > 0) { // сам испугался
    p.mood = 'panic';
    eye(ctx, -10, -9, 7, 0, p);
    eye(ctx, 10, -9, 7, 1, p);
    p.mood = m;
    dot(ctx, 0, 14, 5 + hic * 2, 4 + hic * 3, '#7A1F3D');
    ink(ctx, 3);
  } else {
    eye(ctx, -10, -9, 7.4, 0, p);
    eye(ctx, 10, -9, 7.4, 1, p);
    if (m !== 'idle') brows(ctx, 11, -21, 5, p, 3.4, 0);
    mouth(ctx, 12, 9, p, m === 'idle' ? 1 : 0);
  }
}

export function dragon(ctx, p) {
  const m = p.mood;
  const calm = m === 'idle' || m === 'worry' || m === 'held';
  const phase = p.t % HICCUP;
  const hic = calm && phase < HICCUP_LENGTH ? Math.sin((phase / HICCUP_LENGTH) * Math.PI) : 0;
  const up = armsUp(p);
  const stride = p.walk * 7;
  if (p.rocket) { // струя огня снизу
    flame(ctx, -9, -8, 0.12, 44 + Math.sin(p.t * 40) * 6, p.t);
    flame(ctx, 9, -8, -0.12, 44 + Math.cos(p.t * 37) * 6, p.t + 1);
  }
  ctx.translate(0, -hic * 7);

  const wag = Math.sin(p.t * 4) * 5 + p.swing * 10; // хвост со стрелкой
  limb(ctx, 14, -12, 40, -4, 41 + wag * 0.4, -26, 9, SKIN);
  ctx.beginPath();
  ctx.moveTo(41 + wag * 0.4, -44);
  ctx.lineTo(51 + wag * 0.4, -25);
  ctx.lineTo(32 + wag * 0.4, -25);
  ctx.closePath();
  ctx.fillStyle = WING;
  ctx.fill();
  ink(ctx, 3.8);

  const flap = Math.sin(p.t * (up ? 22 : 3)) * (up ? 9 : 2.5) + hic * 9; // крылышки
  for (let s = -1; s <= 1; s += 2) {
    ctx.beginPath();
    ctx.moveTo(s * 19, -44);
    ctx.lineTo(s * 43, -57 - flap);
    ctx.quadraticCurveTo(s * 40, -46 - flap * 0.5, s * 44, -39 - flap * 0.4);
    ctx.quadraticCurveTo(s * 33, -38, s * 31, -30);
    ctx.quadraticCurveTo(s * 25, -34, s * 19, -30);
    ctx.closePath();
    ctx.fillStyle = WING;
    ctx.fill();
    ink(ctx, 4);
  }
  for (let s = -1; s <= 1; s += 2) {
    dot(ctx, s * 14, -5 - Math.max(0, s * stride), 12, 6.5, SKIN);
    ink(ctx, 4);
  }
  oval(ctx, 0, -29, 27, 25); // пузо
  ctx.fillStyle = SKIN;
  ctx.fill();
  ink(ctx);
  dot(ctx, 0, -25, 18, 19, BELLY);
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const w = 12 - Math.abs(i - 1) * 2;
    ctx.moveTo(-w, -34 + i * 9);
    ctx.quadraticCurveTo(0, -30 + i * 9, w, -34 + i * 9);
  }
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#E3BC5E';
  ctx.stroke();
  const f = Math.sin(p.t * 15) * 4;
  if (up || hic > 0.2) {
    limb(ctx, -21, -38, -30, -36, -33, -49 + f, 8, SKIN);
    limb(ctx, 21, -38, 30, -36, 33, -49 - f, 8, SKIN);
  } else {
    limb(ctx, -22, -36, -27, -26, -14, -25, 8, SKIN);
    limb(ctx, 22, -36, 27, -26, 14, -25, 8, SKIN);
  }

  ctx.save();
  ctx.translate(0, -69);
  ctx.rotate(-p.tilt * 0.35);
  dragonHead(ctx, p, hic);
  if (hic > 0.05) { // «ик!» — огонёк то влево, то вправо
    const side = Math.floor(p.t / HICCUP) % 2 ? 1 : -1;
    flame(ctx, side * 7, 14, -side * 1.35, 12 + hic * 26, p.t);
  }
  ctx.restore();

  const alpha = ctx.globalAlpha;
  if (m === 'treat') { // пар из ушей
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 6; i++) {
      const s = i % 2 ? 1 : -1;
      const k = (p.t * 1.3 + i * 0.17) % 1;
      ctx.globalAlpha = alpha * (1 - k) * 0.85;
      circle(ctx, s * (36 + k * 17), -76 - k * 15 + Math.sin(k * 9) * 2, 3.5 + k * 6);
      ctx.fill();
    }
  }
  if (p.cured) { // дымок сердечком
    for (let i = 0; i < 2; i++) {
      const k = (p.t * 0.75 + i * 0.5) % 1;
      ctx.globalAlpha = alpha * Math.min(1, (1 - k) * 2);
      heartPath(ctx, 14 + Math.sin(k * 5) * 7, -80 - k * 58, 12 + k * 28);
      ctx.fillStyle = '#FFC4DA';
      ctx.fill();
      ink(ctx, 3);
    }
  }
  ctx.globalAlpha = alpha;
}
