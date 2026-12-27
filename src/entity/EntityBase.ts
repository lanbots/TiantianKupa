namespace kupa {

    /**
     * 世界实体基类（Entity 层）
     *
     * 继承自轻量级 egret.DisplayObjectContainer（而非 EUI 组件），并实现 IPoolable，
     * 保证高频移动、碰撞与对象池复用时零多余布局开销。
     */
    export class EntityBase extends egret.DisplayObjectContainer implements IPoolable {
        /** 当前实体是否处于活跃状态 */
        public active: boolean = false;
        /** 实体逻辑宽度 */
        public entityWidth: number = 0;
        /** 实体逻辑高度 */
        public entityHeight: number = 0;

        /** 对象池回收与复用时重置变换属性 */
        public reset(): void {
            this.active = false;
            this.x = 0;
            this.y = 0;
            this.alpha = 1;
            this.scaleX = 1;
            this.scaleY = 1;
            this.rotation = 0;
            this.visible = true;
        }

        /**
         * 计算实体的世界碰撞矩形（AABB）
         * @param outRect 外部传入的复用 Rectangle 实例，避免每帧 new 造成 GC 压力
         */
        public getHitbox(outRect: egret.Rectangle): egret.Rectangle {
            outRect.setTo(this.x, this.y, this.entityWidth, this.entityHeight);
            return outRect;
        }
    }
}
