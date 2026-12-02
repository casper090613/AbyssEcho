const ENEMY_TYPES = {
    grunt: { name: "小怪", hp: 30, speed: 60, radius: 13, color: "#a63d3d" },
    runner: { name: "快速怪", hp: 20, speed: 110, radius: 10, color: "#bd6944" },
    heavy: { name: "重甲怪", hp: 120, speed: 40, radius: 17, color: "#68464b" },
    boss: { name: "Abyss Lord", hp: 1500, speed: 35, radius: 25, color: "#4b1018", scalesHp: false }
};

const WAVE_DEFINITIONS = [
    { spawns: [{ type: "grunt", count: 4 }] },
    { spawns: [{ type: "grunt", count: 5 }, { type: "runner", count: 1 }] },
    { spawns: [{ type: "grunt", count: 6 }, { type: "runner", count: 2 }] },
    { spawns: [{ type: "grunt", count: 6 }, { type: "runner", count: 3 }, { type: "heavy", count: 1 }] },
    { spawns: [{ type: "grunt", count: 7 }, { type: "runner", count: 3 }, { type: "heavy", count: 1 }] },
    { spawns: [{ type: "grunt", count: 7 }, { type: "runner", count: 4 }, { type: "heavy", count: 2 }] },
    { spawns: [{ type: "grunt", count: 8 }, { type: "runner", count: 4 }, { type: "heavy", count: 2 }] },
    { spawns: [{ type: "grunt", count: 8 }, { type: "runner", count: 5 }, { type: "heavy", count: 3 }] },
    { spawns: [{ type: "grunt", count: 9 }, { type: "runner", count: 5 }, { type: "heavy", count: 3 }] },
    { spawns: [{ type: "grunt", count: 9 }, { type: "runner", count: 6 }, { type: "heavy", count: 4 }] },
    { spawns: [{ type: "grunt", count: 10 }, { type: "runner", count: 6 }, { type: "heavy", count: 4 }] },
    { spawns: [{ type: "grunt", count: 10 }, { type: "runner", count: 7 }, { type: "heavy", count: 5 }] },
    { spawns: [{ type: "grunt", count: 11 }, { type: "runner", count: 7 }, { type: "heavy", count: 5 }] },
    { spawns: [{ type: "grunt", count: 11 }, { type: "runner", count: 8 }, { type: "heavy", count: 6 }] },
    { spawns: [{ type: "boss", count: 1 }, { type: "grunt", count: 6 }] }
];

const ENEMY_SPAWN_INTERVAL = 1.1;
const ENEMY_HP_GROWTH = 1.08;

const enemyPath = pathToPixels();

class Enemy {
    constructor(type, wave) {
        const definition = ENEMY_TYPES[type];
        this.type = type;
        this.x = enemyPath[0].x;
        this.y = enemyPath[0].y;
        this.hp = Math.round(definition.hp
            * (definition.scalesHp === false ? 1 : ENEMY_HP_GROWTH ** (wave - 1)));
        this.maxHp = this.hp;
        this.speed = definition.speed;
        this.radius = definition.radius;
        this.color = definition.color;
        this.pathIndex = 0;
        this.distanceTraveled = 0;
        this.reachedEnd = false;
        this.dead = false;
        this.slowTimer = 0;
        this.slowMultiplier = 1;
    }

    update(dt) {
        const slowMultiplier = this.slowMultiplier;
        const slowedTime = Math.min(this.slowTimer, dt);
        const normalTime = dt - slowedTime;
        this.slowTimer = Math.max(0, this.slowTimer - dt);
        if (this.slowTimer === 0) {
            this.slowMultiplier = 1;
        }
        let distance = this.speed * (slowedTime * slowMultiplier + normalTime);

        while (distance > 0 && this.pathIndex < enemyPath.length - 1) {
            const next = enemyPath[this.pathIndex + 1];
            const dx = next.x - this.x;
            const dy = next.y - this.y;
            const segmentDistance = Math.hypot(dx, dy);

            if (distance >= segmentDistance) {
                this.x = next.x;
                this.y = next.y;
                this.pathIndex += 1;
                this.distanceTraveled += segmentDistance;
                distance -= segmentDistance;
            } else {
                this.x += (dx / segmentDistance) * distance;
                this.y += (dy / segmentDistance) * distance;
                this.distanceTraveled += distance;
                distance = 0;
            }
        }

        if (this.pathIndex >= enemyPath.length - 1) {
            this.reachedEnd = true;
        }
    }

    applySlow(multiplier, duration) {
        this.slowMultiplier = multiplier;
        this.slowTimer = duration;
    }

    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        ctx.lineWidth = this.type === "boss" ? 3 : 2;
        ctx.strokeStyle = this.type === "boss" ? "#a35a53" : "#d68b72";
        ctx.stroke();

        if (this.type === "boss") {
            const barWidth = 56;
            const barY = this.y - this.radius - 10;
            ctx.fillStyle = "#16090d";
            ctx.fillRect(this.x - barWidth / 2, barY, barWidth, 5);
            ctx.fillStyle = "#a63d3d";
            ctx.fillRect(this.x - barWidth / 2, barY, barWidth * (this.hp / this.maxHp), 5);
        }
    }
}

function spawnEnemy(type, wave) {
    gameState.enemies.push(new Enemy(type, wave));
}

function updateEnemies(dt) {
    gameState.enemies.forEach((enemy) => {
        if (!enemy.dead) {
            enemy.update(dt);
        }
    });

    const reachedCount = gameState.enemies.filter((enemy) => enemy.reachedEnd).length;
    gameState.enemies = gameState.enemies.filter((enemy) => !enemy.reachedEnd);
    return reachedCount;
}

function drawEnemies(ctx) {
    gameState.enemies.forEach((enemy) => {
        if (!enemy.dead) {
            enemy.draw(ctx);
        }
    });
}
