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
     * 平台实体类（Entity 层）
     *
     * 支持 3 种类型：
     * - GROUND：地面跑道（使用 BitmapFillMode.REPEAT 水平无缝平铺至舞台底部）
     * - FLOATING：空中悬浮跳台（单向穿透，从下方穿过不碰撞，从上方落脚着陆）
     * - SPRING：弹簧跳板（踩中触发弹射高跳并播放弹性缩放动画）
     */
    var PlatformEntity = /** @class */ (function (_super) {
        __extends(PlatformEntity, _super);
        function PlatformEntity() {
            var _this = _super.call(this) || this;
            _this.kind = "GROUND";
            _this.springBounce = 0;
            _this.sprite = new egret.Bitmap();
            _this.addChild(_this.sprite);
            _this.leftCap = new egret.Bitmap();
            _this.leftCap.visible = false;
            _this.addChild(_this.leftCap);
            _this.rightCap = new egret.Bitmap();
            _this.rightCap.visible = false;
            _this.addChild(_this.rightCap);
            return _this;
        }
        /** 初始化平台贴图与尺寸 */
        PlatformEntity.prototype.setup = function (x, y, width, kind, isFever) {
            if (isFever === void 0) { isFever = false; }
            this.active = true;
            this.x = x;
            this.y = y;
            this.kind = kind;
            this.entityWidth = width;
            this.springBounce = 0;
            if (kind === "GROUND") {
                this.entityHeight = kupa.GameConfig.STAGE_HEIGHT - y + 40;
                var capW = 56;
                var innerMargin = 46; // 10px outer shadow + 46px wall overlap = 56px
                this.leftCap.texture = RES.getRes(isFever ? "ground_cap_left_fever_png" : "ground_cap_left_png");
                this.leftCap.x = -10;
                this.leftCap.y = 0;
                this.leftCap.width = capW;
                this.leftCap.height = this.entityHeight;
                this.leftCap.visible = true;
                this.rightCap.texture = RES.getRes(isFever ? "ground_cap_right_fever_png" : "ground_cap_right_png");
                this.rightCap.x = width - innerMargin;
                this.rightCap.y = 0;
                this.rightCap.width = capW;
                this.rightCap.height = this.entityHeight;
                this.rightCap.visible = true;
                var midW = Math.max(0, width - innerMargin * 2);
                if (midW > 0) {
                    this.sprite.texture = RES.getRes(isFever ? "ground_tile_fever_png" : "ground_tile_png");
                    this.sprite.fillMode = egret.BitmapFillMode.REPEAT;
                    this.sprite.x = innerMargin;
                    this.sprite.y = 0;
                    this.sprite.width = midW;
                    this.sprite.height = this.entityHeight;
                    this.sprite.visible = true;
                }
                else {
                    this.sprite.visible = false;
                }
            }
            else if (kind === "FLOATING") {
                this.leftCap.visible = false;
                this.rightCap.visible = false;
                this.sprite.visible = true;
                this.entityHeight = 24;
                this.sprite.texture = RES.getRes(isFever ? "platform_float_fever_png" : "platform_float_png");
                this.sprite.fillMode = egret.BitmapFillMode.SCALE;
                this.sprite.x = 0;
                this.sprite.width = width;
                this.sprite.height = 42;
                this.sprite.y = 0;
            }
            else {
                this.leftCap.visible = false;
                this.rightCap.visible = false;
                this.sprite.visible = true;
                this.entityHeight = 24;
                this.sprite.texture = RES.getRes("spring_png");
                this.sprite.fillMode = egret.BitmapFillMode.SCALE;
                this.sprite.x = 0;
                this.sprite.width = width;
                this.sprite.height = 46;
                this.sprite.y = -40;
            }
        };
        /** 触发弹簧弹跳视觉反馈 */
        PlatformEntity.prototype.triggerSpring = function () {
            this.springBounce = 1.0;
        };
        /** 衰减弹簧回弹动画 */
        PlatformEntity.prototype.updateSpring = function (dt) {
            if (this.springBounce > 0) {
                this.springBounce = Math.max(0, this.springBounce - dt * 5);
                this.scaleY = 1 + this.springBounce * 0.45;
            }
            else {
                this.scaleY = 1;
            }
        };
        PlatformEntity.prototype.getHitbox = function (outRect) {
            if (this.kind === "SPRING") {
                outRect.setTo(this.x, this.y - 18, this.entityWidth, 22);
            }
            else {
                outRect.setTo(this.x, this.y, this.entityWidth, this.entityHeight);
            }
            return outRect;
        };
        return PlatformEntity;
    }(kupa.EntityBase));
    kupa.PlatformEntity = PlatformEntity;
})(kupa || (kupa = {}));
