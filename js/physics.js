(function (global) {
  "use strict";

  const Physics = {
    GRAVITY: 1050,
    MAX_FALL_SPEED: 500,

    /**
     * Resolves player vertical & horizontal collisions against platforms.
     * Returns { grounded, passedPlatforms, hitTopCeiling, landedNow }.
     */
    step(player, platforms, scrollSpeed, dt, worldWidth, worldHeight) {
      const prevY = player.y;
      const prevX = player.x;
      const wasGrounded = player.grounded;

      // Apply gravity
      player.vy = Math.min(this.MAX_FALL_SPEED, player.vy + this.GRAVITY * dt);
      player.x += player.vx * dt;
      player.y += player.vy * dt;

      // Clamp horizontal world bounds
      if (player.x - player.radius < 0) {
        player.x = player.radius;
        player.vx = 0;
      } else if (player.x + player.radius > worldWidth) {
        player.x = worldWidth - player.radius;
        player.vx = 0;
      }

      let grounded = false;
      const passedPlatforms = [];
      const r = player.radius;

      for (let i = 0; i < platforms.length; i++) {
        const p = platforms[i];
        const pTop = p.y;
        const pBottom = p.y + p.height;
        const holeLeft = p.holeX;
        const holeRight = p.holeX + p.holeWidth;

        // Check if ball center is within the hole opening (with forgiving edge)
        const inHole = player.x - r * 0.45 >= holeLeft && player.x + r * 0.45 <= holeRight;

        // Landing / riding on solid platform top
        if (!inHole && player.vy >= -scrollSpeed) {
          const prevBottom = prevY + r;
          const currBottom = player.y + r;
          const ridingTolerance = 8 + scrollSpeed * dt;

          if (prevBottom <= pTop + ridingTolerance && currBottom >= pTop) {
            player.y = pTop - r;
            player.vy = -scrollSpeed;
            grounded = true;
          }
        }

        // Prevent horizontal clipping into solid platform sides while inside a hole
        if (player.y + r > pTop + 3 && player.y - r < pBottom - 3) {
          const wasInHole = prevX >= holeLeft && prevX <= holeRight;
          if (wasInHole) {
            if (player.x - r < holeLeft) {
              player.x = holeLeft + r;
            } else if (player.x + r > holeRight) {
              player.x = holeRight - r;
            }
          }
        }

        // Score when ball passes cleanly below the platform
        if (!p.passed && player.y - r > pTop) {
          p.passed = true;
          passedPlatforms.push(p);
        }
      }

      // Floor clamp (bottom of arena)
      if (player.y + r > worldHeight - 4) {
        player.y = worldHeight - 4 - r;
        if (player.vy > 0) player.vy = 0;
      }

      player.grounded = grounded;
      const landedNow = grounded && !wasGrounded;
      const hitTopCeiling = player.y - r <= 2;

      return {
        grounded,
        landedNow,
        passedPlatforms,
        hitTopCeiling
      };
    }
  };

  global.BallGame = global.BallGame || {};
  global.BallGame.Physics = Physics;
})(window);
