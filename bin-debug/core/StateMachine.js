var kupa;
(function (kupa) {
    /**
     * 泛型有限状态机（FSM，Core 层）
     *
     * 用途：
     * - 宏观层：GameController 用它管理 READY / PLAYING / PAUSED / GAME_OVER 四大游戏阶段。
     * - 微观层：Player 用它管理 RUN / JUMP / DOUBLE_JUMP / FALL / SLIDE / DASH / DEAD 动作状态。
     */
    var StateMachine = /** @class */ (function () {
        function StateMachine(initialState) {
            this.handlers = {};
            this._currentState = initialState;
        }
        Object.defineProperty(StateMachine.prototype, "currentState", {
            /** 当前所处状态 */
            get: function () {
                return this._currentState;
            },
            enumerable: false,
            configurable: true
        });
        /** 注册状态及其生命周期钩子 */
        StateMachine.prototype.register = function (state, handler) {
            this.handlers[state] = handler;
        };
        /**
         * 切换到目标状态
         * @param nextState 目标状态名
         * @param force     是否强制重新进入相同状态（如二段跳或重置初始状态时）
         */
        StateMachine.prototype.changeState = function (nextState, force) {
            if (force === void 0) { force = false; }
            if (!force && this._currentState === nextState) {
                return;
            }
            var prev = this._currentState;
            var prevHandler = this.handlers[prev];
            if (prevHandler && prevHandler.onExit) {
                prevHandler.onExit(nextState);
            }
            this._currentState = nextState;
            var nextHandler = this.handlers[nextState];
            if (nextHandler && nextHandler.onEnter) {
                nextHandler.onEnter(prev);
            }
        };
        /** 驱动当前状态的帧更新 */
        StateMachine.prototype.update = function (dt) {
            var handler = this.handlers[this._currentState];
            if (handler && handler.onUpdate) {
                handler.onUpdate(dt);
            }
        };
        return StateMachine;
    }());
    kupa.StateMachine = StateMachine;
})(kupa || (kupa = {}));
