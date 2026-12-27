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
/**
 * 资源加载进度界面
 *
 * 实现 RES.PromiseTaskReporter 接口：
 * 当 RES.loadGroup("preload", 0, loadingView) 执行时，
 * 引擎会在每个资源加载完成后自动调用 onProgress(current, total) 更新进度条。
 * 由于此时外部图片尚未加载完成，本界面使用纯 Egret 矢量绘图保证零延迟首帧渲染。
 */
var LoadingUI = /** @class */ (function (_super) {
    __extends(LoadingUI, _super);
    function LoadingUI() {
        var _this = _super.call(this) || this;
        _this.createView();
        return _this;
    }
    /** 构建深蓝夜空背景、游戏标题与矢量进度条 */
    LoadingUI.prototype.createView = function () {
        var w = kupa.GameConfig.STAGE_WIDTH;
        var h = kupa.GameConfig.stageHeight;
        var centerY = Math.round(h * 0.45);
        var bg = new egret.Shape();
        bg.graphics.beginFill(0x38BDF8, 1);
        bg.graphics.drawRect(0, 0, w, h);
        bg.graphics.endFill();
        this.addChild(bg);
        var title = new egret.TextField();
        title.text = "天天酷跑";
        title.size = 56;
        title.bold = true;
        title.textColor = 0xFFFDF5;
        title.stroke = 3;
        title.strokeColor = 0x0369A1;
        title.width = w;
        title.textAlign = egret.HorizontalAlign.CENTER;
        title.y = centerY - 120;
        this.addChild(title);
        var barW = 420;
        var barX = (w - barW) * 0.5;
        var barBg = new egret.Shape();
        barBg.graphics.beginFill(0xE0F2FE, 1);
        barBg.graphics.lineStyle(2.5, 0xF59E0B, 0.95);
        barBg.graphics.drawRoundRect(barX, centerY, barW, 16, 8);
        barBg.graphics.endFill();
        this.addChild(barBg);
        this.barFill = new egret.Shape();
        this.barFill.x = barX;
        this.barFill.y = centerY;
        this.addChild(this.barFill);
        this.textField = new egret.TextField();
        this.textField.y = centerY + 34;
        this.textField.width = w;
        this.textField.size = 22;
        this.textField.bold = true;
        this.textField.textColor = 0xFFFDF5;
        this.textField.textAlign = egret.HorizontalAlign.CENTER;
        this.textField.text = "正在召唤国潮小将...";
        this.addChild(this.textField);
    };
    /** RES 资源加载进度回调 */
    LoadingUI.prototype.onProgress = function (current, total) {
        var pct = total > 0 ? Math.min(1, current / total) : 1;
        this.barFill.graphics.clear();
        this.barFill.graphics.beginFill(0xFFD447, 1);
        this.barFill.graphics.drawRoundRect(0, 0, Math.max(16, 420 * pct), 16, 8);
        this.barFill.graphics.endFill();
        this.textField.text = "正在召唤国潮小将... " + Math.round(pct * 100) + "%";
    };
    return LoadingUI;
}(egret.Sprite));
