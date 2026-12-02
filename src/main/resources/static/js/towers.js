const TOWER_COST = 50;
const TOWER_RANGE = 140;
const TOWER_DAMAGE = 8;
const TOWER_COOLDOWN = 0.6;
const PROJECTILE_SPEED = 400;

const towers = [];
let projectiles = [];
let selectedTower = null;

class Tower {
    constructor(gridX, gridY, options = {}) {
        this.gridX = gridX;
        this.gridY = gridY;
        this.x = gridX * MAP_CELL_SIZE + MAP_CELL_SIZE / 2;
        this.y = gridY * MAP_CELL_SIZE + MAP_CELL_SIZE / 2;
        this.range = options.range ?? TOWER_RANGE;
        this.damage = options.damage ?? TOWER_DAMAGE;
        this.cooldown = options.cooldown ?? TOWER_COOLDOWN;
        this.cooldownTimer = 0;
    }

    draw(ctx, selected = false, alpha = 1) {
        if (selected) {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.range, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(205, 190, 145, ${0.12 * alpha})`;
            ctx.fill();
            ctx.strokeStyle = `rgba(205, 190, 145, ${0.48 * alpha})`;
            ctx.lineWidth = 1;
            ctx.stroke();
        }

        ctx.beginPath();
        ctx.moveTo(this.x, this.y - 22);
        ctx.lineTo(this.x + 19, this.y + 16);
        ctx.lineTo(this.x - 19, this.y + 16);
        ctx.closePath();
        ctx.fillStyle = `rgba(151, 119, 53, ${alpha})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(220, 188, 112, ${alpha})`;
        ctx.lineWidth = 2;
        ctx.stroke();
    }
}

class Projectile {
    constructor(tower, target) {
        this.x = tower.x;
        this.y = tower.y;
        this.target = target;
        this.damage = tower.damage;
        this.speed = PROJECTILE_SPEED;
    }

    update(dt) {
        if (this.target.dead || this.target.reachedEnd) {
            return "expired";
        }

        const dx = this.target.x - this.x;
        const dy = this.target.y - this.y;
        const distance = Math.hypot(dx, dy);
        const travelDistance = this.speed * dt;

        if (distance <= travelDistance || distance === 0) {
            this.target.hp -= this.damage;
            if (this.target.hp <= 0) {
                this.target.dead = true;
                return "killed";
            }
            return "hit";
        }

        this.x += (dx / distance) * travelDistance;
        this.y += (dy / distance) * travelDistance;
        return "active";
    }

    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = "#e6c988";
        ctx.fill();
    }
}

function updateTowers(dt, currentEnemies) {
    for (const tower of towers) {
        tower.cooldownTimer = Math.max(0, tower.cooldownTimer - dt);
        if (tower.cooldownTimer > 0) {
            continue;
        }

        const target = currentEnemies
            .filter((enemy) => !enemy.dead && !enemy.reachedEnd
                && Math.hypot(enemy.x - tower.x, enemy.y - tower.y) <= tower.range)
            .sort((a, b) => b.distanceTraveled - a.distanceTraveled)[0];

        if (target) {
            projectiles.push(new Projectile(tower, target));
            tower.cooldownTimer = tower.cooldown;
        }
    }

    let killedCount = 0;
    projectiles = projectiles.filter((projectile) => {
        const result = projectile.update(dt);
        if (result === "killed") {
            killedCount += 1;
        }
        return result === "active";
    });
    return killedCount;
}

function drawTowers(ctx) {
    towers.forEach((tower) => tower.draw(ctx, tower === selectedTower));
}

function drawProjectiles(ctx) {
    projectiles.forEach((projectile) => projectile.draw(ctx));
}

function drawTowerPreview(ctx, gridX, gridY, affordable) {
    const preview = new Tower(gridX, gridY);
    preview.draw(ctx, true, affordable ? 0.4 : 0.2);
}

function getTowerAt(gridX, gridY) {
    return towers.find((tower) => tower.gridX === gridX && tower.gridY === gridY);
}

function placeTower(gridX, gridY) {
    const tower = new Tower(gridX, gridY);
    towers.push(tower);
    selectedTower = tower;
    return tower;
}

function selectTower(tower) {
    selectedTower = tower;
}
