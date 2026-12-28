"use strict";

/* ---------- Input ---------- */

function setTargetFromPointer(event) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0) return;
  const x = ((event.clientX - rect.left) / rect.width) * view.w;
  const half = player.width / 2;
  const minX = half + 6;
  const maxX = Math.max(minX, view.w - half - 6);
  player.targetX = clamp(x, minX, maxX);
}

function releasePointer(event) {
  if (event.pointerId === pointerId) pointerId = null;
}

function bindEvents() {
  ui.primaryButton.addEventListener("click", () => {
    if (game.mode === "paused") resumeGame();
    else startGame();
  });

  ui.pauseButton.addEventListener("click", togglePause);
  ui.soundButton.addEventListener("click", toggleSound);

  canvas.addEventListener("pointerdown", (event) => {
    if (game.mode !== "playing") return;
    if (event.pointerType === "mouse" && event.button !== 0) return;

    pointerId = event.pointerId;
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch (error) {
      // Pointer capture is optional.
    }
    canvas.focus({ preventScroll: true });
    setTargetFromPointer(event);
    event.preventDefault();
  });

  canvas.addEventListener("pointermove", (event) => {
    if (game.mode !== "playing") return;
    if (
      event.pointerType === "mouse" ||
      event.pointerType === "pen" ||
      event.pointerId === pointerId
    ) {
      setTargetFromPointer(event);
    }
  });

  canvas.addEventListener("pointerup", releasePointer);
  canvas.addEventListener("pointercancel", releasePointer);
  canvas.addEventListener("lostpointercapture", releasePointer);

  window.addEventListener("keydown", (event) => {
    const key = event.key;
    const lower = key.toLowerCase();
    const target = event.target;
    const tag = target && target.tagName ? target.tagName.toLowerCase() : "";
    const isTyping =
      tag === "input" || tag === "textarea" || tag === "select" || Boolean(target && target.isContentEditable);
    if (isTyping) return;

    if (game.mode === "playing") {
      if (lower === "arrowleft" || lower === "a") {
        keys.left = true;
        event.preventDefault();
      } else if (lower === "arrowright" || lower === "d") {
        keys.right = true;
        event.preventDefault();
      } else if (key === "Escape" || lower === "p") {
        event.preventDefault();
        if (!event.repeat) pauseGame();
      } else if (lower === "m") {
        event.preventDefault();
        if (!event.repeat) toggleSound();
      }
      return;
    }

    if (game.mode === "paused") {
      if (!event.repeat && (key === "Escape" || lower === "p")) {
        event.preventDefault();
        resumeGame();
      } else if (!event.repeat && lower === "m") {
        toggleSound();
      }
      return;
    }

    const active = document.activeElement;
    const buttonFocused = Boolean(active && active.tagName === "BUTTON");
    if (!event.repeat && !buttonFocused && (key === "Enter" || key === " ")) {
      event.preventDefault();
      startGame();
    } else if (!event.repeat && lower === "m") {
      toggleSound();
    }
  });

  window.addEventListener("keyup", (event) => {
    const lower = event.key.toLowerCase();
    if (lower === "arrowleft" || lower === "a") keys.left = false;
    if (lower === "arrowright" || lower === "d") keys.right = false;
  });

  window.addEventListener("blur", () => {
    keys.left = false;
    keys.right = false;
  });

  document.addEventListener("visibilitychange", () => {
    lastFrame = performance.now();
    if (document.hidden) {
      keys.left = false;
      keys.right = false;
      pointerId = null;
      if (game.mode === "playing") pauseGame(true);
    }
  });

  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(ui.stage);
  } else {
    window.addEventListener("resize", resizeCanvas);
  }
}

/* ---------- Main loop ---------- */

function frame(now) {
  const raw = (now - lastFrame) / 1000;
  lastFrame = now;
  const dt = clamp(Number.isFinite(raw) ? raw : 0, 0, 0.033);

  if (game.mode !== "paused") clock += dt;

  if (game.mode === "playing") {
    updateGame(dt);
  } else if (game.mode !== "paused") {
    updateEffects(dt);
  }

  draw(clock);
  requestAnimationFrame(frame);
}

function init() {
  ui.primaryButton.disabled = false;
  updateSoundButton();
  resizeCanvas();
  updateHud();
  showOverlay("menu", { focus: false });
  bindEvents();

  lastFrame = performance.now();
  requestAnimationFrame(frame);
}

init();
