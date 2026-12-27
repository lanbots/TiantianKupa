namespace kupa {

    /**
     * 首页开始界面（View 层，EUI + EXML 皮肤）
     *
     * 对应皮肤：resource/eui_skins/StartViewSkin.exml
     * 设计要点：
     * - 采用相对约束布局（top / bottom / horizontalCenter），自动适配 720×1280～1560。
     * - 保持中部跑道透明开放，让玩家在开局前即可预览龙骨主角的待机奔跑动画。
     * - 呼吸动画仅作用于 alpha，避免修改 anchorOffset 破坏 EUI 居中点击热区。
     */
    export class StartView extends eui.Component {
        public bestScoreLabel: eui.Label;
        public bestDistLabel: eui.Label;
        public muteBtn: eui.Button;
        public startBtn: eui.Button;

        private onStartCb: () => void;
        private onMuteCb: () => void;
        private isReady: boolean = false;

        public constructor(onStart: () => void, onMute: () => void) {
            super();
            this.onStartCb = onStart;
            this.onMuteCb = onMute;
            this.percentWidth = 100;
            this.percentHeight = 100;
            this.skinName = "resource/eui_skins/StartViewSkin.exml";
        }

        /** EUI 皮肤节点解析完成后触发：绑定按钮事件与呼吸动画 */
        protected childrenCreated(): void {
            super.childrenCreated();
            this.isReady = true;

            this.startBtn.addEventListener(egret.TouchEvent.TOUCH_BEGIN, (e: egret.TouchEvent) => {
                e.stopPropagation();
            }, this);
            this.startBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, (e: egret.TouchEvent) => {
                e.stopPropagation();
                AudioManager.instance.play("button");
                this.onStartCb();
            }, this);

            this.muteBtn.addEventListener(egret.TouchEvent.TOUCH_BEGIN, (e: egret.TouchEvent) => {
                e.stopPropagation();
            }, this);
            this.muteBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, (e: egret.TouchEvent) => {
                e.stopPropagation();
                this.onMuteCb();
                this.refresh();
            }, this);

            egret.Tween.get(this.startBtn, { loop: true })
                .to({ alpha: 0.88 }, 750, egret.Ease.sineInOut)
                .to({ alpha: 1.0 }, 750, egret.Ease.sineInOut);

            this.refresh();
        }

        /** 从 StorageService 刷新历史最高分、最远距离与音效图标 */
        public refresh(): void {
            if (!this.isReady) {
                return;
            }
            const save = StorageService.load();
            this.bestScoreLabel.text = "最高 " + save.bestScore;
            this.bestDistLabel.text = "最远 " + save.bestDistance + " m";
            this.muteBtn.icon = AudioManager.instance.muted ? "ui_icon_sound_off_png" : "ui_icon_sound_on_png";
        }
    }
}
