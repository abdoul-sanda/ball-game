(function (global) {
  "use strict";

  function Controls(canvas, worldWidth, callbacks) {
    this.canvas = canvas;
    this.worldWidth = worldWidth;
    this.callbacks = callbacks || {};

    this.keys = { left: false, right: false };
    this.touchActive = false;
    this.touchStartClientX = 0;
    this.playerStartX = worldWidth / 2;
    this.targetX = null;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onTouchStart = this._onTouchStart.bind(this);
    this._onTouchMove = this._onTouchMove.bind(this);
    this._onTouchEnd = this._onTouchEnd.bind(this);

    global.addEventListener("keydown", this._onKeyDown);
    global.addEventListener("keyup", this._onKeyUp);
    canvas.addEventListener("touchstart", this._onTouchStart, { passive: false });
    canvas.addEventListener("touchmove", this._onTouchMove, { passive: false });
    canvas.addEventListener("touchend", this._onTouchEnd, { passive: false });
    canvas.addEventListener("touchcancel", this._onTouchEnd, { passive: false });
  }

  Controls.prototype._onKeyDown = function (e) {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      this.keys.left = true;
      this.targetX = null;
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      this.keys.right = true;
      this.targetX = null;
    } else if (e.key === "Escape") {
      if (this.callbacks.onPauseToggle) {
        this.callbacks.onPauseToggle();
      }
    }
  };

  Controls.prototype._onKeyUp = function (e) {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      this.keys.left = false;
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      this.keys.right = false;
    }
  };

  Controls.prototype._onTouchStart = function (e) {
    if (e.cancelable) e.preventDefault();
    if (e.touches.length === 0) return;

    if (this.callbacks.onUserGesture) {
      this.callbacks.onUserGesture();
    }

    this.touchActive = true;
    this.touchStartClientX = e.touches[0].clientX;
    this.playerStartX = this.callbacks.getPlayerX ? this.callbacks.getPlayerX() : this.worldWidth / 2;
    this.targetX = this.playerStartX;
  };

  Controls.prototype._onTouchMove = function (e) {
    if (e.cancelable) e.preventDefault();
    if (!this.touchActive || e.touches.length === 0) return;

    const rect = this.canvas.getBoundingClientRect();
    const scale = rect.width > 0 ? this.worldWidth / rect.width : 1;
    const deltaWorldX = (e.touches[0].clientX - this.touchStartClientX) * scale;
    this.targetX = Math.max(12, Math.min(this.worldWidth - 12, this.playerStartX + deltaWorldX));
  };

  Controls.prototype._onTouchEnd = function (e) {
    if (e.cancelable) e.preventDefault();
    if (e.touches.length === 0) {
      this.touchActive = false;
      this.targetX = null;
    }
  };

  Controls.prototype.getMoveDirection = function () {
    let dir = 0;
    if (this.keys.left) dir -= 1;
    if (this.keys.right) dir += 1;
    return dir;
  };

  Controls.prototype.getTargetX = function () {
    return this.touchActive ? this.targetX : null;
  };

  Controls.prototype.resetInput = function () {
    this.keys.left = false;
    this.keys.right = false;
    this.touchActive = false;
    this.targetX = null;
  };

  global.BallGame = global.BallGame || {};
  global.BallGame.Controls = Controls;
})(window);
