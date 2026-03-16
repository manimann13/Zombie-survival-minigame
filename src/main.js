const gameEngine = new GameEngine();

const ASSET_MANAGER = new AssetManager();

ASSET_MANAGER.queueDownload("assets/maps/map.png");
ASSET_MANAGER.queueDownload("assets/sprites/player/walkright.png");
ASSET_MANAGER.queueDownload("assets/sprites/zombie/normalzombie.png");
ASSET_MANAGER.queueDownload("assets/sprites/zombie/bloodyzombie.png");
ASSET_MANAGER.queueDownload("assets/sprites/zombie/robozombie.png");
ASSET_MANAGER.queueDownload("assets/sprites/boss/boss walk.png");
ASSET_MANAGER.queueDownload("assets/sprites/boss/boss attack.png");
ASSET_MANAGER.queueDownload("assets/ui/main menu.png");
ASSET_MANAGER.queueDownload("assets/ui/pause screen.png");
ASSET_MANAGER.queueDownload("assets/ui/roundstart.png");
ASSET_MANAGER.queueDownload("assets/pickups/heart.png");
ASSET_MANAGER.queueDownload("assets/pickups/shotgun.png");
ASSET_MANAGER.queueDownload("assets/pickups/ar.png");
ASSET_MANAGER.queueDownload("assets/pickups/grenade.png");

const keys = {};

document.addEventListener("keydown", (event) => {
    keys[event.key.toLowerCase()] = true;
});

document.addEventListener("keyup", (event) => {
    keys[event.key.toLowerCase()] = false;
});

ASSET_MANAGER.downloadAll(() => {
	const canvas = document.getElementById("gameWorld");
	const ctx = canvas.getContext("2d");
	ctx.imageSmoothingEnabled = false;

    const gameState = {
        round: 0,
        score: 0,
        isGameOver: false,
        isVictory: false,
        roundBannerTimer: 0,
        prevRoundZombies: 0,
        isPaused: false,
        isMenu: true,
        isHelp: false,
        isInfo: false,
    };

    gameEngine.state = gameState;
    const player = new Player(gameEngine, keys, canvas.width, canvas.height, gameState);
    gameState.playerRef = player;

    document.addEventListener("keydown", (event) => {
        if (gameState.isMenu) return;
        const key = event.key.toLowerCase();
        if (key === "escape") {
            gameState.isPaused = !gameState.isPaused;
        }
        if (key >= "1" && key <= "5") {
            player.selectSlot(parseInt(key, 10));
        }
        if (key === "r") {
            player.refillAmmo();
        }
    });

    gameEngine.addEntity(new Hud(gameEngine, player, gameState));
	gameEngine.addEntity(player);
	gameEngine.addEntity(new Background(gameEngine));
    gameEngine.addEntity(new RoundManager(gameEngine, player, gameState));

	gameEngine.init(ctx);
	gameEngine.start();
});
