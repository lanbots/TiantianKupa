namespace kupa {

    /**
     * 游戏主控制器（Scene / Controller 层）
     *
     * 职责：
     * - 协调 Model、System、Entity 与 EUI View 的初始化、事件连接和生命周期。
     * - 使用 StateMachine<GameStateType> 统一驱动 READY / PLAYING / PAUSED / GAME_OVER 四大宏观状态。
     * - 驱动 ENTER_FRAME 主循环，并对帧间隔 dt 做上限钳位 (<= 0.05s)，防止切后台或卡顿时物理穿模。
     */
    export class GameController {
        private scene: GameScene;
        private model: GameModel;
        private gameFsm: StateMachine<GameStateType>;
        private player: Player;
        private parallax: ParallaxBackground;
        private generator: LevelGenerator;
        private physics: PhysicsSystem;
        private buffSystem: BuffSystem;
        private particles: ParticleSystem;
        private cameraFx: CameraEffectSystem;
        private input: InputSystem;

        private hudView: HudView;
        private startView: StartView;
        private pauseView: PauseView;
        private gameOverView: GameOverView;

        private lastTimeMs: number = 0;

        public constructor(scene: GameScene) {
            this.scene = scene;
            this.model = new GameModel();
            this.gameFsm = new StateMachine<GameStateType>("READY");
            this.physics = new PhysicsSystem();
            this.buffSystem = new BuffSystem();
        }

        /** 装配场景各层对象、注册宏观状态机与全局事件，并进入首页待机状态 */
        public init(): void {
            this.parallax = new ParallaxBackground();
            this.scene.bgLayer.addChild(this.parallax);

            this.generator = new LevelGenerator(this.scene.platformLayer, this.scene.entityLayer);
            this.player = new Player();
            this.scene.playerLayer.addChild(this.player);

            this.particles = new ParticleSystem(this.scene.fxLayer);
            this.cameraFx = new CameraEffectSystem(this.scene.worldLayer, this.scene.fxLayer);

            this.input = new InputSystem({
                onJumpPress: () => this.handleJumpPress(),
                onJumpRelease: () => this.handleJumpRelease(),
                onSlideChange: (held: boolean) => this.handleSlideChange(held),
                onPauseToggle: () => this.handlePauseToggle(),
                onConfirm: () => this.handleConfirmKey()
            });
            this.input.bindTouchArea(this.scene);

            this.hudView = new HudView(
                () => this.handleJumpPress(),
                () => this.handleJumpRelease(),
                (held: boolean) => this.handleSlideChange(held),
                () => this.handlePauseToggle(),
                () => this.handleToggleMute()
            );
            this.scene.uiLayer.addChild(this.hudView);

            this.startView = new StartView(
                () => this.startGame(),
                () => this.handleToggleMute()
            );
            this.scene.uiLayer.addChild(this.startView);

            this.pauseView = new PauseView(
                () => this.resumeGame(),
                () => this.startGame(),
                () => this.goHome()
            );
            this.scene.uiLayer.addChild(this.pauseView);

            this.gameOverView = new GameOverView(
                () => this.startGame(),
                () => this.goHome()
            );
            this.scene.uiLayer.addChild(this.gameOverView);

            this.setupGameFsm();

            EventBus.instance.on(GameEvents.MISSILE_WARNING, this.onMissileWarning, this);
            EventBus.instance.on(GameEvents.SCREEN_SHAKE, this.onScreenShake, this);

            this.goHome();

            this.lastTimeMs = egret.getTimer();
            this.scene.addEventListener(egret.Event.ENTER_FRAME, this.onEnterFrame, this);
        }

        /** 注册宏观游戏状态机（READY / PLAYING / PAUSED / GAME_OVER） */
        private setupGameFsm(): void {
            this.gameFsm.register("READY", {
                onEnter: () => {
                    this.model.gameState = "READY";
                    this.model.resetRun();
                    this.player.resetPlayer();
                    this.generator.reset(false);
                    this.particles.clear();
                    this.cameraFx.reset();

                    this.startView.refresh();
                    this.startView.visible = true;
                    this.hudView.visible = false;
                    this.pauseView.visible = false;
                    this.gameOverView.visible = false;
                    EventBus.instance.emit(GameEvents.STATE_CHANGED, "READY");
                },
                onUpdate: (dt: number) => {
                    // 首页待机：角色沿跑道匀速奔跑预览
                    const idleDx = 180 * dt;
                    this.parallax.update(dt, idleDx, 0, false);
                    this.player.updateVisuals(dt);
                }
            });

            this.gameFsm.register("PLAYING", {
                onEnter: (prev: string) => {
                    this.model.gameState = "PLAYING";
                    if (prev !== "PAUSED") {
                        AudioManager.instance.unlock();
                        this.model.resetRun();
                        this.player.resetPlayer();
                        this.generator.reset(false);
                        this.particles.clear();
                        this.cameraFx.reset();
                        this.hudView.update(0, this.model);
                    }
                    this.startView.visible = false;
                    this.pauseView.visible = false;
                    this.gameOverView.visible = false;
                    this.hudView.visible = true;
                    this.hudView.refreshMuteLabel();
                    this.lastTimeMs = egret.getTimer();
                    EventBus.instance.emit(GameEvents.STATE_CHANGED, "PLAYING");
                },
                onUpdate: (dt: number) => {
                    this.buffSystem.update(dt, this.model, this.generator, this.particles, this.player);

                    const scrollDx = this.model.currentSpeed * dt;
                    this.model.addDistance(scrollDx);

                    this.parallax.update(dt, scrollDx, this.model.distanceMeters, this.model.isFever);
                    this.generator.update(dt, scrollDx, this.model, this.player.x, this.player.y);

                    this.physics.update(dt, this.player, this.model, this.generator, this.particles, () => {
                        this.triggerGameOver();
                    });

                    this.player.updateVisuals(dt, this.model.currentSpeed / GameConfig.BASE_SPEED);
                    this.player.updateBuffVisuals(
                        this.model.shieldActive,
                        this.model.magnetTimer > 0,
                        this.model.dashTimer > 0 || this.model.isFever,
                        this.model.invulnTimer > 0,
                        dt
                    );

                    this.particles.update(dt);
                    this.cameraFx.update(dt, this.model.dashTimer > 0 || this.model.isFever, this.model.isFever);
                    this.hudView.update(dt, this.model);
                }
            });

            this.gameFsm.register("PAUSED", {
                onEnter: () => {
                    this.model.gameState = "PAUSED";
                    this.pauseView.visible = true;
                    this.pauseView.playShowAnim();
                    EventBus.instance.emit(GameEvents.STATE_CHANGED, "PAUSED");
                }
            });

            this.gameFsm.register("GAME_OVER", {
                onEnter: () => {
                    this.model.gameState = "GAME_OVER";
                    this.model.commitRecord();
                    this.gameOverView.showResult(this.model);
                    this.gameOverView.visible = true;
                    this.hudView.visible = false;
                    EventBus.instance.emit(GameEvents.STATE_CHANGED, "GAME_OVER");
                },
                onUpdate: (dt: number) => {
                    this.particles.update(dt);
                    this.cameraFx.update(dt, false, false);
                }
            });
        }

        private onMissileWarning(y: number): void {
            this.hudView.showWarning(y);
        }

        private onScreenShake(intensity: number): void {
            this.cameraFx.triggerShake(intensity);
        }

        /** 返回主页待机界面 */
        public goHome(): void {
            this.gameFsm.changeState("READY", true);
        }

        /** 开始或重新开始一局游戏 */
        public startGame(): void {
            this.gameFsm.changeState("PLAYING", true);
        }

        /** 暂停当前游戏 */
        public pauseGame(): void {
            if (this.gameFsm.currentState === "PLAYING") {
                this.gameFsm.changeState("PAUSED");
            }
        }

        /** 从暂停恢复游戏 */
        public resumeGame(): void {
            if (this.gameFsm.currentState === "PAUSED") {
                this.gameFsm.changeState("PLAYING");
            }
        }

        /** 触发结算 */
        private triggerGameOver(): void {
            if (this.gameFsm.currentState !== "GAME_OVER") {
                this.gameFsm.changeState("GAME_OVER");
            }
        }

        private handleJumpPress(): void {
            AudioManager.instance.unlock();
            if (this.gameFsm.currentState === "PLAYING") {
                this.physics.requestJump(this.player);
            }
        }

        private handleJumpRelease(): void {
            if (this.gameFsm.currentState === "PLAYING") {
                this.physics.releaseJump(this.player);
            }
        }

        private handleSlideChange(held: boolean): void {
            if (this.gameFsm.currentState === "PLAYING") {
                this.physics.setSlide(this.player, held);
            }
        }

        private handlePauseToggle(): void {
            if (this.gameFsm.currentState === "PLAYING") {
                this.pauseGame();
            } else if (this.gameFsm.currentState === "PAUSED") {
                this.resumeGame();
            }
        }

        private handleConfirmKey(): void {
            if (this.gameFsm.currentState === "READY" || this.gameFsm.currentState === "GAME_OVER") {
                this.startGame();
            } else if (this.gameFsm.currentState === "PAUSED") {
                this.resumeGame();
            }
        }

        private handleToggleMute(): void {
            AudioManager.instance.toggleMute();
            this.hudView.refreshMuteLabel();
            this.startView.refresh();
        }

        /** Egret 每帧心跳回调 */
        private onEnterFrame(): void {
            const now = egret.getTimer();
            let dt = (now - this.lastTimeMs) / 1000;
            this.lastTimeMs = now;
            if (dt > 0.05) {
                dt = 0.05;
            }
            if (dt <= 0) {
                return;
            }
            this.gameFsm.update(dt);
        }

        /** 舞台分辨率变化时同步重排视差背景与待机跑道 */
        public relayout(): void {
            if (this.parallax) this.parallax.relayout();
            if (this.gameFsm.currentState === "READY") {
                this.player.resetPlayer();
                this.generator.reset(false);
            }
        }

        /** 销毁监听器释放资源 */
        public dispose(): void {
            this.scene.removeEventListener(egret.Event.ENTER_FRAME, this.onEnterFrame, this);
            EventBus.instance.off(GameEvents.MISSILE_WARNING, this.onMissileWarning, this);
            EventBus.instance.off(GameEvents.SCREEN_SHAKE, this.onScreenShake, this);
            this.input.dispose();
        }
    }
}
