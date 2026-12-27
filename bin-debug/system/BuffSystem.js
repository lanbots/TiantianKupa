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
    var BuffSystem = /** @class */ (function () {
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
})(kupa || (kupa = {}));
