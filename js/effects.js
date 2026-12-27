(function (global) {
  "use strict";

  function Effects() {
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.flashAlpha = 0;
    this.flashColor = "#FF2D75";
    this.rings = [];
    this.speedLines = [];
    this.reduced = false;
  }

  Effects.prototype.setReduced = function (reduced) {
    this.reduced = Boolean(reduced);
    if (this.reduced) {
      this.shakeTime = 0;
      this.speedLines.length = 0;
    }
  };

  Effects.prototype.triggerShake = function (intensity, duration) {
    if (this.reduced) return;
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  };

  Effects.prototype.triggerFlash = function (color, alpha) {
    this.flashColor = color || "#00E5FF";
    this.flashAlpha = Math.max(this.flashAlpha, this.reduced ? alpha * 0.45 : alpha);
  };

  Effects.prototype.addRing = function (x, y, color, maxRadius) {
    if (this.rings.length > 12) this.rings.shift();
    this.rings.push({
      x,
      y,
      radius: 8,
      maxRadius: maxRadius || 54,
      color: color || "#00E5FF",
      life: 0.35,
      maxLife: 0.35
    });
  };

  Effects.prototype.update = function (dt, width, height, difficultyRatio) {
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) this.shakeIntensity = 0;
    }

    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.4);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      const progress = 1 - Math.max(0, r.life / r.maxLife);
      r.radius = 8 + (r.maxRadius - 8) * progress;
      if (r.life <= 0) {
        this.rings.splice(i, 1);
      }
    }

    // Speed lines appear subtly as difficulty ramps up
    if (!this.reduced && difficultyRatio > 0.2) {
      if (this.speedLines.length < Math.floor(difficultyRatio * 14) && Math.random() < 0.35) {
        this.speedLines.push({
          x: Math.random() * width,
          y: height + 20,
          len: 28 + Math.random() * 55,
          speed: 380 + difficultyRatio * 340,
          alpha: 0.08 + difficultyRatio * 0.14
        });
      }
    }

    for (let i = this.speedLines.length - 1; i >= 0; i--) {
      const line = this.speedLines[i];
      line.y -= line.speed * dt;
      if (line.y + line.len < 0) {
        this.speedLines.splice(i, 1);
      }
    }
  };

  Effects.prototype.getShakeOffset = function () {
    if (this.shakeTime <= 0 || this.reduced) return { x: 0, y: 0 };
    const damper = Math.min(1, this.shakeTime * 5);
    return {
      x: (Math.random() - 0.5) * 2 * this.shakeIntensity * damper,
      y: (Math.random() - 0.5) * 2 * this.shakeIntensity * damper
    };
  };

  Effects.prototype.renderUnderlay = function (ctx) {
    for (let i = 0; i < this.speedLines.length; i++) {
      const l = this.speedLines[i];
      ctx.save();
      ctx.globalAlpha = l.alpha;
      ctx.strokeStyle = "#00E5FF";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(l.x, l.y);
      ctx.lineTo(l.x, l.y + l.len);
      ctx.stroke();
      ctx.restore();
    }
  };

  Effects.prototype.renderOverlay = function (ctx, width, height) {
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      const alpha = Math.max(0, r.life / r.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (this.flashAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  };

  Effects.prototype.clear = function () {
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.flashAlpha = 0;
    this.rings.length = 0;
    this.speedLines.length = 0;
  };

  global.BallGame = global.BallGame || {};
  global.BallGame.Effects = Effects;
})(window);
