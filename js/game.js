(function (global) {
  "use strict";

  const WORLD_WIDTH = 400;
  const WORLD_HEIGHT = 640;

  const STATES = {
    MENU: "MENU",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    GAMEOVER: "GAMEOVER"
  };

  function Game() {
    const BG = global.BallGame;
    this.Storage = BG.Storage;
    this.Audio = BG.Audio;
    this.Physics = BG.Physics;

    this.canvas = document.getElementById("game-canvas");
    this.ctx = this.canvas.getContext("2d", { alpha: false });

    this.particles = new BG.Particles();
    this.effects = new BG.Effects();
    this.platforms = new BG.PlatformManager(WORLD_WIDTH, WORLD_HEIGHT);
    this.player = new BG.Player(WORLD_WIDTH);

    this.state = STATES.MENU;
    this.score = 0;
    this.bestScore = this.Storage.getBestScore();
    this.settings = this.Storage.getSettings();
    this.elapsedTime = 0;
    this.lastFrameTime = 0;
    this.rafId = null;

    this.scaleX = 1;
    this.scaleY = 1;

    this._applySettings();

    this.ui = new BG.UI({
      onPlay: () => this.startNewGame(),
      onRestart: () => this.startNewGame(),
      onPause: () => this.pauseGame(),
      onResume: () => this.resumeGame(),
      onMenu: () => this.goToMenu(),
      onClickSound: () => {
        this.Audio.unlock();
        this.Audio.playClick();
      },
      onResetBest: () => {
        this.Storage.resetBestScore();
        this.bestScore = 0;
        this.ui.updateScores(this.score, this.bestScore);
      },
      onSettingChange: (key, value) => {
        this.Audio.unlock();
        this.Storage.updateSetting(key, value);
        this.settings = this.Storage.getSettings();
        this._applySettings();
        this.Audio.playClick();
        if (key === "musicEnabled" && this.state === STATES.PLAYING && value) {
          this.Audio.startMusic();
        }
      }
    });

    this.controls = new BG.Controls(this.canvas, WORLD_WIDTH, {
      onPauseToggle: () => {
        if (this.state === STATES.PLAYING) {
          this.pauseGame();
        } else if (this.state === STATES.PAUSED) {
          this.resumeGame();
        }
      },
      onUserGesture: () => this.Audio.unlock(),
      getPlayerX: () => this.player.x
    });

    this.ui.syncSettings(this.settings);
    this.ui.updateScores(0, this.bestScore);
    this.ui.showMenu();

    this._handleResize = this._handleResize.bind(this);
    this._handleVisibility = this._handleVisibility.bind(this);
    this._handleFirstUnlock = this._handleFirstUnlock.bind(this);
    this._loop = this._loop.bind(this);

    global.addEventListener("resize", this._handleResize);
    document.addEventListener("visibilitychange", this._handleVisibility);
    global.addEventListener("blur", this._handleVisibility);
    global.addEventListener("pointerdown", this._handleFirstUnlock, { once: true });
    global.addEventListener("keydown", this._handleFirstUnlock, { once: true });

    this._handleResize();
    this.particles.initBackground(WORLD_WIDTH, WORLD_HEIGHT);
  }

  Game.prototype._applySettings = function () {
    this.Audio.configure(this.settings);
    this.particles.setReduced(this.settings.reducedEffects);
    this.effects.setReduced(this.settings.reducedEffects);
  };

  Game.prototype._handleResize = function () {
    const shell = this.canvas.parentElement;
    if (!shell) return;

    const rect = shell.getBoundingClientRect();
    const dpr = Math.min(2, global.devicePixelRatio || 1);
    const width = Math.max(1, Math.floor(rect.width * dpr));
    const height = Math.max(1, Math.floor(rect.height * dpr));

    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }

    this.scaleX = width / WORLD_WIDTH;
    this.scaleY = height / WORLD_HEIGHT;
  };

  Game.prototype._handleFirstUnlock = function () {
    this.Audio.unlock();
    if (this.settings.musicEnabled && (this.state === STATES.MENU || this.state === STATES.PLAYING)) {
      this.Audio.setIntensity(0, 0);
      this.Audio.startMusic();
    }
  };

  Game.prototype._handleVisibility = function () {
    if ((document.hidden || !document.hasFocus()) && this.state === STATES.PLAYING) {
      this.pauseGame();
    }
  };

  Game.prototype.startNewGame = function () {
    this.Audio.unlock();
    this.Audio.playStart();
    this.Audio.setIntensity(0, 0);
    this.Audio.startMusic();

    this.score = 0;
    this.player.reset();
    this.platforms.reset();
    this.particles.clear();
    this.effects.clear();
    this.controls.resetInput();

    this.state = STATES.PLAYING;
    this.ui.updateScores(this.score, this.bestScore);
    this.ui.showPlaying();
  };

  Game.prototype.pauseGame = function () {
    if (this.state !== STATES.PLAYING) return;
    this.state = STATES.PAUSED;
    this.Audio.stopMusic();
    this.controls.resetInput();
    this.ui.showPause();
  };

  Game.prototype.resumeGame = function () {
    if (this.state !== STATES.PAUSED) return;
    this.Audio.unlock();
    this.Audio.playClick();
    this.Audio.startMusic();
    this.state = STATES.PLAYING;
    this.ui.showPlaying();
  };

  Game.prototype.goToMenu = function () {
    this.Audio.playClick();
    this.Audio.setIntensity(0, 0);
    if (this.settings.musicEnabled) {
      this.Audio.startMusic();
    } else {
      this.Audio.stopMusic();
    }
    this.state = STATES.MENU;
    this.controls.resetInput();
    this.particles.clear();
    this.effects.clear();
    this.ui.updateScores(0, this.bestScore);
    this.ui.showMenu();
  };

  Game.prototype._triggerGameOver = function () {
    this.state = STATES.GAMEOVER;
    this.Audio.stopMusic();
    this.Audio.playGameOver();
    this.controls.resetInput();

    this.particles.emitExplosion(this.player.x, this.player.y);
    this.effects.triggerShake(10, 0.35);
    this.effects.triggerFlash("#FF2D75", 0.35);
    this.effects.addRing(this.player.x, this.player.y, "#FF2D75", 90);

    const isNewRecord = this.Storage.setBestScore(this.score);
    if (isNewRecord) {
      this.bestScore = this.score;
      this.Audio.playNewRecord();
    }

    this.ui.updateScores(this.score, this.bestScore);
    this.ui.showGameOver(this.score, this.bestScore, isNewRecord);
  };

  Game.prototype._update = function (dt) {
    this.elapsedTime += dt;

    if (this.state === STATES.MENU) {
      this.particles.updateBackground(dt, WORLD_WIDTH, WORLD_HEIGHT, 0.8);
      // Animate demo ball on menu background
      this.player.x = WORLD_WIDTH / 2 + Math.sin(this.elapsedTime * 1.4) * 95;
      this.player.y = 485 + Math.cos(this.elapsedTime * 2.4) * 26;
      this.player.trailTimer += dt;
      if (this.player.trailTimer >= 0.03) {
        this.player.trailTimer = 0;
        this.particles.emitTrail(this.player.x, this.player.y, Math.cos(this.elapsedTime * 1.4) * 120, 0);
      }
      this.particles.update(dt);
      return;
    }

    if (this.state === STATES.PAUSED) {
      return;
    }

    if (this.state === STATES.GAMEOVER) {
      this.particles.updateBackground(dt, WORLD_WIDTH, WORLD_HEIGHT, 0.4);
      this.particles.update(dt);
      this.effects.update(dt, WORLD_WIDTH, WORLD_HEIGHT, 0);
      return;
    }

    // PLAYING state
    const params = this.platforms.update(dt, this.score, this.player.maxSpeed);
    this.Audio.setIntensity(params.difficultyRatio, params.tierIndex);

    const moveDir = this.controls.getMoveDirection();
    const targetX = this.controls.getTargetX();
    this.player.setInput(moveDir, targetX);

    const stepResult = this.Physics.step(
      this.player,
      this.platforms.list,
      params.scrollSpeed,
      dt,
      WORLD_WIDTH,
      WORLD_HEIGHT
    );

    if (stepResult.landedNow) {
      this.Audio.playLand();
    }

    // Trail emission
    this.player.trailTimer += dt;
    if (this.player.trailTimer >= 0.022) {
      this.player.trailTimer = 0;
      this.particles.emitTrail(this.player.x, this.player.y, this.player.vx, this.player.vy);
    }

    // Score & pass-through effects
    if (stepResult.passedPlatforms.length > 0) {
      for (let i = 0; i < stepResult.passedPlatforms.length; i++) {
        const p = stepResult.passedPlatforms[i];
        this.score += 1;
        this.Audio.playPass(this.score);
        this.particles.emitHolePass(this.player.x, p.y + p.height * 0.5);
        this.effects.addRing(this.player.x, p.y + p.height * 0.5, "#00E5FF", 46);
      }

      if (this.score > this.bestScore) {
        this.bestScore = this.score;
      }
      this.ui.updateScores(this.score, this.bestScore);
    }

    this.particles.updateBackground(dt, WORLD_WIDTH, WORLD_HEIGHT, 1 + params.difficultyRatio * 1.4);
    this.particles.update(dt);
    this.effects.update(dt, WORLD_WIDTH, WORLD_HEIGHT, params.difficultyRatio);

    if (stepResult.hitTopCeiling) {
      this._triggerGameOver();
    }
  };

  Game.prototype._render = function () {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.scaleX, this.scaleY);

    const shake = this.effects.getShakeOffset();
    ctx.translate(shake.x, shake.y);

    // Deep neon cyber background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
    bgGrad.addColorStop(0, "#080B1B");
    bgGrad.addColorStop(0.55, "#0B1028");
    bgGrad.addColorStop(1, "#120D2B");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(-12, -12, WORLD_WIDTH + 24, WORLD_HEIGHT + 24);

    // Subtle cyber grid lines
    ctx.strokeStyle = "rgba(0, 229, 255, 0.045)";
    ctx.lineWidth = 1;
    for (let x = 40; x < WORLD_WIDTH; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, WORLD_HEIGHT);
      ctx.stroke();
    }

    this.particles.renderBackground(ctx);
    this.effects.renderUnderlay(ctx);

    if (this.state === STATES.PLAYING || this.state === STATES.PAUSED || this.state === STATES.GAMEOVER) {
      // Top hazard laser line
      ctx.save();
      ctx.strokeStyle = "#FF2D75";
      ctx.lineWidth = 3;
      if (!this.settings.reducedEffects) {
        ctx.shadowBlur = 12;
        ctx.shadowColor = "#FF2D75";
      }
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(WORLD_WIDTH, 2);
      ctx.stroke();
      ctx.restore();

      this.platforms.render(ctx, this.elapsedTime, this.settings.reducedEffects);
    }

    this.particles.render(ctx);

    if (this.state !== STATES.GAMEOVER) {
      this.player.render(ctx, this.elapsedTime, this.settings.reducedEffects);
    }

    this.effects.renderOverlay(ctx, WORLD_WIDTH, WORLD_HEIGHT);
    ctx.restore();
  };

  Game.prototype._loop = function (timestamp) {
    if (!this.lastFrameTime) {
      this.lastFrameTime = timestamp;
    }
    const rawDt = (timestamp - this.lastFrameTime) / 1000;
    this.lastFrameTime = timestamp;

    // Clamp delta time to prevent physics jumps after tab switch
    const dt = Math.min(0.05, Math.max(0, rawDt));

    this._update(dt);
    this._render();

    this.rafId = global.requestAnimationFrame(this._loop);
  };

  Game.prototype.start = function () {
    if (this.rafId === null) {
      this.rafId = global.requestAnimationFrame(this._loop);
    }
  };

  global.BallGame = global.BallGame || {};
  global.BallGame.Game = Game;
})(window);
