namespace kupa {

    /**
     * 无尽关卡生成器（System 层）
     *
     * 职责：
     * - 维护前沿生成游标 frontierX，始终保证屏幕右侧外预生成足够长的跑道（STAGE_WIDTH + 340）。
     * - 驱动所有平台、障碍物、收集物向左平移，并在移出屏幕左侧 (-320) 后回收到各自 ObjectPool。
     * - 记录 lastChunkType，避免连续两次生成完全相同的关卡块，提升跑酷节奏多样性。
     */
    export class LevelGenerator {
        private platformLayer: egret.DisplayObjectContainer;
        private entityLayer: egret.DisplayObjectContainer;

        public platformPool: ObjectPool<PlatformEntity>;
        public obstaclePool: ObjectPool<ObstacleEntity>;
        public collectiblePool: ObjectPool<CollectibleEntity>;

        private frontierX: number = 0;
        private lastChunkType: ChunkType | null = null;

        public constructor(
            platformLayer: egret.DisplayObjectContainer,
            entityLayer: egret.DisplayObjectContainer
        ) {
            this.platformLayer = platformLayer;
            this.entityLayer = entityLayer;

            this.platformPool = new ObjectPool<PlatformEntity>(() => new PlatformEntity(), 16);
            this.obstaclePool = new ObjectPool<ObstacleEntity>(() => new ObstacleEntity(), 12);
            this.collectiblePool = new ObjectPool<CollectibleEntity>(() => new CollectibleEntity(), 40);
        }

        /** 清空当前跑道并生成开局安全关卡块 */
        public reset(isFever: boolean = false): void {
            this.platformPool.releaseAll((p) => { if (p.parent) p.parent.removeChild(p); });
            this.obstaclePool.releaseAll((o) => { if (o.parent) o.parent.removeChild(o); });
            this.collectiblePool.releaseAll((c) => { if (c.parent) c.parent.removeChild(c); });

            this.frontierX = 0;
            this.lastChunkType = null;
            this.spawnChunk(LevelData.SAFE_START_CHUNK, isFever);
            this.fillAhead(0, isFever);
        }

        /** 每帧推进世界滚动、回收离屏实体并补充前方关卡块 */
        public update(dt: number, scrollDx: number, model: GameModel, playerX: number, playerY: number): void {
            this.frontierX -= scrollDx;

            const platforms = this.platformPool.getActive();
            for (let i = platforms.length - 1; i >= 0; i--) {
                const p = platforms[i];
                p.x -= scrollDx;
                p.updateSpring(dt);
                if (p.x + p.entityWidth < -320) {
                    if (p.parent) p.parent.removeChild(p);
                    this.platformPool.release(p);
                }
            }

            const obstacles = this.obstaclePool.getActive();
            for (let i = obstacles.length - 1; i >= 0; i--) {
                const o = obstacles[i];
                o.updateObstacle(dt, scrollDx);
                if (o.x < -320 || o.y > GameConfig.STAGE_HEIGHT + 240) {
                    if (o.parent) o.parent.removeChild(o);
                    this.obstaclePool.release(o);
                }
            }

            const magnetOn = model.magnetTimer > 0 || model.isFever;
            const collectibles = this.collectiblePool.getActive();
            for (let i = collectibles.length - 1; i >= 0; i--) {
                const c = collectibles[i];
                c.updateCollectible(dt, scrollDx, magnetOn, playerX, playerY - 40);
                if (c.collected || c.x < -320) {
                    if (c.parent) c.parent.removeChild(c);
                    this.collectiblePool.release(c);
                }
            }

            this.fillAhead(model.distanceMeters, model.isFever);
        }

        /** 击飞前方所有障碍物（用于触发极速冲刺或 Fever 模式的清屏爽感） */
        public clearObstaclesAhead(): void {
            const obstacles = this.obstaclePool.getActive();
            for (let i = 0; i < obstacles.length; i++) {
                const o = obstacles[i];
                if (!o.knockedOut && o.x > GameConfig.PLAYER_X - 60) {
                    o.knockAway();
                }
            }
        }

        /** 按距离难度分级填满屏幕前方跑道 */
        private fillAhead(distanceMeters: number, isFever: boolean): void {
            const difficulty = distanceMeters > 800 ? 2 : (distanceMeters > 300 ? 1 : 0);
            while (this.frontierX < GameConfig.STAGE_WIDTH + 340) {
                const blueprint = isFever
                    ? LevelData.FEVER_CHUNK
                    : LevelData.pickChunk(difficulty, this.lastChunkType);
                this.spawnChunk(blueprint, isFever);
            }
        }

        /** 根据蓝图在 frontierX 处实例化平台、障碍物与收集物 */
        private spawnChunk(blueprint: ChunkBlueprint, isFever: boolean): void {
            const baseX = this.frontierX;
            const gy = GameConfig.groundY;

            for (let i = 0; i < blueprint.platforms.length; i++) {
                const pd = blueprint.platforms[i];
                const p = this.platformPool.acquire();
                p.setup(baseX + pd.x, gy + pd.offsetY, pd.width, pd.kind, isFever);
                this.platformLayer.addChild(p);
            }

            for (let i = 0; i < blueprint.obstacles.length; i++) {
                const od = blueprint.obstacles[i];
                const o = this.obstaclePool.acquire();
                o.setup(baseX + od.x, gy + od.offsetY, od.kind, od.patrolRange || 50);
                this.entityLayer.addChild(o);
            }

            for (let i = 0; i < blueprint.collectibles.length; i++) {
                const cd = blueprint.collectibles[i];
                const c = this.collectiblePool.acquire();
                c.setup(baseX + cd.x, gy + cd.offsetY, cd.kind);
                this.entityLayer.addChild(c);
            }

            this.lastChunkType = blueprint.type;
            this.frontierX += blueprint.width;
        }
    }
}
