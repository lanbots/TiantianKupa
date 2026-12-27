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
     * 多层视差滚动背景（View 层，Q版三国国风原画 + 平滑昼夜渐变 + 断崖云海刀戟阵）
     *
     * 图层结构：
     * 1. skyCurrent / skyNext + transitionVeil：全幅国风原画双缓冲平滑淡入淡出（消除昼夜与无双切换闪变）。
     * 2. abyssShape：跑道下方羽化水墨雾霭渐变。
     * 3. cloudLayers / farHillLayers / midCityLayers：天空祥云、远雾、花瓣视差层。
     * 4. chasmCloudLayers / chasmBladeLayers / chasmMistLayers：断崖深渊三层视差（祥云雾海 -> 古戟刀叉剑阵 -> 前景浮雾），
     *    在有城墙跑道处被 platformLayer 自然遮挡，仅在断崖缺口处露出层次丰富的云海刀阵。
     */
    var ParallaxBackground = /** @class */ (function (_super) {
        __extends(ParallaxBackground, _super);
        function ParallaxBackground() {
            var _this = _super.call(this) || this;
            _this.cloudLayers = [];
            _this.farHillLayers = [];
            _this.midCityLayers = [];
            _this.chasmCloudLayers = [];
            _this.chasmBladeLayers = [];
            _this.chasmMistLayers = [];
            _this.currentSkyKey = "bg_sky_day_png";
            _this.targetSkyKey = "bg_sky_day_png";
            _this.fadeElapsed = 0;
            _this.fadeDuration = 1.5;
            _this.isFading = false;
            _this.lastFever = false;
            _this.chasmPhase = 0;
            _this.skyCurrent = new egret.Bitmap(RES.getRes("bg_sky_day_png"));
            _this.addChild(_this.skyCurrent);
            _this.skyNext = new egret.Bitmap(RES.getRes("bg_sky_day_png"));
            _this.skyNext.alpha = 0;
            _this.skyNext.visible = false;
            _this.addChild(_this.skyNext);
            _this.transitionVeil = new egret.Shape();
            _this.transitionVeil.alpha = 0;
            _this.transitionVeil.visible = false;
            _this.addChild(_this.transitionVeil);
            _this.abyssShape = new egret.Shape();
            _this.addChild(_this.abyssShape);
            for (var i = 0; i < 2; i++) {
                var c = new egret.Bitmap(RES.getRes("bg_clouds_png"));
                c.x = i * kupa.GameConfig.STAGE_WIDTH;
                c.y = 170;
                c.alpha = 0.22;
                _this.cloudLayers.push(c);
                _this.addChild(c);
            }
            for (var i = 0; i < 2; i++) {
                var h = new egret.Bitmap(RES.getRes("bg_far_hills_png"));
                h.x = i * kupa.GameConfig.STAGE_WIDTH;
                h.alpha = 0.14;
                _this.farHillLayers.push(h);
                _this.addChild(h);
            }
            for (var i = 0; i < 2; i++) {
                var m = new egret.Bitmap(RES.getRes("bg_mid_city_png"));
                m.x = i * kupa.GameConfig.STAGE_WIDTH;
                m.alpha = 0.42;
                _this.midCityLayers.push(m);
                _this.addChild(m);
            }
            // 断崖深渊三层视差装饰：远层祥云雾海 -> 中层古戟刀叉阵 -> 前景漂浮轻雾
            for (var i = 0; i < 2; i++) {
                var cc = new egret.Bitmap(RES.getRes("bg_chasm_clouds_png"));
                cc.x = i * kupa.GameConfig.STAGE_WIDTH;
                _this.chasmCloudLayers.push(cc);
                _this.addChild(cc);
            }
            for (var i = 0; i < 2; i++) {
                var cb = new egret.Bitmap(RES.getRes("bg_chasm_blades_png"));
                cb.x = i * kupa.GameConfig.STAGE_WIDTH;
                _this.chasmBladeLayers.push(cb);
                _this.addChild(cb);
            }
            for (var i = 0; i < 2; i++) {
                var cm = new egret.Bitmap(RES.getRes("bg_chasm_mist_front_png"));
                cm.x = i * kupa.GameConfig.STAGE_WIDTH;
                _this.chasmMistLayers.push(cm);
                _this.addChild(cm);
            }
            _this.relayout();
            return _this;
        }
        /** 根据动态舞台高度同步双原画位置、深渊水墨渐变与断崖云海刀阵坐标 */
        ParallaxBackground.prototype.relayout = function () {
            var w = kupa.GameConfig.STAGE_WIDTH;
            var h = kupa.GameConfig.stageHeight;
            var gy = kupa.GameConfig.groundY;
            // 1. 原画尺寸 720x1560 铺满整个竖屏视口
            var skyH = Math.max(h, 1560);
            var skyY = h - skyH;
            this.skyCurrent.width = w;
            this.skyCurrent.height = skyH;
            this.skyCurrent.y = skyY;
            this.skyNext.width = w;
            this.skyNext.height = skyH;
            this.skyNext.y = skyY;
            // 2. 跑道下方明快天青水雾渐变（与晴空昼景及卡通云海刀戟阵保持明亮统一）
            var ag = this.abyssShape.graphics;
            ag.clear();
            var gradTop = gy - 24;
            var gradH = Math.max(120, h - gradTop);
            var mat = new egret.Matrix();
            mat.createGradientBox(w, gradH, Math.PI / 2, 0, gradTop);
            ag.beginGradientFill(egret.GradientType.LINEAR, [0x38BDF8, 0x0EA5E9, 0x0369A1], [0.0, 0.22, 0.48], [0, 95, 255], mat);
            ag.drawRect(0, gradTop, w, gradH);
            ag.endFill();
            for (var i = 0; i < 2; i++) {
                this.farHillLayers[i].y = gy - 410;
                this.midCityLayers[i].y = gy - 450;
                this.chasmCloudLayers[i].y = gy + 24;
                this.chasmBladeLayers[i].y = h - 245;
                this.chasmMistLayers[i].y = h - 155;
            }
        };
        /** 绘制柔和的大气过渡薄纱（仅在背景切换期间显现） */
        ParallaxBackground.prototype.drawTransitionVeil = function (color) {
            var g = this.transitionVeil.graphics;
            g.clear();
            g.beginFill(color, 1);
            g.drawRect(0, 0, kupa.GameConfig.STAGE_WIDTH, kupa.GameConfig.stageHeight);
            g.endFill();
        };
        /** 每帧更新视差滚动、断崖云海刀阵与平滑原画交叉淡入淡出 */
        ParallaxBackground.prototype.update = function (dt, scrollDx, distanceMeters, isFever) {
            var themeIndex = Math.floor(distanceMeters / 300) % 3;
            var desiredKey = isFever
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
                var raw = Math.min(1, this.fadeElapsed / this.fadeDuration);
                var t = raw * raw * (3 - 2 * raw);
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
            var w = kupa.GameConfig.STAGE_WIDTH;
            var h = kupa.GameConfig.stageHeight;
            var gy = kupa.GameConfig.groundY;
            this.chasmPhase += dt;
            for (var i = 0; i < 2; i++) {
                var c = this.cloudLayers[i];
                c.x -= (22 + scrollDx * 0.08) * dt;
                if (c.x <= -w) {
                    c.x += w * 2;
                }
            }
            for (var i = 0; i < 2; i++) {
                var fh = this.farHillLayers[i];
                fh.x -= scrollDx * 0.18;
                if (fh.x <= -w) {
                    fh.x += w * 2;
                }
            }
            for (var i = 0; i < 2; i++) {
                var m = this.midCityLayers[i];
                m.x -= (35 + scrollDx * 0.42) * dt;
                if (m.x <= -w) {
                    m.x += w * 2;
                }
            }
            var cloudBob = Math.sin(this.chasmPhase * 1.1) * 4;
            var mistBob = Math.cos(this.chasmPhase * 1.4) * 3;
            for (var i = 0; i < 2; i++) {
                var cc = this.chasmCloudLayers[i];
                cc.x -= scrollDx * 0.50 + 18 * dt;
                cc.y = gy + 24 + cloudBob;
                if (cc.x <= -w) {
                    cc.x += w * 2;
                }
                var cb = this.chasmBladeLayers[i];
                cb.x -= scrollDx * 0.82;
                if (cb.x <= -w) {
                    cb.x += w * 2;
                }
                var cm = this.chasmMistLayers[i];
                cm.x -= scrollDx * 1.05 + 32 * dt;
                cm.y = h - 155 + mistBob;
                if (cm.x <= -w) {
                    cm.x += w * 2;
                }
            }
        };
        return ParallaxBackground;
    }(egret.DisplayObjectContainer));
    kupa.ParallaxBackground = ParallaxBackground;
})(kupa || (kupa = {}));
