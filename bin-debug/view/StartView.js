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
     * 首页开始界面（View 层，EUI + EXML 皮肤）
     *
     * 对应皮肤：resource/eui_skins/StartViewSkin.exml
     * 设计要点：
     * - 采用相对约束布局（top / bottom / horizontalCenter），自动适配 720×1280～1560。
     * - 保持中部跑道透明开放，让玩家在开局前即可预览龙骨主角的待机奔跑动画。
     * - 呼吸动画仅作用于 alpha，避免修改 anchorOffset 破坏 EUI 居中点击热区。
     */
    var StartView = /** @class */ (function (_super) {
        __extends(StartView, _super);
        function StartView(onStart, onMute) {
            var _this = _super.call(this) || this;
            _this.isReady = false;
            _this.onStartCb = onStart;
            _this.onMuteCb = onMute;
            _this.percentWidth = 100;
            _this.percentHeight = 100;
            _this.skinName = "resource/eui_skins/StartViewSkin.exml";
            return _this;
        }
        /** EUI 皮肤节点解析完成后触发：绑定按钮事件与呼吸动画 */
        StartView.prototype.childrenCreated = function () {
            var _this = this;
            _super.prototype.childrenCreated.call(this);
            this.isReady = true;
            this.startBtn.addEventListener(egret.TouchEvent.TOUCH_BEGIN, function (e) {
                e.stopPropagation();
            }, this);
            this.startBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, function (e) {
                e.stopPropagation();
                kupa.AudioManager.instance.play("button");
                _this.onStartCb();
            }, this);
            this.muteBtn.addEventListener(egret.TouchEvent.TOUCH_BEGIN, function (e) {
                e.stopPropagation();
            }, this);
            this.muteBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, function (e) {
                e.stopPropagation();
                _this.onMuteCb();
                _this.refresh();
            }, this);
            egret.Tween.get(this.startBtn, { loop: true })
                .to({ alpha: 0.88 }, 750, egret.Ease.sineInOut)
                .to({ alpha: 1.0 }, 750, egret.Ease.sineInOut);
            this.refresh();
        };
        /** 从 StorageService 刷新历史最高分、最远距离与音效图标 */
        StartView.prototype.refresh = function () {
            if (!this.isReady) {
                return;
            }
            var save = kupa.StorageService.load();
            this.bestScoreLabel.text = "最高 " + save.bestScore;
            this.bestDistLabel.text = "最远 " + save.bestDistance + " m";
            this.muteBtn.icon = kupa.AudioManager.instance.muted ? "ui_icon_sound_off_png" : "ui_icon_sound_on_png";
        };
        return StartView;
    }(eui.Component));
    kupa.StartView = StartView;
})(kupa || (kupa = {}));
