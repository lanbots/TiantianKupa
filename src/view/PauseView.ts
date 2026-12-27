namespace kupa {

    /**
     * 暂停弹窗界面（View 层，EUI + EXML 皮肤）
     * 对应皮肤：resource/eui_skins/PauseViewSkin.exml
     */
    export class PauseView extends eui.Component {
        public panelGroup: eui.Group;
        public resumeBtn: eui.Button;
        public restartBtn: eui.Button;
        public homeBtn: eui.Button;

        private onResumeCb: () => void;
        private onRestartCb: () => void;
        private onHomeCb: () => void;
        private isReady: boolean = false;

        public constructor(onResume: () => void, onRestart: () => void, onHome: () => void) {
            super();
            this.onResumeCb = onResume;
            this.onRestartCb = onRestart;
            this.onHomeCb = onHome;
            this.percentWidth = 100;
            this.percentHeight = 100;
            this.skinName = "resource/eui_skins/PauseViewSkin.exml";
        }

        protected childrenCreated(): void {
            super.childrenCreated();
            this.isReady = true;

            this.resumeBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, () => {
                AudioManager.instance.play("button");
                this.onResumeCb();
            }, this);

            this.restartBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, () => {
                AudioManager.instance.play("button");
                this.onRestartCb();
            }, this);

            this.homeBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, () => {
                AudioManager.instance.play("button");
                this.onHomeCb();
            }, this);
        }

        /** 播放弹窗 Q 弹放大入场动画 */
        public playShowAnim(): void {
            if (!this.isReady || !this.panelGroup) {
                return;
            }
            this.panelGroup.scaleX = 0.85;
            this.panelGroup.scaleY = 0.85;
            this.panelGroup.alpha = 0;
            egret.Tween.get(this.panelGroup)
                .to({ scaleX: 1, scaleY: 1, alpha: 1 }, 200, egret.Ease.backOut);
        }
    }
}
