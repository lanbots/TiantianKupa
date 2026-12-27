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
    var ScreenAdapter = /** @class */ (function () {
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
})(kupa || (kupa = {}));
