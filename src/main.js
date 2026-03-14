const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const GAME_CONFIG = {
  width: 960,
  height: 640,
  world: {
    left: 110,
    right: 780,
    top: 78,
    bottom: 560,
  },
  physics: {
    gravity: 1600,
    moveSpeed: 210,
    jumpSpeed: 560,
    climbSpeed: 170,
    maxFall: 840,
  },
  gameplay: {
    startLives: 4,
    enemyHitCooldown: 1.1,
    stage: 1,
  },
  points: {
    item: 150,
  },
};

const levelData = {
  playerSpawn: { x: 132, y: 530 },
  enemySpawns: [
    {
      x: 710,
      y: 530,
      speed: 95,
      route: [
        { x: 710, y: 530 },
        { x: 530, y: 530 },
        { x: 530, y: 442 },
        { x: 700, y: 442 },
        { x: 700, y: 358 },
        { x: 430, y: 358 },
        { x: 430, y: 274 },
        { x: 690, y: 274 },
        { x: 690, y: 188 },
        { x: 520, y: 188 },
      ],
    },
    {
      x: 310,
      y: 530,
      speed: 90,
      route: [
        { x: 310, y: 530 },
        { x: 310, y: 442 },
        { x: 170, y: 442 },
        { x: 170, y: 358 },
        { x: 335, y: 358 },
        { x: 335, y: 274 },
        { x: 180, y: 274 },
        { x: 180, y: 188 },
        { x: 330, y: 188 },
      ],
    },
  ],
  platforms: [
    { x: 110, y: 560, w: 670, h: 18 },
    { x: 110, y: 442, w: 200, h: 8 },
    { x: 340, y: 442, w: 230, h: 8 },
    { x: 610, y: 442, w: 170, h: 8 },
    { x: 110, y: 358, w: 160, h: 8 },
    { x: 300, y: 358, w: 100, h: 8 },
    { x: 420, y: 358, w: 260, h: 8 },
    { x: 710, y: 358, w: 70, h: 8 },
    { x: 110, y: 274, w: 310, h: 8 },
    { x: 480, y: 274, w: 300, h: 8 },
    { x: 110, y: 188, w: 340, h: 8 },
    { x: 500, y: 188, w: 280, h: 8 },
    { x: 110, y: 106, w: 670, h: 10 },
  ],
  ladders: [
    { x: 250, y: 450, w: 16, h: 110 },
    { x: 610, y: 450, w: 16, h: 110 },
    { x: 165, y: 366, w: 16, h: 82 },
    { x: 350, y: 366, w: 16, h: 82 },
    { x: 230, y: 282, w: 16, h: 82 },
    { x: 520, y: 282, w: 16, h: 82 },
    { x: 190, y: 196, w: 16, h: 82 },
    { x: 660, y: 196, w: 16, h: 82 },
  ],
  items: [
    { x: 210, y: 420, score: 160 },
    { x: 390, y: 420, score: 160 },
    { x: 655, y: 420, score: 160 },
    { x: 190, y: 336, score: 160 },
    { x: 360, y: 336, score: 160 },
    { x: 530, y: 336, score: 160 },
    { x: 730, y: 336, score: 160 },
    { x: 160, y: 252, score: 160 },
    { x: 290, y: 252, score: 160 },
    { x: 540, y: 252, score: 160 },
    { x: 690, y: 252, score: 160 },
    { x: 190, y: 168, score: 160 },
    { x: 330, y: 168, score: 160 },
    { x: 540, y: 168, score: 160 },
    { x: 700, y: 168, score: 160 },
    { x: 540, y: 84, score: 200 },
    { x: 620, y: 84, score: 200 },
    { x: 700, y: 84, score: 200 },
  ],
};

const keyState = {
  left: false,
  right: false,
  up: false,
  down: false,
  jump: false,
};

const touchState = {
  left: false,
  right: false,
  up: false,
  down: false,
  jump: false,
};

const game = {
  state: "start",
  score: 0,
  hiScore: 0,
  stage: GAME_CONFIG.gameplay.stage,
  lives: GAME_CONFIG.gameplay.startLives,
  invincibleTimer: 0,
};

const player = createPlayer();
let enemies = createEnemies();
let items = createItems();

let accumulator = 0;
let lastTime = 0;
const FIXED_DT = 1 / 120;

setupInputs();
requestAnimationFrame(loop);

function createPlayer() {
  return {
    x: levelData.playerSpawn.x,
    y: levelData.playerSpawn.y,
    w: 26,
    h: 30,
    vx: 0,
    vy: 0,
    onGround: false,
    onLadder: false,
    facing: 1,
    justJumped: false,
  };
}

function createEnemies() {
  return levelData.enemySpawns.map((spawn) => ({
    x: spawn.x,
    y: spawn.y,
    w: 24,
    h: 24,
    speed: spawn.speed,
    route: spawn.route,
    targetIndex: 1,
  }));
}

function createItems() {
  const kinds = ["pot", "carrot", "carrot", "spike"];

  return levelData.items.map((item, index) => ({
    id: index,
    x: item.x,
    y: item.y,
    w: 18,
    h: 16,
    score: item.score || GAME_CONFIG.points.item,
    kind: item.kind || kinds[index % kinds.length],
    collected: false,
  }));
}

function resetStage(keepScore = true) {
  player.x = levelData.playerSpawn.x;
  player.y = levelData.playerSpawn.y;
  player.vx = 0;
  player.vy = 0;
  player.onGround = false;
  player.onLadder = false;
  player.justJumped = false;

  enemies = createEnemies();
  items = createItems();
  game.invincibleTimer = 0;

  if (!keepScore) {
    game.score = 0;
    game.lives = GAME_CONFIG.gameplay.startLives;
  }
}

function setupInputs() {
  window.addEventListener("keydown", (e) => {
    if (e.repeat) {
      if (e.code === "Enter" && (game.state === "start" || game.state === "gameover" || game.state === "cleared")) {
        startOrRestart();
      }
      return;
    }

    switch (e.code) {
      case "ArrowLeft":
      case "KeyA":
        keyState.left = true;
        break;
      case "ArrowRight":
      case "KeyD":
        keyState.right = true;
        break;
      case "ArrowUp":
      case "KeyW":
        keyState.up = true;
        break;
      case "ArrowDown":
      case "KeyS":
        keyState.down = true;
        break;
      case "Space":
        keyState.jump = true;
        break;
      case "Enter":
        startOrRestart();
        break;
      default:
        break;
    }
  });

  window.addEventListener("keyup", (e) => {
    switch (e.code) {
      case "ArrowLeft":
      case "KeyA":
        keyState.left = false;
        break;
      case "ArrowRight":
      case "KeyD":
        keyState.right = false;
        break;
      case "ArrowUp":
      case "KeyW":
        keyState.up = false;
        break;
      case "ArrowDown":
      case "KeyS":
        keyState.down = false;
        break;
      case "Space":
        keyState.jump = false;
        break;
      default:
        break;
    }
  });

  setupTouchButton("[data-action='left']", "left");
  setupTouchButton("[data-action='right']", "right");
  setupTouchButton("[data-action='up']", "up");
  setupTouchButton("[data-action='down']", "down");
  setupTouchButton("#btn-jump", "jump");

  document.getElementById("btn-end").addEventListener("click", () => {
    game.state = "start";
    resetStage(false);
  });
}

function setupTouchButton(selector, action) {
  const el = document.querySelector(selector);
  if (!el) {
    return;
  }

  const start = (ev) => {
    ev.preventDefault();
    touchState[action] = true;
    el.classList.add("is-active");
    if (game.state === "start") {
      game.state = "running";
    }
  };

  const stop = (ev) => {
    ev.preventDefault();
    touchState[action] = false;
    el.classList.remove("is-active");
  };

  el.addEventListener("pointerdown", start);
  el.addEventListener("pointerup", stop);
  el.addEventListener("pointercancel", stop);
  el.addEventListener("pointerleave", stop);
}

function getInput() {
  return {
    left: keyState.left || touchState.left,
    right: keyState.right || touchState.right,
    up: keyState.up || touchState.up,
    down: keyState.down || touchState.down,
    jump: keyState.jump || touchState.jump,
  };
}

function startOrRestart() {
  if (game.state === "start") {
    game.state = "running";
    resetStage(false);
    return;
  }

  if (game.state === "gameover") {
    game.state = "running";
    resetStage(false);
    return;
  }

  if (game.state === "cleared") {
    game.state = "running";
    resetStage(true);
  }
}

function loop(ts) {
  if (!lastTime) {
    lastTime = ts;
  }

  const frameSeconds = Math.min(0.033, (ts - lastTime) / 1000);
  lastTime = ts;
  accumulator += frameSeconds;

  while (accumulator >= FIXED_DT) {
    update(FIXED_DT);
    accumulator -= FIXED_DT;
  }

  render();
  requestAnimationFrame(loop);
}

function update(dt) {
  if (game.state !== "running") {
    return;
  }

  const input = getInput();

  if (game.invincibleTimer > 0) {
    game.invincibleTimer -= dt;
  }

  updatePlayer(dt, input);
  updateEnemies(dt);
  collectItems();
  checkEnemyHits();
  checkClear();

  if (game.score > game.hiScore) {
    game.hiScore = game.score;
  }
}

function updatePlayer(dt, input) {
  const phys = GAME_CONFIG.physics;
  const ladder = findClimbableLadder(player, input);
  const wantsClimb = ladder && (input.up || input.down);

  if (wantsClimb && !player.justJumped) {
    player.onLadder = true;
    player.onGround = false;
    player.vy = 0;
    player.x = ladder.x + ladder.w / 2 - player.w / 2;

    if (input.down && player.y + player.h <= ladder.y + 10) {
      player.y = ladder.y;
    }
  }

  if (player.onLadder && !findClimbableLadder(player, { up: true, down: true })) {
    player.onLadder = false;
  }

  if (input.left && !input.right) {
    player.vx = -phys.moveSpeed;
    player.facing = -1;
  } else if (input.right && !input.left) {
    player.vx = phys.moveSpeed;
    player.facing = 1;
  } else {
    player.vx = 0;
  }

  if (player.onLadder) {
    if (input.up && !input.down) {
      player.vy = -phys.climbSpeed;
    } else if (input.down && !input.up) {
      player.vy = phys.climbSpeed;
    } else {
      player.vy = 0;
    }

    if (input.jump && player.onGround) {
      player.onLadder = false;
      player.vy = -phys.jumpSpeed;
      player.onGround = false;
      player.justJumped = true;
    }
  } else {
    if (input.jump && player.onGround && !player.justJumped) {
      player.vy = -phys.jumpSpeed;
      player.onGround = false;
      player.justJumped = true;
    }

    player.vy += phys.gravity * dt;
    if (player.vy > phys.maxFall) {
      player.vy = phys.maxFall;
    }
  }

  if (!input.jump) {
    player.justJumped = false;
  }

  const prevY = player.y;
  player.x += player.vx * dt;
  player.y += player.vy * dt;

  const world = GAME_CONFIG.world;
  player.x = clamp(player.x, world.left, world.right - player.w);
  player.onGround = false;

  if (!player.onLadder && player.vy < 0) {
    for (const platform of levelData.platforms) {
      const hitUnderside =
        prevY >= platform.y + platform.h - 1 &&
        player.y <= platform.y + platform.h &&
        player.x + player.w > platform.x + 4 &&
        player.x < platform.x + platform.w - 4;

      if (hitUnderside) {
        player.y = platform.y + platform.h;
        player.vy = 0;
        break;
      }
    }
  }

  if (!player.onLadder && player.vy >= 0) {
    for (const platform of levelData.platforms) {
      if (
        prevY + player.h <= platform.y + 1 &&
        player.y + player.h >= platform.y &&
        player.x + player.w > platform.x + 2 &&
        player.x < platform.x + platform.w - 2
      ) {
        player.y = platform.y - player.h;
        player.vy = 0;
        player.onGround = true;
        break;
      }
    }
  }

  if (player.y + player.h >= world.bottom) {
    player.y = world.bottom - player.h;
    player.vy = 0;
    player.onGround = true;
  }

  if (player.onLadder) {
    player.y = clamp(player.y, world.top - 6, world.bottom - player.h);
  }
}

function updateEnemies(dt) {
  for (const enemy of enemies) {
    const target = enemy.route[enemy.targetIndex];
    const dx = target.x - enemy.x;
    const dy = target.y - enemy.y;

    if (Math.abs(dx) <= 2 && Math.abs(dy) <= 2) {
      enemy.x = target.x;
      enemy.y = target.y;
      enemy.targetIndex = (enemy.targetIndex + 1) % enemy.route.length;
      continue;
    }

    if (Math.abs(dy) > 2 && Math.abs(dx) < 8) {
      enemy.y += Math.sign(dy) * enemy.speed * dt;
    } else if (Math.abs(dx) > 2) {
      enemy.x += Math.sign(dx) * enemy.speed * dt;
    } else {
      enemy.y += Math.sign(dy) * enemy.speed * dt;
    }
  }
}

function collectItems() {
  for (const item of items) {
    if (item.collected) {
      continue;
    }

    if (aabbOverlap(player, item)) {
      item.collected = true;
      game.score += item.score;
    }
  }
}

function checkEnemyHits() {
  if (game.invincibleTimer > 0) {
    return;
  }

  for (const enemy of enemies) {
    if (aabbOverlap(player, enemy)) {
      game.lives -= 1;
      game.invincibleTimer = GAME_CONFIG.gameplay.enemyHitCooldown;
      respawnPlayer();

      if (game.lives <= 0) {
        game.state = "gameover";
      }
      return;
    }
  }
}

function checkClear() {
  if (!items.some((item) => !item.collected)) {
    game.state = "cleared";
  }
}

function respawnPlayer() {
  player.x = levelData.playerSpawn.x;
  player.y = levelData.playerSpawn.y;
  player.vx = 0;
  player.vy = 0;
  player.onGround = false;
  player.onLadder = false;
}

function findClimbableLadder(entity, input) {
  const centerX = entity.x + entity.w / 2;
  const feetY = entity.y + entity.h;
  const headY = entity.y;

  for (const ladder of levelData.ladders) {
    const withinX = centerX >= ladder.x - 10 && centerX <= ladder.x + ladder.w + 10;
    const canGrabFromInside = feetY >= ladder.y - 6 && headY <= ladder.y + ladder.h + 6;
    const canGrabFromTop = input.down && feetY >= ladder.y - 14 && feetY <= ladder.y + 12;
    const canGrabFromBottom = input.up && feetY >= ladder.y + ladder.h - 18 && feetY <= ladder.y + ladder.h + 12;

    if (withinX && (canGrabFromInside || canGrabFromTop || canGrabFromBottom)) {
      return ladder;
    }
  }

  return null;
}

function aabbOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function render() {
  drawBackground();
  drawWorldFrame();
  drawPlatforms();
  drawLadders();
  drawItems();
  drawEnemies();
  drawPlayer();
  drawHud();
  drawLives();
  drawStateOverlay();
}

function drawBackground() {
  ctx.clearRect(0, 0, GAME_CONFIG.width, GAME_CONFIG.height);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, GAME_CONFIG.width, GAME_CONFIG.height);
}

function drawWorldFrame() {
  const world = GAME_CONFIG.world;
  ctx.fillStyle = "#18ecec";
  ctx.fillRect(world.left - 4, world.bottom, world.right - world.left + 8, 18);
  ctx.fillRect(world.right, world.top, 12, world.bottom - world.top + 18);
  ctx.fillRect(world.left - 4, 118, world.right - world.left + 16, 14);

  ctx.fillStyle = "#2438ff";
  ctx.fillRect(210, 48, 320, 18);

  ctx.fillStyle = "#5cfbff";
  for (let y = world.top; y < world.bottom + 10; y += 10) {
    ctx.fillRect(world.right + 8, y, 4, 4);
  }
}

function drawPlatforms() {
  for (const platform of levelData.platforms) {
    ctx.fillStyle = "#d9ffff";
    if (platform.y >= GAME_CONFIG.world.bottom) {
      ctx.fillStyle = "#18ecec";
      ctx.fillRect(platform.x, platform.y, platform.w, platform.h);
      continue;
    }

    for (let x = platform.x; x < platform.x + platform.w; x += 12) {
      ctx.beginPath();
      ctx.arc(x + 4, platform.y + 4, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawLadders() {
  ctx.strokeStyle = "#57f7ff";
  ctx.lineWidth = 4;

  for (const ladder of levelData.ladders) {
    ctx.beginPath();
    ctx.moveTo(ladder.x, ladder.y);
    ctx.lineTo(ladder.x, ladder.y + ladder.h);
    ctx.moveTo(ladder.x + ladder.w, ladder.y);
    ctx.lineTo(ladder.x + ladder.w, ladder.y + ladder.h);

    for (let y = ladder.y + 8; y < ladder.y + ladder.h; y += 12) {
      ctx.moveTo(ladder.x, y);
      ctx.lineTo(ladder.x + ladder.w, y);
    }
    ctx.stroke();
  }
}

function drawItems() {
  for (const item of items) {
    if (item.collected) {
      continue;
    }

    if (item.kind === "pot") {
      drawPot(item.x - 3, item.y - 4);
    } else if (item.kind === "spike") {
      drawSpike(item.x + 1, item.y + 2);
    } else {
      drawCarrot(item.x - 2, item.y - 2);
    }
  }
}

function drawPlayer() {
  const blink = game.invincibleTimer > 0 && Math.floor(performance.now() / 80) % 2 === 0;
  if (blink) {
    return;
  }

  drawRaccoon(player.x - 2, player.y - 1, player.facing, "#ff3a2f");
}

function drawEnemies() {
  for (const enemy of enemies) {
    drawRaccoon(enemy.x - 1, enemy.y - 1, -1, "#39f460");
  }
}

function drawHud() {
  ctx.fillStyle = "#f0f0ff";
  ctx.font = "bold 26px monospace";
  ctx.fillText("1 UP", 74, 28);
  ctx.fillText("TOP SCORE", 350, 28);

  ctx.fillStyle = "#54ffff";
  ctx.font = "bold 30px monospace";
  ctx.fillText(String(game.score).padStart(2, "0"), 118, 58);
  ctx.fillText(String(game.hiScore).padStart(2, "0"), 420, 58);

  ctx.fillStyle = "#3e50ff";
  ctx.font = "bold 28px monospace";
  ctx.fillText(String(game.stage), 135, 66);
}

function drawLives() {
  ctx.fillStyle = "#e93128";
  ctx.font = "bold 28px monospace";
  ctx.fillText("CREDIT", 650, 620);
  ctx.fillStyle = "#5dfcff";
  ctx.fillText(String(game.lives).padStart(2, "0"), 790, 620);

  for (let i = 0; i < game.lives; i += 1) {
    drawRaccoon(68 + i * 34, 592, -1, "#ff3a2f", 0.72);
  }
}

function drawStateOverlay() {
  if (game.state === "running") {
    return;
  }

  ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
  ctx.fillRect(0, 0, GAME_CONFIG.width, GAME_CONFIG.height);
  ctx.textAlign = "center";
  ctx.font = "bold 44px monospace";

  if (game.state === "start") {
    ctx.fillStyle = "#f3f9ff";
    ctx.fillText("NUGURI", GAME_CONFIG.width / 2, 280);
    ctx.font = "bold 22px monospace";
    ctx.fillStyle = "#5dfcff";
    ctx.fillText("PRESS ENTER OR TOUCH", GAME_CONFIG.width / 2, 324);
  } else if (game.state === "gameover") {
    ctx.fillStyle = "#ff4f4f";
    ctx.fillText("GAME OVER", GAME_CONFIG.width / 2, 290);
    ctx.font = "bold 22px monospace";
    ctx.fillStyle = "#f3f9ff";
    ctx.fillText("PRESS ENTER TO RETRY", GAME_CONFIG.width / 2, 330);
  } else if (game.state === "cleared") {
    ctx.fillStyle = "#62ff7c";
    ctx.fillText("STAGE CLEAR", GAME_CONFIG.width / 2, 290);
    ctx.font = "bold 22px monospace";
    ctx.fillStyle = "#f3f9ff";
    ctx.fillText("PRESS ENTER TO PLAY AGAIN", GAME_CONFIG.width / 2, 330);
  }

  ctx.textAlign = "start";
}

function drawCarrot(x, y) {
  ctx.fillStyle = "#3ef45f";
  ctx.fillRect(x + 12, y, 4, 8);
  ctx.fillRect(x + 8, y + 3, 4, 6);
  ctx.fillRect(x + 16, y + 3, 4, 6);

  ctx.fillStyle = "#f8b85d";
  ctx.beginPath();
  ctx.moveTo(x + 2, y + 7);
  ctx.lineTo(x + 13, y + 2);
  ctx.lineTo(x + 22, y + 10);
  ctx.lineTo(x + 8, y + 22);
  ctx.closePath();
  ctx.fill();
}

function drawPot(x, y) {
  ctx.strokeStyle = "#f9eb42";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 4);
  ctx.lineTo(x + 18, y + 4);
  ctx.lineTo(x + 22, y + 8);
  ctx.lineTo(x + 22, y + 22);
  ctx.lineTo(x + 18, y + 28);
  ctx.lineTo(x + 8, y + 28);
  ctx.lineTo(x + 4, y + 22);
  ctx.lineTo(x + 4, y + 8);
  ctx.closePath();
  ctx.stroke();
  ctx.strokeRect(x + 8, y, 8, 4);
  ctx.fillStyle = "#f9eb42";
  ctx.font = "bold 18px monospace";
  ctx.fillText("?", x + 9, y + 21);
}

function drawSpike(x, y) {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x + 6, y + 2, 2, 8);
  ctx.fillStyle = "#ff3a2f";
  ctx.beginPath();
  ctx.moveTo(x, y + 12);
  ctx.lineTo(x + 7, y);
  ctx.lineTo(x + 14, y + 12);
  ctx.closePath();
  ctx.fill();
}

function drawRaccoon(x, y, facing, bodyColor, scale = 1) {
  ctx.save();
  ctx.translate(x + (facing === -1 ? 22 * scale : 0), y);
  ctx.scale(facing * scale, scale);

  ctx.fillStyle = bodyColor;
  ctx.fillRect(7, 17, 12, 10);
  ctx.fillRect(5, 10, 16, 10);
  ctx.fillRect(2, 22, 5, 8);
  ctx.fillRect(19, 22, 5, 8);
  ctx.fillRect(3, 5, 7, 7);
  ctx.fillRect(14, 5, 7, 7);

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(8, 13, 10, 7);
  ctx.fillRect(10, 20, 6, 5);

  ctx.fillStyle = "#ffd94d";
  ctx.fillRect(11, 24, 4, 2);

  ctx.fillStyle = "#2b0a0a";
  ctx.fillRect(9, 15, 2, 2);
  ctx.fillRect(15, 15, 2, 2);
  ctx.fillRect(12, 18, 2, 2);

  ctx.restore();
}
