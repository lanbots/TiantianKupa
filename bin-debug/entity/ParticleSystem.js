var __extends = (this && this.__extends) || (function () {
    var extendStatics = function (d, b) {
        extendStatics = Object.setPrototypeOf ||
            ({ __proto__: [] } instanceof Array && function (d, b) { d.__proto__ = b; }) ||
            function (d, b) { for (var p in b) if (Object.prototype.hasOwnProperty.call(b, p)) d[p] = b[p]; };
        return extendStatics(d, b);
    };
    return function (d, b) {
        if (typeof b !== "function" && b !== null)
            throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() { this.constructor = d; }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
})();
var kupa;
(function (kupa) {
    /** 池化粒子节点（复用 fx_sparkle_png） */
    var ParticleItem = /** @class */ (function (_super) {
        __extends(ParticleItem, _super);
        function ParticleItem() {
            var _this = _super !== null && _super.apply(this, arguments) || this;
            _this.vx = 0;
            _this.vy = 0;
            _this.life = 0;
            _this.maxLife = 0.4;
            _this.gravity = 0;
            return _this;
        }
        ParticleItem.prototype.reset = function () {
            this.vx = 0;
            this.vy = 0;
            this.life = 0;
            this.maxLife = 0.4;
            this.gravity = 0;
            this.alpha = 1;
            this.scaleX = 1;
            this.scaleY = 1;
        };
        return ParticleItem;
    }(egret.Bitmap));
    /** 池化飘字节点 */
    var FloatingTextItem = /** @class */ (function (_super) {
        __extends(FloatingTextItem, _super);
        function FloatingTextItem() {
            var _this = _super !== null && _super.apply(this, arguments) || this;
            _this.vy = -60;
            _this.life = 0;
            _this.maxLife = 0.7;
            return _this;
        }
        FloatingTextItem.prototype.reset = function () {
            this.vy = -60;
            this.life = 0;
            this.maxLife = 0.7;
            this.alpha = 1;
            this.scaleX = 1;
            this.scaleY = 1;
            this.text = "";
        };
        return FloatingTextItem;
    }(egret.TextField));
    /**
     * 粒子与飘字特效管理器（Entity/FX 层）
     * 通过双 ObjectPool 管理高频短生命周期特效，防止吃金币与冲刺拖尾产生大量 GC。
     */
    var ParticleSystem = /** @class */ (function () {
        function ParticleSystem(layer) {
            this.layer = layer;
            this.particlePool = new kupa.ObjectPool(function () {
                var item = new ParticleItem(RES.getRes("fx_sparkle_png"));
                item.anchorOffsetX = 24;
                item.anchorOffsetY = 24;
                return item;
            }, 40);
            this.textPool = new kupa.ObjectPool(function () { return new FloatingTextItem(); }, 10);
        }
        /** 发射环形爆裂粒子（吃金币/道具/撞飞障碍） */
        ParticleSystem.prototype.emitBurst = function (x, y, color, count, speed) {
            if (count === void 0) { count = 10; }
            if (speed === void 0) { speed = 220; }
            for (var i = 0; i < count; i++) {
                var p = this.particlePool.acquire();
                var angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
                var spd = speed * (0.5 + Math.random() * 0.7);
                p.x = x;
                p.y = y;
                p.vx = Math.cos(angle) * spd;
                p.vy = Math.sin(angle) * spd;
                p.maxLife = 0.28 + Math.random() * 0.2;
                p.gravity = 420;
                var s = 0.28 + Math.random() * 0.26;
                p.scaleX = s;
                p.scaleY = s;
                this.setTint(p, color);
                this.layer.addChild(p);
            }
        };
        /** 发射落地扬尘粒子 */
        ParticleSystem.prototype.emitDust = function (x, y) {
            for (var i = 0; i < 4; i++) {
                var p = this.particlePool.acquire();
                p.x = x + (Math.random() - 0.5) * 16;
                p.y = y - Math.random() * 6;
                p.vx = -120 - Math.random() * 100;
                p.vy = -30 - Math.random() * 60;
                p.maxLife = 0.25 + Math.random() * 0.12;
                p.gravity = 80;
                var s = 0.26 + Math.random() * 0.18;
                p.scaleX = s;
                p.scaleY = s;
                this.setTint(p, 0xE2E8F0);
                this.layer.addChild(p);
            }
        };
        /** 发射极速冲刺/Fever 拖尾光斑 */
        ParticleSystem.prototype.emitDashTrail = function (x, y, color) {
            var p = this.particlePool.acquire();
            p.x = x - 18;
            p.y = y - 20 - Math.random() * 45;
            p.vx = -260 - Math.random() * 120;
            p.vy = (Math.random() - 0.5) * 40;
            p.maxLife = 0.22;
            p.gravity = 0;
            p.scaleX = 0.85;
            p.scaleY = 0.24;
            this.setTint(p, color);
            this.layer.addChild(p);
        };
        ParticleSystem.prototype.setTint = function (bmp, color) {
            if (bmp.tint !== undefined) {
                bmp.tint = color;
            }
        };
        /** 发射向上飘动的得分/提示文字 */
        ParticleSystem.prototype.emitFloatingText = function (x, y, msg, color) {
            if (color === void 0) { color = 0xFDE047; }
            var t = this.textPool.acquire();
            t.x = x - 70;
            t.y = y - 20;
            t.width = 140;
            t.textAlign = egret.HorizontalAlign.CENTER;
            t.size = 26;
            t.bold = true;
            t.textColor = color;
            t.stroke = 3;
            t.strokeColor = 0x0F172A;
            t.text = msg;
            t.vy = -75;
            t.maxLife = 0.72;
            this.layer.addChild(t);
        };
        /** 更新所有活跃粒子与飘字的生命周期 */
        ParticleSystem.prototype.update = function (dt) {
            var particles = this.particlePool.getActive();
            for (var i = particles.length - 1; i >= 0; i--) {
                var p = particles[i];
                p.life += dt;
                if (p.life >= p.maxLife) {
                    if (p.parent)
                        p.parent.removeChild(p);
                    this.particlePool.release(p);
                    continue;
                }
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.vy += p.gravity * dt;
                p.alpha = 1 - p.life / p.maxLife;
            }
            var texts = this.textPool.getActive();
            for (var i = texts.length - 1; i >= 0; i--) {
                var t = texts[i];
                t.life += dt;
                if (t.life >= t.maxLife) {
                    if (t.parent)
                        t.parent.removeChild(t);
                    this.textPool.release(t);
                    continue;
                }
                t.y += t.vy * dt;
                var progress = t.life / t.maxLife;
                t.alpha = progress > 0.5 ? 1 - (progress - 0.5) * 2 : 1;
            }
        };
        /** 清空并回收所有粒子与飘字 */
        ParticleSystem.prototype.clear = function () {
            this.particlePool.releaseAll(function (p) {
                if (p.parent)
                    p.parent.removeChild(p);
            });
            this.textPool.releaseAll(function (t) {
                if (t.parent)
                    t.parent.removeChild(t);
            });
        };
        return ParticleSystem;
    }());
    kupa.ParticleSystem = ParticleSystem;
})(kupa || (kupa = {}));
