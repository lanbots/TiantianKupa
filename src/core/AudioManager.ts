namespace kupa {

    export type SoundName =
        "jump" | "doubleJump" | "slide" | "coin" | "star" |
        "powerup" | "spring" | "stomp" | "shieldBreak" | "hit" | "fever" | "button";

    /**
     * 程序化音频管理器（Core 层）
     *
     * 特性：
     * - 使用 Web Audio API 实时合成 12 种游戏音效，零外部音频文件依赖。
     * - 监听浏览器原生 pointerdown / touchstart / keydown 同步手势以解锁 AudioContext，
     *   避免 Chrome 因 Egret 帧内异步派发触摸事件而触发自动播放策略警告。
     */
    export class AudioManager {
        private static _instance: AudioManager;
        private ctx: AudioContext | null = null;
        private _muted: boolean = false;
        private _unlocked: boolean = false;

        public static get instance(): AudioManager {
            if (!AudioManager._instance) {
                AudioManager._instance = new AudioManager();
            }
            return AudioManager._instance;
        }

        private constructor() {
            this._muted = StorageService.load().muted;
            this.bindNativeGestureUnlock();
        }

        /** 绑定一次性原生手势监听，在用户首次交互时同步解锁音频上下文 */
        private bindNativeGestureUnlock(): void {
            if (typeof window === "undefined") {
                return;
            }
            const onGesture = () => {
                this._unlocked = true;
                this.unlock();
                window.removeEventListener("pointerdown", onGesture, true);
                window.removeEventListener("touchstart", onGesture, true);
                window.removeEventListener("keydown", onGesture, true);
            };
            window.addEventListener("pointerdown", onGesture, true);
            window.addEventListener("touchstart", onGesture, true);
            window.addEventListener("keydown", onGesture, true);
        }

        public get muted(): boolean {
            return this._muted;
        }

        public setMuted(muted: boolean): void {
            this._muted = muted;
            const save = StorageService.load();
            save.muted = muted;
            StorageService.save(save);
        }

        public toggleMute(): boolean {
            this.setMuted(!this._muted);
            return this._muted;
        }

        /** 创建或恢复 AudioContext（仅在原生手势解锁后执行） */
        public unlock(): void {
            if (!this._unlocked) {
                return;
            }
            try {
                const AudioCtx = (window as any).AudioContext || (window as any).webkitAudioContext;
                if (!AudioCtx) {
                    return;
                }
                if (!this.ctx) {
                    this.ctx = new AudioCtx();
                }
                if (this.ctx && this.ctx.state === "suspended") {
                    this.ctx.resume();
                }
            } catch (e) {
                // 当前运行环境不支持 Web Audio
            }
        }

        /** 播放指定名称的合成音效 */
        public play(name: SoundName): void {
            if (this._muted) {
                return;
            }
            this.unlock();
            if (!this.ctx) {
                return;
            }
            const now = this.ctx.currentTime;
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
        }

        /** 通过单振荡器 + 指数包络生成短促音色 */
        private tone(
            startFreq: number,
            endFreq: number,
            duration: number,
            type: OscillatorType,
            volume: number,
            startTime: number
        ): void {
            if (!this.ctx) {
                return;
            }
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(startFreq, startTime);
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);

            gain.gain.setValueAtTime(volume, startTime);
            gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(startTime);
            osc.stop(startTime + duration + 0.02);
        }
    }
}
