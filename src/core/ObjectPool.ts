namespace kupa {

    /**
     * 可池化对象契约接口
     * 所有进入 ObjectPool 的实体或特效对象都必须实现 reset()，在回收与复用时重置状态。
     */
    export interface IPoolable {
        reset(): void;
    }

    /**
     * O(1) 通用对象池（Core 层）
     *
     * 设计亮点：
     * - 采用 Swap-and-Pop（尾元素交换弹出）移除活跃对象，将 release() 从 O(N) 优化为 O(1)。
     * - 通过内部索引映射表（或对象引用数组 + _poolIndex 标记）防止重复释放导致的脏数据。
     * - 避免跑酷过程中频繁 new / GC 引起的帧率抖动。
     */
    export class ObjectPool<T extends IPoolable> {
        private pool: T[] = [];
        private factory: () => T;
        private activeList: T[] = [];

        /**
         * @param factory 对象工厂函数
         * @param prewarm 预热数量（初始化时预先创建指定数量放入空闲池）
         */
        public constructor(factory: () => T, prewarm: number = 0) {
            this.factory = factory;
            for (let i = 0; i < prewarm; i++) {
                const item = this.factory();
                item.reset();
                (item as any).__poolActiveIdx = -1;
                this.pool.push(item);
            }
        }

        /** 从池中获取一个已重置状态的对象并标记为活跃 */
        public acquire(): T {
            const item = this.pool.length > 0 ? (this.pool.pop() as T) : this.factory();
            item.reset();
            (item as any).__poolActiveIdx = this.activeList.length;
            this.activeList.push(item);
            return item;
        }

        /**
         * O(1) 归还单个活跃对象到空闲池
         * 原理：将活跃数组最后一个元素换到当前被释放位置，然后 pop() 尾部。
         */
        public release(item: T): void {
            const idx: number = (item as any).__poolActiveIdx;
            if (idx === undefined || idx < 0 || idx >= this.activeList.length || this.activeList[idx] !== item) {
                return;
            }
            const lastIdx = this.activeList.length - 1;
            if (idx !== lastIdx) {
                const lastItem = this.activeList[lastIdx];
                this.activeList[idx] = lastItem;
                (lastItem as any).__poolActiveIdx = idx;
            }
            this.activeList.pop();
            (item as any).__poolActiveIdx = -1;

            item.reset();
            this.pool.push(item);
        }

        /** 批量回收所有活跃对象（用于重置关卡或返回主页） */
        public releaseAll(onRelease?: (item: T) => void): void {
            while (this.activeList.length > 0) {
                const item = this.activeList.pop() as T;
                (item as any).__poolActiveIdx = -1;
                if (onRelease) {
                    onRelease(item);
                }
                item.reset();
                this.pool.push(item);
            }
        }

        /** 获取当前所有活跃对象数组（遍历移除时请倒序遍历） */
        public getActive(): T[] {
            return this.activeList;
        }
    }
}
