var kupa;
(function (kupa) {
    /**
     * 游戏主控制器（Scene / Controller 层）
     *
     * 职责：
     * - 协调 Model、System、Entity 与 EUI View 的初始化、事件连接和生命周期。
     * - 使用 StateMachine<GameStateType> 统一驱动 READY / PLAYING / PAUSED / GAME_OVER 四大宏观状态。
     * - 驱动 ENTER_FRAME 主循环，并对帧间隔 dt 做上限钳位 (<= 0.05s)，防止切后台或卡顿时物理穿模。
     */
    var GameController = /** @class */ (function () {
        function GameController(scene) {
            this.lastTimeMs = 0;
            this.scene = scene;
            this.model = new kupa.GameModel();
            this.gameFsm = new kupa.StateMachine("READY");
            this.physics = new kupa.PhysicsSystem();
            this.buffSystem = new kupa.BuffSystem();
        }
        /** 装配场景各层对象、注册宏观状态机与全局事件，并进入首页待机状态 */
        GameController.prototype.init = function () {
            var _this = this;
            this.parallax = new kupa.ParallaxBackground();
            this.scene.bgLayer.addChild(this.parallax);
            this.generator = new kupa.LevelGenerator(this.scene.platformLayer, this.scene.entityLayer);
            this.player = new kupa.Player();
            this.scene.playerLayer.addChild(this.player);
            this.particles = new kupa.ParticleSystem(this.scene.fxLayer);
            this.cameraFx = new kupa.CameraEffectSystem(this.scene.worldLayer, this.scene.fxLayer);
            this.input = new kupa.InputSystem({
                onJumpPress: function () { return _this.handleJumpPress(); },
                onJumpRelease: function () { return _this.handleJumpRelease(); },
                onSlideChange: function (held) { return _this.handleSlideChange(held); },
                onPauseToggle: function () { return _this.handlePauseToggle(); },
                onConfirm: function () { return _this.handleConfirmKey(); }
            });
            this.input.bindTouchArea(this.scene);
            this.hudView = new kupa.HudView(function () { return _this.handleJumpPress(); }, function () { return _this.handleJumpRelease(); }, function (held) { return _this.handleSlideChange(held); }, function () { return _this.handlePauseToggle(); }, function () { return _this.handleToggleMute(); });
            this.scene.uiLayer.addChild(this.hudView);
            this.startView = new kupa.StartView(function () { return _this.startGame(); }, function () { return _this.handleToggleMute(); });
            this.scene.uiLayer.addChild(this.startView);
            this.pauseView = new kupa.PauseView(function () { return _this.resumeGame(); }, function () { return _this.startGame(); }, function () { return _this.goHome(); });
            this.scene.uiLayer.addChild(this.pauseView);
            this.gameOverView = new kupa.GameOverView(function () { return _this.startGame(); }, function () { return _this.goHome(); });
            this.scene.uiLayer.addChild(this.gameOverView);
            this.setupGameFsm();
            kupa.EventBus.instance.on(kupa.GameEvents.MISSILE_WARNING, this.onMissileWarning, this);
            kupa.EventBus.instance.on(kupa.GameEvents.SCREEN_SHAKE, this.onScreenShake, this);
            this.goHome();
            this.lastTimeMs = egret.getTimer();
            this.scene.addEventListener(egret.Event.ENTER_FRAME, this.onEnterFrame, this);
        };
        /** 注册宏观游戏状态机（READY / PLAYING / PAUSED / GAME_OVER） */
        GameController.prototype.setupGameFsm = function () {
            var _this = this;
            this.gameFsm.register("READY", {
                onEnter: function () {
                    _this.model.gameState = "READY";
                    _this.model.resetRun();
                    _this.player.resetPlayer();
                    _this.generator.reset(false);
                    _this.particles.clear();
                    _this.cameraFx.reset();
                    _this.startView.refresh();
                    _this.startView.visible = true;
                    _this.hudView.visible = false;
                    _this.pauseView.visible = false;
                    _this.gameOverView.visible = false;
                    kupa.EventBus.instance.emit(kupa.GameEvents.STATE_CHANGED, "READY");
                },
                onUpdate: function (dt) {
                    // 首页待机：角色沿跑道匀速奔跑预览
                    var idleDx = 180 * dt;
                    _this.parallax.update(dt, idleDx, 0, false);
                    _this.player.updateVisuals(dt);
                }
            });
            this.gameFsm.register("PLAYING", {
                onEnter: function (prev) {
                    _this.model.gameState = "PLAYING";
                    if (prev !== "PAUSED") {
                        kupa.AudioManager.instance.unlock();
                        _this.model.resetRun();
                        _this.player.resetPlayer();
                        _this.generator.reset(false);
                        _this.particles.clear();
                        _this.cameraFx.reset();
                        _this.hudView.update(0, _this.model);
                    }
                    _this.startView.visible = false;
                    _this.pauseView.visible = false;
                    _this.gameOverView.visible = false;
                    _this.hudView.visible = true;
                    _this.hudView.refreshMuteLabel();
                    _this.lastTimeMs = egret.getTimer();
                    kupa.EventBus.instance.emit(kupa.GameEvents.STATE_CHANGED, "PLAYING");
                },
                onUpdate: function (dt) {
                    _this.buffSystem.update(dt, _this.model, _this.generator, _this.particles, _this.player);
                    var scrollDx = _this.model.currentSpeed * dt;
                    _this.model.addDistance(scrollDx);
                    _this.parallax.update(dt, scrollDx, _this.model.distanceMeters, _this.model.isFever);
                    _this.generator.update(dt, scrollDx, _this.model, _this.player.x, _this.player.y);
                    _this.physics.update(dt, _this.player, _this.model, _this.generator, _this.particles, function () {
                        _this.triggerGameOver();
                    });
                    _this.player.updateVisuals(dt, _this.model.currentSpeed / kupa.GameConfig.BASE_SPEED);
                    _this.player.updateBuffVisuals(_this.model.shieldActive, _this.model.magnetTimer > 0, _this.model.dashTimer > 0 || _this.model.isFever, _this.model.invulnTimer > 0, dt);
                    _this.particles.update(dt);
                    _this.cameraFx.update(dt, _this.model.dashTimer > 0 || _this.model.isFever, _this.model.isFever);
                    _this.hudView.update(dt, _this.model);
                }
            });
            this.gameFsm.register("PAUSED", {
                onEnter: function () {
                    _this.model.gameState = "PAUSED";
                    _this.pauseView.visible = true;
                    _this.pauseView.playShowAnim();
                    kupa.EventBus.instance.emit(kupa.GameEvents.STATE_CHANGED, "PAUSED");
                }
            });
            this.gameFsm.register("GAME_OVER", {
                onEnter: function () {
                    _this.model.gameState = "GAME_OVER";
                    _this.model.commitRecord();
                    _this.gameOverView.showResult(_this.model);
                    _this.gameOverView.visible = true;
                    _this.hudView.visible = false;
                    kupa.EventBus.instance.emit(kupa.GameEvents.STATE_CHANGED, "GAME_OVER");
                },
                onUpdate: function (dt) {
                    _this.particles.update(dt);
                    _this.cameraFx.update(dt, false, false);
                }
            });
        };
        GameController.prototype.onMissileWarning = function (y) {
            this.hudView.showWarning(y);
        };
        GameController.prototype.onScreenShake = function (intensity) {
            this.cameraFx.triggerShake(intensity);
        };
        /** 返回主页待机界面 */
        GameController.prototype.goHome = function () {
            this.gameFsm.changeState("READY", true);
        };
        /** 开始或重新开始一局游戏 */
        GameController.prototype.startGame = function () {
            this.gameFsm.changeState("PLAYING", true);
        };
        /** 暂停当前游戏 */
        GameController.prototype.pauseGame = function () {
            if (this.gameFsm.currentState === "PLAYING") {
                this.gameFsm.changeState("PAUSED");
            }
        };
        /** 从暂停恢复游戏 */
        GameController.prototype.resumeGame = function () {
            if (this.gameFsm.currentState === "PAUSED") {
                this.gameFsm.changeState("PLAYING");
            }
        };
        /** 触发结算 */
        GameController.prototype.triggerGameOver = function () {
            if (this.gameFsm.currentState !== "GAME_OVER") {
                this.gameFsm.changeState("GAME_OVER");
            }
        };
        GameController.prototype.handleJumpPress = function () {
            kupa.AudioManager.instance.unlock();
            if (this.gameFsm.currentState === "PLAYING") {
                this.physics.requestJump(this.player);
            }
        };
        GameController.prototype.handleJumpRelease = function () {
            if (this.gameFsm.currentState === "PLAYING") {
                this.physics.releaseJump(this.player);
            }
        };
        GameController.prototype.handleSlideChange = function (held) {
            if (this.gameFsm.currentState === "PLAYING") {
                this.physics.setSlide(this.player, held);
            }
        };
        GameController.prototype.handlePauseToggle = function () {
            if (this.gameFsm.currentState === "PLAYING") {
                this.pauseGame();
            }
            else if (this.gameFsm.currentState === "PAUSED") {
                this.resumeGame();
            }
        };
        GameController.prototype.handleConfirmKey = function () {
            if (this.gameFsm.currentState === "READY" || this.gameFsm.currentState === "GAME_OVER") {
                this.startGame();
            }
            else if (this.gameFsm.currentState === "PAUSED") {
                this.resumeGame();
            }
        };
        GameController.prototype.handleToggleMute = function () {
            kupa.AudioManager.instance.toggleMute();
            this.hudView.refreshMuteLabel();
            this.startView.refresh();
        };
        /** Egret 每帧心跳回调 */
        GameController.prototype.onEnterFrame = function () {
            var now = egret.getTimer();
            var dt = (now - this.lastTimeMs) / 1000;
            this.lastTimeMs = now;
            if (dt > 0.05) {
                dt = 0.05;
            }
            if (dt <= 0) {
                return;
            }
            this.gameFsm.update(dt);
        };
        /** 舞台分辨率变化时同步重排视差背景与待机跑道 */
        GameController.prototype.relayout = function () {
            if (this.parallax)
                this.parallax.relayout();
            if (this.gameFsm.currentState === "READY") {
                this.player.resetPlayer();
                this.generator.reset(false);
            }
        };
        /** 销毁监听器释放资源 */
        GameController.prototype.dispose = function () {
            this.scene.removeEventListener(egret.Event.ENTER_FRAME, this.onEnterFrame, this);
            kupa.EventBus.instance.off(kupa.GameEvents.MISSILE_WARNING, this.onMissileWarning, this);
            kupa.EventBus.instance.off(kupa.GameEvents.SCREEN_SHAKE, this.onScreenShake, this);
            this.input.dispose();
        };
        return GameController;
    }());
    kupa.GameController = GameController;
})(kupa || (kupa = {}));
