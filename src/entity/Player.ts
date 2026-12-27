namespace kupa {

    export type PlayerState = "RUN" | "JUMP" | "DOUBLE_JUMP" | "FALL" | "SLIDE" | "DASH" | "DEAD";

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
    export class Player extends EntityBase {
        private static factoryInited: boolean = false;

        /** 角色微观动作状态机 */
        public fsm: StateMachine<PlayerState>;
        /** 垂直速度 (px/s，向下为正) */
        public vy: number = 0;
        /** 上一帧脚底 Y 坐标（用于单向平台穿透检测） */
        public prevY: number = 1140;
        /** 是否踩在平台上 */
        public grounded: boolean = true;
        /** 当前连续跳跃次数（0=地面，1=一段跳，2=二段跳） */
        public jumpCount: number = 0;
        /** 土狼时间剩余 (s) */
        public coyoteTimer: number = 0;
        /** 跳跃缓冲剩余 (s) */
        public jumpBufferTimer: number = 0;
        /** 跳跃键/右半屏是否正被按住 */
        public jumpHeld: boolean = false;
        /** 长按跳跃减重力剩余时间 (s) */
        public jumpHoldTimer: number = 0;
        /** 滑铲键/左半屏是否正被按住 */
        public slideHeld: boolean = false;
        /** 滑铲最短保持计时器 (s) */
        public slideTimer: number = 0;

        private armatureDisplay: dragonBones.EgretArmatureDisplay;
        private shieldRing: egret.Bitmap;
        private magnetRing: egret.Bitmap;
        private dashAura: egret.Bitmap;

        private fxPhase: number = 0;
        private readonly baseScale: number = 0.84;
        private squashX: number = 1.0;
        private squashY: number = 1.0;

        public constructor() {
            super();
            this.fsm = new StateMachine<PlayerState>("RUN");
            this.setupVisuals();
            this.setupStates();
        }

        /** 全局仅解析一次 DragonBones 骨骼数据与纹理图集 */
        private static ensureDragonBonesFactory(): void {
            if (Player.factoryInited) {
                return;
            }
            const factory = dragonBones.EgretFactory.factory;
            const skeData = RES.getRes("runner_ske_json");
            const texData = RES.getRes("runner_tex_json");
            const texPng = RES.getRes("runner_tex_png");
            factory.parseDragonBonesData(skeData);
            factory.parseTextureAtlasData(texData, texPng);
            Player.factoryInited = true;
        }

        /** 装配龙骨骨架显示对象与护盾/磁铁/冲刺贴图光环 */
        private setupVisuals(): void {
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
        }

        /** 播放指定名称的龙骨动画（采用 fadeIn 平滑过渡，避免生硬跳帧） */
        private playAnim(name: string, playTimes: number, fadeTime: number = 0.08): void {
            if (this.armatureDisplay && this.armatureDisplay.animation) {
                this.armatureDisplay.animation.fadeIn(name, fadeTime, playTimes);
            }
        }

        /** 注册 7 个动作状态与龙骨动画的映射 */
        private setupStates(): void {
            this.fsm.register("RUN", {
                onEnter: () => this.playAnim("run", 0, 0.09)
            });
            this.fsm.register("JUMP", {
                onEnter: () => this.playAnim("jump", 1, 0.06)
            });
            this.fsm.register("DOUBLE_JUMP", {
                onEnter: () => this.playAnim("double_jump", 1, 0.04)
            });
            this.fsm.register("FALL", {
                onEnter: () => this.playAnim("fall", 0, 0.09)
            });
            this.fsm.register("SLIDE", {
                onEnter: () => this.playAnim("slide", 0, 0.09)
            });
            this.fsm.register("DASH", {
                onEnter: () => this.playAnim("dash", 0, 0.06)
            });
            this.fsm.register("DEAD", {
                onEnter: () => this.playAnim("dead", 1, 0.04)
            });
        }

        /** 起跳瞬间触发纵向拉伸弹性形变 */
        public triggerJumpStretch(): void {
            this.squashX = 0.88;
            this.squashY = 1.14;
        }

        /** 着陆瞬间触发横向挤压弹性形变 */
        public triggerLandSquash(): void {
            this.squashX = 1.16;
            this.squashY = 0.84;
        }

        /** 重置角色到跑道起点 */
        public resetPlayer(): void {
            this.reset();
            this.active = true;
            this.x = GameConfig.PLAYER_X;
            this.y = GameConfig.groundY;
            this.prevY = GameConfig.groundY;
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
        }

        public updateVisuals(dt: number, speedRatio: number = 1.0): void {
            this.fsm.update(dt);
            this.fxPhase += dt * 14;

            // 弹性挤压拉伸平滑回弹
            const damp = Math.min(1, dt * 14);
            this.squashX += (1.0 - this.squashX) * damp;
            this.squashY += (1.0 - this.squashY) * damp;
            this.armatureDisplay.scaleX = this.baseScale * this.squashX;
            this.armatureDisplay.scaleY = this.baseScale * this.squashY;

            // 奔跑/冲刺步频随配速微调，增强轻盈节奏感
            const st = this.fsm.currentState;
            if (st === "RUN") {
                this.armatureDisplay.animation.timeScale = Math.max(1.05, Math.min(1.45, 1.15 * speedRatio));
            } else if (st === "DASH") {
                this.armatureDisplay.animation.timeScale = 1.25;
            } else {
                this.armatureDisplay.animation.timeScale = 1.05;
            }
        }

        /** 刷新护盾、磁铁、冲刺光环及受击无敌闪烁效果 */
        public updateBuffVisuals(
            shield: boolean,
            magnet: boolean,
            dash: boolean,
            invuln: boolean,
            dt: number
        ): void {
            this.shieldRing.visible = shield;
            if (shield) {
                const s = 0.80 * (1 + Math.sin(this.fxPhase * 0.6) * 0.04);
                this.shieldRing.scaleX = s;
                this.shieldRing.scaleY = s;
            }

            this.magnetRing.visible = magnet;
            if (magnet) {
                const m = 0.80 * (0.88 + Math.sin(this.fxPhase * 0.9) * 0.12);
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
            } else {
                this.armatureDisplay.alpha = 1;
            }
        }

        public isSliding(): boolean {
            return this.fsm.currentState === "SLIDE";
        }

        /** 返回站立 (36×72) 或滑铲 (46×34) 碰撞盒 */
        public getHitbox(outRect: egret.Rectangle): egret.Rectangle {
            if (this.isSliding()) {
                outRect.setTo(this.x - 23, this.y - 34, 46, 34);
            } else {
                outRect.setTo(this.x - 18, this.y - 72, 36, 72);
            }
            return outRect;
        }
    }
}
