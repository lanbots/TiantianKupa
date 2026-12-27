var kupa;
(function (kupa) {
    /**
     * 镜头特效系统（System 层）
     * 负责受击/护盾破碎时的世界层屏幕震动，以及冲刺/Fever 期间的全屏速度线渲染。
     */
    var CameraEffectSystem = /** @class */ (function () {
        function CameraEffectSystem(worldLayer, fxLayer) {
            this.shakeIntensity = 0;
            this.speedLines = [];
            this.worldLayer = worldLayer;
            this.speedLineShape = new egret.Shape();
            fxLayer.addChild(this.speedLineShape);
            for (var i = 0; i < 16; i++) {
                this.speedLines.push({
                    x: Math.random() * kupa.GameConfig.STAGE_WIDTH,
                    y: 40 + Math.random() * (kupa.GameConfig.STAGE_HEIGHT - 80),
                    len: 70 + Math.random() * 140,
                    speed: 1400 + Math.random() * 800,
                    alpha: 0.25 + Math.random() * 0.45
                });
            }
        }
        /** 触发屏幕震动（取最大值叠加） */
        CameraEffectSystem.prototype.triggerShake = function (intensity) {
            this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
        };
        /** 更新震动衰减与速度线动画 */
        CameraEffectSystem.prototype.update = function (dt, showSpeedLines, isFever) {
            if (this.shakeIntensity > 0.1) {
                var ox = (Math.random() - 0.5) * 2 * this.shakeIntensity;
                var oy = (Math.random() - 0.5) * 2 * this.shakeIntensity;
                this.worldLayer.x = ox;
                this.worldLayer.y = oy;
                this.shakeIntensity *= Math.pow(0.05, dt);
            }
            else {
                this.shakeIntensity = 0;
                this.worldLayer.x = 0;
                this.worldLayer.y = 0;
            }
            var g = this.speedLineShape.graphics;
            g.clear();
            if (!showSpeedLines) {
                return;
            }
            var color = isFever ? 0xFDE047 : 0xFFFFFF;
            for (var i = 0; i < this.speedLines.length; i++) {
                var line = this.speedLines[i];
                line.x -= line.speed * dt;
                if (line.x + line.len < 0) {
                    line.x = kupa.GameConfig.STAGE_WIDTH + Math.random() * 200;
                    line.y = 40 + Math.random() * (kupa.GameConfig.STAGE_HEIGHT - 80);
                }
                g.beginFill(color, line.alpha);
                g.drawRoundRect(line.x, line.y, line.len, 3, 2);
                g.endFill();
            }
        };
        CameraEffectSystem.prototype.reset = function () {
            this.shakeIntensity = 0;
            this.worldLayer.x = 0;
            this.worldLayer.y = 0;
            this.speedLineShape.graphics.clear();
        };
        return CameraEffectSystem;
    }());
    kupa.CameraEffectSystem = CameraEffectSystem;
})(kupa || (kupa = {}));
