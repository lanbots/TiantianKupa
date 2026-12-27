var kupa;
(function (kupa) {
    /**
     * 程序化音频管理器（Core 层）
     *
     * 特性：
     * - 使用 Web Audio API 实时合成 12 种游戏音效，零外部音频文件依赖。
     * - 监听浏览器原生 pointerdown / touchstart / keydown 同步手势以解锁 AudioContext，
     *   避免 Chrome 因 Egret 帧内异步派发触摸事件而触发自动播放策略警告。
     */
    var AudioManager = /** @class */ (function () {
        function AudioManager() {
            this.ctx = null;
            this._muted = false;
            this._unlocked = false;
            this._muted = kupa.StorageService.load().muted;
            this.bindNativeGestureUnlock();
        }
        Object.defineProperty(AudioManager, "instance", {
            get: function () {
                if (!AudioManager._instance) {
                    AudioManager._instance = new AudioManager();
                }
                return AudioManager._instance;
            },
            enumerable: false,
            configurable: true
        });
        /** 绑定一次性原生手势监听，在用户首次交互时同步解锁音频上下文 */
        AudioManager.prototype.bindNativeGestureUnlock = function () {
            var _this = this;
            if (typeof window === "undefined") {
                return;
            }
            var onGesture = function () {
                _this._unlocked = true;
                _this.unlock();
                window.removeEventListener("pointerdown", onGesture, true);
                window.removeEventListener("touchstart", onGesture, true);
                window.removeEventListener("keydown", onGesture, true);
            };
            window.addEventListener("pointerdown", onGesture, true);
            window.addEventListener("touchstart", onGesture, true);
            window.addEventListener("keydown", onGesture, true);
        };
        Object.defineProperty(AudioManager.prototype, "muted", {
            get: function () {
                return this._muted;
            },
            enumerable: false,
            configurable: true
        });
        AudioManager.prototype.setMuted = function (muted) {
            this._muted = muted;
            var save = kupa.StorageService.load();
            save.muted = muted;
            kupa.StorageService.save(save);
        };
        AudioManager.prototype.toggleMute = function () {
            this.setMuted(!this._muted);
            return this._muted;
        };
        /** 创建或恢复 AudioContext（仅在原生手势解锁后执行） */
        AudioManager.prototype.unlock = function () {
            if (!this._unlocked) {
                return;
            }
            try {
                var AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) {
                    return;
                }
                if (!this.ctx) {
                    this.ctx = new AudioCtx();
                }
                if (this.ctx && this.ctx.state === "suspended") {
                    this.ctx.resume();
                }
            }
            catch (e) {
                // 当前运行环境不支持 Web Audio
            }
        };
        /** 播放指定名称的合成音效 */
        AudioManager.prototype.play = function (name) {
            if (this._muted) {
                return;
            }
            this.unlock();
            if (!this.ctx) {
                return;
            }
            var now = this.ctx.currentTime;
            switch (name) {
                case "jump":
                    this.tone(320, 620, 0.11, "sine", 0.15, now);
                    break;
                case "doubleJump":
                    this.tone(480, 920, 0.13, "triangle", 0.16, now);
                    break;
                case "slide":
                    this.tone(240, 120, 0.09, "sawtooth", 0.07, now);
                    break;
                case "coin":
                    this.tone(987, 1318, 0.08, "sine", 0.11, now);
                    break;
                case "star":
                    this.tone(784, 1568, 0.14, "triangle", 0.14, now);
                    break;
                case "powerup":
                    this.tone(440, 880, 0.12, "triangle", 0.15, now);
                    this.tone(880, 1320, 0.14, "sine", 0.14, now + 0.08);
                    break;
                case "spring":
                    this.tone(260, 1040, 0.22, "sine", 0.18, now);
                    break;
                case "stomp":
                    this.tone(220, 480, 0.12, "square", 0.12, now);
                    break;
                case "shieldBreak":
                    this.tone(600, 180, 0.22, "sawtooth", 0.16, now);
                    break;
                case "hit":
                    this.tone(190, 55, 0.3, "sawtooth", 0.2, now);
                    break;
                case "fever":
                    this.tone(523, 659, 0.1, "triangle", 0.14, now);
                    this.tone(659, 784, 0.1, "triangle", 0.14, now + 0.08);
                    this.tone(784, 1046, 0.2, "triangle", 0.16, now + 0.16);
                    break;
                case "button":
                    this.tone(660, 880, 0.06, "sine", 0.1, now);
                    break;
            }
        };
        /** 通过单振荡器 + 指数包络生成短促音色 */
        AudioManager.prototype.tone = function (startFreq, endFreq, duration, type, volume, startTime) {
            if (!this.ctx) {
                return;
            }
            var osc = this.ctx.createOscillator();
            var gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(startFreq, startTime);
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
            gain.gain.setValueAtTime(volume, startTime);
            gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(startTime);
            osc.stop(startTime + duration + 0.02);
        };
        return AudioManager;
    }());
    kupa.AudioManager = AudioManager;
})(kupa || (kupa = {}));
