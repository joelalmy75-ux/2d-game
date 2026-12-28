"use strict";

/* ---------- Spawning and effects ---------- */

function nextSpawnDelay() {
  const progress = clamp(game.elapsed / ROUND_SECONDS, 0, 1);
  return lerp(0.78, 0.42, progress) * rand(0.86, 1.16);
}

function pickSpawnX() {
  const edge = Math.max(26, view.w * 0.055);
  const separation = Math.min(120, view.w * 0.22);
  let x = rand(edge, view.w - edge);

  for (let i = 0; i < 8; i += 1) {
    const candidate = rand(edge, view.w - edge);
    if (Math.abs(candidate - lastSpawnX) > separation || game.elapsed < 0.6) {
      x = candidate;
      break;
    }
  }
  return x;
}

function spawnEntity() {
  const progress = clamp(game.elapsed / ROUND_SECONDS, 0, 1);
  const isRock = Math.random() < 0.24 + progress * 0.12;
  const x = pickSpawnX();
  const pace = clamp(view.h / 520, 0.72, 1.15);
  lastSpawnX = x;

  if (isRock) {
    const r = clamp(view.w * rand(0.042, 0.056), 17, 26);
    rocks.push({
      x,
      y: -r - 18,
      r,
      vy: (150 + game.level * 18) * rand(0.9, 1.14) * pace,
      vx: rand(-30, 30),
      rot: rand(0, TAU),
      spin: rand(-2.3, 2.3),
      seed: rand(0, TAU),
    });
  } else {
    const r = clamp(view.w * rand(0.031, 0.04), 13, 19);
    fallingStars.push({
      x,
      y: -r - 16,
      r,
      vy: (112 + game.level * 13) * rand(0.9, 1.14) * pace,
      sway: rand(16, 36),
      age: rand(0, 1),
      phase: rand(0, TAU),
      rot: rand(-0.4, 0.6),
      spin: rand(-0.8, 0.8),
    });
  }
}

function burst(x, y, colors, count, speed, size) {
  const palette = Array.isArray(colors) ? colors : [colors];

  for (let i = 0; i < count; i += 1) {
    const angle = rand(0, TAU);
    const velocity = rand(speed * 0.3, speed);
    const maxLife = rand(0.35, 0.8);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity - 24,
      gravity: rand(120, 220),
      life: maxLife,
      maxLife,
      size: rand(size * 0.45, size * 1.15),
      color: palette[Math.floor(Math.random() * palette.length)],
      shape: i % 3 === 0 ? "star" : "dot",
      rot: rand(0, TAU),
      spin: rand(-6, 6),
    });
  }
}

function addRing(x, y, color, maxR, width, duration) {
  rings.push({ x, y, color, maxR, width, life: duration, maxLife: duration });
}

function addFloater(x, y, text, color, duration, size) {
  floaters.push({ x, y, text, color, life: duration, maxLife: duration, size });
}

function collectStar(index, star) {
  fallingStars.splice(index, 1);
  game.score += STAR_POINTS;
  game.starsCaught += 1;
  player.squash = 1;

  burst(star.x, star.y, ["#ffd166", "#fff0bf", "#68e1c1"], 12, 175, 4.5);
  addRing(star.x, star.y, "#ffd166", star.r * 2.7, 2.5, 0.32);
  addFloater(star.x, star.y - 8, `+${STAR_POINTS}`, "#ffe29a", 0.72, 17);
  sound("catch", game.starsCaught);
  updateHud();
}

function hitRock(index, rock) {
  rocks.splice(index, 1);
  game.lives = Math.max(0, game.lives - 1);
  player.invulnerable = 1.6;
  game.shake = reduceMotion ? 0 : 1;
  game.flash = reduceMotion ? 0.35 : 1;

  burst(rock.x, rock.y, ["#ff8a7a", "#ffb07c", "#c7b9d9", "#6f6789"], 22, 260, 5.5);
  addRing(rock.x, rock.y, "#ff8a7a", rock.r * 3.2, 3, 0.4);
  addFloater(player.x, player.y - 14, "-1 life", "#ff9aa5", 1, 16);
  sound("hit");
  updateHud();

  if (game.lives <= 0) endGame("lives");
}

function updateEffects(dt) {
  game.shake *= Math.exp(-dt * 9);
  if (game.shake < 0.005) game.shake = 0;
  game.flash = Math.max(0, game.flash - dt * 2.8);

  const drag = Math.exp(-dt * 1.2);

  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const particle = particles[i];
    particle.life -= dt;
    if (particle.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    particle.vx *= drag;
    particle.vy += particle.gravity * dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.rot += particle.spin * dt;
  }

  for (let i = rings.length - 1; i >= 0; i -= 1) {
    rings[i].life -= dt;
    if (rings[i].life <= 0) rings.splice(i, 1);
  }

  for (let i = floaters.length - 1; i >= 0; i -= 1) {
    const floater = floaters[i];
    floater.life -= dt;
    if (floater.life <= 0) {
      floaters.splice(i, 1);
      continue;
    }
    floater.y -= 34 * dt;
  }
}

function updateGame(dt) {
  game.elapsed += dt;
  game.timeLeft = Math.max(0, ROUND_SECONDS - game.elapsed);

  const nextLevel = Math.min(MAX_LEVEL, 1 + Math.floor(game.elapsed / LEVEL_SECONDS));
  if (nextLevel > game.level) {
    game.level = nextLevel;
    addFloater(view.w / 2, view.h * 0.24, `Level ${nextLevel}!`, "#9ed8ff", 1.15, 19);
    sound("level");
  }

  const direction = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  if (direction !== 0) {
    const speed = clamp(view.w * 0.82, 420, 720);
    player.targetX += direction * speed * dt;
  }

  const half = player.width / 2;
  const minX = half + 6;
  const maxX = Math.max(minX, view.w - half - 6);
  player.targetX = clamp(player.targetX, minX, maxX);
  player.x += (player.targetX - player.x) * (1 - Math.exp(-dt * 20));

  player.squash *= Math.exp(-dt * 10);
  if (player.squash < 0.002) player.squash = 0;
  player.invulnerable = Math.max(0, player.invulnerable - dt);

  if (game.timeLeft <= 0) {
    endGame("time");
    updateEffects(dt);
    updateHud();
    return;
  }

  game.spawnTimer -= dt;
  if (game.spawnTimer <= 0) {
    spawnEntity();
    game.spawnTimer = nextSpawnDelay();
  }

  const bounds = playerBounds();

  for (let i = fallingStars.length - 1; i >= 0; i -= 1) {
    const star = fallingStars[i];
    star.age += dt;
    star.rot += star.spin * dt;
    star.y += star.vy * dt;
    star.x += Math.sin(star.age * 2.2 + star.phase) * star.sway * dt;
    star.x = clamp(star.x, star.r + 8, view.w - star.r - 8);

    if (circleHitsRect(star.x, star.y, star.r * 0.78, bounds)) {
      collectStar(i, star);
      continue;
    }
    if (star.y - star.r > view.h + 24) fallingStars.splice(i, 1);
  }

  for (let i = rocks.length - 1; i >= 0; i -= 1) {
    const rock = rocks[i];
    rock.rot += rock.spin * dt;
    rock.y += rock.vy * dt;
    rock.x += rock.vx * dt;

    if (rock.x < rock.r + 8) {
      rock.x = rock.r + 8;
      rock.vx = Math.abs(rock.vx);
    } else if (rock.x > view.w - rock.r - 8) {
      rock.x = view.w - rock.r - 8;
      rock.vx = -Math.abs(rock.vx);
    }

    if (
      player.invulnerable <= 0 &&
      circleHitsRect(rock.x, rock.y, rock.r * 0.82, bounds)
    ) {
      hitRock(i, rock);
      if (game.mode !== "playing") break;
      continue;
    }
    if (rock.y - rock.r > view.h + 30) rocks.splice(i, 1);
  }

  updateEffects(dt);
  updateHud();
}
