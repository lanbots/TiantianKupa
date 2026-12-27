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
     * 世界实体基类（Entity 层）
     *
     * 继承自轻量级 egret.DisplayObjectContainer（而非 EUI 组件），并实现 IPoolable，
     * 保证高频移动、碰撞与对象池复用时零多余布局开销。
     */
    var EntityBase = /** @class */ (function (_super) {
        __extends(EntityBase, _super);
        function EntityBase() {
            var _this = _super !== null && _super.apply(this, arguments) || this;
            /** 当前实体是否处于活跃状态 */
            _this.active = false;
            /** 实体逻辑宽度 */
            _this.entityWidth = 0;
            /** 实体逻辑高度 */
            _this.entityHeight = 0;
            return _this;
        }
        /** 对象池回收与复用时重置变换属性 */
        EntityBase.prototype.reset = function () {
            this.active = false;
            this.x = 0;
            this.y = 0;
            this.alpha = 1;
            this.scaleX = 1;
            this.scaleY = 1;
            this.rotation = 0;
            this.visible = true;
        };
        /**
         * 计算实体的世界碰撞矩形（AABB）
         * @param outRect 外部传入的复用 Rectangle 实例，避免每帧 new 造成 GC 压力
         */
        EntityBase.prototype.getHitbox = function (outRect) {
            outRect.setTo(this.x, this.y, this.entityWidth, this.entityHeight);
            return outRect;
        };
        return EntityBase;
    }(egret.DisplayObjectContainer));
    kupa.EntityBase = EntityBase;
})(kupa || (kupa = {}));
