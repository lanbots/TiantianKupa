var kupa;
(function (kupa) {
    /** 全局事件名称常量表，避免硬编码字符串拼写错误 */
    kupa.GameEvents = {
        STATE_CHANGED: "STATE_CHANGED",
        FEVER_STARTED: "FEVER_STARTED",
        FEVER_ENDED: "FEVER_ENDED",
        BUFF_UPDATED: "BUFF_UPDATED",
        MISSILE_WARNING: "MISSILE_WARNING",
        SCREEN_SHAKE: "SCREEN_SHAKE"
    };
    /**
     * 轻量级发布-订阅事件总线（Core 层）
     *
     * 用于解耦底层 System/Entity 与上层 View/CameraEffect：
     * 例如 ObstacleEntity 无需持有 HudView 引用，只需 emit(MISSILE_WARNING) 即可触发预警闪烁。
     */
    var EventBus = /** @class */ (function () {
        function EventBus() {
            this.listeners = {};
        }
        Object.defineProperty(EventBus, "instance", {
            get: function () {
                if (!EventBus._instance) {
                    EventBus._instance = new EventBus();
                }
                return EventBus._instance;
            },
            enumerable: false,
            configurable: true
        });
        /** 订阅事件（自动去重，避免同一回调被重复注册） */
        EventBus.prototype.on = function (event, fn, thisObj) {
            if (thisObj === void 0) { thisObj = null; }
            if (!this.listeners[event]) {
                this.listeners[event] = [];
            }
            var list = this.listeners[event];
            for (var i = 0; i < list.length; i++) {
                if (list[i].fn === fn && list[i].thisObj === thisObj) {
                    return;
                }
            }
            list.push({ fn: fn, thisObj: thisObj });
        };
        /** 取消订阅事件 */
        EventBus.prototype.off = function (event, fn, thisObj) {
            if (thisObj === void 0) { thisObj = null; }
            var list = this.listeners[event];
            if (!list) {
                return;
            }
            for (var i = list.length - 1; i >= 0; i--) {
                if (list[i].fn === fn && list[i].thisObj === thisObj) {
                    list.splice(i, 1);
                }
            }
        };
        /** 派发事件（使用快照遍历，防止回调内部 off 导致索引错乱） */
        EventBus.prototype.emit = function (event, data) {
            var list = this.listeners[event];
            if (!list || list.length === 0) {
                return;
            }
            var snapshot = list.slice();
            for (var i = 0; i < snapshot.length; i++) {
                var entry = snapshot[i];
                entry.fn.call(entry.thisObj, data);
            }
        };
        /** 清空指定或全部事件监听 */
        EventBus.prototype.clear = function (event) {
            if (event) {
                delete this.listeners[event];
            }
            else {
                this.listeners = {};
            }
        };
        return EventBus;
    }());
    kupa.EventBus = EventBus;
})(kupa || (kupa = {}));
