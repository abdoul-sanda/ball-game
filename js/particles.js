(function (global) {
  "use strict";

  const PALETTE = ["#00E5FF", "#A855F7", "#FF2D75", "#7DD3FC"];

  function Particles() {
    this.items = [];
    this.stars = [];
    this.maxParticles = 150;
    this.reduced = false;
  }

  Particles.prototype.setReduced = function (reduced) {
    this.reduced = Boolean(reduced);
    this.maxParticles = this.reduced ? 50 : 150;
    if (this.items.length > this.maxParticles) {
      this.items.length = this.maxParticles;
    }
  };

  Particles.prototype.initBackground = function (width, height) {
    this.stars = [];
    const count = this.reduced ? 24 : 48;
    for (let i = 0; i < count; i++) {
      this.stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: 1 + Math.random() * 2,
        speed: 10 + Math.random() * 24,
        alpha: 0.18 + Math.random() * 0.45,
        color: PALETTE[i % PALETTE.length],
        shape: i % 5 === 0 ? "diamond" : "dot"
      });
    }
  };

  Particles.prototype.updateBackground = function (dt, width, height, speedMultiplier) {
    const mult = speedMultiplier || 1;
    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      s.y -= s.speed * mult * dt;
      if (s.y < -8) {
        s.y = height + 8;
        s.x = Math.random() * width;
      }
    }
  };

  Particles.prototype.renderBackground = function (ctx) {
    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      ctx.save();
      ctx.globalAlpha = s.alpha;
      ctx.fillStyle = s.color;
      if (s.shape === "diamond") {
        ctx.translate(s.x, s.y);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-s.size, -s.size, s.size * 2, s.size * 2);
      } else {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  };

  Particles.prototype.spawn = function (x, y, vx, vy, size, life, color) {
    if (this.items.length >= this.maxParticles) {
      this.items.shift();
    }
    this.items.push({
      x,
      y,
      vx,
      vy,
      size,
      life,
      maxLife: life,
      color
    });
  };

  Particles.prototype.emitTrail = function (x, y, vx, vy) {
    if (this.reduced && Math.random() > 0.35) return;
    const jitterX = (Math.random() - 0.5) * 24;
    const jitterY = (Math.random() - 0.5) * 14;
    const color = Math.random() > 0.4 ? "#FF2D75" : "#A855F7";
    this.spawn(
      x + jitterX * 0.25,
      y + jitterY * 0.25,
      -vx * 0.12 + jitterX,
      -vy * 0.15 - 20,
      2 + Math.random() * 2.5,
      0.24 + Math.random() * 0.16,
      color
    );
  };

  Particles.prototype.emitHolePass = function (x, y) {
    const count = this.reduced ? 8 : 20;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const speed = 55 + Math.random() * 120;
      const color = i % 2 === 0 ? "#00E5FF" : "#A855F7";
      this.spawn(
        x,
        y,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        2 + Math.random() * 2.8,
        0.35 + Math.random() * 0.25,
        color
      );
    }
  };

  Particles.prototype.emitExplosion = function (x, y) {
    const count = this.reduced ? 16 : 36;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 70 + Math.random() * 210;
      const color = PALETTE[i % PALETTE.length];
      this.spawn(
        x,
        y,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        2.5 + Math.random() * 3.5,
        0.45 + Math.random() * 0.4,
        color
      );
    }
  };

  Particles.prototype.update = function (dt) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const p = this.items[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= dt;
      if (p.life <= 0) {
        this.items.splice(i, 1);
      }
    }
  };

  Particles.prototype.render = function (ctx) {
    for (let i = 0; i < this.items.length; i++) {
      const p = this.items[i];
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (!this.reduced) {
        ctx.shadowBlur = 8;
        ctx.shadowColor = p.color;
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  Particles.prototype.clear = function () {
    this.items.length = 0;
  };

  global.BallGame = global.BallGame || {};
  global.BallGame.Particles = Particles;
})(window);
