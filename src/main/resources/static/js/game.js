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
const saveButton = document.getElementById("saveButton");
const audioToggleButton = document.getElementById("audioToggleButton");
const homeButton = document.getElementById("homeButton");
const saveStatus = document.getElementById("saveStatus");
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
let gameReady = false;
let pendingSaves = 0;
let saveQueue = Promise.resolve();
const frameDurations = new Float32Array(60);
let frameDurationIndex = 0;
let frameDurationCount = 0;
let frameDurationTotal = 0;
let lowQualityMode = false;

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

function updateAudioToggleButton() {
    if (!audioToggleButton || !window.AudioFx
            || typeof window.AudioFx.isMuted !== "function") {
        return;
    }

    const muted = window.AudioFx.isMuted();
    audioToggleButton.textContent = muted ? "🔇" : "🔊";
    audioToggleButton.setAttribute("aria-label", muted ? "取消靜音" : "靜音");
    audioToggleButton.setAttribute("aria-pressed", String(muted));
    audioToggleButton.title = muted ? "取消靜音" : "靜音";
}

function runInitializationStep(name, action) {
    try {
        return action();
    } catch (error) {
        console.error(`遊戲初始化步驟「${name}」失敗`, error);
        return undefined;
    }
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
    drawMap(ctx, performance.now());
    drawTowers(ctx);
    drawPlacementPreview();
    drawEnemies(ctx);
    drawProjectiles(ctx);
    drawBossHealthBar(ctx);
    drawEffectsSafely(ctx);
}

function drawEffectsSafely(context) {
    try {
        Effects.draw(context);
    } catch (error) {
        console.error("粒子特效繪製失敗", error);
    }
}

function updateEffectsSafely(dt) {
    try {
        Effects.update(dt);
    } catch (error) {
        console.error("粒子特效更新失敗", error);
    }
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
    updateSaveButton();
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
    AudioFx.play("wave");
    showWaveStatus(`第 ${gameState.wave} 波完成，獲得 20 金幣`);
    updatePhaseControls();
    void saveProgress();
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
    AudioFx.play("place");
    safelyRunEffect(() => Effects.spawnPlace(
        col * MAP_CELL_SIZE + MAP_CELL_SIZE / 2,
        row * MAP_CELL_SIZE + MAP_CELL_SIZE / 2
    ));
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
        finishGame("LOST", "基地陷落");
        return;
    }
    if (bossDefeated) {
        finishGame("WON", "深淵平息");
        return;
    }
    if (gameState.spawnQueue.length === 0 && gameState.enemies.length === 0) {
        completeWave();
    }
}

function monitorFrameQuality(frameDuration) {
    if (frameDurationCount === frameDurations.length) {
        frameDurationTotal -= frameDurations[frameDurationIndex];
    } else {
        frameDurationCount += 1;
    }

    frameDurations[frameDurationIndex] = frameDuration;
    frameDurationTotal += frameDuration;
    frameDurationIndex = (frameDurationIndex + 1) % frameDurations.length;

    if (!lowQualityMode && frameDurationCount === frameDurations.length
            && frameDurationTotal / frameDurationCount > 28) {
        lowQualityMode = true;
        safelyRunEffect(() => Effects.setLowQuality(true));
        safelyRunEffect(() => setMapLowQuality(true));
    }
}

function getSaveData() {
    const gameData = {
        version: 1,
        towers: gameState.towers.map(({ type, col, row }) => ({ type, col, row }))
    };
    const currentWave = Math.min(WAVE_COUNT, Math.max(1, gameState.completedWave + 1));
    return {
        currentWave,
        maxWaveReached: Math.max(gameState.maxWaveReached, currentWave),
        gold: gameState.gold,
        baseHp: gameState.baseHp,
        gameData: JSON.stringify(gameData)
    };
}

function applySaveData(data) {
    if (!data || typeof data !== "object") {
        return false;
    }

    const validWave = Number.isInteger(data.currentWave)
        && data.currentWave >= 1 && data.currentWave <= WAVE_COUNT;
    const validMaxWave = Number.isInteger(data.maxWaveReached)
        && data.maxWaveReached >= 1 && data.maxWaveReached <= WAVE_COUNT;
    const validGold = Number.isInteger(data.gold) && data.gold >= 0 && data.gold <= 999999;
    const validBaseHp = Number.isInteger(data.baseHp) && data.baseHp >= 0 && data.baseHp <= 20;
    if (!validGold || !validBaseHp) {
        return false;
    }
    if (!validWave || !validMaxWave || data.maxWaveReached < data.currentWave || data.baseHp === 0) {
        resetToNewGame(validMaxWave ? data.maxWaveReached : 1);
        updateLoadedGameUi();
        return true;
    }
    if (typeof data.gameData !== "string" || data.gameData.length > 50000) {
        return false;
    }

    let parsedGameData;
    try {
        parsedGameData = JSON.parse(data.gameData);
    } catch {
        return false;
    }
    if (!parsedGameData || typeof parsedGameData !== "object" || Array.isArray(parsedGameData)) {
        return false;
    }
    const savedTowers = Array.isArray(parsedGameData.towers) ? parsedGameData.towers : [];

    const isDefaultSave = data.currentWave === 1 && data.gold === 100
        && Object.keys(parsedGameData).length === 0;
    if (isDefaultSave) {
        resetToNewGame(data.maxWaveReached);
        updateLoadedGameUi();
        return true;
    }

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

    savedTowers.forEach((savedTower) => {
        if (!savedTower || typeof savedTower.type !== "string"
                || !Object.hasOwn(TOWER_TYPES, savedTower.type)
                || !Number.isInteger(savedTower.col) || !Number.isInteger(savedTower.row)) {
            return;
        }
        if (isPlaceableCell(savedTower.col, savedTower.row)
                && !getTowerAt(savedTower.col, savedTower.row)) {
            const { type, col, row } = savedTower;
            gameState.towers.push(new Tower(type, col, row));
        }
    });
    updateLoadedGameUi();
    return true;
}

function updateLoadedGameUi() {
    resultPanel.hidden = true;
    showWaveStatus("備戰");
    updatePhaseControls();
    updateHud();
}

function resetToNewGame(maxWaveReached = 1, phase = "PREP") {
    Object.assign(gameState, {
        wave: 1,
        maxWaveReached: Math.min(WAVE_COUNT, Math.max(1, maxWaveReached)),
        completedWave: 0,
        gold: 100,
        baseHp: 20,
        killCount: 0,
        phase,
        towers: [],
        enemies: [],
        projectiles: [],
        spawnQueue: [],
        spawnTimer: 0,
        selectedTowerType: "shadow",
        selectedTower: null,
        goldAlertUntil: 0
    });
}

function restartGame() {
    const maxWaveReached = gameState.maxWaveReached;
    resetToNewGame(maxWaveReached);
    resultPanel.hidden = true;
    previewGridCell = null;
    showWaveStatus("備戰");
    updatePhaseControls();
    updateHud();
    void saveProgress();
}

function setSaveStatus(message) {
    saveStatus.textContent = message;
    resizeCanvas();
}

function updateSaveButton() {
    saveButton.disabled = !gameReady || gameState.phase === "WAVE" || pendingSaves > 0;
}

function saveProgress({ retry = true } = {}) {
    if (!gameReady || gameState.phase === "WAVE") {
        return Promise.resolve({ ok: false, message: "目前無法存檔" });
    }

    const operation = saveQueue.then(async () => {
        if (gameState.phase === "WAVE") {
            return { ok: false, message: "目前無法存檔" };
        }
        pendingSaves += 1;
        updateSaveButton();
        setSaveStatus("存檔中…");
        const data = getSaveData();
        let result = await saveGame(data);
        if (!result.ok) {
            setSaveStatus("存檔失敗，請稍後再試");
            if (retry) {
                await new Promise((resolve) => window.setTimeout(resolve, 3000));
                if (gameState.phase !== "WAVE") {
                    setSaveStatus("存檔中…");
                    result = await saveGame(data);
                }
            }
        }

        if (result.ok) {
            setSaveStatus(`已存檔 ${new Date().toLocaleTimeString("zh-TW", { hour12: false })}`);
        } else {
            setSaveStatus("存檔失敗，請稍後再試");
        }
        pendingSaves -= 1;
        updateSaveButton();
        return result;
    }).catch(() => {
        pendingSaves = Math.max(0, pendingSaves - 1);
        updateSaveButton();
        setSaveStatus("存檔失敗，請稍後再試");
        return { ok: false, message: "存檔失敗，請稍後再試" };
    });
    saveQueue = operation.then(() => undefined, () => undefined);
    return operation;
}

function finishGame(phase, title) {
    gameState.phase = phase;
    AudioFx.play(phase === "WON" ? "win" : "lose");
    if (phase === "WON") {
        gameState.maxWaveReached = WAVE_COUNT;
    }
    showResult(title);
    resetToNewGame(gameState.maxWaveReached, phase);
    updateHud();
    updatePhaseControls();
    void saveProgress();
}

function gameLoop(timestamp) {
    const dt = previousFrameTime === 0 ? 0 : (timestamp - previousFrameTime) / 1000;
    const frameDuration = previousFrameTime === 0 ? 0 : timestamp - previousFrameTime;
    previousFrameTime = timestamp;
    requestAnimationFrame(gameLoop);
    if (frameDuration > 0) {
        monitorFrameQuality(frameDuration);
    }
    update(dt);
    updateEffectsSafely(dt);
    updateHud();
    drawFrame();
}

towerButtons.forEach((button) => {
    button.addEventListener("click", () => {
        gameState.selectedTowerType = button.dataset.towerType;
        updateTowerButtons();
    });
});
nextWaveButton.addEventListener("click", startNextWave);
saveButton.addEventListener("click", () => {
    void saveProgress();
});
if (audioToggleButton) {
    audioToggleButton.addEventListener("click", () => {
        try {
            const audioFx = window.AudioFx;
            if (!audioFx) {
                return;
            }
            audioFx.setMuted(!audioFx.isMuted());
            updateAudioToggleButton();
        } catch (error) {
            console.error("切換靜音狀態失敗", error);
        }
    });
}
homeButton.addEventListener("click", async (event) => {
    event.preventDefault();
    if (gameState.phase === "WAVE") {
        if (window.confirm("本波進行中，離開將回到上次存檔，確定離開？")) {
            window.location.assign("/home");
        }
        return;
    }

    if (gameState.phase === "PREP") {
        let timeoutId;
        await Promise.race([
            saveProgress({ retry: false }),
            new Promise((resolve) => {
                timeoutId = window.setTimeout(resolve, 2000);
            })
        ]);
        window.clearTimeout(timeoutId);
    }
    window.location.assign("/home");
});
restartButton.addEventListener("click", restartGame);
window.addEventListener("resize", resizeCanvas);
window.addEventListener("pagehide", () => {
    if (gameReady && gameState.phase === "PREP") {
        void saveGame(getSaveData(), { keepalive: true });
    }
});
canvas.addEventListener("pointermove", handlePointerMove);
canvas.addEventListener("pointerleave", handlePointerLeave);
canvas.addEventListener("pointerdown", handlePointerDown);
window.addEventListener("load", async () => {
    runInitializationStep("畫布縮放", resizeCanvas);
    runInitializationStep("遊戲控制", updatePhaseControls);
    runInitializationStep("音效按鈕", updateAudioToggleButton);
    runInitializationStep("載入提示", () => showWaveStatus("讀取存檔中…"));
    runInitializationStep("HUD", updateHud);

    let result;
    try {
        result = await loadSave();
    } catch (error) {
        console.error("讀取存檔時發生錯誤", error);
    }
    if (result && !result.ok && result.status === 401) {
        return;
    }
    if (result && result.ok) {
        const applied = runInitializationStep("還原存檔", () => applySaveData(result.data));
        if (!applied) {
            runInitializationStep("建立新遊戲", resetToNewGame);
            runInitializationStep("更新新遊戲畫面", updateLoadedGameUi);
            runInitializationStep("顯示讀檔錯誤", () => showWaveStatus("存檔讀取失敗，以新遊戲開始"));
        }
    } else {
        runInitializationStep("建立新遊戲", resetToNewGame);
        runInitializationStep("更新新遊戲畫面", updateLoadedGameUi);
        runInitializationStep("顯示讀檔錯誤", () => showWaveStatus("存檔讀取失敗，以新遊戲開始"));
    }
    gameReady = true;
    runInitializationStep("存檔按鈕", updateSaveButton);
    runInitializationStep("主迴圈", () => requestAnimationFrame(gameLoop));
}, { once: true });
