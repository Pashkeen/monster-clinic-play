// Мышь и палец. createController — логика перетаскивания (без DOM, проверяется тестами),
// attachPointer — привязка к холсту.
import { releaseHeld } from './view.js';

const TAP = 9; // сдвиг меньше — это нажатие, а не перетаскивание

function distance(r, x, y) {
  const dx = Math.max(r.x - x, 0, x - r.x - r.w);
  const dy = Math.max(r.y - y, 0, y - r.y - r.h);
  return Math.hypot(dx, dy);
}

function nearest(rects, x, y, pad) {
  let best = -1;
  let bestD = pad;
  for (let i = 0; i < rects.length; i++) {
    const d = distance(rects[i], x, y);
    if (d < bestD || (d === 0 && best < 0)) {
      best = i;
      bestD = d;
    }
  }
  return best;
}

/**
 * env: { layout(), state(), view(), toRoom(id, room), toSeat(id, seat), onGrab() }
 */
export function createController(env) {
  let startX = 0;
  let startY = 0;
  let pressed = false;
  const target = { room: -1, seat: -1 };

  function aim(x, y) {
    const L = env.layout();
    const pad = Math.max(20, L.size * 0.35);
    target.room = nearest(L.rooms, x, y, pad);
    target.seat = nearest(L.seats, x, y, pad);
    if (target.room >= 0 && target.seat >= 0) { // спорная полоса: побеждает тот, кто ближе
      if (distance(L.rooms[target.room], x, y) <= distance(L.seats[target.seat], x, y)) target.seat = -1;
      else target.room = -1;
    }
    return target.room >= 0 || target.seat >= 0;
  }

  function monsterAt(x, y) {
    const L = env.layout();
    let best = 0;
    let bestD = Infinity;
    for (const a of env.view().actors) {
      if (a.mode !== 'bench') continue;
      const dx = Math.abs(x - a.x);
      const dy = Math.abs(y - (a.y - L.size * 0.6));
      if (dx > Math.max(28, L.seats[0].w * 0.5) || dy > L.size * 1.05) continue;
      if (dx + dy * 0.3 < bestD) {
        bestD = dx + dy * 0.3;
        best = a.id;
      }
    }
    return best;
  }

  function apply(id) {
    if (target.room >= 0) env.toRoom(id, target.room);
    else if (target.seat >= 0) env.toSeat(id, target.seat);
  }

  return {
    down(x, y) {
      const v = env.view();
      if (env.state().over) return;
      pressed = true;
      startX = v.px = x;
      startY = v.py = y;
      v.dragging = false;
      v.held = 0;
      const id = monsterAt(x, y);
      // С выбранным монстром нажатие на другого — это цель, а не новый захват.
      if (id && (!v.selected || v.selected === id)) {
        v.held = id;
        env.onGrab();
      }
    },
    move(x, y) {
      const v = env.view();
      if (!pressed) return;
      if (!v.held) { // потащили другого, пока один выбран: берём того, кого тянут
        if (!v.selected || Math.hypot(x - startX, y - startY) < TAP) return;
        const id = monsterAt(startX, startY);
        if (!id) return;
        v.held = id;
        env.onGrab();
      }
      v.px = x;
      v.py = y;
      if (!v.dragging && Math.hypot(x - startX, y - startY) >= TAP) {
        v.dragging = true;
        v.selected = 0;
      }
      if (v.dragging) {
        aim(x, y);
        v.hoverRoom = target.room;
        v.hoverSeat = target.seat;
      }
    },
    up(x, y) {
      const v = env.view();
      if (!pressed) return;
      pressed = false;
      const id = v.held;
      const dragged = v.dragging;
      releaseHeld(v);
      if (env.state().over) return;
      if (dragged) {
        if (id && aim(x, y)) apply(id);
      } else if (v.selected) {
        const chosen = v.selected;
        v.selected = 0;
        if (chosen !== id && aim(x, y)) apply(chosen);
      } else if (id) {
        v.selected = id;
      }
    },
    cancel() {
      pressed = false;
      releaseHeld(env.view());
    },
  };
}

/** handlers: { down(x, y), move(x, y), up(x, y), cancel() }. Слушаем один указатель за раз. */
export function attachPointer(canvas, handlers) {
  let active = -1;
  canvas.addEventListener('pointerdown', (e) => {
    if (active !== -1 || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    active = e.pointerId;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch { /* указатель уже отпущен */ }
    handlers.down(e.clientX, e.clientY);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId === active) handlers.move(e.clientX, e.clientY);
  });
  canvas.addEventListener('pointerup', (e) => {
    if (e.pointerId !== active) return;
    active = -1;
    handlers.up(e.clientX, e.clientY);
  });
  const lost = (e) => {
    if (e.pointerId !== active) return;
    active = -1;
    handlers.cancel();
  };
  canvas.addEventListener('pointercancel', lost);
  canvas.addEventListener('lostpointercapture', lost);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}
