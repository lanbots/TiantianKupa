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
class Main extends eui.UILayer {
    private gameScene: kupa.GameScene | null = null;
    private isAdapting: boolean = false;

    /**
     * 当 Main 被添加到舞台后自动调用（生命周期入口）
     */
    protected createChildren(): void {
        super.createChildren();

        // Q版国潮三国风：开启纹理平滑抗锯齿与现代圆润无衬线中文字体栈
        egret.Bitmap.defaultSmoothing = true;
        egret.TextField.default_fontFamily = "'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif";

        // 注册前后台切换监听：切入后台时暂停 Egret 心跳，避免恢复后物理 dt 暴涨
        egret.lifecycle.addLifecycleListener((_context) => {
        });

        egret.lifecycle.onPause = () => {
            egret.ticker.pause();
        };

        egret.lifecycle.onResume = () => {
            egret.ticker.resume();
        };

        // 注册 EUI 资源适配器与主题适配器（Egret EUI 模块标准初始化步骤）
        const assetAdapter = new AssetAdapter();
        egret.registerImplementation("eui.IAssetAdapter", assetAdapter);
        egret.registerImplementation("eui.IThemeAdapter", new ThemeAdapter());

        // 首次应用屏幕适配并监听窗口尺寸变化
        this.applyScreenAdaptation();
        this.stage.addEventListener(egret.Event.RESIZE, this.onStageResize, this);

        this.runGame().catch(e => {
            console.error(e);
        });
    }

    /** 舞台尺寸变化回调（防重入保护，避免 setContentSize 递归触发 RESIZE） */
    private onStageResize(): void {
        if (this.isAdapting) {
            return;
        }
        this.applyScreenAdaptation();
    }

    /** 委托 ScreenAdapter 执行竖屏适配，并通知主场景重排背景与 UI 层尺寸 */
    private applyScreenAdaptation(): void {
        if (!this.stage) {
            return;
        }
        this.isAdapting = true;
        try {
            if (kupa.ScreenAdapter.apply(this.stage) && this.gameScene) {
                this.gameScene.relayout();
            }
        } finally {
            this.isAdapting = false;
        }
    }

    /** 异步启动主流程：先完成资源与主题预加载，再进入主游戏场景 */
    private async runGame() {
        await this.loadResource();
        this.createGameScene();
    }

    /** 加载 RES 资源清单、EUI 主题皮肤以及 preload 预加载资源组 */
    private async loadResource() {
        try {
            const loadingView = new LoadingUI();
            this.stage.addChild(loadingView);
            await RES.loadConfig("resource/default.res.json?v=sunny13", "resource/");
            await this.loadTheme();
            await RES.loadGroup("preload", 0, loadingView);
            if (loadingView.parent) {
                this.stage.removeChild(loadingView);
            }
        } catch (e) {
            console.error("Resource loading failed:", e);
        }
    }

    /** 异步加载并解析 default.thm.json 中声明的 EXML 皮肤映射 */
    private loadTheme(): Promise<void> {
        return new Promise<void>((resolve) => {
            const theme = new eui.Theme("resource/default.thm.json", this.stage);
            theme.addEventListener(eui.UIEvent.COMPLETE, () => {
                resolve();
            }, this);
        });
    }

    /** 创建并初始化主游戏场景 */
    private createGameScene(): void {
        this.gameScene = new kupa.GameScene();
        this.addChild(this.gameScene);
        this.gameScene.init();
        this.applyScreenAdaptation();
    }
}
