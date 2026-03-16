class Background {
    constructor(game) {
        this.game = game;
        this.image = ASSET_MANAGER.getAsset("assets/maps/map.png");
        this.layer = 0;
    }

    update() {}

    draw(ctx) {
        ctx.drawImage(this.image, 0, 0, 1200, 900);
    }
};
