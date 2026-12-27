namespace kupa {

    /**
     * 收集物与道具实体类（Entity 层）
     *
     * 包含：COIN（金币）、STAR（高分星星）、MAGNET（磁铁）、SHIELD（护盾）、DASH（极速冲刺）。
     * 当磁铁或超级奖励激活时，进入半径内的金币/星星会沿向量平滑吸附至主角位置。
     */
    export class CollectibleEntity extends EntityBase {
        public kind: CollectibleKind = "COIN";
        public collected: boolean = false;

        private baseY: number = 0;
        private bobPhase: number = 0;
        private sprite: egret.Bitmap;

        public constructor() {
            super();
            this.sprite = new egret.Bitmap();
            this.addChild(this.sprite);
        }

        /** 配置贴图资源与中心锚点 */
        public setup(x: number, y: number, kind: CollectibleKind): void {
            this.active = true;
            this.collected = false;
            this.x = x;
            this.y = y;
            this.baseY = y;
            this.kind = kind;
            this.bobPhase = x * 0.02;

            let resKey = "coin_png";
            let size = 38;
            if (kind === "STAR") {
                resKey = "star_png";
                size = 46;
            } else if (kind === "MAGNET") {
                resKey = "magnet_png";
                size = 52;
            } else if (kind === "SHIELD") {
                resKey = "shield_png";
                size = 52;
            } else if (kind === "DASH") {
                resKey = "dash_png";
                size = 52;
            }

            this.sprite.texture = RES.getRes(resKey);
            this.sprite.width = size;
            this.sprite.height = size;
            this.sprite.anchorOffsetX = size * 0.5;
            this.sprite.anchorOffsetY = size * 0.5;
            this.sprite.scaleX = 1;
            this.sprite.scaleY = 1;

            this.entityWidth = size - 4;
            this.entityHeight = size - 4;
        }

        /** 每帧更新滚动、上下悬浮动画、金币自转及磁铁向量吸附 */
        public updateCollectible(dt: number, scrollDx: number, magnetActive: boolean, targetX: number, targetY: number): void {
            this.x -= scrollDx;
            this.bobPhase += dt * 5;

            if (magnetActive && (this.kind === "COIN" || this.kind === "STAR")) {
                const dx = targetX - this.x;
                const dy = targetY - this.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < GameConfig.MAGNET_RADIUS && dist > 1) {
                    const pull = 920 * dt;
                    this.x += (dx / dist) * pull;
                    this.y += (dy / dist) * pull;
                    return;
                }
            }

            this.y = this.baseY + Math.sin(this.bobPhase) * 5;
            if (this.kind === "COIN") {
                this.sprite.scaleX = 0.72 + Math.abs(Math.cos(this.bobPhase * 0.8)) * 0.28;
            } else {
                this.sprite.scaleX = 1;
            }
        }

        public getHitbox(outRect: egret.Rectangle): egret.Rectangle {
            const half = this.entityWidth * 0.5;
            outRect.setTo(this.x - half, this.y - half, this.entityWidth, this.entityHeight);
            return outRect;
        }
    }
}
