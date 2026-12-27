var kupa;
(function (kupa) {
    /**
     * O(1) 通用对象池（Core 层）
     *
     * 设计亮点：
     * - 采用 Swap-and-Pop（尾元素交换弹出）移除活跃对象，将 release() 从 O(N) 优化为 O(1)。
     * - 通过内部索引映射表（或对象引用数组 + _poolIndex 标记）防止重复释放导致的脏数据。
     * - 避免跑酷过程中频繁 new / GC 引起的帧率抖动。
     */
    var ObjectPool = /** @class */ (function () {
        /**
         * @param factory 对象工厂函数
         * @param prewarm 预热数量（初始化时预先创建指定数量放入空闲池）
         */
        function ObjectPool(factory, prewarm) {
            if (prewarm === void 0) { prewarm = 0; }
            this.pool = [];
            this.activeList = [];
            this.factory = factory;
            for (var i = 0; i < prewarm; i++) {
                var item = this.factory();
                item.reset();
                item.__poolActiveIdx = -1;
                this.pool.push(item);
            }
        }
        /** 从池中获取一个已重置状态的对象并标记为活跃 */
        ObjectPool.prototype.acquire = function () {
            var item = this.pool.length > 0 ? this.pool.pop() : this.factory();
            item.reset();
            item.__poolActiveIdx = this.activeList.length;
            this.activeList.push(item);
            return item;
        };
        /**
         * O(1) 归还单个活跃对象到空闲池
         * 原理：将活跃数组最后一个元素换到当前被释放位置，然后 pop() 尾部。
         */
        ObjectPool.prototype.release = function (item) {
            var idx = item.__poolActiveIdx;
            if (idx === undefined || idx < 0 || idx >= this.activeList.length || this.activeList[idx] !== item) {
                return;
            }
            var lastIdx = this.activeList.length - 1;
            if (idx !== lastIdx) {
                var lastItem = this.activeList[lastIdx];
                this.activeList[idx] = lastItem;
                lastItem.__poolActiveIdx = idx;
            }
            this.activeList.pop();
            item.__poolActiveIdx = -1;
            item.reset();
            this.pool.push(item);
        };
        /** 批量回收所有活跃对象（用于重置关卡或返回主页） */
        ObjectPool.prototype.releaseAll = function (onRelease) {
            while (this.activeList.length > 0) {
                var item = this.activeList.pop();
                item.__poolActiveIdx = -1;
                if (onRelease) {
                    onRelease(item);
                }
                item.reset();
                this.pool.push(item);
            }
        };
        /** 获取当前所有活跃对象数组（遍历移除时请倒序遍历） */
        ObjectPool.prototype.getActive = function () {
            return this.activeList;
        };
        return ObjectPool;
    }());
    kupa.ObjectPool = ObjectPool;
})(kupa || (kupa = {}));
