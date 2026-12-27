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
     * 主游戏场景显示树根容器（Scene 层）
     *
     * 采用「游戏世界纯 Egret + UI 面板 EUI/EXML」混合分层架构：
     * - bgLayer：视差背景层
     * - worldLayer：物理世界层（挂接 cameraFx 屏幕震动偏移）
     *   - platformLayer：地面与悬浮平台
     *   - entityLayer：障碍物与收集物
     *   - playerLayer：主角龙骨容器
     * - fxLayer：全屏粒子、飘字与速度线层
     * - uiLayer：EUI 界面层（使用 touchThrough=true 实现空白区点击穿透至 InputSystem）
     */
    var GameScene = /** @class */ (function (_super) {
        __extends(GameScene, _super);
        function GameScene() {
            var _this = _super.call(this) || this;
            _this.bgLayer = new egret.DisplayObjectContainer();
            _this.worldLayer = new egret.DisplayObjectContainer();
            _this.platformLayer = new egret.DisplayObjectContainer();
            _this.entityLayer = new egret.DisplayObjectContainer();
            _this.playerLayer = new egret.DisplayObjectContainer();
            _this.fxLayer = new egret.DisplayObjectContainer();
            _this.uiLayer = new eui.Group();
            // 关键：必须设为 touchThrough = true（而非 touchEnabled = false），
            // 否则 eui.Group.$hitTest 会直接返回 null 导致子按钮无法接收点击。
            _this.uiLayer.touchThrough = true;
            _this.uiLayer.width = kupa.GameConfig.STAGE_WIDTH;
            _this.uiLayer.height = kupa.GameConfig.stageHeight;
            _this.addChild(_this.bgLayer);
            _this.addChild(_this.worldLayer);
            _this.worldLayer.addChild(_this.platformLayer);
            _this.worldLayer.addChild(_this.entityLayer);
            _this.worldLayer.addChild(_this.playerLayer);
            _this.addChild(_this.fxLayer);
            _this.addChild(_this.uiLayer);
            _this.controller = new kupa.GameController(_this);
            return _this;
        }
        /** 初始化游戏控制器 */
        GameScene.prototype.init = function () {
            this.controller.init();
        };
        /** 舞台尺寸变化时同步 uiLayer 尺寸（内部 EUI 组件通过相对约束自动重排）并通知控制器 */
        GameScene.prototype.relayout = function () {
            this.uiLayer.width = kupa.GameConfig.STAGE_WIDTH;
            this.uiLayer.height = kupa.GameConfig.stageHeight;
            this.controller.relayout();
        };
        return GameScene;
    }(egret.DisplayObjectContainer));
    kupa.GameScene = GameScene;
})(kupa || (kupa = {}));
