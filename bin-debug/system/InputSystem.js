var kupa;
(function (kupa) {
    /**
     * 统一输入系统（System 层）
     *
     * 设计亮点：
     * - 手机端采用「左右分屏双指独立触控」：
     *   - 左半屏 (stageX < 360) 独立追踪 slideTouchId -> 触发滑铲/速降。
     *   - 右半屏 (stageX >= 360) 独立追踪 jumpTouchId -> 触发跳跃（支持短按低跳/长按高跳）。
     *   - 双指互不干扰，支持快速滑铲接起跳搓招，并监听 TOUCH_CANCEL 防止系统弹窗卡键。
     * - 桌面端保留键盘快捷键（Space/↑/W 跳跃、↓/S 滑铲、P/Esc 暂停、Enter 确认）方便开发调试。
     */
    var InputSystem = /** @class */ (function () {
        function InputSystem(callbacks) {
            this.jumpKeyDown = false;
            this.slideKeyDown = false;
            this.touchLayer = null;
            this.slideTouchId = -1;
            this.jumpTouchId = -1;
            this.callbacks = callbacks;
            this.onKeyDownBound = this.onKeyDown.bind(this);
            this.onKeyUpBound = this.onKeyUp.bind(this);
            window.addEventListener("keydown", this.onKeyDownBound);
            window.addEventListener("keyup", this.onKeyUpBound);
        }
        /** 绑定舞台容器触摸事件 */
        InputSystem.prototype.bindTouchArea = function (container) {
            this.touchLayer = container;
            container.touchEnabled = true;
            container.addEventListener(egret.TouchEvent.TOUCH_BEGIN, this.onStageTouchBegin, this);
            container.addEventListener(egret.TouchEvent.TOUCH_END, this.onStageTouchEnd, this);
            container.addEventListener(egret.TouchEvent.TOUCH_RELEASE_OUTSIDE, this.onStageTouchEnd, this);
            container.addEventListener(egret.TouchEvent.TOUCH_CANCEL, this.onStageTouchEnd, this);
        };
        // 键盘快捷键仅保留用于桌面调试测试
        InputSystem.prototype.onKeyDown = function (e) {
            var code = e.code || "";
            var key = e.key || "";
            if (code === "Space" || code === "ArrowUp" || code === "KeyW" || key === " " || key === "ArrowUp") {
                e.preventDefault();
                if (!this.jumpKeyDown) {
                    this.jumpKeyDown = true;
                    this.callbacks.onJumpPress();
                }
            }
            else if (code === "ArrowDown" || code === "KeyS" || code === "ShiftLeft" || key === "ArrowDown") {
                e.preventDefault();
                if (!this.slideKeyDown) {
                    this.slideKeyDown = true;
                    this.callbacks.onSlideChange(true);
                }
            }
            else if (code === "KeyP" || code === "Escape") {
                e.preventDefault();
                this.callbacks.onPauseToggle();
            }
            else if (code === "Enter") {
                e.preventDefault();
                this.callbacks.onConfirm();
            }
        };
        InputSystem.prototype.onKeyUp = function (e) {
            var code = e.code || "";
            var key = e.key || "";
            if (code === "Space" || code === "ArrowUp" || code === "KeyW" || key === " " || key === "ArrowUp") {
                if (this.jumpKeyDown) {
                    this.jumpKeyDown = false;
                    this.callbacks.onJumpRelease();
                }
            }
            else if (code === "ArrowDown" || code === "KeyS" || code === "ShiftLeft" || key === "ArrowDown") {
                if (this.slideKeyDown) {
                    this.slideKeyDown = false;
                    this.callbacks.onSlideChange(false);
                }
            }
        };
        InputSystem.prototype.onStageTouchBegin = function (e) {
            if (e.stageX < kupa.GameConfig.STAGE_WIDTH * 0.5) {
                if (this.slideTouchId === -1) {
                    this.slideTouchId = e.touchPointID;
                    this.callbacks.onSlideChange(true);
                }
            }
            else {
                if (this.jumpTouchId === -1) {
                    this.jumpTouchId = e.touchPointID;
                    this.callbacks.onJumpPress();
                }
            }
        };
        InputSystem.prototype.onStageTouchEnd = function (e) {
            if (e.touchPointID === this.slideTouchId) {
                this.slideTouchId = -1;
                if (!this.slideKeyDown) {
                    this.callbacks.onSlideChange(false);
                }
            }
            if (e.touchPointID === this.jumpTouchId) {
                this.jumpTouchId = -1;
                if (!this.jumpKeyDown) {
                    this.callbacks.onJumpRelease();
                }
            }
        };
        /** 释放原生键盘与舞台触摸监听 */
        InputSystem.prototype.dispose = function () {
            window.removeEventListener("keydown", this.onKeyDownBound);
            window.removeEventListener("keyup", this.onKeyUpBound);
            if (this.touchLayer) {
                this.touchLayer.removeEventListener(egret.TouchEvent.TOUCH_BEGIN, this.onStageTouchBegin, this);
                this.touchLayer.removeEventListener(egret.TouchEvent.TOUCH_END, this.onStageTouchEnd, this);
                this.touchLayer.removeEventListener(egret.TouchEvent.TOUCH_RELEASE_OUTSIDE, this.onStageTouchEnd, this);
                this.touchLayer.removeEventListener(egret.TouchEvent.TOUCH_CANCEL, this.onStageTouchEnd, this);
            }
        };
        return InputSystem;
    }());
    kupa.InputSystem = InputSystem;
})(kupa || (kupa = {}));
