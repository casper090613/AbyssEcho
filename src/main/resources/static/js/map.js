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

function drawMap(ctx) {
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
}

function pathToPixels() {
    return mapPath.map(({ x, y }) => ({
        x: x * MAP_CELL_SIZE + MAP_CELL_SIZE / 2,
        y: y * MAP_CELL_SIZE + MAP_CELL_SIZE / 2
    }));
}
