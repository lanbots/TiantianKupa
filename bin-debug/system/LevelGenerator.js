var kupa;
(function (kupa) {
    /**
     * 无尽关卡生成器（System 层）
     *
     * 职责：
     * - 维护前沿生成游标 frontierX，始终保证屏幕右侧外预生成足够长的跑道（STAGE_WIDTH + 340）。
     * - 驱动所有平台、障碍物、收集物向左平移，并在移出屏幕左侧 (-320) 后回收到各自 ObjectPool。
     * - 记录 lastChunkType，避免连续两次生成完全相同的关卡块，提升跑酷节奏多样性。
     */
    var LevelGenerator = /** @class */ (function () {
        function LevelGenerator(platformLayer, entityLayer) {
            this.frontierX = 0;
            this.lastChunkType = null;
            this.platformLayer = platformLayer;
            this.entityLayer = entityLayer;
            this.platformPool = new kupa.ObjectPool(function () { return new kupa.PlatformEntity(); }, 16);
            this.obstaclePool = new kupa.ObjectPool(function () { return new kupa.ObstacleEntity(); }, 12);
            this.collectiblePool = new kupa.ObjectPool(function () { return new kupa.CollectibleEntity(); }, 40);
        }
        /** 清空当前跑道并生成开局安全关卡块 */
        LevelGenerator.prototype.reset = function (isFever) {
            if (isFever === void 0) { isFever = false; }
            this.platformPool.releaseAll(function (p) { if (p.parent)
                p.parent.removeChild(p); });
            this.obstaclePool.releaseAll(function (o) { if (o.parent)
                o.parent.removeChild(o); });
            this.collectiblePool.releaseAll(function (c) { if (c.parent)
                c.parent.removeChild(c); });
            this.frontierX = 0;
            this.lastChunkType = null;
            this.spawnChunk(kupa.LevelData.SAFE_START_CHUNK, isFever);
            this.fillAhead(0, isFever);
        };
        /** 每帧推进世界滚动、回收离屏实体并补充前方关卡块 */
        LevelGenerator.prototype.update = function (dt, scrollDx, model, playerX, playerY) {
            this.frontierX -= scrollDx;
            var platforms = this.platformPool.getActive();
            for (var i = platforms.length - 1; i >= 0; i--) {
                var p = platforms[i];
                p.x -= scrollDx;
                p.updateSpring(dt);
                if (p.x + p.entityWidth < -320) {
                    if (p.parent)
                        p.parent.removeChild(p);
                    this.platformPool.release(p);
                }
            }
            var obstacles = this.obstaclePool.getActive();
            for (var i = obstacles.length - 1; i >= 0; i--) {
                var o = obstacles[i];
                o.updateObstacle(dt, scrollDx);
                if (o.x < -320 || o.y > kupa.GameConfig.STAGE_HEIGHT + 240) {
                    if (o.parent)
                        o.parent.removeChild(o);
                    this.obstaclePool.release(o);
                }
            }
            var magnetOn = model.magnetTimer > 0 || model.isFever;
            var collectibles = this.collectiblePool.getActive();
            for (var i = collectibles.length - 1; i >= 0; i--) {
                var c = collectibles[i];
                c.updateCollectible(dt, scrollDx, magnetOn, playerX, playerY - 40);
                if (c.collected || c.x < -320) {
                    if (c.parent)
                        c.parent.removeChild(c);
                    this.collectiblePool.release(c);
                }
            }
            this.fillAhead(model.distanceMeters, model.isFever);
        };
        /** 击飞前方所有障碍物（用于触发极速冲刺或 Fever 模式的清屏爽感） */
        LevelGenerator.prototype.clearObstaclesAhead = function () {
            var obstacles = this.obstaclePool.getActive();
            for (var i = 0; i < obstacles.length; i++) {
                var o = obstacles[i];
                if (!o.knockedOut && o.x > kupa.GameConfig.PLAYER_X - 60) {
                    o.knockAway();
                }
            }
        };
        /** 按距离难度分级填满屏幕前方跑道 */
        LevelGenerator.prototype.fillAhead = function (distanceMeters, isFever) {
            var difficulty = distanceMeters > 800 ? 2 : (distanceMeters > 300 ? 1 : 0);
            while (this.frontierX < kupa.GameConfig.STAGE_WIDTH + 340) {
                var blueprint = isFever
                    ? kupa.LevelData.FEVER_CHUNK
                    : kupa.LevelData.pickChunk(difficulty, this.lastChunkType);
                this.spawnChunk(blueprint, isFever);
            }
        };
        /** 根据蓝图在 frontierX 处实例化平台、障碍物与收集物 */
        LevelGenerator.prototype.spawnChunk = function (blueprint, isFever) {
            var baseX = this.frontierX;
            var gy = kupa.GameConfig.groundY;
            for (var i = 0; i < blueprint.platforms.length; i++) {
                var pd = blueprint.platforms[i];
                var p = this.platformPool.acquire();
                p.setup(baseX + pd.x, gy + pd.offsetY, pd.width, pd.kind, isFever);
                this.platformLayer.addChild(p);
            }
            for (var i = 0; i < blueprint.obstacles.length; i++) {
                var od = blueprint.obstacles[i];
                var o = this.obstaclePool.acquire();
                o.setup(baseX + od.x, gy + od.offsetY, od.kind, od.patrolRange || 50);
                this.entityLayer.addChild(o);
            }
            for (var i = 0; i < blueprint.collectibles.length; i++) {
                var cd = blueprint.collectibles[i];
                var c = this.collectiblePool.acquire();
                c.setup(baseX + cd.x, gy + cd.offsetY, cd.kind);
                this.entityLayer.addChild(c);
            }
            this.lastChunkType = blueprint.type;
            this.frontierX += blueprint.width;
        };
        return LevelGenerator;
    }());
    kupa.LevelGenerator = LevelGenerator;
})(kupa || (kupa = {}));
