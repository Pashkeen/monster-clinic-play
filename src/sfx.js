// Короткие звуки, синтез на WebAudio. До первого нажатия молчит.
export function createSfx() {
  let ac = null;
  let out = null;
  let muted = false; // кнопка в игре
  let blocked = false; // запрет портала, он сильнее кнопки
  const level = () => (muted || blocked ? 0 : 0.55);

  function note(type, from, to, at, length, volume) {
    const t = ac.currentTime + at;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + length + 0.02);
  }

  const sounds = {
    grab() {
      note('sine', 330, 720, 0, 0.09, 0.3);
    },
    cured() {
      note('triangle', 523, 523, 0, 0.12, 0.32);
      note('triangle', 659, 659, 0.08, 0.12, 0.32);
      note('triangle', 784, 784, 0.16, 0.12, 0.32);
      note('triangle', 1047, 1060, 0.24, 0.3, 0.34);
    },
    wrong() {
      note('square', 190, 170, 0, 0.1, 0.13);
      note('square', 140, 120, 0.12, 0.16, 0.13);
    },
    panic() {
      note('sawtooth', 420, 980, 0, 0.16, 0.12);
      note('sawtooth', 980, 160, 0.16, 0.45, 0.13);
      note('sine', 120, 50, 0.5, 0.22, 0.4);
    },
    /** Звезда влетела в итог: каждая следующая выше. */
    star(i = 0) {
      const f = [784, 988, 1319][i] || 1319;
      note('triangle', f, f, 0, 0.16, 0.34);
      note('sine', f * 2, f * 2, 0.03, 0.22, 0.16);
    },
    win() {
      const tune = [[523, 0], [659, 0.11], [784, 0.22], [1047, 0.33], [784, 0.47], [1047, 0.58]];
      for (const [f, at] of tune) {
        note('triangle', f, f, at, at > 0.5 ? 0.55 : 0.15, 0.32);
        note('square', f / 2, f / 2, at, 0.1, 0.06);
      }
      note('sine', 262, 262, 0.58, 0.6, 0.3);
      note('triangle', 1319, 1319, 0.58, 0.55, 0.2);
    },
    /** Новый ранг клиники: короткие фанфары. */
    rank() {
      for (const [f, at] of [[392, 0], [392, 0.1], [523, 0.2], [659, 0.32], [784, 0.44]]) {
        note('triangle', f, f, at, at > 0.4 ? 0.6 : 0.12, 0.32);
        note('sine', f * 2, f * 2, at, at > 0.4 ? 0.5 : 0.1, 0.12);
      }
    },
    lose() {
      note('triangle', 440, 436, 0, 0.26, 0.26);
      note('triangle', 392, 388, 0.26, 0.26, 0.26);
      note('triangle', 330, 300, 0.52, 0.7, 0.28);
      note('sine', 165, 150, 0.52, 0.7, 0.24);
    },
  };

  return {
    /** Вызывать из обработчика нажатия: браузер разрешает звук только так. */
    unlock() {
      try {
        if (!ac) {
          const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
          if (!Ctor) return;
          ac = new Ctor();
          out = ac.createGain();
          out.gain.value = level();
          out.connect(ac.destination);
        }
        if (ac.state !== 'running') ac.resume().catch(() => {});
      } catch {
        ac = null;
      }
    },
    /** iOS усыпляет звук и просит будить его по отпусканию пальца. */
    resume() {
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    },
    play(name, arg) {
      if (muted || blocked || !ac || ac.state !== 'running') return;
      sounds[name](arg);
    },
    toggle() {
      if (blocked) return;
      muted = !muted;
      if (out) out.gain.value = level();
    },
    /** Портал запретил звук (true) или снял запрет. */
    block(on) {
      blocked = on;
      if (out) out.gain.value = level();
    },
    get muted() {
      return muted || blocked;
    },
  };
}
