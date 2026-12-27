(function (global) {
  "use strict";

  const TIERS = [
    { border: "#00E5FF", glow: "rgba(0, 229, 255, 0.7)", fill: "#0D1533" },
    { border: "#A855F7", glow: "rgba(168, 85, 247, 0.7)", fill: "#161038" },
    { border: "#FF2D75", glow: "rgba(255, 45, 117, 0.7)", fill: "#230F2E" }
  ];

  function PlatformManager(worldWidth, worldHeight) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.list = [];
    this.nextId = 0;
    this.lastHoleCenter = worldWidth / 2;
  }

  PlatformManager.prototype.reset = function () {
    this.list = [];
    this.nextId = 0;
    this.lastHoleCenter = this.worldWidth / 2;

    // Seed initial platforms below the starting ball position
    for (let i = 0; i < 5; i++) {
      this.spawnPlatform(250 + i * 116, 0, 340, 115);
    }
  };

  PlatformManager.prototype.getDifficultyParams = function (score) {
    const level = Math.min(1, score / 65);
    return {
      scrollSpeed: 118 + level * 155,       // 118 -> 273 px/s
      spacing: 116 - level * 14,            // 116 -> 102 px
      holeWidth: 88 - level * 30,           // 88 -> 58 px
      tierIndex: score >= 35 ? 2 : score >= 15 ? 1 : 0,
      difficultyRatio: level
    };
  };

  PlatformManager.prototype.spawnPlatform = function (yPos, score, playerMaxSpeed, currentScrollSpeed) {
    const params = this.getDifficultyParams(score);
    const holeWidth = params.holeWidth;
    const margin = 14;
    const minCenter = margin + holeWidth / 2;
    const maxCenter = this.worldWidth - margin - holeWidth / 2;

    // Ensure the next hole is always reachable from the previous hole
    const timeBetween = params.spacing / Math.max(80, currentScrollSpeed || params.scrollSpeed);
    const maxReach = (playerMaxSpeed || 340) * timeBetween * 0.76;

    const low = Math.max(minCenter, this.lastHoleCenter - maxReach);
    const high = Math.min(maxCenter, this.lastHoleCenter + maxReach);
    const holeCenter = low + Math.random() * Math.max(1, high - low);

    this.lastHoleCenter = holeCenter;

    this.list.push({
      id: this.nextId++,
      y: yPos,
      height: 16,
      holeX: holeCenter - holeWidth / 2,
      holeWidth: holeWidth,
      passed: false,
      tier: params.tierIndex,
      pulseOffset: Math.random() * Math.PI * 2
    });
  };

  PlatformManager.prototype.update = function (dt, score, playerMaxSpeed) {
    const params = this.getDifficultyParams(score);

    for (let i = this.list.length - 1; i >= 0; i--) {
      this.list[i].y -= params.scrollSpeed * dt;
      if (this.list[i].y + this.list[i].height < -24) {
        this.list.splice(i, 1);
      }
    }

    // Spawn new platform at bottom when needed
    const last = this.list[this.list.length - 1];
    if (!last || last.y <= this.worldHeight - params.spacing) {
      const nextY = last ? last.y + params.spacing : this.worldHeight + 10;
      this.spawnPlatform(nextY, score, playerMaxSpeed, params.scrollSpeed);
    }

    return params;
  };

  PlatformManager.prototype.render = function (ctx, time, reducedEffects) {
    for (let i = 0; i < this.list.length; i++) {
      const p = this.list[i];
      const theme = TIERS[p.tier] || TIERS[0];
      const pulse = 0.75 + 0.25 * Math.sin(time * 4 + p.pulseOffset);

      const leftW = Math.max(0, p.holeX);
      const rightX = p.holeX + p.holeWidth;
      const rightW = Math.max(0, this.worldWidth - rightX);

      ctx.save();
      if (!reducedEffects) {
        ctx.shadowBlur = 10 * pulse;
        ctx.shadowColor = theme.glow;
      }

      // Left solid segment
      if (leftW > 0) {
        ctx.fillStyle = theme.fill;
        ctx.fillRect(0, p.y, leftW, p.height);
        ctx.strokeStyle = theme.border;
        ctx.lineWidth = 2;
        ctx.strokeRect(0.5, p.y + 0.5, leftW - 1, p.height - 1);
      }

      // Right solid segment
      if (rightW > 0) {
        ctx.fillStyle = theme.fill;
        ctx.fillRect(rightX, p.y, rightW, p.height);
        ctx.strokeStyle = theme.border;
        ctx.lineWidth = 2;
        ctx.strokeRect(rightX + 0.5, p.y + 0.5, rightW - 1, p.height - 1);
      }

      // Subtle beacon markers at the edges of the opening
      ctx.fillStyle = p.passed ? "#A855F7" : "#00E5FF";
      ctx.fillRect(Math.max(0, p.holeX - 3), p.y, 3, p.height);
      ctx.fillRect(Math.min(this.worldWidth - 3, rightX), p.y, 3, p.height);

      ctx.restore();
    }
  };

  global.BallGame = global.BallGame || {};
  global.BallGame.PlatformManager = PlatformManager;
})(window);
