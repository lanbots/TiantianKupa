namespace kupa {

    /**
     * 全局游戏配置与调优常量（Core 层）
     *
     * 集中管理分辨率契约、物理参数、跑酷速度曲线与道具/Fever 数值，
     * 避免魔法数字散落在各个 System 和 Entity 中。
     */
    export class GameConfig {
        /** 竖屏设计宽度（固定 720px） */
        public static readonly STAGE_WIDTH: number = 720;
        /** 竖屏标准设计高度 */
        public static readonly DESIGN_HEIGHT: number = 1440;
        /** 最小适配高度（较矮设备钳位下限） */
        public static readonly MIN_HEIGHT: number = 1280;
        /** 最大适配高度（超长全面屏钳位上限） */
        public static readonly MAX_HEIGHT: number = 1560;

        /** 当前运行时的动态舞台逻辑高度（由 ScreenAdapter 实时维护） */
        public static stageHeight: number = 1440;

        /** 获取当前舞台高度（兼容只读属性访问习惯） */
        public static get STAGE_HEIGHT(): number {
            return GameConfig.stageHeight;
        }

        /**
         * 动态地面基准 Y 坐标
         * 始终在舞台底部预留 300px 给触控操作区（滑铲/跳跃按钮），确保拇指不遮挡跑道。
         */
        public static get groundY(): number {
            return GameConfig.stageHeight - 300;
        }

        /** 主角在屏幕中的固定水平锚点 X 坐标（横向滚动时主角 X 不变，世界向左移动） */
        public static readonly PLAYER_X: number = 165;

        /** 更新运行时舞台高度，并限制在 [MIN_HEIGHT, MAX_HEIGHT] 合法区间内 */
        public static updateStageSize(height: number): void {
            if (height < GameConfig.MIN_HEIGHT) {
                GameConfig.stageHeight = GameConfig.MIN_HEIGHT;
            } else if (height > GameConfig.MAX_HEIGHT) {
                GameConfig.stageHeight = GameConfig.MAX_HEIGHT;
            } else {
                GameConfig.stageHeight = height;
            }
        }

        // ==================== 物理与跳跃手感参数 ====================
        /** 基础重力加速度 (px/s²) */
        public static readonly GRAVITY: number = 2600;
        /** 一段跳初速度 (px/s，向上为负) */
        public static readonly JUMP_VELOCITY: number = -820;
        /** 二段跳初速度 (px/s) */
        public static readonly DOUBLE_JUMP_VELOCITY: number = -760;
        /** 长按跳跃时减少重力的最大持续时间 (s) */
        public static readonly MAX_JUMP_HOLD_TIME: number = 0.24;
        /** 长按跳跃上升阶段应用的重力倍率（越小跳得越高） */
        public static readonly JUMP_HOLD_GRAVITY_MULT: number = 0.40;
        /** 一段跳提前松手时的垂直速度截断上限（实现短按低跳） */
        public static readonly JUMP_RELEASE_CUT_VELOCITY: number = -560;
        /** 二段跳提前松手时的垂直速度截断上限 */
        public static readonly DOUBLE_JUMP_RELEASE_CUT_VELOCITY: number = -460;
        /** 空中按滑铲触发速降的下落速度 (px/s) */
        public static readonly FAST_FALL_VELOCITY: number = 1150;
        /** 踩中弹簧跳板后的弹射初速度 (px/s) */
        public static readonly SPRING_VELOCITY: number = -1120;
        /** 踩踏消灭小怪兽后的反弹初速度 (px/s) */
        public static readonly STOMP_BOUNCE_VELOCITY: number = -600;
        /** 土狼时间 (s)：离开平台边缘后极短时间内仍允许起跳一段跳 */
        public static readonly COYOTE_TIME: number = 0.085;
        /** 跳跃输入缓冲 (s)：落地前极短时间提前点击跳跃，落地瞬间自动起跳 */
        public static readonly JUMP_BUFFER_TIME: number = 0.11;
        /** 单次轻点左半屏的最短滑铲持续时间 (s) */
        public static readonly MIN_SLIDE_DURATION: number = 0.45;

        // ==================== 跑酷速度曲线 (px/s) ====================
        /** 开局基础跑速 */
        public static readonly BASE_SPEED: number = 360;
        /** 随时间递增的最大基础跑速上限 */
        public static readonly MAX_SPEED: number = 660;
        /** 每秒基础跑速增长量 */
        public static readonly SPEED_RAMP_PER_SEC: number = 5;
        /** 冲刺道具激活时的速度倍率 */
        public static readonly DASH_SPEED_MULT: number = 1.85;
        /** 超级奖励 (Fever) 模式下的速度倍率 */
        public static readonly FEVER_SPEED_MULT: number = 1.65;

        // ==================== 玩法与道具数值 ====================
        /** 触发超级奖励所需的满格能量值 */
        public static readonly FEVER_MAX: number = 100;
        /** 超级奖励持续时间 (s) */
        public static readonly FEVER_DURATION: number = 7.0;
        /** 磁铁道具持续时间 (s) */
        public static readonly MAGNET_DURATION: number = 8.0;
        /** 冲刺道具持续时间 (s) */
        public static readonly DASH_DURATION: number = 3.5;
        /** 护盾抵挡伤害或救援后的无敌闪烁时间 (s) */
        public static readonly SHIELD_INVULN_DURATION: number = 1.2;
        /** 连击有效时间窗口 (s) */
        public static readonly COMBO_WINDOW: number = 2.0;
        /** 磁铁吸引金币/星星的半径 (px) */
        public static readonly MAGNET_RADIUS: number = 320;
        /** 每米对应的像素距离（用于像素距离换算成奔跑米数） */
        public static readonly PIXELS_PER_METER: number = 30;
    }

    /** 宏观游戏流程状态枚举 */
    export type GameStateType = "READY" | "PLAYING" | "PAUSED" | "GAME_OVER";
}
