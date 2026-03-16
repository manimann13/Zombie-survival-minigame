class Animator {
    constructor(spritesheet, xStart, yStart, width, height, frameCount, frameDuration, scale = 0.4, cols = null, rows = null) {
        Object.assign(this, {spritesheet, xStart, yStart, width, height, frameCount, frameDuration, scale, cols, rows });
    
        this.elapsedTime = 0;
        this.totalTime = frameCount * frameDuration;
    };

    drawFrame(tick, ctx, x, y, destW = null, destH = null) {
        this.elapsedTime += tick;
        if (this.elapsedTime > this.totalTime) this.elapsedTime -= this.totalTime;
        const frame = this.currentFrame();

        const cols = this.cols ?? this.frameCount;
        const row = this.rows ? Math.floor(frame / cols) : 0;
        const col = frame % cols;

        const dw = destW ?? (this.width * this.scale);
        const dh = destH ?? (this.height * this.scale);

        ctx.drawImage(this.spritesheet,
            this.xStart + this.width * col, this.yStart + this.height * row,
            this.width, this.height,
            x, y,
            dw, dh,
        )
    };
    
    currentFrame() {
        return Math.floor(this.elapsedTime / this.frameDuration);
    };

    isDone() {
        return (this.elapsedTime >= this.totalTime);
    };

    reset() {
        this.elapsedTime = 0;
    }
};
