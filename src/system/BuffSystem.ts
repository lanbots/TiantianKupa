namespace kupa {

    /**
     * 增益与速度曲线系统（System 层）
     *
     * 职责：
     * - 维护连击窗口、无敌时间、磁铁、极速冲刺计时器。
     * - 能量满格时自动激活超级奖励 (Fever Mode) 并清屏障碍物；结束时给予短暂安全保护。
     * - 随奔跑时长平滑提升 baseSpeed 并叠加冲刺/Fever 倍率。
     */
    export class BuffSystem {

        public update(dt: number, model: GameModel, generator: LevelGenerator, particles: ParticleSystem, player: Player): void {
            let buffChanged = false;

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
            if (!model.isFever && model.feverEnergy >= GameConfig.FEVER_MAX) {
                model.isFever = true;
                model.feverTimer = GameConfig.FEVER_DURATION;
                model.feverEnergy = GameConfig.FEVER_MAX;
                generator.clearObstaclesAhead();
                AudioManager.instance.play("fever");
                particles.emitBurst(player.x, player.y - 40, 0xFACC15, 22, 340);
                particles.emitFloatingText(player.x + 40, player.y - 95, "无双觉醒!", 0xFDE047);
                EventBus.instance.emit(GameEvents.FEVER_STARTED);
                EventBus.instance.emit(GameEvents.SCREEN_SHAKE, 10);
                buffChanged = true;
            }

            if (model.isFever) {
                model.feverTimer -= dt;
                model.feverEnergy = Math.max(0, (model.feverTimer / GameConfig.FEVER_DURATION) * GameConfig.FEVER_MAX);
                particles.emitDashTrail(player.x, player.y, 0xFACC15);

                if (model.feverTimer <= 0) {
                    model.isFever = false;
                    model.feverTimer = 0;
                    model.feverEnergy = 0;
                    model.invulnTimer = Math.max(model.invulnTimer, 1.4);
                    EventBus.instance.emit(GameEvents.FEVER_ENDED);
                    buffChanged = true;
                }
            }

            // 随奔跑时间平滑提升跑速
            model.elapsedTime += dt;
            model.baseSpeed = Math.min(
                GameConfig.MAX_SPEED,
                GameConfig.BASE_SPEED + model.elapsedTime * GameConfig.SPEED_RAMP_PER_SEC
            );

            let mult = 1.0;
            if (model.isFever) {
                mult = GameConfig.FEVER_SPEED_MULT;
            } else if (model.dashTimer > 0) {
                mult = GameConfig.DASH_SPEED_MULT;
            }
            model.currentSpeed = model.baseSpeed * mult;

            if (buffChanged) {
                EventBus.instance.emit(GameEvents.BUFF_UPDATED);
            }
        }
    }
}
