/* ================= CANVAS ================= */
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

/* ================= UI ================= */
const scoreEl = document.getElementById("score");
const coinEl = document.getElementById("coins");
const maxCoinEl = document.getElementById("maxCoins");
const highScoreEl = document.getElementById("highScore");
const startBtn = document.getElementById("startBtn");
const menu = document.getElementById("ui");

/* ================= THEME TOGGLE ================= */
const themeToggle = document.getElementById("themeToggle");

if (localStorage.getItem("theme") === "dark") {
  document.body.classList.add("dark");
  themeToggle.checked = true;
} else {
  document.body.classList.add("light");
}

themeToggle.addEventListener("change", () => {
  document.body.classList.toggle("dark", themeToggle.checked);
  document.body.classList.toggle("light", !themeToggle.checked);
  localStorage.setItem("theme", themeToggle.checked ? "dark" : "light");
});

/* ================= SOUNDS ================= */
const bgMusic = document.getElementById("bgMusic");
const jumpSound = document.getElementById("jumpSound");
const crashSound = document.getElementById("crashSound");

/* ================= GAME STATE ================= */
let gameRunning = false;
let score = 0;
let coinsCollected = 0;
let speed = 5;

let highScore = localStorage.getItem("highScore") || 0;
let maxCoins = localStorage.getItem("maxCoins") || 0;

highScoreEl.textContent = highScore;
maxCoinEl.textContent = maxCoins;

/* ================= LANES ================= */
const lanes = [120, 180, 240];
let currentLane = 1;

/* ================= PLAYER ================= */
const groundY = 460;
const player = {
  y: groundY,
  height: 60,
  velocity: 0,
  jumping: false,
  sliding: false,
  legPhase: 0,
  magnet: false,
  magnetTimer: 0
};

/* ================= POLICE ================= */
let policeDistance = 130;

/* ================= OBJECTS ================= */
let obstacles = [];
let coins = [];
let trafficLights = [];
let spawnTimer = 0;

/* ================= CONTROLS ================= */
document.addEventListener("keydown", e => {
  if (!gameRunning) return;
  if (e.key === "ArrowLeft" && currentLane > 0) currentLane--;
  if (e.key === "ArrowRight" && currentLane < 2) currentLane++;
  if (e.key === "ArrowUp") jump();
  if (e.key === "ArrowDown") slide();
});

/* ================= START ================= */
startBtn.onclick = () => {
  resetGame();
  menu.style.display = "none";
  bgMusic.currentTime = 0;
  bgMusic.play();
  gameRunning = true;
  requestAnimationFrame(gameLoop);
};

/* ================= RESET ================= */
function resetGame() {
  score = 0;
  coinsCollected = 0;
  speed = 5;
  obstacles = [];
  coins = [];
  trafficLights = [];
  policeDistance = 130;
  currentLane = 1;

  player.y = groundY;
  player.jumping = false;
  player.sliding = false;
  player.magnet = false;

  scoreEl.textContent = score;
  coinEl.textContent = coinsCollected;
}

/* ================= LOOP ================= */
function gameLoop() {
  if (!gameRunning) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawRoad();
  updatePlayer();
  drawPlayer();
  handleTrafficLights();
  handleObstacles();
  handleCoins();
  drawPolice();
  checkCollision();

  speed += 0.0006;
  score++;
  scoreEl.textContent = score;

  requestAnimationFrame(gameLoop);
}

/* ================= ROAD ================= */
function drawRoad() {
  ctx.fillStyle = "#333";
  ctx.fillRect(100, 0, 200, canvas.height);
}

/* ================= PLAYER ================= */
function updatePlayer() {
  if (player.jumping) {
    player.y += player.velocity;
    player.velocity += 0.8;
    if (player.y >= groundY) {
      player.y = groundY;
      player.jumping = false;
    }
  }

  if (player.magnet) {
    player.magnetTimer--;
    if (player.magnetTimer <= 0) player.magnet = false;
  }

  player.legPhase += 0.3;
}

function drawPlayer() {
  const x = lanes[currentLane];
  const swing = Math.sin(player.legPhase) * 6;

  ctx.fillStyle = "#ffcc99";
  ctx.beginPath();
  ctx.arc(x + 15, player.y - 10, 10, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#00ffcc";
  ctx.fillRect(x, player.y, 30, player.height - 20);

  ctx.fillStyle = "#222";
  ctx.fillRect(x + 5, player.y + 40, 8, 20 + swing);
  ctx.fillRect(x + 17, player.y + 40, 8, 20 - swing);

  if (player.magnet) {
    ctx.strokeStyle = "gold";
    ctx.beginPath();
    ctx.arc(x + 15, player.y + 20, 40, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/* ================= ACTIONS ================= */
function jump() {
  if (!player.jumping && !player.sliding) {
    player.jumping = true;
    player.velocity = -16;
    jumpSound.currentTime = 0;
    jumpSound.play();
  }
}

function slide() {
  if (player.sliding || player.jumping) return;
  player.sliding = true;
  player.height = 40;
  setTimeout(() => {
    player.height = 60;
    player.sliding = false;
  }, 500);
}

/* ================= TRAFFIC LIGHTS ================= */
function handleTrafficLights() {
  if (Math.random() < 0.002) {
    trafficLights.push({
      lane: Math.floor(Math.random() * 3),
      y: -50,
      state: ["green", "yellow", "red"][Math.floor(Math.random() * 3)]
    });
  }

  trafficLights.forEach(t => {
    t.y += speed;
    ctx.fillStyle = t.state;
    ctx.beginPath();
    ctx.arc(lanes[t.lane], t.y, 10, 0, Math.PI * 2);
    ctx.fill();

    if (t.y > groundY && t.state === "red" && t.lane === currentLane) {
      endGame();
    }
  });

  trafficLights = trafficLights.filter(t => t.y < canvas.height);
}

/* ================= OBSTACLES ================= */
function handleObstacles() {
  spawnTimer++;

  if (spawnTimer > 90) {
    spawnTimer = 0;
    const isCar = Math.random() < 0.6;
    obstacles.push({
      lane: Math.floor(Math.random() * 3),
      y: -100,
      height: isCar ? 35 : 80,
      type: isCar ? "car" : "truck"
    });
  }

  obstacles.forEach(o => {
    o.y += speed;
    ctx.fillStyle = o.type === "car" ? "#00aaff" : "#ff3333";
    ctx.fillRect(lanes[o.lane] - 25, o.y, 50, o.height);
  });

  obstacles = obstacles.filter(o => o.y < canvas.height);
}

/* ================= COINS + MAGNET ================= */
function handleCoins() {
  if (Math.random() < 0.025) {
    coins.push({
      lane: Math.floor(Math.random() * 3),
      y: -20,
      magnet: Math.random() < 0.1
    });
  }

  coins.forEach(c => {
    c.y += speed;

    ctx.fillStyle = c.magnet ? "purple" : "gold";
    ctx.beginPath();
    ctx.arc(lanes[c.lane], c.y, 8, 0, Math.PI * 2);
    ctx.fill();

    if (c.lane === currentLane && Math.abs(c.y - player.y) < 25) {
      if (c.magnet) {
        player.magnet = true;
        player.magnetTimer = 300;
      }
      coinsCollected++;
      coinEl.textContent = coinsCollected;
      c.y = canvas.height + 50;
    }
  });

  coins = coins.filter(c => c.y < canvas.height);
}

/* ================= POLICE ================= */
function drawPolice() {
  policeDistance -= speed * 0.01;
  ctx.fillStyle = "blue";
  ctx.fillRect(lanes[currentLane] - 20, groundY + policeDistance, 40, 30);
  if (policeDistance < 20) endGame();
}

/* ================= COLLISION ================= */
function checkCollision() {
  obstacles.forEach(o => {
    if (o.lane !== currentLane) return;

    const hit =
      player.y + player.height > o.y &&
      player.y < o.y + o.height;

    if (!hit) return;
    if (o.type === "car" && player.jumping) return;
    if (o.type === "truck" && player.sliding) return;

    endGame();
  });
}

/* ================= GAME OVER ================= */
function endGame() {
  gameRunning = false;
  bgMusic.pause();
  crashSound.play();

  if (score > highScore) {
    highScore = score;
    localStorage.setItem("highScore", highScore);
    highScoreEl.textContent = highScore;
  }

  if (coinsCollected > maxCoins) {
    maxCoins = coinsCollected;
    localStorage.setItem("maxCoins", maxCoins);
    maxCoinEl.textContent = maxCoins;
  }

  setTimeout(() => {
    menu.style.display = "flex";
  }, 300);
}
