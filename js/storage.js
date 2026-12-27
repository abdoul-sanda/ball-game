(function (global) {
  "use strict";

  const STORAGE_KEY = "ballgame_neon_arcade_v1";

  const DEFAULT_DATA = {
    bestScore: 0,
    settings: {
      musicEnabled: true,
      sfxEnabled: true,
      reducedEffects: false
    }
  };

  function cloneDefaults() {
    return {
      bestScore: DEFAULT_DATA.bestScore,
      settings: { ...DEFAULT_DATA.settings }
    };
  }

  function load() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefaults();
      const parsed = JSON.parse(raw);
      return {
        bestScore: Number.isFinite(parsed.bestScore) && parsed.bestScore >= 0 ? Math.floor(parsed.bestScore) : 0,
        settings: {
          musicEnabled: typeof parsed.settings?.musicEnabled === "boolean" ? parsed.settings.musicEnabled : true,
          sfxEnabled: typeof parsed.settings?.sfxEnabled === "boolean" ? parsed.settings.sfxEnabled : true,
          reducedEffects: typeof parsed.settings?.reducedEffects === "boolean" ? parsed.settings.reducedEffects : false
        }
      };
    } catch (_) {
      return cloneDefaults();
    }
  }

  function save(data) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {
      // Ignore storage quota / privacy mode errors
    }
  }

  let state = load();

  const Storage = {
    getBestScore() {
      return state.bestScore;
    },

    setBestScore(score) {
      const clean = Math.max(0, Math.floor(score));
      if (clean > state.bestScore) {
        state.bestScore = clean;
        save(state);
        return true;
      }
      return false;
    },

    resetBestScore() {
      state.bestScore = 0;
      save(state);
    },

    getSettings() {
      return { ...state.settings };
    },

    updateSetting(key, value) {
      if (Object.prototype.hasOwnProperty.call(state.settings, key)) {
        state.settings[key] = Boolean(value);
        save(state);
      }
    }
  };

  global.BallGame = global.BallGame || {};
  global.BallGame.Storage = Storage;
})(window);
