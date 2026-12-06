const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const overlay = document.getElementById('overlay');
const overlayMsg = document.getElementById('overlay-msg');
const btnStart = document.getElementById('btn-start');

const W = canvas.width;
const H = canvas.height;
const LANES = 3;
const LANE_W = W / LANES;

let car, obstacles, score, speed, roadOffset, running, spawnTimer, keys;
let best = 0;

try { best = Number(localStorage.getItem('carrinho-best')) || 0; } catch (e) {}
bestEl.textContent = best;

/* Placar de tentativas */
const attemptsListEl = document.getElementById('attempts-list');
const attemptsCountEl = document.getElementById('attempts-count');
const attemptsEmptyEl = document.getElementById('attempts-empty');
const btnClear = document.getElementById('btn-clear');

let attempts = [];
try { attempts = JSON.parse(localStorage.getItem('carrinho-attempts')) || []; } catch (e) {}

function saveAttempts() {
  try { localStorage.setItem('carrinho-attempts', JSON.stringify(attempts)); } catch (e) {}
}

function renderAttempts() {
  attemptsListEl.innerHTML = '';
  attemptsCountEl.textContent = attempts.length;
  attemptsEmptyEl.classList.toggle('hidden', attempts.length > 0);

  const max = attempts.length ? Math.max(...attempts) : 0;

  // mais recentes primeiro
  for (let i = attempts.length - 1; i >= 0; i--) {
    const li = document.createElement('li');
    if (attempts[i] === max && max > 0) li.classList.add('best');
    li.innerHTML = '<span>#' + (i + 1) + '</span><span>' + attempts[i] + ' pts</span>';
    attemptsListEl.appendChild(li);
  }
}

btnClear.addEventListener('click', () => {
  attempts = [];
  saveAttempts();
  renderAttempts();
});

renderAttempts();

function reset() {
  car = { x: W / 2 - 20, y: H - 110, w: 40, h: 70 };
  obstacles = [];
  score = 0;
  speed = 4;
  roadOffset = 0;
  spawnTimer = 0;
  keys = { left: false, right: false };
  scoreEl.textContent = 0;
}

function spawnObstacle() {
  const lane = Math.floor(Math.random() * LANES);
  const w = 40;
  obstacles.push({
    x: lane * LANE_W + (LANE_W - w) / 2,
    y: -80,
    w,
    h: 70,
    color: ['#e63946', '#4cc9f0', '#80ed99'][Math.floor(Math.random() * 3)]
  });
}

function drawCar(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#dff6ff';
  ctx.fillRect(x + 5, y + 14, w - 10, 16);
  ctx.fillStyle = '#111';
  ctx.fillRect(x - 4, y + 8, 5, 16);
  ctx.fillRect(x + w - 1, y + 8, 5, 16);
  ctx.fillRect(x - 4, y + h - 24, 5, 16);
  ctx.fillRect(x + w - 1, y + h - 24, 5, 16);
}

function drawRoad() {
  ctx.fillStyle = '#3a3f4b';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff';
  for (let i = 1; i < LANES; i++) {
    for (let y = -40 + roadOffset; y < H; y += 80) {
      ctx.fillRect(i * LANE_W - 2, y, 4, 40);
    }
  }
}

function hit(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function update() {
  if (keys.left) car.x -= 6;
  if (keys.right) car.x += 6;
  car.x = Math.max(8, Math.min(W - car.w - 8, car.x));

  roadOffset = (roadOffset + speed) % 80;

  spawnTimer++;
  if (spawnTimer > Math.max(25, 70 - score / 40)) {
    spawnObstacle();
    spawnTimer = 0;
  }

  for (const o of obstacles) o.y += speed;

  for (const o of obstacles) {
    if (hit(car, o)) return gameOver();
  }

  const before = obstacles.length;
  obstacles = obstacles.filter(o => o.y < H + 10);
  score += (before - obstacles.length) * 10;

  speed = 4 + score / 150;
  scoreEl.textContent = score;
}

function render() {
  drawRoad();
  obstacles.forEach(o => drawCar(o.x, o.y, o.w, o.h, o.color));
  drawCar(car.x, car.y, car.w, car.h, '#ffcc00');
}

function loop() {
  if (!running) return;
  update();
  if (!running) return;
  render();
  requestAnimationFrame(loop);
}

function startGame() {
  reset();
  running = true;
  overlay.classList.add('hidden');
  requestAnimationFrame(loop);
}

function gameOver() {
  running = false;
  attempts.push(score);
  saveAttempts();
  renderAttempts();
  if (score > best) {
    best = score;
    bestEl.textContent = best;
    try { localStorage.setItem('carrinho-best', best); } catch (e) {}
  }
  overlayMsg.textContent = 'Bateu! Pontos: ' + score;
  btnStart.textContent = 'Jogar de novo';
  overlay.classList.remove('hidden');
}

/* Controles */
window.addEventListener('keydown', e => {
  if (!keys) return;
  if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') keys.left = true;
  if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') keys.right = true;
});
window.addEventListener('keyup', e => {
  if (!keys) return;
  if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') keys.left = false;
  if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') keys.right = false;
});

function touchSide(e) {
  if (!keys) return;
  const rect = canvas.getBoundingClientRect();
  const x = e.touches[0].clientX - rect.left;
  keys.left = x < rect.width / 2;
  keys.right = !keys.left;
}
canvas.addEventListener('touchstart', touchSide);
canvas.addEventListener('touchmove', touchSide);
canvas.addEventListener('touchend', () => { if (keys) keys.left = keys.right = false; });

btnStart.addEventListener('click', startGame);

reset();
render();