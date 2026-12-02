(() => {
    const particles = [];
    let maxParticles = 150;
    let lowQuality = false;

    function addParticle(particle) {
        if (particles.length >= maxParticles) {
            return;
        }
        particles.push(particle);
    }

    function randomBetween(min, max) {
        return min + Math.random() * (max - min);
    }

    function spawnSparks(x, y, color, count, speedMin, speedMax, sizeMin, sizeMax) {
        for (let index = 0; index < count; index += 1) {
            const angle = Math.random() * Math.PI * 2;
            const speed = randomBetween(speedMin, speedMax);
            addParticle({
                type: "spark",
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: randomBetween(sizeMin, sizeMax),
                color,
                life: randomBetween(0.3, 0.6),
                maxLife: 0.6
            });
        }
    }

    function spawnHit(x, y, color) {
        spawnSparks(x, y, color, 3 + Math.floor(Math.random() * 3), 24, 76, 1, 2.2);
    }

    function spawnDeath(x, y, color) {
        spawnSparks(x, y, color, 10 + Math.floor(Math.random() * 5), 30, 115, 1.5, 3);
        addParticle({
            type: "ring",
            x,
            y,
            radius: 5,
            growth: 68,
            lineWidth: 2,
            color,
            life: 0.42,
            maxLife: 0.42
        });
    }

    function spawnPlace(x, y) {
        addParticle({
            type: "ring",
            x,
            y,
            radius: 8,
            growth: 46,
            lineWidth: 2,
            color: "#c9a961",
            life: 0.5,
            maxLife: 0.5
        });
        spawnSparks(x, y, "#c9a961", 6, 12, 42, 1, 2);
    }

    function spawnExplosion(x, y) {
        addParticle({
            type: "ring",
            x,
            y,
            radius: 8,
            growth: 150,
            lineWidth: 3,
            color: "#b27648",
            life: 0.36,
            maxLife: 0.36
        });
    }

    function spawnFrost(x, y) {
        const count = 5;
        for (let index = 0; index < count; index += 1) {
            const angle = (Math.PI * 2 * index) / count + randomBetween(-0.2, 0.2);
            const speed = randomBetween(20, 58);
            addParticle({
                type: "crystal",
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: randomBetween(4, 7),
                angle,
                color: "#a9dce8",
                life: randomBetween(0.3, 0.48),
                maxLife: 0.48
            });
        }
    }

    function update(dt) {
        for (let index = particles.length - 1; index >= 0; index -= 1) {
            const particle = particles[index];
            particle.life -= dt;
            if (particle.life <= 0) {
                particles.splice(index, 1);
                continue;
            }

            particle.x += particle.vx * dt;
            particle.y += particle.vy * dt;
            if (particle.type !== "ring") {
                particle.vx *= 1 - Math.min(1, dt * 2.2);
                particle.vy *= 1 - Math.min(1, dt * 2.2);
            } else {
                particle.radius += particle.growth * dt;
            }
        }
    }

    function draw(ctx) {
        ctx.save();
        for (let index = 0; index < particles.length; index += 1) {
            const particle = particles[index];
            const alpha = Math.max(0, particle.life / particle.maxLife);
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = particle.color;
            ctx.fillStyle = particle.color;

            if (particle.type === "ring") {
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
                ctx.lineWidth = particle.lineWidth * alpha;
                ctx.stroke();
            } else if (particle.type === "crystal") {
                ctx.save();
                ctx.translate(particle.x, particle.y);
                ctx.rotate(particle.angle);
                ctx.beginPath();
                ctx.moveTo(0, -particle.size);
                ctx.lineTo(particle.size * 0.42, 0);
                ctx.lineTo(0, particle.size);
                ctx.lineTo(-particle.size * 0.42, 0);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            } else {
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, particle.size * alpha, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();
    }

    function setLowQuality(value) {
        lowQuality = Boolean(value);
        maxParticles = lowQuality ? 60 : 150;
        if (particles.length > maxParticles) {
            particles.splice(0, particles.length - maxParticles);
        }
    }

    function isLowQuality() {
        return lowQuality;
    }

    window.Effects = Object.freeze({
        spawnHit,
        spawnDeath,
        spawnPlace,
        spawnExplosion,
        spawnFrost,
        update,
        draw,
        setLowQuality,
        isLowQuality
    });

    window.safelyRunEffect = (callback) => {
        try {
            callback();
        } catch (error) {
            console.error("Canvas 特效執行失敗", error);
        }
    };
})();
