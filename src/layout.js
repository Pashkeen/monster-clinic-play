// Раскладка: размер окна -> прямоугольники. Чистая функция, экран не трогает.
// Прямоугольник — { x, y, w, h }. У мест, кабинетов и двери есть ещё cx (середина)
// и footY (линия, на которой стоит монстр).
import { FLOOR_NIGHTS, ROOMS } from './balance.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const FINGER = 56; // место на скамье не уже и не ниже: иначе пальцем не попасть

/** seats — сколько мест на скамье в этой ночи, hearts — сколько сердец в полосе. */
export function computeLayout(width, height, { seats: seatCount = 5, hearts = 5 } = {}) {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  const portrait = h > w * 1.05;
  const m = clamp(Math.min(w, h) * 0.02, 6, 16);
  const barH = portrait ? clamp(h * 0.085, 54, 76) : clamp(h * 0.1, 44, 88);
  const cw = portrait ? Math.min(w - 2 * m, h * 0.72) : Math.min(w - 2 * m, h * 2.1);
  const cx = (w - cw) / 2;
  const top = barH + m;
  const avail = h - top - m;
  const n = seatCount;

  const doorW = portrait ? 0 : cw * 0.13;
  // У краёв экрана телефон сам ловит жест «назад»: потянешь оттуда монстра — закроется страница.
  // Поэтому в портретной раскладке скамья отступает от краёв на 24–36 пикселей. Меньше — только
  // на самом узком экране, где иначе места стали бы уже пальца.
  const away = Math.min(clamp(w * 0.075, 24, 36), (w - n * FINGER) / 2);
  const edge = portrait ? Math.max(cx, away) : cx;
  const seatsX = portrait ? edge : cx + doorW + m;
  const seatsEnd = portrait ? w - edge : cx + cw;
  const seatW = (seatsEnd - seatsX) / n;
  const S = portrait
    ? Math.min(seatW * 1.06, avail * 0.13) // рост монстра на скамье
    : Math.min((avail * 0.48) / 2.12, seatW * 0.74);
  const roomH = portrait ? Math.min(avail * 0.46, cw * 0.95) : avail * 0.5;
  const footY = portrait ? h - m - S * 0.36 - h * 0.045 : h - m - S * 0.36;

  const seats = [];
  for (let i = 0; i < n; i++) {
    const x = seatsX + i * seatW;
    const zoneH = Math.max(FINGER, S * 1.36);
    seats.push({ x, y: footY + S * 0.3 - zoneH, w: seatW, h: zoneH, cx: x + seatW / 2, footY });
  }

  const gap = m * 1.1;
  const roomW = (cw - gap * (ROOMS.length - 1)) / ROOMS.length;
  const signR = Math.min(roomH * 0.15, roomW * 0.24);
  const roomSize = Math.min(roomW * (portrait ? 0.84 : 0.72), roomH * 0.52, S * 1.35);
  const rooms = ROOMS.map((icon, i) => {
    const x = cx + i * (roomW + gap);
    return {
      x, y: top, w: roomW, h: roomH, cx: x + roomW / 2, footY: top + roomH - roomH * 0.07,
      icon, signX: x + roomW / 2, signY: top + signR, signR,
    };
  });

  const door = portrait
    ? { x: cx, w: S * 1.35, h: S * 2.0, y: 0 }
    : { x: cx, w: doorW, h: S * 1.9, y: 0 };
  const doorFoot = portrait ? footY - S * 1.75 : footY + S * 0.2;
  if (portrait) door.h = Math.min(door.h, doorFoot - top - roomH - m);
  door.y = doorFoot - door.h;
  door.cx = door.x + door.w / 2;
  door.footY = doorFoot;

  const heart = Math.min(barH * 0.42, w * 0.054, (w * 0.29) / hearts);
  const mute = { x: w - m - 44, y: (barH - 44) / 2, w: 44, h: 44 };
  const clockW = portrait ? w * 0.27 : Math.min(w * 0.3, 280);

  // Заставка и итог.
  const btnW = clamp(w * 0.5, 170, 280);
  const btnH = clamp(h * 0.12, 56, 74);
  // Шесть монстров в ряд; в портрете ряд зигзагом, иначе они выходят мелкими.
  const titleSize = portrait ? Math.min(w * 0.255, h * 0.17) : Math.min(h * 0.33, w * 0.145);
  const spread = portrait ? w * 0.143 : titleSize * 1.06;
  const title = {
    size: titleSize,
    nameY: h * (portrait ? 0.15 : 0.13),
    nightY: h * (portrait ? 0.265 : 0.25),
    nightSize: Math.min(h * 0.055, w * 0.075),
    zigzag: portrait ? titleSize * 0.92 : 0,
    nameSize: portrait ? Math.min(w * 0.13, 84) : Math.min(h * 0.12, w * 0.08),
    footY: h * (portrait ? 0.59 : 0.66),
    spread,
    hintY: h * (portrait ? 0.69 : 0.745),
    play: { x: (w - btnW) / 2, y: h * (portrait ? 0.78 : 0.815), w: btnW, h: btnH },
    map: { x: m, y: m, w: 60, h: 60 },
    // сколько звёзд: в портрете справа от карты, в альбомной — под ней, чтобы не задеть название
    stars: portrait ? { x: m + 70, y: m + 30 } : { x: m + 4, y: m + 84 },
    quests: portrait ? { x: w - m - 44 - 70, y: m, w: 60, h: 60 } : { x: w - m - 60, y: Math.max(m + 52, barH + 4), w: 60, h: 60 },
    // табличка ранга; art — где на стене висят украшения
    plate: portrait
      ? { x: w / 2, y: Math.min(h * 0.94, h - 40), w: Math.min(110, h * 0.13) }
      : { x: m + 66, y: h * 0.815 + btnH / 2, w: clamp(h * 0.22, 84, 120) },
    art: { left: w * (portrait ? 0.14 : 0.2), right: w * (portrait ? 0.86 : 0.8), y: h * (portrait ? 0.265 : 0.25), h: Math.min(h * 0.11, w * 0.17) },
  };

  const cardW = Math.min(w - 2 * m, 440);
  const cardH = Math.min(h - 2 * m, portrait ? 520 : 480);
  const card = { x: (w - cardW) / 2, y: portrait ? (h - cardH) * 0.62 : (h - cardH) / 2, w: cardW, h: cardH };
  const againH = clamp(cardH * 0.15, 52, 68);
  // Низ итога: квадрат с картой слева и главная кнопка.
  const againY = card.y + cardH - againH - cardH * 0.05;
  const againW = Math.min(btnW, cardW * 0.9 - againH * 1.22);
  const footX = card.x + (cardW - againW - againH * 1.22) / 2;

  // Карточка ночи. body — середина: схема новичка либо крупная цель; strip — строка с целью
  // и значками под схемой новичка.
  const iw = Math.min(w - 2 * m, portrait ? 460 : 720);
  const ih = Math.min(h - 2 * m, portrait ? 640 : 480);
  const nightRect = { x: (w - iw) / 2, y: (h - ih) / 2, w: iw, h: ih };
  const playH = clamp(ih * 0.13, 50, 66);
  const playY = nightRect.y + ih * 0.96 - playH;
  const bodyY = nightRect.y + ih * (portrait ? 0.19 : 0.22);
  const stripH = ih * 0.14;
  const nightCard = {
    card: nightRect,
    headY: nightRect.y + ih * 0.085,
    headSize: Math.min(ih * 0.095, iw * 0.1),
    subY: nightRect.y + ih * (portrait ? 0.155 : 0.168),
    body: { x: nightRect.x + iw * 0.04, y: bodyY, w: iw * 0.92, h: playY - bodyY - stripH - ih * 0.03 },
    strip: { x: nightRect.x + iw * 0.04, y: playY - stripH - ih * 0.015, w: iw * 0.92, h: stripH },
    play: { x: (w - btnW) / 2, y: playY, w: btnW, h: playH },
    map: { x: nightRect.x + 12, y: nightRect.y + 12, w: 56, h: 56 },
  };

  // Экран заданий: ранг, три строки дня, строка недели.
  const at = (k) => nightRect.y + ih * k;
  const rowX = nightRect.x + iw * 0.04;
  const rowHigh = ih * 0.118;
  const plateW = Math.min(iw * 0.3, ih * 0.2);
  const quests = {
    card: nightRect,
    back: { x: nightRect.x + 12, y: nightRect.y + 12, w: 56, h: 56 },
    headY: at(0.075),
    headSize: Math.min(ih * 0.085, iw * 0.1),
    plate: { x: nightRect.x + iw * 0.06 + plateW / 2, y: at(portrait ? 0.215 : 0.225), w: plateW },
    rep: { x: nightRect.x + iw * 0.1 + plateW, w: iw * 0.84 - plateW },
    labelSize: Math.min(ih * 0.045, iw * 0.062),
    todayY: at(0.325),
    rows: [0.36, 0.486, 0.612, 0.8].map((k) => ({ x: rowX, y: at(k), w: iw * 0.92, h: rowHigh })),
    weekY: at(0.767),
  };

  // Карта этажа. Альбомная: пять дверей в ряд, стрелки по бокам. Портретная: две, две и одна.
  const arrow = 56;
  const big = 1.18; // пятая дверь крупнее
  const doors = [];
  if (portrait) {
    const y0 = h * 0.2;
    const rowH = (h * 0.98 - y0) / Math.ceil(FLOOR_NIGHTS / 2);
    const dh = Math.min((rowH * 0.72) / big, (w * 0.4) / 0.72);
    for (let i = 0; i < FLOOR_NIGHTS; i++) {
      const last = i === FLOOR_NIGHTS - 1;
      const k = last ? big : 1;
      const dw = dh * 0.72 * k;
      const mid = last ? w / 2 : w * (i % 2 ? 0.72 : 0.28);
      const bottom = y0 + rowH * (Math.floor(i / 2) + 1) - rowH * 0.03;
      doors.push({ x: mid - dw / 2, y: bottom - dh * k, w: dw, h: dh * k });
    }
  } else {
    const inner = Math.min(w - 2 * (arrow + 2 * m), h * 1.75);
    const space = inner * 0.03;
    const dw = (inner - space * (FLOOR_NIGHTS - 1)) / (FLOOR_NIGHTS - 1 + big);
    const dh = Math.min(dw * 1.7, (h * 0.52) / big);
    const bottom = h * 0.93;
    let x = (w - inner) / 2;
    for (let i = 0; i < FLOOR_NIGHTS; i++) {
      const k = i === FLOOR_NIGHTS - 1 ? big : 1;
      doors.push({ x, y: bottom - dh * k, w: dw * k, h: dh * k });
      x += dw * k + space;
    }
  }
  const headMid = portrait ? Math.max(h * 0.125, m + 66 + arrow / 2) : h * 0.09; // над стрелкой — кнопка заданий
  const arrowY = (portrait ? headMid : h * 0.65) - arrow / 2;
  const map = {
    headY: headMid,
    headSize: portrait ? w * 0.1 : h * 0.1,
    starsY: portrait ? headMid + h * 0.05 : h * 0.185,
    quests: { x: w - m - 60, y: m, w: 60, h: 60 },
    starsSize: portrait ? w * 0.055 : h * 0.055,
    prev: { x: m, y: arrowY, w: arrow, h: arrow },
    next: { x: w - m - arrow, y: arrowY, w: arrow, h: arrow },
    doors,
  };

  const clock = portrait
    ? { x: w / 2 - clockW / 2, y: barH * 0.07, w: clockW, h: barH * 0.34 }
    : { x: w / 2 - clockW / 2, y: barH * 0.14, w: clockW, h: barH * 0.44 };

  return {
    w, h, portrait, margin: m, size: S, roomSize,
    bar: { x: 0, y: 0, w, h: barH },
    heart: { x: m + heart / 2, y: barH * (portrait ? 0.32 : 0.5), size: heart, step: heart * 1.12 },
    clock,
    // счётчик цели: справа от часов, а в портрете — под ними
    goal: portrait
      ? { x: w / 2, y: barH * 0.71, r: barH * 0.24 }
      : { x: clock.x + clock.w + barH * 1.15, y: barH * 0.5, r: barH * 0.3 },
    score: { x: mute.x - 6, y: barH / 2 },
    mute,
    nightLabel: portrait
      ? { x: m + heart * 1.12 * 2.5, y: barH * 0.72, size: barH * 0.22 }
      : { x: w / 2, y: barH * 0.79, size: Math.min(barH * 0.27, 20) },
    content: { x: cx, w: cw },
    rooms, seats, door,
    floorY: top + roomH - roomH * 0.04,
    curedY: top + roomH + S * 0.32,
    bench: { x: seatsX, y: footY - S * 0.04, w: seatW * n, h: S * 0.34 },
    // stacked — облачко испуга стоит над облачком кабинета, а не рядом: в портрете тесно
    bubble: { dy: S * 1.42, r: S * 0.29, stacked: portrait },
    title,
    result: {
      card,
      map: { x: footX, y: againY, w: againH, h: againH },
      again: { x: footX + againH * 1.22, y: againY, w: againW, h: againH },
    },
    card: nightCard,
    quests,
    map,
  };
}
