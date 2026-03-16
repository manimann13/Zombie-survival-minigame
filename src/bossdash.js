class BossDashBullet {
    constructor(game, x, y, targetX, targetY, state, damage, speed) {
        this.game = game;
        this.state = state;
        this.x = x;
        this.y = y;
        this.radius = 6;
        this.speed = speed ?? GAMEPLAY.bossBeamSpeed;
        const dx = targetX - x;
        const dy = targetY - y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        this.vx = (dx / dist) * this.speed;
        this.vy = (dy / dist) * this.speed;
        this.damage = damage ?? GAMEPLAY.bossRangeDamage;
        this.length = 36;
        this.thickness = 4;
        this.life = 1.1;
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
        const angle = Math.atan2(this.vy, this.vx);
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(angle);
        ctx.strokeStyle = "rgba(150, 215, 255, 0.85)";
        ctx.lineWidth = this.thickness;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-this.length / 2, 0);
        ctx.lineTo(this.length / 2, 0);
        ctx.stroke();
        ctx.restore();
    }
}
