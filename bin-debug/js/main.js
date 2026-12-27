var __reflect = (this && this.__reflect) || function (p, c, t) {
    p.__class__ = c, t ? t.push(c) : t = [c], p.__types__ = p.__types__ ? t.concat(p.__types__) : t;
};
var __extends = this && this.__extends || function __extends(t, e) { 
 function r() { 
 this.constructor = t;
}
for (var i in e) e.hasOwnProperty(i) && (t[i] = e[i]);
r.prototype = e.prototype, t.prototype = new r();
};
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : new P(function (resolve) { resolve(result.value); }).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g;
    return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (_) try {
            if (f = 1, y && (t = y[op[0] & 2 ? "return" : op[0] ? "throw" : "next"]) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [0, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var kupa;
(function (kupa) {
    /**
     * 世界实体基类（Entity 层）
     *
     * 继承自轻量级 egret.DisplayObjectContainer（而非 EUI 组件），并实现 IPoolable，
     * 保证高频移动、碰撞与对象池复用时零多余布局开销。
     */
    var EntityBase = (function (_super) {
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
    __reflect(EntityBase.prototype, "kupa.EntityBase", ["kupa.IPoolable"]);
})(kupa || (kupa = {}));
var kupa;
(function (kupa) {
    /**
     * 平台实体类（Entity 层）
     *
     * 支持 3 种类型：
     * - GROUND：地面跑道（使用 BitmapFillMode.REPEAT 水平无缝平铺至舞台底部）
     * - FLOATING：空中悬浮跳台（单向穿透，从下方穿过不碰撞，从上方落脚着陆）
     * - SPRING：弹簧跳板（踩中触发弹射高跳并播放弹性缩放动画）
     */
    var PlatformEntity = (function (_super) {
        __extends(PlatformEntity, _super);
        function PlatformEntity() {
            var _this = _super.call(this) || this;
            _this.kind = "GROUND";
            _this.springBounce = 0;
            _this.sprite = new egret.Bitmap();
            _this.addChild(_this.sprite);
            _this.leftCap = new egret.Bitmap();
            _this.leftCap.visible = false;
            _this.addChild(_this.leftCap);
            _this.rightCap = new egret.Bitmap();
            _this.rightCap.visible = false;
            _this.addChild(_this.rightCap);
            return _this;
        }
        /** 初始化平台贴图与尺寸 */
        PlatformEntity.prototype.setup = function (x, y, width, kind, isFever) {
            if (isFever === void 0) { isFever = false; }
            this.active = true;
            this.x = x;
            this.y = y;
            this.kind = kind;
            this.entityWidth = width;
            this.springBounce = 0;
            if (kind === "GROUND") {
                this.entityHeight = kupa.GameConfig.STAGE_HEIGHT - y + 40;
                var capW = 56;
                var innerMargin = 46; // 10px outer shadow + 46px wall overlap = 56px
                this.leftCap.texture = RES.getRes(isFever ? "ground_cap_left_fever_png" : "ground_cap_left_png");
                this.leftCap.x = -10;
                this.leftCap.y = 0;
                this.leftCap.width = capW;
                this.leftCap.height = this.entityHeight;
                this.leftCap.visible = true;
                this.rightCap.texture = RES.getRes(isFever ? "ground_cap_right_fever_png" : "ground_cap_right_png");
                this.rightCap.x = width - innerMargin;
                this.rightCap.y = 0;
                this.rightCap.width = capW;
                this.rightCap.height = this.entityHeight;
                this.rightCap.visible = true;
                var midW = Math.max(0, width - innerMargin * 2);
                if (midW > 0) {
                    this.sprite.texture = RES.getRes(isFever ? "ground_tile_fever_png" : "ground_tile_png");
                    this.sprite.fillMode = egret.BitmapFillMode.REPEAT;
                    this.sprite.x = innerMargin;
                    this.sprite.y = 0;
                    this.sprite.width = midW;
                    this.sprite.height = this.entityHeight;
                    this.sprite.visible = true;
                }
                else {
                    this.sprite.visible = false;
                }
            }
            else if (kind === "FLOATING") {
                this.leftCap.visible = false;
                this.rightCap.visible = false;
                this.sprite.visible = true;
                this.entityHeight = 24;
                this.sprite.texture = RES.getRes(isFever ? "platform_float_fever_png" : "platform_float_png");
                this.sprite.fillMode = egret.BitmapFillMode.SCALE;
                this.sprite.x = 0;
                this.sprite.width = width;
                this.sprite.height = 42;
                this.sprite.y = 0;
            }
            else {
                this.leftCap.visible = false;
                this.rightCap.visible = false;
                this.sprite.visible = true;
                this.entityHeight = 24;
                this.sprite.texture = RES.getRes("spring_png");
                this.sprite.fillMode = egret.BitmapFillMode.SCALE;
                this.sprite.x = 0;
                this.sprite.width = width;
                this.sprite.height = 46;
                this.sprite.y = -40;
            }
        };
        /** 触发弹簧弹跳视觉反馈 */
        PlatformEntity.prototype.triggerSpring = function () {
            this.springBounce = 1.0;
        };
        /** 衰减弹簧回弹动画 */
        PlatformEntity.prototype.updateSpring = function (dt) {
            if (this.springBounce > 0) {
                this.springBounce = Math.max(0, this.springBounce - dt * 5);
                this.scaleY = 1 + this.springBounce * 0.45;
            }
            else {
                this.scaleY = 1;
            }
        };
        PlatformEntity.prototype.getHitbox = function (outRect) {
            if (this.kind === "SPRING") {
                outRect.setTo(this.x, this.y - 18, this.entityWidth, 22);
            }
            else {
                outRect.setTo(this.x, this.y, this.entityWidth, this.entityHeight);
            }
            return outRect;
        };
        return PlatformEntity;
    }(kupa.EntityBase));
    kupa.PlatformEntity = PlatformEntity;
    __reflect(PlatformEntity.prototype, "kupa.PlatformEntity");
})(kupa || (kupa = {}));
/**
 * Egret 应用入口类（对应 index.html 中 data-entry-class="Main"）
 *
 * 继承自 eui.UILayer：自动铺满舞台（Stage），是 Egret EUI 项目的标准根容器。
 * 启动流程：
 *   createChildren()
 *     -> 注册前后台生命周期与 EUI 适配器
 *     -> ScreenAdapter.apply() 竖屏多分辨率适配
 *     -> runGame() -> loadResource()（RES 配置 + EUI 主题 + preload 资源组）
 *     -> createGameScene() 挂载 GameScene 并二次同步尺寸
 */
var Main = (function (_super) {
    __extends(Main, _super);
    function Main() {
        var _this = _super !== null && _super.apply(this, arguments) || this;
        _this.gameScene = null;
        _this.isAdapting = false;
        return _this;
    }
    /**
     * 当 Main 被添加到舞台后自动调用（生命周期入口）
     */
    Main.prototype.createChildren = function () {
        _super.prototype.createChildren.call(this);
        // Q版国潮三国风：开启纹理平滑抗锯齿与现代圆润无衬线中文字体栈
        egret.Bitmap.defaultSmoothing = true;
        egret.TextField.default_fontFamily = "'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif";
        // 注册前后台切换监听：切入后台时暂停 Egret 心跳，避免恢复后物理 dt 暴涨
        egret.lifecycle.addLifecycleListener(function (_context) {
        });
        egret.lifecycle.onPause = function () {
            egret.ticker.pause();
        };
        egret.lifecycle.onResume = function () {
            egret.ticker.resume();
        };
        // 注册 EUI 资源适配器与主题适配器（Egret EUI 模块标准初始化步骤）
        var assetAdapter = new AssetAdapter();
        egret.registerImplementation("eui.IAssetAdapter", assetAdapter);
        egret.registerImplementation("eui.IThemeAdapter", new ThemeAdapter());
        // 首次应用屏幕适配并监听窗口尺寸变化
        this.applyScreenAdaptation();
        this.stage.addEventListener(egret.Event.RESIZE, this.onStageResize, this);
        this.runGame().catch(function (e) {
            console.error(e);
        });
    };
    /** 舞台尺寸变化回调（防重入保护，避免 setContentSize 递归触发 RESIZE） */
    Main.prototype.onStageResize = function () {
        if (this.isAdapting) {
            return;
        }
        this.applyScreenAdaptation();
    };
    /** 委托 ScreenAdapter 执行竖屏适配，并通知主场景重排背景与 UI 层尺寸 */
    Main.prototype.applyScreenAdaptation = function () {
        if (!this.stage) {
            return;
        }
        this.isAdapting = true;
        try {
            if (kupa.ScreenAdapter.apply(this.stage) && this.gameScene) {
                this.gameScene.relayout();
            }
        }
        finally {
            this.isAdapting = false;
        }
    };
    /** 异步启动主流程：先完成资源与主题预加载，再进入主游戏场景 */
    Main.prototype.runGame = function () {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, this.loadResource()];
                    case 1:
                        _a.sent();
                        this.createGameScene();
                        return [2 /*return*/];
                }
            });
        });
    };
    /** 加载 RES 资源清单、EUI 主题皮肤以及 preload 预加载资源组 */
    Main.prototype.loadResource = function () {
        return __awaiter(this, void 0, void 0, function () {
            var loadingView, e_1;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 4, , 5]);
                        loadingView = new LoadingUI();
                        this.stage.addChild(loadingView);
                        return [4 /*yield*/, RES.loadConfig("resource/default.res.json?v=sunny11", "resource/")];
                    case 1:
                        _a.sent();
                        return [4 /*yield*/, this.loadTheme()];
                    case 2:
                        _a.sent();
                        return [4 /*yield*/, RES.loadGroup("preload", 0, loadingView)];
                    case 3:
                        _a.sent();
                        if (loadingView.parent) {
                            this.stage.removeChild(loadingView);
                        }
                        return [3 /*break*/, 5];
                    case 4:
                        e_1 = _a.sent();
                        console.error("Resource loading failed:", e_1);
                        return [3 /*break*/, 5];
                    case 5: return [2 /*return*/];
                }
            });
        });
    };
    /** 异步加载并解析 default.thm.json 中声明的 EXML 皮肤映射 */
    Main.prototype.loadTheme = function () {
        var _this = this;
        return new Promise(function (resolve) {
            var theme = new eui.Theme("resource/default.thm.json", _this.stage);
            theme.addEventListener(eui.UIEvent.COMPLETE, function () {
                resolve();
            }, _this);
        });
    };
    /** 创建并初始化主游戏场景 */
    Main.prototype.createGameScene = function () {
        this.gameScene = new kupa.GameScene();
        this.addChild(this.gameScene);
        this.gameScene.init();
        this.applyScreenAdaptation();
    };
    return Main;
}(eui.UILayer));
__reflect(Main.prototype, "Main");
var DebugPlatform = (function () {
    function DebugPlatform() {
    }
    DebugPlatform.prototype.getUserInfo = function () {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                return [2 /*return*/, { nickName: "Runner" }];
            });
        });
    };
    DebugPlatform.prototype.login = function () {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                return [2 /*return*/];
            });
        });
    };
    return DebugPlatform;
}());
__reflect(DebugPlatform.prototype, "DebugPlatform", ["Platform"]);
if (!window.platform) {
    window.platform = new DebugPlatform();
}
var ThemeAdapter = (function () {
    function ThemeAdapter() {
    }
    ThemeAdapter.prototype.getTheme = function (url, onSuccess, onError, thisObject) {
        var _this = this;
        function onResGet(e) {
            onSuccess.call(thisObject, e);
        }
        function onResError(e) {
            if (e.resItem.url == url) {
                RES.removeEventListener(RES.ResourceEvent.ITEM_LOAD_ERROR, onResError, null);
                onError.call(thisObject);
            }
        }
        if (typeof generateEUI !== 'undefined') {
            egret.callLater(function () {
                onSuccess.call(thisObject, generateEUI);
            }, this);
        }
        else if (typeof generateEUI2 !== 'undefined') {
            RES.getResByUrl("resource/gameEui.json", function (data, url) {
                window["JSONParseClass"]["setData"](data);
                egret.callLater(function () {
                    onSuccess.call(thisObject, generateEUI2);
                }, _this);
            }, this, RES.ResourceItem.TYPE_JSON);
        }
        else if (typeof generateJSON !== 'undefined') {
            if (url.indexOf(".exml") > -1) {
                var dirPath = url.replace(".exml", "_EUI.json");
                if (!generateJSON.paths[url]) {
                    RES.getResByUrl(dirPath, function (data) {
                        window["JSONParseClass"]["setData"](data);
                        egret.callLater(function () {
                            onSuccess.call(thisObject, generateJSON.paths[url]);
                        }, _this);
                    }, this, RES.ResourceItem.TYPE_JSON);
                }
                else {
                    egret.callLater(function () {
                        onSuccess.call(thisObject, generateJSON.paths[url]);
                    }, this);
                }
            }
            else {
                egret.callLater(function () {
                    onSuccess.call(thisObject, generateJSON);
                }, this);
            }
        }
        else {
            var bustUrl = url + (url.indexOf("?") >= 0 ? "&" : "?") + "v=sunny11";
            RES.addEventListener(RES.ResourceEvent.ITEM_LOAD_ERROR, onResError, null);
            RES.getResByUrl(bustUrl, onResGet, this, RES.ResourceItem.TYPE_TEXT);
        }
    };
    return ThemeAdapter;
}());
__reflect(ThemeAdapter.prototype, "ThemeAdapter", ["eui.IThemeAdapter"]);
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
    var AudioManager = (function () {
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
            enumerable: true,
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
            enumerable: true,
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
    __reflect(AudioManager.prototype, "kupa.AudioManager");
})(kupa || (kupa = {}));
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
    var EventBus = (function () {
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
            enumerable: true,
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
    __reflect(EventBus.prototype, "kupa.EventBus");
})(kupa || (kupa = {}));
var kupa;
(function (kupa) {
    /**
     * 全局游戏配置与调优常量（Core 层）
     *
     * 集中管理分辨率契约、物理参数、跑酷速度曲线与道具/Fever 数值，
     * 避免魔法数字散落在各个 System 和 Entity 中。
     */
    var GameConfig = (function () {
        function GameConfig() {
        }
        Object.defineProperty(GameConfig, "STAGE_HEIGHT", {
            /** 获取当前舞台高度（兼容只读属性访问习惯） */
            get: function () {
                return GameConfig.stageHeight;
            },
            enumerable: true,
            configurable: true
        });
        Object.defineProperty(GameConfig, "groundY", {
            /**
             * 动态地面基准 Y 坐标
             * 始终在舞台底部预留 300px 给触控操作区（滑铲/跳跃按钮），确保拇指不遮挡跑道。
             */
            get: function () {
                return GameConfig.stageHeight - 300;
            },
            enumerable: true,
            configurable: true
        });
        /** 更新运行时舞台高度，并限制在 [MIN_HEIGHT, MAX_HEIGHT] 合法区间内 */
        GameConfig.updateStageSize = function (height) {
            if (height < GameConfig.MIN_HEIGHT) {
                GameConfig.stageHeight = GameConfig.MIN_HEIGHT;
            }
            else if (height > GameConfig.MAX_HEIGHT) {
                GameConfig.stageHeight = GameConfig.MAX_HEIGHT;
            }
            else {
                GameConfig.stageHeight = height;
            }
        };
        /** 竖屏设计宽度（固定 720px） */
        GameConfig.STAGE_WIDTH = 720;
        /** 竖屏标准设计高度 */
        GameConfig.DESIGN_HEIGHT = 1440;
        /** 最小适配高度（较矮设备钳位下限） */
        GameConfig.MIN_HEIGHT = 1280;
        /** 最大适配高度（超长全面屏钳位上限） */
        GameConfig.MAX_HEIGHT = 1560;
        /** 当前运行时的动态舞台逻辑高度（由 ScreenAdapter 实时维护） */
        GameConfig.stageHeight = 1440;
        /** 主角在屏幕中的固定水平锚点 X 坐标（横向滚动时主角 X 不变，世界向左移动） */
        GameConfig.PLAYER_X = 165;
        // ==================== 物理与跳跃手感参数 ====================
        /** 基础重力加速度 (px/s²) */
        GameConfig.GRAVITY = 2600;
        /** 一段跳初速度 (px/s，向上为负) */
        GameConfig.JUMP_VELOCITY = -820;
        /** 二段跳初速度 (px/s) */
        GameConfig.DOUBLE_JUMP_VELOCITY = -760;
        /** 长按跳跃时减少重力的最大持续时间 (s) */
        GameConfig.MAX_JUMP_HOLD_TIME = 0.24;
        /** 长按跳跃上升阶段应用的重力倍率（越小跳得越高） */
        GameConfig.JUMP_HOLD_GRAVITY_MULT = 0.40;
        /** 一段跳提前松手时的垂直速度截断上限（实现短按低跳） */
        GameConfig.JUMP_RELEASE_CUT_VELOCITY = -560;
        /** 二段跳提前松手时的垂直速度截断上限 */
        GameConfig.DOUBLE_JUMP_RELEASE_CUT_VELOCITY = -460;
        /** 空中按滑铲触发速降的下落速度 (px/s) */
        GameConfig.FAST_FALL_VELOCITY = 1150;
        /** 踩中弹簧跳板后的弹射初速度 (px/s) */
        GameConfig.SPRING_VELOCITY = -1120;
        /** 踩踏消灭小怪兽后的反弹初速度 (px/s) */
        GameConfig.STOMP_BOUNCE_VELOCITY = -600;
        /** 土狼时间 (s)：离开平台边缘后极短时间内仍允许起跳一段跳 */
        GameConfig.COYOTE_TIME = 0.085;
        /** 跳跃输入缓冲 (s)：落地前极短时间提前点击跳跃，落地瞬间自动起跳 */
        GameConfig.JUMP_BUFFER_TIME = 0.11;
        /** 单次轻点左半屏的最短滑铲持续时间 (s) */
        GameConfig.MIN_SLIDE_DURATION = 0.45;
        // ==================== 跑酷速度曲线 (px/s) ====================
        /** 开局基础跑速 */
        GameConfig.BASE_SPEED = 360;
        /** 随时间递增的最大基础跑速上限 */
        GameConfig.MAX_SPEED = 660;
        /** 每秒基础跑速增长量 */
        GameConfig.SPEED_RAMP_PER_SEC = 5;
        /** 冲刺道具激活时的速度倍率 */
        GameConfig.DASH_SPEED_MULT = 1.85;
        /** 超级奖励 (Fever) 模式下的速度倍率 */
        GameConfig.FEVER_SPEED_MULT = 1.65;
        // ==================== 玩法与道具数值 ====================
        /** 触发超级奖励所需的满格能量值 */
        GameConfig.FEVER_MAX = 100;
        /** 超级奖励持续时间 (s) */
        GameConfig.FEVER_DURATION = 7.0;
        /** 磁铁道具持续时间 (s) */
        GameConfig.MAGNET_DURATION = 8.0;
        /** 冲刺道具持续时间 (s) */
        GameConfig.DASH_DURATION = 3.5;
        /** 护盾抵挡伤害或救援后的无敌闪烁时间 (s) */
        GameConfig.SHIELD_INVULN_DURATION = 1.2;
        /** 连击有效时间窗口 (s) */
        GameConfig.COMBO_WINDOW = 2.0;
        /** 磁铁吸引金币/星星的半径 (px) */
        GameConfig.MAGNET_RADIUS = 320;
        /** 每米对应的像素距离（用于像素距离换算成奔跑米数） */
        GameConfig.PIXELS_PER_METER = 30;
        return GameConfig;
    }());
    kupa.GameConfig = GameConfig;
    __reflect(GameConfig.prototype, "kupa.GameConfig");
})(kupa || (kupa = {}));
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
    var ObjectPool = (function () {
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
    __reflect(ObjectPool.prototype, "kupa.ObjectPool");
})(kupa || (kupa = {}));
var kupa;
(function (kupa) {
    /**
     * 竖屏多分辨率动态屏幕适配器（Core 层）
     *
     * 职责：
     * - 锁定设计宽度为 720px，根据浏览器/设备视口宽高比动态计算等效逻辑高度 rawH。
     * - 在 [MIN_HEIGHT (1280), MAX_HEIGHT (1560)] 区间内启用 FIXED_WIDTH，铺满全屏不留黑边；
     * - 超出区间时钳位高度并切换为 SHOW_ALL，保证 UI 与玩法区域不被过度拉伸或裁切。
     * - 同步更新 GameConfig.stageHeight，供物理地面高度 groundY 与背景视差层重排使用。
     */
    var ScreenAdapter = (function () {
        function ScreenAdapter() {
        }
        /**
         * 计算并应用当前舞台缩放模式与逻辑内容尺寸
         * @param stage Egret 主舞台实例
         * @returns 是否发生了有效尺寸应用
         */
        ScreenAdapter.apply = function (stage) {
            if (!stage) {
                return false;
            }
            var winW = window.innerWidth || kupa.GameConfig.STAGE_WIDTH;
            var winH = window.innerHeight || kupa.GameConfig.DESIGN_HEIGHT;
            // 等比例换算：当宽度固定为 720 时，当前窗口对应的逻辑高度
            var rawH = Math.round(kupa.GameConfig.STAGE_WIDTH * (winH / Math.max(1, winW)));
            if (rawH < kupa.GameConfig.MIN_HEIGHT) {
                // 过矮屏幕（如矮屏平板/分屏）：锁定最小高度 1280，使用 SHOW_ALL 等比缩放
                stage.scaleMode = egret.StageScaleMode.SHOW_ALL;
                stage.setContentSize(kupa.GameConfig.STAGE_WIDTH, kupa.GameConfig.MIN_HEIGHT);
                kupa.GameConfig.updateStageSize(kupa.GameConfig.MIN_HEIGHT);
            }
            else if (rawH > kupa.GameConfig.MAX_HEIGHT) {
                // 过高屏幕（如超长全面屏）：锁定最大高度 1560，使用 SHOW_ALL 等比缩放
                stage.scaleMode = egret.StageScaleMode.SHOW_ALL;
                stage.setContentSize(kupa.GameConfig.STAGE_WIDTH, kupa.GameConfig.MAX_HEIGHT);
                kupa.GameConfig.updateStageSize(kupa.GameConfig.MAX_HEIGHT);
            }
            else {
                // 标准竖屏区间 [1280, 1560]：固定宽度 720，高度随屏幕自适应延伸
                stage.scaleMode = egret.StageScaleMode.FIXED_WIDTH;
                stage.setContentSize(kupa.GameConfig.STAGE_WIDTH, rawH);
                kupa.GameConfig.updateStageSize(rawH);
            }
            return true;
        };
        return ScreenAdapter;
    }());
    kupa.ScreenAdapter = ScreenAdapter;
    __reflect(ScreenAdapter.prototype, "kupa.ScreenAdapter");
})(kupa || (kupa = {}));
var kupa;
(function (kupa) {
    /**
     * 泛型有限状态机（FSM，Core 层）
     *
     * 用途：
     * - 宏观层：GameController 用它管理 READY / PLAYING / PAUSED / GAME_OVER 四大游戏阶段。
     * - 微观层：Player 用它管理 RUN / JUMP / DOUBLE_JUMP / FALL / SLIDE / DASH / DEAD 动作状态。
     */
    var StateMachine = (function () {
        function StateMachine(initialState) {
            this.handlers = {};
            this._currentState = initialState;
        }
        Object.defineProperty(StateMachine.prototype, "currentState", {
            /** 当前所处状态 */
            get: function () {
                return this._currentState;
            },
            enumerable: true,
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
    __reflect(StateMachine.prototype, "kupa.StateMachine");
})(kupa || (kupa = {}));
var kupa;
(function (kupa) {
    /**
     * 本地存储服务（Core 层）
     * 封装 localStorage 读写并带内存缓存与异常兜底（兼容无痕模式或小游戏沙盒）。
     */
    var StorageService = (function () {
        function StorageService() {
        }
        /** 读取存档（优先返回内存缓存） */
        StorageService.load = function () {
            if (StorageService.cache) {
                return StorageService.cache;
            }
            var defaults = {
                bestScore: 0,
                bestDistance: 0,
                totalCoins: 0,
                muted: false
            };
            try {
                if (typeof window !== "undefined" && window.localStorage) {
                    var raw = window.localStorage.getItem(StorageService.STORAGE_KEY);
                    if (raw) {
                        var parsed = JSON.parse(raw);
                        if (typeof parsed.bestScore === "number")
                            defaults.bestScore = parsed.bestScore;
                        if (typeof parsed.bestDistance === "number")
                            defaults.bestDistance = parsed.bestDistance;
                        if (typeof parsed.totalCoins === "number")
                            defaults.totalCoins = parsed.totalCoins;
                        if (typeof parsed.muted === "boolean")
                            defaults.muted = parsed.muted;
                    }
                }
            }
            catch (e) {
                // 忽略隐私模式或沙盒环境下的 localStorage 访问异常
            }
            StorageService.cache = defaults;
            return defaults;
        };
        /** 写入存档并同步更新内存缓存 */
        StorageService.save = function (data) {
            StorageService.cache = data;
            try {
                if (typeof window !== "undefined" && window.localStorage) {
                    window.localStorage.setItem(StorageService.STORAGE_KEY, JSON.stringify(data));
                }
            }
            catch (e) {
                // 忽略写入异常
            }
        };
        StorageService.STORAGE_KEY = "tiantian_kupa_save_v1";
        StorageService.cache = null;
        return StorageService;
    }());
    kupa.StorageService = StorageService;
    __reflect(StorageService.prototype, "kupa.StorageService");
})(kupa || (kupa = {}));
var kupa;
(function (kupa) {
    /**
     * 收集物与道具实体类（Entity 层）
     *
     * 包含：COIN（金币）、STAR（高分星星）、MAGNET（磁铁）、SHIELD（护盾）、DASH（极速冲刺）。
     * 当磁铁或超级奖励激活时，进入半径内的金币/星星会沿向量平滑吸附至主角位置。
     */
    var CollectibleEntity = (function (_super) {
        __extends(CollectibleEntity, _super);
        function CollectibleEntity() {
            var _this = _super.call(this) || this;
            _this.kind = "COIN";
            _this.collected = false;
            _this.baseY = 0;
            _this.bobPhase = 0;
            _this.sprite = new egret.Bitmap();
            _this.addChild(_this.sprite);
            return _this;
        }
        /** 配置贴图资源与中心锚点 */
        CollectibleEntity.prototype.setup = function (x, y, kind) {
            this.active = true;
            this.collected = false;
            this.x = x;
            this.y = y;
            this.baseY = y;
            this.kind = kind;
            this.bobPhase = x * 0.02;
            var resKey = "coin_png";
            var size = 38;
            if (kind === "STAR") {
                resKey = "star_png";
                size = 46;
            }
            else if (kind === "MAGNET") {
                resKey = "magnet_png";
                size = 52;
            }
            else if (kind === "SHIELD") {
                resKey = "shield_png";
                size = 52;
            }
            else if (kind === "DASH") {
                resKey = "dash_png";
                size = 52;
            }
            this.sprite.texture = RES.getRes(resKey);
            this.sprite.width = size;
            this.sprite.height = size;
            this.sprite.anchorOffsetX = size * 0.5;
            this.sprite.anchorOffsetY = size * 0.5;
            this.sprite.scaleX = 1;
            this.sprite.scaleY = 1;
            this.entityWidth = size - 4;
            this.entityHeight = size - 4;
        };
        /** 每帧更新滚动、上下悬浮动画、金币自转及磁铁向量吸附 */
        CollectibleEntity.prototype.updateCollectible = function (dt, scrollDx, magnetActive, targetX, targetY) {
            this.x -= scrollDx;
            this.bobPhase += dt * 5;
            if (magnetActive && (this.kind === "COIN" || this.kind === "STAR")) {
                var dx = targetX - this.x;
                var dy = targetY - this.y;
                var dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < kupa.GameConfig.MAGNET_RADIUS && dist > 1) {
                    var pull = 920 * dt;
                    this.x += (dx / dist) * pull;
                    this.y += (dy / dist) * pull;
                    return;
                }
            }
            this.y = this.baseY + Math.sin(this.bobPhase) * 5;
            if (this.kind === "COIN") {
                this.sprite.scaleX = 0.72 + Math.abs(Math.cos(this.bobPhase * 0.8)) * 0.28;
            }
            else {
                this.sprite.scaleX = 1;
            }
        };
        CollectibleEntity.prototype.getHitbox = function (outRect) {
            var half = this.entityWidth * 0.5;
            outRect.setTo(this.x - half, this.y - half, this.entityWidth, this.entityHeight);
            return outRect;
        };
        return CollectibleEntity;
    }(kupa.EntityBase));
    kupa.CollectibleEntity = CollectibleEntity;
    __reflect(CollectibleEntity.prototype, "kupa.CollectibleEntity");
})(kupa || (kupa = {}));
var AssetAdapter = (function () {
    function AssetAdapter() {
    }
    AssetAdapter.prototype.getAsset = function (source, compFunc, thisObject) {
        function onGetRes(data) {
            compFunc.call(thisObject, data, source);
        }
        if (RES.hasRes(source)) {
            var data = RES.getRes(source);
            if (data) {
                onGetRes(data);
            }
            else {
                RES.getResAsync(source, onGetRes, this);
            }
        }
        else {
            RES.getResByUrl(source, onGetRes, this, RES.ResourceItem.TYPE_IMAGE);
        }
    };
    return AssetAdapter;
}());
__reflect(AssetAdapter.prototype, "AssetAdapter", ["eui.IAssetAdapter"]);
var kupa;
(function (kupa) {
    /**
     * 障碍物实体类（Entity 层）
     *
     * 支持 4 种障碍：
     * - BARRIER：地面路障（需跳跃越过）
     * - OVERHEAD：高空激光门（需滑铲钻过）
     * - MONSTER：巡逻小怪兽（可跳跃越过，也可从上方踩踏消灭得分）
     * - MISSILE：高速横向导弹（进入屏幕前通过 EventBus 触发右侧红色感叹号预警）
     */
    var ObstacleEntity = (function (_super) {
        __extends(ObstacleEntity, _super);
        function ObstacleEntity() {
            var _this = _super.call(this) || this;
            _this.kind = "BARRIER";
            /** 是否已被冲刺/Fever/护盾撞飞（撞飞后进入抛物线离场，不再参与伤害判定） */
            _this.knockedOut = false;
            _this.knockVx = 0;
            _this.knockVy = 0;
            _this.warningEmitted = false;
            _this.originX = 0;
            _this.patrolRange = 0;
            _this.patrolPhase = 0;
            _this.chainShape = new egret.Shape();
            _this.addChild(_this.chainShape);
            _this.sprite = new egret.Bitmap();
            _this.addChild(_this.sprite);
            return _this;
        }
        /** 根据障碍类型装配贴图、锚点与逻辑尺寸 */
        ObstacleEntity.prototype.setup = function (x, y, kind, patrolRange) {
            if (patrolRange === void 0) { patrolRange = 50; }
            this.active = true;
            this.x = x;
            this.y = y;
            this.originX = x;
            this.kind = kind;
            this.patrolRange = patrolRange;
            this.patrolPhase = Math.random() * Math.PI * 2;
            this.knockedOut = false;
            this.knockVx = 0;
            this.knockVy = 0;
            this.warningEmitted = false;
            this.rotation = 0;
            this.chainShape.graphics.clear();
            if (kind === "BARRIER") {
                this.sprite.texture = RES.getRes("barrier_png");
                this.sprite.width = 66;
                this.sprite.height = 84;
                this.sprite.anchorOffsetX = 33;
                this.sprite.anchorOffsetY = 82;
                this.entityWidth = 44;
                this.entityHeight = 62;
            }
            else if (kind === "OVERHEAD") {
                // 保持飞檐宫灯横梁比例不拉伸，上方用乌木描金吊杆连接至屏幕顶端
                var headH = 114;
                var chainH = Math.max(0, y - headH + 54);
                if (chainH > 0) {
                    var cg = this.chainShape.graphics;
                    cg.beginFill(0x2E241E, 1);
                    cg.drawRect(-27, -y, 7, chainH);
                    cg.drawRect(20, -y, 7, chainH);
                    cg.endFill();
                    cg.beginFill(0xC8A668, 0.85);
                    cg.drawRect(-25, -y, 3, chainH);
                    cg.drawRect(22, -y, 3, chainH);
                    cg.endFill();
                }
                this.sprite.texture = RES.getRes("overhead_png");
                this.sprite.width = 112;
                this.sprite.height = headH;
                this.sprite.anchorOffsetX = 56;
                this.sprite.anchorOffsetY = headH;
                this.entityWidth = 76;
                this.entityHeight = y;
            }
            else if (kind === "MONSTER") {
                this.sprite.texture = RES.getRes("monster_png");
                this.sprite.width = 70;
                this.sprite.height = 68;
                this.sprite.anchorOffsetX = 35;
                this.sprite.anchorOffsetY = 66;
                this.entityWidth = 52;
                this.entityHeight = 46;
            }
            else {
                this.sprite.texture = RES.getRes("missile_png");
                this.sprite.width = 90;
                this.sprite.height = 42;
                this.sprite.anchorOffsetX = 45;
                this.sprite.anchorOffsetY = 21;
                this.entityWidth = 68;
                this.entityHeight = 30;
            }
        };
        /** 触发击飞抛物线动画 */
        ObstacleEntity.prototype.knockAway = function () {
            if (this.knockedOut) {
                return;
            }
            this.knockedOut = true;
            this.knockVx = 420 + Math.random() * 200;
            this.knockVy = -450 - Math.random() * 180;
        };
        /** 更新位置（含巡逻怪兽往复运动、导弹额外飞行速度及预警派发） */
        ObstacleEntity.prototype.updateObstacle = function (dt, scrollDx) {
            if (this.knockedOut) {
                this.x += this.knockVx * dt;
                this.y += this.knockVy * dt;
                this.knockVy += 1800 * dt;
                this.rotation += 540 * dt;
                return;
            }
            this.x -= scrollDx;
            this.originX -= scrollDx;
            if (this.kind === "MONSTER" && this.patrolRange > 0) {
                this.patrolPhase += dt * 3.2;
                this.x = this.originX + Math.sin(this.patrolPhase) * this.patrolRange;
            }
            else if (this.kind === "MISSILE") {
                this.x -= 180 * dt;
                if (!this.warningEmitted && this.x < kupa.GameConfig.STAGE_WIDTH + 220 && this.x > kupa.GameConfig.STAGE_WIDTH - 20) {
                    this.warningEmitted = true;
                    kupa.EventBus.instance.emit(kupa.GameEvents.MISSILE_WARNING, this.y);
                }
            }
        };
        /** 返回略微内缩的宽容碰撞盒，提升擦肩而过时的手感公平性 */
        ObstacleEntity.prototype.getHitbox = function (outRect) {
            if (this.kind === "BARRIER") {
                outRect.setTo(this.x - 16, this.y - 54, 32, 54);
            }
            else if (this.kind === "OVERHEAD") {
                outRect.setTo(this.x - 32, 0, 64, this.y - 4);
            }
            else if (this.kind === "MONSTER") {
                outRect.setTo(this.x - 20, this.y - 40, 40, 40);
            }
            else {
                outRect.setTo(this.x - 28, this.y - 11, 56, 22);
            }
            return outRect;
        };
        return ObstacleEntity;
    }(kupa.EntityBase));
    kupa.ObstacleEntity = ObstacleEntity;
    __reflect(ObstacleEntity.prototype, "kupa.ObstacleEntity");
})(kupa || (kupa = {}));
var kupa;
(function (kupa) {
    /** 池化粒子节点（复用 fx_sparkle_png） */
    var ParticleItem = (function (_super) {
        __extends(ParticleItem, _super);
        function ParticleItem() {
            var _this = _super !== null && _super.apply(this, arguments) || this;
            _this.vx = 0;
            _this.vy = 0;
            _this.life = 0;
            _this.maxLife = 0.4;
            _this.gravity = 0;
            return _this;
        }
        ParticleItem.prototype.reset = function () {
            this.vx = 0;
            this.vy = 0;
            this.life = 0;
            this.maxLife = 0.4;
            this.gravity = 0;
            this.alpha = 1;
            this.scaleX = 1;
            this.scaleY = 1;
        };
        return ParticleItem;
    }(egret.Bitmap));
    __reflect(ParticleItem.prototype, "ParticleItem", ["kupa.IPoolable"]);
    /** 池化飘字节点 */
    var FloatingTextItem = (function (_super) {
        __extends(FloatingTextItem, _super);
        function FloatingTextItem() {
            var _this = _super !== null && _super.apply(this, arguments) || this;
            _this.vy = -60;
            _this.life = 0;
            _this.maxLife = 0.7;
            return _this;
        }
        FloatingTextItem.prototype.reset = function () {
            this.vy = -60;
            this.life = 0;
            this.maxLife = 0.7;
            this.alpha = 1;
            this.scaleX = 1;
            this.scaleY = 1;
            this.text = "";
        };
        return FloatingTextItem;
    }(egret.TextField));
    __reflect(FloatingTextItem.prototype, "FloatingTextItem", ["kupa.IPoolable"]);
    /**
     * 粒子与飘字特效管理器（Entity/FX 层）
     * 通过双 ObjectPool 管理高频短生命周期特效，防止吃金币与冲刺拖尾产生大量 GC。
     */
    var ParticleSystem = (function () {
        function ParticleSystem(layer) {
            this.layer = layer;
            this.particlePool = new kupa.ObjectPool(function () {
                var item = new ParticleItem(RES.getRes("fx_sparkle_png"));
                item.anchorOffsetX = 24;
                item.anchorOffsetY = 24;
                return item;
            }, 40);
            this.textPool = new kupa.ObjectPool(function () { return new FloatingTextItem(); }, 10);
        }
        /** 发射环形爆裂粒子（吃金币/道具/撞飞障碍） */
        ParticleSystem.prototype.emitBurst = function (x, y, color, count, speed) {
            if (count === void 0) { count = 10; }
            if (speed === void 0) { speed = 220; }
            for (var i = 0; i < count; i++) {
                var p = this.particlePool.acquire();
                var angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
                var spd = speed * (0.5 + Math.random() * 0.7);
                p.x = x;
                p.y = y;
                p.vx = Math.cos(angle) * spd;
                p.vy = Math.sin(angle) * spd;
                p.maxLife = 0.28 + Math.random() * 0.2;
                p.gravity = 420;
                var s = 0.28 + Math.random() * 0.26;
                p.scaleX = s;
                p.scaleY = s;
                this.setTint(p, color);
                this.layer.addChild(p);
            }
        };
        /** 发射落地扬尘粒子 */
        ParticleSystem.prototype.emitDust = function (x, y) {
            for (var i = 0; i < 4; i++) {
                var p = this.particlePool.acquire();
                p.x = x + (Math.random() - 0.5) * 16;
                p.y = y - Math.random() * 6;
                p.vx = -120 - Math.random() * 100;
                p.vy = -30 - Math.random() * 60;
                p.maxLife = 0.25 + Math.random() * 0.12;
                p.gravity = 80;
                var s = 0.26 + Math.random() * 0.18;
                p.scaleX = s;
                p.scaleY = s;
                this.setTint(p, 0xE2E8F0);
                this.layer.addChild(p);
            }
        };
        /** 发射极速冲刺/Fever 拖尾光斑 */
        ParticleSystem.prototype.emitDashTrail = function (x, y, color) {
            var p = this.particlePool.acquire();
            p.x = x - 18;
            p.y = y - 20 - Math.random() * 45;
            p.vx = -260 - Math.random() * 120;
            p.vy = (Math.random() - 0.5) * 40;
            p.maxLife = 0.22;
            p.gravity = 0;
            p.scaleX = 0.85;
            p.scaleY = 0.24;
            this.setTint(p, color);
            this.layer.addChild(p);
        };
        ParticleSystem.prototype.setTint = function (bmp, color) {
            if (bmp.tint !== undefined) {
                bmp.tint = color;
            }
        };
        /** 发射向上飘动的得分/提示文字 */
        ParticleSystem.prototype.emitFloatingText = function (x, y, msg, color) {
            if (color === void 0) { color = 0xFDE047; }
            var t = this.textPool.acquire();
            t.x = x - 70;
            t.y = y - 20;
            t.width = 140;
            t.textAlign = egret.HorizontalAlign.CENTER;
            t.size = 26;
            t.bold = true;
            t.textColor = color;
            t.stroke = 3;
            t.strokeColor = 0x0F172A;
            t.text = msg;
            t.vy = -75;
            t.maxLife = 0.72;
            this.layer.addChild(t);
        };
        /** 更新所有活跃粒子与飘字的生命周期 */
        ParticleSystem.prototype.update = function (dt) {
            var particles = this.particlePool.getActive();
            for (var i = particles.length - 1; i >= 0; i--) {
                var p = particles[i];
                p.life += dt;
                if (p.life >= p.maxLife) {
                    if (p.parent)
                        p.parent.removeChild(p);
                    this.particlePool.release(p);
                    continue;
                }
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.vy += p.gravity * dt;
                p.alpha = 1 - p.life / p.maxLife;
            }
            var texts = this.textPool.getActive();
            for (var i = texts.length - 1; i >= 0; i--) {
                var t = texts[i];
                t.life += dt;
                if (t.life >= t.maxLife) {
                    if (t.parent)
                        t.parent.removeChild(t);
                    this.textPool.release(t);
                    continue;
                }
                t.y += t.vy * dt;
                var progress = t.life / t.maxLife;
                t.alpha = progress > 0.5 ? 1 - (progress - 0.5) * 2 : 1;
            }
        };
        /** 清空并回收所有粒子与飘字 */
        ParticleSystem.prototype.clear = function () {
            this.particlePool.releaseAll(function (p) {
                if (p.parent)
                    p.parent.removeChild(p);
            });
            this.textPool.releaseAll(function (t) {
                if (t.parent)
                    t.parent.removeChild(t);
            });
        };
        return ParticleSystem;
    }());
    kupa.ParticleSystem = ParticleSystem;
    __reflect(ParticleSystem.prototype, "kupa.ParticleSystem");
})(kupa || (kupa = {}));
/**
 * 资源加载进度界面
 *
 * 实现 RES.PromiseTaskReporter 接口：
 * 当 RES.loadGroup("preload", 0, loadingView) 执行时，
 * 引擎会在每个资源加载完成后自动调用 onProgress(current, total) 更新进度条。
 * 由于此时外部图片尚未加载完成，本界面使用纯 Egret 矢量绘图保证零延迟首帧渲染。
 */
var LoadingUI = (function (_super) {
    __extends(LoadingUI, _super);
    function LoadingUI() {
        var _this = _super.call(this) || this;
        _this.createView();
        return _this;
    }
    /** 构建深蓝夜空背景、游戏标题与矢量进度条 */
    LoadingUI.prototype.createView = function () {
        var w = kupa.GameConfig.STAGE_WIDTH;
        var h = kupa.GameConfig.stageHeight;
        var centerY = Math.round(h * 0.45);
        var bg = new egret.Shape();
        bg.graphics.beginFill(0x38BDF8, 1);
        bg.graphics.drawRect(0, 0, w, h);
        bg.graphics.endFill();
        this.addChild(bg);
        var title = new egret.TextField();
        title.text = "天天酷跑";
        title.size = 56;
        title.bold = true;
        title.textColor = 0xFFFDF5;
        title.stroke = 3;
        title.strokeColor = 0x0369A1;
        title.width = w;
        title.textAlign = egret.HorizontalAlign.CENTER;
        title.y = centerY - 120;
        this.addChild(title);
        var barW = 420;
        var barX = (w - barW) * 0.5;
        var barBg = new egret.Shape();
        barBg.graphics.beginFill(0xE0F2FE, 1);
        barBg.graphics.lineStyle(2.5, 0xF59E0B, 0.95);
        barBg.graphics.drawRoundRect(barX, centerY, barW, 16, 8);
        barBg.graphics.endFill();
        this.addChild(barBg);
        this.barFill = new egret.Shape();
        this.barFill.x = barX;
        this.barFill.y = centerY;
        this.addChild(this.barFill);
        this.textField = new egret.TextField();
        this.textField.y = centerY + 34;
        this.textField.width = w;
        this.textField.size = 22;
        this.textField.bold = true;
        this.textField.textColor = 0xFFFDF5;
        this.textField.textAlign = egret.HorizontalAlign.CENTER;
        this.textField.text = "正在召唤国潮小将...";
        this.addChild(this.textField);
    };
    /** RES 资源加载进度回调 */
    LoadingUI.prototype.onProgress = function (current, total) {
        var pct = total > 0 ? Math.min(1, current / total) : 1;
        this.barFill.graphics.clear();
        this.barFill.graphics.beginFill(0xFFD447, 1);
        this.barFill.graphics.drawRoundRect(0, 0, Math.max(16, 420 * pct), 16, 8);
        this.barFill.graphics.endFill();
        this.textField.text = "正在召唤国潮小将... " + Math.round(pct * 100) + "%";
    };
    return LoadingUI;
}(egret.Sprite));
__reflect(LoadingUI.prototype, "LoadingUI", ["RES.PromiseTaskReporter"]);
var kupa;
(function (kupa) {
    /**
     * 主角实体类（Entity 层）
     *
     * 架构与实现细节：
     * - 表现层：采用 DragonBones 5.5 骨骼动画（runner_ske.json + runner_tex.json + runner_tex.png），
     *   由 StateMachine<PlayerState> 驱动 7 种动作状态切换。
     * - 坐标锚点：以主角「脚底中心」为 (x, y) 原点，确保站立与滑铲切换碰撞盒高度时不会穿入地面。
     * - 物理状态：记录 prevY（用于单向平台从上往下着陆判定）、coyoteTimer、jumpBufferTimer、
     *   jumpHoldTimer（长按高跳）及 slideTimer（单次轻点最短滑铲时间）。
     */
    var Player = (function (_super) {
        __extends(Player, _super);
        function Player() {
            var _this = _super.call(this) || this;
            /** 垂直速度 (px/s，向下为正) */
            _this.vy = 0;
            /** 上一帧脚底 Y 坐标（用于单向平台穿透检测） */
            _this.prevY = 1140;
            /** 是否踩在平台上 */
            _this.grounded = true;
            /** 当前连续跳跃次数（0=地面，1=一段跳，2=二段跳） */
            _this.jumpCount = 0;
            /** 土狼时间剩余 (s) */
            _this.coyoteTimer = 0;
            /** 跳跃缓冲剩余 (s) */
            _this.jumpBufferTimer = 0;
            /** 跳跃键/右半屏是否正被按住 */
            _this.jumpHeld = false;
            /** 长按跳跃减重力剩余时间 (s) */
            _this.jumpHoldTimer = 0;
            /** 滑铲键/左半屏是否正被按住 */
            _this.slideHeld = false;
            /** 滑铲最短保持计时器 (s) */
            _this.slideTimer = 0;
            _this.fxPhase = 0;
            _this.baseScale = 0.84;
            _this.squashX = 1.0;
            _this.squashY = 1.0;
            _this.fsm = new kupa.StateMachine("RUN");
            _this.setupVisuals();
            _this.setupStates();
            return _this;
        }
        /** 全局仅解析一次 DragonBones 骨骼数据与纹理图集 */
        Player.ensureDragonBonesFactory = function () {
            if (Player.factoryInited) {
                return;
            }
            var factory = dragonBones.EgretFactory.factory;
            var skeData = RES.getRes("runner_ske_json");
            var texData = RES.getRes("runner_tex_json");
            var texPng = RES.getRes("runner_tex_png");
            factory.parseDragonBonesData(skeData);
            factory.parseTextureAtlasData(texData, texPng);
            Player.factoryInited = true;
        };
        /** 装配龙骨骨架显示对象与护盾/磁铁/冲刺贴图光环 */
        Player.prototype.setupVisuals = function () {
            Player.ensureDragonBonesFactory();
            this.dashAura = new egret.Bitmap(RES.getRes("fx_dash_aura_png"));
            this.dashAura.anchorOffsetX = 90;
            this.dashAura.anchorOffsetY = 60;
            this.dashAura.x = -8;
            this.dashAura.y = -36;
            this.dashAura.scaleX = 0.82;
            this.dashAura.scaleY = 0.82;
            this.dashAura.visible = false;
            this.addChild(this.dashAura);
            this.armatureDisplay = dragonBones.EgretFactory.factory.buildArmatureDisplay("Runner");
            this.armatureDisplay.x = 0;
            this.armatureDisplay.y = 0;
            this.armatureDisplay.scaleX = this.baseScale;
            this.armatureDisplay.scaleY = this.baseScale;
            this.addChild(this.armatureDisplay);
            this.magnetRing = new egret.Bitmap(RES.getRes("fx_magnet_aura_png"));
            this.magnetRing.anchorOffsetX = 70;
            this.magnetRing.anchorOffsetY = 70;
            this.magnetRing.y = -36;
            this.magnetRing.scaleX = 0.80;
            this.magnetRing.scaleY = 0.80;
            this.magnetRing.visible = false;
            this.addChild(this.magnetRing);
            this.shieldRing = new egret.Bitmap(RES.getRes("fx_shield_aura_png"));
            this.shieldRing.anchorOffsetX = 70;
            this.shieldRing.anchorOffsetY = 70;
            this.shieldRing.y = -36;
            this.shieldRing.scaleX = 0.80;
            this.shieldRing.scaleY = 0.80;
            this.shieldRing.visible = false;
            this.addChild(this.shieldRing);
        };
        /** 播放指定名称的龙骨动画（采用 fadeIn 平滑过渡，避免生硬跳帧） */
        Player.prototype.playAnim = function (name, playTimes, fadeTime) {
            if (fadeTime === void 0) { fadeTime = 0.08; }
            if (this.armatureDisplay && this.armatureDisplay.animation) {
                this.armatureDisplay.animation.fadeIn(name, fadeTime, playTimes);
            }
        };
        /** 注册 7 个动作状态与龙骨动画的映射 */
        Player.prototype.setupStates = function () {
            var _this = this;
            this.fsm.register("RUN", {
                onEnter: function () { return _this.playAnim("run", 0, 0.09); }
            });
            this.fsm.register("JUMP", {
                onEnter: function () { return _this.playAnim("jump", 1, 0.06); }
            });
            this.fsm.register("DOUBLE_JUMP", {
                onEnter: function () { return _this.playAnim("double_jump", 1, 0.04); }
            });
            this.fsm.register("FALL", {
                onEnter: function () { return _this.playAnim("fall", 0, 0.09); }
            });
            this.fsm.register("SLIDE", {
                onEnter: function () { return _this.playAnim("slide", 0, 0.09); }
            });
            this.fsm.register("DASH", {
                onEnter: function () { return _this.playAnim("dash", 0, 0.06); }
            });
            this.fsm.register("DEAD", {
                onEnter: function () { return _this.playAnim("dead", 1, 0.04); }
            });
        };
        /** 起跳瞬间触发纵向拉伸弹性形变 */
        Player.prototype.triggerJumpStretch = function () {
            this.squashX = 0.88;
            this.squashY = 1.14;
        };
        /** 着陆瞬间触发横向挤压弹性形变 */
        Player.prototype.triggerLandSquash = function () {
            this.squashX = 1.16;
            this.squashY = 0.84;
        };
        /** 重置角色到跑道起点 */
        Player.prototype.resetPlayer = function () {
            this.reset();
            this.active = true;
            this.x = kupa.GameConfig.PLAYER_X;
            this.y = kupa.GameConfig.groundY;
            this.prevY = kupa.GameConfig.groundY;
            this.vy = 0;
            this.grounded = true;
            this.jumpCount = 0;
            this.coyoteTimer = 0;
            this.jumpBufferTimer = 0;
            this.jumpHeld = false;
            this.jumpHoldTimer = 0;
            this.slideHeld = false;
            this.slideTimer = 0;
            this.squashX = 1.0;
            this.squashY = 1.0;
            this.armatureDisplay.scaleX = this.baseScale;
            this.armatureDisplay.scaleY = this.baseScale;
            this.fsm.changeState("RUN", true);
            this.updateBuffVisuals(false, false, false, false, 0);
        };
        Player.prototype.updateVisuals = function (dt, speedRatio) {
            if (speedRatio === void 0) { speedRatio = 1.0; }
            this.fsm.update(dt);
            this.fxPhase += dt * 14;
            // 弹性挤压拉伸平滑回弹
            var damp = Math.min(1, dt * 14);
            this.squashX += (1.0 - this.squashX) * damp;
            this.squashY += (1.0 - this.squashY) * damp;
            this.armatureDisplay.scaleX = this.baseScale * this.squashX;
            this.armatureDisplay.scaleY = this.baseScale * this.squashY;
            // 奔跑/冲刺步频随配速微调，增强轻盈节奏感
            var st = this.fsm.currentState;
            if (st === "RUN") {
                this.armatureDisplay.animation.timeScale = Math.max(1.05, Math.min(1.45, 1.15 * speedRatio));
            }
            else if (st === "DASH") {
                this.armatureDisplay.animation.timeScale = 1.25;
            }
            else {
                this.armatureDisplay.animation.timeScale = 1.05;
            }
        };
        /** 刷新护盾、磁铁、冲刺光环及受击无敌闪烁效果 */
        Player.prototype.updateBuffVisuals = function (shield, magnet, dash, invuln, dt) {
            this.shieldRing.visible = shield;
            if (shield) {
                var s = 0.80 * (1 + Math.sin(this.fxPhase * 0.6) * 0.04);
                this.shieldRing.scaleX = s;
                this.shieldRing.scaleY = s;
            }
            this.magnetRing.visible = magnet;
            if (magnet) {
                var m = 0.80 * (0.88 + Math.sin(this.fxPhase * 0.9) * 0.12);
                this.magnetRing.scaleX = m;
                this.magnetRing.scaleY = m;
                this.magnetRing.alpha = 0.45 + Math.cos(this.fxPhase * 0.9) * 0.3;
            }
            this.dashAura.visible = dash;
            if (dash) {
                this.dashAura.scaleX = 0.82 * (1 + Math.sin(this.fxPhase * 2) * 0.12);
            }
            if (invuln && !dash) {
                this.armatureDisplay.alpha = Math.sin(this.fxPhase * 3 + dt) > 0 ? 1 : 0.35;
            }
            else {
                this.armatureDisplay.alpha = 1;
            }
        };
        Player.prototype.isSliding = function () {
            return this.fsm.currentState === "SLIDE";
        };
        /** 返回站立 (36×72) 或滑铲 (46×34) 碰撞盒 */
        Player.prototype.getHitbox = function (outRect) {
            if (this.isSliding()) {
                outRect.setTo(this.x - 23, this.y - 34, 46, 34);
            }
            else {
                outRect.setTo(this.x - 18, this.y - 72, 36, 72);
            }
            return outRect;
        };
        Player.factoryInited = false;
        return Player;
    }(kupa.EntityBase));
    kupa.Player = Player;
    __reflect(Player.prototype, "kupa.Player");
})(kupa || (kupa = {}));
var kupa;
(function (kupa) {
    /**
     * 单局游戏纯数据状态模型（Model 层）
     *
     * 设计原则：
     * - 只持有数值状态与纯数据计算逻辑，不依赖任何显示对象（DisplayObject）或 UI 视图。
     * - 由 PhysicsSystem / BuffSystem / GameController 读写，再由 HudView 与 GameOverView 消费展示。
     */
    var GameModel = (function () {
        function GameModel() {
            /** 当前宏观游戏状态 */
            this.gameState = "READY";
            /** 本局总得分 */
            this.score = 0;
            /** 本局累计横向滚动像素距离 */
            this.distancePx = 0;
            /** 本局奔跑米数（由 distancePx 换算） */
            this.distanceMeters = 0;
            /** 本局收集金币与星星总数 */
            this.runCoins = 0;
            /** 当前连击数 */
            this.combo = 0;
            /** 连击有效倒计时 (s) */
            this.comboTimer = 0;
            /** 当前基础跑速（随时间线性增长） */
            this.baseSpeed = kupa.GameConfig.BASE_SPEED;
            /** 当前实际跑速（baseSpeed * 冲刺/Fever 倍率） */
            this.currentSpeed = kupa.GameConfig.BASE_SPEED;
            /** 本局累计有效奔跑时间 (s) */
            this.elapsedTime = 0;
            /** 超级奖励能量值 [0, FEVER_MAX] */
            this.feverEnergy = 0;
            /** 是否正处于超级奖励模式 */
            this.isFever = false;
            /** 超级奖励剩余时间 (s) */
            this.feverTimer = 0;
            /** 是否拥有能量护盾（可抵挡一次碰撞或深渊救援） */
            this.shieldActive = false;
            /** 磁铁道具剩余时间 (s) */
            this.magnetTimer = 0;
            /** 极速冲刺道具剩余时间 (s) */
            this.dashTimer = 0;
            /** 无敌闪烁剩余时间 (s) */
            this.invulnTimer = 0;
            /** 本局是否刷新了历史最高分 */
            this.isNewRecord = false;
        }
        /** 重置单局所有运行时数值（开局或重新开始时调用） */
        GameModel.prototype.resetRun = function () {
            this.score = 0;
            this.distancePx = 0;
            this.distanceMeters = 0;
            this.runCoins = 0;
            this.combo = 0;
            this.comboTimer = 0;
            this.baseSpeed = kupa.GameConfig.BASE_SPEED;
            this.currentSpeed = kupa.GameConfig.BASE_SPEED;
            this.elapsedTime = 0;
            this.feverEnergy = 0;
            this.isFever = false;
            this.feverTimer = 0;
            this.shieldActive = false;
            this.magnetTimer = 0;
            this.dashTimer = 0;
            this.invulnTimer = 0;
            this.isNewRecord = false;
        };
        /** 累加奔跑像素距离，并在每增加 1 米时奖励 2 分 */
        GameModel.prototype.addDistance = function (dx) {
            this.distancePx += dx;
            var newMeters = Math.floor(this.distancePx / kupa.GameConfig.PIXELS_PER_METER);
            if (newMeters > this.distanceMeters) {
                var delta = newMeters - this.distanceMeters;
                this.distanceMeters = newMeters;
                this.score += delta * 2;
            }
        };
        /**
         * 记录收集到金币或星星
         * @param value  基础分值（金币 10 / 星星 30）
         * @param isStar 是否为星星（星星提供更高 Fever 充能）
         * @returns 本次实际获得的总分（含连击加成）
         */
        GameModel.prototype.addCoin = function (value, isStar) {
            this.runCoins += 1;
            this.combo += 1;
            this.comboTimer = kupa.GameConfig.COMBO_WINDOW;
            // 每 5 连击额外 +2 分，上限 +20 分
            var comboBonus = Math.min(20, Math.floor(this.combo / 5) * 2);
            var totalPts = value + comboBonus;
            this.score += totalPts;
            if (!this.isFever) {
                this.addFever(isStar ? 4.5 : 2.5);
            }
            return totalPts;
        };
        /** 增加额外奖励分数（如踩踏怪兽、冲刺撞飞障碍） */
        GameModel.prototype.addBonusScore = function (pts) {
            this.score += pts;
        };
        /** 累加 Fever 能量（Fever 期间不再重复充能） */
        GameModel.prototype.addFever = function (amount) {
            if (this.isFever) {
                return;
            }
            this.feverEnergy = Math.min(kupa.GameConfig.FEVER_MAX, this.feverEnergy + amount);
        };
        /** 结算并持久化本局记录到 StorageService */
        GameModel.prototype.commitRecord = function () {
            var save = kupa.StorageService.load();
            if (this.score > save.bestScore) {
                save.bestScore = this.score;
                this.isNewRecord = true;
            }
            if (this.distanceMeters > save.bestDistance) {
                save.bestDistance = this.distanceMeters;
            }
            save.totalCoins += this.runCoins;
            kupa.StorageService.save(save);
        };
        return GameModel;
    }());
    kupa.GameModel = GameModel;
    __reflect(GameModel.prototype, "kupa.GameModel");
})(kupa || (kupa = {}));
var kupa;
(function (kupa) {
    /**
     * 关卡块蓝图库（Model 层）
     *
     * 设计要点：
     * - 采用相对地面高度 offsetY（0 表示地面，负值表示上方），确保在 720×1280～1560 任意屏幕高度下严丝合缝。
     * - 按 minDifficulty（0/1/2）分级，随奔跑距离解锁更复杂的障碍组合。
     */
    var LevelData = (function () {
        function LevelData() {
        }
        /**
         * 根据当前难度随机选取下一个关卡块（避免连续两次抽到相同类型）
         * @param difficulty  当前难度等级（0 / 1 / 2）
         * @param excludeType 上一个生成的关卡块类型
         */
        LevelData.pickChunk = function (difficulty, excludeType) {
            var candidates = [];
            for (var i = 0; i < LevelData.CHUNKS.length; i++) {
                var chunk = LevelData.CHUNKS[i];
                if (chunk.minDifficulty <= difficulty && chunk.type !== excludeType) {
                    candidates.push(chunk);
                }
            }
            if (candidates.length === 0) {
                return LevelData.CHUNKS[0];
            }
            var idx = Math.floor(Math.random() * candidates.length);
            return candidates[idx];
        };
        /** 开局安全跑道：无任何障碍，引导玩家熟悉金币收集与跳跃 */
        LevelData.SAFE_START_CHUNK = {
            type: "SAFE_START",
            width: 820,
            minDifficulty: 0,
            platforms: [
                { x: 0, offsetY: 0, width: 820, kind: "GROUND" }
            ],
            obstacles: [],
            collectibles: [
                { x: 300, offsetY: -45, kind: "COIN" },
                { x: 350, offsetY: -45, kind: "COIN" },
                { x: 400, offsetY: -45, kind: "COIN" },
                { x: 450, offsetY: -45, kind: "STAR" },
                { x: 600, offsetY: -95, kind: "COIN" },
                { x: 650, offsetY: -125, kind: "COIN" },
                { x: 700, offsetY: -95, kind: "COIN" }
            ]
        };
        /** 超级奖励 (Fever) 专属福利跑道：双层密集金币与星星，无障碍 */
        LevelData.FEVER_CHUNK = {
            type: "FEVER_RAIN",
            width: 680,
            minDifficulty: 0,
            platforms: [
                { x: 0, offsetY: 0, width: 680, kind: "GROUND" },
                { x: 80, offsetY: -165, width: 520, kind: "FLOATING" }
            ],
            obstacles: [],
            collectibles: [
                { x: 60, offsetY: -50, kind: "COIN" },
                { x: 115, offsetY: -50, kind: "COIN" },
                { x: 170, offsetY: -50, kind: "STAR" },
                { x: 225, offsetY: -50, kind: "COIN" },
                { x: 280, offsetY: -50, kind: "COIN" },
                { x: 335, offsetY: -50, kind: "STAR" },
                { x: 390, offsetY: -50, kind: "COIN" },
                { x: 445, offsetY: -50, kind: "COIN" },
                { x: 500, offsetY: -50, kind: "STAR" },
                { x: 555, offsetY: -50, kind: "COIN" },
                { x: 610, offsetY: -50, kind: "COIN" },
                { x: 115, offsetY: -215, kind: "STAR" },
                { x: 175, offsetY: -215, kind: "COIN" },
                { x: 235, offsetY: -215, kind: "COIN" },
                { x: 295, offsetY: -215, kind: "STAR" },
                { x: 355, offsetY: -215, kind: "COIN" },
                { x: 415, offsetY: -215, kind: "COIN" },
                { x: 475, offsetY: -215, kind: "STAR" },
                { x: 535, offsetY: -215, kind: "COIN" }
            ]
        };
        /** 常规随机拼接关卡块库 */
        LevelData.CHUNKS = [
            // 1. 平地障碍 + 抛物线金币
            {
                type: "FLAT_COIN_ARC",
                width: 720,
                minDifficulty: 0,
                platforms: [
                    { x: 0, offsetY: 0, width: 720, kind: "GROUND" }
                ],
                obstacles: [
                    { x: 250, offsetY: 0, kind: "BARRIER" },
                    { x: 530, offsetY: 0, kind: "BARRIER" }
                ],
                collectibles: [
                    { x: 185, offsetY: -85, kind: "COIN" },
                    { x: 230, offsetY: -135, kind: "COIN" },
                    { x: 270, offsetY: -150, kind: "STAR" },
                    { x: 315, offsetY: -135, kind: "COIN" },
                    { x: 470, offsetY: -90, kind: "COIN" },
                    { x: 530, offsetY: -145, kind: "COIN" },
                    { x: 590, offsetY: -90, kind: "COIN" }
                ]
            },
            // 2. 断崖二段跳 + 空中平台
            {
                type: "DOUBLE_JUMP_GAP",
                width: 760,
                minDifficulty: 0,
                platforms: [
                    { x: 0, offsetY: 0, width: 230, kind: "GROUND" },
                    { x: 325, offsetY: -95, width: 175, kind: "FLOATING" },
                    { x: 565, offsetY: 0, width: 195, kind: "GROUND" }
                ],
                obstacles: [],
                collectibles: [
                    { x: 260, offsetY: -125, kind: "COIN" },
                    { x: 300, offsetY: -155, kind: "COIN" },
                    { x: 365, offsetY: -145, kind: "COIN" },
                    { x: 412, offsetY: -145, kind: "STAR" },
                    { x: 460, offsetY: -145, kind: "COIN" },
                    { x: 525, offsetY: -115, kind: "COIN" },
                    { x: 635, offsetY: -45, kind: "COIN" },
                    { x: 685, offsetY: -45, kind: "COIN" }
                ]
            },
            // 3. 激光滑铲通道
            {
                type: "SLIDE_TUNNEL",
                width: 740,
                minDifficulty: 0,
                platforms: [
                    { x: 0, offsetY: 0, width: 740, kind: "GROUND" }
                ],
                obstacles: [
                    { x: 250, offsetY: -52, kind: "OVERHEAD" },
                    { x: 500, offsetY: -52, kind: "OVERHEAD" }
                ],
                collectibles: [
                    { x: 180, offsetY: -30, kind: "COIN" },
                    { x: 230, offsetY: -30, kind: "COIN" },
                    { x: 280, offsetY: -30, kind: "STAR" },
                    { x: 430, offsetY: -30, kind: "COIN" },
                    { x: 480, offsetY: -30, kind: "COIN" },
                    { x: 530, offsetY: -30, kind: "STAR" },
                    { x: 580, offsetY: -30, kind: "COIN" }
                ]
            },
            // 4. 高低双路线（高空福利台 + 地面路障）
            {
                type: "HIGH_LOW_SPLIT",
                width: 820,
                minDifficulty: 0,
                platforms: [
                    { x: 0, offsetY: 0, width: 820, kind: "GROUND" },
                    { x: 190, offsetY: -125, width: 180, kind: "FLOATING" },
                    { x: 420, offsetY: -195, width: 220, kind: "FLOATING" }
                ],
                obstacles: [
                    { x: 350, offsetY: 0, kind: "BARRIER" },
                    { x: 660, offsetY: 0, kind: "BARRIER" }
                ],
                collectibles: [
                    { x: 230, offsetY: -170, kind: "COIN" },
                    { x: 280, offsetY: -170, kind: "COIN" },
                    { x: 330, offsetY: -170, kind: "COIN" },
                    { x: 460, offsetY: -245, kind: "STAR" },
                    { x: 515, offsetY: -245, kind: "SHIELD" },
                    { x: 570, offsetY: -245, kind: "STAR" }
                ]
            },
            // 5. 弹簧跳板冲天奖励
            {
                type: "SPRING_SKY_BONUS",
                width: 840,
                minDifficulty: 0,
                platforms: [
                    { x: 0, offsetY: 0, width: 320, kind: "GROUND" },
                    { x: 180, offsetY: 0, width: 65, kind: "SPRING" },
                    { x: 360, offsetY: -220, width: 260, kind: "FLOATING" },
                    { x: 590, offsetY: 0, width: 250, kind: "GROUND" }
                ],
                obstacles: [],
                collectibles: [
                    { x: 255, offsetY: -160, kind: "COIN" },
                    { x: 300, offsetY: -230, kind: "COIN" },
                    { x: 400, offsetY: -270, kind: "STAR" },
                    { x: 455, offsetY: -270, kind: "COIN" },
                    { x: 510, offsetY: -270, kind: "MAGNET" },
                    { x: 565, offsetY: -270, kind: "STAR" },
                    { x: 690, offsetY: -45, kind: "COIN" },
                    { x: 745, offsetY: -45, kind: "COIN" }
                ]
            },
            // 6. 可踩踏小怪兽
            {
                type: "MONSTER_STOMP",
                width: 760,
                minDifficulty: 1,
                platforms: [
                    { x: 0, offsetY: 0, width: 760, kind: "GROUND" }
                ],
                obstacles: [
                    { x: 290, offsetY: 0, kind: "MONSTER", patrolRange: 45 },
                    { x: 570, offsetY: 0, kind: "MONSTER", patrolRange: 50 }
                ],
                collectibles: [
                    { x: 245, offsetY: -120, kind: "COIN" },
                    { x: 290, offsetY: -140, kind: "STAR" },
                    { x: 335, offsetY: -120, kind: "COIN" },
                    { x: 440, offsetY: -45, kind: "COIN" },
                    { x: 570, offsetY: -140, kind: "STAR" }
                ]
            },
            // 7. 导弹预警通道 + 冲刺道具
            {
                type: "MISSILE_RUN",
                width: 800,
                minDifficulty: 1,
                platforms: [
                    { x: 0, offsetY: 0, width: 800, kind: "GROUND" },
                    { x: 240, offsetY: -135, width: 175, kind: "FLOATING" }
                ],
                obstacles: [
                    { x: 600, offsetY: -62, kind: "MISSILE" }
                ],
                collectibles: [
                    { x: 280, offsetY: -180, kind: "COIN" },
                    { x: 328, offsetY: -180, kind: "DASH" },
                    { x: 376, offsetY: -180, kind: "COIN" },
                    { x: 490, offsetY: -45, kind: "COIN" },
                    { x: 540, offsetY: -45, kind: "COIN" },
                    { x: 660, offsetY: -130, kind: "STAR" }
                ]
            },
            // 8. 阶梯悬浮平台
            {
                type: "STAIR_PLATFORMS",
                width: 860,
                minDifficulty: 1,
                platforms: [
                    { x: 0, offsetY: 0, width: 185, kind: "GROUND" },
                    { x: 245, offsetY: -85, width: 155, kind: "FLOATING" },
                    { x: 440, offsetY: -170, width: 155, kind: "FLOATING" },
                    { x: 640, offsetY: 0, width: 220, kind: "GROUND" }
                ],
                obstacles: [],
                collectibles: [
                    { x: 295, offsetY: -135, kind: "COIN" },
                    { x: 345, offsetY: -135, kind: "COIN" },
                    { x: 490, offsetY: -220, kind: "STAR" },
                    { x: 540, offsetY: -220, kind: "COIN" },
                    { x: 600, offsetY: -135, kind: "COIN" },
                    { x: 710, offsetY: -45, kind: "STAR" },
                    { x: 760, offsetY: -45, kind: "COIN" }
                ]
            },
            // 9. 滑铲接跳跃连招（进阶）
            {
                type: "SLIDE_AND_JUMP_COMBO",
                width: 840,
                minDifficulty: 2,
                platforms: [
                    { x: 0, offsetY: 0, width: 840, kind: "GROUND" }
                ],
                obstacles: [
                    { x: 220, offsetY: -52, kind: "OVERHEAD" },
                    { x: 430, offsetY: 0, kind: "BARRIER" },
                    { x: 660, offsetY: 0, kind: "MONSTER", patrolRange: 40 }
                ],
                collectibles: [
                    { x: 180, offsetY: -30, kind: "COIN" },
                    { x: 225, offsetY: -30, kind: "COIN" },
                    { x: 270, offsetY: -30, kind: "COIN" },
                    { x: 390, offsetY: -110, kind: "COIN" },
                    { x: 430, offsetY: -150, kind: "STAR" },
                    { x: 470, offsetY: -110, kind: "COIN" },
                    { x: 660, offsetY: -140, kind: "STAR" }
                ]
            }
        ];
        return LevelData;
    }());
    kupa.LevelData = LevelData;
    __reflect(LevelData.prototype, "kupa.LevelData");
})(kupa || (kupa = {}));
var kupa;
(function (kupa) {
    /**
     * 游戏主控制器（Scene / Controller 层）
     *
     * 职责：
     * - 协调 Model、System、Entity 与 EUI View 的初始化、事件连接和生命周期。
     * - 使用 StateMachine<GameStateType> 统一驱动 READY / PLAYING / PAUSED / GAME_OVER 四大宏观状态。
     * - 驱动 ENTER_FRAME 主循环，并对帧间隔 dt 做上限钳位 (<= 0.05s)，防止切后台或卡顿时物理穿模。
     */
    var GameController = (function () {
        function GameController(scene) {
            this.lastTimeMs = 0;
            this.scene = scene;
            this.model = new kupa.GameModel();
            this.gameFsm = new kupa.StateMachine("READY");
            this.physics = new kupa.PhysicsSystem();
            this.buffSystem = new kupa.BuffSystem();
        }
        /** 装配场景各层对象、注册宏观状态机与全局事件，并进入首页待机状态 */
        GameController.prototype.init = function () {
            var _this = this;
            this.parallax = new kupa.ParallaxBackground();
            this.scene.bgLayer.addChild(this.parallax);
            this.generator = new kupa.LevelGenerator(this.scene.platformLayer, this.scene.entityLayer);
            this.player = new kupa.Player();
            this.scene.playerLayer.addChild(this.player);
            this.particles = new kupa.ParticleSystem(this.scene.fxLayer);
            this.cameraFx = new kupa.CameraEffectSystem(this.scene.worldLayer, this.scene.fxLayer);
            this.input = new kupa.InputSystem({
                onJumpPress: function () { return _this.handleJumpPress(); },
                onJumpRelease: function () { return _this.handleJumpRelease(); },
                onSlideChange: function (held) { return _this.handleSlideChange(held); },
                onPauseToggle: function () { return _this.handlePauseToggle(); },
                onConfirm: function () { return _this.handleConfirmKey(); }
            });
            this.input.bindTouchArea(this.scene);
            this.hudView = new kupa.HudView(function () { return _this.handleJumpPress(); }, function () { return _this.handleJumpRelease(); }, function (held) { return _this.handleSlideChange(held); }, function () { return _this.handlePauseToggle(); }, function () { return _this.handleToggleMute(); });
            this.scene.uiLayer.addChild(this.hudView);
            this.startView = new kupa.StartView(function () { return _this.startGame(); }, function () { return _this.handleToggleMute(); });
            this.scene.uiLayer.addChild(this.startView);
            this.pauseView = new kupa.PauseView(function () { return _this.resumeGame(); }, function () { return _this.startGame(); }, function () { return _this.goHome(); });
            this.scene.uiLayer.addChild(this.pauseView);
            this.gameOverView = new kupa.GameOverView(function () { return _this.startGame(); }, function () { return _this.goHome(); });
            this.scene.uiLayer.addChild(this.gameOverView);
            this.setupGameFsm();
            kupa.EventBus.instance.on(kupa.GameEvents.MISSILE_WARNING, this.onMissileWarning, this);
            kupa.EventBus.instance.on(kupa.GameEvents.SCREEN_SHAKE, this.onScreenShake, this);
            this.goHome();
            this.lastTimeMs = egret.getTimer();
            this.scene.addEventListener(egret.Event.ENTER_FRAME, this.onEnterFrame, this);
        };
        /** 注册宏观游戏状态机（READY / PLAYING / PAUSED / GAME_OVER） */
        GameController.prototype.setupGameFsm = function () {
            var _this = this;
            this.gameFsm.register("READY", {
                onEnter: function () {
                    _this.model.gameState = "READY";
                    _this.model.resetRun();
                    _this.player.resetPlayer();
                    _this.generator.reset(false);
                    _this.particles.clear();
                    _this.cameraFx.reset();
                    _this.startView.refresh();
                    _this.startView.visible = true;
                    _this.hudView.visible = false;
                    _this.pauseView.visible = false;
                    _this.gameOverView.visible = false;
                    kupa.EventBus.instance.emit(kupa.GameEvents.STATE_CHANGED, "READY");
                },
                onUpdate: function (dt) {
                    // 首页待机：角色沿跑道匀速奔跑预览
                    var idleDx = 180 * dt;
                    _this.parallax.update(dt, idleDx, 0, false);
                    _this.player.updateVisuals(dt);
                }
            });
            this.gameFsm.register("PLAYING", {
                onEnter: function (prev) {
                    _this.model.gameState = "PLAYING";
                    if (prev !== "PAUSED") {
                        kupa.AudioManager.instance.unlock();
                        _this.model.resetRun();
                        _this.player.resetPlayer();
                        _this.generator.reset(false);
                        _this.particles.clear();
                        _this.cameraFx.reset();
                        _this.hudView.update(0, _this.model);
                    }
                    _this.startView.visible = false;
                    _this.pauseView.visible = false;
                    _this.gameOverView.visible = false;
                    _this.hudView.visible = true;
                    _this.hudView.refreshMuteLabel();
                    _this.lastTimeMs = egret.getTimer();
                    kupa.EventBus.instance.emit(kupa.GameEvents.STATE_CHANGED, "PLAYING");
                },
                onUpdate: function (dt) {
                    _this.buffSystem.update(dt, _this.model, _this.generator, _this.particles, _this.player);
                    var scrollDx = _this.model.currentSpeed * dt;
                    _this.model.addDistance(scrollDx);
                    _this.parallax.update(dt, scrollDx, _this.model.distanceMeters, _this.model.isFever);
                    _this.generator.update(dt, scrollDx, _this.model, _this.player.x, _this.player.y);
                    _this.physics.update(dt, _this.player, _this.model, _this.generator, _this.particles, function () {
                        _this.triggerGameOver();
                    });
                    _this.player.updateVisuals(dt, _this.model.currentSpeed / kupa.GameConfig.BASE_SPEED);
                    _this.player.updateBuffVisuals(_this.model.shieldActive, _this.model.magnetTimer > 0, _this.model.dashTimer > 0 || _this.model.isFever, _this.model.invulnTimer > 0, dt);
                    _this.particles.update(dt);
                    _this.cameraFx.update(dt, _this.model.dashTimer > 0 || _this.model.isFever, _this.model.isFever);
                    _this.hudView.update(dt, _this.model);
                }
            });
            this.gameFsm.register("PAUSED", {
                onEnter: function () {
                    _this.model.gameState = "PAUSED";
                    _this.pauseView.visible = true;
                    _this.pauseView.playShowAnim();
                    kupa.EventBus.instance.emit(kupa.GameEvents.STATE_CHANGED, "PAUSED");
                }
            });
            this.gameFsm.register("GAME_OVER", {
                onEnter: function () {
                    _this.model.gameState = "GAME_OVER";
                    _this.model.commitRecord();
                    _this.gameOverView.showResult(_this.model);
                    _this.gameOverView.visible = true;
                    _this.hudView.visible = false;
                    kupa.EventBus.instance.emit(kupa.GameEvents.STATE_CHANGED, "GAME_OVER");
                },
                onUpdate: function (dt) {
                    _this.particles.update(dt);
                    _this.cameraFx.update(dt, false, false);
                }
            });
        };
        GameController.prototype.onMissileWarning = function (y) {
            this.hudView.showWarning(y);
        };
        GameController.prototype.onScreenShake = function (intensity) {
            this.cameraFx.triggerShake(intensity);
        };
        /** 返回主页待机界面 */
        GameController.prototype.goHome = function () {
            this.gameFsm.changeState("READY", true);
        };
        /** 开始或重新开始一局游戏 */
        GameController.prototype.startGame = function () {
            this.gameFsm.changeState("PLAYING", true);
        };
        /** 暂停当前游戏 */
        GameController.prototype.pauseGame = function () {
            if (this.gameFsm.currentState === "PLAYING") {
                this.gameFsm.changeState("PAUSED");
            }
        };
        /** 从暂停恢复游戏 */
        GameController.prototype.resumeGame = function () {
            if (this.gameFsm.currentState === "PAUSED") {
                this.gameFsm.changeState("PLAYING");
            }
        };
        /** 触发结算 */
        GameController.prototype.triggerGameOver = function () {
            if (this.gameFsm.currentState !== "GAME_OVER") {
                this.gameFsm.changeState("GAME_OVER");
            }
        };
        GameController.prototype.handleJumpPress = function () {
            kupa.AudioManager.instance.unlock();
            if (this.gameFsm.currentState === "PLAYING") {
                this.physics.requestJump(this.player);
            }
        };
        GameController.prototype.handleJumpRelease = function () {
            if (this.gameFsm.currentState === "PLAYING") {
                this.physics.releaseJump(this.player);
            }
        };
        GameController.prototype.handleSlideChange = function (held) {
            if (this.gameFsm.currentState === "PLAYING") {
                this.physics.setSlide(this.player, held);
            }
        };
        GameController.prototype.handlePauseToggle = function () {
            if (this.gameFsm.currentState === "PLAYING") {
                this.pauseGame();
            }
            else if (this.gameFsm.currentState === "PAUSED") {
                this.resumeGame();
            }
        };
        GameController.prototype.handleConfirmKey = function () {
            if (this.gameFsm.currentState === "READY" || this.gameFsm.currentState === "GAME_OVER") {
                this.startGame();
            }
            else if (this.gameFsm.currentState === "PAUSED") {
                this.resumeGame();
            }
        };
        GameController.prototype.handleToggleMute = function () {
            kupa.AudioManager.instance.toggleMute();
            this.hudView.refreshMuteLabel();
            this.startView.refresh();
        };
        /** Egret 每帧心跳回调 */
        GameController.prototype.onEnterFrame = function () {
            var now = egret.getTimer();
            var dt = (now - this.lastTimeMs) / 1000;
            this.lastTimeMs = now;
            if (dt > 0.05) {
                dt = 0.05;
            }
            if (dt <= 0) {
                return;
            }
            this.gameFsm.update(dt);
        };
        /** 舞台分辨率变化时同步重排视差背景与待机跑道 */
        GameController.prototype.relayout = function () {
            if (this.parallax)
                this.parallax.relayout();
            if (this.gameFsm.currentState === "READY") {
                this.player.resetPlayer();
                this.generator.reset(false);
            }
        };
        /** 销毁监听器释放资源 */
        GameController.prototype.dispose = function () {
            this.scene.removeEventListener(egret.Event.ENTER_FRAME, this.onEnterFrame, this);
            kupa.EventBus.instance.off(kupa.GameEvents.MISSILE_WARNING, this.onMissileWarning, this);
            kupa.EventBus.instance.off(kupa.GameEvents.SCREEN_SHAKE, this.onScreenShake, this);
            this.input.dispose();
        };
        return GameController;
    }());
    kupa.GameController = GameController;
    __reflect(GameController.prototype, "kupa.GameController");
})(kupa || (kupa = {}));
var kupa;
(function (kupa) {
    /**
     * 主游戏场景显示树根容器（Scene 层）
     *
     * 采用「游戏世界纯 Egret + UI 面板 EUI/EXML」混合分层架构：
     * - bgLayer：视差背景层
     * - worldLayer：物理世界层（挂接 cameraFx 屏幕震动偏移）
     *   - platformLayer：地面与悬浮平台
     *   - entityLayer：障碍物与收集物
     *   - playerLayer：主角龙骨容器
     * - fxLayer：全屏粒子、飘字与速度线层
     * - uiLayer：EUI 界面层（使用 touchThrough=true 实现空白区点击穿透至 InputSystem）
     */
    var GameScene = (function (_super) {
        __extends(GameScene, _super);
        function GameScene() {
            var _this = _super.call(this) || this;
            _this.bgLayer = new egret.DisplayObjectContainer();
            _this.worldLayer = new egret.DisplayObjectContainer();
            _this.platformLayer = new egret.DisplayObjectContainer();
            _this.entityLayer = new egret.DisplayObjectContainer();
            _this.playerLayer = new egret.DisplayObjectContainer();
            _this.fxLayer = new egret.DisplayObjectContainer();
            _this.uiLayer = new eui.Group();
            // 关键：必须设为 touchThrough = true（而非 touchEnabled = false），
            // 否则 eui.Group.$hitTest 会直接返回 null 导致子按钮无法接收点击。
            _this.uiLayer.touchThrough = true;
            _this.uiLayer.width = kupa.GameConfig.STAGE_WIDTH;
            _this.uiLayer.height = kupa.GameConfig.stageHeight;
            _this.addChild(_this.bgLayer);
            _this.addChild(_this.worldLayer);
            _this.worldLayer.addChild(_this.platformLayer);
            _this.worldLayer.addChild(_this.entityLayer);
            _this.worldLayer.addChild(_this.playerLayer);
            _this.addChild(_this.fxLayer);
            _this.addChild(_this.uiLayer);
            _this.controller = new kupa.GameController(_this);
            return _this;
        }
        /** 初始化游戏控制器 */
        GameScene.prototype.init = function () {
            this.controller.init();
        };
        /** 舞台尺寸变化时同步 uiLayer 尺寸（内部 EUI 组件通过相对约束自动重排）并通知控制器 */
        GameScene.prototype.relayout = function () {
            this.uiLayer.width = kupa.GameConfig.STAGE_WIDTH;
            this.uiLayer.height = kupa.GameConfig.stageHeight;
            this.controller.relayout();
        };
        return GameScene;
    }(egret.DisplayObjectContainer));
    kupa.GameScene = GameScene;
    __reflect(GameScene.prototype, "kupa.GameScene");
})(kupa || (kupa = {}));
var kupa;
(function (kupa) {
    /**
     * 增益与速度曲线系统（System 层）
     *
     * 职责：
     * - 维护连击窗口、无敌时间、磁铁、极速冲刺计时器。
     * - 能量满格时自动激活超级奖励 (Fever Mode) 并清屏障碍物；结束时给予短暂安全保护。
     * - 随奔跑时长平滑提升 baseSpeed 并叠加冲刺/Fever 倍率。
     */
    var BuffSystem = (function () {
        function BuffSystem() {
        }
        BuffSystem.prototype.update = function (dt, model, generator, particles, player) {
            var buffChanged = false;
            if (model.comboTimer > 0) {
                model.comboTimer -= dt;
                if (model.comboTimer <= 0) {
                    model.combo = 0;
                    model.comboTimer = 0;
                }
            }
            if (model.invulnTimer > 0) {
                model.invulnTimer = Math.max(0, model.invulnTimer - dt);
            }
            if (model.magnetTimer > 0) {
                model.magnetTimer = Math.max(0, model.magnetTimer - dt);
                buffChanged = true;
            }
            if (model.dashTimer > 0) {
                model.dashTimer = Math.max(0, model.dashTimer - dt);
                particles.emitDashTrail(player.x, player.y, 0xF97316);
                buffChanged = true;
            }
            // 触发超级奖励 (Fever Mode)
            if (!model.isFever && model.feverEnergy >= kupa.GameConfig.FEVER_MAX) {
                model.isFever = true;
                model.feverTimer = kupa.GameConfig.FEVER_DURATION;
                model.feverEnergy = kupa.GameConfig.FEVER_MAX;
                generator.clearObstaclesAhead();
                kupa.AudioManager.instance.play("fever");
                particles.emitBurst(player.x, player.y - 40, 0xFACC15, 22, 340);
                particles.emitFloatingText(player.x + 40, player.y - 95, "无双觉醒!", 0xFDE047);
                kupa.EventBus.instance.emit(kupa.GameEvents.FEVER_STARTED);
                kupa.EventBus.instance.emit(kupa.GameEvents.SCREEN_SHAKE, 10);
                buffChanged = true;
            }
            if (model.isFever) {
                model.feverTimer -= dt;
                model.feverEnergy = Math.max(0, (model.feverTimer / kupa.GameConfig.FEVER_DURATION) * kupa.GameConfig.FEVER_MAX);
                particles.emitDashTrail(player.x, player.y, 0xFACC15);
                if (model.feverTimer <= 0) {
                    model.isFever = false;
                    model.feverTimer = 0;
                    model.feverEnergy = 0;
                    model.invulnTimer = Math.max(model.invulnTimer, 1.4);
                    kupa.EventBus.instance.emit(kupa.GameEvents.FEVER_ENDED);
                    buffChanged = true;
                }
            }
            // 随奔跑时间平滑提升跑速
            model.elapsedTime += dt;
            model.baseSpeed = Math.min(kupa.GameConfig.MAX_SPEED, kupa.GameConfig.BASE_SPEED + model.elapsedTime * kupa.GameConfig.SPEED_RAMP_PER_SEC);
            var mult = 1.0;
            if (model.isFever) {
                mult = kupa.GameConfig.FEVER_SPEED_MULT;
            }
            else if (model.dashTimer > 0) {
                mult = kupa.GameConfig.DASH_SPEED_MULT;
            }
            model.currentSpeed = model.baseSpeed * mult;
            if (buffChanged) {
                kupa.EventBus.instance.emit(kupa.GameEvents.BUFF_UPDATED);
            }
        };
        return BuffSystem;
    }());
    kupa.BuffSystem = BuffSystem;
    __reflect(BuffSystem.prototype, "kupa.BuffSystem");
})(kupa || (kupa = {}));
var kupa;
(function (kupa) {
    /**
     * 镜头特效系统（System 层）
     * 负责受击/护盾破碎时的世界层屏幕震动，以及冲刺/Fever 期间的全屏速度线渲染。
     */
    var CameraEffectSystem = (function () {
        function CameraEffectSystem(worldLayer, fxLayer) {
            this.shakeIntensity = 0;
            this.speedLines = [];
            this.worldLayer = worldLayer;
            this.speedLineShape = new egret.Shape();
            fxLayer.addChild(this.speedLineShape);
            for (var i = 0; i < 16; i++) {
                this.speedLines.push({
                    x: Math.random() * kupa.GameConfig.STAGE_WIDTH,
                    y: 40 + Math.random() * (kupa.GameConfig.STAGE_HEIGHT - 80),
                    len: 70 + Math.random() * 140,
                    speed: 1400 + Math.random() * 800,
                    alpha: 0.25 + Math.random() * 0.45
                });
            }
        }
        /** 触发屏幕震动（取最大值叠加） */
        CameraEffectSystem.prototype.triggerShake = function (intensity) {
            this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
        };
        /** 更新震动衰减与速度线动画 */
        CameraEffectSystem.prototype.update = function (dt, showSpeedLines, isFever) {
            if (this.shakeIntensity > 0.1) {
                var ox = (Math.random() - 0.5) * 2 * this.shakeIntensity;
                var oy = (Math.random() - 0.5) * 2 * this.shakeIntensity;
                this.worldLayer.x = ox;
                this.worldLayer.y = oy;
                this.shakeIntensity *= Math.pow(0.05, dt);
            }
            else {
                this.shakeIntensity = 0;
                this.worldLayer.x = 0;
                this.worldLayer.y = 0;
            }
            var g = this.speedLineShape.graphics;
            g.clear();
            if (!showSpeedLines) {
                return;
            }
            var color = isFever ? 0xFDE047 : 0xFFFFFF;
            for (var i = 0; i < this.speedLines.length; i++) {
                var line = this.speedLines[i];
                line.x -= line.speed * dt;
                if (line.x + line.len < 0) {
                    line.x = kupa.GameConfig.STAGE_WIDTH + Math.random() * 200;
                    line.y = 40 + Math.random() * (kupa.GameConfig.STAGE_HEIGHT - 80);
                }
                g.beginFill(color, line.alpha);
                g.drawRoundRect(line.x, line.y, line.len, 3, 2);
                g.endFill();
            }
        };
        CameraEffectSystem.prototype.reset = function () {
            this.shakeIntensity = 0;
            this.worldLayer.x = 0;
            this.worldLayer.y = 0;
            this.speedLineShape.graphics.clear();
        };
        return CameraEffectSystem;
    }());
    kupa.CameraEffectSystem = CameraEffectSystem;
    __reflect(CameraEffectSystem.prototype, "kupa.CameraEffectSystem");
})(kupa || (kupa = {}));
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
    var InputSystem = (function () {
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
    __reflect(InputSystem.prototype, "kupa.InputSystem");
})(kupa || (kupa = {}));
var kupa;
(function (kupa) {
    /**
     * 无尽关卡生成器（System 层）
     *
     * 职责：
     * - 维护前沿生成游标 frontierX，始终保证屏幕右侧外预生成足够长的跑道（STAGE_WIDTH + 340）。
     * - 驱动所有平台、障碍物、收集物向左平移，并在移出屏幕左侧 (-320) 后回收到各自 ObjectPool。
     * - 记录 lastChunkType，避免连续两次生成完全相同的关卡块，提升跑酷节奏多样性。
     */
    var LevelGenerator = (function () {
        function LevelGenerator(platformLayer, entityLayer) {
            this.frontierX = 0;
            this.lastChunkType = null;
            this.platformLayer = platformLayer;
            this.entityLayer = entityLayer;
            this.platformPool = new kupa.ObjectPool(function () { return new kupa.PlatformEntity(); }, 16);
            this.obstaclePool = new kupa.ObjectPool(function () { return new kupa.ObstacleEntity(); }, 12);
            this.collectiblePool = new kupa.ObjectPool(function () { return new kupa.CollectibleEntity(); }, 40);
        }
        /** 清空当前跑道并生成开局安全关卡块 */
        LevelGenerator.prototype.reset = function (isFever) {
            if (isFever === void 0) { isFever = false; }
            this.platformPool.releaseAll(function (p) { if (p.parent)
                p.parent.removeChild(p); });
            this.obstaclePool.releaseAll(function (o) { if (o.parent)
                o.parent.removeChild(o); });
            this.collectiblePool.releaseAll(function (c) { if (c.parent)
                c.parent.removeChild(c); });
            this.frontierX = 0;
            this.lastChunkType = null;
            this.spawnChunk(kupa.LevelData.SAFE_START_CHUNK, isFever);
            this.fillAhead(0, isFever);
        };
        /** 每帧推进世界滚动、回收离屏实体并补充前方关卡块 */
        LevelGenerator.prototype.update = function (dt, scrollDx, model, playerX, playerY) {
            this.frontierX -= scrollDx;
            var platforms = this.platformPool.getActive();
            for (var i = platforms.length - 1; i >= 0; i--) {
                var p = platforms[i];
                p.x -= scrollDx;
                p.updateSpring(dt);
                if (p.x + p.entityWidth < -320) {
                    if (p.parent)
                        p.parent.removeChild(p);
                    this.platformPool.release(p);
                }
            }
            var obstacles = this.obstaclePool.getActive();
            for (var i = obstacles.length - 1; i >= 0; i--) {
                var o = obstacles[i];
                o.updateObstacle(dt, scrollDx);
                if (o.x < -320 || o.y > kupa.GameConfig.STAGE_HEIGHT + 240) {
                    if (o.parent)
                        o.parent.removeChild(o);
                    this.obstaclePool.release(o);
                }
            }
            var magnetOn = model.magnetTimer > 0 || model.isFever;
            var collectibles = this.collectiblePool.getActive();
            for (var i = collectibles.length - 1; i >= 0; i--) {
                var c = collectibles[i];
                c.updateCollectible(dt, scrollDx, magnetOn, playerX, playerY - 40);
                if (c.collected || c.x < -320) {
                    if (c.parent)
                        c.parent.removeChild(c);
                    this.collectiblePool.release(c);
                }
            }
            this.fillAhead(model.distanceMeters, model.isFever);
        };
        /** 击飞前方所有障碍物（用于触发极速冲刺或 Fever 模式的清屏爽感） */
        LevelGenerator.prototype.clearObstaclesAhead = function () {
            var obstacles = this.obstaclePool.getActive();
            for (var i = 0; i < obstacles.length; i++) {
                var o = obstacles[i];
                if (!o.knockedOut && o.x > kupa.GameConfig.PLAYER_X - 60) {
                    o.knockAway();
                }
            }
        };
        /** 按距离难度分级填满屏幕前方跑道 */
        LevelGenerator.prototype.fillAhead = function (distanceMeters, isFever) {
            var difficulty = distanceMeters > 800 ? 2 : (distanceMeters > 300 ? 1 : 0);
            while (this.frontierX < kupa.GameConfig.STAGE_WIDTH + 340) {
                var blueprint = isFever
                    ? kupa.LevelData.FEVER_CHUNK
                    : kupa.LevelData.pickChunk(difficulty, this.lastChunkType);
                this.spawnChunk(blueprint, isFever);
            }
        };
        /** 根据蓝图在 frontierX 处实例化平台、障碍物与收集物 */
        LevelGenerator.prototype.spawnChunk = function (blueprint, isFever) {
            var baseX = this.frontierX;
            var gy = kupa.GameConfig.groundY;
            for (var i = 0; i < blueprint.platforms.length; i++) {
                var pd = blueprint.platforms[i];
                var p = this.platformPool.acquire();
                p.setup(baseX + pd.x, gy + pd.offsetY, pd.width, pd.kind, isFever);
                this.platformLayer.addChild(p);
            }
            for (var i = 0; i < blueprint.obstacles.length; i++) {
                var od = blueprint.obstacles[i];
                var o = this.obstaclePool.acquire();
                o.setup(baseX + od.x, gy + od.offsetY, od.kind, od.patrolRange || 50);
                this.entityLayer.addChild(o);
            }
            for (var i = 0; i < blueprint.collectibles.length; i++) {
                var cd = blueprint.collectibles[i];
                var c = this.collectiblePool.acquire();
                c.setup(baseX + cd.x, gy + cd.offsetY, cd.kind);
                this.entityLayer.addChild(c);
            }
            this.lastChunkType = blueprint.type;
            this.frontierX += blueprint.width;
        };
        return LevelGenerator;
    }());
    kupa.LevelGenerator = LevelGenerator;
    __reflect(LevelGenerator.prototype, "kupa.LevelGenerator");
})(kupa || (kupa = {}));
var kupa;
(function (kupa) {
    /**
     * 物理与碰撞判定系统（System 层）
     *
     * 核心机制：
     * 1. 可变跳跃高度：长按上升阶段重力乘以 JUMP_HOLD_GRAVITY_MULT (0.40)，提前松手截断垂直速度，实现单击低跳 / 长按高跳。
     * 2. 手感补偿：Coyote Time（离地 85ms 内仍可一段跳）+ Jump Buffer（落地前 110ms 提前按键自动连跳）。
     * 3. 单向平台着陆：利用 prevY <= platTop + 16 防止高速下落穿模，同时允许从平台下方穿透跃上。
     * 4. 碰撞仲裁优先级：冲刺/Fever 无敌撞飞 -> 踩踏小怪兽反弹 -> 护盾抵挡 -> 死亡结算。
     */
    var PhysicsSystem = (function () {
        function PhysicsSystem() {
            // 复用两个 Rectangle 实例执行 AABB 碰撞，零每帧对象分配
            this.playerRect = new egret.Rectangle();
            this.otherRect = new egret.Rectangle();
        }
        /** 请求起跳（写入跳跃缓冲并尝试立即执行） */
        PhysicsSystem.prototype.requestJump = function (player) {
            if (player.fsm.currentState === "DEAD") {
                return;
            }
            player.jumpHeld = true;
            player.jumpBufferTimer = kupa.GameConfig.JUMP_BUFFER_TIME;
            this.tryExecuteJump(player);
        };
        /** 松开跳跃键/右半屏：停止长按减重力并截断多余向上速度 */
        PhysicsSystem.prototype.releaseJump = function (player) {
            player.jumpHeld = false;
            player.jumpHoldTimer = 0;
            var cutVel = player.jumpCount >= 2
                ? kupa.GameConfig.DOUBLE_JUMP_RELEASE_CUT_VELOCITY
                : kupa.GameConfig.JUMP_RELEASE_CUT_VELOCITY;
            if (player.vy < cutVel) {
                player.vy = cutVel;
            }
        };
        /** 设置滑铲/速降状态 */
        PhysicsSystem.prototype.setSlide = function (player, held) {
            player.slideHeld = held;
            if (player.fsm.currentState === "DEAD" || player.fsm.currentState === "DASH") {
                return;
            }
            if (held) {
                if (player.grounded) {
                    player.slideTimer = kupa.GameConfig.MIN_SLIDE_DURATION;
                    if (player.fsm.currentState !== "SLIDE") {
                        player.fsm.changeState("SLIDE");
                        kupa.AudioManager.instance.play("slide");
                    }
                }
                else if (player.vy < kupa.GameConfig.FAST_FALL_VELOCITY) {
                    // 空中按滑铲立即触发快速下坠
                    player.vy = kupa.GameConfig.FAST_FALL_VELOCITY;
                }
            }
            else if (player.grounded && player.fsm.currentState === "SLIDE" && player.slideTimer <= 0) {
                player.fsm.changeState("RUN");
            }
        };
        /** 根据接地/土狼时间/二段跳条件执行跳跃 */
        PhysicsSystem.prototype.tryExecuteJump = function (player) {
            if (player.jumpBufferTimer <= 0) {
                return;
            }
            if (player.grounded || player.coyoteTimer > 0) {
                player.vy = kupa.GameConfig.JUMP_VELOCITY;
                player.grounded = false;
                player.coyoteTimer = 0;
                player.jumpBufferTimer = 0;
                player.slideTimer = 0;
                player.jumpCount = 1;
                player.jumpHoldTimer = player.jumpHeld ? kupa.GameConfig.MAX_JUMP_HOLD_TIME : 0;
                player.triggerJumpStretch();
                player.fsm.changeState(player.fsm.currentState === "DASH" ? "DASH" : "JUMP", true);
                kupa.AudioManager.instance.play("jump");
                return;
            }
            if (player.jumpCount < 2) {
                player.vy = kupa.GameConfig.DOUBLE_JUMP_VELOCITY;
                player.jumpBufferTimer = 0;
                player.slideTimer = 0;
                player.jumpCount = 2;
                player.jumpHoldTimer = player.jumpHeld ? kupa.GameConfig.MAX_JUMP_HOLD_TIME : 0;
                player.triggerJumpStretch();
                player.fsm.changeState(player.fsm.currentState === "DASH" ? "DASH" : "DOUBLE_JUMP", true);
                kupa.AudioManager.instance.play("doubleJump");
            }
        };
        /** 每帧物理步进：重力积分、平台着陆、深渊救援、收集与障碍碰撞 */
        PhysicsSystem.prototype.update = function (dt, player, model, generator, particles, onGameOver) {
            if (player.fsm.currentState === "DEAD") {
                return;
            }
            if (player.coyoteTimer > 0) {
                player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
            }
            if (player.jumpBufferTimer > 0) {
                player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
            }
            if (player.slideTimer > 0) {
                player.slideTimer = Math.max(0, player.slideTimer - dt);
            }
            player.prevY = player.y;
            var isDashing = model.dashTimer > 0 || model.isFever;
            if (isDashing && player.fsm.currentState !== "DASH") {
                player.fsm.changeState("DASH");
            }
            else if (!isDashing && player.fsm.currentState === "DASH") {
                player.fsm.changeState(player.grounded ? "RUN" : "FALL");
            }
            // 重力积分（长按上升阶段减重力实现可变跳跃高度）
            var gravity = kupa.GameConfig.GRAVITY;
            if (player.jumpHeld && player.jumpHoldTimer > 0 && player.vy < 0) {
                player.jumpHoldTimer = Math.max(0, player.jumpHoldTimer - dt);
                gravity *= kupa.GameConfig.JUMP_HOLD_GRAVITY_MULT;
            }
            player.vy += gravity * dt;
            if (player.vy > 1350) {
                player.vy = 1350;
            }
            player.y += player.vy * dt;
            // 单向平台着陆与弹簧跳板检测
            var landedPlatform = null;
            var platforms = generator.platformPool.getActive();
            var pLeft = player.x - 18;
            var pRight = player.x + 18;
            if (player.vy >= 0) {
                for (var i = 0; i < platforms.length; i++) {
                    var plat = platforms[i];
                    if (pRight < plat.x || pLeft > plat.x + plat.entityWidth) {
                        continue;
                    }
                    var platTop = plat.kind === "SPRING" ? plat.y - 18 : plat.y;
                    if (player.prevY <= platTop + 16 && player.y >= platTop) {
                        if (plat.kind === "SPRING") {
                            plat.triggerSpring();
                            player.y = platTop;
                            player.vy = kupa.GameConfig.SPRING_VELOCITY;
                            player.grounded = false;
                            player.jumpCount = 1;
                            player.triggerJumpStretch();
                            player.fsm.changeState(isDashing ? "DASH" : "JUMP", true);
                            particles.emitBurst(player.x, platTop, 0xFACC15, 10, 240);
                            kupa.AudioManager.instance.play("spring");
                            landedPlatform = null;
                            break;
                        }
                        if (!landedPlatform || platTop < landedPlatform.y) {
                            landedPlatform = plat;
                        }
                    }
                }
            }
            var wasGrounded = player.grounded;
            if (landedPlatform) {
                player.y = landedPlatform.y;
                player.vy = 0;
                player.grounded = true;
                player.jumpCount = 0;
                player.coyoteTimer = kupa.GameConfig.COYOTE_TIME;
                if (!wasGrounded) {
                    player.triggerLandSquash();
                    particles.emitDust(player.x, player.y);
                }
                if (player.jumpBufferTimer > 0) {
                    this.tryExecuteJump(player);
                }
                else if (!isDashing) {
                    if (player.slideHeld || player.slideTimer > 0) {
                        if (player.fsm.currentState !== "SLIDE") {
                            player.fsm.changeState("SLIDE");
                        }
                    }
                    else if (player.fsm.currentState !== "RUN") {
                        player.fsm.changeState("RUN");
                    }
                }
            }
            else {
                if (wasGrounded) {
                    player.grounded = false;
                    player.coyoteTimer = kupa.GameConfig.COYOTE_TIME;
                }
                if (!isDashing && player.vy > 80 && player.fsm.currentState !== "DOUBLE_JUMP") {
                    if (player.fsm.currentState !== "FALL") {
                        player.fsm.changeState("FALL");
                    }
                }
            }
            // 掉落深渊检测（冲刺/Fever 自动拉起，护盾可触发一次深渊救援）
            if (player.y > kupa.GameConfig.STAGE_HEIGHT + 110) {
                if (isDashing) {
                    player.y = kupa.GameConfig.groundY - 120;
                    player.vy = -520;
                }
                else if (model.shieldActive) {
                    model.shieldActive = false;
                    model.invulnTimer = kupa.GameConfig.SHIELD_INVULN_DURATION;
                    player.y = kupa.GameConfig.groundY - 40;
                    player.vy = -960;
                    player.jumpCount = 1;
                    kupa.AudioManager.instance.play("shieldBreak");
                    particles.emitBurst(player.x, player.y, 0x38BDF8, 14, 280);
                    particles.emitFloatingText(player.x, player.y - 60, "护盾救援!", 0x38BDF8);
                    kupa.EventBus.instance.emit(kupa.GameEvents.SCREEN_SHAKE, 10);
                    kupa.EventBus.instance.emit(kupa.GameEvents.BUFF_UPDATED);
                }
                else {
                    player.fsm.changeState("DEAD");
                    kupa.AudioManager.instance.play("hit");
                    onGameOver();
                    return;
                }
            }
            // 收集金币与道具
            player.getHitbox(this.playerRect);
            var collectibles = generator.collectiblePool.getActive();
            for (var i = 0; i < collectibles.length; i++) {
                var c = collectibles[i];
                if (c.collected) {
                    continue;
                }
                c.getHitbox(this.otherRect);
                if (this.playerRect.intersects(this.otherRect)) {
                    c.collected = true;
                    this.handleCollect(c, model, generator, particles);
                }
            }
            // 障碍物碰撞仲裁
            var obstacles = generator.obstaclePool.getActive();
            for (var i = 0; i < obstacles.length; i++) {
                var o = obstacles[i];
                if (o.knockedOut) {
                    continue;
                }
                o.getHitbox(this.otherRect);
                if (!this.playerRect.intersects(this.otherRect)) {
                    continue;
                }
                // 1. 极速冲刺或超级奖励模式：直接撞飞障碍物
                if (isDashing) {
                    o.knockAway();
                    model.addBonusScore(100);
                    particles.emitBurst(o.x, o.y - 20, 0xF97316, 12, 300);
                    particles.emitFloatingText(o.x, o.y - 50, "+100", 0xFDBA74);
                    kupa.AudioManager.instance.play("stomp");
                    kupa.EventBus.instance.emit(kupa.GameEvents.SCREEN_SHAKE, 6);
                    continue;
                }
                // 2. 踩踏小怪兽判定：下落状态且上一帧脚底位于怪兽顶部上方
                if (o.kind === "MONSTER" && player.vy > 0 && player.prevY <= this.otherRect.y + 24) {
                    o.knockAway();
                    player.vy = kupa.GameConfig.STOMP_BOUNCE_VELOCITY;
                    player.jumpCount = 1;
                    model.addBonusScore(150);
                    model.addFever(8);
                    particles.emitBurst(o.x, o.y - 20, 0xC084FC, 12, 260);
                    particles.emitFloatingText(o.x, o.y - 55, "讨伐 +150!", 0xFDE047);
                    kupa.AudioManager.instance.play("stomp");
                    continue;
                }
                // 3. 无敌闪烁中忽略伤害
                if (model.invulnTimer > 0) {
                    continue;
                }
                // 4. 护盾抵挡一次伤害
                if (model.shieldActive) {
                    model.shieldActive = false;
                    model.invulnTimer = kupa.GameConfig.SHIELD_INVULN_DURATION;
                    o.knockAway();
                    kupa.AudioManager.instance.play("shieldBreak");
                    particles.emitBurst(player.x, player.y - 40, 0x38BDF8, 16, 300);
                    particles.emitFloatingText(player.x, player.y - 80, "护盾抵挡!", 0x38BDF8);
                    kupa.EventBus.instance.emit(kupa.GameEvents.SCREEN_SHAKE, 12);
                    kupa.EventBus.instance.emit(kupa.GameEvents.BUFF_UPDATED);
                    continue;
                }
                // 5. 触发死亡
                player.fsm.changeState("DEAD");
                particles.emitBurst(player.x, player.y - 40, 0xEF4444, 18, 320);
                kupa.AudioManager.instance.play("hit");
                kupa.EventBus.instance.emit(kupa.GameEvents.SCREEN_SHAKE, 16);
                onGameOver();
                return;
            }
        };
        /** 处理收集金币/星星/道具的数值与特效反馈 */
        PhysicsSystem.prototype.handleCollect = function (c, model, generator, particles) {
            if (c.kind === "COIN") {
                var pts = model.addCoin(10, false);
                particles.emitBurst(c.x, c.y, 0xFDE047, 6, 150);
                kupa.AudioManager.instance.play("coin");
                if (model.combo > 0 && model.combo % 10 === 0) {
                    particles.emitFloatingText(c.x, c.y - 20, model.combo + " 连击!", 0xFDE047);
                }
                else if (pts > 10) {
                    particles.emitFloatingText(c.x, c.y - 12, "+" + pts, 0xFEF08A);
                }
            }
            else if (c.kind === "STAR") {
                var pts = model.addCoin(30, true);
                particles.emitBurst(c.x, c.y, 0x38BDF8, 9, 200);
                particles.emitFloatingText(c.x, c.y - 18, "+" + pts, 0x38BDF8);
                kupa.AudioManager.instance.play("star");
            }
            else if (c.kind === "MAGNET") {
                model.magnetTimer = kupa.GameConfig.MAGNET_DURATION;
                particles.emitBurst(c.x, c.y, 0xEF4444, 12, 220);
                particles.emitFloatingText(c.x, c.y - 24, "聚宝吸金!", 0xFCA5A5);
                kupa.AudioManager.instance.play("powerup");
                kupa.EventBus.instance.emit(kupa.GameEvents.BUFF_UPDATED);
            }
            else if (c.kind === "SHIELD") {
                model.shieldActive = true;
                particles.emitBurst(c.x, c.y, 0xFACC15, 12, 220);
                particles.emitFloatingText(c.x, c.y - 24, "八卦金盾!", 0xFDE047);
                kupa.AudioManager.instance.play("powerup");
                kupa.EventBus.instance.emit(kupa.GameEvents.BUFF_UPDATED);
            }
            else if (c.kind === "DASH") {
                model.dashTimer = kupa.GameConfig.DASH_DURATION;
                generator.clearObstaclesAhead();
                particles.emitBurst(c.x, c.y, 0xF97316, 14, 260);
                particles.emitFloatingText(c.x, c.y - 24, "神行千里!", 0xFDBA74);
                kupa.AudioManager.instance.play("powerup");
                kupa.EventBus.instance.emit(kupa.GameEvents.BUFF_UPDATED);
            }
        };
        return PhysicsSystem;
    }());
    kupa.PhysicsSystem = PhysicsSystem;
    __reflect(PhysicsSystem.prototype, "kupa.PhysicsSystem");
})(kupa || (kupa = {}));
var kupa;
(function (kupa) {
    /**
     * 结算弹窗界面（View 层，EUI + EXML 皮肤）
     * 对应皮肤：resource/eui_skins/GameOverViewSkin.exml
     * 包含 pendingModel 缓冲机制：若在 childrenCreated 完成前调用 showResult，会在皮肤就绪后自动补刷。
     */
    var GameOverView = (function (_super) {
        __extends(GameOverView, _super);
        function GameOverView(onRestart, onHome) {
            var _this = _super.call(this) || this;
            _this.isReady = false;
            _this.pendingModel = null;
            _this.onRestartCb = onRestart;
            _this.onHomeCb = onHome;
            _this.percentWidth = 100;
            _this.percentHeight = 100;
            _this.skinName = "resource/eui_skins/GameOverViewSkin.exml";
            return _this;
        }
        GameOverView.prototype.childrenCreated = function () {
            var _this = this;
            _super.prototype.childrenCreated.call(this);
            this.isReady = true;
            this.restartBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, function () {
                kupa.AudioManager.instance.play("button");
                _this.onRestartCb();
            }, this);
            this.homeBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, function () {
                kupa.AudioManager.instance.play("button");
                _this.onHomeCb();
            }, this);
            if (this.pendingModel) {
                this.showResult(this.pendingModel);
                this.pendingModel = null;
            }
        };
        /** 填充本局结算数据并播放弹窗入场动画 */
        GameOverView.prototype.showResult = function (model) {
            if (!this.isReady) {
                this.pendingModel = model;
                return;
            }
            var save = kupa.StorageService.load();
            this.newRecordGroup.visible = model.isNewRecord;
            this.scoreValLabel.text = String(Math.floor(model.score));
            this.distValLabel.text = model.distanceMeters + " m";
            this.coinValLabel.text = String(model.runCoins);
            this.bestValLabel.text = String(save.bestScore);
            this.panelGroup.scaleX = 0.85;
            this.panelGroup.scaleY = 0.85;
            this.panelGroup.alpha = 0;
            egret.Tween.get(this.panelGroup)
                .to({ scaleX: 1, scaleY: 1, alpha: 1 }, 220, egret.Ease.backOut);
        };
        return GameOverView;
    }(eui.Component));
    kupa.GameOverView = GameOverView;
    __reflect(GameOverView.prototype, "kupa.GameOverView");
})(kupa || (kupa = {}));
var kupa;
(function (kupa) {
    /**
     * 局内实时 HUD 界面（View 层，EUI + EXML 皮肤）
     *
     * 对应皮肤：resource/eui_skins/HudViewSkin.exml
     * 设计要点：
     * - 自身 touchEnabled = false，且底部按钮组设置 touchThrough = true，
     *   确保玩家点击屏幕左/右空白区域时事件能顺利透传给 GameScene 上的 InputSystem。
     * - 所有功能按钮（音效、暂停、滑铲、跳跃）均在 TOUCH_BEGIN 阻止冒泡，防止误触分屏逻辑。
     */
    var HudView = (function (_super) {
        __extends(HudView, _super);
        function HudView(onJump, onJumpRelease, onSlide, onPause, onMute) {
            var _this = _super.call(this) || this;
            _this.warningTimer = 0;
            _this.lastFeverState = false;
            _this.isReady = false;
            _this.onJumpCb = onJump;
            _this.onJumpReleaseCb = onJumpRelease;
            _this.onSlideCb = onSlide;
            _this.onPauseCb = onPause;
            _this.onMuteCb = onMute;
            _this.touchEnabled = false;
            _this.percentWidth = 100;
            _this.percentHeight = 100;
            _this.skinName = "resource/eui_skins/HudViewSkin.exml";
            return _this;
        }
        HudView.prototype.childrenCreated = function () {
            var _this = this;
            _super.prototype.childrenCreated.call(this);
            this.isReady = true;
            // 确保在晴朗珍珠白胶囊底上始终保持高对比度深棕/青玉文字
            this.scoreLabel.textColor = 0x4A2B13;
            this.distLabel.textColor = 0x0E7490;
            this.coinLabel.textColor = 0xB45309;
            this.feverLabel.textColor = 0x4A2B13;
            this.feverLabel.stroke = 2;
            this.feverLabel.strokeColor = 0xFFFDF5;
            this.pauseBtn.icon = "ui_icon_pause_png";
            this.refreshMuteLabel();
            this.muteBtn.addEventListener(egret.TouchEvent.TOUCH_BEGIN, function (e) {
                e.stopPropagation();
            }, this);
            this.muteBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, function (e) {
                e.stopPropagation();
                _this.onMuteCb();
            }, this);
            this.pauseBtn.addEventListener(egret.TouchEvent.TOUCH_BEGIN, function (e) {
                e.stopPropagation();
            }, this);
            this.pauseBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, function (e) {
                e.stopPropagation();
                _this.onPauseCb();
            }, this);
            // 左下「滑铲」按钮（含 TOUCH_CANCEL 防止系统打断导致卡住滑铲状态）
            this.slideBtn.addEventListener(egret.TouchEvent.TOUCH_BEGIN, function (e) {
                e.stopPropagation();
                _this.onSlideCb(true);
            }, this);
            this.slideBtn.addEventListener(egret.TouchEvent.TOUCH_END, function (e) {
                e.stopPropagation();
                _this.onSlideCb(false);
            }, this);
            this.slideBtn.addEventListener(egret.TouchEvent.TOUCH_RELEASE_OUTSIDE, function (e) {
                e.stopPropagation();
                _this.onSlideCb(false);
            }, this);
            this.slideBtn.addEventListener(egret.TouchEvent.TOUCH_CANCEL, function (e) {
                e.stopPropagation();
                _this.onSlideCb(false);
            }, this);
            // 右下「跳跃」按钮（支持短按低跳 / 长按高跳）
            this.jumpBtn.addEventListener(egret.TouchEvent.TOUCH_BEGIN, function (e) {
                e.stopPropagation();
                _this.onJumpCb();
            }, this);
            this.jumpBtn.addEventListener(egret.TouchEvent.TOUCH_END, function (e) {
                e.stopPropagation();
                _this.onJumpReleaseCb();
            }, this);
            this.jumpBtn.addEventListener(egret.TouchEvent.TOUCH_RELEASE_OUTSIDE, function (e) {
                e.stopPropagation();
                _this.onJumpReleaseCb();
            }, this);
            this.jumpBtn.addEventListener(egret.TouchEvent.TOUCH_CANCEL, function (e) {
                e.stopPropagation();
                _this.onJumpReleaseCb();
            }, this);
        };
        /** 显示右侧导弹来袭预警标志（约 1.1 秒闪烁） */
        HudView.prototype.showWarning = function (y) {
            if (!this.isReady) {
                return;
            }
            this.warningBadge.top = Math.max(220, Math.min(kupa.GameConfig.groundY - 60, y - 34));
            this.warningBadge.visible = true;
            this.warningTimer = 1.1;
        };
        /** 刷新静音按钮图标 */
        HudView.prototype.refreshMuteLabel = function () {
            if (!this.isReady) {
                return;
            }
            this.muteBtn.icon = kupa.AudioManager.instance.muted ? "ui_icon_sound_off_png" : "ui_icon_sound_on_png";
        };
        /** 同步刷新分数、距离、金币、连击、Fever 进度条与道具 Buff 倒计时 */
        HudView.prototype.update = function (dt, model) {
            if (!this.isReady) {
                return;
            }
            this.scoreLabel.text = String(Math.floor(model.score));
            this.distLabel.text = model.distanceMeters + " m";
            this.coinLabel.text = String(model.runCoins);
            this.comboLabel.text = model.combo >= 3 ? model.combo + " 连击!" : "";
            var pct = Math.max(0, Math.min(1, model.feverEnergy / kupa.GameConfig.FEVER_MAX));
            var maxBarW = Math.max(0, kupa.GameConfig.STAGE_WIDTH - 48 - 26);
            this.feverFillImg.width = pct > 0.01 ? Math.max(26, maxBarW * pct) : 0;
            if (model.isFever !== this.lastFeverState) {
                this.lastFeverState = model.isFever;
                this.feverFillImg.source = model.isFever ? "ui_bar_fill_gold_png" : "ui_bar_fill_pink_png";
            }
            this.feverLabel.text = model.isFever ? "无双觉醒! " + model.feverTimer.toFixed(1) + "s" : "无双觉醒";
            var buffs = [];
            if (model.shieldActive)
                buffs.push("八卦金盾");
            if (model.magnetTimer > 0)
                buffs.push("聚宝令 " + model.magnetTimer.toFixed(1) + "s");
            if (model.dashTimer > 0)
                buffs.push("神行 " + model.dashTimer.toFixed(1) + "s");
            this.buffLabel.text = buffs.join("  |  ");
            if (this.warningTimer > 0) {
                this.warningTimer -= dt;
                this.warningBadge.visible = Math.sin(this.warningTimer * 28) > 0;
                if (this.warningTimer <= 0) {
                    this.warningBadge.visible = false;
                }
            }
        };
        return HudView;
    }(eui.Component));
    kupa.HudView = HudView;
    __reflect(HudView.prototype, "kupa.HudView");
})(kupa || (kupa = {}));
var kupa;
(function (kupa) {
    /**
     * 多层视差滚动背景（View 层，Q版三国国风原画 + 平滑昼夜渐变 + 断崖云海刀戟阵）
     *
     * 图层结构：
     * 1. skyCurrent / skyNext + transitionVeil：全幅国风原画双缓冲平滑淡入淡出（消除昼夜与无双切换闪变）。
     * 2. abyssShape：跑道下方羽化水墨雾霭渐变。
     * 3. cloudLayers / farHillLayers / midCityLayers：天空祥云、远雾、花瓣视差层。
     * 4. chasmCloudLayers / chasmBladeLayers / chasmMistLayers：断崖深渊三层视差（祥云雾海 -> 古戟刀叉剑阵 -> 前景浮雾），
     *    在有城墙跑道处被 platformLayer 自然遮挡，仅在断崖缺口处露出层次丰富的云海刀阵。
     */
    var ParallaxBackground = (function (_super) {
        __extends(ParallaxBackground, _super);
        function ParallaxBackground() {
            var _this = _super.call(this) || this;
            _this.cloudLayers = [];
            _this.farHillLayers = [];
            _this.midCityLayers = [];
            _this.chasmCloudLayers = [];
            _this.chasmBladeLayers = [];
            _this.chasmMistLayers = [];
            _this.currentSkyKey = "bg_sky_day_png";
            _this.targetSkyKey = "bg_sky_day_png";
            _this.fadeElapsed = 0;
            _this.fadeDuration = 1.5;
            _this.isFading = false;
            _this.lastFever = false;
            _this.chasmPhase = 0;
            _this.skyCurrent = new egret.Bitmap(RES.getRes("bg_sky_day_png"));
            _this.addChild(_this.skyCurrent);
            _this.skyNext = new egret.Bitmap(RES.getRes("bg_sky_day_png"));
            _this.skyNext.alpha = 0;
            _this.skyNext.visible = false;
            _this.addChild(_this.skyNext);
            _this.transitionVeil = new egret.Shape();
            _this.transitionVeil.alpha = 0;
            _this.transitionVeil.visible = false;
            _this.addChild(_this.transitionVeil);
            _this.abyssShape = new egret.Shape();
            _this.addChild(_this.abyssShape);
            for (var i = 0; i < 2; i++) {
                var c = new egret.Bitmap(RES.getRes("bg_clouds_png"));
                c.x = i * kupa.GameConfig.STAGE_WIDTH;
                c.y = 170;
                c.alpha = 0.22;
                _this.cloudLayers.push(c);
                _this.addChild(c);
            }
            for (var i = 0; i < 2; i++) {
                var h = new egret.Bitmap(RES.getRes("bg_far_hills_png"));
                h.x = i * kupa.GameConfig.STAGE_WIDTH;
                h.alpha = 0.14;
                _this.farHillLayers.push(h);
                _this.addChild(h);
            }
            for (var i = 0; i < 2; i++) {
                var m = new egret.Bitmap(RES.getRes("bg_mid_city_png"));
                m.x = i * kupa.GameConfig.STAGE_WIDTH;
                m.alpha = 0.42;
                _this.midCityLayers.push(m);
                _this.addChild(m);
            }
            // 断崖深渊三层视差装饰：远层祥云雾海 -> 中层古戟刀叉阵 -> 前景漂浮轻雾
            for (var i = 0; i < 2; i++) {
                var cc = new egret.Bitmap(RES.getRes("bg_chasm_clouds_png"));
                cc.x = i * kupa.GameConfig.STAGE_WIDTH;
                _this.chasmCloudLayers.push(cc);
                _this.addChild(cc);
            }
            for (var i = 0; i < 2; i++) {
                var cb = new egret.Bitmap(RES.getRes("bg_chasm_blades_png"));
                cb.x = i * kupa.GameConfig.STAGE_WIDTH;
                _this.chasmBladeLayers.push(cb);
                _this.addChild(cb);
            }
            for (var i = 0; i < 2; i++) {
                var cm = new egret.Bitmap(RES.getRes("bg_chasm_mist_front_png"));
                cm.x = i * kupa.GameConfig.STAGE_WIDTH;
                _this.chasmMistLayers.push(cm);
                _this.addChild(cm);
            }
            _this.relayout();
            return _this;
        }
        /** 根据动态舞台高度同步双原画位置、深渊水墨渐变与断崖云海刀阵坐标 */
        ParallaxBackground.prototype.relayout = function () {
            var w = kupa.GameConfig.STAGE_WIDTH;
            var h = kupa.GameConfig.stageHeight;
            var gy = kupa.GameConfig.groundY;
            // 1. 原画尺寸 720x1560 铺满整个竖屏视口
            var skyH = Math.max(h, 1560);
            var skyY = h - skyH;
            this.skyCurrent.width = w;
            this.skyCurrent.height = skyH;
            this.skyCurrent.y = skyY;
            this.skyNext.width = w;
            this.skyNext.height = skyH;
            this.skyNext.y = skyY;
            // 2. 跑道下方羽化水墨雾霭渐变
            var ag = this.abyssShape.graphics;
            ag.clear();
            var gradTop = gy - 24;
            var gradH = Math.max(120, h - gradTop);
            var mat = new egret.Matrix();
            mat.createGradientBox(w, gradH, Math.PI / 2, 0, gradTop);
            ag.beginGradientFill(egret.GradientType.LINEAR, [0x24343B, 0x1B2930, 0x121B21], [0.0, 0.24, 0.62], [0, 95, 255], mat);
            ag.drawRect(0, gradTop, w, gradH);
            ag.endFill();
            for (var i = 0; i < 2; i++) {
                this.farHillLayers[i].y = gy - 410;
                this.midCityLayers[i].y = gy - 450;
                this.chasmCloudLayers[i].y = gy + 24;
                this.chasmBladeLayers[i].y = h - 245;
                this.chasmMistLayers[i].y = h - 155;
            }
        };
        /** 绘制柔和的大气过渡薄纱（仅在背景切换期间显现） */
        ParallaxBackground.prototype.drawTransitionVeil = function (color) {
            var g = this.transitionVeil.graphics;
            g.clear();
            g.beginFill(color, 1);
            g.drawRect(0, 0, kupa.GameConfig.STAGE_WIDTH, kupa.GameConfig.stageHeight);
            g.endFill();
        };
        /** 每帧更新视差滚动、断崖云海刀阵与平滑原画交叉淡入淡出 */
        ParallaxBackground.prototype.update = function (dt, scrollDx, distanceMeters, isFever) {
            var themeIndex = Math.floor(distanceMeters / 600) % 3;
            var desiredKey = isFever
                ? "bg_sky_fever_png"
                : (themeIndex === 0 ? "bg_sky_day_png" : (themeIndex === 1 ? "bg_sky_dusk_png" : "bg_sky_night_png"));
            if (desiredKey !== this.targetSkyKey) {
                if (this.isFading && this.skyNext.alpha >= 0.5) {
                    this.skyCurrent.texture = this.skyNext.texture;
                    this.currentSkyKey = this.targetSkyKey;
                }
                this.targetSkyKey = desiredKey;
                this.skyNext.texture = RES.getRes(desiredKey);
                this.skyNext.alpha = 0;
                this.skyNext.visible = true;
                this.fadeElapsed = 0;
                this.fadeDuration = (isFever || this.lastFever) ? 0.65 : 1.5;
                this.isFading = true;
                this.drawTransitionVeil((isFever || this.lastFever) ? 0xF5D996 : 0xDCE6E2);
                this.transitionVeil.alpha = 0;
                this.transitionVeil.visible = true;
            }
            this.lastFever = isFever;
            if (this.isFading) {
                this.fadeElapsed += dt;
                var raw = Math.min(1, this.fadeElapsed / this.fadeDuration);
                var t = raw * raw * (3 - 2 * raw);
                this.skyNext.alpha = t;
                this.transitionVeil.alpha = Math.sin(raw * Math.PI) * 0.14;
                if (raw >= 1) {
                    this.skyCurrent.texture = this.skyNext.texture;
                    this.currentSkyKey = this.targetSkyKey;
                    this.skyNext.visible = false;
                    this.skyNext.alpha = 0;
                    this.transitionVeil.visible = false;
                    this.transitionVeil.alpha = 0;
                    this.isFading = false;
                }
            }
            var w = kupa.GameConfig.STAGE_WIDTH;
            var h = kupa.GameConfig.stageHeight;
            var gy = kupa.GameConfig.groundY;
            this.chasmPhase += dt;
            for (var i = 0; i < 2; i++) {
                var c = this.cloudLayers[i];
                c.x -= (22 + scrollDx * 0.08) * dt;
                if (c.x <= -w) {
                    c.x += w * 2;
                }
            }
            for (var i = 0; i < 2; i++) {
                var fh = this.farHillLayers[i];
                fh.x -= scrollDx * 0.18;
                if (fh.x <= -w) {
                    fh.x += w * 2;
                }
            }
            for (var i = 0; i < 2; i++) {
                var m = this.midCityLayers[i];
                m.x -= (35 + scrollDx * 0.42) * dt;
                if (m.x <= -w) {
                    m.x += w * 2;
                }
            }
            var cloudBob = Math.sin(this.chasmPhase * 1.1) * 4;
            var mistBob = Math.cos(this.chasmPhase * 1.4) * 3;
            for (var i = 0; i < 2; i++) {
                var cc = this.chasmCloudLayers[i];
                cc.x -= scrollDx * 0.50 + 18 * dt;
                cc.y = gy + 24 + cloudBob;
                if (cc.x <= -w) {
                    cc.x += w * 2;
                }
                var cb = this.chasmBladeLayers[i];
                cb.x -= scrollDx * 0.82;
                if (cb.x <= -w) {
                    cb.x += w * 2;
                }
                var cm = this.chasmMistLayers[i];
                cm.x -= scrollDx * 1.05 + 32 * dt;
                cm.y = h - 155 + mistBob;
                if (cm.x <= -w) {
                    cm.x += w * 2;
                }
            }
        };
        return ParallaxBackground;
    }(egret.DisplayObjectContainer));
    kupa.ParallaxBackground = ParallaxBackground;
    __reflect(ParallaxBackground.prototype, "kupa.ParallaxBackground");
})(kupa || (kupa = {}));
var kupa;
(function (kupa) {
    /**
     * 暂停弹窗界面（View 层，EUI + EXML 皮肤）
     * 对应皮肤：resource/eui_skins/PauseViewSkin.exml
     */
    var PauseView = (function (_super) {
        __extends(PauseView, _super);
        function PauseView(onResume, onRestart, onHome) {
            var _this = _super.call(this) || this;
            _this.isReady = false;
            _this.onResumeCb = onResume;
            _this.onRestartCb = onRestart;
            _this.onHomeCb = onHome;
            _this.percentWidth = 100;
            _this.percentHeight = 100;
            _this.skinName = "resource/eui_skins/PauseViewSkin.exml";
            return _this;
        }
        PauseView.prototype.childrenCreated = function () {
            var _this = this;
            _super.prototype.childrenCreated.call(this);
            this.isReady = true;
            this.resumeBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, function () {
                kupa.AudioManager.instance.play("button");
                _this.onResumeCb();
            }, this);
            this.restartBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, function () {
                kupa.AudioManager.instance.play("button");
                _this.onRestartCb();
            }, this);
            this.homeBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, function () {
                kupa.AudioManager.instance.play("button");
                _this.onHomeCb();
            }, this);
        };
        /** 播放弹窗 Q 弹放大入场动画 */
        PauseView.prototype.playShowAnim = function () {
            if (!this.isReady || !this.panelGroup) {
                return;
            }
            this.panelGroup.scaleX = 0.85;
            this.panelGroup.scaleY = 0.85;
            this.panelGroup.alpha = 0;
            egret.Tween.get(this.panelGroup)
                .to({ scaleX: 1, scaleY: 1, alpha: 1 }, 200, egret.Ease.backOut);
        };
        return PauseView;
    }(eui.Component));
    kupa.PauseView = PauseView;
    __reflect(PauseView.prototype, "kupa.PauseView");
})(kupa || (kupa = {}));
var kupa;
(function (kupa) {
    /**
     * 首页开始界面（View 层，EUI + EXML 皮肤）
     *
     * 对应皮肤：resource/eui_skins/StartViewSkin.exml
     * 设计要点：
     * - 采用相对约束布局（top / bottom / horizontalCenter），自动适配 720×1280～1560。
     * - 保持中部跑道透明开放，让玩家在开局前即可预览龙骨主角的待机奔跑动画。
     * - 呼吸动画仅作用于 alpha，避免修改 anchorOffset 破坏 EUI 居中点击热区。
     */
    var StartView = (function (_super) {
        __extends(StartView, _super);
        function StartView(onStart, onMute) {
            var _this = _super.call(this) || this;
            _this.isReady = false;
            _this.onStartCb = onStart;
            _this.onMuteCb = onMute;
            _this.percentWidth = 100;
            _this.percentHeight = 100;
            _this.skinName = "resource/eui_skins/StartViewSkin.exml";
            return _this;
        }
        /** EUI 皮肤节点解析完成后触发：绑定按钮事件与呼吸动画 */
        StartView.prototype.childrenCreated = function () {
            var _this = this;
            _super.prototype.childrenCreated.call(this);
            this.isReady = true;
            this.startBtn.addEventListener(egret.TouchEvent.TOUCH_BEGIN, function (e) {
                e.stopPropagation();
            }, this);
            this.startBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, function (e) {
                e.stopPropagation();
                kupa.AudioManager.instance.play("button");
                _this.onStartCb();
            }, this);
            this.muteBtn.addEventListener(egret.TouchEvent.TOUCH_BEGIN, function (e) {
                e.stopPropagation();
            }, this);
            this.muteBtn.addEventListener(egret.TouchEvent.TOUCH_TAP, function (e) {
                e.stopPropagation();
                _this.onMuteCb();
                _this.refresh();
            }, this);
            egret.Tween.get(this.startBtn, { loop: true })
                .to({ alpha: 0.88 }, 750, egret.Ease.sineInOut)
                .to({ alpha: 1.0 }, 750, egret.Ease.sineInOut);
            this.refresh();
        };
        /** 从 StorageService 刷新历史最高分、最远距离与音效图标 */
        StartView.prototype.refresh = function () {
            if (!this.isReady) {
                return;
            }
            var save = kupa.StorageService.load();
            this.bestScoreLabel.text = "最高 " + save.bestScore;
            this.bestDistLabel.text = "最远 " + save.bestDistance + " m";
            this.muteBtn.icon = kupa.AudioManager.instance.muted ? "ui_icon_sound_off_png" : "ui_icon_sound_on_png";
        };
        return StartView;
    }(eui.Component));
    kupa.StartView = StartView;
    __reflect(StartView.prototype, "kupa.StartView");
})(kupa || (kupa = {}));
