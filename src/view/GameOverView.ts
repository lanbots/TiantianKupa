namespace kupa {

    /**
     * 结算弹窗界面（View 层，EUI + EXML 皮肤）
     * 对应皮肤：resource/eui_skins/GameOverViewSkin.exml
     * 包含 pendingModel 缓冲机制：若在 childrenCreated 完成前调用 showResult，会在皮肤就绪后自动补刷。
     */
    export class GameOverView extends eui.Component {
        public panelGroup: eui.Group;
        public newRecordGroup: eui.Group;
        public scoreValLabel: eui.Label;
        public distValLabel: eui.Label;
        public coinValLabel: eui.Label;
        public bestValLabel: eui.Label;
        public restartBtn: eui.Button;
        public homeBtn: eui.Button;

        private onRestartCb: () => void;
        private onHomeCb: () => void;
        private isReady: boolean = false;
        private pendingModel: GameModel | null = null;

        public constructor(onRestart: () => void, onHome: () => void) {
            super();
            this.onRestartCb = onRestart;
            this.onHomeCb = onHome;
            this.percentWidth = 100;
            this.percentHeight = 100;
            this.skinName = "resource/eui_skins/GameOverViewSkin.exml";
        }

        protected childrenCreated(): void {
            super.childrenCreated();
            this.isReady = true;

            this.restartBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, () => {
                AudioManager.instance.play("button");
                this.onRestartCb();
            }, this);

            this.homeBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, () => {
                AudioManager.instance.play("button");
                this.onHomeCb();
            }, this);

            if (this.pendingModel) {
                this.showResult(this.pendingModel);
                this.pendingModel = null;
            }
        }

        /** 填充本局结算数据并播放弹窗入场动画 */
        public showResult(model: GameModel): void {
            if (!this.isReady) {
                this.pendingModel = model;
                return;
            }
            const save = StorageService.load();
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
        }
    }
}
