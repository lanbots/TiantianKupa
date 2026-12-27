namespace kupa {

    /** 全局事件名称常量表，避免硬编码字符串拼写错误 */
    export const GameEvents = {
        STATE_CHANGED: "STATE_CHANGED",
        FEVER_STARTED: "FEVER_STARTED",
        FEVER_ENDED: "FEVER_ENDED",
        BUFF_UPDATED: "BUFF_UPDATED",
        MISSILE_WARNING: "MISSILE_WARNING",
        SCREEN_SHAKE: "SCREEN_SHAKE"
    };

    interface EventListenerEntry {
        fn: (data?: any) => void;
        thisObj: any;
    }

    /**
     * 轻量级发布-订阅事件总线（Core 层）
     *
     * 用于解耦底层 System/Entity 与上层 View/CameraEffect：
     * 例如 ObstacleEntity 无需持有 HudView 引用，只需 emit(MISSILE_WARNING) 即可触发预警闪烁。
     */
    export class EventBus {
        private static _instance: EventBus;
        private listeners: { [event: string]: EventListenerEntry[] } = {};

        public static get instance(): EventBus {
            if (!EventBus._instance) {
                EventBus._instance = new EventBus();
            }
            return EventBus._instance;
        }

        /** 订阅事件（自动去重，避免同一回调被重复注册） */
        public on(event: string, fn: (data?: any) => void, thisObj: any = null): void {
            if (!this.listeners[event]) {
                this.listeners[event] = [];
            }
            const list = this.listeners[event];
            for (let i = 0; i < list.length; i++) {
                if (list[i].fn === fn && list[i].thisObj === thisObj) {
                    return;
                }
            }
            list.push({ fn: fn, thisObj: thisObj });
        }

        /** 取消订阅事件 */
        public off(event: string, fn: (data?: any) => void, thisObj: any = null): void {
            const list = this.listeners[event];
            if (!list) {
                return;
            }
            for (let i = list.length - 1; i >= 0; i--) {
                if (list[i].fn === fn && list[i].thisObj === thisObj) {
                    list.splice(i, 1);
                }
            }
        }

        /** 派发事件（使用快照遍历，防止回调内部 off 导致索引错乱） */
        public emit(event: string, data?: any): void {
            const list = this.listeners[event];
            if (!list || list.length === 0) {
                return;
            }
            const snapshot = list.slice();
            for (let i = 0; i < snapshot.length; i++) {
                const entry = snapshot[i];
                entry.fn.call(entry.thisObj, data);
            }
        }

        /** 清空指定或全部事件监听 */
        public clear(event?: string): void {
            if (event) {
                delete this.listeners[event];
            } else {
                this.listeners = {};
            }
        }
    }
}
