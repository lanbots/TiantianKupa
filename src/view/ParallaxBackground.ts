namespace kupa {

    /**
     * 多层视差滚动背景（View 层，Q版三国国风原画 + 平滑昼夜渐变 + 断崖云海刀戟阵）
     *
     * 图层结构：
     * 1. skyCurrent / skyNext + transitionVeil：全幅国风原画双缓冲平滑淡入淡出（消除昼夜与无双切换闪变）。
     * 2. abyssShape：跑道下方羽化水墨雾霭渐变。
     * 3. cloudLayers / farHillLayers / midCityLayers：天空祥云、远雾、花瓣视差层。
     * 4. chasmCloudLayers / chasmBladeLayers / chasmMistLayers：断崖深渊三层视差（祥云雾海 -> 古戟刀叉剑阵 -> 前景浮雾），
     *    在有城墙跑道处被 platformLayer 自然遮挡，仅在断崖缺口处露出层次丰富的云海刀阵。
     */
    export class ParallaxBackground extends egret.DisplayObjectContainer {
        private abyssShape: egret.Shape;
        private skyCurrent: egret.Bitmap;
        private skyNext: egret.Bitmap;
        private transitionVeil: egret.Shape;

        private cloudLayers: egret.Bitmap[] = [];
        private farHillLayers: egret.Bitmap[] = [];
        private midCityLayers: egret.Bitmap[] = [];

        private chasmCloudLayers: egret.Bitmap[] = [];
        private chasmBladeLayers: egret.Bitmap[] = [];
        private chasmMistLayers: egret.Bitmap[] = [];

        private currentSkyKey: string = "bg_sky_day_png";
        private targetSkyKey: string = "bg_sky_day_png";
        private fadeElapsed: number = 0;
        private fadeDuration: number = 1.5;
        private isFading: boolean = false;
        private lastFever: boolean = false;
        private chasmPhase: number = 0;

        public constructor() {
            super();

            this.skyCurrent = new egret.Bitmap(RES.getRes("bg_sky_day_png"));
            this.addChild(this.skyCurrent);

            this.skyNext = new egret.Bitmap(RES.getRes("bg_sky_day_png"));
            this.skyNext.alpha = 0;
            this.skyNext.visible = false;
            this.addChild(this.skyNext);

            this.transitionVeil = new egret.Shape();
            this.transitionVeil.alpha = 0;
            this.transitionVeil.visible = false;
            this.addChild(this.transitionVeil);

            this.abyssShape = new egret.Shape();
            this.addChild(this.abyssShape);

            for (let i = 0; i < 2; i++) {
                const c = new egret.Bitmap(RES.getRes("bg_clouds_png"));
                c.x = i * GameConfig.STAGE_WIDTH;
                c.y = 170;
                c.alpha = 0.22;
                this.cloudLayers.push(c);
                this.addChild(c);
            }

            for (let i = 0; i < 2; i++) {
                const h = new egret.Bitmap(RES.getRes("bg_far_hills_png"));
                h.x = i * GameConfig.STAGE_WIDTH;
                h.alpha = 0.14;
                this.farHillLayers.push(h);
                this.addChild(h);
            }

            for (let i = 0; i < 2; i++) {
                const m = new egret.Bitmap(RES.getRes("bg_mid_city_png"));
                m.x = i * GameConfig.STAGE_WIDTH;
                m.alpha = 0.42;
                this.midCityLayers.push(m);
                this.addChild(m);
            }

            // 断崖深渊三层视差装饰：远层祥云雾海 -> 中层古戟刀叉阵 -> 前景漂浮轻雾
            for (let i = 0; i < 2; i++) {
                const cc = new egret.Bitmap(RES.getRes("bg_chasm_clouds_png"));
                cc.x = i * GameConfig.STAGE_WIDTH;
                this.chasmCloudLayers.push(cc);
                this.addChild(cc);
            }

            for (let i = 0; i < 2; i++) {
                const cb = new egret.Bitmap(RES.getRes("bg_chasm_blades_png"));
                cb.x = i * GameConfig.STAGE_WIDTH;
                this.chasmBladeLayers.push(cb);
                this.addChild(cb);
            }

            for (let i = 0; i < 2; i++) {
                const cm = new egret.Bitmap(RES.getRes("bg_chasm_mist_front_png"));
                cm.x = i * GameConfig.STAGE_WIDTH;
                this.chasmMistLayers.push(cm);
                this.addChild(cm);
            }

            this.relayout();
        }

        /** 根据动态舞台高度同步双原画位置、深渊水墨渐变与断崖云海刀阵坐标 */
        public relayout(): void {
            const w = GameConfig.STAGE_WIDTH;
            const h = GameConfig.stageHeight;
            const gy = GameConfig.groundY;

            // 1. 原画尺寸 720x1560 铺满整个竖屏视口
            const skyH = Math.max(h, 1560);
            const skyY = h - skyH;
            this.skyCurrent.width = w;
            this.skyCurrent.height = skyH;
            this.skyCurrent.y = skyY;
            this.skyNext.width = w;
            this.skyNext.height = skyH;
            this.skyNext.y = skyY;

            // 2. 跑道下方明快天青水雾渐变（与晴空昼景及卡通云海刀戟阵保持明亮统一）
            const ag = this.abyssShape.graphics;
            ag.clear();
            const gradTop = gy - 24;
            const gradH = Math.max(120, h - gradTop);
            const mat = new egret.Matrix();
            mat.createGradientBox(w, gradH, Math.PI / 2, 0, gradTop);
            ag.beginGradientFill(
                egret.GradientType.LINEAR,
                [0x38BDF8, 0x0EA5E9, 0x0369A1],
                [0.0, 0.22, 0.48],
                [0, 95, 255],
                mat
            );
            ag.drawRect(0, gradTop, w, gradH);
            ag.endFill();

            for (let i = 0; i < 2; i++) {
                this.farHillLayers[i].y = gy - 410;
                this.midCityLayers[i].y = gy - 450;
                this.chasmCloudLayers[i].y = gy + 24;
                this.chasmBladeLayers[i].y = h - 245;
                this.chasmMistLayers[i].y = h - 155;
            }
        }

        /** 绘制柔和的大气过渡薄纱（仅在背景切换期间显现） */
        private drawTransitionVeil(color: number): void {
            const g = this.transitionVeil.graphics;
            g.clear();
            g.beginFill(color, 1);
            g.drawRect(0, 0, GameConfig.STAGE_WIDTH, GameConfig.stageHeight);
            g.endFill();
        }

        /** 每帧更新视差滚动、断崖云海刀阵与平滑原画交叉淡入淡出 */
        public update(dt: number, scrollDx: number, distanceMeters: number, isFever: boolean): void {
            const themeIndex = Math.floor(distanceMeters / 300) % 3;
            const desiredKey = isFever
                ? "bg_sky_fever_png"
                : (themeIndex === 0 ? "bg_sky_day_png" : (themeIndex === 1 ? "bg_sky_dusk_png" : "bg_sky_night_png"));

            if (desiredKey !== this.targetSkyKey) {
                if (this.isFading && this.skyNext.alpha >= 0.5) {
                    this.skyCurrent.texture = this.skyNext.texture;
                    this.currentSkyKey = this.targetSkyKey;
                }
                this.targetSkyKey = desiredKey;
                this.skyNext.texture = RES.getRes(desiredKey);
                this.skyNext.alpha = 0;
                this.skyNext.visible = true;
                this.fadeElapsed = 0;
                this.fadeDuration = (isFever || this.lastFever) ? 0.65 : 1.5;
                this.isFading = true;
                this.drawTransitionVeil((isFever || this.lastFever) ? 0xF5D996 : 0xDCE6E2);
                this.transitionVeil.alpha = 0;
                this.transitionVeil.visible = true;
            }
            this.lastFever = isFever;

            if (this.isFading) {
                this.fadeElapsed += dt;
                const raw = Math.min(1, this.fadeElapsed / this.fadeDuration);
                const t = raw * raw * (3 - 2 * raw);
                this.skyNext.alpha = t;
                this.transitionVeil.alpha = Math.sin(raw * Math.PI) * 0.14;
                if (raw >= 1) {
                    this.skyCurrent.texture = this.skyNext.texture;
                    this.currentSkyKey = this.targetSkyKey;
                    this.skyNext.visible = false;
                    this.skyNext.alpha = 0;
                    this.transitionVeil.visible = false;
                    this.transitionVeil.alpha = 0;
                    this.isFading = false;
                }
            }

            const w = GameConfig.STAGE_WIDTH;
            const h = GameConfig.stageHeight;
            const gy = GameConfig.groundY;
            this.chasmPhase += dt;

            for (let i = 0; i < 2; i++) {
                const c = this.cloudLayers[i];
                c.x -= (22 + scrollDx * 0.08) * dt;
                if (c.x <= -w) {
                    c.x += w * 2;
                }
            }

            for (let i = 0; i < 2; i++) {
                const fh = this.farHillLayers[i];
                fh.x -= scrollDx * 0.18;
                if (fh.x <= -w) {
                    fh.x += w * 2;
                }
            }

            for (let i = 0; i < 2; i++) {
                const m = this.midCityLayers[i];
                m.x -= (35 + scrollDx * 0.42) * dt;
                if (m.x <= -w) {
                    m.x += w * 2;
                }
            }

            const cloudBob = Math.sin(this.chasmPhase * 1.1) * 4;
            const mistBob = Math.cos(this.chasmPhase * 1.4) * 3;
            for (let i = 0; i < 2; i++) {
                const cc = this.chasmCloudLayers[i];
                cc.x -= scrollDx * 0.50 + 18 * dt;
                cc.y = gy + 24 + cloudBob;
                if (cc.x <= -w) {
                    cc.x += w * 2;
                }

                const cb = this.chasmBladeLayers[i];
                cb.x -= scrollDx * 0.82;
                if (cb.x <= -w) {
                    cb.x += w * 2;
                }

                const cm = this.chasmMistLayers[i];
                cm.x -= scrollDx * 1.05 + 32 * dt;
                cm.y = h - 155 + mistBob;
                if (cm.x <= -w) {
                    cm.x += w * 2;
                }
            }
        }
    }
}
