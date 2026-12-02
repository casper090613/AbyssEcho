const LOGICAL_WIDTH = 768;
const LOGICAL_HEIGHT = 512;
const SPAWN_INTERVAL = 1.5;
const MAX_ENEMIES_TO_SPAWN = 10;

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const canvasContainer = canvas.parentElement;
let spawnElapsed = 0;
let spawnedEnemies = 0;
let baseHp = 20;
let gold = 100;
let goldAlertUntil = 0;
let gameOver = false;
let previousFrameTime = 0;
let previewGridCell = null;
let scale = 1;

function resizeCanvas() {
    const pixelRatio = window.devicePixelRatio || 1;
    const canvasTop = canvas.getBoundingClientRect().top;
    const availW = canvasContainer.clientWidth;
    const availH = window.innerHeight - canvasTop - 16;
    const cssW = Math.max(0, Math.min(availW, availH * 1.5));
    const cssH = cssW / 1.5;

    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    canvas.width = Math.round(cssW * pixelRatio);
    canvas.height = Math.round(cssH * pixelRatio);
    scale = canvas.width / LOGICAL_WIDTH;
}

function drawHud() {
    ctx.fillStyle = "rgba(5, 8, 13, 0.88)";
    ctx.fillRect(12, 12, 250, 86);
    ctx.strokeStyle = "#77633a";
    ctx.lineWidth = 1;
    ctx.strokeRect(12.5, 12.5, 249, 85);

    ctx.font = "700 22px system-ui, sans-serif";
    ctx.textBaseline = "top";
    ctx.lineWidth = 4;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#030508";
    ctx.fillStyle = "#e6c988";
    ctx.strokeText(`基地血量 ${baseHp}`, 24, 22);
    ctx.fillText(`基地血量 ${baseHp}`, 24, 22);
    ctx.fillStyle = "#d8dce2";
    ctx.strokeText("波數 1", 24, 49);
    ctx.fillText("波數 1", 24, 49);
    ctx.fillStyle = performance.now() < goldAlertUntil ? "#d44d4d" : "#d8dce2";
    ctx.strokeText(`金幣 ${gold}`, 118, 49);
    ctx.fillText(`金幣 ${gold}`, 118, 49);
}

function drawGameOver() {
    ctx.fillStyle = "rgba(3, 5, 8, 0.78)";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 42px system-ui, sans-serif";
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#030508";
    ctx.fillStyle = "#c87968";
    ctx.strokeText("基地陷落", LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2);
    ctx.fillText("基地陷落", LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2);
    ctx.textAlign = "start";
    ctx.textBaseline = "top";
}

function drawPlacementPreview() {
    if (!previewGridCell || !isPlaceableCell(previewGridCell.x, previewGridCell.y)
            || getTowerAt(previewGridCell.x, previewGridCell.y)) {
        return;
    }
    drawTowerPreview(ctx, previewGridCell.x, previewGridCell.y, gold >= TOWER_COST);
}

function drawFrame() {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawMap(ctx);
    drawTowers(ctx);
    drawPlacementPreview();
    drawEnemies(ctx);
    drawProjectiles(ctx);
    drawHud();
    if (gameOver) {
        drawGameOver();
    }
}

function update(dt) {
    if (gameOver) {
        return;
    }

    spawnElapsed += dt;

    while (spawnElapsed >= SPAWN_INTERVAL && spawnedEnemies < MAX_ENEMIES_TO_SPAWN) {
        spawnElapsed -= SPAWN_INTERVAL;
        spawnEnemy();
        spawnedEnemies += 1;
    }

    baseHp = Math.max(0, baseHp - updateEnemies(dt));
    gold += updateTowers(dt, enemies) * 10;
    enemies = enemies.filter((enemy) => !enemy.dead);
    if (baseHp === 0) {
        gameOver = true;
    }
}

function isPlaceableCell(gridX, gridY) {
    return gridX >= 0 && gridX < MAP_COLUMNS
        && gridY >= 0 && gridY < MAP_ROWS
        && !pathCellKeys.has(`${gridX},${gridY}`);
}

function toGridCell(event) {
    const rect = canvas.getBoundingClientRect();
    const logicalX = (event.clientX - rect.left) * LOGICAL_WIDTH / rect.width;
    const logicalY = (event.clientY - rect.top) * LOGICAL_HEIGHT / rect.height;
    return {
        x: Math.floor(logicalX / MAP_CELL_SIZE),
        y: Math.floor(logicalY / MAP_CELL_SIZE)
    };
}

function handlePointerMove(event) {
    previewGridCell = toGridCell(event);
}

function handlePointerLeave() {
    previewGridCell = null;
}

function handlePointerDown(event) {
    const { x, y } = toGridCell(event);
    const existingTower = getTowerAt(x, y);
    if (existingTower) {
        selectTower(existingTower);
        return;
    }
    if (!isPlaceableCell(x, y)) {
        return;
    }
    if (gold < TOWER_COST) {
        goldAlertUntil = performance.now() + 800;
        return;
    }

    gold -= TOWER_COST;
    placeTower(x, y);
}

function gameLoop(timestamp) {
    const dt = previousFrameTime === 0 ? 0 : (timestamp - previousFrameTime) / 1000;
    previousFrameTime = timestamp;

    update(dt);
    drawFrame();
    requestAnimationFrame(gameLoop);
}

window.addEventListener("resize", resizeCanvas);
canvas.addEventListener("pointermove", handlePointerMove);
canvas.addEventListener("pointerleave", handlePointerLeave);
canvas.addEventListener("pointerdown", handlePointerDown);
window.addEventListener("load", () => {
    resizeCanvas();
    requestAnimationFrame(gameLoop);
}, { once: true });
