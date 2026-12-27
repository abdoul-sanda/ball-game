(function (global) {
  "use strict";

  function Player(worldWidth) {
    this.worldWidth = worldWidth;
    this.radius = 12;
    this.maxSpeed = 350;
    this.reset();
  }

  Player.prototype.reset = function () {
    this.x = this.worldWidth / 2;
    this.y = 140;
    this.vx = 0;
    this.vy = 0;
    this.grounded = false;
    this.trailTimer = 0;
  };

  Player.prototype.setInput = function (moveDir, targetX) {
    if (typeof targetX === "number") {
      // Smoothly steer toward touch X position
      const diff = targetX - this.x;
      const clamped = Math.max(-this.maxSpeed, Math.min(this.maxSpeed, diff * 14));
      this.vx = Math.abs(diff) < 1.5 ? 0 : clamped;
    } else {
      const targetVx = moveDir * this.maxSpeed;
      // Snappy interpolation for crisp arcade feel
      this.vx += (targetVx - this.vx) * 0.45;
      if (Math.abs(this.vx) < 2 && moveDir === 0) {
        this.vx = 0;
      }
    }
  };

  Player.prototype.render = function (ctx, time, reducedEffects) {
    const pulse = 1 + Math.sin(time * 6) * 0.05;
    const drawR = this.radius * pulse;

    ctx.save();

    // Dynamic soft shadow beneath the ball
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = "#000000";
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + drawR + 4, drawR * 0.85, drawR * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Outer neon halo
    if (!reducedEffects) {
      ctx.shadowBlur = 22;
      ctx.shadowColor = "#FF2D75";
    }

    // Radial neon gradient sphere
    const grad = ctx.createRadialGradient(
      this.x - drawR * 0.3,
      this.y - drawR * 0.3,
      drawR * 0.15,
      this.x,
      this.y,
      drawR
    );
    grad.addColorStop(0, "#FFE4F0");
    grad.addColorStop(0.35, "#FF2D75");
    grad.addColorStop(1, "#9D174D");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(this.x, this.y, drawR, 0, Math.PI * 2);
    ctx.fill();

    // Crisp rim highlight
    ctx.strokeStyle = "rgba(255, 180, 210, 0.65)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.restore();
  };

  global.BallGame = global.BallGame || {};
  global.BallGame.Player = Player;
})(window);
