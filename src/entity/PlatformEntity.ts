namespace kupa {

    /**
     * 平台实体类（Entity 层）
     *
     * 支持 3 种类型：
     * - GROUND：地面跑道（使用 BitmapFillMode.REPEAT 水平无缝平铺至舞台底部）
     * - FLOATING：空中悬浮跳台（单向穿透，从下方穿过不碰撞，从上方落脚着陆）
     * - SPRING：弹簧跳板（踩中触发弹射高跳并播放弹性缩放动画）
     */
    export class PlatformEntity extends EntityBase {
        public kind: PlatformKind = "GROUND";
        public springBounce: number = 0;

        private sprite: egret.Bitmap;
        private leftCap: egret.Bitmap;
        private rightCap: egret.Bitmap;

        public constructor() {
            super();
            this.sprite = new egret.Bitmap();
            this.addChild(this.sprite);
            this.leftCap = new egret.Bitmap();
            this.leftCap.visible = false;
            this.addChild(this.leftCap);
            this.rightCap = new egret.Bitmap();
            this.rightCap.visible = false;
            this.addChild(this.rightCap);
        }

        /** 初始化平台贴图与尺寸 */
        public setup(x: number, y: number, width: number, kind: PlatformKind, isFever: boolean = false): void {
            this.active = true;
            this.x = x;
            this.y = y;
            this.kind = kind;
            this.entityWidth = width;
            this.springBounce = 0;

            if (kind === "GROUND") {
                this.entityHeight = GameConfig.STAGE_HEIGHT - y + 40;
                const capW = 56;
                const innerMargin = 46; // 10px outer shadow + 46px wall overlap = 56px

                this.leftCap.texture = RES.getRes(isFever ? "ground_cap_left_fever_png" : "ground_cap_left_png");
                this.leftCap.x = -10;
                this.leftCap.y = 0;
                this.leftCap.width = capW;
                this.leftCap.height = this.entityHeight;
                this.leftCap.visible = true;

                this.rightCap.texture = RES.getRes(isFever ? "ground_cap_right_fever_png" : "ground_cap_right_png");
                this.rightCap.x = width - innerMargin;
                this.rightCap.y = 0;
                this.rightCap.width = capW;
                this.rightCap.height = this.entityHeight;
                this.rightCap.visible = true;

                const midW = Math.max(0, width - innerMargin * 2);
                if (midW > 0) {
                    this.sprite.texture = RES.getRes(isFever ? "ground_tile_fever_png" : "ground_tile_png");
                    this.sprite.fillMode = egret.BitmapFillMode.REPEAT;
                    this.sprite.x = innerMargin;
                    this.sprite.y = 0;
                    this.sprite.width = midW;
                    this.sprite.height = this.entityHeight;
                    this.sprite.visible = true;
                } else {
                    this.sprite.visible = false;
                }
            } else if (kind === "FLOATING") {
                this.leftCap.visible = false;
                this.rightCap.visible = false;
                this.sprite.visible = true;
                this.entityHeight = 24;
                this.sprite.texture = RES.getRes(isFever ? "platform_float_fever_png" : "platform_float_png");
                this.sprite.fillMode = egret.BitmapFillMode.SCALE;
                this.sprite.x = 0;
                this.sprite.width = width;
                this.sprite.height = 42;
                this.sprite.y = 0;
            } else {
                this.leftCap.visible = false;
                this.rightCap.visible = false;
                this.sprite.visible = true;
                this.entityHeight = 24;
                this.sprite.texture = RES.getRes("spring_png");
                this.sprite.fillMode = egret.BitmapFillMode.SCALE;
                this.sprite.x = 0;
                this.sprite.width = width;
                this.sprite.height = 46;
                this.sprite.y = -40;
            }
        }

        /** 触发弹簧弹跳视觉反馈 */
        public triggerSpring(): void {
            this.springBounce = 1.0;
        }

        /** 衰减弹簧回弹动画 */
        public updateSpring(dt: number): void {
            if (this.springBounce > 0) {
                this.springBounce = Math.max(0, this.springBounce - dt * 5);
                this.scaleY = 1 + this.springBounce * 0.45;
            } else {
                this.scaleY = 1;
            }
        }

        public getHitbox(outRect: egret.Rectangle): egret.Rectangle {
            if (this.kind === "SPRING") {
                outRect.setTo(this.x, this.y - 18, this.entityWidth, 22);
            } else {
                outRect.setTo(this.x, this.y, this.entityWidth, this.entityHeight);
            }
            return outRect;
        }
    }
}
