class Grenade {
    constructor(game, x, y, targetX, targetY, state) {
        this.game = game;
        this.state = state;
        this.x = x;
        this.y = y;
        this.radius = 6;
        this.speed = GAMEPLAY.grenadeSpeed;
        const dx = targetX - x;
        const dy = targetY - y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        this.vx = (dx / dist) * this.speed;
        this.vy = (dy / dist) * this.speed;
        this.fuse = 0.7;
        this.exploded = false;
    }

    update() {
        if (this.state.isGameOver || this.state.isMenu) return;
        this.x += this.vx * this.game.clockTick;
        this.y += this.vy * this.game.clockTick;
        this.fuse -= this.game.clockTick;
        if (this.fuse <= 0) {
            this.explode();
        }
    }

    explode() {
        if (this.exploded) return;
        this.exploded = true;
        const radius = GAMEPLAY.grenadeRadius;
        for (let i = 0; i < this.game.entities.length; i++) {
            const e = this.game.entities[i];
            if (!e || !e.isZombie || e.removeFromWorld) continue;
            const cx = e.x + e.width / 2;
            const cy = e.y + e.height / 2;
            const dx = cx - this.x;
            const dy = cy - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist <= radius) {
                e.health -= GAMEPLAY.grenadeDamage;
                if (e.health <= 0) {
                    e.removeFromWorld = true;
                    if (typeof e.onDeath === "function") e.onDeath();
                    this.state.score += 5;
                }
            }
        }
        this.removeFromWorld = true;
    }

    draw(ctx) {
        ctx.save();
        ctx.fillStyle = "#2f6b2f";
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        if (DEBUG.showHitboxes) {
            ctx.strokeStyle = "rgba(0,255,0,0.4)";
            ctx.beginPath();
            ctx.arc(this.x, this.y, GAMEPLAY.grenadeRadius, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.restore();
    }
}
