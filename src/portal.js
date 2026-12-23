// Прослойка портала. Игра всегда зовёт одни и те же методы; что за ними — решается в init().
// Если SDK CrazyGames (v3) на странице нет, он отключён или сломан, методы ничего не делают,
// а память — localStorage. Сам скрипт SDK добавляет в страницу только сборка (tools/build.mjs).

const INIT_LIMIT = 12000; // мс: чужой домен отвечает через семь секунд; дольше не ждём

/** host — глобальный объект страницы (в тестах — поддельный). */
export function createPortal(host = globalThis) {
  let sdk = null; // SDK, если он есть и работает
  let started = false; // портал знает, что идёт загрузка
  let playing = false;

  /** Обратиться к SDK так, чтобы его сбой не уронил игру. */
  function ask(run, fallback) {
    if (!sdk) return fallback;
    try {
      return run(sdk) ?? fallback;
    } catch {
      return fallback;
    }
  }
  const tell = (run) => ask((s) => {
    const answer = run(s);
    if (answer && typeof answer.catch === 'function') answer.catch(() => {}); // отложенный сбой — тоже не наш
    return true;
  }, false);

  async function init() {
    let found = null;
    try {
      found = host.CrazyGames ? host.CrazyGames.SDK : null;
    } catch { /* нет так нет */ }
    if (!found) return;
    sdk = found;
    let timer = 0;
    try {
      const limit = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('SDK молчит')), INIT_LIMIT);
      });
      await Promise.race([found.init(), limit]);
      if (found.environment === 'disabled') sdk = null;
    } catch {
      sdk = null;
    }
    clearTimeout(timer);
    started = tell((s) => s.game.loadingStart()); // до init SDK отвечает ошибкой в консоли
  }

  return {
    init,
    get active() { return Boolean(sdk); },
    /** Игра загрузилась и прочитала память. */
    loaded() {
      if (started) tell((s) => s.game.loadingStop());
      started = false;
    },
    /**
     * Где лежит память: на портале — у него. Если память портала выключена в настройках игры
     * и бросает ошибку, пишем в браузер: потерянный прогресс — потерянный игрок.
     * Может бросить, если хранилище закрыто.
     */
    get storage() {
      if (!sdk) return host.localStorage;
      const use = (name) => (...args) => {
        try {
          return sdk.data[name](...args);
        } catch {
          return host.localStorage[name](...args);
        }
      };
      return { getItem: use('getItem'), setItem: use('setItem'), removeItem: use('removeItem') };
    },
    /** Язык игрока на портале, например 'en-US', или ''. */
    get locale() {
      return ask((s) => s.user.systemInfo.locale, '');
    },
    get muted() {
      return ask((s) => s.game.settings.muteAudio, false) === true;
    },
    onMute(fn) {
      tell((s) => s.game.addSettingsChangeListener((settings) => fn(Boolean(settings && settings.muteAudio))));
    },
    /** Игра идёт. Повторный вызов ничего не шлёт. */
    play() {
      if (playing) return;
      playing = true;
      tell((s) => s.game.gameplayStart());
    },
    stop() {
      if (!playing) return;
      playing = false;
      tell((s) => s.game.gameplayStop());
    },
    enterNight(night) {
      tell((s) => s.game.setGameContext({ night }));
    },
    leaveNight() {
      tell((s) => s.game.clearGameContext());
    },
    celebrate() {
      tell((s) => s.game.happytime());
    },
    /** percent — от 0 до 100. */
    progress(percent) {
      tell((s) => s.game.reportGameCompletedPercentage(percent));
    },
  };
}
