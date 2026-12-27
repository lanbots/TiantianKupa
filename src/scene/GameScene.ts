namespace kupa {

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
    export class GameScene extends egret.DisplayObjectContainer {
        public bgLayer: egret.DisplayObjectContainer;
        public worldLayer: egret.DisplayObjectContainer;
        public platformLayer: egret.DisplayObjectContainer;
        public entityLayer: egret.DisplayObjectContainer;
        public playerLayer: egret.DisplayObjectContainer;
        public fxLayer: egret.DisplayObjectContainer;
        public uiLayer: eui.Group;

        private controller: GameController;

        public constructor() {
            super();
            this.bgLayer = new egret.DisplayObjectContainer();
            this.worldLayer = new egret.DisplayObjectContainer();
            this.platformLayer = new egret.DisplayObjectContainer();
            this.entityLayer = new egret.DisplayObjectContainer();
            this.playerLayer = new egret.DisplayObjectContainer();
            this.fxLayer = new egret.DisplayObjectContainer();

            this.uiLayer = new eui.Group();
            // 关键：必须设为 touchThrough = true（而非 touchEnabled = false），
            // 否则 eui.Group.$hitTest 会直接返回 null 导致子按钮无法接收点击。
            this.uiLayer.touchThrough = true;
            this.uiLayer.width = GameConfig.STAGE_WIDTH;
            this.uiLayer.height = GameConfig.stageHeight;

            this.addChild(this.bgLayer);
            this.addChild(this.worldLayer);
            this.worldLayer.addChild(this.platformLayer);
            this.worldLayer.addChild(this.entityLayer);
            this.worldLayer.addChild(this.playerLayer);
            this.addChild(this.fxLayer);
            this.addChild(this.uiLayer);

            this.controller = new GameController(this);
        }

        /** 初始化游戏控制器 */
        public init(): void {
            this.controller.init();
        }

        /** 舞台尺寸变化时同步 uiLayer 尺寸（内部 EUI 组件通过相对约束自动重排）并通知控制器 */
        public relayout(): void {
            this.uiLayer.width = GameConfig.STAGE_WIDTH;
            this.uiLayer.height = GameConfig.stageHeight;
            this.controller.relayout();
        }
    }
}
