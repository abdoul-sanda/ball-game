(function (global) {
  "use strict";

  function UI(actions) {
    this.actions = actions || {};
    this.returnTarget = "menu";

    this.el = {
      hud: document.getElementById("hud"),
      hudScore: document.getElementById("hud-score"),
      hudBest: document.getElementById("hud-best"),
      menuScreen: document.getElementById("screen-menu"),
      menuBest: document.getElementById("menu-best-score"),
      pauseScreen: document.getElementById("screen-pause"),
      gameoverScreen: document.getElementById("screen-gameover"),
      gameoverScore: document.getElementById("gameover-score"),
      gameoverBest: document.getElementById("gameover-best"),
      newRecordBadge: document.getElementById("new-record-badge"),
      settingsScreen: document.getElementById("screen-settings"),
      toggleMusic: document.getElementById("toggle-music"),
      toggleSfx: document.getElementById("toggle-sfx"),
      toggleReducedFx: document.getElementById("toggle-reduced-fx"),
      resetConfirm: document.getElementById("reset-confirm")
    };

    this._bindEvents();
  }

  UI.prototype._bindEvents = function () {
    const bindClick = (id, fn) => {
      const node = document.getElementById(id);
      if (node && fn) {
        node.addEventListener("click", fn);
      }
    };

    bindClick("btn-play", () => this.actions.onPlay && this.actions.onPlay());
    bindClick("btn-settings", () => this.openSettings("menu"));
    bindClick("btn-pause", () => this.actions.onPause && this.actions.onPause());
    bindClick("btn-resume", () => this.actions.onResume && this.actions.onResume());
    bindClick("btn-pause-settings", () => this.openSettings("pause"));
    bindClick("btn-pause-menu", () => this.actions.onMenu && this.actions.onMenu());
    bindClick("btn-restart", () => this.actions.onRestart && this.actions.onRestart());
    bindClick("btn-gameover-menu", () => this.actions.onMenu && this.actions.onMenu());

    bindClick("btn-settings-back", () => {
      this.el.resetConfirm.classList.add("hidden");
      if (this.actions.onClickSound) this.actions.onClickSound();
      if (this.returnTarget === "pause") {
        this.showPause();
      } else {
        this.showMenu();
      }
    });

    bindClick("btn-reset-score", () => {
      if (this.actions.onClickSound) this.actions.onClickSound();
      this.el.resetConfirm.classList.remove("hidden");
    });

    bindClick("btn-reset-no", () => {
      if (this.actions.onClickSound) this.actions.onClickSound();
      this.el.resetConfirm.classList.add("hidden");
    });

    bindClick("btn-reset-yes", () => {
      if (this.actions.onResetBest) this.actions.onResetBest();
      this.el.resetConfirm.classList.add("hidden");
    });

    this.el.toggleMusic.addEventListener("change", (e) => {
      if (this.actions.onSettingChange) {
        this.actions.onSettingChange("musicEnabled", e.target.checked);
      }
    });

    this.el.toggleSfx.addEventListener("change", (e) => {
      if (this.actions.onSettingChange) {
        this.actions.onSettingChange("sfxEnabled", e.target.checked);
      }
    });

    this.el.toggleReducedFx.addEventListener("change", (e) => {
      if (this.actions.onSettingChange) {
        this.actions.onSettingChange("reducedEffects", e.target.checked);
      }
    });
  };

  UI.prototype._setOverlay = function (activeScreen) {
    const screens = [
      this.el.menuScreen,
      this.el.pauseScreen,
      this.el.gameoverScreen,
      this.el.settingsScreen
    ];

    screens.forEach((s) => {
      if (s === activeScreen) {
        s.classList.add("active");
        s.setAttribute("aria-hidden", "false");
      } else {
        s.classList.remove("active");
        s.setAttribute("aria-hidden", "true");
      }
    });
  };

  UI.prototype.syncSettings = function (settings) {
    this.el.toggleMusic.checked = Boolean(settings.musicEnabled);
    this.el.toggleSfx.checked = Boolean(settings.sfxEnabled);
    this.el.toggleReducedFx.checked = Boolean(settings.reducedEffects);
  };

  UI.prototype.updateScores = function (score, bestScore) {
    this.el.hudScore.textContent = String(score);
    this.el.hudBest.textContent = String(bestScore);
    this.el.menuBest.textContent = String(bestScore);
  };

  UI.prototype.showMenu = function () {
    this.el.hud.classList.add("hidden");
    this.el.hud.setAttribute("aria-hidden", "true");
    this._setOverlay(this.el.menuScreen);
  };

  UI.prototype.showPlaying = function () {
    this.el.hud.classList.remove("hidden");
    this.el.hud.setAttribute("aria-hidden", "false");
    this._setOverlay(null);
  };

  UI.prototype.showPause = function () {
    this._setOverlay(this.el.pauseScreen);
  };

  UI.prototype.showGameOver = function (score, bestScore, isNewRecord) {
    this.el.hud.classList.add("hidden");
    this.el.hud.setAttribute("aria-hidden", "true");
    this.el.gameoverScore.textContent = String(score);
    this.el.gameoverBest.textContent = String(bestScore);
    if (isNewRecord) {
      this.el.newRecordBadge.classList.remove("hidden");
    } else {
      this.el.newRecordBadge.classList.add("hidden");
    }
    this._setOverlay(this.el.gameoverScreen);
  };

  UI.prototype.openSettings = function (fromScreen) {
    if (this.actions.onClickSound) this.actions.onClickSound();
    this.returnTarget = fromScreen || "menu";
    this.el.resetConfirm.classList.add("hidden");
    this._setOverlay(this.el.settingsScreen);
  };

  global.BallGame = global.BallGame || {};
  global.BallGame.UI = UI;
})(window);
