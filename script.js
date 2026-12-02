/**
 * =========================================================================
 * STAR CATCHER: AVENTURA ESPACIAL (EDICIÓN HORIZONTAL WIDESCREEN 16:9)
 * - Nave posicionada a la izquierda apuntando hacia la derecha
 * - Estrellas y meteoritos desplazándose de derecha a izquierda
 * - Bucle animado con deltaTime para fluidez constante a 60 FPS
 * - Efectos de sonido sintetizados con Web Audio API
 * =========================================================================
 */

// --- 1. MOTOR DE AUDIO SINTETIZADO (WEB AUDIO API) ---
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmTimer = null;
    this.step = 0;
    this.melody = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 392.0];
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopMusic();
    } else if (gameState.running && !gameState.paused) {
      this.startMusic();
    }
    return this.muted;
  }

  playTone(freq, type, duration, volume = 0.12, slideTo = null) {
    if (this.muted) return;
    this.init();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  }

  playStarCollect() {
    this.playTone(659.25, 'square', 0.08, 0.1);
    setTimeout(() => this.playTone(987.77, 'square', 0.15, 0.11), 60);
  }

  playMeteorHit() {
    this.playTone(150, 'sawtooth', 0.32, 0.18, 38);
  }

  playLevelUp() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 'triangle', 0.16, 0.14), idx * 85);
    });
  }

  playVictory() {
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    fanfare.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 'square', 0.18, 0.12), idx * 115);
    });
  }

  playGameOver() {
    const sad = [392.0, 349.23, 311.13, 261.63];
    sad.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 'sawtooth', 0.25, 0.12), idx * 175);
    });
  }

  startMusic() {
    if (this.muted || this.bgmTimer) return;
    this.init();
    this.bgmTimer = setInterval(() => {
      if (this.muted || !gameState.running || gameState.paused) return;
      const freq = this.melody[this.step % this.melody.length];
      this.playTone(freq, 'triangle', 0.2, 0.032);
      this.step++;
    }, 340);
  }

  stopMusic() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

const sound = new SoundEngine();

// --- 2. SPRITES PIXEL-ART EN CANVAS (NAVE HORIZONTAL APUNTANDO A LA DERECHA) ---
// Matriz 11x11 orientada horizontalmente hacia la derecha
const SHIP_HORIZONTAL_SPRITE = [
  '00110000000',
  '00011000000',
  '00011110000',
  '50113311100',
  '01143222110',
  '01112222211',
  '01143222110',
  '50113311100',
  '00011110000',
  '00011000000',
  '00110000000'
];
const SHIP_PALETTE = {
  '1': '#e2e8f0', // Fuselaje plateado brillante
  '2': '#38bdf8', // Cabina neón cian
  '3': '#94a3b8', // Sombra metálica
  '4': '#f43f5e', // Detalles rojos en turbinas
  '5': '#64748b'  // Toberas traseras
};

// Estrella dorada pixel-art 9x9
const STAR_SPRITE = [
  '000010000',
  '000121000',
  '111121111',
  '012222210',
  '001232100',
  '012222210',
  '012101210',
  '110000011',
  '000000000'
];
const STAR_PALETTE = {
  '1': '#d97706',
  '2': '#facc15',
  '3': '#fef9c3'
};

// Meteorito rocoso pixel-art 10x10
const METEOR_SPRITE = [
  '0001111000',
  '0112222110',
  '1223222221',
  '1233223221',
  '1222223321',
  '1223222221',
  '1232223221',
  '0122222110',
  '0011221100',
  '0000110000'
];
const METEOR_PALETTE = {
  '1': '#4c1d95',
  '2': '#7c3aed',
  '3': '#2e1065'
};

function drawPixelMatrix(ctx, matrix, palette, x, y, width, height) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const pxW = width / cols;
  const pxH = height / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const key = matrix[r][c];
      if (key !== '0' && palette[key]) {
        ctx.fillStyle = palette[key];
        ctx.fillRect(
          Math.floor(x + c * pxW),
          Math.floor(y + r * pxH),
          Math.ceil(pxW),
          Math.ceil(pxH)
        );
      }
    }
  }
}

function drawHorizontalSpaceship(ctx, x, y, w, h, animTime, invulnerable) {
  if (invulnerable && Math.floor(animTime * 16) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }

  // Llamas horizontales saliendo hacia la izquierda desde los propulsores
  const flameLen = (Math.floor(animTime * 22) % 2 === 0) ? w * 0.32 : w * 0.18;
  ctx.fillStyle = '#f97316';
  ctx.fillRect(x - flameLen + w * 0.1, y + h * 0.27, flameLen, h * 0.13);
  ctx.fillRect(x - flameLen + w * 0.1, y + h * 0.60, flameLen, h * 0.13);

  ctx.fillStyle = '#facc15';
  ctx.fillRect(x - flameLen * 0.65 + w * 0.1, y + h * 0.30, flameLen * 0.65, h * 0.07);
  ctx.fillRect(x - flameLen * 0.65 + w * 0.1, y + h * 0.63, flameLen * 0.65, h * 0.07);

  // Cuerpo pixel-art de la nave
  drawPixelMatrix(ctx, SHIP_HORIZONTAL_SPRITE, SHIP_PALETTE, x, y, w, h);

  // Escudo deflector temporal tras recibir un impacto
  if (invulnerable) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, w * 0.62, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.globalAlpha = 1.0;
}

// --- 3. ANIMACIÓN DE VISTA PREVIA EN PANTALLA DE INICIO ---
const introCanvas = document.getElementById('intro-canvas');
const introCtx = introCanvas.getContext('2d');
const introStars = Array.from({ length: 42 }, () => ({
  x: Math.random(),
  y: Math.random(),
  size: Math.random() > 0.7 ? 3 : 2,
  speed: 0.15 + Math.random() * 0.25
}));

function renderIntroPreview(timeSec) {
  if (document.getElementById('screen-start').classList.contains('active')) {
    const rect = introCanvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      if (introCanvas.width !== Math.floor(rect.width) || introCanvas.height !== Math.floor(rect.height)) {
        introCanvas.width = Math.floor(rect.width);
        introCanvas.height = Math.floor(rect.height);
      }
      const w = introCanvas.width;
      const h = introCanvas.height;

      introCtx.fillStyle = '#050312';
      introCtx.fillRect(0, 0, w, h);

      // Planeta decorativo al fondo
      introCtx.fillStyle = '#312e81';
      introCtx.beginPath();
      introCtx.arc(w * 0.82, h * 0.28, 28, 0, Math.PI * 2);
      introCtx.fill();
      introCtx.strokeStyle = '#6366f1';
      introCtx.lineWidth = 3;
      introCtx.beginPath();
      introCtx.ellipse(w * 0.82, h * 0.28, 46, 11, -0.25, 0, Math.PI * 2);
      introCtx.stroke();

      // Estrellas parallax de derecha a izquierda
      introStars.forEach(s => {
        s.x -= s.speed * 0.016;
        if (s.x < 0) s.x = 1;
        introCtx.fillStyle = s.size === 3 ? '#facc15' : '#ffffff';
        introCtx.fillRect(s.x * w, s.y * h, s.size, s.size);
      });

      // Nave a la izquierda flotando verticalmente y fila de estrellas doradas
      const shipY = h * 0.36 + Math.sin(timeSec * 3.5) * 14;
      drawHorizontalSpaceship(introCtx, w * 0.14, shipY, 54, 54, timeSec, false);

      for (let i = 0; i < 4; i++) {
        const sx = w * (0.44 + i * 0.11);
        const sy = h * 0.42 + Math.sin(timeSec * 4 + i) * 8;
        drawPixelMatrix(introCtx, STAR_SPRITE, STAR_PALETTE, sx, sy, 28, 28);
      }
    }
  }
}

// --- 4. MOTOR PRINCIPAL DEL JUEGO HORIZONTAL (16:9 WIDESCREEN) ---
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// Resolución lógica panorámica 16:9 (960 x 540)
const LOGICAL_W = 960;
const LOGICAL_H = 540;
canvas.width = LOGICAL_W;
canvas.height = LOGICAL_H;

const gameState = {
  running: false,
  paused: false,
  score: 0,
  starsCollected: 0,
  lives: 3,
  level: 1,
  elapsedTime: 0,
  spawnTimer: 0,
  shakeTimer: 0,
  invulnerableTimer: 0,
  entities: [],
  particles: [],
  floatingTexts: [],
  // Tres capas de parallax horizontal
  bgStars: Array.from({ length: 75 }, (_, idx) => {
    const layer = idx % 3; // 0: lejano lento, 1: medio, 2: cercano rápido
    return {
      x: Math.random() * LOGICAL_W,
      y: Math.random() * LOGICAL_H,
      size: layer === 2 ? 3 : 2,
      speed: layer === 0 ? 45 : layer === 1 ? 105 : 190,
      color: layer === 2 ? '#93c5fd' : layer === 1 ? '#e2e8f0' : '#64748b'
    };
  })
};

const player = {
  x: 76,
  y: LOGICAL_H / 2 - 26,
  w: 54,
  h: 54,
  speed: 370 // píxeles por segundo
};

const keys = {
  up: false,
  down: false,
  left: false,
  right: false
};

// Referencias DOM
const screenStart = document.getElementById('screen-start');
const screenGame = document.getElementById('screen-game');
const screenResults = document.getElementById('screen-results');
const hudScore = document.getElementById('hud-score');
const hudLevel = document.getElementById('hud-level');
const hudHearts = document.getElementById('hud-hearts');
const levelUpBanner = document.getElementById('level-up-banner');
const pauseBanner = document.getElementById('pause-banner');
const btnPause = document.getElementById('btn-pause');

function showScreen(screenEl) {
  [screenStart, screenGame, screenResults].forEach(s => s.classList.remove('active'));
  screenEl.classList.add('active');
}

function updateHUD() {
  hudScore.textContent = `${gameState.score} / 200`;
  hudLevel.textContent = gameState.level;

  hudHearts.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const active = i < gameState.lives;
    const heart = document.createElement('span');
    heart.innerHTML = `
      <svg width="24" height="22" viewBox="0 0 9 8" style="display:block; shape-rendering:crispEdges;">
        <path d="M1 0h2v1h1v1h1V1h1V0h2v1h1v3H8v1H7v1H6v1H5v1H4V7H3V6H2V5H1V4H0V1h1V0z"
              fill="${active ? '#f43f5e' : '#334155'}" />
        ${active ? '<rect x="1" y="1" width="1" height="1" fill="#fda4af"/>' : ''}
      </svg>
    `;
    hudHearts.appendChild(heart);
  }
}

function triggerLevel2Banner() {
  levelUpBanner.classList.add('show');
  setTimeout(() => {
    levelUpBanner.classList.remove('show');
  }, 2400);
}

function togglePause() {
  if (!gameState.running) return;
  gameState.paused = !gameState.paused;
  if (gameState.paused) {
    pauseBanner.classList.add('show');
    btnPause.innerHTML = '▶️ Reanudar';
    sound.stopMusic();
  } else {
    pauseBanner.classList.remove('show');
    btnPause.innerHTML = '⏸️ Pausa';
    sound.startMusic();
  }
}

function spawnParticles(x, y, color, count = 14) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = 70 + Math.random() * 190;
    gameState.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 3 + Math.random() * 4,
      color,
      life: 0.4 + Math.random() * 0.25,
      maxLife: 0.65
    });
  }
}

function spawnFloatingText(x, y, text, color) {
  gameState.floatingTexts.push({
    x,
    y,
    text,
    color,
    vy: -55,
    life: 0.85,
    maxLife: 0.85
  });
}

function spawnEntity() {
  const isStar = Math.random() < 0.56; // 56% estrellas doradas, 44% meteoritos
  const size = isStar ? 34 : 42;
  const baseSpeed = gameState.level === 1 ? 260 : 410;

  gameState.entities.push({
    type: isStar ? 'star' : 'meteor',
    x: LOGICAL_W + 20,
    y: 18 + Math.random() * (LOGICAL_H - size - 36),
    w: size,
    h: size,
    vx: -(baseSpeed + Math.random() * 110),
    // En Nivel 2 algunos meteoritos tienen ligero movimiento ondulatorio vertical
    vy: !isStar && gameState.level === 2 ? (Math.random() - 0.5) * 110 : 0
  });
}

function checkCollision(a, b) {
  const pad = 6;
  return (
    a.x + pad < b.x + b.w - pad &&
    a.x + a.w - pad > b.x + pad &&
    a.y + pad < b.y + b.h - pad &&
    a.y + a.h - pad > b.y + pad
  );
}

function startGame() {
  sound.init();
  gameState.running = true;
  gameState.paused = false;
  gameState.score = 0;
  gameState.starsCollected = 0;
  gameState.lives = 3;
  gameState.level = 1;
  gameState.elapsedTime = 0;
  gameState.spawnTimer = 0;
  gameState.shakeTimer = 0;
  gameState.invulnerableTimer = 0;
  gameState.entities = [];
  gameState.particles = [];
  gameState.floatingTexts = [];

  // Posicionar nave a la izquierda centrada verticalmente
  player.x = 76;
  player.y = LOGICAL_H / 2 - player.h / 2;

  levelUpBanner.classList.remove('show');
  pauseBanner.classList.remove('show');
  btnPause.innerHTML = '⏸️ Pausa';

  updateHUD();
  showScreen(screenGame);
  sound.startMusic();
}

function endGame(isVictory) {
  gameState.running = false;
  gameState.paused = false;
  sound.stopMusic();

  const heading = document.getElementById('result-heading');
  const subtitle = document.getElementById('result-subtitle');
  const finalScore = document.getElementById('final-score');
  const finalStarsCount = document.getElementById('final-stars-count');
  const finalLevel = document.getElementById('final-level');
  const starSlots = document.querySelectorAll('#stars-rating .star-slot');

  if (isVictory) {
    sound.playVictory();
    heading.textContent = '¡VICTORIA!';
    heading.className = 'result-title pixel-font win';
    subtitle.textContent = '¡Excelente piloto! Alcanzaste los 200 puntos y completaste la misión.';
  } else {
    sound.playGameOver();
    heading.textContent = 'GAME OVER';
    heading.className = 'result-title pixel-font lose';
    subtitle.textContent = 'Los meteoritos destruyeron tu nave. ¡Inténtalo de nuevo!';
  }

  finalScore.textContent = `${gameState.score} PTS`;
  finalStarsCount.textContent = `${gameState.starsCollected}`;
  finalLevel.textContent = `NIVEL ${gameState.level}`;

  let earned = 0;
  if (gameState.score >= 200 && gameState.lives === 3) earned = 3;
  else if (gameState.score >= 200) earned = 2;
  else if (gameState.score >= 100) earned = 1;

  starSlots.forEach((slot, idx) => {
    slot.classList.remove('earned');
    if (idx < earned) {
      setTimeout(() => slot.classList.add('earned'), 220 * (idx + 1));
    }
  });

  showScreen(screenResults);
}

function updateGame(dt) {
  if (!gameState.running || gameState.paused) return;

  gameState.elapsedTime += dt;
  if (gameState.shakeTimer > 0) gameState.shakeTimer = Math.max(0, gameState.shakeTimer - dt);
  if (gameState.invulnerableTimer > 0) gameState.invulnerableTimer = Math.max(0, gameState.invulnerableTimer - dt);

  // Movimiento fluido de la nave en todas direcciones (prioridad vertical + horizontal en mitad izquierda)
  let moveX = 0;
  let moveY = 0;
  if (keys.up) moveY -= 1;
  if (keys.down) moveY += 1;
  if (keys.left) moveX -= 1;
  if (keys.right) moveX += 1;

  // Normalizar movimiento diagonal para evitar velocidad extra
  if (moveX !== 0 && moveY !== 0) {
    const inv = 1 / Math.SQRT2;
    moveX *= inv;
    moveY *= inv;
  }

  player.x += moveX * player.speed * dt;
  player.y += moveY * player.speed * dt;

  // Límites dentro del área de juego panorámica
  const maxPlayerX = LOGICAL_W * 0.65;
  if (player.x < 18) player.x = 18;
  if (player.x > maxPlayerX) player.x = maxPlayerX;
  if (player.y < 14) player.y = 14;
  if (player.y > LOGICAL_H - player.h - 14) player.y = LOGICAL_H - player.h - 14;

  // Parallax horizontal de estrellas (derecha -> izquierda)
  const levelSpeedFactor = gameState.level === 2 ? 1.75 : 1.0;
  gameState.bgStars.forEach(s => {
    s.x -= s.speed * levelSpeedFactor * dt;
    if (s.x < 0) {
      s.x = LOGICAL_W;
      s.y = Math.random() * LOGICAL_H;
    }
  });

  // Generación periódica de estrellas y meteoritos
  const spawnInterval = gameState.level === 1 ? 0.58 : 0.38;
  gameState.spawnTimer += dt;
  if (gameState.spawnTimer >= spawnInterval) {
    gameState.spawnTimer = 0;
    spawnEntity();
  }

  // Actualizar entidades y detectar colisiones
  for (let i = gameState.entities.length - 1; i >= 0; i--) {
    const ent = gameState.entities[i];
    ent.x += ent.vx * dt;
    ent.y += ent.vy * dt;

    if (ent.y <= 10 || ent.y >= LOGICAL_H - ent.h - 10) {
      ent.vy *= -1;
    }

    if (checkCollision(player, ent)) {
      if (ent.type === 'star') {
        gameState.score += 10;
        gameState.starsCollected += 1;
        sound.playStarCollect();
        spawnParticles(ent.x + ent.w / 2, ent.y + ent.h / 2, '#facc15', 12);
        spawnFloatingText(ent.x, ent.y, '+10', '#facc15');
        gameState.entities.splice(i, 1);

        // Al llegar a 100 puntos sube al Nivel 2
        if (gameState.score >= 100 && gameState.level === 1) {
          gameState.level = 2;
          sound.playLevelUp();
          triggerLevel2Banner();
        }

        updateHUD();

        // Al llegar a 200 puntos gana la partida
        if (gameState.score >= 200) {
          endGame(true);
          return;
        }
        continue;
      } else {
        // Colisión con meteorito
        gameState.entities.splice(i, 1);
        if (gameState.invulnerableTimer <= 0) {
          gameState.lives -= 1;
          gameState.shakeTimer = 0.28;
          gameState.invulnerableTimer = 1.35;
          sound.playMeteorHit();
          spawnParticles(player.x + player.w / 2, player.y + player.h / 2, '#f43f5e', 18);
          spawnFloatingText(player.x + 10, player.y - 6, '-1 VIDA', '#f43f5e');
          updateHUD();

          if (gameState.lives <= 0) {
            endGame(false);
            return;
          }
        }
        continue;
      }
    }

    // Eliminar entidades que salen por el borde izquierdo
    if (ent.x + ent.w < -20) {
      gameState.entities.splice(i, 1);
    }
  }

  // Actualizar partículas
  for (let i = gameState.particles.length - 1; i >= 0; i--) {
    const p = gameState.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) {
      gameState.particles.splice(i, 1);
    }
  }

  // Actualizar textos flotantes (+10 / -1 VIDA)
  for (let i = gameState.floatingTexts.length - 1; i >= 0; i--) {
    const ft = gameState.floatingTexts[i];
    ft.y += ft.vy * dt;
    ft.life -= dt;
    if (ft.life <= 0) {
      gameState.floatingTexts.splice(i, 1);
    }
  }
}

function renderGame() {
  ctx.save();

  // Sacudida de cámara al recibir impacto
  if (gameState.shakeTimer > 0) {
    const dx = (Math.random() - 0.5) * 10;
    const dy = (Math.random() - 0.5) * 10;
    ctx.translate(dx, dy);
  }

  // Fondo espacial panorámico (cambia sutilmente en Nivel 2)
  ctx.fillStyle = gameState.level === 2 ? '#0b0524' : '#04030e';
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

  // Nebulosa sutil en el fondo
  const grad = ctx.createRadialGradient(LOGICAL_W * 0.72, LOGICAL_H * 0.45, 30, LOGICAL_W * 0.72, LOGICAL_H * 0.45, 320);
  grad.addColorStop(0, gameState.level === 2 ? 'rgba(244, 63, 94, 0.14)' : 'rgba(99, 102, 241, 0.12)');
  grad.addColorStop(1, 'transparent');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

  // Estrellas de fondo parallax
  gameState.bgStars.forEach(s => {
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x, s.y, s.size, s.size);
  });

  // Entidades (Estrellas y Meteoritos)
  gameState.entities.forEach(ent => {
    if (ent.type === 'star') {
      drawPixelMatrix(ctx, STAR_SPRITE, STAR_PALETTE, ent.x, ent.y, ent.w, ent.h);
    } else {
      drawPixelMatrix(ctx, METEOR_SPRITE, METEOR_PALETTE, ent.x, ent.y, ent.w, ent.h);
    }
  });

  // Nave espacial del jugador
  drawHorizontalSpaceship(
    ctx,
    player.x,
    player.y,
    player.w,
    player.h,
    gameState.elapsedTime,
    gameState.invulnerableTimer > 0
  );

  // Partículas de explosión y recolección
  gameState.particles.forEach(p => {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.size, p.size);
  });
  ctx.globalAlpha = 1.0;

  // Textos flotantes pixel-art
  ctx.font = 'bold 14px "Press Start 2P", monospace';
  gameState.floatingTexts.forEach(ft => {
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  });
  ctx.globalAlpha = 1.0;

  ctx.restore();
}

// Bucle principal a 60 FPS con deltaTime
let lastTimestamp = 0;
function mainLoop(timestamp) {
  if (!lastTimestamp) lastTimestamp = timestamp;
  const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05); // Limitar dt máximo
  lastTimestamp = timestamp;

  renderIntroPreview(timestamp / 1000);

  if (gameState.running) {
    updateGame(dt);
    renderGame();
  }

  requestAnimationFrame(mainLoop);
}

// --- 5. EVENTOS DE TECLADO Y BOTONES ---
window.addEventListener('keydown', (e) => {
  const key = e.key;
  const lower = key.toLowerCase();

  // Evitar desplazamiento de ventana con flechas o espacio
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(key)) {
    e.preventDefault();
  }

  // Iniciar o reiniciar rápidamente con Enter o Espacio desde Inicio/Resultados
  if ((key === 'Enter' || key === ' ') && !gameState.running) {
    if (screenStart.classList.contains('active') || screenResults.classList.contains('active')) {
      startGame();
      return;
    }
  }

  // Pausar / Reanudar con tecla P
  if (lower === 'p' && gameState.running) {
    togglePause();
    return;
  }

  if (key === 'ArrowUp' || lower === 'w') keys.up = true;
  if (key === 'ArrowDown' || lower === 's') keys.down = true;
  if (key === 'ArrowLeft' || lower === 'a') keys.left = true;
  if (key === 'ArrowRight' || lower === 'd') keys.right = true;
});

window.addEventListener('keyup', (e) => {
  const key = e.key;
  const lower = key.toLowerCase();

  if (key === 'ArrowUp' || lower === 'w') keys.up = false;
  if (key === 'ArrowDown' || lower === 's') keys.down = false;
  if (key === 'ArrowLeft' || lower === 'a') keys.left = false;
  if (key === 'ArrowRight' || lower === 'd') keys.right = false;
});

// Liberar teclas si la ventana pierde el foco
window.addEventListener('blur', () => {
  keys.up = keys.down = keys.left = keys.right = false;
});

// Botones de interfaz
document.getElementById('btn-play').addEventListener('click', startGame);
document.getElementById('btn-restart').addEventListener('click', startGame);
btnPause.addEventListener('click', togglePause);

const btnSound = document.getElementById('btn-toggle-sound');
btnSound.addEventListener('click', () => {
  const isMuted = sound.toggleMute();
  btnSound.innerHTML = isMuted ? '🔇 Silencio' : '🔊 Sonido';
});

window.onload = () => {
  requestAnimationFrame(mainLoop);
};
```[cite: 1]