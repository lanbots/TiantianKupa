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
     * 障碍物实体类（Entity 层）
     *
     * 支持 4 种障碍：
     * - BARRIER：地面路障（需跳跃越过）
     * - OVERHEAD：高空激光门（需滑铲钻过）
     * - MONSTER：巡逻小怪兽（可跳跃越过，也可从上方踩踏消灭得分）
     * - MISSILE：高速横向导弹（进入屏幕前通过 EventBus 触发右侧红色感叹号预警）
     */
    var ObstacleEntity = /** @class */ (function (_super) {
        __extends(ObstacleEntity, _super);
        function ObstacleEntity() {
            var _this = _super.call(this) || this;
            _this.kind = "BARRIER";
            /** 是否已被冲刺/Fever/护盾撞飞（撞飞后进入抛物线离场，不再参与伤害判定） */
            _this.knockedOut = false;
            _this.knockVx = 0;
            _this.knockVy = 0;
            _this.warningEmitted = false;
            _this.originX = 0;
            _this.patrolRange = 0;
            _this.patrolPhase = 0;
            _this.chainShape = new egret.Shape();
            _this.addChild(_this.chainShape);
            _this.sprite = new egret.Bitmap();
            _this.addChild(_this.sprite);
            return _this;
        }
        /** 根据障碍类型装配贴图、锚点与逻辑尺寸 */
        ObstacleEntity.prototype.setup = function (x, y, kind, patrolRange) {
            if (patrolRange === void 0) { patrolRange = 50; }
            this.active = true;
            this.x = x;
            this.y = y;
            this.originX = x;
            this.kind = kind;
            this.patrolRange = patrolRange;
            this.patrolPhase = Math.random() * Math.PI * 2;
            this.knockedOut = false;
            this.knockVx = 0;
            this.knockVy = 0;
            this.warningEmitted = false;
            this.rotation = 0;
            this.chainShape.graphics.clear();
            if (kind === "BARRIER") {
                this.sprite.texture = RES.getRes("barrier_png");
                this.sprite.width = 66;
                this.sprite.height = 84;
                this.sprite.anchorOffsetX = 33;
                this.sprite.anchorOffsetY = 82;
                this.entityWidth = 44;
                this.entityHeight = 62;
            }
            else if (kind === "OVERHEAD") {
                // 保持飞檐宫灯横梁比例不拉伸，上方用乌木描金吊杆连接至屏幕顶端
                var headH = 114;
                var chainH = Math.max(0, y - headH + 54);
                if (chainH > 0) {
                    var cg = this.chainShape.graphics;
                    cg.beginFill(0x2E241E, 1);
                    cg.drawRect(-27, -y, 7, chainH);
                    cg.drawRect(20, -y, 7, chainH);
                    cg.endFill();
                    cg.beginFill(0xC8A668, 0.85);
                    cg.drawRect(-25, -y, 3, chainH);
                    cg.drawRect(22, -y, 3, chainH);
                    cg.endFill();
                }
                this.sprite.texture = RES.getRes("overhead_png");
                this.sprite.width = 112;
                this.sprite.height = headH;
                this.sprite.anchorOffsetX = 56;
                this.sprite.anchorOffsetY = headH;
                this.entityWidth = 76;
                this.entityHeight = y;
            }
            else if (kind === "MONSTER") {
                this.sprite.texture = RES.getRes("monster_png");
                this.sprite.width = 70;
                this.sprite.height = 68;
                this.sprite.anchorOffsetX = 35;
                this.sprite.anchorOffsetY = 66;
                this.entityWidth = 52;
                this.entityHeight = 46;
            }
            else {
                this.sprite.texture = RES.getRes("missile_png");
                this.sprite.width = 90;
                this.sprite.height = 42;
                this.sprite.anchorOffsetX = 45;
                this.sprite.anchorOffsetY = 21;
                this.entityWidth = 68;
                this.entityHeight = 30;
            }
        };
        /** 触发击飞抛物线动画 */
        ObstacleEntity.prototype.knockAway = function () {
            if (this.knockedOut) {
                return;
            }
            this.knockedOut = true;
            this.knockVx = 420 + Math.random() * 200;
            this.knockVy = -450 - Math.random() * 180;
        };
        /** 更新位置（含巡逻怪兽往复运动、导弹额外飞行速度及预警派发） */
        ObstacleEntity.prototype.updateObstacle = function (dt, scrollDx) {
            if (this.knockedOut) {
                this.x += this.knockVx * dt;
                this.y += this.knockVy * dt;
                this.knockVy += 1800 * dt;
                this.rotation += 540 * dt;
                return;
            }
            this.x -= scrollDx;
            this.originX -= scrollDx;
            if (this.kind === "MONSTER" && this.patrolRange > 0) {
                this.patrolPhase += dt * 3.2;
                this.x = this.originX + Math.sin(this.patrolPhase) * this.patrolRange;
            }
            else if (this.kind === "MISSILE") {
                this.x -= 180 * dt;
                if (!this.warningEmitted && this.x < kupa.GameConfig.STAGE_WIDTH + 220 && this.x > kupa.GameConfig.STAGE_WIDTH - 20) {
                    this.warningEmitted = true;
                    kupa.EventBus.instance.emit(kupa.GameEvents.MISSILE_WARNING, this.y);
                }
            }
        };
        /** 返回略微内缩的宽容碰撞盒，提升擦肩而过时的手感公平性 */
        ObstacleEntity.prototype.getHitbox = function (outRect) {
            if (this.kind === "BARRIER") {
                outRect.setTo(this.x - 16, this.y - 54, 32, 54);
            }
            else if (this.kind === "OVERHEAD") {
                outRect.setTo(this.x - 32, 0, 64, this.y - 4);
            }
            else if (this.kind === "MONSTER") {
                outRect.setTo(this.x - 20, this.y - 40, 40, 40);
            }
            else {
                outRect.setTo(this.x - 28, this.y - 11, 56, 22);
            }
            return outRect;
        };
        return ObstacleEntity;
    }(kupa.EntityBase));
    kupa.ObstacleEntity = ObstacleEntity;
})(kupa || (kupa = {}));
