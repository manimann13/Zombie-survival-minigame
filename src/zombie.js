const ZOMBIE_TYPES = {
    normal: {
        sprite: "assets/sprites/zombie/normalzombie.png",
        cols: 4,
        rows: 4,
        frames: 4,
        speed: GAMEPLAY.zombieSpeed,
        damage: GAMEPLAY.zombieDamage,
    },
    bloody: {
        sprite: "assets/sprites/zombie/bloodyzombie.png",
        cols: 4,
        rows: 4,
        frames: 4,
        speed: GAMEPLAY.bloodyZombieSpeed,
        damage: GAMEPLAY.bloodyZombieDamage,
    },
    robo: {
        sprite: "assets/sprites/zombie/robozombie.png",
        cols: 4,
        rows: 4,
        frames: 4,
        speed: GAMEPLAY.roboZombieSpeed,
        damage: GAMEPLAY.roboZombieDamage,
    },
};

class Zombie {
    constructor(game, player, canvasWidth, canvasHeight, state, spawnX, spawnY, type = "normal") {
        this.game = game;
        this.player = player;
        this.state = state;
        this.type = type;
        // zombie spawn location
        this.x = spawnX ?? 700;
        this.y = spawnY ?? 700;
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;

        const def = ZOMBIE_TYPES[this.type] ?? ZOMBIE_TYPES.normal;
        const sprite = ASSET_MANAGER.getAsset(def.sprite);
        const frameW = sprite ? Math.floor(sprite.width / def.cols) : 209;
        const frameH = sprite ? Math.floor(sprite.height / def.rows) : 270;
        const baseH = 270;
        this.scale = (baseH * 0.35) / frameH;
        this.width = frameW * this.scale;
        this.height = frameH * this.scale;
        this.hitRadius = 30;
        this.maxHealth = 10;
        this.health = this.maxHealth;
        this.isZombie = true;
        this.attackCooldown = 0.6;
        this.attackTimer = 0;
        this.damage = def.damage;
        this.attackRange = 40;
        this.faceRight = false;
        this.flipThreshold = 6;
        this.speed = def.speed;

        this.shootTimer = 0;

        // initialize zombie from png
        this.animator = new Animator(
            sprite,
            0, 0,
            frameW,
            frameH,
            def.frames,
            0.1,
            this.scale
        );
    };

    // zombie follows the player

    update() {
        if (this.state.isGameOver || this.state.isMenu) return;

        const speed = this.speed; // pixels per second (slower than player)
        const separationRadius = 90;
        const separationStrength = 120;

        // calculate direction to player
        const px = this.player.x + this.player.width * 0.5;
        const py = this.player.y + this.player.height * 0.5;
        const zx = this.x + this.width * 0.5;
        const zy = this.y + this.height * 0.5;
        const dx = px - zx;
        const dy = py - zy;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (dx > this.flipThreshold) this.faceRight = true;
        else if (dx < -this.flipThreshold) this.faceRight = false;

        // normalize and move towards player
        if (distance > this.attackRange) {
            this.x += (dx / distance) * speed * this.game.clockTick;
            this.y += (dy / distance) * speed * this.game.clockTick;
        }

        // simple separation so zombies don't stack
        for (let i = 0; i < this.game.entities.length; i++) {
            const other = this.game.entities[i];
            if (!other || other === this || !other.isZombie) continue;
            const ox = other.x + other.width * 0.5;
            const oy = other.y + other.height * 0.5;
            const cx = this.x + this.width * 0.5;
            const cy = this.y + this.height * 0.5;
            const sdx = cx - ox;
            const sdy = cy - oy;
            const sd = Math.sqrt(sdx * sdx + sdy * sdy);
            if (sd > 0 && sd < separationRadius) {
                const push = (separationRadius - sd) / separationRadius;
                this.x += (sdx / sd) * separationStrength * push * this.game.clockTick;
                this.y += (sdy / sd) * separationStrength * push * this.game.clockTick;
            }
        }

        if (this.attackTimer > 0) this.attackTimer -= this.game.clockTick;
        if (this.shootTimer > 0) this.shootTimer -= this.game.clockTick;
        if (distance < this.hitRadius + this.player.hitRadius && this.attackTimer <= 0) {
            if (!DEBUG.playerInvincible) {
                this.player.health -= this.damage;
                if (this.player.health <= 0) {
                    this.player.health = 0;
                    this.state.isGameOver = true;
                }
            }
            this.attackTimer = this.attackCooldown;
        }

        if (this.type === "robo" && this.shootTimer <= 0) {
            const bulletX = this.x + this.width * 0.5;
            const bulletY = this.y + this.height * 0.5;
            const targetX = this.player.x + this.player.width * 0.5;
            const targetY = this.player.y + this.player.height * 0.5;
            this.game.addEntity(new EnemyBullet(
                this.game,
                bulletX,
                bulletY,
                targetX,
                targetY,
                this.state,
                GAMEPLAY.roboBulletDamage,
                GAMEPLAY.roboBulletSpeed
            ));
            this.shootTimer = GAMEPLAY.roboShootCooldown;
        }
    };

    draw(ctx) {
        const tick = (this.state.isPaused || this.state.isMenu) ? 0 : this.game.clockTick;
        if (this.faceRight) {
            ctx.save();
            ctx.scale(-1, 1);
            const drawX = -(this.x + this.width);
            this.animator.drawFrame(tick, ctx, drawX, this.y);
            ctx.restore();
        } else {
            this.animator.drawFrame(tick, ctx, this.x, this.y);
        }

        // mini health bar above zombie
        const barW = 40;
        const barH = 5;
        const barX = this.x + (this.width - barW) / 2 - 6;
        const barY = this.y - 8;
        const healthPct = Math.max(0, this.health / this.maxHealth);
        ctx.save();
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
        ctx.fillStyle = healthPct > 0.5 ? "#3a8f3a" : healthPct > 0.25 ? "#cfa21a" : "#c0392b";
        ctx.fillRect(barX, barY, barW * healthPct, barH);
        ctx.restore();

        if (DEBUG.showHitboxes) {
            // debug hitbox
            const hitW = this.width * 0.6;
            const hitH = this.height * 0.85 + 7;
            const hitX = this.x + (this.width - hitW) / 2 - 6;
            const hitY = this.y + (this.height - hitH) / 2 - 2;
            ctx.save();
            ctx.strokeStyle = "rgba(255,0,0,0.6)";
            ctx.lineWidth = 2;
            ctx.strokeRect(hitX, hitY, hitW, hitH);
            ctx.restore();
        }
    }
    
}
