namespace kupa {

    /** 单个状态生命周期回调定义 */
    export interface IStateHandler {
        /** 进入该状态时触发 */
        onEnter?: (prev: string) => void;
        /** 该状态激活期间每帧调用 */
        onUpdate?: (dt: number) => void;
        /** 离开该状态时触发 */
        onExit?: (next: string) => void;
    }

    /**
     * 泛型有限状态机（FSM，Core 层）
     *
     * 用途：
     * - 宏观层：GameController 用它管理 READY / PLAYING / PAUSED / GAME_OVER 四大游戏阶段。
     * - 微观层：Player 用它管理 RUN / JUMP / DOUBLE_JUMP / FALL / SLIDE / DASH / DEAD 动作状态。
     */
    export class StateMachine<TState extends string> {
        private handlers: { [key: string]: IStateHandler } = {};
        private _currentState: TState;

        public constructor(initialState: TState) {
            this._currentState = initialState;
        }

        /** 当前所处状态 */
        public get currentState(): TState {
            return this._currentState;
        }

        /** 注册状态及其生命周期钩子 */
        public register(state: TState, handler: IStateHandler): void {
            this.handlers[state] = handler;
        }

        /**
         * 切换到目标状态
         * @param nextState 目标状态名
         * @param force     是否强制重新进入相同状态（如二段跳或重置初始状态时）
         */
        public changeState(nextState: TState, force: boolean = false): void {
            if (!force && this._currentState === nextState) {
                return;
            }
            const prev = this._currentState;
            const prevHandler = this.handlers[prev];
            if (prevHandler && prevHandler.onExit) {
                prevHandler.onExit(nextState);
            }
            this._currentState = nextState;
            const nextHandler = this.handlers[nextState];
            if (nextHandler && nextHandler.onEnter) {
                nextHandler.onEnter(prev);
            }
        }

        /** 驱动当前状态的帧更新 */
        public update(dt: number): void {
            const handler = this.handlers[this._currentState];
            if (handler && handler.onUpdate) {
                handler.onUpdate(dt);
            }
        }
    }
}
