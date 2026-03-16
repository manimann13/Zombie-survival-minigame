class RoundManager {
    constructor(game, player, state) {
        this.game = game;
        this.player = player;
        this.state = state;
        this.minSpawn = 1;
        this.maxSpawn = 2;
        this.baseZombies = 2;
        this.heartTimer = this.randomRange(GAMEPLAY.heartSpawnMin, GAMEPLAY.heartSpawnMax);
        this.isRoundStarting = false;
        this.roundSpawnTimer = 0;
        this.bossPending = false;
        this.bossSpawnTimer = 0;
        this.bossZombieTimer = this.randomRange(GAMEPLAY.bossZombieSpawnMin, GAMEPLAY.bossZombieSpawnMax);
        this.bossSpawned = false;
    }

    update() {
        if (this.state.isGameOver || this.state.isMenu || this.state.isPaused) return;

        if (this.bossPending) {
            this.bossSpawnTimer -= this.game.clockTick;
            if (this.bossSpawnTimer <= 0) {
                this.bossPending = false;
                this.bossSpawned = true;
                this.spawnBoss();
            }
        } else if (this.isRoundStarting) {
            this.roundSpawnTimer -= this.game.clockTick;
            if (this.roundSpawnTimer <= 0) {
                this.isRoundStarting = false;
                this.spawnRound();
            }
        } else if (this.state.round === GAMEPLAY.bossRound || DEBUG.forceBossRound) {
            if (!this.bossSpawned) {
                this.bossSpawned = true;
                this.spawnBoss();
            }
            this.bossZombieTimer -= this.game.clockTick;
            if (this.bossZombieTimer <= 0) {
                this.spawnBossZombies();
                this.bossZombieTimer = this.randomRange(GAMEPLAY.bossZombieSpawnMin, GAMEPLAY.bossZombieSpawnMax);
            }
        } else {
            const aliveZombies = this.game.entities.filter(e => e && e.isZombie && !e.removeFromWorld).length;
            if (aliveZombies === 0) {
                this.beginRound();
            }
        }

        const player = this.state.playerRef;
        const lowHealth = player && player.health <= player.maxHealth * 0.5;
        const heartMin = lowHealth ? GAMEPLAY.heartSpawnMin * 0.6 : GAMEPLAY.heartSpawnMin;
        const heartMax = lowHealth ? GAMEPLAY.heartSpawnMax * 0.6 : GAMEPLAY.heartSpawnMax;
        this.heartTimer -= this.game.clockTick;
        if (this.heartTimer <= 0) {
            this.spawnPickup("heart");
            this.heartTimer = this.randomRange(heartMin, heartMax);
        }
    }

    beginRound() {
        this.state.round += 1;
        if (DEBUG.forceBossRound && this.state.round < GAMEPLAY.bossRound) {
            this.state.round = GAMEPLAY.bossRound;
        }
        if (DEBUG.endAfterOneRound && this.state.round > 1) {
            this.state.isGameOver = true;
            return;
        }
        if (!DEBUG.roundSimulator && this.state.round > GAMEPLAY.bossRound) {
            this.state.isGameOver = true;
            return;
        }
        this.isRoundStarting = true;
        this.roundSpawnTimer = GAMEPLAY.roundStartDelay;
        this.state.roundBannerTimer = GAMEPLAY.roundStartDelay;
        this.state.roundBannerDuration = GAMEPLAY.roundStartDelay;
        this.bossSpawned = false;

        if ((this.state.round === GAMEPLAY.bossRound || DEBUG.forceBossRound) && this.player) {
            this.player.health = this.player.maxHealth;
            this.player.refillAmmo();
            this.player.grenades += 3;
        }

        if (DEBUG.forceBossRound) {
            this.isRoundStarting = false;
            this.bossPending = false;
            this.bossSpawned = true;
            this.spawnBoss();
            this.spawnPickup("grenade");
        }
    }

    spawnRound() {
        const canvas = this.game.ctx.canvas;

        let total;
        if (DEBUG.forceZombieCount && DEBUG.forceZombieCount > 0) {
            total = DEBUG.forceZombieCount;
        } else {
            const added = this.randomInt(this.maxSpawn - this.minSpawn + 1) + this.minSpawn;
            total = (this.state.round === 1 ? this.baseZombies : added + this.state.prevRoundZombies);
        }
        this.state.prevRoundZombies = total;

        if (this.state.round === GAMEPLAY.bossRound || DEBUG.forceBossRound) {
            if (DEBUG.forceBossRound) {
                this.bossPending = false;
                this.bossSpawned = true;
                this.spawnBoss();
            } else {
                this.bossPending = true;
                this.bossSpawnTimer = GAMEPLAY.bossSpawnDelay;
            }
            this.spawnPickup("grenade");
            return;
        }

        const spawnPoints = this.getSpawnPoints(total, canvas.width, canvas.height, 60);
        for (let i = 0; i < spawnPoints.length; i++) {
            const p = spawnPoints[i];
            const bloodyChance = (DEBUG.forceAllZombieTypes || this.state.round >= 5) ? 0.35 : 0;
            const roboChance = (DEBUG.forceAllZombieTypes || this.state.round >= 10) ? 0.2 : 0;
            const r = Math.random();
            let type = "normal";
            if (r < roboChance) type = "robo";
            else if (r < roboChance + bloodyChance) type = "bloody";
            this.game.addEntity(new Zombie(this.game, this.player, canvas.width, canvas.height, this.state, p.x, p.y, type));
        }

        // pickups
        if (this.state.round === 1) {
            this.spawnPickup("shotgun");
        }
        this.spawnPickup("grenade");
    }

    spawnBoss() {
        const canvas = this.game.ctx.canvas;
        const spawn = this.getSpawnPoints(1, canvas.width, canvas.height, 60)[0];
        const x = spawn ? spawn.x : canvas.width * 0.5 - 120;
        const y = spawn ? spawn.y : -40;
        this.game.addEntity(new Boss(this.game, this.player, canvas.width, canvas.height, this.state, x, y));
    }

    spawnBossZombies() {
        const canvas = this.game.ctx.canvas;
        const count = 1;
        const spawnPoints = this.getSpawnPoints(count, canvas.width, canvas.height, 60);
        for (let i = 0; i < spawnPoints.length; i++) {
            const p = spawnPoints[i];
            const bloodyChance = 0.35;
            const roboChance = 0.2;
            const r = Math.random();
            let type = "normal";
            if (r < roboChance) type = "robo";
            else if (r < roboChance + bloodyChance) type = "bloody";
            this.game.addEntity(new Zombie(this.game, this.player, canvas.width, canvas.height, this.state, p.x, p.y, type));
        }
    }

    getSpawnPoints(count, width, height, offset) {
        const sides = ["top", "right", "bottom", "left"];
        const perSide = Math.floor(count / 4);
        let remainder = count % 4;
        const sideCounts = { top: perSide, right: perSide, bottom: perSide, left: perSide };
        while (remainder > 0) {
            const side = sides[this.randomInt(4)];
            sideCounts[side] += 1;
            remainder -= 1;
        }

        const points = [];
        const pushRandom = (side, n) => {
            for (let i = 0; i < n; i++) {
                if (side === "top") points.push({ x: Math.random() * width, y: -offset });
                if (side === "bottom") points.push({ x: Math.random() * width, y: height + offset });
                if (side === "left") points.push({ x: -offset, y: Math.random() * height });
                if (side === "right") points.push({ x: width + offset, y: Math.random() * height });
            }
        };

        pushRandom("top", sideCounts.top);
        pushRandom("right", sideCounts.right);
        pushRandom("bottom", sideCounts.bottom);
        pushRandom("left", sideCounts.left);

        return points;
    }

    randomInt(n) {
        return Math.floor(Math.random() * n);
    }

    randomRange(min, max) {
        return min + Math.random() * (max - min);
    }

    spawnPickup(type) {
        const canvas = this.game.ctx.canvas;
        const margin = 60;
        const x = margin + Math.random() * (canvas.width - margin * 2);
        const y = margin + Math.random() * (canvas.height - margin * 2);
        this.game.addEntity(new Pickup(this.game, type, x, y, this.state));
    }

    draw() {}
}
