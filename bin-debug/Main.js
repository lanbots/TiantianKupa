var __extends = (this && this.__extends) || (function () {
    var extendStatics = function (d, b) {
        extendStatics = Object.setPrototypeOf ||
            ({ __proto__: [] } instanceof Array && function (d, b) { d.__proto__ = b; }) ||
            function (d, b) { for (var p in b) if (Object.prototype.hasOwnProperty.call(b, p)) d[p] = b[p]; };
        return extendStatics(d, b);
    };
    return function (d, b) {
        if (typeof b !== "function" && b !== null)
            throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() { this.constructor = d; }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
})();
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g;
    return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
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
var Main = /** @class */ (function (_super) {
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
                        return [4 /*yield*/, RES.loadConfig("resource/default.res.json?v=sunny13", "resource/")];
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
