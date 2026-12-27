namespace kupa {

    interface SpeedLine {
        x: number;
        y: number;
        len: number;
        speed: number;
        alpha: number;
    }

    /**
     * 镜头特效系统（System 层）
     * 负责受击/护盾破碎时的世界层屏幕震动，以及冲刺/Fever 期间的全屏速度线渲染。
     */
    export class CameraEffectSystem {
        private worldLayer: egret.DisplayObjectContainer;
        private speedLineShape: egret.Shape;
        private shakeIntensity: number = 0;
        private speedLines: SpeedLine[] = [];

        public constructor(worldLayer: egret.DisplayObjectContainer, fxLayer: egret.DisplayObjectContainer) {
            this.worldLayer = worldLayer;
            this.speedLineShape = new egret.Shape();
            fxLayer.addChild(this.speedLineShape);

            for (let i = 0; i < 16; i++) {
                this.speedLines.push({
                    x: Math.random() * GameConfig.STAGE_WIDTH,
                    y: 40 + Math.random() * (GameConfig.STAGE_HEIGHT - 80),
                    len: 70 + Math.random() * 140,
                    speed: 1400 + Math.random() * 800,
                    alpha: 0.25 + Math.random() * 0.45
                });
            }
        }

        /** 触发屏幕震动（取最大值叠加） */
        public triggerShake(intensity: number): void {
            this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
        }

        /** 更新震动衰减与速度线动画 */
        public update(dt: number, showSpeedLines: boolean, isFever: boolean): void {
            if (this.shakeIntensity > 0.1) {
                const ox = (Math.random() - 0.5) * 2 * this.shakeIntensity;
                const oy = (Math.random() - 0.5) * 2 * this.shakeIntensity;
                this.worldLayer.x = ox;
                this.worldLayer.y = oy;
                this.shakeIntensity *= Math.pow(0.05, dt);
            } else {
                this.shakeIntensity = 0;
                this.worldLayer.x = 0;
                this.worldLayer.y = 0;
            }

            const g = this.speedLineShape.graphics;
            g.clear();
            if (!showSpeedLines) {
                return;
            }

            const color = isFever ? 0xFDE047 : 0xFFFFFF;
            for (let i = 0; i < this.speedLines.length; i++) {
                const line = this.speedLines[i];
                line.x -= line.speed * dt;
                if (line.x + line.len < 0) {
                    line.x = GameConfig.STAGE_WIDTH + Math.random() * 200;
                    line.y = 40 + Math.random() * (GameConfig.STAGE_HEIGHT - 80);
                }
                g.beginFill(color, line.alpha);
                g.drawRoundRect(line.x, line.y, line.len, 3, 2);
                g.endFill();
            }
        }

        public reset(): void {
            this.shakeIntensity = 0;
            this.worldLayer.x = 0;
            this.worldLayer.y = 0;
            this.speedLineShape.graphics.clear();
        }
    }
}
