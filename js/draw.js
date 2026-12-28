"use strict";

/* ---------- Drawing ---------- */

function drawBackdrop(t) {
  const w = view.w;
  const h = view.h;
  const span = Math.max(w, h);

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#071225");
  sky.addColorStop(0.5, "#0d2040");
  sky.addColorStop(1, "#173459");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  let glow = ctx.createRadialGradient(w * 0.16, h * 0.25, 0, w * 0.16, h * 0.25, span * 0.62);
  glow.addColorStop(0, "rgba(73, 196, 206, 0.2)");
  glow.addColorStop(0.55, "rgba(73, 196, 206, 0.05)");
  glow.addColorStop(1, "rgba(73, 196, 206, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  glow = ctx.createRadialGradient(w * 0.88, h * 0.16, 0, w * 0.88, h * 0.16, span * 0.55);
  glow.addColorStop(0, "rgba(148, 106, 255, 0.22)");
  glow.addColorStop(0.6, "rgba(148, 106, 255, 0.05)");
  glow.addColorStop(1, "rgba(148, 106, 255, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  const horizon = ctx.createLinearGradient(0, h * 0.58, 0, h);
  horizon.addColorStop(0, "rgba(255, 153, 118, 0)");
  horizon.addColorStop(1, "rgba(255, 153, 118, 0.14)");
  ctx.fillStyle = horizon;
  ctx.fillRect(0, h * 0.55, w, h * 0.45);

  for (const dot of dust) {
    const twinkle = 0.5 + 0.5 * Math.sin(t * dot.speed + dot.phase);
    ctx.globalAlpha = 0.22 + twinkle * 0.62;
    ctx.fillStyle = dot.warm ? "#ffe1a8" : "#d8e9ff";
    if (dot.spark) {
      starPath(ctx, dot.x, dot.y, dot.r * 2.9, dot.r * 0.7);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, dot.r, 0, TAU);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  const moonX = w * 0.85;
  const moonY = h * 0.17;
  const moonR = clamp(Math.min(w, h) * 0.06, 17, 30);
  const moonFill = ctx.createRadialGradient(
    moonX - moonR * 0.3,
    moonY - moonR * 0.3,
    moonR * 0.1,
    moonX,
    moonY,
    moonR
  );
  moonFill.addColorStop(0, "#fff6dd");
  moonFill.addColorStop(0.65, "#f6dcae");
  moonFill.addColorStop(1, "#d5ae7b");

  ctx.save();
  ctx.shadowColor = "rgba(255, 220, 160, 0.45)";
  ctx.shadowBlur = 34;
  ctx.fillStyle = moonFill;
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR, 0, TAU);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(156, 119, 87, 0.2)";
  ctx.beginPath();
  ctx.arc(moonX + moonR * 0.3, moonY - moonR * 0.15, moonR * 0.22, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(moonX - moonR * 0.25, moonY + moonR * 0.32, moonR * 0.15, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawHills() {
  const w = view.w;
  const h = view.h;
  const ground = h - 26;

  ctx.fillStyle = "#0c233c";
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, ground + 6);
  ctx.bezierCurveTo(w * 0.16, ground - 20, w * 0.32, ground + 16, w * 0.5, ground - 2);
  ctx.bezierCurveTo(w * 0.68, ground - 22, w * 0.84, ground + 14, w, ground - 6);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#081a2f";
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, ground + 20);
  ctx.bezierCurveTo(w * 0.2, ground + 4, w * 0.36, ground + 34, w * 0.56, ground + 16);
  ctx.bezierCurveTo(w * 0.74, ground, w * 0.88, ground + 26, w, ground + 12);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
}

function drawVignette() {
  const w = view.w;
  const h = view.h;
  const vignette = ctx.createRadialGradient(
    w / 2,
    h * 0.46,
    Math.min(w, h) * 0.22,
    w / 2,
    h * 0.5,
    Math.max(w, h) * 0.72
  );
  vignette.addColorStop(0, "rgba(1, 6, 16, 0)");
  vignette.addColorStop(1, "rgba(1, 6, 16, 0.38)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);
}

function drawPlayer(t) {
  const W = player.width;
  const H = player.height;
  const x = player.x;
  const y = player.y;
  const bob = Math.sin(t * 2.2) * 1.2;
  const tilt = clamp((player.targetX - player.x) * 0.0021, -0.13, 0.13);
  const squash = player.squash;
  const blink = player.invulnerable > 0 && game.mode === "playing";

  ctx.save();
  ctx.globalAlpha = blink ? 0.5 + 0.5 * Math.abs(Math.sin(t * 13)) : 1;

  const gx = x;
  const gy = y + H + 4;
  const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, W * 0.75);
  glow.addColorStop(0, "rgba(104, 225, 193, 0.28)");
  glow.addColorStop(1, "rgba(104, 225, 193, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(gx, gy, W * 0.75, 16, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "rgba(2, 8, 18, 0.42)";
  ctx.beginPath();
  ctx.ellipse(gx, gy, W * 0.4, 7, 0, 0, TAU);
  ctx.fill();

  if (blink) {
    ctx.save();
    ctx.strokeStyle = "rgba(124, 199, 255, 0.7)";
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 7]);
    ctx.lineDashOffset = -t * 34;
    ctx.beginPath();
    ctx.ellipse(x, y + H / 2, W * 0.66, H * 0.82, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  ctx.translate(x, y + H + bob);
  ctx.rotate(tilt);
  ctx.scale(1 + squash * 0.13, 1 - squash * 0.15);

  const topY = -H + 8;
  const bottomY = -3;
  const topHalf = W * 0.46;
  const bottomHalf = W * 0.34;

  // Basket handle
  const handleRadius = topHalf * 0.76;
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(92, 48, 47, 0.55)";
  ctx.lineWidth = clamp(W * 0.085, 6, 9);
  ctx.beginPath();
  ctx.arc(0, topY + 1, handleRadius, Math.PI, TAU);
  ctx.stroke();
  ctx.strokeStyle = "#ffd38a";
  ctx.lineWidth = clamp(W * 0.065, 4.5, 7);
  ctx.beginPath();
  ctx.arc(0, topY + 1, handleRadius, Math.PI, TAU);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255, 248, 224, 0.65)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, topY + 1, handleRadius, Math.PI * 1.08, Math.PI * 1.36);
  ctx.stroke();

  // Basket body
  ctx.beginPath();
  ctx.moveTo(-topHalf, topY + 10);
  ctx.quadraticCurveTo(-topHalf, topY, -topHalf + 10, topY);
  ctx.lineTo(topHalf - 10, topY);
  ctx.quadraticCurveTo(topHalf, topY, topHalf, topY + 10);
  ctx.bezierCurveTo(
    topHalf,
    topY + (bottomY - topY) * 0.52,
    bottomHalf + 9,
    bottomY - 17,
    bottomHalf,
    bottomY - 8
  );
  ctx.quadraticCurveTo(bottomHalf, bottomY, bottomHalf - 8, bottomY);
  ctx.lineTo(-bottomHalf + 8, bottomY);
  ctx.quadraticCurveTo(-bottomHalf, bottomY, -bottomHalf, bottomY - 8);
  ctx.bezierCurveTo(
    -bottomHalf - 9,
    bottomY - 17,
    -topHalf,
    topY + (bottomY - topY) * 0.52,
    -topHalf,
    topY + 10
  );
  ctx.closePath();

  const bodyFill = ctx.createLinearGradient(0, topY, 0, bottomY);
  bodyFill.addColorStop(0, "#8af2dc");
  bodyFill.addColorStop(0.45, "#3bb9bf");
  bodyFill.addColorStop(1, "#16748f");
  ctx.fillStyle = bodyFill;
  ctx.fill();
  ctx.strokeStyle = "rgba(223, 255, 250, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Soft body highlight
  ctx.save();
  ctx.globalAlpha *= 0.24;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(
    -topHalf * 0.42,
    topY + (bottomY - topY) * 0.3,
    topHalf * 0.2,
    (bottomY - topY) * 0.27,
    -0.35,
    0,
    TAU
  );
  ctx.fill();
  ctx.restore();

  // Golden rim
  const rimWidth = topHalf * 2 + 12;
  const rimHeight = 14;
  const rimFill = ctx.createLinearGradient(0, topY - 6, 0, topY + 8);
  rimFill.addColorStop(0, "#fff0bf");
  rimFill.addColorStop(0.5, "#ffd27d");
  rimFill.addColorStop(1, "#f29a6e");
  roundedRectPath(ctx, -rimWidth / 2, topY - 6, rimWidth, rimHeight, 7);
  ctx.fillStyle = rimFill;
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 250, 235, 0.75)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Star emblem and side lights
  const starY = topY + (bottomY - topY) * 0.55;
  const bodyHeight = bottomY - topY;
  ctx.save();
  ctx.shadowColor = "rgba(255, 220, 140, 0.75)";
  ctx.shadowBlur = 10;
  starPath(ctx, 0, starY, Math.min(11, bodyHeight * 0.27), Math.min(4.8, bodyHeight * 0.12));
  ctx.fillStyle = "#fff1c4";
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = "rgba(255, 255, 255, 0.32)";
  ctx.beginPath();
  ctx.arc(-topHalf * 0.56, starY + 2, 2.3, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(topHalf * 0.56, starY + 2, 2.3, 0, TAU);
  ctx.fill();

  ctx.restore();
}

function drawFallingStar(star, t) {
  const pulse = 1 + 0.06 * Math.sin(t * 5 + star.phase);

  ctx.save();
  ctx.translate(star.x, star.y);
  ctx.rotate(star.rot + Math.sin(t * 2 + star.phase) * 0.12);

  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, star.r * 2.6);
  halo.addColorStop(0, "rgba(255, 214, 116, 0.35)");
  halo.addColorStop(1, "rgba(255, 214, 116, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, star.r * 2.6, 0, TAU);
  ctx.fill();

  ctx.shadowColor = "rgba(255, 201, 92, 0.9)";
  ctx.shadowBlur = star.r * 1.2;
  const fill = ctx.createLinearGradient(-star.r, -star.r, star.r, star.r);
  fill.addColorStop(0, "#fff8de");
  fill.addColorStop(0.5, "#ffd46f");
  fill.addColorStop(1, "#ff9f5e");
  starPath(ctx, 0, 0, star.r * 1.28 * pulse, star.r * 0.55 * pulse);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(255, 252, 238, 0.8)";
  ctx.stroke();

  ctx.save();
  ctx.globalAlpha *= 0.8;
  starPath(ctx, -star.r * 0.12, -star.r * 0.15, star.r * 0.42, star.r * 0.18);
  ctx.fillStyle = "#fffdf4";
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawRock(rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);

  const trail = ctx.createLinearGradient(0, -rock.r * 4.2, 0, 0);
  trail.addColorStop(0, "rgba(255, 116, 96, 0)");
  trail.addColorStop(1, "rgba(255, 140, 96, 0.34)");
  ctx.strokeStyle = trail;
  ctx.lineWidth = rock.r * 1.45;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, -rock.r * 4.2);
  ctx.lineTo(0, -rock.r * 0.6);
  ctx.stroke();

  ctx.rotate(rock.rot);

  ctx.beginPath();
  const points = 7;
  for (let i = 0; i < points; i += 1) {
    const angle = rock.seed + (i * TAU) / points;
    const radius = rock.r * (0.82 + 0.2 * Math.sin(i * 2.6 + rock.seed * 1.4));
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();

  const fill = ctx.createLinearGradient(-rock.r, -rock.r, rock.r, rock.r);
  fill.addColorStop(0, "#a69bb8");
  fill.addColorStop(0.48, "#655d7d");
  fill.addColorStop(1, "#34304a");
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 168, 118, 0.8)";
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = "rgba(28, 24, 46, 0.42)";
  ctx.beginPath();
  ctx.arc(-rock.r * 0.25, -rock.r * 0.15, rock.r * 0.2, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(rock.r * 0.28, rock.r * 0.24, rock.r * 0.13, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 229, 206, 0.28)";
  ctx.beginPath();
  ctx.arc(-rock.r * 0.34, -rock.r * 0.38, rock.r * 0.075, 0, TAU);
  ctx.fill();

  ctx.restore();
}

function drawRings() {
  ctx.save();

  for (const ring of rings) {
    const alpha = clamp(ring.life / ring.maxLife, 0, 1);
    const progress = 1 - alpha;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = ring.width * (1 - progress * 0.5);
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.maxR * (0.25 + 0.75 * progress), 0, TAU);
    ctx.stroke();
  }

  ctx.restore();
}

function drawParticles() {
  ctx.save();

  for (const particle of particles) {
    const alpha = clamp(particle.life / particle.maxLife, 0, 1);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = particle.color;

    if (particle.shape === "star") {
      ctx.save();
      ctx.translate(particle.x, particle.y);
      ctx.rotate(particle.rot);
      starPath(ctx, 0, 0, particle.size * 1.35, particle.size * 0.58);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size * (0.45 + 0.55 * alpha), 0, TAU);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawFloaters() {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (const floater of floaters) {
    const alpha = clamp((floater.life / floater.maxLife) * 2.4, 0, 1);
    ctx.globalAlpha = alpha;
    ctx.font = `800 ${floater.size}px ${FONT_DISPLAY}`;
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(6, 14, 29, 0.7)";
    ctx.strokeText(floater.text, floater.x, floater.y);
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, floater.x, floater.y);
  }

  ctx.restore();
}

function draw(t) {
  if (!view.w || !view.h) return;

  const w = view.w;
  const h = view.h;
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  ctx.save();

  if (game.shake > 0.001 && !reduceMotion) {
    const amount = Math.min(game.shake, 1) * 5;
    const shakeX = (Math.random() * 2 - 1) * amount;
    const shakeY = (Math.random() * 2 - 1) * amount;
    ctx.translate(w / 2 + shakeX, h / 2 + shakeY);
    ctx.scale(1.03, 1.03);
    ctx.translate(-w / 2, -h / 2);
  }

  drawBackdrop(t);
  drawHills();
  drawVignette();

  for (const star of fallingStars) drawFallingStar(star, t);
  for (const rock of rocks) drawRock(rock);

  drawPlayer(t);
  drawRings();
  drawParticles();
  drawFloaters();

  ctx.restore();

  if (game.flash > 0.001) {
    ctx.fillStyle = `rgba(255, 92, 108, ${(game.flash * 0.2).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }
}
