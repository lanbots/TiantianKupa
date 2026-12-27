var kupa;
(function (kupa) {
    /**
     * 物理与碰撞判定系统（System 层）
     *
     * 核心机制：
     * 1. 可变跳跃高度：长按上升阶段重力乘以 JUMP_HOLD_GRAVITY_MULT (0.40)，提前松手截断垂直速度，实现单击低跳 / 长按高跳。
     * 2. 手感补偿：Coyote Time（离地 85ms 内仍可一段跳）+ Jump Buffer（落地前 110ms 提前按键自动连跳）。
     * 3. 单向平台着陆：利用 prevY <= platTop + 16 防止高速下落穿模，同时允许从平台下方穿透跃上。
     * 4. 碰撞仲裁优先级：冲刺/Fever 无敌撞飞 -> 踩踏小怪兽反弹 -> 护盾抵挡 -> 死亡结算。
     */
    var PhysicsSystem = /** @class */ (function () {
        function PhysicsSystem() {
            // 复用两个 Rectangle 实例执行 AABB 碰撞，零每帧对象分配
            this.playerRect = new egret.Rectangle();
            this.otherRect = new egret.Rectangle();
        }
        /** 请求起跳（写入跳跃缓冲并尝试立即执行） */
        PhysicsSystem.prototype.requestJump = function (player) {
            if (player.fsm.currentState === "DEAD") {
                return;
            }
            player.jumpHeld = true;
            player.jumpBufferTimer = kupa.GameConfig.JUMP_BUFFER_TIME;
            this.tryExecuteJump(player);
        };
        /** 松开跳跃键/右半屏：停止长按减重力并截断多余向上速度 */
        PhysicsSystem.prototype.releaseJump = function (player) {
            player.jumpHeld = false;
            player.jumpHoldTimer = 0;
            var cutVel = player.jumpCount >= 2
                ? kupa.GameConfig.DOUBLE_JUMP_RELEASE_CUT_VELOCITY
                : kupa.GameConfig.JUMP_RELEASE_CUT_VELOCITY;
            if (player.vy < cutVel) {
                player.vy = cutVel;
            }
        };
        /** 设置滑铲/速降状态 */
        PhysicsSystem.prototype.setSlide = function (player, held) {
            player.slideHeld = held;
            if (player.fsm.currentState === "DEAD" || player.fsm.currentState === "DASH") {
                return;
            }
            if (held) {
                if (player.grounded) {
                    player.slideTimer = kupa.GameConfig.MIN_SLIDE_DURATION;
                    if (player.fsm.currentState !== "SLIDE") {
                        player.fsm.changeState("SLIDE");
                        kupa.AudioManager.instance.play("slide");
                    }
                }
                else if (player.vy < kupa.GameConfig.FAST_FALL_VELOCITY) {
                    // 空中按滑铲立即触发快速下坠
                    player.vy = kupa.GameConfig.FAST_FALL_VELOCITY;
                }
            }
            else if (player.grounded && player.fsm.currentState === "SLIDE" && player.slideTimer <= 0) {
                player.fsm.changeState("RUN");
            }
        };
        /** 根据接地/土狼时间/二段跳条件执行跳跃 */
        PhysicsSystem.prototype.tryExecuteJump = function (player) {
            if (player.jumpBufferTimer <= 0) {
                return;
            }
            if (player.grounded || player.coyoteTimer > 0) {
                player.vy = kupa.GameConfig.JUMP_VELOCITY;
                player.grounded = false;
                player.coyoteTimer = 0;
                player.jumpBufferTimer = 0;
                player.slideTimer = 0;
                player.jumpCount = 1;
                player.jumpHoldTimer = player.jumpHeld ? kupa.GameConfig.MAX_JUMP_HOLD_TIME : 0;
                player.triggerJumpStretch();
                player.fsm.changeState(player.fsm.currentState === "DASH" ? "DASH" : "JUMP", true);
                kupa.AudioManager.instance.play("jump");
                return;
            }
            if (player.jumpCount < 2) {
                player.vy = kupa.GameConfig.DOUBLE_JUMP_VELOCITY;
                player.jumpBufferTimer = 0;
                player.slideTimer = 0;
                player.jumpCount = 2;
                player.jumpHoldTimer = player.jumpHeld ? kupa.GameConfig.MAX_JUMP_HOLD_TIME : 0;
                player.triggerJumpStretch();
                player.fsm.changeState(player.fsm.currentState === "DASH" ? "DASH" : "DOUBLE_JUMP", true);
                kupa.AudioManager.instance.play("doubleJump");
            }
        };
        /** 每帧物理步进：重力积分、平台着陆、深渊救援、收集与障碍碰撞 */
        PhysicsSystem.prototype.update = function (dt, player, model, generator, particles, onGameOver) {
            if (player.fsm.currentState === "DEAD") {
                return;
            }
            if (player.coyoteTimer > 0) {
                player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
            }
            if (player.jumpBufferTimer > 0) {
                player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
            }
            if (player.slideTimer > 0) {
                player.slideTimer = Math.max(0, player.slideTimer - dt);
            }
            player.prevY = player.y;
            var isDashing = model.dashTimer > 0 || model.isFever;
            if (isDashing && player.fsm.currentState !== "DASH") {
                player.fsm.changeState("DASH");
            }
            else if (!isDashing && player.fsm.currentState === "DASH") {
                player.fsm.changeState(player.grounded ? "RUN" : "FALL");
            }
            // 重力积分（长按上升阶段减重力实现可变跳跃高度）
            var gravity = kupa.GameConfig.GRAVITY;
            if (player.jumpHeld && player.jumpHoldTimer > 0 && player.vy < 0) {
                player.jumpHoldTimer = Math.max(0, player.jumpHoldTimer - dt);
                gravity *= kupa.GameConfig.JUMP_HOLD_GRAVITY_MULT;
            }
            player.vy += gravity * dt;
            if (player.vy > 1350) {
                player.vy = 1350;
            }
            player.y += player.vy * dt;
            // 单向平台着陆与弹簧跳板检测
            var landedPlatform = null;
            var platforms = generator.platformPool.getActive();
            var pLeft = player.x - 18;
            var pRight = player.x + 18;
            if (player.vy >= 0) {
                for (var i = 0; i < platforms.length; i++) {
                    var plat = platforms[i];
                    if (pRight < plat.x || pLeft > plat.x + plat.entityWidth) {
                        continue;
                    }
                    var platTop = plat.kind === "SPRING" ? plat.y - 18 : plat.y;
                    if (player.prevY <= platTop + 16 && player.y >= platTop) {
                        if (plat.kind === "SPRING") {
                            plat.triggerSpring();
                            player.y = platTop;
                            player.vy = kupa.GameConfig.SPRING_VELOCITY;
                            player.grounded = false;
                            player.jumpCount = 1;
                            player.triggerJumpStretch();
                            player.fsm.changeState(isDashing ? "DASH" : "JUMP", true);
                            particles.emitBurst(player.x, platTop, 0xFACC15, 10, 240);
                            kupa.AudioManager.instance.play("spring");
                            landedPlatform = null;
                            break;
                        }
                        if (!landedPlatform || platTop < landedPlatform.y) {
                            landedPlatform = plat;
                        }
                    }
                }
            }
            var wasGrounded = player.grounded;
            if (landedPlatform) {
                player.y = landedPlatform.y;
                player.vy = 0;
                player.grounded = true;
                player.jumpCount = 0;
                player.coyoteTimer = kupa.GameConfig.COYOTE_TIME;
                if (!wasGrounded) {
                    player.triggerLandSquash();
                    particles.emitDust(player.x, player.y);
                }
                if (player.jumpBufferTimer > 0) {
                    this.tryExecuteJump(player);
                }
                else if (!isDashing) {
                    if (player.slideHeld || player.slideTimer > 0) {
                        if (player.fsm.currentState !== "SLIDE") {
                            player.fsm.changeState("SLIDE");
                        }
                    }
                    else if (player.fsm.currentState !== "RUN") {
                        player.fsm.changeState("RUN");
                    }
                }
            }
            else {
                if (wasGrounded) {
                    player.grounded = false;
                    player.coyoteTimer = kupa.GameConfig.COYOTE_TIME;
                }
                if (!isDashing && player.vy > 80 && player.fsm.currentState !== "DOUBLE_JUMP") {
                    if (player.fsm.currentState !== "FALL") {
                        player.fsm.changeState("FALL");
                    }
                }
            }
            // 掉落深渊检测（冲刺/Fever 自动拉起，护盾可触发一次深渊救援）
            if (player.y > kupa.GameConfig.STAGE_HEIGHT + 110) {
                if (isDashing) {
                    player.y = kupa.GameConfig.groundY - 120;
                    player.vy = -520;
                }
                else if (model.shieldActive) {
                    model.shieldActive = false;
                    model.invulnTimer = kupa.GameConfig.SHIELD_INVULN_DURATION;
                    player.y = kupa.GameConfig.groundY - 40;
                    player.vy = -960;
                    player.jumpCount = 1;
                    kupa.AudioManager.instance.play("shieldBreak");
                    particles.emitBurst(player.x, player.y, 0x38BDF8, 14, 280);
                    particles.emitFloatingText(player.x, player.y - 60, "护盾救援!", 0x38BDF8);
                    kupa.EventBus.instance.emit(kupa.GameEvents.SCREEN_SHAKE, 10);
                    kupa.EventBus.instance.emit(kupa.GameEvents.BUFF_UPDATED);
                }
                else {
                    player.fsm.changeState("DEAD");
                    kupa.AudioManager.instance.play("hit");
                    onGameOver();
                    return;
                }
            }
            // 收集金币与道具
            player.getHitbox(this.playerRect);
            var collectibles = generator.collectiblePool.getActive();
            for (var i = 0; i < collectibles.length; i++) {
                var c = collectibles[i];
                if (c.collected) {
                    continue;
                }
                c.getHitbox(this.otherRect);
                if (this.playerRect.intersects(this.otherRect)) {
                    c.collected = true;
                    this.handleCollect(c, model, generator, particles);
                }
            }
            // 障碍物碰撞仲裁
            var obstacles = generator.obstaclePool.getActive();
            for (var i = 0; i < obstacles.length; i++) {
                var o = obstacles[i];
                if (o.knockedOut) {
                    continue;
                }
                o.getHitbox(this.otherRect);
                if (!this.playerRect.intersects(this.otherRect)) {
                    continue;
                }
                // 1. 极速冲刺或超级奖励模式：直接撞飞障碍物
                if (isDashing) {
                    o.knockAway();
                    model.addBonusScore(100);
                    particles.emitBurst(o.x, o.y - 20, 0xF97316, 12, 300);
                    particles.emitFloatingText(o.x, o.y - 50, "+100", 0xFDBA74);
                    kupa.AudioManager.instance.play("stomp");
                    kupa.EventBus.instance.emit(kupa.GameEvents.SCREEN_SHAKE, 6);
                    continue;
                }
                // 2. 踩踏小怪兽判定：下落状态且上一帧脚底位于怪兽顶部上方
                if (o.kind === "MONSTER" && player.vy > 0 && player.prevY <= this.otherRect.y + 24) {
                    o.knockAway();
                    player.vy = kupa.GameConfig.STOMP_BOUNCE_VELOCITY;
                    player.jumpCount = 1;
                    model.addBonusScore(150);
                    model.addFever(8);
                    particles.emitBurst(o.x, o.y - 20, 0xC084FC, 12, 260);
                    particles.emitFloatingText(o.x, o.y - 55, "讨伐 +150!", 0xFDE047);
                    kupa.AudioManager.instance.play("stomp");
                    continue;
                }
                // 3. 无敌闪烁中忽略伤害
                if (model.invulnTimer > 0) {
                    continue;
                }
                // 4. 护盾抵挡一次伤害
                if (model.shieldActive) {
                    model.shieldActive = false;
                    model.invulnTimer = kupa.GameConfig.SHIELD_INVULN_DURATION;
                    o.knockAway();
                    kupa.AudioManager.instance.play("shieldBreak");
                    particles.emitBurst(player.x, player.y - 40, 0x38BDF8, 16, 300);
                    particles.emitFloatingText(player.x, player.y - 80, "护盾抵挡!", 0x38BDF8);
                    kupa.EventBus.instance.emit(kupa.GameEvents.SCREEN_SHAKE, 12);
                    kupa.EventBus.instance.emit(kupa.GameEvents.BUFF_UPDATED);
                    continue;
                }
                // 5. 触发死亡
                player.fsm.changeState("DEAD");
                particles.emitBurst(player.x, player.y - 40, 0xEF4444, 18, 320);
                kupa.AudioManager.instance.play("hit");
                kupa.EventBus.instance.emit(kupa.GameEvents.SCREEN_SHAKE, 16);
                onGameOver();
                return;
            }
        };
        /** 处理收集金币/星星/道具的数值与特效反馈 */
        PhysicsSystem.prototype.handleCollect = function (c, model, generator, particles) {
            if (c.kind === "COIN") {
                var pts = model.addCoin(10, false);
                particles.emitBurst(c.x, c.y, 0xFDE047, 6, 150);
                kupa.AudioManager.instance.play("coin");
                if (model.combo > 0 && model.combo % 10 === 0) {
                    particles.emitFloatingText(c.x, c.y - 20, model.combo + " 连击!", 0xFDE047);
                }
                else if (pts > 10) {
                    particles.emitFloatingText(c.x, c.y - 12, "+" + pts, 0xFEF08A);
                }
            }
            else if (c.kind === "STAR") {
                var pts = model.addCoin(30, true);
                particles.emitBurst(c.x, c.y, 0x38BDF8, 9, 200);
                particles.emitFloatingText(c.x, c.y - 18, "+" + pts, 0x38BDF8);
                kupa.AudioManager.instance.play("star");
            }
            else if (c.kind === "MAGNET") {
                model.magnetTimer = kupa.GameConfig.MAGNET_DURATION;
                particles.emitBurst(c.x, c.y, 0xEF4444, 12, 220);
                particles.emitFloatingText(c.x, c.y - 24, "聚宝吸金!", 0xFCA5A5);
                kupa.AudioManager.instance.play("powerup");
                kupa.EventBus.instance.emit(kupa.GameEvents.BUFF_UPDATED);
            }
            else if (c.kind === "SHIELD") {
                model.shieldActive = true;
                particles.emitBurst(c.x, c.y, 0xFACC15, 12, 220);
                particles.emitFloatingText(c.x, c.y - 24, "八卦金盾!", 0xFDE047);
                kupa.AudioManager.instance.play("powerup");
                kupa.EventBus.instance.emit(kupa.GameEvents.BUFF_UPDATED);
            }
            else if (c.kind === "DASH") {
                model.dashTimer = kupa.GameConfig.DASH_DURATION;
                generator.clearObstaclesAhead();
                particles.emitBurst(c.x, c.y, 0xF97316, 14, 260);
                particles.emitFloatingText(c.x, c.y - 24, "神行千里!", 0xFDBA74);
                kupa.AudioManager.instance.play("powerup");
                kupa.EventBus.instance.emit(kupa.GameEvents.BUFF_UPDATED);
            }
        };
        return PhysicsSystem;
    }());
    kupa.PhysicsSystem = PhysicsSystem;
})(kupa || (kupa = {}));
