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
     * 暂停弹窗界面（View 层，EUI + EXML 皮肤）
     * 对应皮肤：resource/eui_skins/PauseViewSkin.exml
     */
    var PauseView = /** @class */ (function (_super) {
        __extends(PauseView, _super);
        function PauseView(onResume, onRestart, onHome) {
            var _this = _super.call(this) || this;
            _this.isReady = false;
            _this.onResumeCb = onResume;
            _this.onRestartCb = onRestart;
            _this.onHomeCb = onHome;
            _this.percentWidth = 100;
            _this.percentHeight = 100;
            _this.skinName = "resource/eui_skins/PauseViewSkin.exml";
            return _this;
        }
        PauseView.prototype.childrenCreated = function () {
            var _this = this;
            _super.prototype.childrenCreated.call(this);
            this.isReady = true;
            this.resumeBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, function () {
                kupa.AudioManager.instance.play("button");
                _this.onResumeCb();
            }, this);
            this.restartBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, function () {
                kupa.AudioManager.instance.play("button");
                _this.onRestartCb();
            }, this);
            this.homeBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, function () {
                kupa.AudioManager.instance.play("button");
                _this.onHomeCb();
            }, this);
        };
        /** 播放弹窗 Q 弹放大入场动画 */
        PauseView.prototype.playShowAnim = function () {
            if (!this.isReady || !this.panelGroup) {
                return;
            }
            this.panelGroup.scaleX = 0.85;
            this.panelGroup.scaleY = 0.85;
            this.panelGroup.alpha = 0;
            egret.Tween.get(this.panelGroup)
                .to({ scaleX: 1, scaleY: 1, alpha: 1 }, 200, egret.Ease.backOut);
        };
        return PauseView;
    }(eui.Component));
    kupa.PauseView = PauseView;
})(kupa || (kupa = {}));
