class BossBeam {
    constructor(game, x, y, targetX, targetY, state) {
        this.game = game;
        this.state = state;
        this.x = x;
        this.y = y;
        this.radius = GAMEPLAY.bossBeamRadius;
        this.length = GAMEPLAY.bossBeamLength;
        this.speed = GAMEPLAY.bossBeamSpeed;
        const dx = targetX - x;
        const dy = targetY - y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        this.vx = (dx / dist) * this.speed;
        this.vy = (dy / dist) * this.speed;
        this.life = 1.2;
    }

    update() {
        if (this.state.isGameOver || this.state.isMenu) return;
        this.x += this.vx * this.game.clockTick;
        this.y += this.vy * this.game.clockTick;
        this.life -= this.game.clockTick;
        if (this.life <= 0) {
            this.removeFromWorld = true;
            return;
        }

        const player = this.state.playerRef;
        if (player) {
            const dx = player.x + player.width * 0.5 - this.x;
            const dy = player.y + player.height * 0.5 - this.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            if (distance < player.hitRadius + this.radius) {
                if (!DEBUG.playerInvincible) {
                    player.health -= GAMEPLAY.bossRangeDamage;
                    if (player.health <= 0) {
                        player.health = 0;
                        this.state.isGameOver = true;
                    }
                }
                this.removeFromWorld = true;
            }
        }
    }

    draw(ctx) {
        const vx = this.vx;
        const vy = this.vy;
        const len = this.length;
        const dist = Math.sqrt(vx * vx + vy * vy) || 1;
        const nx = vx / dist;
        const ny = vy / dist;
        const endX = this.x + nx * len;
        const endY = this.y + ny * len;

        ctx.save();
        ctx.strokeStyle = "rgba(140, 220, 255, 0.45)";
        ctx.lineWidth = this.radius * 2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(endX, endY);
        ctx.stroke();
        ctx.restore();
    }
}
