class Pickup {
    constructor(game, type, x, y, state) {
        this.game = game;
        this.type = type;
        this.x = x;
        this.y = y;
        this.state = state;
        this.isPickup = true;
        this.radius = 28;
        this.scale = GAMEPLAY.pickupScale;

        const assetMap = {
            heart: "assets/pickups/heart.png",
            shotgun: "assets/pickups/shotgun.png",
            grenade: "assets/pickups/grenade.png",
            ar: "assets/pickups/ar.png",
        };
        this.image = ASSET_MANAGER.getAsset(assetMap[type]);
        this.width = this.image ? this.image.width * this.scale : 0;
        this.height = this.image ? this.image.height * this.scale : 0;
    }

    update() {
        if (this.state.isGameOver || this.state.isMenu) return;
        const player = this.state.playerRef;
        if (!player) return;
        const px = player.x + player.width / 2;
        const py = player.y + player.height / 2;
        const cx = this.x + this.width / 2;
        const cy = this.y + this.height / 2;
        const dx = px - cx;
        const dy = py - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < this.radius + player.hitRadius) {
            this.applyPickup(player);
            this.removeFromWorld = true;
        }
    }

    applyPickup(player) {
        if (this.type === "heart") {
            player.health = Math.min(player.maxHealth, player.health + GAMEPLAY.heartHealAmount);
        } else if (this.type === "shotgun") {
            player.hasShotgun = true;
            player.setWeapon(WEAPONS.shotgun);
        } else if (this.type === "grenade") {
            player.grenades += 1;
        } else if (this.type === "ar") {
            player.setWeapon(WEAPONS.ar);
        }
    }

    draw(ctx) {
        if (!this.image) return;
        const w = this.image.width * this.scale;
        const h = this.image.height * this.scale;
        ctx.drawImage(this.image, this.x, this.y, w, h);
    }
}
