class Boss {
    constructor(game, player, canvasWidth, canvasHeight, state, spawnX, spawnY) {
        this.game = game;
        this.player = player;
        this.state = state;
        this.x = spawnX ?? canvasWidth * 0.5;
        this.y = spawnY ?? -40;
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;

        const walkImg = ASSET_MANAGER.getAsset("assets/sprites/boss/boss walk.png");
        const attackImg = ASSET_MANAGER.getAsset("assets/sprites/boss/boss attack.png");
        const walkFrameW = walkImg ? Math.floor(walkImg.width / 4) : 462;
        const walkFrameH = walkImg ? Math.floor(walkImg.height / 4) : 524;

        this.scale = GAMEPLAY.bossScale;
        this.width = walkFrameW * this.scale;
        this.height = walkFrameH * this.scale;
        this.hitRadius = 55;
        this.maxHealth = GAMEPLAY.bossHealth;
        this.health = this.maxHealth;
        this.isZombie = true;
        this.isBoss = true;
        this.faceRight = false;
        this.flipThreshold = 6;

        this.speed = GAMEPLAY.bossSpeed;
        this.meleeRange = GAMEPLAY.bossMeleeRange;
        this.meleeCooldown = GAMEPLAY.bossMeleeCooldown;
        this.meleeTimer = 0;

        this.rangeRange = GAMEPLAY.bossRangeRange;
        this.rangeCooldown = GAMEPLAY.bossRangeCooldown;
        this.rangeTimer = 0;

        const attackFrameW = attackImg ? Math.floor(attackImg.width / 4) : walkFrameW;
        const attackFrameH = attackImg ? Math.floor(attackImg.height / 4) : walkFrameH;
        const attackScale = this.width / attackFrameW;

        this.walkAnimator = new Animator(walkImg, 0, 0, walkFrameW, walkFrameH, 16, 0.08, this.scale, 4, 4);
        this.meleeAnimator = new Animator(attackImg, 0, 0, attackFrameW, attackFrameH, 16, 0.055, attackScale, 4, 4);
        this.animState = "walk";
        this.animTimer = 0;
    }

    update() {
        if (this.state.isGameOver || this.state.isMenu) return;

        const px = this.player.x + this.player.width * 0.5;
        const py = this.player.y + this.player.height * 0.5;
        const bx = this.x + this.width * 0.5;
        const by = this.y + this.height * 0.5;
        const dx = px - bx;
        const dy = py - by;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (dx > this.flipThreshold) this.faceRight = true;
        else if (dx < -this.flipThreshold) this.faceRight = false;

        if (this.meleeTimer > 0) this.meleeTimer -= this.game.clockTick;
        if (this.rangeTimer > 0) this.rangeTimer -= this.game.clockTick;
        if (this.animTimer > 0) this.animTimer -= this.game.clockTick;

        if (distance <= this.meleeRange && this.meleeTimer <= 0) {
            this.animState = "melee";
            this.meleeAnimator.reset();
            this.animTimer = this.meleeAnimator.totalTime;
            if (!DEBUG.playerInvincible) {
                this.player.health -= GAMEPLAY.bossMeleeDamage;
                if (this.player.health <= 0) {
                    this.player.health = 0;
                    this.state.isGameOver = true;
                }
            }
            this.meleeTimer = this.meleeCooldown;
        } else {
            if (this.animTimer <= 0) {
                this.animState = "walk";
                if (distance > this.meleeRange) {
                    this.x += (dx / distance) * this.speed * this.game.clockTick;
                    this.y += (dy / distance) * this.speed * this.game.clockTick;
                }
            }
            if (distance > this.meleeRange && distance <= this.rangeRange && this.rangeTimer <= 0) {
                if (Math.random() < 0.35) {
                    const startX = this.x + this.width * 0.5;
                    const startY = this.y + this.height * 0.5;
                    this.game.addEntity(new BossDashBullet(
                        this.game,
                        startX,
                        startY,
                        px,
                        py,
                        this.state,
                        GAMEPLAY.bossRangeDamage,
                        GAMEPLAY.bossBeamSpeed
                    ));
                    this.rangeTimer = this.rangeCooldown;
                } else {
                    this.rangeTimer = 0.2;
                }
            }
        }
    }

    draw(ctx) {
        const tick = (this.state.isPaused || this.state.isMenu) ? 0 : this.game.clockTick;
        const animator = this.animState === "melee" ? this.meleeAnimator : this.walkAnimator;
        const isMelee = this.animState === "melee";
        const scaleX = isMelee ? GAMEPLAY.bossMeleeScaleX : 1;
        const scaleY = isMelee ? GAMEPLAY.bossMeleeScaleY : 1;
        const extraW = isMelee ? GAMEPLAY.bossMeleeDeltaW : 0;
        const extraH = isMelee ? GAMEPLAY.bossMeleeDeltaH : 0;
        const drawW = this.width * scaleX + extraW;
        const drawH = this.height * scaleY + extraH;
        const centerX = this.x + this.width / 2;
        const offsetX = isMelee ? GAMEPLAY.bossMeleeOffsetX : 0;
        const offsetY = isMelee ? GAMEPLAY.bossMeleeOffsetY : 0;
        const drawX = centerX - drawW / 2 + offsetX;
        const walkOffsetY = isMelee ? 0 : -9;
        const drawY = this.y - (drawH - this.height) + offsetY + walkOffsetY;

        if (this.faceRight) {
            ctx.save();
            ctx.scale(-1, 1);
            const flipX = -(centerX + drawW / 2) - offsetX;
            animator.drawFrame(tick, ctx, flipX, drawY, drawW, drawH);
            ctx.restore();
        } else {
            animator.drawFrame(tick, ctx, drawX, drawY, drawW, drawH);
        }

        // boss health bar
        const barW = 260;
        const barH = 12;
        const barX = (ctx.canvas.width - barW) / 2;
        const barY = 20;
        const healthPct = Math.max(0, this.health / this.maxHealth);
        ctx.save();
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(barX - 2, barY - 2, barW + 4, barH + 4);
        ctx.fillStyle = "#6fa8dc";
        ctx.fillRect(barX, barY, barW * healthPct, barH);
        ctx.restore();

        if (DEBUG.showHitboxes) {
            ctx.save();
            ctx.strokeStyle = "rgba(0,255,255,0.9)";
            ctx.lineWidth = 3;
            const hitW = this.width * 0.6;
            const hitH = this.height * 0.85;
            const hitX = this.x + (this.width - hitW) / 2;
            const hitY = this.y + (this.height - hitH) / 2;
            ctx.strokeRect(hitX, hitY, hitW, hitH);
            ctx.restore();
        }
    }

    onDeath() {
        this.state.isVictory = true;
        this.state.isGameOver = true;
    }
}
