namespace kupa {

    /**
     * 单局游戏纯数据状态模型（Model 层）
     *
     * 设计原则：
     * - 只持有数值状态与纯数据计算逻辑，不依赖任何显示对象（DisplayObject）或 UI 视图。
     * - 由 PhysicsSystem / BuffSystem / GameController 读写，再由 HudView 与 GameOverView 消费展示。
     */
    export class GameModel {
        /** 当前宏观游戏状态 */
        public gameState: GameStateType = "READY";

        /** 本局总得分 */
        public score: number = 0;
        /** 本局累计横向滚动像素距离 */
        public distancePx: number = 0;
        /** 本局奔跑米数（由 distancePx 换算） */
        public distanceMeters: number = 0;
        /** 本局收集金币与星星总数 */
        public runCoins: number = 0;
        /** 当前连击数 */
        public combo: number = 0;
        /** 连击有效倒计时 (s) */
        public comboTimer: number = 0;

        /** 当前基础跑速（随时间线性增长） */
        public baseSpeed: number = GameConfig.BASE_SPEED;
        /** 当前实际跑速（baseSpeed * 冲刺/Fever 倍率） */
        public currentSpeed: number = GameConfig.BASE_SPEED;
        /** 本局累计有效奔跑时间 (s) */
        public elapsedTime: number = 0;

        /** 超级奖励能量值 [0, FEVER_MAX] */
        public feverEnergy: number = 0;
        /** 是否正处于超级奖励模式 */
        public isFever: boolean = false;
        /** 超级奖励剩余时间 (s) */
        public feverTimer: number = 0;

        /** 是否拥有能量护盾（可抵挡一次碰撞或深渊救援） */
        public shieldActive: boolean = false;
        /** 磁铁道具剩余时间 (s) */
        public magnetTimer: number = 0;
        /** 极速冲刺道具剩余时间 (s) */
        public dashTimer: number = 0;
        /** 无敌闪烁剩余时间 (s) */
        public invulnTimer: number = 0;

        /** 本局是否刷新了历史最高分 */
        public isNewRecord: boolean = false;

        /** 重置单局所有运行时数值（开局或重新开始时调用） */
        public resetRun(): void {
            this.score = 0;
            this.distancePx = 0;
            this.distanceMeters = 0;
            this.runCoins = 0;
            this.combo = 0;
            this.comboTimer = 0;

            this.baseSpeed = GameConfig.BASE_SPEED;
            this.currentSpeed = GameConfig.BASE_SPEED;
            this.elapsedTime = 0;

            this.feverEnergy = 0;
            this.isFever = false;
            this.feverTimer = 0;

            this.shieldActive = false;
            this.magnetTimer = 0;
            this.dashTimer = 0;
            this.invulnTimer = 0;
            this.isNewRecord = false;
        }

        /** 累加奔跑像素距离，并在每增加 1 米时奖励 2 分 */
        public addDistance(dx: number): void {
            this.distancePx += dx;
            const newMeters = Math.floor(this.distancePx / GameConfig.PIXELS_PER_METER);
            if (newMeters > this.distanceMeters) {
                const delta = newMeters - this.distanceMeters;
                this.distanceMeters = newMeters;
                this.score += delta * 2;
            }
        }

        /**
         * 记录收集到金币或星星
         * @param value  基础分值（金币 10 / 星星 30）
         * @param isStar 是否为星星（星星提供更高 Fever 充能）
         * @returns 本次实际获得的总分（含连击加成）
         */
        public addCoin(value: number, isStar: boolean): number {
            this.runCoins += 1;
            this.combo += 1;
            this.comboTimer = GameConfig.COMBO_WINDOW;

            // 每 5 连击额外 +2 分，上限 +20 分
            const comboBonus = Math.min(20, Math.floor(this.combo / 5) * 2);
            const totalPts = value + comboBonus;
            this.score += totalPts;

            if (!this.isFever) {
                this.addFever(isStar ? 4.5 : 2.5);
            }
            return totalPts;
        }

        /** 增加额外奖励分数（如踩踏怪兽、冲刺撞飞障碍） */
        public addBonusScore(pts: number): void {
            this.score += pts;
        }

        /** 累加 Fever 能量（Fever 期间不再重复充能） */
        public addFever(amount: number): void {
            if (this.isFever) {
                return;
            }
            this.feverEnergy = Math.min(GameConfig.FEVER_MAX, this.feverEnergy + amount);
        }

        /** 结算并持久化本局记录到 StorageService */
        public commitRecord(): void {
            const save = StorageService.load();
            if (this.score > save.bestScore) {
                save.bestScore = this.score;
                this.isNewRecord = true;
            }
            if (this.distanceMeters > save.bestDistance) {
                save.bestDistance = this.distanceMeters;
            }
            save.totalCoins += this.runCoins;
            StorageService.save(save);
        }
    }
}
