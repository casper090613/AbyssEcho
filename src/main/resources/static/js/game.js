const LOGICAL_WIDTH = 768;
const LOGICAL_HEIGHT = 512;
const SPAWN_INTERVAL = 1.5;
const MAX_ENEMIES_TO_SPAWN = 10;

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
let spawnElapsed = 0;
let spawnedEnemies = 0;
let baseHp = 20;
let previousFrameTime = 0;

function resizeCanvas() {
    const pixelRatio = window.devicePixelRatio || 1;
    const { width: displayWidth, height: displayHeight } = canvas.getBoundingClientRect();
    canvas.width = Math.round(displayWidth * pixelRatio);
    canvas.height = Math.round(displayHeight * pixelRatio);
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
    ctx.strokeText("金幣 100", 118, 49);
    ctx.fillText("金幣 100", 118, 49);
}

function drawFrame() {
    const scaleX = canvas.width / LOGICAL_WIDTH;
    const scaleY = canvas.height / LOGICAL_HEIGHT;
    const scale = Math.min(scaleX, scaleY);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawMap(ctx);
    drawEnemies(ctx);
    drawHud();
}

function update(dt) {
    spawnElapsed += dt;

    while (spawnElapsed >= SPAWN_INTERVAL && spawnedEnemies < MAX_ENEMIES_TO_SPAWN) {
        spawnElapsed -= SPAWN_INTERVAL;
        spawnEnemy();
        spawnedEnemies += 1;
    }

    baseHp = Math.max(0, baseHp - updateEnemies(dt));
}

function gameLoop(timestamp) {
    const dt = previousFrameTime === 0 ? 0 : (timestamp - previousFrameTime) / 1000;
    previousFrameTime = timestamp;

    update(dt);
    drawFrame();
    requestAnimationFrame(gameLoop);
}

resizeCanvas();
window.addEventListener("resize", resizeCanvas);
requestAnimationFrame(gameLoop);
