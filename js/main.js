(function (global) {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    const game = new global.BallGame.Game();
    game.start();
    global.__ballGameInstance = game;
  });
})(window);
