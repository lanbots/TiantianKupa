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
     * 结算弹窗界面（View 层，EUI + EXML 皮肤）
     * 对应皮肤：resource/eui_skins/GameOverViewSkin.exml
     * 包含 pendingModel 缓冲机制：若在 childrenCreated 完成前调用 showResult，会在皮肤就绪后自动补刷。
     */
    var GameOverView = /** @class */ (function (_super) {
        __extends(GameOverView, _super);
        function GameOverView(onRestart, onHome) {
            var _this = _super.call(this) || this;
            _this.isReady = false;
            _this.pendingModel = null;
            _this.onRestartCb = onRestart;
            _this.onHomeCb = onHome;
            _this.percentWidth = 100;
            _this.percentHeight = 100;
            _this.skinName = "resource/eui_skins/GameOverViewSkin.exml";
            return _this;
        }
        GameOverView.prototype.childrenCreated = function () {
            var _this = this;
            _super.prototype.childrenCreated.call(this);
            this.isReady = true;
            this.restartBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, function () {
                kupa.AudioManager.instance.play("button");
                _this.onRestartCb();
            }, this);
            this.homeBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, function () {
                kupa.AudioManager.instance.play("button");
                _this.onHomeCb();
            }, this);
            if (this.pendingModel) {
                this.showResult(this.pendingModel);
                this.pendingModel = null;
            }
        };
        /** 填充本局结算数据并播放弹窗入场动画 */
        GameOverView.prototype.showResult = function (model) {
            if (!this.isReady) {
                this.pendingModel = model;
                return;
            }
            var save = kupa.StorageService.load();
            this.newRecordGroup.visible = model.isNewRecord;
            this.scoreValLabel.text = String(Math.floor(model.score));
            this.distValLabel.text = model.distanceMeters + " m";
            this.coinValLabel.text = String(model.runCoins);
            this.bestValLabel.text = String(save.bestScore);
            this.panelGroup.scaleX = 0.85;
            this.panelGroup.scaleY = 0.85;
            this.panelGroup.alpha = 0;
            egret.Tween.get(this.panelGroup)
                .to({ scaleX: 1, scaleY: 1, alpha: 1 }, 220, egret.Ease.backOut);
        };
        return GameOverView;
    }(eui.Component));
    kupa.GameOverView = GameOverView;
})(kupa || (kupa = {}));
