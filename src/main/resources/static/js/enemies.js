const enemyPath = pathToPixels();
let enemies = [];

class Enemy {
    constructor() {
        this.x = enemyPath[0].x;
        this.y = enemyPath[0].y;
        this.hp = 30;
        this.speed = 58;
        this.radius = 13;
        this.pathIndex = 0;
        this.distanceTraveled = 0;
        this.reachedEnd = false;
        this.dead = false;
    }

    update(dt) {
        let distance = this.speed * dt;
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

    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = "#a63d3d";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#d68b72";
        ctx.stroke();
    }
}

function spawnEnemy() {
    enemies.push(new Enemy());
}

function updateEnemies(dt) {
    enemies.forEach((enemy) => {
        if (!enemy.dead) {
            enemy.update(dt);
        }
    });
    const reachedCount = enemies.filter((enemy) => enemy.reachedEnd).length;
    enemies = enemies.filter((enemy) => !enemy.reachedEnd);
    return reachedCount;
}

function drawEnemies(ctx) {
    enemies.forEach((enemy) => enemy.draw(ctx));
}
