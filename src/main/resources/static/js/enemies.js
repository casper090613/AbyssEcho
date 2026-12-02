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
const ENEMY_HEALTH_BAR_HEIGHT = 4;

const enemyPath = pathToPixels();

function getHealthBarColor(ratio) {
    if (ratio > 0.6) {
        return "#68784a";
    }
    if (ratio >= 0.3) {
        return "#9c7a32";
    }
    return "#8f2f32";
}

function drawEnemyHealthBar(ctx, enemy) {
    if (enemy.type === "boss" || enemy.hp >= enemy.maxHp) {
        return;
    }

    const canvasWidth = MAP_COLUMNS * MAP_CELL_SIZE;
    const canvasHeight = MAP_ROWS * MAP_CELL_SIZE;
    const width = enemy.radius * 2;
    const x = Math.max(0, Math.min(canvasWidth - width, enemy.x - enemy.radius));
    const y = Math.max(0, Math.min(
        canvasHeight - ENEMY_HEALTH_BAR_HEIGHT,
        enemy.y - enemy.radius - 8 - ENEMY_HEALTH_BAR_HEIGHT
    ));
    const ratio = Math.max(0, Math.min(1, enemy.hp / enemy.maxHp));

    ctx.fillStyle = "#10131a";
    ctx.fillRect(x, y, width, ENEMY_HEALTH_BAR_HEIGHT);
    ctx.fillStyle = getHealthBarColor(ratio);
    ctx.fillRect(x, y, width * ratio, ENEMY_HEALTH_BAR_HEIGHT);
    ctx.strokeStyle = "#080a0e";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, Math.max(0, width - 1), ENEMY_HEALTH_BAR_HEIGHT - 1);
}

function drawBossHealthBar(ctx) {
    const boss = gameState.enemies.find(
        (enemy) => enemy.type === "boss" && !enemy.dead && !enemy.reachedEnd
    );
    if (!boss) {
        return;
    }

    const barWidth = 300;
    const barHeight = 8;
    const x = (MAP_COLUMNS * MAP_CELL_SIZE - barWidth) / 2;
    const panelX = x - 10;
    const panelY = 4;
    const ratio = Math.max(0, Math.min(1, boss.hp / boss.maxHp));

    ctx.save();
    ctx.fillStyle = "rgba(8, 11, 17, 0.94)";
    ctx.fillRect(panelX, panelY, barWidth + 20, 34);
    ctx.strokeStyle = "#77633a";
    ctx.lineWidth = 1;
    ctx.strokeRect(panelX + 0.5, panelY + 0.5, barWidth + 19, 33);
    ctx.font = "bold 12px sans-serif";
    ctx.fillStyle = "#e6c988";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("Abyss Lord", x, panelY + 10);
    ctx.textAlign = "right";
    ctx.fillText(`${Math.max(0, boss.hp)} / ${boss.maxHp}`, x + barWidth, panelY + 10);
    ctx.fillStyle = "#10131a";
    ctx.fillRect(x, panelY + 20, barWidth, barHeight);
    ctx.fillStyle = getHealthBarColor(ratio);
    ctx.fillRect(x, panelY + 20, barWidth * ratio, barHeight);
    ctx.strokeStyle = "#080a0e";
    ctx.strokeRect(x + 0.5, panelY + 20.5, barWidth - 1, barHeight - 1);
    ctx.restore();
}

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
        this.hitTimer = 0;
        this.heading = 0;
    }

    update(dt) {
        this.hitTimer = Math.max(0, this.hitTimer - dt);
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
            this.heading = Math.atan2(dy, dx);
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

    takeDamage(amount) {
        if (this.dead || this.reachedEnd) {
            return;
        }
        this.hitTimer = 0.08;
        this.hp -= amount;
        if (this.hp <= 0) {
            this.dead = true;
            AudioFx.play("kill");
            safelyRunEffect(() => Effects.spawnDeath(this.x, this.y, this.color));
        }
    }

    draw(ctx) {
        if (this.type === "runner") {
            if (!Effects.isLowQuality()) {
                ctx.save();
                ctx.globalAlpha = 0.2;
                ctx.strokeStyle = this.color;
                ctx.lineWidth = this.radius * 1.1;
                ctx.beginPath();
                ctx.moveTo(
                    this.x - Math.cos(this.heading) * this.radius * 2.8,
                    this.y - Math.sin(this.heading) * this.radius * 2.8
                );
                ctx.lineTo(this.x, this.y);
                ctx.stroke();
                ctx.restore();
            }
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate(this.heading);
            ctx.scale(1.45, 0.82);
            ctx.beginPath();
            ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
            ctx.fillStyle = this.color;
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = "#d68b72";
            ctx.stroke();
            ctx.restore();
            ctx.beginPath();
            ctx.arc(
                this.x + Math.cos(this.heading) * this.radius * 0.45,
                this.y + Math.sin(this.heading) * this.radius * 0.45,
                2,
                0,
                Math.PI * 2
            );
            ctx.fillStyle = "#f0d7b6";
            ctx.fill();
        } else if (this.type === "heavy") {
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate(Math.PI / 8);
            ctx.beginPath();
            for (let point = 0; point < 8; point += 1) {
                const angle = (Math.PI * 2 * point) / 8;
                const pointX = Math.cos(angle) * this.radius;
                const pointY = Math.sin(angle) * this.radius;
                if (point === 0) {
                    ctx.moveTo(pointX, pointY);
                } else {
                    ctx.lineTo(pointX, pointY);
                }
            }
            ctx.closePath();
            ctx.fillStyle = this.color;
            ctx.fill();
            ctx.lineWidth = 4;
            ctx.strokeStyle = "#29242a";
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(-this.radius * 0.55, 0);
            ctx.lineTo(this.radius * 0.55, 0);
            ctx.moveTo(0, -this.radius * 0.55);
            ctx.lineTo(0, this.radius * 0.55);
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = "#b08b69";
            ctx.stroke();
            ctx.restore();
        } else {
            const isBoss = this.type === "boss";
            if (isBoss) {
                const pulse = 0.55 + Math.sin(performance.now() * 0.004) * 0.2;
                ctx.save();
                ctx.globalAlpha = pulse;
                ctx.strokeStyle = "#a33b37";
                ctx.lineWidth = 3;
                ctx.shadowColor = "#b3292c";
                ctx.shadowBlur = 18;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.radius + 5, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fillStyle = this.color;
            ctx.fill();
            ctx.lineWidth = isBoss ? 3 : 2;
            ctx.strokeStyle = isBoss ? "#a35a53" : "#d68b72";
            ctx.stroke();
            if (!isBoss) {
                ctx.fillStyle = "#f0d7b6";
                ctx.beginPath();
                ctx.arc(this.x - this.radius * 0.3, this.y - this.radius * 0.12, 1.8, 0, Math.PI * 2);
                ctx.arc(this.x + this.radius * 0.3, this.y - this.radius * 0.12, 1.8, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.fillStyle = "#cb7263";
                ctx.beginPath();
                ctx.moveTo(this.x - this.radius * 0.72, this.y - this.radius * 0.55);
                ctx.lineTo(this.x - this.radius * 0.35, this.y - this.radius * 1.2);
                ctx.lineTo(this.x - this.radius * 0.16, this.y - this.radius * 0.5);
                ctx.moveTo(this.x + this.radius * 0.72, this.y - this.radius * 0.55);
                ctx.lineTo(this.x + this.radius * 0.35, this.y - this.radius * 1.2);
                ctx.lineTo(this.x + this.radius * 0.16, this.y - this.radius * 0.5);
                ctx.fill();
            }
        }

        if (this.hitTimer > 0) {
            ctx.save();
            ctx.globalAlpha = this.hitTimer / 0.08;
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        if (this.slowTimer > 0 && this.slowMultiplier < 1) {
            ctx.save();
            ctx.strokeStyle = "rgba(151, 218, 237, 0.78)";
            ctx.lineWidth = 2;
            ctx.shadowColor = "#87d4ec";
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius + 4, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        drawEnemyHealthBar(ctx, this);
        if (this.slowTimer > 0 && this.slowMultiplier < 1) {
            ctx.beginPath();
            ctx.arc(this.x + this.radius * 0.65, this.y - this.radius * 0.65, 3.5, 0, Math.PI * 2);
            ctx.fillStyle = "#9ed9e8";
            ctx.fill();
            ctx.strokeStyle = "#14232b";
            ctx.lineWidth = 1;
            ctx.stroke();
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
