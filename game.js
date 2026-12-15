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

const HERO_SKINS = [
  { id: "default", name: "Классический", price: 0, shirt: "#2563eb", shorts: "#facc15", hair: "#1e293b", mask: false },
  { id: "phantom", name: "Ночной фантом", price: 150, shirt: "#09090b", shorts: "#09090b", hair: "#09090b", mask: true },
  { id: "office", name: "Офисный планктон", price: 250, shirt: "#f8fafc", shorts: "#1e293b", hair: "#451a03", mask: false },
  { id: "banana", name: "Человек-банан", price: 400, shirt: "#facc15", shorts: "#eab308", hair: "#713f12", mask: false },
  { id: "knight", name: "Рыцарь в ведре", price: 650, shirt: "#94a3b8", shorts: "#475569", hair: "#64748b", mask: false },
  { id: "alien", name: "Пришелец с Марса", price: 950, shirt: "#16a34a", shorts: "#15803d", hair: "#4ade80", mask: false },
  { id: "cyber", name: "Кибер-панк 2099", price: 1400, shirt: "#7e22ce", shorts: "#0f172a", hair: "#ec4899", mask: true },
  { id: "snow", name: "Ледяной страж", price: 1800, shirt: "#e0f2fe", shorts: "#0284c7", hair: "#7dd3fc", mask: false },
  { id: "fire", name: "Огненный бегун", price: 2200, shirt: "#dc2626", shorts: "#7f1d1d", hair: "#f97316", mask: false },
  { id: "ninja", name: "Тёмный ниндзя", price: 2600, shirt: "#111827", shorts: "#111827", hair: "#111827", mask: true },
  { id: "gold", name: "Золотой чемпион", price: 3500, shirt: "#f59e0b", shorts: "#92400e", hair: "#fde047", mask: false }
];

const VAN_SKINS = [
  { id: "default", name: "Чёрный фургон ТЦК", price: 0, body: "#09090b", stripe: null },
  { id: "taxi", name: "Бешеное такси", price: 300, body: "#facc15", stripe: "#09090b" },
  { id: "school", name: "Школьный автобус", price: 550, body: "#f59e0b", stripe: "#1e293b" },
  { id: "ambulance", name: "Скорая помощь", price: 850, body: "#f8fafc", stripe: "#ef4444" },
  { id: "icecream", name: "Ретро-мороженое", price: 1250, body: "#67e8f9", stripe: "#f472b6" },
  { id: "pig", name: "Розовый свин-фургон", price: 2000, body: "#f9a8d4", stripe: "#db2777" },
  { id: "police", name: "Полицейский фургон", price: 2600, body: "#1d4ed8", stripe: "#ef4444" },
  { id: "military", name: "Военный грузовик", price: 3200, body: "#3f6212", stripe: "#1a2e05" }
];

const CRATES = [
  { id: "common", name: "Обычный ящик", price: 180 },
  { id: "elite", name: "Элитный ящик", price: 480 },
  { id: "legend", name: "Легендарный ящик", price: 950 }
];

let ownedHero = JSON.parse(localStorage.getItem("dck_owned_hero") || '["default"]');
let ownedVan = JSON.parse(localStorage.getItem("dck_owned_van") || '["default"]');
let equippedHeroId = localStorage.getItem("dck_eq_hero") || "default";
let equippedVanId = localStorage.getItem("dck_eq_van") || "default";

function updateHud() {
  bestEl.textContent = `Рекорд: ${bestScore} м`;
  coinEl.textContent = `🪙 Монеты: ${coins}`;
}
updateHud();

function saveEconomy() {
  localStorage.setItem("dck_runner_coins", coins);
  localStorage.setItem("dck_owned_hero", JSON.stringify(ownedHero));
  localStorage.setItem("dck_owned_van", JSON.stringify(ownedVan));
  localStorage.setItem("dck_eq_hero", equippedHeroId);
  localStorage.setItem("dck_eq_van", equippedVanId);
  updateHud();
}

const QUEST_POOL = [
  { id: "slide_drones", title: "Проскользи под 4 дронами", target: 4, reward: 60 },
  { id: "run_clean", title: "Пробеги 350 м без ударов", target: 350, reward: 80 },
  { id: "collect_coins", title: "Собери 15 монет", target: 15, reward: 55 },
  { id: "jump_obs", title: "Перепрыгни 8 препятствий", target: 8, reward: 65 },
  { id: "use_bonus", title: "Подбери 2 бонуса", target: 2, reward: 70 },
  { id: "run_total", title: "Пробеги 600 м суммарно", target: 600, reward: 90 }
];

const THREE_HOURS = 3 * 60 * 60 * 1000;

function loadQuests() {
  const now = Date.now();
  let saved = JSON.parse(localStorage.getItem("dck_quests_state") || "null");
  if (!saved || now - saved.createdAt >= THREE_HOURS) {
    const shuffled = [...QUEST_POOL].sort(() => Math.random() - 0.5).slice(0, 3);
    saved = { createdAt: now, items: shuffled.map((q) => ({ ...q, progress: 0, claimed: false })) };
    localStorage.setItem("dck_quests_state", JSON.stringify(saved));
  }
  return saved;
}

let questState = loadQuests();

function saveQuests() {
  localStorage.setItem("dck_quests_state", JSON.stringify(questState));
}

function addQuestProgress(id, amount, isSet = false) {
  questState = loadQuests();
  let changed = false;
  questState.items.forEach((q) => {
    if (q.id === id && !q.claimed) {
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
  const left = Math.max(0, THREE_HOURS - (Date.now() - questState.createdAt));
  const h = Math.floor(left / 3600000);
  const m = Math.floor((left % 3600000) / 60000);
  const s = Math.floor((left % 60000) / 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

const nightSkyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
nightSkyGrad.addColorStop(0, "#060913");
nightSkyGrad.addColorStop(0.55, "#0f172a");
nightSkyGrad.addColorStop(1, "#1e293b");

let gameState = "menu";
let menuScreen = "main";
let shopTab = "hero";

let distanceMeters = 0;
let cleanRunMeters = 0;
let currentSpeedKmh = 26;
let frame = 0;
let roadOffset = 0;
let farBuildingOffset = 0;
let nearBuildingOffset = 0;
let stunTimer = 0;
let boostTimer = 0;
let hasShield = false;
let chaseShoutTimer = 140;
let spawnCooldown = 0;

const NORMAL_VAN_X = 45;
const CLOSE_VAN_X = 185;

const runner = {
  x: 375, y: GROUND_Y, w: 22, h: 46,
  vy: 0, gravity: 0.78, jumpPower: -12,
  grounded: true, sliding: false, slideTimer: 0
};

const van = { x: NORMAL_VAN_X, y: GROUND_Y - 70, w: 152, h: 70 };

let obstacles = [];
let drones = [];
let trackItems = [];
let rainDrops = Array.from({ length: 45 }, () => ({
  x: Math.random() * canvas.width,
  y: Math.random() * GROUND_Y,
  l: 10 + Math.random() * 10
}));

function getLeaderboard() {
  const list = JSON.parse(localStorage.getItem("dck_leaderboard_top50") || "[]");
  list.sort((a, b) => b.meters - a.meters);
  return list.slice(0, 50);
}

function saveScore(meters) {
  const m = Math.floor(meters);
  if (m <= 0) return;
  const nick = nickInput.value.trim() || "Бегун";
  localStorage.setItem("dck_runner_nick", nick);
  const list = getLeaderboard();
  list.push({ name: nick, meters: m });
  list.sort((a, b) => b.meters - a.meters);
  localStorage.setItem("dck_leaderboard_top50", JSON.stringify(list.slice(0, 50)));
}

function openMenu() {
  gameState = "menu";
  menuScreen = "main";
  updateDroneHum(0, false);
  nickInput.classList.remove("hidden");
}

function showGameOver() {
  saveScore(distanceMeters);
  gameState = "gameover_modal";
  updateDroneHum(0, false);
}

function startGame() {
  ensureAudio();
  setupDroneAudio();
  const nick = nickInput.value.trim() || "Бегун";
  localStorage.setItem("dck_runner_nick", nick);
  nickInput.classList.add("hidden");

  gameState = "playing";
  distanceMeters = 0;
  cleanRunMeters = 0;
  currentSpeedKmh = 26;
  frame = 0;
  stunTimer = 0;
  boostTimer = 0;
  hasShield = false;

  obstacles = [];
  drones = [];
  trackItems = [];
  spawnCooldown = 80;

  runner.x = 375;
  runner.y = GROUND_Y;
  runner.vy = 0;
  runner.grounded = true;
  runner.sliding = false;
  runner.slideTimer = 0;

  van.x = NORMAL_VAN_X;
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
  if (runner.grounded) {
    runner.vy = 0;
    runner.y = GROUND_Y;
    runner.sliding = true;
    runner.slideTimer = 38;
  } else {
    if (runner.vy < 0) runner.vy = 0;
    runner.vy += 12;
  }
}

canvas.addEventListener("mousedown", (e) => {
  if (gameState !== "playing") return;
  if (e.button === 0) doJump();
  else if (e.button === 2) doSlide();
});
canvas.addEventListener("contextmenu", (e) => e.preventDefault());
window.addEventListener("keydown", (e) => {
  if (gameState !== "playing") return;
  if (e.code === "Space" || e.code === "KeyW" || e.code === "ArrowUp") doJump();
  if (e.code === "KeyS" || e.code === "ArrowDown") doSlide();
});

function updatePlaying() {
  frame++;
  currentSpeedKmh = Math.min(72, 26 + distanceMeters * 0.03);

  const speedPx = 5 + currentSpeedKmh * 0.06;
  distanceMeters += speedPx * 0.04;
  cleanRunMeters += speedPx * 0.04;

  roadOffset = (roadOffset - speedPx) % 80;
  farBuildingOffset = (farBuildingOffset - speedPx * 0.25) % 220;
  nearBuildingOffset = (nearBuildingOffset - speedPx * 0.6) % 180;

  if (!runner.grounded) {
    runner.vy += runner.gravity;
    runner.y += runner.vy;
    if (runner.y >= GROUND_Y) {
      runner.y = GROUND_Y;
      runner.vy = 0;
      runner.grounded = true;
      runner.sliding = false;
    }
  }
  if (runner.sliding) {
    runner.slideTimer--;
    if (runner.slideTimer <= 0) runner.sliding = false;
  }

  if (stunTimer > 0) stunTimer--;
  if (boostTimer > 0) boostTimer--;

  const targetVanX = stunTimer > 0 ? CLOSE_VAN_X : NORMAL_VAN_X;
  van.x += (targetVanX - van.x) * 0.04;

  spawnCooldown--;
  if (spawnCooldown <= 0) {
    spawnCooldown = 55 + Math.floor(Math.random() * 50);
    const kind = Math.random();
    if (kind < 0.55) {
      obstacles.push({ x: canvas.width + 40, y: GROUND_Y - 34, w: 26, h: 34, hit: false });
    } else if (kind < 0.85) {
      drones.push({ x: canvas.width + 40, y: GROUND_Y - 105, w: 40, h: 20, hit: false, prop: 0 });
    } else {
      trackItems.push({ x: canvas.width + 40, y: GROUND_Y - 60, type: "coin", collected: false });
    }
  }

  if (frame % 140 === 0) trackItems.push({ x: canvas.width + 40, y: GROUND_Y - 70, type: "coin", collected: false });
  if (frame % 420 === 0) trackItems.push({ x: canvas.width + 40, y: GROUND_Y - 80, type: Math.random() < 0.5 ? "shield" : "boost", collected: false });

  obstacles.forEach((o) => (o.x -= speedPx));
  drones.forEach((d) => { d.x -= speedPx * 1.3; d.prop += 0.4; });
  trackItems.forEach((i) => (i.x -= speedPx));

  obstacles.forEach((o) => {
    if (o.x + o.w > runner.x && o.x < runner.x + runner.w && runner.y + runner.h > o.y) {
      if (!o.hit) {
        o.hit = true;
        if (!hasShield) { stunTimer = 60; cleanRunMeters = 0; voiceBirdHitRu(); }
        else hasShield = false;
      }
    }
  });

  drones.forEach((d) => {
    if (d.x + d.w > runner.x && d.x < runner.x + runner.w) {
      if (!runner.sliding) {
        if (!d.hit) {
          d.hit = true;
          if (!hasShield) { stunTimer = 50; cleanRunMeters = 0; voiceBirdHitRu(); }
          else hasShield = false;
        }
      } else {
        addQuestProgress("slide_drones", 1);
      }
    }
  });

  trackItems.forEach((it) => {
    if (it.collected) return;
    if (Math.abs(it.x - runner.x) < 26) {
      it.collected = true;
      if (it.type === "coin") { coins += 1; addQuestProgress("collect_coins", 1); saveEconomy(); }
      else if (it.type === "shield") { hasShield = true; addQuestProgress("use_bonus", 1); }
      else if (it.type === "boost") { boostTimer = 180; addQuestProgress("use_bonus", 1); }
    }
  });

  if (stunTimer > 0) {
    van.x += (CLOSE_VAN_X - van.x) * 0.15;
    if (van.x > CLOSE_VAN_X - 15) {
      voiceCaptureRu();
      showGameOver();
      return;
    }
  }

  addQuestProgress("run_clean", cleanRunMeters, true);
  addQuestProgress("run_total", distanceMeters, true);

  if (distanceMeters > bestScore) {
    bestScore = Math.floor(distanceMeters);
    localStorage.setItem("dck_runner_best", bestScore);
    updateHud();
  }

  scoreEl.textContent = `Дистанция: ${Math.floor(distanceMeters)} м`;
  speedBadgeEl.textContent = `Скорость: ${Math.floor(currentSpeedKmh)} км/ч`;
}

function drawBackground() {
  ctx.fillStyle = nightSkyGrad;
  ctx.fillRect(0, 0, canvas.width, GROUND_Y);

  ctx.fillStyle = "#0b1220";
  for (let i = 0; i < 8; i++) {
    const bx = ((i * 220 + farBuildingOffset) % (canvas.width + 220)) - 110;
    ctx.fillRect(bx, 180, 70, 150);
  }
  ctx.fillStyle = "#111827";
  for (let i = 0; i < 6; i++) {
    const bx = ((i * 180 + nearBuildingOffset) % (canvas.width + 180)) - 90;
    ctx.fillRect(bx, 230, 55, 100);
  }

  ctx.fillStyle = "#1f2937";
  ctx.fillRect(0, GROUND_Y, canvas.width, canvas.height - GROUND_Y);
  ctx.fillStyle = "#374151";
  for (let x = roadOffset; x < canvas.width; x += 80) ctx.fillRect(x, GROUND_Y + 10, 40, 4);

  ctx.strokeStyle = "rgba(148,163,184,0.25)";
  ctx.lineWidth = 1;
  rainDrops.forEach((d) => {
    ctx.beginPath();
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x - 2, d.y + d.l);
    ctx.stroke();
    d.y += 8;
    if (d.y > GROUND_Y) { d.y = -10; d.x = Math.random() * canvas.width; }
  });
}

function drawVan() {
  const skin = VAN_SKINS.find((s) => s.id === equippedVanId) || VAN_SKINS[0];
  ctx.save();
  ctx.translate(van.x, van.y);
  ctx.fillStyle = skin.body;
  ctx.beginPath(); ctx.roundRect(0, 0, van.w, van.h, 10); ctx.fill();
  if (skin.stripe) { ctx.fillStyle = skin.stripe; ctx.fillRect(0, 28, van.w, 8); }
  ctx.fillStyle = "#0ea5e9"; ctx.fillRect(van.w - 40, 12, 28, 22);
  ctx.fillStyle = "#020617";
  ctx.beginPath(); ctx.arc(28, van.h, 14, 0, Math.PI * 2); ctx.arc(van.w - 28, van.h, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(van.w - 6, 36, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawRunner() {
  const skin = HERO_SKINS.find((s) => s.id === equippedHeroId) || HERO_SKINS[0];
  ctx.save();
  ctx.translate(runner.x, runner.y);
  const h = runner.sliding ? runner.h * 0.55 : runner.h;
  ctx.fillStyle = skin.shorts; ctx.fillRect(-8, -h + 26, 7, h - 26); ctx.fillRect(2, -h + 26, 7, h - 26);
  ctx.fillStyle = skin.shirt; ctx.fillRect(-10, -h, 20, 28);
  ctx.fillStyle = "#fcd34d"; ctx.beginPath(); ctx.arc(0, -h - 8, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = skin.hair; ctx.beginPath(); ctx.arc(0, -h - 12, 9, Math.PI, Math.PI * 2); ctx.fill();
  if (skin.mask) { ctx.fillStyle = "#020617"; ctx.fillRect(-8, -h - 11, 16, 7); }
  ctx.restore();
}

function drawDrones() {
  drones.forEach((d) => {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.fillStyle = "#111827";
    ctx.beginPath(); ctx.roundRect(0, 4, d.w, 10, 4); ctx.fill();
    ctx.strokeStyle = "#4b5563"; ctx.lineWidth = 2;
    const propY = 2 + Math.sin(d.prop) * 2;
    ctx.beginPath(); ctx.moveTo(6, 8); ctx.lineTo(-2, propY); ctx.moveTo(d.w - 6, 8); ctx.lineTo(d.w + 2, propY); ctx.stroke();
    ctx.strokeStyle = "#9ca3af"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-8, propY); ctx.lineTo(4, propY); ctx.moveTo(d.w - 4, propY); ctx.lineTo(d.w + 8, propY); ctx.stroke();
    ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.arc(d.w / 2, 9, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#22d3ee"; ctx.fillRect(d.w - 4, 6, 3, 3);
    ctx.restore();
  });
}

function drawEntities() {
  obstacles.forEach((o) => {
    ctx.fillStyle = "#b45309"; ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.fillStyle = "#78350f"; ctx.fillRect(o.x + 3, o.y + 3, o.w - 6, o.h - 6);
  });
  drawDrones();
  trackItems.forEach((it) => {
    if (it.collected) return;
    if (it.type === "coin") {
      ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.arc(it.x, it.y, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#b45309"; ctx.font = "bold 11px sans-serif"; ctx.fillText("₽", it.x - 4, it.y + 4);
    } else if (it.type === "shield") {
      ctx.fillStyle = "#38bdf8"; ctx.beginPath(); ctx.arc(it.x, it.y, 11, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.arc(it.x, it.y, 11, 0, Math.PI * 2); ctx.fill();
    }
  });
}

function drawHudInGame() {
  ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(16, 16, 200, 14);
  ctx.fillStyle = boostTimer > 0 ? "#22c55e" : "#ef4444";
  ctx.fillRect(16, 16, 200 * Math.min(1, currentSpeedKmh / 72), 14);
  ctx.font = "12px sans-serif";
  questState.items.forEach((q, i) => {
    ctx.fillStyle = q.claimed ? "rgba(34,197,94,0.9)" : "rgba(255,255,255,0.85)";
    ctx.fillText(`${q.claimed ? "✔" : "•"} ${q.title} (${q.progress}/${q.target})`, 16, 50 + i * 18);
  });
  ctx.fillStyle = "rgba(148,163,184,0.8)";
  ctx.fillText("Квесты сбросятся через: " + formatQuestTimer(), 16, 116);
}

function drawMenu() {
  ctx.fillStyle = "#0b1220"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#f8fafc"; ctx.font = "bold 34px sans-serif"; ctx.textAlign = "center";
  ctx.fillText("ПОБЕГ ОТ ФУРГОНА ТЦК", canvas.width / 2, 80);
  ctx.font = "16px sans-serif"; ctx.fillStyle = "#94a3b8";
  ctx.fillText("Нажми 'Начать игру' или Пробел", canvas.width / 2, 110);

  ctx.fillStyle = "#2563eb"; ctx.beginPath(); ctx.roundRect(canvas.width / 2 - 110, 150, 220, 50, 10); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.font = "bold 20px sans-serif"; ctx.fillText("НАЧАТЬ ИГРУ", canvas.width / 2, 182);

  ctx.fillStyle = "#334155"; ctx.beginPath(); ctx.roundRect(canvas.width / 2 - 110, 215, 100, 44, 10); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.font = "bold 16px sans-serif"; ctx.fillText("МАГАЗИН", canvas.width / 2 - 60, 243);

  ctx.fillStyle = "#334155"; ctx.beginPath(); ctx.roundRect(canvas.width / 2 + 10, 215, 100, 44, 10); ctx.fill();
  ctx.fillText("ЛИДЕРЫ", canvas.width / 2 + 60, 243);
  ctx.textAlign = "left";
}

function handleMenuClick(x, y) {
  if (menuScreen === "main") {
    if (x > canvas.width / 2 - 110 && x < canvas.width / 2 + 110 && y > 150 && y < 200) startGame();
    else if (x > canvas.width / 2 - 110 && x < canvas.width / 2 - 10 && y > 215 && y < 259) menuScreen = "shop";
    else if (x > canvas.width / 2 + 10 && x < canvas.width / 2 + 110 && y > 215 && y < 259) menuScreen = "leaderboard";
  } else if (menuScreen === "shop") {
    if (x > canvas.width - 90 && y > 20 && y < 60) menuScreen = "main";
    if (y > 80 && y < 120) {
      if (x > 40 && x < 170) shopTab = "hero";
      if (x > 180 && x < 310) shopTab = "van";
      if (x > 320 && x < 450) shopTab = "crate";
    }
    const items = shopTab === "hero" ? HERO_SKINS : shopTab === "van" ? VAN_SKINS : CRATES;
    for (let i = 0; i < items.length; i++) {
      const cx = 60 + (i % 4) * 170;
      const cy = 140 + Math.floor(i / 4) * 110;
      if (x > cx && x < cx + 150 && y > cy && y < cy + 90) {
        const it = items[i];
        const owned = shopTab === "hero" ? ownedHero : shopTab === "van" ? ownedVan : [];
        const isOwned = shopTab === "crate" ? false : owned.includes(it.id);
        if (isOwned) {
          if (shopTab === "hero") equippedHeroId = it.id;
          else equippedVanId = it.id;
          saveEconomy();
        } else if (coins >= it.price) {
          coins -= it.price;
          if (shopTab === "hero") { ownedHero.push(it.id); equippedHeroId = it.id; }
          else if (shopTab === "van") { ownedVan.push(it.id); equippedVanId = it.id; }
          saveEconomy();
        }
      }
    }
  } else if (menuScreen === "leaderboard") {
    if (x > canvas.width - 90 && y > 20 && y < 60) menuScreen = "main";
  }
}

function drawShop() {
  ctx.fillStyle = "#0b1220"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#f8fafc"; ctx.font = "bold 26px sans-serif"; ctx.textAlign = "center";
  ctx.fillText("МАГАЗИН", canvas.width / 2, 50);
  ctx.fillStyle = "#334155";
  ctx.fillRect(40, 80, 130, 40); ctx.fillRect(180, 80, 130, 40); ctx.fillRect(320, 80, 130, 40);
  ctx.fillStyle = "#fff"; ctx.font = "14px sans-serif";
  ctx.fillText("Герои", 105, 106); ctx.fillText("Фургоны", 245, 106); ctx.fillText("Ящики", 385, 106);

  const items = shopTab === "hero" ? HERO_SKINS : shopTab === "van" ? VAN_SKINS : CRATES;
  ctx.textAlign = "left";
  items.forEach((it, i) => {
    const cx = 60 + (i % 4) * 170;
    const cy = 140 + Math.floor(i / 4) * 110;
    ctx.fillStyle = "#1e293b"; ctx.fillRect(cx, cy, 150, 90);
    ctx.fillStyle = "#fff"; ctx.font = "13px sans-serif"; ctx.fillText(it.name, cx + 10, cy + 24);
    ctx.fillStyle = "#facc15"; ctx.fillText(`🪙 ${it.price}`, cx + 10, cy + 68);
  });
  ctx.fillStyle = "#94a3b8"; ctx.fillText("Назад (Esc)", canvas.width - 90, 40);
}

function drawLeaderboard() {
  ctx.fillStyle = "#0b1220"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#f8fafc"; ctx.font = "bold 26px sans-serif"; ctx.textAlign = "center";
  ctx.fillText("ЛИДЕРБОРД", canvas.width / 2, 50);
  const list = getLeaderboard();
  ctx.font = "14px sans-serif"; ctx.textAlign = "left";
  list.slice(0, 12).forEach((it, i) => {
    ctx.fillStyle = i < 3 ? "#facc15" : "#cbd5e1";
    ctx.fillText(`${i + 1}. ${it.name} — ${it.meters} м`, 80, 100 + i * 22);
  });
  ctx.textAlign = "right"; ctx.fillStyle = "#94a3b8";
  ctx.fillText("Назад (Esc)", canvas.width - 30, 40);
  ctx.textAlign = "left";
}

function drawGameOverModal() {
  ctx.fillStyle = "rgba(0,0,0,0.7)"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#fff"; ctx.font = "bold 28px sans-serif"; ctx.textAlign = "center";
  ctx.fillText("ТЕБЯ ПОЙМАЛИ!", canvas.width / 2, 150);
  ctx.font = "16px sans-serif";
  ctx.fillText(`Дистанция: ${Math.floor(distanceMeters)} м`, canvas.width / 2, 190);
  ctx.fillText("Нажми, чтобы вернуться в меню", canvas.width / 2, 230);
  ctx.textAlign = "left";
}

function loop() {
  requestAnimationFrame(loop);

  if (gameState === "playing") updatePlaying();

  if (gameState === "playing" || gameState === "gameover_modal") {
    drawBackground(); drawVan(); drawRunner(); drawEntities(); drawHudInGame();
  } else {
    if (menuScreen === "shop") drawShop();
    else if (menuScreen === "leaderboard") drawLeaderboard();
    else drawMenu();
  }

  if (gameState === "gameover_modal") drawGameOverModal();

  const prox = gameState === "playing" ? Math.max(0, 1 - (runner.x - van.x) / 400) : 0;
  updateDroneHum(prox, gameState === "playing");

  if (gameState === "playing" && frame % chaseShoutTimer === 0) voiceChaseRu();
}
loop();

canvas.addEventListener("click", (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
  const y = ((e.clientY - rect.top) / rect.height) * canvas.height;

  if (gameState === "menu") handleMenuClick(x, y);
  else if (gameState === "gameover_modal") openMenu();
  else if (gameState === "playing") doJump();
});

window.addEventListener("keydown", (e) => {
  if (e.code === "Escape" && gameState === "menu") {
    if (menuScreen === "shop" || menuScreen === "leaderboard") menuScreen = "main";
  }
});
