class Player {
    constructor(game, keys, canvasWidth, canvasHeight, state) {
        this.game = game;
        this.keys = keys;
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;
        this.state = state;

        this.scale = 0.35;
        this.width = 240 * this.scale;
        this.height = 259 * this.scale;
        this.hitRadius = 35;

        this.baseHealth = 100;
        this.maxHealth = this.baseHealth;
        this.health = this.maxHealth;

        this.weapon = WEAPONS.ar;
        this.shootCooldown = this.weapon.fireRate ?? GAMEPLAY.gunFireRate;
        this.shootTimer = 0;
        this.grenades = 0;
        this.grenadeTimer = 0;

        this.hasShotgun = false;
        this.selectedSlot = 1;
        this.arAmmo = GAMEPLAY.startAmmoAR;
        this.shotgunAmmo = GAMEPLAY.startAmmoShotgun;

        // player spawn location
        this.x = (canvasWidth - this.width) / 2;
        this.y = (canvasHeight - this.height) / 2;

        // initialize player from png
        this.animator = new Animator(
            ASSET_MANAGER.getAsset("assets/sprites/player/walkright.png"),
            0, 0,
            242, //frame width
            259, //frame height
            4, //total frames
            0.1,
            this.scale
        );
    };

    // needs to move player around with keyboard

    update() {
        if (this.state.isGameOver || this.state.isMenu) return;

        const speed = 180; // pixels per second
        if (this.keys['w']) this.y -= speed * this.game.clockTick; // move up
        if (this.keys['s']) this.y += speed * this.game.clockTick; // move down
        if (this.keys['a']) this.x -= speed * this.game.clockTick; // move left
        if (this.keys['d']) this.x += speed * this.game.clockTick; // move right

        if (!this.keys['w'] && !this.keys['s'] && !this.keys['a'] && !this.keys['d']) {
            this.animator.elapsedTime = 0;
        }

        // boundaries
        if (this.x < 0) this.x = 0;
        if (this.x > this.canvasWidth - this.width) this.x = this.canvasWidth - this.width;
        if (this.y < 0) this.y = 0;
        if (this.y > this.canvasHeight - this.height) this.y = this.canvasHeight - this.height;

        if (this.shootTimer > 0) this.shootTimer -= this.game.clockTick;
        if (this.grenadeTimer > 0) this.grenadeTimer -= this.game.clockTick;

        if (this.game.mouseDown && this.game.mouse && this.shootTimer <= 0) {
            const aimX = this.game.mouse.x;
            const aimY = this.game.mouse.y;
            const bulletX = this.x + this.width + 1;
            const bulletY = this.y + this.height / 2 - 15;

            if (this.selectedSlot === 3) {
                if (this.grenades > 0 && this.grenadeTimer <= 0) {
                    this.game.addEntity(new Grenade(this.game, bulletX, bulletY, aimX, aimY, this.state));
                    this.grenades -= 1;
                    this.grenadeTimer = GAMEPLAY.grenadeCooldown;
                }
            } else {
                if (this.canShoot()) {
                    this.fireWeapon(bulletX, bulletY, aimX, aimY);
                }
            }
        }
    };

    // no sprite animation yet just moving up down left right

    draw(ctx) {
        const tick = (this.state.isPaused || this.state.isMenu) ? 0 : this.game.clockTick;
        this.animator.drawFrame(tick, ctx, this.x, this.y);

        // mini health bar above player
        const barW = 50;
        const barH = 6;
        const barX = this.x + (this.width - barW) / 2 - 14;
        const barY = this.y - 10;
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
            const hitH = this.height * 0.85;
            const hitX = this.x + (this.width - hitW) / 2 - 10;
            const hitY = this.y + (this.height - hitH) / 2 - 2;
            ctx.save();
            ctx.strokeStyle = "rgba(0,255,0,0.6)";
            ctx.lineWidth = 2;
            ctx.strokeRect(hitX, hitY, hitW, hitH);
            ctx.restore();
        }

        // draw weapon sprite
        if (this.weapon && this.weapon.sprite && this.weapon.drawOverlay !== false) {
            const img = ASSET_MANAGER.getAsset(this.weapon.sprite);
            if (img) {
                const scale = this.weapon.scale ?? 1;
                const w = img.width * scale;
                const h = img.height * scale;
                const wx = this.x + this.weapon.offsetX;
                const wy = this.y + this.weapon.offsetY;
                ctx.drawImage(img, wx, wy, w, h);
            }
        }
    }

    resetForRound(canvasWidth, canvasHeight, round) {
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;
        this.maxHealth = Math.round(this.baseHealth * Math.pow(1.3, round - 1));
        this.health = this.maxHealth;
        this.x = (canvasWidth - this.width) / 2;
        this.y = (canvasHeight - this.height) / 2;
    }

    refillAmmo() {
        this.arAmmo = GAMEPLAY.startAmmoAR;
        this.shotgunAmmo = GAMEPLAY.startAmmoShotgun;
    }

    setWeapon(weapon) {
        if (!weapon) return;
        this.weapon = weapon;
        this.shootCooldown = weapon.fireRate ?? GAMEPLAY.gunFireRate;
    }

    selectSlot(n) {
        this.selectedSlot = n;
        if (n === 1) this.setWeapon(WEAPONS.ar);
        if (n === 2 && this.hasShotgun) this.setWeapon(WEAPONS.shotgun);
    }

    canShoot() {
        if (this.weapon === WEAPONS.ar) return this.arAmmo > 0;
        if (this.weapon === WEAPONS.shotgun) return this.shotgunAmmo >= 5;
        return true;
    }

    consumeAmmo() {
        if (this.weapon === WEAPONS.ar) this.arAmmo = Math.max(0, this.arAmmo - 1);
        if (this.weapon === WEAPONS.shotgun) this.shotgunAmmo = Math.max(0, this.shotgunAmmo - 5);
    }

    fireWeapon(bulletX, bulletY, aimX, aimY) {
        const pellets = this.weapon.pellets ?? 1;
        const spreadDeg = this.weapon.spreadDeg ?? 0;
        if (pellets <= 1 || spreadDeg === 0) {
            this.game.addEntity(new Bullet(
                this.game,
                bulletX,
                bulletY,
                aimX,
                aimY,
                this.state,
                this.weapon.damage,
                this.weapon.bulletSpeed
            ));
        } else {
            const baseAngle = Math.atan2(aimY - bulletY, aimX - bulletX);
            const spreadRad = (spreadDeg * Math.PI) / 180;
            for (let i = 0; i < pellets; i++) {
                const t = pellets === 1 ? 0 : (i / (pellets - 1)) * 2 - 1;
                const angle = baseAngle + t * (spreadRad / 2);
                const targetX = bulletX + Math.cos(angle) * 100;
                const targetY = bulletY + Math.sin(angle) * 100;
                this.game.addEntity(new Bullet(
                    this.game,
                    bulletX,
                    bulletY,
                    targetX,
                    targetY,
                    this.state,
                    this.weapon.damage,
                    this.weapon.bulletSpeed
                ));
            }
        }
        this.consumeAmmo();
        this.shootCooldown = this.weapon.fireRate ?? GAMEPLAY.gunFireRate;
        this.shootTimer = this.shootCooldown;
    }
    
}
