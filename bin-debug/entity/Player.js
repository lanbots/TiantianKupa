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
     * 主角实体类（Entity 层）
     *
     * 架构与实现细节：
     * - 表现层：采用 DragonBones 5.5 骨骼动画（runner_ske.json + runner_tex.json + runner_tex.png），
     *   由 StateMachine<PlayerState> 驱动 7 种动作状态切换。
     * - 坐标锚点：以主角「脚底中心」为 (x, y) 原点，确保站立与滑铲切换碰撞盒高度时不会穿入地面。
     * - 物理状态：记录 prevY（用于单向平台从上往下着陆判定）、coyoteTimer、jumpBufferTimer、
     *   jumpHoldTimer（长按高跳）及 slideTimer（单次轻点最短滑铲时间）。
     */
    var Player = /** @class */ (function (_super) {
        __extends(Player, _super);
        function Player() {
            var _this = _super.call(this) || this;
            /** 垂直速度 (px/s，向下为正) */
            _this.vy = 0;
            /** 上一帧脚底 Y 坐标（用于单向平台穿透检测） */
            _this.prevY = 1140;
            /** 是否踩在平台上 */
            _this.grounded = true;
            /** 当前连续跳跃次数（0=地面，1=一段跳，2=二段跳） */
            _this.jumpCount = 0;
            /** 土狼时间剩余 (s) */
            _this.coyoteTimer = 0;
            /** 跳跃缓冲剩余 (s) */
            _this.jumpBufferTimer = 0;
            /** 跳跃键/右半屏是否正被按住 */
            _this.jumpHeld = false;
            /** 长按跳跃减重力剩余时间 (s) */
            _this.jumpHoldTimer = 0;
            /** 滑铲键/左半屏是否正被按住 */
            _this.slideHeld = false;
            /** 滑铲最短保持计时器 (s) */
            _this.slideTimer = 0;
            _this.fxPhase = 0;
            _this.baseScale = 0.84;
            _this.squashX = 1.0;
            _this.squashY = 1.0;
            _this.fsm = new kupa.StateMachine("RUN");
            _this.setupVisuals();
            _this.setupStates();
            return _this;
        }
        /** 全局仅解析一次 DragonBones 骨骼数据与纹理图集 */
        Player.ensureDragonBonesFactory = function () {
            if (Player.factoryInited) {
                return;
            }
            var factory = dragonBones.EgretFactory.factory;
            var skeData = RES.getRes("runner_ske_json");
            var texData = RES.getRes("runner_tex_json");
            var texPng = RES.getRes("runner_tex_png");
            factory.parseDragonBonesData(skeData);
            factory.parseTextureAtlasData(texData, texPng);
            Player.factoryInited = true;
        };
        /** 装配龙骨骨架显示对象与护盾/磁铁/冲刺贴图光环 */
        Player.prototype.setupVisuals = function () {
            Player.ensureDragonBonesFactory();
            this.dashAura = new egret.Bitmap(RES.getRes("fx_dash_aura_png"));
            this.dashAura.anchorOffsetX = 90;
            this.dashAura.anchorOffsetY = 60;
            this.dashAura.x = -8;
            this.dashAura.y = -36;
            this.dashAura.scaleX = 0.82;
            this.dashAura.scaleY = 0.82;
            this.dashAura.visible = false;
            this.addChild(this.dashAura);
            this.armatureDisplay = dragonBones.EgretFactory.factory.buildArmatureDisplay("Runner");
            this.armatureDisplay.x = 0;
            this.armatureDisplay.y = 0;
            this.armatureDisplay.scaleX = this.baseScale;
            this.armatureDisplay.scaleY = this.baseScale;
            this.addChild(this.armatureDisplay);
            this.magnetRing = new egret.Bitmap(RES.getRes("fx_magnet_aura_png"));
            this.magnetRing.anchorOffsetX = 70;
            this.magnetRing.anchorOffsetY = 70;
            this.magnetRing.y = -36;
            this.magnetRing.scaleX = 0.80;
            this.magnetRing.scaleY = 0.80;
            this.magnetRing.visible = false;
            this.addChild(this.magnetRing);
            this.shieldRing = new egret.Bitmap(RES.getRes("fx_shield_aura_png"));
            this.shieldRing.anchorOffsetX = 70;
            this.shieldRing.anchorOffsetY = 70;
            this.shieldRing.y = -36;
            this.shieldRing.scaleX = 0.80;
            this.shieldRing.scaleY = 0.80;
            this.shieldRing.visible = false;
            this.addChild(this.shieldRing);
        };
        /** 播放指定名称的龙骨动画（采用 fadeIn 平滑过渡，避免生硬跳帧） */
        Player.prototype.playAnim = function (name, playTimes, fadeTime) {
            if (fadeTime === void 0) { fadeTime = 0.08; }
            if (this.armatureDisplay && this.armatureDisplay.animation) {
                this.armatureDisplay.animation.fadeIn(name, fadeTime, playTimes);
            }
        };
        /** 注册 7 个动作状态与龙骨动画的映射 */
        Player.prototype.setupStates = function () {
            var _this = this;
            this.fsm.register("RUN", {
                onEnter: function () { return _this.playAnim("run", 0, 0.09); }
            });
            this.fsm.register("JUMP", {
                onEnter: function () { return _this.playAnim("jump", 1, 0.06); }
            });
            this.fsm.register("DOUBLE_JUMP", {
                onEnter: function () { return _this.playAnim("double_jump", 1, 0.04); }
            });
            this.fsm.register("FALL", {
                onEnter: function () { return _this.playAnim("fall", 0, 0.09); }
            });
            this.fsm.register("SLIDE", {
                onEnter: function () { return _this.playAnim("slide", 0, 0.09); }
            });
            this.fsm.register("DASH", {
                onEnter: function () { return _this.playAnim("dash", 0, 0.06); }
            });
            this.fsm.register("DEAD", {
                onEnter: function () { return _this.playAnim("dead", 1, 0.04); }
            });
        };
        /** 起跳瞬间触发纵向拉伸弹性形变 */
        Player.prototype.triggerJumpStretch = function () {
            this.squashX = 0.88;
            this.squashY = 1.14;
        };
        /** 着陆瞬间触发横向挤压弹性形变 */
        Player.prototype.triggerLandSquash = function () {
            this.squashX = 1.16;
            this.squashY = 0.84;
        };
        /** 重置角色到跑道起点 */
        Player.prototype.resetPlayer = function () {
            this.reset();
            this.active = true;
            this.x = kupa.GameConfig.PLAYER_X;
            this.y = kupa.GameConfig.groundY;
            this.prevY = kupa.GameConfig.groundY;
            this.vy = 0;
            this.grounded = true;
            this.jumpCount = 0;
            this.coyoteTimer = 0;
            this.jumpBufferTimer = 0;
            this.jumpHeld = false;
            this.jumpHoldTimer = 0;
            this.slideHeld = false;
            this.slideTimer = 0;
            this.squashX = 1.0;
            this.squashY = 1.0;
            this.armatureDisplay.scaleX = this.baseScale;
            this.armatureDisplay.scaleY = this.baseScale;
            this.fsm.changeState("RUN", true);
            this.updateBuffVisuals(false, false, false, false, 0);
        };
        Player.prototype.updateVisuals = function (dt, speedRatio) {
            if (speedRatio === void 0) { speedRatio = 1.0; }
            this.fsm.update(dt);
            this.fxPhase += dt * 14;
            // 弹性挤压拉伸平滑回弹
            var damp = Math.min(1, dt * 14);
            this.squashX += (1.0 - this.squashX) * damp;
            this.squashY += (1.0 - this.squashY) * damp;
            this.armatureDisplay.scaleX = this.baseScale * this.squashX;
            this.armatureDisplay.scaleY = this.baseScale * this.squashY;
            // 奔跑/冲刺步频随配速微调，增强轻盈节奏感
            var st = this.fsm.currentState;
            if (st === "RUN") {
                this.armatureDisplay.animation.timeScale = Math.max(1.05, Math.min(1.45, 1.15 * speedRatio));
            }
            else if (st === "DASH") {
                this.armatureDisplay.animation.timeScale = 1.25;
            }
            else {
                this.armatureDisplay.animation.timeScale = 1.05;
            }
        };
        /** 刷新护盾、磁铁、冲刺光环及受击无敌闪烁效果 */
        Player.prototype.updateBuffVisuals = function (shield, magnet, dash, invuln, dt) {
            this.shieldRing.visible = shield;
            if (shield) {
                var s = 0.80 * (1 + Math.sin(this.fxPhase * 0.6) * 0.04);
                this.shieldRing.scaleX = s;
                this.shieldRing.scaleY = s;
            }
            this.magnetRing.visible = magnet;
            if (magnet) {
                var m = 0.80 * (0.88 + Math.sin(this.fxPhase * 0.9) * 0.12);
                this.magnetRing.scaleX = m;
                this.magnetRing.scaleY = m;
                this.magnetRing.alpha = 0.45 + Math.cos(this.fxPhase * 0.9) * 0.3;
            }
            this.dashAura.visible = dash;
            if (dash) {
                this.dashAura.scaleX = 0.82 * (1 + Math.sin(this.fxPhase * 2) * 0.12);
            }
            if (invuln && !dash) {
                this.armatureDisplay.alpha = Math.sin(this.fxPhase * 3 + dt) > 0 ? 1 : 0.35;
            }
            else {
                this.armatureDisplay.alpha = 1;
            }
        };
        Player.prototype.isSliding = function () {
            return this.fsm.currentState === "SLIDE";
        };
        /** 返回站立 (36×72) 或滑铲 (46×34) 碰撞盒 */
        Player.prototype.getHitbox = function (outRect) {
            if (this.isSliding()) {
                outRect.setTo(this.x - 23, this.y - 34, 46, 34);
            }
            else {
                outRect.setTo(this.x - 18, this.y - 72, 36, 72);
            }
            return outRect;
        };
        Player.factoryInited = false;
        return Player;
    }(kupa.EntityBase));
    kupa.Player = Player;
})(kupa || (kupa = {}));
