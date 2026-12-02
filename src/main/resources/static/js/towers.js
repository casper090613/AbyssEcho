const TOWER_TYPES = {
    shadow: {
        name: "暗影箭塔",
        cost: 50,
        range: 140,
        damage: 8,
        cooldown: 0.6,
        shape: "triangle",
        attack: "single",
        color: "#977735"
    },
    abyss: {
        name: "深淵爆裂塔",
        cost: 90,
        range: 120,
        damage: 14,
        cooldown: 1.6,
        shape: "square",
        attack: "splash",
        splashRadius: 50,
        color: "#704b75"
    },
    frost: {
        name: "寒霜塔",
        cost: 70,
        range: 130,
        damage: 3,
        cooldown: 1.0,
        shape: "circle",
        attack: "frost",
        slowFactor: 0.4,
        slowDuration: 2,
        color: "#7896a3"
    }
};

const PROJECTILE_SPEED = 400;

class Tower {
    constructor(type, col, row) {
        this.type = type;
        this.col = col;
        this.row = row;
        this.x = col * MAP_CELL_SIZE + MAP_CELL_SIZE / 2;
        this.y = row * MAP_CELL_SIZE + MAP_CELL_SIZE / 2;
        this.definition = TOWER_TYPES[type];
        this.cooldownTimer = 0;
        this.fireFlash = 0;
    }

    draw(ctx, selected = false, alpha = 1) {
        if (selected) {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.definition.range, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(205, 190, 145, ${0.12 * alpha})`;
            ctx.fill();
            ctx.strokeStyle = `rgba(205, 190, 145, ${0.48 * alpha})`;
            ctx.lineWidth = 1;
            ctx.stroke();
        }

        ctx.save();
        const flash = Math.max(0, Math.min(1, this.fireFlash / 0.1));
        const scale = 1 + flash * 0.12;
        ctx.translate(this.x, this.y);
        ctx.scale(scale, scale);
        ctx.translate(-this.x, -this.y);
        ctx.shadowColor = this.definition.color;
        ctx.shadowBlur = 7 + flash * 18;

        ctx.beginPath();
        if (this.definition.shape === "triangle") {
            ctx.moveTo(this.x, this.y - 22);
            ctx.lineTo(this.x + 19, this.y + 16);
            ctx.lineTo(this.x - 19, this.y + 16);
            ctx.closePath();
        } else if (this.definition.shape === "square") {
            ctx.rect(this.x - 16, this.y - 16, 32, 32);
        } else {
            ctx.arc(this.x, this.y, 17, 0, Math.PI * 2);
        }
        ctx.fillStyle = this.definition.color;
        ctx.globalAlpha = alpha;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = `rgba(220, 188, 112, ${alpha})`;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = `rgba(12, 16, 24, ${alpha * 0.85})`;
        ctx.lineWidth = 1;
        if (this.definition.shape === "triangle") {
            ctx.beginPath();
            ctx.moveTo(this.x, this.y - 13);
            ctx.lineTo(this.x + 8, this.y + 7);
            ctx.lineTo(this.x - 8, this.y + 7);
            ctx.closePath();
            ctx.stroke();
        } else if (this.definition.shape === "square") {
            ctx.strokeRect(this.x - 8, this.y - 8, 16, 16);
            ctx.beginPath();
            ctx.moveTo(this.x - 12, this.y);
            ctx.lineTo(this.x + 12, this.y);
            ctx.moveTo(this.x, this.y - 12);
            ctx.lineTo(this.x, this.y + 12);
            ctx.stroke();
        } else {
            ctx.beginPath();
            ctx.arc(this.x, this.y, 8, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(this.x - 12, this.y);
            ctx.lineTo(this.x + 12, this.y);
            ctx.stroke();
        }
        ctx.restore();
    }
}

class Projectile {
    constructor(tower, target) {
        this.x = tower.x;
        this.y = tower.y;
        this.target = target;
        this.definition = tower.definition;
        this.speed = PROJECTILE_SPEED;
        this.previousX = tower.x;
        this.previousY = tower.y;
    }

    hit(enemies) {
        const hitX = this.target.x;
        const hitY = this.target.y;
        if (this.definition.attack === "splash") {
            AudioFx.play("boom");
            safelyRunEffect(() => Effects.spawnExplosion(hitX, hitY));
            enemies.forEach((enemy) => {
                if (!enemy.dead && !enemy.reachedEnd
                        && Math.hypot(enemy.x - hitX, enemy.y - hitY) <= this.definition.splashRadius) {
                    enemy.takeDamage(this.definition.damage);
                    safelyRunEffect(() => Effects.spawnHit(enemy.x, enemy.y, "#d08c53"));
                }
            });
        } else {
            if (this.definition.attack === "frost") {
                AudioFx.play("frost");
                safelyRunEffect(() => Effects.spawnFrost(hitX, hitY));
            }
            this.target.takeDamage(this.definition.damage);
            safelyRunEffect(() => Effects.spawnHit(hitX, hitY, this.definition.color));
            if (!this.target.dead && this.definition.attack === "frost") {
                this.target.applySlow(1 - this.definition.slowFactor, this.definition.slowDuration);
            }
        }
    }

    update(dt, enemies) {
        if (this.target.dead || this.target.reachedEnd) {
            return false;
        }

        const dx = this.target.x - this.x;
        const dy = this.target.y - this.y;
        const distance = Math.hypot(dx, dy);
        const travelDistance = this.speed * dt;
        if (distance <= travelDistance || distance === 0) {
            this.hit(enemies);
            return false;
        }

        this.previousX = this.x;
        this.previousY = this.y;
        this.x += (dx / distance) * travelDistance;
        this.y += (dy / distance) * travelDistance;
        return true;
    }

    draw(ctx) {
        if (!Effects.isLowQuality()) {
            ctx.save();
            ctx.globalAlpha = 0.34;
            ctx.strokeStyle = this.definition.color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(this.previousX, this.previousY);
            ctx.lineTo(this.x, this.y);
            ctx.stroke();
            ctx.restore();
        }
        ctx.beginPath();
        ctx.arc(this.x, this.y, 4, 0, Math.PI * 2);
        ctx.shadowColor = this.definition.color;
        ctx.shadowBlur = 8;
        ctx.fillStyle = this.definition.color;
        ctx.fill();
        ctx.shadowBlur = 0;
    }
}

function updateTowers(dt) {
    for (const tower of gameState.towers) {
        tower.cooldownTimer = Math.max(0, tower.cooldownTimer - dt);
        tower.fireFlash = Math.max(0, tower.fireFlash - dt);
        if (tower.cooldownTimer > 0) {
            continue;
        }

        const target = gameState.enemies
            .filter((enemy) => !enemy.dead && !enemy.reachedEnd
                && Math.hypot(enemy.x - tower.x, enemy.y - tower.y) <= tower.definition.range)
            .sort((a, b) => b.distanceTraveled - a.distanceTraveled)[0];

        if (target) {
            gameState.projectiles.push(new Projectile(tower, target));
            tower.fireFlash = 0.1;
            if (tower.definition.attack === "single") {
                AudioFx.play("shoot");
            }
            tower.cooldownTimer = tower.definition.cooldown;
        }
    }

    const aliveBefore = gameState.enemies.filter((enemy) => !enemy.dead).length;
    gameState.projectiles = gameState.projectiles.filter(
        (projectile) => projectile.update(dt, gameState.enemies)
    );
    const aliveAfter = gameState.enemies.filter((enemy) => !enemy.dead).length;
    return aliveBefore - aliveAfter;
}

function drawTowers(ctx) {
    gameState.towers.forEach((tower) => {
        tower.draw(ctx, tower === gameState.selectedTower);
    });
}

function drawProjectiles(ctx) {
    gameState.projectiles.forEach((projectile) => projectile.draw(ctx));
}

function drawTowerPreview(ctx, type, col, row, affordable) {
    new Tower(type, col, row).draw(ctx, true, affordable ? 0.4 : 0.2);
}

function getTowerAt(col, row) {
    return gameState.towers.find((tower) => tower.col === col && tower.row === row);
}

function placeTower(type, col, row) {
    const tower = new Tower(type, col, row);
    gameState.towers.push(tower);
    gameState.selectedTower = tower;
    return tower;
}

function selectTower(tower) {
    gameState.selectedTower = tower;
}
