const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d", { alpha: false });

const scoreEl = document.getElementById("scoreDisplay");
const bestEl = document.getElementById("bestDisplay");
const coinEl = document.getElementById("coinDisplay");
const speedBadgeEl = document.getElementById("speedBadge");
const nickInput = document.getElementById("nickInput");

const GROUND_Y = 332;

nickInput.value = localStorage.getItem("dck_runner_nick") || "";
let bestScore = Number(localStorage.getItem("dck_runner_best") || 0);
let coins = Number(localStorage.getItem("dck_runner_coins") || 0);

const HERO_SKINS = new Array(
  { id: "default", name: "Классический", price: 0, shirt: "#2563eb", shorts: "#facc15", hair: "#1e293b", sole: "#7dd3fc", mask: false, hat: null },
  { id: "phantom", name: "Ночной фантом", price: 150, shirt: "#09090b", shorts: "#09090b", hair: "#09090b", sole: "#ef4444", mask: true, hat: null },
  { id: "office", name: "Офисный планктон", price: 250, shirt: "#f8fafc", shorts: "#1e293b", hair: "#451a03", sole: "#94a3b8", mask: false, tie: "#dc2626" },
  { id: "banana", name: "Человек-банан", price: 400, shirt: "#facc15", shorts: "#eab308", hair: "#713f12", sole: "#fef08a", mask: false, hat: "banana" },
  { id: "knight", name: "Рыцарь в ведре", price: 650, shirt: "#94a3b8", shorts: "#475569", hair: "#64748b", sole: "#38bdf8", mask: false, hat: "bucket" },
  { id: "alien", name: "Пришелец с Марса", price: 950, shirt: "#16a34a", shorts: "#15803d", hair: "#4ade80", sole: "#a3e635", mask: false, hat: "alien" },
  { id: "cyber", name: "Кибер-панк 2099", price: 1400, shirt: "#7e22ce", shorts: "#0f172a", hair: "#ec4899", sole: "#22d3ee", mask: true, hat: "visor" }
);

const VAN_SKINS = new Array(
  { id: "default", name: "Чёрный фургон ДЦК", price: 0, body: "#09090b", stripe: null, style: "standard" },
  { id: "taxi", name: "Бешеное такси", price: 300, body: "#facc15", stripe: "#09090b", style: "taxi" },
  { id: "school", name: "Школьный автобус", price: 550, body: "#f59e0b", stripe: "#1e293b", style: "bus" },
  { id: "ambulance", name: "Скорая помощь", price: 850, body: "#f8fafc", stripe: "#ef4444", style: "medic" },
  { id: "icecream", name: "Ретро-мороженое", price: 1250, body: "#67e8f9", stripe: "#f472b6", style: "icecream" },
  { id: "pig", name: "Розовый свин-фургон", price: 2000, body: "#f9a8d4", stripe: "#db2777", style: "pig" }
);

const CRATES = new Array(
  { id: "common", name: "Обычный ящик", price: 180, color: "#3b82f6", weightPower: 1.35 },
  { id: "elite", name: "Элитный ящик", price: 480, color: "#a855f7", weightPower: 1.0 },
  { id: "legend", name: "Легендарный ящик", price: 950, color: "#f59e0b", weightPower: 0.72 }
);

let ownedHeroSkins = JSON.parse(localStorage.getItem("dck_owned_hero") || '["default"]');
let ownedVanSkins = JSON.parse(localStorage.getItem("dck_owned_van") || '["default"]');
let equippedHeroId = localStorage.getItem("dck_eq_hero") || "default";
let equippedVanId = localStorage.getItem("dck_eq_van") || "default";

function updateHud() {
  bestEl.textContent = `Рекорд: ${bestScore} м`;
  coinEl.textContent = `🪙 Монеты: ${coins}`;
}
updateHud();

function saveEconomy() {
  localStorage.setItem("dck_runner_coins", coins);
  localStorage.setItem("dck_owned_hero", JSON.stringify(ownedHeroSkins));
  localStorage.setItem("dck_owned_van", JSON.stringify(ownedVanSkins));
  localStorage.setItem("dck_eq_hero", equippedHeroId);
  localStorage.setItem("dck_eq_van", equippedVanId);
  updateHud();
}

const QUEST_POOL = new Array(
  { id: "slide_birds", title: "Проскользи под 4 птицами", target: 4, reward: 60 },
  { id: "run_clean", title: "Пробеги 350 м без ударов", target: 350, reward: 80 },
  { id: "collect_coins", title: "Собери 15 монет", target: 15, reward: 55 },
  { id: "jump_obs", title: "Перепрыгни 8 препятствий", target: 8, reward: 65 },
  { id: "use_bonus", title: "Подбери 2 бонуса на трассе", target: 2, reward: 70 },
  { id: "run_total", title: "Пробеги 600 м суммарно", target: 600, reward: 90 }
);

const THREE_HOURS_MS = 3 * 60 * 60 * 1000;

function loadQuests() {
  const now = Date.now();
  let saved = JSON.parse(localStorage.getItem("dck_quests_state") || "null");
  if (!saved || now - saved.createdAt >= THREE_HOURS_MS) {
    const shuffled = QUEST_POOL.slice().sort(() => Math.random() - 0.5).slice(0, 3);
    saved = {
      createdAt: now,
      items: shuffled.map((q) => ({ ...q, progress: 0, claimed: false }))
    };
    localStorage.setItem("dck_quests_state", JSON.stringify(saved));
  }
  return saved;
}

let questState = loadQuests();

function saveQuests() {
  localStorage.setItem("dck_quests_state", JSON.stringify(questState));
}

function addQuestProgress(questId, amount, isSet = false) {
  questState = loadQuests();
  let changed = false;
  questState.items.forEach((q) => {
    if (q.id === questId && !q.claimed) {
      q.progress = isSet ? Math.max(q.progress, amount) : q.progress + amount;
      if (q.progress >= q.target) {
        q.progress = q.target;
        q.claimed = true;
        coins += q.reward;
        saveEconomy();
      }
      changed = true;
    }
  });
  if (changed) saveQuests();
}

function formatQuestTimer() {
  const left = Math.max(0, THREE_HOURS_MS - (Date.now() - questState.createdAt));
  const h = Math.floor(left / 3600000);
  const m = Math.floor((left % 3600000) / 60000);
  const s = Math.floor((left % 60000) / 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

const nightSkyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
nightSkyGrad.addColorStop(0, "#060913");
nightSkyGrad.addColorStop(0.55, "#0f172a");
nightSkyGrad.addColorStop(1, "#1e293b");

const dawnSkyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
dawnSkyGrad.addColorStop(0, "#1e1b4b");
dawnSkyGrad.addColorStop(0.55, "#7c2d12");
dawnSkyGrad.addColorStop(1, "#f59e0b");

const beachSkyGrad = ctx.createLinearGradient(0, 0, 0, 260);
beachSkyGrad.addColorStop(0, "#0284c7");
beachSkyGrad.addColorStop(1, "#7dd3fc");

const sandGrad = ctx.createLinearGradient(0, 265, 0, canvas.height);
sandGrad.addColorStop(0, "#fde047");
sandGrad.addColorStop(1, "#eab308");

let gameState = "menu";
let menuScreen = "main";
let shopTab = "hero";
let shopSelectedIdx = 0;
let crateDropResult = null;

let distanceMeters = 0;
let cleanRunMeters = 0;
let lastCoinMilestone = 0;
let currentSpeedKmh = 26;
let frame = 0;

let roadOffset = 0;
let farBuildingOffset = 0;
let nearBuildingOffset = 0;
let lampOffset = 0;

let stunTimer = 0;
let boostTimer = 0;
let magnetTimer = 0;
let hasShield = false;

const NORMAL_VAN_X = 45;
const CLOSE_VAN_X = 185;

let doorSlide = 0;
let doorOpening = false;

let sceneTimer = 0;
let runnerStartSceneX = 0;
let runnerVisible = true;
let vanTurnScale = 1;
let vanFacingLeft = false;

let explosion = { x: 0, y: 0, active: false, smokeAlpha: 0 };
let activeSpeech = { text: "", x: 0, y: 0, timer: 0 };
let chaseShoutTimer = 140;

const runner = {
  x: 375,
  y: GROUND_Y,
  w: 22,
  h: 46,
  vy: 0,
  gravity: 0.78,
  jumpPower: -12.0,
  grounded: true,
  sliding: false,
  slideTimer: 0
};

const van = {
  x: NORMAL_VAN_X,
  y: GROUND_Y - 70,
  w: 152,
  h: 70
};

const agents = new Array(
  { x: 0, y: GROUND_Y, visible: false },
  { x: 0, y: GROUND_Y, visible: false }
);

let obstacles = new Array();
let birds = new Array();
let trackItems = new Array();
let rainDrops = Array.from({ length: 45 }, () => ({
  x: Math.random() * canvas.width,
  y: Math.random() * GROUND_Y,
  l: 10 + Math.random() * 10
}));

let nextSpawnTimer = 85;
let leaderboardScroll = 0;

const touchJumpBtn = { x: 24, y: 315, w: 120, h: 52 };
const touchSlideBtn = { x: 656, y: 315, w: 120, h: 52 };

function getLeaderboard() {
  const list = JSON.parse(localStorage.getItem("dck_leaderboard_top50") || "[]");
  list.sort((a, b) => b.meters - a.meters);
  return list.slice(0, 50);
}

function saveScore(meters) {
  const cleanMeters = Math.floor(meters);
  if (cleanMeters <= 0) return;
  const nick = nickInput.value.trim() || "Бегун";
  localStorage.setItem("dck_runner_nick", nick);

  const list = getLeaderboard();
  list.push({ name: nick, meters: cleanMeters });
  list.sort((a, b) => b.meters - a.meters);
  localStorage.setItem("dck_leaderboard_top50", JSON.stringify(list.slice(0, 50)));
}

function openBeachMenu() {
  gameState = "menu";
  menuScreen = "main";
  leaderboardScroll = 0;
  if (typeof updateDroneHum === "function") updateDroneHum(0, false);
  nickInput.classList.remove("hidden");
}

function showMiniGameOver() {
  saveScore(distanceMeters);
  gameState = "gameover_modal";
  if (typeof updateDroneHum === "function") updateDroneHum(0, false);
}

function startGame() {
  if (typeof ensureAudio === "function") ensureAudio();
  if (typeof setupDroneAudio === "function") setupDroneAudio();
  const nick = nickInput.value.trim() || "Бегун";
  localStorage.setItem("dck_runner_nick", nick);
  nickInput.classList.add("hidden");

  gameState = "playing";
  distanceMeters = 0;
  cleanRunMeters = 0;
  lastCoinMilestone = 0;
  currentSpeedKmh = 26;
  frame = 0;
  stunTimer = 0;
  boostTimer = 0;
  magnetTimer = 0;
  hasShield = false;

  obstacles = new Array();
  birds = new Array();
  trackItems = new Array();
  nextSpawnTimer = 80;

  runner.x = 375;
  runner.y = GROUND_Y;
  runner.vy = 0;
  runner.grounded = true;
  runner.sliding = false;
  runner.slideTimer = 0;
  runnerVisible = true;

  van.x = NORMAL_VAN_X;
  vanTurnScale = 1;
  vanFacingLeft = false;
  doorSlide = 0;
  doorOpening = false;
  explosion.active = false;
  agents[0].visible = false;
  agents[1].visible = false;
  activeSpeech.timer = 0;
  chaseShoutTimer = 115;
}

function doJump() {
  if (gameState !== "playing") return;
  if (runner.grounded) {
    runner.sliding = false;
    runner.slideTimer = 0;
    runner.vy = runner.jumpPower;
    runner.grounded = false;
  }
}

function doSlide() {
  if (gameState !== "playing") return;
