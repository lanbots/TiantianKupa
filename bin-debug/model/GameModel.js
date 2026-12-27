var kupa;
(function (kupa) {
    /**
     * 单局游戏纯数据状态模型（Model 层）
     *
     * 设计原则：
     * - 只持有数值状态与纯数据计算逻辑，不依赖任何显示对象（DisplayObject）或 UI 视图。
     * - 由 PhysicsSystem / BuffSystem / GameController 读写，再由 HudView 与 GameOverView 消费展示。
     */
    var GameModel = /** @class */ (function () {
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
})(kupa || (kupa = {}));
