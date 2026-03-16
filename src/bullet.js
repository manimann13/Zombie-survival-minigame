class Bullet {
    constructor(game, x, y, targetX, targetY, state, damage, speed) {
        this.game = game;
        this.state = state;
        this.x = x;
        this.y = y;
        this.radius = 4;
        this.speed = speed ?? 550;
        const dx = targetX - x;
        const dy = targetY - y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        this.vx = (dx / dist) * this.speed;
        this.vy = (dy / dist) * this.speed;
        const baseDamage = damage ?? 1;
        this.damage = DEBUG.zombieOneShot ? 9999 : baseDamage;
    }

    update() {
        this.x += this.vx * this.game.clockTick;
        this.y += this.vy * this.game.clockTick;

        const w = this.game.ctx.canvas.width;
        const h = this.game.ctx.canvas.height;
        if (this.x < -20 || this.x > w + 20 || this.y < -20 || this.y > h + 20) {
            this.removeFromWorld = true;
            return;
        }

        for (let i = 0; i < this.game.entities.length; i++) {
            const entity = this.game.entities[i];
            if (!entity || !entity.isZombie) continue;
            if (entity.removeFromWorld) continue;

            const dx = entity.x + entity.width * 0.5 - this.x;
            const dy = entity.y + entity.height * 0.5 - this.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            if (distance < entity.hitRadius + this.radius) {
                entity.health -= this.damage;
                this.removeFromWorld = true;
                if (entity.health <= 0) {
                    entity.removeFromWorld = true;
                    if (typeof entity.onDeath === "function") entity.onDeath();
                    this.state.score += 5;
                }
                return;
            }
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.fillStyle = "#111";
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}
