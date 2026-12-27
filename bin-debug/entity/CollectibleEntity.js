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
    /**
     * 收集物与道具实体类（Entity 层）
     *
     * 包含：COIN（金币）、STAR（高分星星）、MAGNET（磁铁）、SHIELD（护盾）、DASH（极速冲刺）。
     * 当磁铁或超级奖励激活时，进入半径内的金币/星星会沿向量平滑吸附至主角位置。
     */
    var CollectibleEntity = /** @class */ (function (_super) {
        __extends(CollectibleEntity, _super);
        function CollectibleEntity() {
            var _this = _super.call(this) || this;
            _this.kind = "COIN";
            _this.collected = false;
            _this.baseY = 0;
            _this.bobPhase = 0;
            _this.sprite = new egret.Bitmap();
            _this.addChild(_this.sprite);
            return _this;
        }
        /** 配置贴图资源与中心锚点 */
        CollectibleEntity.prototype.setup = function (x, y, kind) {
            this.active = true;
            this.collected = false;
            this.x = x;
            this.y = y;
            this.baseY = y;
            this.kind = kind;
            this.bobPhase = x * 0.02;
            var resKey = "coin_png";
            var size = 38;
            if (kind === "STAR") {
                resKey = "star_png";
                size = 46;
            }
            else if (kind === "MAGNET") {
                resKey = "magnet_png";
                size = 52;
            }
            else if (kind === "SHIELD") {
                resKey = "shield_png";
                size = 52;
            }
            else if (kind === "DASH") {
                resKey = "dash_png";
                size = 52;
            }
            this.sprite.texture = RES.getRes(resKey);
            this.sprite.width = size;
            this.sprite.height = size;
            this.sprite.anchorOffsetX = size * 0.5;
            this.sprite.anchorOffsetY = size * 0.5;
            this.sprite.scaleX = 1;
            this.sprite.scaleY = 1;
            this.entityWidth = size - 4;
            this.entityHeight = size - 4;
        };
        /** 每帧更新滚动、上下悬浮动画、金币自转及磁铁向量吸附 */
        CollectibleEntity.prototype.updateCollectible = function (dt, scrollDx, magnetActive, targetX, targetY) {
            this.x -= scrollDx;
            this.bobPhase += dt * 5;
            if (magnetActive && (this.kind === "COIN" || this.kind === "STAR")) {
                var dx = targetX - this.x;
                var dy = targetY - this.y;
                var dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < kupa.GameConfig.MAGNET_RADIUS && dist > 1) {
                    var pull = 920 * dt;
                    this.x += (dx / dist) * pull;
                    this.y += (dy / dist) * pull;
                    return;
                }
            }
            this.y = this.baseY + Math.sin(this.bobPhase) * 5;
            if (this.kind === "COIN") {
                this.sprite.scaleX = 0.72 + Math.abs(Math.cos(this.bobPhase * 0.8)) * 0.28;
            }
            else {
                this.sprite.scaleX = 1;
            }
        };
        CollectibleEntity.prototype.getHitbox = function (outRect) {
            var half = this.entityWidth * 0.5;
            outRect.setTo(this.x - half, this.y - half, this.entityWidth, this.entityHeight);
            return outRect;
        };
        return CollectibleEntity;
    }(kupa.EntityBase));
    kupa.CollectibleEntity = CollectibleEntity;
})(kupa || (kupa = {}));
