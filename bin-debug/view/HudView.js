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
     * 局内实时 HUD 界面（View 层，EUI + EXML 皮肤）
     *
     * 对应皮肤：resource/eui_skins/HudViewSkin.exml
     * 设计要点：
     * - 自身 touchEnabled = false，且底部按钮组设置 touchThrough = true，
     *   确保玩家点击屏幕左/右空白区域时事件能顺利透传给 GameScene 上的 InputSystem。
     * - 所有功能按钮（音效、暂停、滑铲、跳跃）均在 TOUCH_BEGIN 阻止冒泡，防止误触分屏逻辑。
     */
    var HudView = /** @class */ (function (_super) {
        __extends(HudView, _super);
        function HudView(onJump, onJumpRelease, onSlide, onPause, onMute) {
            var _this = _super.call(this) || this;
            _this.warningTimer = 0;
            _this.lastFeverState = false;
            _this.isReady = false;
            _this.onJumpCb = onJump;
            _this.onJumpReleaseCb = onJumpRelease;
            _this.onSlideCb = onSlide;
            _this.onPauseCb = onPause;
            _this.onMuteCb = onMute;
            _this.touchEnabled = false;
            _this.percentWidth = 100;
            _this.percentHeight = 100;
            _this.skinName = "resource/eui_skins/HudViewSkin.exml";
            return _this;
        }
        HudView.prototype.childrenCreated = function () {
            var _this = this;
            _super.prototype.childrenCreated.call(this);
            this.isReady = true;
            // 确保在通透磨砂蓝玻璃底上始终保持高对比度纯白/天青/暖金文字
            this.scoreLabel.textColor = 0xFFFFFF;
            this.scoreLabel.stroke = 1.5;
            this.scoreLabel.strokeColor = 0x0F2942;
            this.distLabel.textColor = 0x7DD3FC;
            this.distLabel.stroke = 1;
            this.distLabel.strokeColor = 0x0F2942;
            this.coinLabel.textColor = 0xFDE047;
            this.coinLabel.stroke = 1;
            this.coinLabel.strokeColor = 0x0F2942;
            this.feverLabel.textColor = 0xFFFFFF;
            this.feverLabel.stroke = 2;
            this.feverLabel.strokeColor = 0x0F2942;
            this.pauseBtn.icon = "ui_icon_pause_png";
            this.refreshMuteLabel();
            this.muteBtn.addEventListener(egret.TouchEvent.TOUCH_BEGIN, function (e) {
                e.stopPropagation();
            }, this);
            this.muteBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, function (e) {
                e.stopPropagation();
                _this.onMuteCb();
            }, this);
            this.pauseBtn.addEventListener(egret.TouchEvent.TOUCH_BEGIN, function (e) {
                e.stopPropagation();
            }, this);
            this.pauseBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, function (e) {
                e.stopPropagation();
                _this.onPauseCb();
            }, this);
            // 左下「滑铲」按钮（含 TOUCH_CANCEL 防止系统打断导致卡住滑铲状态）
            this.slideBtn.addEventListener(egret.TouchEvent.TOUCH_BEGIN, function (e) {
                e.stopPropagation();
                _this.onSlideCb(true);
            }, this);
            this.slideBtn.addEventListener(egret.TouchEvent.TOUCH_END, function (e) {
                e.stopPropagation();
                _this.onSlideCb(false);
            }, this);
            this.slideBtn.addEventListener(egret.TouchEvent.TOUCH_RELEASE_OUTSIDE, function (e) {
                e.stopPropagation();
                _this.onSlideCb(false);
            }, this);
            this.slideBtn.addEventListener(egret.TouchEvent.TOUCH_CANCEL, function (e) {
                e.stopPropagation();
                _this.onSlideCb(false);
            }, this);
            // 右下「跳跃」按钮（支持短按低跳 / 长按高跳）
            this.jumpBtn.addEventListener(egret.TouchEvent.TOUCH_BEGIN, function (e) {
                e.stopPropagation();
                _this.onJumpCb();
            }, this);
            this.jumpBtn.addEventListener(egret.TouchEvent.TOUCH_END, function (e) {
                e.stopPropagation();
                _this.onJumpReleaseCb();
            }, this);
            this.jumpBtn.addEventListener(egret.TouchEvent.TOUCH_RELEASE_OUTSIDE, function (e) {
                e.stopPropagation();
                _this.onJumpReleaseCb();
            }, this);
            this.jumpBtn.addEventListener(egret.TouchEvent.TOUCH_CANCEL, function (e) {
                e.stopPropagation();
                _this.onJumpReleaseCb();
            }, this);
        };
        /** 显示右侧导弹来袭预警标志（约 1.1 秒闪烁） */
        HudView.prototype.showWarning = function (y) {
            if (!this.isReady) {
                return;
            }
            this.warningBadge.top = Math.max(220, Math.min(kupa.GameConfig.groundY - 60, y - 34));
            this.warningBadge.visible = true;
            this.warningTimer = 1.1;
        };
        /** 刷新静音按钮图标 */
        HudView.prototype.refreshMuteLabel = function () {
            if (!this.isReady) {
                return;
            }
            this.muteBtn.icon = kupa.AudioManager.instance.muted ? "ui_icon_sound_off_png" : "ui_icon_sound_on_png";
        };
        /** 同步刷新分数、距离、金币、连击、Fever 进度条与道具 Buff 倒计时 */
        HudView.prototype.update = function (dt, model) {
            if (!this.isReady) {
                return;
            }
            this.scoreLabel.text = String(Math.floor(model.score));
            this.distLabel.text = model.distanceMeters + " m";
            this.coinLabel.text = String(model.runCoins);
            this.comboLabel.text = model.combo >= 3 ? model.combo + " 连击!" : "";
            var pct = Math.max(0, Math.min(1, model.feverEnergy / kupa.GameConfig.FEVER_MAX));
            var maxBarW = Math.max(0, kupa.GameConfig.STAGE_WIDTH - 48 - 26);
            this.feverFillImg.width = pct > 0.01 ? Math.max(26, maxBarW * pct) : 0;
            if (model.isFever !== this.lastFeverState) {
                this.lastFeverState = model.isFever;
                this.feverFillImg.source = model.isFever ? "ui_bar_fill_gold_png" : "ui_bar_fill_pink_png";
            }
            this.feverLabel.text = model.isFever ? "无双觉醒! " + model.feverTimer.toFixed(1) + "s" : "无双觉醒";
            var buffs = [];
            if (model.shieldActive)
                buffs.push("八卦金盾");
            if (model.magnetTimer > 0)
                buffs.push("聚宝令 " + model.magnetTimer.toFixed(1) + "s");
            if (model.dashTimer > 0)
                buffs.push("神行 " + model.dashTimer.toFixed(1) + "s");
            this.buffLabel.text = buffs.join("  |  ");
            if (this.warningTimer > 0) {
                this.warningTimer -= dt;
                this.warningBadge.visible = Math.sin(this.warningTimer * 28) > 0;
                if (this.warningTimer <= 0) {
                    this.warningBadge.visible = false;
                }
            }
        };
        return HudView;
    }(eui.Component));
    kupa.HudView = HudView;
})(kupa || (kupa = {}));
