const LOGICAL_WIDTH = 768;
const LOGICAL_HEIGHT = 512;
const WAVE_COUNT = WAVE_DEFINITIONS.length;

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const canvasContainer = canvas.parentElement;
const gameContainer = document.querySelector(".game-container");
const gameHeader = document.getElementById("gameHeader");
const gameHud = document.getElementById("gameHud");
const gameControls = document.getElementById("gameControls");
const baseHpValue = document.getElementById("baseHpValue");
const waveValue = document.getElementById("waveValue");
const goldValue = document.getElementById("goldValue");
const goldHudItem = document.getElementById("goldHudItem");
const killCountValue = document.getElementById("killCountValue");
const towerButtons = Array.from(document.querySelectorAll("[data-tower-type]"));
const nextWaveButton = document.getElementById("nextWaveButton");
const waveStatus = document.getElementById("waveStatus");
const resultPanel = document.getElementById("resultPanel");
const resultTitle = document.getElementById("resultTitle");
const resultStats = document.getElementById("resultStats");
const restartButton = document.getElementById("restartButton");

const gameState = {
    wave: 1,
    maxWaveReached: 1,
    completedWave: 0,
    gold: 100,
    baseHp: 20,
    killCount: 0,
    phase: "PREP",
    towers: [],
    enemies: [],
    projectiles: [],
    spawnQueue: [],
    spawnTimer: 0,
    selectedTowerType: "shadow",
    selectedTower: null,
    goldAlertUntil: 0
};

let previewGridCell = null;
let scale = 1;
let previousFrameTime = 0;

function resizeCanvas() {
    const pixelRatio = window.devicePixelRatio || 1;
    const containerStyle = window.getComputedStyle(gameContainer);
    const containerRect = gameContainer.getBoundingClientRect();
    const titleRect = gameHeader.getBoundingClientRect();
    const hudRect = gameHud.getBoundingClientRect();
    const paddingTop = Number.parseFloat(containerStyle.paddingTop) || 0;
    const paddingLeft = Number.parseFloat(containerStyle.paddingLeft) || 0;
    const paddingRight = Number.parseFloat(containerStyle.paddingRight) || 0;
    const paddingBottom = Number.parseFloat(containerStyle.paddingBottom) || 0;
    const rowGap = Number.parseFloat(containerStyle.rowGap) || 0;
    const availW = Math.max(0, gameContainer.clientWidth - paddingLeft - paddingRight);
    let cssW = availW;

    for (let attempt = 0; attempt < 6; attempt += 1) {
        const cssWidth = `${cssW}px`;
        gameHud.style.width = cssWidth;
        canvasContainer.style.width = cssWidth;
        canvas.style.width = cssWidth;
        gameControls.style.width = cssWidth;

        const controlsHeight = gameControls.getBoundingClientRect().height;
        const topContentHeight = hudRect.bottom - titleRect.top;
        const availH = window.innerHeight - containerRect.top
            - paddingTop - paddingBottom - topContentHeight - controlsHeight - (rowGap * 2);
        const nextCssW = Math.max(0, Math.min(availW, availH * 1.5));
        if (Math.abs(nextCssW - cssW) < 0.5) {
            cssW = nextCssW;
            break;
        }
        cssW = nextCssW;
    }

    const cssWidth = `${cssW}px`;
    gameHud.style.width = cssWidth;
    canvasContainer.style.width = cssWidth;
    gameControls.style.width = cssWidth;
    const cssH = cssW / 1.5;
    canvas.style.width = cssWidth;
    canvas.style.height = `${cssH}px`;
    canvas.width = Math.round(cssW * pixelRatio);
    canvas.height = Math.round(cssH * pixelRatio);
    scale = canvas.width / LOGICAL_WIDTH;
}

function updateHud() {
    baseHpValue.textContent = gameState.baseHp;
    waveValue.textContent = `${gameState.wave}/${WAVE_COUNT}`;
    goldValue.textContent = gameState.gold;
    killCountValue.textContent = gameState.killCount;
    goldHudItem.classList.toggle("is-alert", performance.now() < gameState.goldAlertUntil);
}

function drawPlacementPreview() {
    if (!previewGridCell || gameState.phase === "WON" || gameState.phase === "LOST"
            || !isPlaceableCell(previewGridCell.col, previewGridCell.row)
            || getTowerAt(previewGridCell.col, previewGridCell.row)) {
        return;
    }

    const definition = TOWER_TYPES[gameState.selectedTowerType];
    drawTowerPreview(
        ctx,
        gameState.selectedTowerType,
        previewGridCell.col,
        previewGridCell.row,
        gameState.gold >= definition.cost
    );
}

function drawFrame() {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawMap(ctx);
    drawTowers(ctx);
    drawPlacementPreview();
    drawEnemies(ctx);
    drawProjectiles(ctx);
}

function updateTowerButtons() {
    towerButtons.forEach((button) => {
        const type = button.dataset.towerType;
        const selected = type === gameState.selectedTowerType;
        button.classList.toggle("selected", selected);
        button.setAttribute("aria-pressed", String(selected));
        button.disabled = gameState.gold < TOWER_TYPES[type].cost
            || gameState.phase === "WON" || gameState.phase === "LOST";
    });
}

function showWaveStatus(message) {
    waveStatus.textContent = message;
    resizeCanvas();
}

function updatePhaseControls() {
    const canStart = gameState.phase === "PREP" && gameState.completedWave < WAVE_COUNT;
    nextWaveButton.hidden = !canStart;
    nextWaveButton.textContent = gameState.completedWave === 0
        ? "開始第 1 波"
        : `開始第 ${gameState.completedWave + 1} 波`;
    updateTowerButtons();
    resizeCanvas();
}

function showResult(title) {
    resultTitle.textContent = title;
    resultStats.textContent = `到達波數：${gameState.wave}/${WAVE_COUNT}　擊殺數：${gameState.killCount}`;
    resultPanel.hidden = false;
    updatePhaseControls();
}

function buildSpawnQueue(wave) {
    const definition = WAVE_DEFINITIONS[wave - 1];
    return definition.spawns.flatMap(({ type, count }) => Array(count).fill(type));
}

function startNextWave() {
    if (gameState.phase !== "PREP" || gameState.completedWave >= WAVE_COUNT) {
        return;
    }

    gameState.wave = gameState.completedWave + 1;
    gameState.maxWaveReached = Math.max(gameState.maxWaveReached, gameState.wave);
    gameState.phase = "WAVE";
    gameState.spawnQueue = buildSpawnQueue(gameState.wave);
    gameState.spawnTimer = ENEMY_SPAWN_INTERVAL;
    spawnQueuedEnemy();
    showWaveStatus(`第 ${gameState.wave} 波進行中`);
    updatePhaseControls();
}

function spawnQueuedEnemy() {
    if (gameState.spawnQueue.length === 0) {
        return;
    }
    spawnEnemy(gameState.spawnQueue.shift(), gameState.wave);
}

function completeWave() {
    gameState.completedWave = gameState.wave;
    gameState.phase = "PREP";
    gameState.gold += 20;
    showWaveStatus(`第 ${gameState.wave} 波完成，獲得 20 金幣`);
    updatePhaseControls();
}

function isPlaceableCell(col, row) {
    return col >= 0 && col < MAP_COLUMNS
        && row >= 0 && row < MAP_ROWS
        && !pathCellKeys.has(`${col},${row}`);
}

function toGridCell(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * LOGICAL_WIDTH / rect.width;
    const y = (event.clientY - rect.top) * LOGICAL_HEIGHT / rect.height;
    return {
        col: Math.floor(x / MAP_CELL_SIZE),
        row: Math.floor(y / MAP_CELL_SIZE)
    };
}

function handlePointerMove(event) {
    previewGridCell = toGridCell(event);
}

function handlePointerLeave() {
    previewGridCell = null;
}

function handlePointerDown(event) {
    if (gameState.phase === "WON" || gameState.phase === "LOST") {
        return;
    }
    const { col, row } = toGridCell(event);
    const existingTower = getTowerAt(col, row);
    if (existingTower) {
        selectTower(existingTower);
        return;
    }
    if (!isPlaceableCell(col, row)) {
        return;
    }

    const definition = TOWER_TYPES[gameState.selectedTowerType];
    if (gameState.gold < definition.cost) {
        gameState.goldAlertUntil = performance.now() + 800;
        return;
    }

    gameState.gold -= definition.cost;
    placeTower(gameState.selectedTowerType, col, row);
    updateTowerButtons();
}

function update(dt) {
    if (gameState.phase !== "WAVE") {
        return;
    }

    gameState.spawnTimer += dt;
    while (gameState.spawnTimer >= ENEMY_SPAWN_INTERVAL && gameState.spawnQueue.length > 0) {
        gameState.spawnTimer -= ENEMY_SPAWN_INTERVAL;
        spawnQueuedEnemy();
    }

    gameState.baseHp = Math.max(0, gameState.baseHp - updateEnemies(dt));
    const kills = updateTowers(dt);
    if (kills > 0) {
        gameState.killCount += kills;
        gameState.gold += kills * 10;
        updateTowerButtons();
    }

    const bossDefeated = gameState.enemies.some((enemy) => enemy.type === "boss" && enemy.dead);
    gameState.enemies = gameState.enemies.filter((enemy) => !enemy.dead);

    if (gameState.baseHp === 0) {
        gameState.phase = "LOST";
        showResult("基地陷落");
        return;
    }
    if (bossDefeated) {
        gameState.phase = "WON";
        showResult("深淵平息");
        return;
    }
    if (gameState.spawnQueue.length === 0 && gameState.enemies.length === 0) {
        completeWave();
    }
}

function getSaveData() {
    const gameData = {
        towers: gameState.towers.map(({ type, col, row }) => ({ type, col, row }))
    };
    return {
        currentWave: gameState.wave,
        maxWaveReached: gameState.maxWaveReached,
        gold: gameState.gold,
        baseHp: gameState.baseHp,
        gameData: JSON.stringify(gameData)
    };
}

function applySaveData(data) {
    const parsedGameData = JSON.parse(data.gameData);
    const savedTowers = Array.isArray(parsedGameData.towers) ? parsedGameData.towers : [];

    gameState.wave = data.currentWave;
    gameState.maxWaveReached = data.maxWaveReached;
    gameState.completedWave = Math.max(0, data.currentWave - 1);
    gameState.gold = data.gold;
    gameState.baseHp = data.baseHp;
    gameState.killCount = 0;
    gameState.phase = "PREP";
    gameState.enemies = [];
    gameState.projectiles = [];
    gameState.spawnQueue = [];
    gameState.spawnTimer = 0;
    gameState.selectedTower = null;
    gameState.towers = [];

    savedTowers.forEach(({ type, col, row }) => {
        if (TOWER_TYPES[type] && isPlaceableCell(col, row) && !getTowerAt(col, row)) {
            gameState.towers.push(new Tower(type, col, row));
        }
    });
    resultPanel.hidden = true;
    showWaveStatus("備戰");
    updatePhaseControls();
}

function restartGame() {
    Object.assign(gameState, {
        wave: 1,
        maxWaveReached: 1,
        completedWave: 0,
        gold: 100,
        baseHp: 20,
        killCount: 0,
        phase: "PREP",
        towers: [],
        enemies: [],
        projectiles: [],
        spawnQueue: [],
        spawnTimer: 0,
        selectedTowerType: "shadow",
        selectedTower: null,
        goldAlertUntil: 0
    });
    resultPanel.hidden = true;
    previewGridCell = null;
    showWaveStatus("備戰");
    updatePhaseControls();
}

function gameLoop(timestamp) {
    const dt = previousFrameTime === 0 ? 0 : (timestamp - previousFrameTime) / 1000;
    previousFrameTime = timestamp;
    update(dt);
    updateHud();
    drawFrame();
    requestAnimationFrame(gameLoop);
}

towerButtons.forEach((button) => {
    button.addEventListener("click", () => {
        gameState.selectedTowerType = button.dataset.towerType;
        updateTowerButtons();
    });
});
nextWaveButton.addEventListener("click", startNextWave);
restartButton.addEventListener("click", restartGame);
window.addEventListener("resize", resizeCanvas);
canvas.addEventListener("pointermove", handlePointerMove);
canvas.addEventListener("pointerleave", handlePointerLeave);
canvas.addEventListener("pointerdown", handlePointerDown);
window.addEventListener("load", () => {
    resizeCanvas();
    updatePhaseControls();
    showWaveStatus("備戰");
    updateHud();
    requestAnimationFrame(gameLoop);
}, { once: true });
