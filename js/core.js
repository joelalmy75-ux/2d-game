"use strict";

const TAU = Math.PI * 2;
const ROUND_SECONDS = 60;
const START_LIVES = 3;
const STAR_POINTS = 10;
const LEVEL_SECONDS = 12;
const MAX_LEVEL = 5;
const BEST_KEY = "star-catcher-best-v1";
const MUTED_KEY = "star-catcher-muted-v1";
const FONT_DISPLAY = '"Trebuchet MS", "Gill Sans", "Avenir Next", "Segoe UI", sans-serif';

const $ = (id) => document.getElementById(id);

const canvas = $("gameCanvas");
const ctx = canvas.getContext("2d");

const ui = {
  stage: $("stage"),
  overlay: $("overlay"),
  overlayCard: $("overlayCard"),
  overlayEyebrow: $("overlayEyebrow"),
  overlayTitle: $("overlayTitle"),
  overlayText: $("overlayText"),
  overlayKeys: $("overlayKeys"),
  overlayNote: $("overlayNote"),
  primaryButton: $("primaryButton"),
  pauseButton: $("pauseButton"),
  soundButton: $("soundButton"),
  scoreValue: $("scoreValue"),
  timeValue: $("timeValue"),
  livesValue: $("livesValue"),
  bestValue: $("bestValue"),
  bestNote: $("bestNote"),
  timerFill: $("timerFill"),
  levelBadge: $("levelBadge"),
};

if (!ctx) {
  ui.overlayEyebrow.textContent = "Canvas unavailable";
  ui.overlayTitle.textContent = "Cannot start";
  ui.overlayText.textContent = "This browser cannot draw the game. Try a newer browser.";
  ui.overlayKeys.hidden = true;
  ui.primaryButton.hidden = true;
  ui.overlayNote.textContent = "";
  throw new Error("Canvas 2D is not available.");
}

const reduceMotion =
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function lerp(start, end, amount) {
  return start + (end - start) * amount;
}

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function readSetting(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (error) {
    return fallback;
  }
}

function writeSetting(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    // Storage can be blocked. The game still works without saved scores.
  }
}

const view = { w: 0, h: 0, dpr: 1 };

const game = {
  mode: "menu",
  score: 0,
  best: Math.max(0, Math.floor(Number(readSetting(BEST_KEY, 0)) || 0)),
  timeLeft: ROUND_SECONDS,
  elapsed: 0,
  lives: START_LIVES,
  level: 1,
  starsCaught: 0,
  spawnTimer: 0.35,
  shake: 0,
  flash: 0,
  startBest: 0,
  endedBy: "time",
};

const player = {
  x: 0,
  y: 0,
  targetX: 0,
  width: 104,
  height: 52,
  invulnerable: 0,
  squash: 0,
};

const keys = { left: false, right: false };

let fallingStars = [];
let rocks = [];
let particles = [];
let rings = [];
let floaters = [];
let dust = [];
let lastSpawnX = -9999;
let pointerId = null;
let clock = 0;
let lastFrame = performance.now();

let muted = readSetting(MUTED_KEY, false) === true;
let audioContext = null;

/* ---------- Small helpers ---------- */

function formatTime(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

function starPath(context, x, y, outer, inner, rotation = -Math.PI / 2) {
  context.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = rotation + (i * Math.PI) / 5;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  }
  context.closePath();
}

function roundedRectPath(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.lineTo(x + width - r, y);
  context.arcTo(x + width, y, x + width, y + r, r);
  context.lineTo(x + width, y + height - r);
  context.arcTo(x + width, y + height, x + width - r, y + height, r);
  context.lineTo(x + r, y + height);
  context.arcTo(x, y + height, x, y + height - r, r);
  context.lineTo(x, y + r);
  context.arcTo(x, y, x + r, y, r);
  context.closePath();
}

function circleHitsRect(cx, cy, radius, rect) {
  const nearestX = clamp(cx, rect.x, rect.x + rect.w);
  const nearestY = clamp(cy, rect.y, rect.y + rect.h);
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy <= radius * radius;
}

function playerBounds() {
  const width = player.width * 0.84;
  const height = player.height * 0.7;
  return {
    x: player.x - width / 2,
    y: player.y + player.height * 0.2,
    w: width,
    h: height,
  };
}

/* ---------- Sound ---------- */

function ensureAudio() {
  if (!audioContext) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    try {
      audioContext = new AudioCtor();
    } catch (error) {
      return null;
    }
  }
  if (audioContext.state === "suspended") {
    audioContext.resume().catch(() => {});
  }
  return audioContext;
}

function tone(frequency, offset, duration, type, volume, endFrequency) {
  if (muted) return;
  const audio = ensureAudio();
  if (!audio) return;

  const start = audio.currentTime + offset;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();

  oscillator.type = type || "sine";
  oscillator.frequency.setValueAtTime(frequency, start);
  if (endFrequency) {
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
  }

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.onended = () => {
    oscillator.disconnect();
    gain.disconnect();
  };
  oscillator.start(start);
  oscillator.stop(start + duration + 0.04);
}

function sound(name, count = 1) {
  if (muted) return;

  if (name === "catch") {
    const notes = [659.25, 783.99, 880, 1046.5];
    const note = notes[(Math.max(1, count) - 1) % notes.length];
    tone(note, 0, 0.16, "sine", 0.045, note * 1.18);
    tone(note * 2, 0.01, 0.09, "triangle", 0.013);
  } else if (name === "start") {
    tone(523.25, 0, 0.14, "triangle", 0.04);
    tone(659.25, 0.09, 0.14, "triangle", 0.04);
    tone(783.99, 0.18, 0.26, "triangle", 0.045);
  } else if (name === "hit") {
    tone(180, 0, 0.28, "sawtooth", 0.045, 55);
    tone(92, 0.01, 0.24, "sine", 0.05, 46);
  } else if (name === "level") {
    tone(783.99, 0, 0.12, "triangle", 0.04);
    tone(987.77, 0.08, 0.12, "triangle", 0.04);
    tone(1174.66, 0.16, 0.22, "triangle", 0.045);
  } else if (name === "over") {
    tone(440, 0, 0.22, "triangle", 0.04);
    tone(349.23, 0.17, 0.22, "triangle", 0.04);
    tone(261.63, 0.34, 0.42, "triangle", 0.04);
  } else if (name === "pause") {
    tone(440, 0, 0.08, "triangle", 0.025, 370);
  }
}

function updateSoundButton() {
  ui.soundButton.classList.toggle("is-muted", muted);
  ui.soundButton.setAttribute("aria-pressed", String(muted));
  const label = muted ? "Unmute sound" : "Mute sound";
  ui.soundButton.setAttribute("aria-label", label);
  ui.soundButton.title = label;
}

function toggleSound() {
  muted = !muted;
  writeSetting(MUTED_KEY, muted);
  updateSoundButton();
  if (!muted) {
    ensureAudio();
    sound("pause");
  }
}

/* ---------- Layout ---------- */

function buildDust() {
  const count = clamp(Math.round((view.w * view.h) / 8500), 18, 80);
  dust = Array.from({ length: count }, () => ({
    x: Math.random() * view.w,
    y: Math.random() * view.h * 0.86,
    r: rand(0.6, 2.1),
    phase: rand(0, TAU),
    speed: rand(0.5, 2.1),
    warm: Math.random() < 0.24,
    spark: Math.random() < 0.14,
  }));
}

function resizeCanvas() {
  const rect = ui.stage.getBoundingClientRect();
  const width = Math.max(1, rect.width);
  const height = Math.max(1, rect.height);
  const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
  const oldW = view.w;
  const oldH = view.h;

  if (oldW > 1 && oldH > 1) {
    const rx = width / oldW;
    const ry = height / oldH;

    for (const star of fallingStars) {
      star.x *= rx;
      star.y *= ry;
    }
    for (const rock of rocks) {
      rock.x *= rx;
      rock.y *= ry;
    }
    for (const particle of particles) {
      particle.x *= rx;
      particle.y *= ry;
    }
    for (const ring of rings) {
      ring.x *= rx;
      ring.y *= ry;
    }
    for (const floater of floaters) {
      floater.x *= rx;
      floater.y *= ry;
    }
    if (player.x > 0) {
      player.x *= rx;
      player.targetX *= rx;
    }
    if (lastSpawnX > -999) lastSpawnX *= rx;
  }

  view.w = width;
  view.h = height;
  view.dpr = dpr;

  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));

  player.width = clamp(width * 0.15, 84, 116);
  player.height = clamp(height * 0.1, 44, 56);
  player.y = height - player.height - 36;

  if (oldW <= 1 || oldH <= 1) {
    player.x = width / 2;
    player.targetX = width / 2;
  }

  const minX = player.width / 2 + 6;
  const maxX = Math.max(minX, width - player.width / 2 - 6);
  player.targetX = clamp(player.targetX, minX, maxX);
  player.x = clamp(player.x, minX, maxX);

  buildDust();
  updateHud();
}

/* ---------- HUD and overlay ---------- */

function updateHud() {
  const scoreText = String(game.score);
  if (ui.scoreValue.textContent !== scoreText) ui.scoreValue.textContent = scoreText;

  const timeText = formatTime(game.timeLeft);
  if (ui.timeValue.textContent !== timeText) ui.timeValue.textContent = timeText;

  const bestText = String(game.best);
  if (ui.bestValue.textContent !== bestText) ui.bestValue.textContent = bestText;

  const bestNote =
    game.best > 0 ? "Your best run so far. Can you beat it?" : "Your best run will land here.";
  if (ui.bestNote.textContent !== bestNote) ui.bestNote.textContent = bestNote;

  const progress = clamp(game.timeLeft / ROUND_SECONDS, 0, 1);
  const transform = `scaleX(${progress.toFixed(4)})`;
  if (ui.timerFill.style.transform !== transform) ui.timerFill.style.transform = transform;
  ui.timerFill.classList.toggle("is-low", game.timeLeft <= 10 && game.mode === "playing");

  const hearts = ui.livesValue.children;
  for (let i = 0; i < hearts.length; i += 1) {
    hearts[i].classList.toggle("is-lost", i >= game.lives);
  }
  const livesLabel = `${game.lives} ${game.lives === 1 ? "life" : "lives"}`;
  if (ui.livesValue.getAttribute("aria-label") !== livesLabel) {
    ui.livesValue.setAttribute("aria-label", livesLabel);
  }

  const levelText = `Level ${game.level}`;
  if (ui.levelBadge.textContent !== levelText) ui.levelBadge.textContent = levelText;
  ui.levelBadge.hidden = game.mode === "menu" || game.mode === "over";

  const isPaused = game.mode === "paused";
  ui.pauseButton.disabled = game.mode === "menu" || game.mode === "over";
  ui.pauseButton.classList.toggle("is-paused", isPaused);
  const pauseLabel = isPaused ? "Resume game" : "Pause game";
  if (ui.pauseButton.getAttribute("aria-label") !== pauseLabel) {
    ui.pauseButton.setAttribute("aria-label", pauseLabel);
    ui.pauseButton.title = pauseLabel;
  }

  ui.stage.classList.toggle("is-playing", game.mode === "playing");
}

function showOverlay(kind, options = {}) {
  let eyebrow = "";
  let title = "";
  let text = "";
  let buttonLabel = "Start game";
  let note = "";
  let showKeys = false;

  if (kind === "menu") {
    eyebrow = "A tiny night-sky arcade";
    title = "Star Catcher";
    text = "Catch the falling stars. Dodge the space rocks. Keep your basket glowing for 60 seconds.";
    buttonLabel = "Start game";
    note = "60-second rounds · 3 lives · Endless replay";
    showKeys = true;
  } else if (kind === "pause") {
    eyebrow = "Taking a breather";
    title = "Paused";
    text = "Your stars will wait right here. Take a breath, then jump back in.";
    buttonLabel = "Resume";
    note = "Press P or Esc to resume.";
  } else {
    const starWord = game.starsCaught === 1 ? "star" : "stars";
    const pointWord = game.score === 1 ? "point" : "points";
    const scoreLine = `You caught ${game.starsCaught} ${starWord} and scored ${game.score} ${pointWord}.`;
    const recordLine = options.isNewBest
      ? "That is a new personal best!"
      : game.best > 0
        ? `Personal best: ${game.best} points.`
        : "";

    if (game.endedBy === "lives") {
      eyebrow = "Out of lives";
      title = "Basket down";
      text = `${scoreLine} ${recordLine}`.trim();
    } else {
      eyebrow = "Round complete";
      title = game.score >= 250 ? "Stellar run!" : "Time's up!";
      text = `${scoreLine} ${recordLine}`.trim();
    }

    buttonLabel = "Play again";
    note = options.isNewBest
      ? "New personal best — saved on this device."
      : "60-second rounds · 3 lives · Endless replay";
  }

  ui.overlayEyebrow.textContent = eyebrow;
  ui.overlayTitle.textContent = title;
  ui.overlayText.textContent = text;
  ui.overlayKeys.hidden = !showKeys;
  ui.overlayCard.classList.toggle("is-record", Boolean(options.isNewBest));
  ui.primaryButton.textContent = buttonLabel;
  ui.overlayNote.textContent = note;

  updateHud();

  ui.overlay.classList.remove("is-hidden");
  ui.overlay.removeAttribute("aria-hidden");
  ui.overlay.inert = false;
  canvas.tabIndex = -1;

  if (kind !== "menu" || options.focus) {
    const expectedMode = game.mode;
    requestAnimationFrame(() => {
      if (game.mode !== expectedMode) return;
      ui.primaryButton.focus({ preventScroll: true });
    });
  }
}

function hideOverlayForPlay() {
  canvas.tabIndex = 0;
  canvas.focus({ preventScroll: true });
  ui.overlay.classList.add("is-hidden");
  ui.overlay.setAttribute("aria-hidden", "true");
  ui.overlay.inert = true;
  ui.overlayCard.classList.remove("is-record");
}

/* ---------- Game flow ---------- */

function startGame() {
  if (view.w <= 1 || view.h <= 1) resizeCanvas();

  fallingStars = [];
  rocks = [];
  particles = [];
  rings = [];
  floaters = [];
  lastSpawnX = -9999;
  pointerId = null;
  keys.left = false;
  keys.right = false;

  game.score = 0;
  game.starsCaught = 0;
  game.elapsed = 0;
  game.timeLeft = ROUND_SECONDS;
  game.level = 1;
  game.lives = START_LIVES;
  game.spawnTimer = 0.35;
  game.shake = 0;
  game.flash = 0;
  game.startBest = game.best;
  game.endedBy = "time";

  player.invulnerable = 0;
  player.squash = 0;
  player.x = view.w / 2;
  player.targetX = view.w / 2;

  game.mode = "playing";
  updateHud();
  hideOverlayForPlay();
  sound("start");
}

function pauseGame(silent = false) {
  if (game.mode !== "playing") return;
  game.mode = "paused";
  keys.left = false;
  keys.right = false;
  pointerId = null;
  showOverlay("pause");
  if (!silent) sound("pause");
}

function resumeGame() {
  if (game.mode !== "paused") return;
  game.mode = "playing";
  updateHud();
  hideOverlayForPlay();
}

function togglePause() {
  if (game.mode === "playing") pauseGame();
  else if (game.mode === "paused") resumeGame();
}

function endGame(reason) {
  if (game.mode !== "playing") return;

  game.endedBy = reason;
  game.mode = "over";
  keys.left = false;
  keys.right = false;
  pointerId = null;

  const isNewBest = game.score > game.startBest;
  if (isNewBest) {
    game.best = game.score;
    writeSetting(BEST_KEY, game.best);
  }

  updateHud();
  sound("over");
  showOverlay("over", { isNewBest });
}
