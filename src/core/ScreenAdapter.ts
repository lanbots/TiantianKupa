namespace kupa {

    /**
     * 竖屏多分辨率动态屏幕适配器（Core 层）
     *
     * 职责：
     * - 锁定设计宽度为 720px，根据浏览器/设备视口宽高比动态计算等效逻辑高度 rawH。
     * - 在 [MIN_HEIGHT (1280), MAX_HEIGHT (1560)] 区间内启用 FIXED_WIDTH，铺满全屏不留黑边；
     * - 超出区间时钳位高度并切换为 SHOW_ALL，保证 UI 与玩法区域不被过度拉伸或裁切。
     * - 同步更新 GameConfig.stageHeight，供物理地面高度 groundY 与背景视差层重排使用。
     */
    export class ScreenAdapter {

        /**
         * 计算并应用当前舞台缩放模式与逻辑内容尺寸
         * @param stage Egret 主舞台实例
         * @returns 是否发生了有效尺寸应用
         */
        public static apply(stage: egret.Stage): boolean {
            if (!stage) {
                return false;
            }
            const winW = window.innerWidth || GameConfig.STAGE_WIDTH;
            const winH = window.innerHeight || GameConfig.DESIGN_HEIGHT;
            // 等比例换算：当宽度固定为 720 时，当前窗口对应的逻辑高度
            const rawH = Math.round(GameConfig.STAGE_WIDTH * (winH / Math.max(1, winW)));

            if (rawH < GameConfig.MIN_HEIGHT) {
                // 过矮屏幕（如矮屏平板/分屏）：锁定最小高度 1280，使用 SHOW_ALL 等比缩放
                stage.scaleMode = egret.StageScaleMode.SHOW_ALL;
                stage.setContentSize(GameConfig.STAGE_WIDTH, GameConfig.MIN_HEIGHT);
                GameConfig.updateStageSize(GameConfig.MIN_HEIGHT);
            } else if (rawH > GameConfig.MAX_HEIGHT) {
                // 过高屏幕（如超长全面屏）：锁定最大高度 1560，使用 SHOW_ALL 等比缩放
                stage.scaleMode = egret.StageScaleMode.SHOW_ALL;
                stage.setContentSize(GameConfig.STAGE_WIDTH, GameConfig.MAX_HEIGHT);
                GameConfig.updateStageSize(GameConfig.MAX_HEIGHT);
            } else {
                // 标准竖屏区间 [1280, 1560]：固定宽度 720，高度随屏幕自适应延伸
                stage.scaleMode = egret.StageScaleMode.FIXED_WIDTH;
                stage.setContentSize(GameConfig.STAGE_WIDTH, rawH);
                GameConfig.updateStageSize(rawH);
            }
            return true;
        }
    }
}
