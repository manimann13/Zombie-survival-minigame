class EnemyBullet {
    constructor(game, x, y, targetX, targetY, state, damage, speed) {
        this.game = game;
        this.state = state;
        this.x = x;
        this.y = y;
        this.radius = 4;
        this.speed = speed ?? 420;
        const dx = targetX - x;
        const dy = targetY - y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        this.vx = (dx / dist) * this.speed;
        this.vy = (dy / dist) * this.speed;
        this.damage = damage ?? 5;
    }

    update() {
        if (this.state.isGameOver || this.state.isMenu) return;
        this.x += this.vx * this.game.clockTick;
        this.y += this.vy * this.game.clockTick;

        const w = this.game.ctx.canvas.width;
        const h = this.game.ctx.canvas.height;
        if (this.x < -20 || this.x > w + 20 || this.y < -20 || this.y > h + 20) {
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
                    player.health -= this.damage;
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
        ctx.save();
        ctx.fillStyle = "#b30000";
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}
