const MAP_COLUMNS = 12;
const MAP_ROWS = 8;
const MAP_CELL_SIZE = 64;

const mapPath = [
    { x: 0, y: 1 },
    { x: 1, y: 1 },
    { x: 2, y: 1 },
    { x: 3, y: 1 },
    { x: 4, y: 1 },
    { x: 4, y: 2 },
    { x: 4, y: 3 },
    { x: 3, y: 3 },
    { x: 2, y: 3 },
    { x: 2, y: 4 },
    { x: 2, y: 5 },
    { x: 3, y: 5 },
    { x: 4, y: 5 },
    { x: 5, y: 5 },
    { x: 6, y: 5 },
    { x: 7, y: 5 },
    { x: 8, y: 5 },
    { x: 8, y: 4 },
    { x: 8, y: 3 },
    { x: 9, y: 3 },
    { x: 10, y: 3 },
    { x: 11, y: 3 }
];

const pathCellKeys = new Set(mapPath.map(({ x, y }) => `${x},${y}`));

let mapCache = null;
let lowQualityMapCache = null;
let mapLowQuality = false;

function drawStaticMap(ctx, includeVignette = true) {
    ctx.fillStyle = "#080c13";
    ctx.fillRect(0, 0, MAP_COLUMNS * MAP_CELL_SIZE, MAP_ROWS * MAP_CELL_SIZE);

    for (let y = 0; y < MAP_ROWS; y += 1) {
        for (let x = 0; x < MAP_COLUMNS; x += 1) {
            const key = `${x},${y}`;
            const isPath = pathCellKeys.has(key);
            ctx.fillStyle = isPath ? "#101b2c" : "#090c12";
            ctx.fillRect(x * MAP_CELL_SIZE, y * MAP_CELL_SIZE, MAP_CELL_SIZE, MAP_CELL_SIZE);
            ctx.strokeStyle = isPath ? "#77633a" : "#18202b";
            ctx.lineWidth = isPath ? 2 : 1;
            ctx.strokeRect(
                x * MAP_CELL_SIZE + 0.5,
                y * MAP_CELL_SIZE + 0.5,
                MAP_CELL_SIZE - 1,
                MAP_CELL_SIZE - 1
            );
            if (isPath) {
                ctx.strokeStyle = "rgba(201,169,97,0.22)";
                ctx.lineWidth = 1;
                ctx.strokeRect(
                    x * MAP_CELL_SIZE + 4.5,
                    y * MAP_CELL_SIZE + 4.5,
                    MAP_CELL_SIZE - 9,
                    MAP_CELL_SIZE - 9
                );
                ctx.fillStyle = "rgba(176,190,204,0.12)";
                for (let textureY = 16; textureY < MAP_CELL_SIZE; textureY += 24) {
                    for (let textureX = 16; textureX < MAP_CELL_SIZE; textureX += 24) {
                        ctx.fillRect(
                            x * MAP_CELL_SIZE + textureX,
                            y * MAP_CELL_SIZE + textureY,
                            1,
                            1
                        );
                    }
                }
            }
        }
    }

    const start = mapPath[0];
    const end = mapPath[mapPath.length - 1];
    ctx.fillStyle = "#526447";
    ctx.fillRect(start.x * MAP_CELL_SIZE + 3, start.y * MAP_CELL_SIZE + 3, MAP_CELL_SIZE - 6, MAP_CELL_SIZE - 6);
    ctx.fillStyle = "#743d35";
    ctx.fillRect(end.x * MAP_CELL_SIZE + 3, end.y * MAP_CELL_SIZE + 3, MAP_CELL_SIZE - 6, MAP_CELL_SIZE - 6);
    ctx.strokeStyle = "#77633a";
    ctx.lineWidth = 2;
    ctx.strokeRect(start.x * MAP_CELL_SIZE + 3.5, start.y * MAP_CELL_SIZE + 3.5, MAP_CELL_SIZE - 7, MAP_CELL_SIZE - 7);
    ctx.strokeRect(end.x * MAP_CELL_SIZE + 3.5, end.y * MAP_CELL_SIZE + 3.5, MAP_CELL_SIZE - 7, MAP_CELL_SIZE - 7);

    if (includeVignette) {
        const vignette = ctx.createRadialGradient(
            MAP_COLUMNS * MAP_CELL_SIZE / 2,
            MAP_ROWS * MAP_CELL_SIZE / 2,
            110,
            MAP_COLUMNS * MAP_CELL_SIZE / 2,
            MAP_ROWS * MAP_CELL_SIZE / 2,
            550
        );
        vignette.addColorStop(0, "rgba(0,0,0,0)");
        vignette.addColorStop(1, "rgba(0,0,0,0.58)");
        ctx.fillStyle = vignette;
        ctx.fillRect(0, 0, MAP_COLUMNS * MAP_CELL_SIZE, MAP_ROWS * MAP_CELL_SIZE);
    }
}

function drawMapGlow(ctx, x, y, color, intensity) {
    try {
        ctx.save();
        ctx.globalAlpha = intensity;
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 28;
        ctx.beginPath();
        ctx.arc(x, y, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    } catch (error) {
        console.error("地圖光暈繪製失敗", error);
    }
}

function ensureMapCache(ctx, reducedEffects) {
    const cachedMap = reducedEffects ? lowQualityMapCache : mapCache;
    if (cachedMap) {
        return cachedMap;
    }

    try {
        const cacheCanvas = document.createElement("canvas");
        cacheCanvas.width = MAP_COLUMNS * MAP_CELL_SIZE;
        cacheCanvas.height = MAP_ROWS * MAP_CELL_SIZE;
        const cacheContext = cacheCanvas.getContext("2d");
        if (!cacheContext) {
            return null;
        }
        drawStaticMap(cacheContext, !reducedEffects);
        if (reducedEffects) {
            lowQualityMapCache = cacheCanvas;
        } else {
            mapCache = cacheCanvas;
        }
        return cacheCanvas;
    } catch (error) {
        console.error("建立地圖快取失敗，改為即時繪製", error);
        return null;
    }
}

function setMapLowQuality(value) {
    mapLowQuality = Boolean(value);
}

function drawMap(ctx, timestamp = performance.now()) {
    const cache = ensureMapCache(ctx, mapLowQuality);
    if (cache) {
        ctx.drawImage(cache, 0, 0);
    } else {
        drawStaticMap(ctx, !mapLowQuality);
    }

    if (!mapLowQuality) {
        const start = mapPath[0];
        const end = mapPath[mapPath.length - 1];
        const pulse = 0.55 + Math.sin(timestamp * 0.0014) * 0.18;
        drawMapGlow(
            ctx,
            start.x * MAP_CELL_SIZE + MAP_CELL_SIZE / 2,
            start.y * MAP_CELL_SIZE + MAP_CELL_SIZE / 2,
            "#496f9d",
            0.34
        );
        drawMapGlow(
            ctx,
            end.x * MAP_CELL_SIZE + MAP_CELL_SIZE / 2,
            end.y * MAP_CELL_SIZE + MAP_CELL_SIZE / 2,
            "#a33b37",
            pulse
        );
    }
}

function pathToPixels() {
    return mapPath.map(({ x, y }) => ({
        x: x * MAP_CELL_SIZE + MAP_CELL_SIZE / 2,
        y: y * MAP_CELL_SIZE + MAP_CELL_SIZE / 2
    }));
}
