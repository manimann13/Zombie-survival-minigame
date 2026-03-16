class Hud {
    constructor(game, player, state) {
        this.game = game;
        this.player = player;
        this.state = state;
        this.layer = 2;
        this.menuImage = ASSET_MANAGER.getAsset("assets/ui/main menu.png");
        this.pauseImage = ASSET_MANAGER.getAsset("assets/ui/pause screen.png");
        this.roundImage = ASSET_MANAGER.getAsset("assets/ui/roundstart.png");
        this.menuDecor = [];
        this.menuDecorSize = null;
    }

    update() {
        if (this.state.isMenu && this.game.click) {
            const layout = this.getMenuLayout();
            const { x, y } = this.game.click;
            const hit = (r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
            if ((this.state.isHelp || this.state.isInfo) && hit(layout.backBtn)) {
                this.state.isHelp = false;
                this.state.isInfo = false;
            } else if (!this.state.isHelp && !this.state.isInfo && hit(layout.startBtn)) {
                this.state.isMenu = false;
                this.state.isHelp = false;
                this.state.isInfo = false;
            } else if (!this.state.isHelp && !this.state.isInfo && hit(layout.helpBtn)) {
                this.state.isHelp = true;
                this.state.isInfo = false;
            } else if (!this.state.isHelp && !this.state.isInfo && hit(layout.infoBtn)) {
                this.state.isInfo = true;
                this.state.isHelp = false;
            }
            this.game.click = null;
        }
        if (this.state.isGameOver && (this.game.click || this.game.mouseDown)) {
            const point = this.game.click || this.game.mouse;
            if (!point) {
                this.game.click = null;
                this.game.mouseDown = false;
                return;
            }
            const layout = this.getGameOverLayout();
            const { x, y } = point;
            const hit = (r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
            if (hit(layout.restartBtn)) {
                this.resetGameToMenu();
            }
            this.game.click = null;
            this.game.mouseDown = false;
        }

        if (this.state.roundBannerTimer > 0 && !this.state.isPaused && !this.state.isMenu) {
            this.state.roundBannerTimer -= this.game.clockTick;
            if (this.state.roundBannerTimer < 0) this.state.roundBannerTimer = 0;
        }
    }

    draw(ctx) {
        const w = ctx.canvas.width;
        ctx.save();

        if (this.state.isMenu) {
            this.drawMenu(ctx);
            ctx.restore();
            return;
        }

        // Pause overlay
        if (this.state.isPaused && !this.state.isGameOver) {
            ctx.fillStyle = "rgba(0,0,0,0.45)";
            ctx.fillRect(0, 0, w, ctx.canvas.height);
            this.drawCenteredImage(ctx, this.pauseImage, w, ctx.canvas.height);
            ctx.restore();
            return;
        }

        // Round banner
        if (this.state.roundBannerTimer > 0 && !this.state.isGameOver) {
            const total = this.state.roundBannerDuration ?? 1;
            const elapsed = total - this.state.roundBannerTimer;
            const t = Math.max(0, Math.min(1, elapsed / total));
            const fadePortion = 0.3;
            let alpha;
            if (t < fadePortion) {
                alpha = t / fadePortion;
            } else if (t > 1 - fadePortion) {
                alpha = (1 - t) / fadePortion;
            } else {
                alpha = 1;
            }
            ctx.save();
            ctx.globalAlpha = alpha;
            this.drawCenteredImage(ctx, this.roundImage, w, ctx.canvas.height);
            ctx.fillStyle = "#ff3b30";
            ctx.font = "32px sans-serif";
            ctx.textAlign = "center";
            const label = this.state.round === GAMEPLAY.bossRound ? "BOSS FIGHT" : ("ROUND " + this.state.round);
            ctx.fillText(label, w / 2, ctx.canvas.height * 0.25);
            ctx.textAlign = "start";
            ctx.restore();
        }

        // Game over
        if (this.state.isGameOver) {
            ctx.fillStyle = "rgba(0,0,0,0.45)";
            ctx.fillRect(0, 0, w, ctx.canvas.height);
            ctx.fillStyle = "#fff";
            ctx.font = "36px sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(this.state.isVictory ? "Boss Defeated" : "Game Over", w / 2, ctx.canvas.height / 2 - 10);
            ctx.font = "20px sans-serif";
            ctx.fillText("Final Score: " + this.state.score, w / 2, ctx.canvas.height / 2 + 25);
            ctx.font = "18px sans-serif";
            ctx.fillText("Thank you for playing!", w / 2, ctx.canvas.height / 2 + 55);
            const layout = this.getGameOverLayout();
            this.drawMenuButton(ctx, layout.restartBtn, "Restart");
            ctx.textAlign = "start";
        }

        if (DEBUG.showFPS) {
            ctx.fillStyle = "#111";
            ctx.font = "12px sans-serif";
            const fps = this.game.clockTick > 0 ? Math.round(1 / this.game.clockTick) : 0;
            ctx.fillText("FPS: " + fps, w - 70, 18);
        }

        this.drawStatsTopLeft(ctx);
        this.drawInventory(ctx);

        ctx.restore();
    }

    drawStatsTopLeft(ctx) {
        const player = this.state.playerRef;
        if (!player) return;
        const lines = [
            "Score: " + this.state.score,
            "Round: " + (this.state.round === GAMEPLAY.bossRound ? "BOSS" : this.state.round),
            "AR Ammo: " + player.arAmmo,
            "Shotgun Ammo: " + player.shotgunAmmo,
            "Grenades: " + player.grenades,
        ];
        const lineH = 16;
        const textX = 16;
        const startY = 22;
        ctx.save();
        ctx.fillStyle = "#000";
        ctx.shadowColor = "rgba(0,0,0,0.85)";
        ctx.shadowBlur = 6;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;
        ctx.font = "16px sans-serif";
        ctx.textAlign = "left";
        ctx.shadowColor = "rgba(0,0,0,0.6)";
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 1;
        ctx.shadowOffsetY = 1;
        for (let i = 0; i < lines.length; i++) {
            ctx.fillText(lines[i], textX, startY + i * lineH);
        }
        ctx.restore();
    }

    getMenuLayout() {
        const canvas = this.game.ctx.canvas;
        const w = canvas.width;
        const h = canvas.height;
        const btnW = Math.min(240, w * 0.5);
        const btnH = 48;
        const cx = w / 2;
        const startY = h * 0.5 - 10;
        return {
            titleY: h * 0.25,
            startBtn: { x: cx - btnW / 2, y: startY, w: btnW, h: btnH },
            helpBtn: { x: cx - btnW / 2, y: startY + btnH + 14, w: btnW, h: btnH },
            infoBtn: { x: cx - btnW / 2, y: startY + (btnH + 14) * 2, w: btnW, h: btnH },
            backBtn: { x: cx - btnW / 2, y: startY + (btnH + 14) * 2, w: btnW, h: btnH },
        };
    }

    getGameOverLayout() {
        const canvas = this.game.ctx.canvas;
        const w = canvas.width;
        const h = canvas.height;
        const btnW = Math.min(240, w * 0.5);
        const btnH = 48;
        return {
            restartBtn: { x: w / 2 - btnW / 2, y: h / 2 + 80, w: btnW, h: btnH },
        };
    }

    resetGameToMenu() {
        const state = this.state;
        const player = state.playerRef;
        const canvas = this.game.ctx.canvas;
        for (let i = 0; i < this.game.entities.length; i++) {
            const e = this.game.entities[i];
            if (e && e.layer !== 2) {
                e.removeFromWorld = true;
            }
        }
        this.game.click = null;
        this.game.mouseDown = false;

        if (player) {
            player.resetForRound(canvas.width, canvas.height, 1);
            player.shootTimer = 0;
            player.grenadeTimer = 0;
            player.arAmmo = GAMEPLAY.startAmmoAR;
            player.shotgunAmmo = GAMEPLAY.startAmmoShotgun;
            player.grenades = 0;
            player.hasShotgun = false;
            player.selectedSlot = 1;
            player.setWeapon(WEAPONS.ar);
            if (player.keys) {
                Object.keys(player.keys).forEach(k => player.keys[k] = false);
            }
        }

        state.round = 0;
        state.score = 0;
        state.isGameOver = false;
        state.isVictory = false;
        state.prevRoundZombies = 0;
        state.roundBannerTimer = 0;
        state.roundBannerDuration = 0;
        state.isPaused = false;
        state.isMenu = true;
        state.isHelp = false;
        state.isInfo = false;

        if (player) {
            player.removeFromWorld = false;
            if (!this.game.entities.includes(player)) {
                this.game.addEntity(player);
            }
        }
        this.game.addEntity(new Background(this.game));
        this.game.addEntity(new RoundManager(this.game, player, state));
    }

    ensureMenuDecor() {
        const canvas = this.game.ctx.canvas;
        const sizeKey = canvas.width + "x" + canvas.height;
        if (this.menuDecorSize === sizeKey && this.menuDecor.length) return;
        this.menuDecorSize = sizeKey;
        this.menuDecor = [];
        const paths = [
            "assets/pickups/ar.png",
            "assets/pickups/shotgun.png",
            "assets/pickups/grenade.png",
            "assets/pickups/heart.png",
        ];
        const cols = 6;
        const rows = 3;
        const padX = canvas.width * 0.12;
        const padY = canvas.height * 0.16;
        const usableW = canvas.width - padX * 2;
        const usableH = canvas.height - padY * 2;
        const rand01 = (n) => {
            const x = Math.sin(n * 12.9898) * 43758.5453;
            return x - Math.floor(x);
        };
        let idx = 0;
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const path = paths[idx % paths.length];
                const cellW = usableW / cols;
                const cellH = usableH / rows;
                const jx = (rand01(idx + 1) - 0.5) * cellW * 0.35;
                const jy = (rand01(idx + 17) - 0.5) * cellH * 0.35;
                const x = padX + (c + 0.5) * cellW + jx;
                const y = padY + (r + 0.5) * cellH + jy;
                const decor = {
                    x,
                    y,
                    scale: 0.2 + rand01(idx + 33) * 0.08,
                    path,
                };
                const layout = this.getMenuLayout();
                const overlapsBtn =
                    x >= layout.startBtn.x - 40 &&
                    x <= layout.startBtn.x + layout.startBtn.w + 40 &&
                    y >= layout.startBtn.y - 60 &&
                    y <= layout.startBtn.y + layout.startBtn.h + 60;
                if (!(overlapsBtn && (path.includes("ar") || path.includes("shotgun")))) {
                    this.menuDecor.push(decor);
                }
                idx++;
            }
        }
    }

    drawMenu(ctx) {
        const w = ctx.canvas.width;
        const h = ctx.canvas.height;
        this.ensureMenuDecor();
        for (let i = 0; i < this.menuDecor.length; i++) {
            const d = this.menuDecor[i];
            const img = ASSET_MANAGER.getAsset(d.path);
            if (!img) continue;
            const ww = img.width * d.scale;
            const hh = img.height * d.scale;
            ctx.drawImage(img, d.x - ww / 2, d.y - hh / 2, ww, hh);
        }
        ctx.save();
        ctx.fillStyle = "rgba(0,0,0,0.5)";
        ctx.fillRect(0, 0, w, h);
        ctx.restore();

        const layout = this.getMenuLayout();
        ctx.fillStyle = "#fff";
        ctx.font = "36px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Zombie Survival", w / 2, layout.startBtn.y - 22);

        ctx.font = "20px sans-serif";
        ctx.fillStyle = "#fff";
        if (!this.state.isHelp && !this.state.isInfo) {
            this.drawMenuButton(ctx, layout.startBtn, "Start");
            this.drawMenuButton(ctx, layout.helpBtn, "Help");
            this.drawMenuButton(ctx, layout.infoBtn, "Info");
        } else {
            const panelW = Math.min(420, w * 0.7);
            const panelH = Math.min(125, h * 0.25);
            const panelX = w / 2 - panelW / 2;
            const panelY = layout.backBtn.y - 16 - panelH;
            ctx.fillStyle = "rgba(0,0,0,0.6)";
            ctx.fillRect(panelX, panelY, panelW, panelH);
            ctx.strokeStyle = "rgba(255,255,255,0.7)";
            ctx.strokeRect(panelX, panelY, panelW, panelH);
            ctx.fillStyle = "#fff";
            ctx.textAlign = "center";
            ctx.font = "16px sans-serif";
            const lines = this.state.isHelp ? [
                "WASD: Move",
                "Mouse: Shoot",
                "1-3: Select weapon",
                "R: Refill ammo",
                "Esc: Pause",
            ] : [
                "Survive the waves of zombies, pick up weapons",
                "and grenades, and stay alive as rounds get harder.",
                "Credits:",
                "Sprites made with AI.",
                "Used some AI assistance for code.",
                "Project by Mankirat Mann.",
            ];
            const lineH = 20;
            const startY = panelY + 22;
            for (let i = 0; i < lines.length; i++) {
                ctx.fillText(lines[i], panelX + panelW / 2, startY + i * lineH);
            }
            ctx.textAlign = "center";
            ctx.font = "20px sans-serif";
            this.drawMenuButton(ctx, layout.backBtn, "Back");
        }
        ctx.textAlign = "start";
        this.drawMenuScene(ctx);
    }

    drawMenuButton(ctx, rect, label) {
        const mouse = this.game.mouse;
        const isHover = mouse && mouse.x >= rect.x && mouse.x <= rect.x + rect.w && mouse.y >= rect.y && mouse.y <= rect.y + rect.h;
        const isDown = isHover && this.game.mouseDown;
        const lift = isDown ? 1 : isHover ? -2 : 0;
        const shadow = isDown ? 2 : 3;
        ctx.save();
        ctx.fillStyle = isHover ? "#1a1a1a" : "#111";
        ctx.fillRect(rect.x, rect.y + lift, rect.w, rect.h);
        ctx.strokeStyle = "rgba(255,255,255,0.85)";
        ctx.lineWidth = 2;
        ctx.strokeRect(rect.x, rect.y + lift, rect.w, rect.h);
        ctx.shadowColor = "rgba(0,0,0,0.5)";
        ctx.shadowBlur = shadow;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = shadow;
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + lift);
        ctx.textBaseline = "alphabetic";
        ctx.textAlign = "start";
        ctx.restore();
    }

    drawMenuScene(ctx) {
        const canvas = this.game.ctx.canvas;
        const w = canvas.width;
        const h = canvas.height;
        const baseX = w * 0.72;
        const baseY = h * 0.83;

        const zombieImg = ASSET_MANAGER.getAsset("assets/sprites/zombie/normalzombie.png");
        const playerImg = ASSET_MANAGER.getAsset("assets/sprites/player/walkright.png");
        if (!zombieImg || !playerImg) return;

        ctx.save();
        ctx.globalAlpha = 0.85;

        // player facing right
        const pScale = 0.308;
        const pW = 242 * pScale;
        const pH = 259 * pScale;
        const pX = baseX;
        const pY = baseY - pH + 24;
        ctx.drawImage(playerImg, 0, 0, 242, 259, pX, pY, pW, pH);

        // shotgun overlay removed

        // zombies facing left
        const zScale = 0.28;
        const zW = 242 * zScale;
        const zH = 259 * zScale;
        const zX = pX + pW + 50;
        const zY = baseY - zH + 10;
        const offsets = [
            { dx: 25, dy: -10 },
            { dx: 90, dy: -35 },
            { dx: 55, dy: 20 },
        ];
        for (let i = 0; i < offsets.length; i++) {
            const o = offsets[i];
            ctx.drawImage(zombieImg, 0, 0, 242, 259, zX + o.dx, zY + o.dy, zW, zH);
        }

        // shot lines removed
        ctx.restore();
    }

    drawInventory(ctx) {
        const player = this.state.playerRef;
        if (!player) return;
        const slotCount = 5;
        const slotW = 58;
        const slotH = 44;
        const padding = 8;
        const totalW = slotCount * slotW + (slotCount - 1) * padding;
        const x0 = ctx.canvas.width - totalW - 16;
        const y0 = ctx.canvas.height - slotH - 16;

        ctx.save();
        for (let i = 0; i < slotCount; i++) {
            const x = x0 + i * (slotW + padding);
            const y = y0;
            const slotNum = i + 1;
            ctx.fillStyle = player.selectedSlot === slotNum ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.6)";
            ctx.fillRect(x, y, slotW, slotH);
            ctx.strokeStyle = "#111";
            ctx.strokeRect(x, y, slotW, slotH);

            ctx.fillStyle = "#111";
            ctx.font = "12px sans-serif";
            ctx.fillText(String(slotNum), x + 4, y + 12);

            // icons and counts
            if (slotNum === 1) {
                this.drawSlotIcon(ctx, "assets/pickups/ar.png", x, y, slotW, slotH);
            } else if (slotNum === 2) {
                if (player.hasShotgun) {
                    this.drawSlotIcon(ctx, "assets/pickups/shotgun.png", x, y, slotW, slotH);
                }
            } else if (slotNum === 3) {
                this.drawSlotIcon(ctx, "assets/pickups/grenade.png", x, y, slotW, slotH);
            }
        }
        ctx.restore();
    }

    drawSlotIcon(ctx, assetPath, x, y, slotW, slotH) {
        const img = ASSET_MANAGER.getAsset(assetPath);
        if (!img) return;
        const scale = 0.18;
        const w = img.width * scale;
        const h = img.height * scale;
        const ix = x + (slotW - w) / 2;
        const iy = y + (slotH - h) / 2 + 2;
        ctx.drawImage(img, ix, iy, w, h);
    }

    drawCenteredImage(ctx, img, maxW, maxH) {
        if (!img) return;
        const iw = img.width;
        const ih = img.height;
        if (!iw || !ih) return;
        const scale = Math.min(maxW / iw, maxH / ih, 1);
        const w = iw * scale;
        const h = ih * scale;
        const x = (ctx.canvas.width - w) / 2;
        const y = (ctx.canvas.height - h) / 2;
        ctx.drawImage(img, x, y, w, h);
    }

}
