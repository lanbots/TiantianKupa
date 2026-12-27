/**
 * 资源加载进度界面
 *
 * 实现 RES.PromiseTaskReporter 接口：
 * 当 RES.loadGroup("preload", 0, loadingView) 执行时，
 * 引擎会在每个资源加载完成后自动调用 onProgress(current, total) 更新进度条。
 * 由于此时外部图片尚未加载完成，本界面使用纯 Egret 矢量绘图保证零延迟首帧渲染。
 */
class LoadingUI extends egret.Sprite implements RES.PromiseTaskReporter {

    private textField: egret.TextField;
    private barFill: egret.Shape;

    public constructor() {
        super();
        this.createView();
    }

    /** 构建深蓝夜空背景、游戏标题与矢量进度条 */
    private createView(): void {
        const w = kupa.GameConfig.STAGE_WIDTH;
        const h = kupa.GameConfig.stageHeight;
        const centerY = Math.round(h * 0.45);

        const bg = new egret.Shape();
        bg.graphics.beginFill(0x38BDF8, 1);
        bg.graphics.drawRect(0, 0, w, h);
        bg.graphics.endFill();
        this.addChild(bg);

        const title = new egret.TextField();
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

        const barW = 420;
        const barX = (w - barW) * 0.5;
        const barBg = new egret.Shape();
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
    }

    /** RES 资源加载进度回调 */
    public onProgress(current: number, total: number): void {
        const pct = total > 0 ? Math.min(1, current / total) : 1;
        this.barFill.graphics.clear();
        this.barFill.graphics.beginFill(0xFFD447, 1);
        this.barFill.graphics.drawRoundRect(0, 0, Math.max(16, 420 * pct), 16, 8);
        this.barFill.graphics.endFill();
        this.textField.text = "正在召唤国潮小将... " + Math.round(pct * 100) + "%";
    }
}
