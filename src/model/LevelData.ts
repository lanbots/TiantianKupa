namespace kupa {

    export type PlatformKind = "GROUND" | "FLOATING" | "SPRING";
    export type ObstacleKind = "BARRIER" | "OVERHEAD" | "MONSTER" | "MISSILE";
    export type CollectibleKind = "COIN" | "STAR" | "MAGNET" | "SHIELD" | "DASH";

    export type ChunkType =
        "SAFE_START" |
        "FLAT_COIN_ARC" |
        "DOUBLE_JUMP_GAP" |
        "SLIDE_TUNNEL" |
        "HIGH_LOW_SPLIT" |
        "SPRING_SKY_BONUS" |
        "MONSTER_STOMP" |
        "MISSILE_RUN" |
        "STAIR_PLATFORMS" |
        "SLIDE_AND_JUMP_COMBO" |
        "FEVER_RAIN";

    /** 关卡块内单个平台定义（offsetY 为相对 GameConfig.groundY 的偏移量） */
    export interface PlatformDef {
        x: number;
        offsetY: number;
        width: number;
        kind: PlatformKind;
    }

    /** 关卡块内单个障碍物定义 */
    export interface ObstacleDef {
        x: number;
        offsetY: number;
        kind: ObstacleKind;
        patrolRange?: number;
    }

    /** 关卡块内单个收集物/道具定义 */
    export interface CollectibleDef {
        x: number;
        offsetY: number;
        kind: CollectibleKind;
    }

    /** 关卡块蓝图（Chunk Blueprint）：一组经过物理可达性验证的跑道片段 */
    export interface ChunkBlueprint {
        type: ChunkType;
        width: number;
        minDifficulty: number;
        platforms: PlatformDef[];
        obstacles: ObstacleDef[];
        collectibles: CollectibleDef[];
    }

    /**
     * 关卡块蓝图库（Model 层）
     *
     * 设计要点：
     * - 采用相对地面高度 offsetY（0 表示地面，负值表示上方），确保在 720×1280～1560 任意屏幕高度下严丝合缝。
     * - 按 minDifficulty（0/1/2）分级，随奔跑距离解锁更复杂的障碍组合。
     */
    export class LevelData {

        /** 开局安全跑道：无任何障碍，引导玩家熟悉金币收集与跳跃 */
        public static readonly SAFE_START_CHUNK: ChunkBlueprint = {
            type: "SAFE_START",
            width: 820,
            minDifficulty: 0,
            platforms: [
                { x: 0, offsetY: 0, width: 820, kind: "GROUND" }
            ],
            obstacles: [],
            collectibles: [
                { x: 300, offsetY: -45, kind: "COIN" },
                { x: 350, offsetY: -45, kind: "COIN" },
                { x: 400, offsetY: -45, kind: "COIN" },
                { x: 450, offsetY: -45, kind: "STAR" },
                { x: 600, offsetY: -95, kind: "COIN" },
                { x: 650, offsetY: -125, kind: "COIN" },
                { x: 700, offsetY: -95, kind: "COIN" }
            ]
        };

        /** 超级奖励 (Fever) 专属福利跑道：双层密集金币与星星，无障碍 */
        public static readonly FEVER_CHUNK: ChunkBlueprint = {
            type: "FEVER_RAIN",
            width: 680,
            minDifficulty: 0,
            platforms: [
                { x: 0, offsetY: 0, width: 680, kind: "GROUND" },
                { x: 80, offsetY: -165, width: 520, kind: "FLOATING" }
            ],
            obstacles: [],
            collectibles: [
                { x: 60, offsetY: -50, kind: "COIN" },
                { x: 115, offsetY: -50, kind: "COIN" },
                { x: 170, offsetY: -50, kind: "STAR" },
                { x: 225, offsetY: -50, kind: "COIN" },
                { x: 280, offsetY: -50, kind: "COIN" },
                { x: 335, offsetY: -50, kind: "STAR" },
                { x: 390, offsetY: -50, kind: "COIN" },
                { x: 445, offsetY: -50, kind: "COIN" },
                { x: 500, offsetY: -50, kind: "STAR" },
                { x: 555, offsetY: -50, kind: "COIN" },
                { x: 610, offsetY: -50, kind: "COIN" },

                { x: 115, offsetY: -215, kind: "STAR" },
                { x: 175, offsetY: -215, kind: "COIN" },
                { x: 235, offsetY: -215, kind: "COIN" },
                { x: 295, offsetY: -215, kind: "STAR" },
                { x: 355, offsetY: -215, kind: "COIN" },
                { x: 415, offsetY: -215, kind: "COIN" },
                { x: 475, offsetY: -215, kind: "STAR" },
                { x: 535, offsetY: -215, kind: "COIN" }
            ]
        };

        /** 常规随机拼接关卡块库 */
        public static readonly CHUNKS: ChunkBlueprint[] = [
            // 1. 平地障碍 + 抛物线金币
            {
                type: "FLAT_COIN_ARC",
                width: 720,
                minDifficulty: 0,
                platforms: [
                    { x: 0, offsetY: 0, width: 720, kind: "GROUND" }
                ],
                obstacles: [
                    { x: 250, offsetY: 0, kind: "BARRIER" },
                    { x: 530, offsetY: 0, kind: "BARRIER" }
                ],
                collectibles: [
                    { x: 185, offsetY: -85, kind: "COIN" },
                    { x: 230, offsetY: -135, kind: "COIN" },
                    { x: 270, offsetY: -150, kind: "STAR" },
                    { x: 315, offsetY: -135, kind: "COIN" },
                    { x: 470, offsetY: -90, kind: "COIN" },
                    { x: 530, offsetY: -145, kind: "COIN" },
                    { x: 590, offsetY: -90, kind: "COIN" }
                ]
            },

            // 2. 断崖二段跳 + 空中平台
            {
                type: "DOUBLE_JUMP_GAP",
                width: 760,
                minDifficulty: 0,
                platforms: [
                    { x: 0, offsetY: 0, width: 230, kind: "GROUND" },
                    { x: 325, offsetY: -95, width: 175, kind: "FLOATING" },
                    { x: 565, offsetY: 0, width: 195, kind: "GROUND" }
                ],
                obstacles: [],
                collectibles: [
                    { x: 260, offsetY: -125, kind: "COIN" },
                    { x: 300, offsetY: -155, kind: "COIN" },
                    { x: 365, offsetY: -145, kind: "COIN" },
                    { x: 412, offsetY: -145, kind: "STAR" },
                    { x: 460, offsetY: -145, kind: "COIN" },
                    { x: 525, offsetY: -115, kind: "COIN" },
                    { x: 635, offsetY: -45, kind: "COIN" },
                    { x: 685, offsetY: -45, kind: "COIN" }
                ]
            },

            // 3. 激光滑铲通道
            {
                type: "SLIDE_TUNNEL",
                width: 740,
                minDifficulty: 0,
                platforms: [
                    { x: 0, offsetY: 0, width: 740, kind: "GROUND" }
                ],
                obstacles: [
                    { x: 250, offsetY: -52, kind: "OVERHEAD" },
                    { x: 500, offsetY: -52, kind: "OVERHEAD" }
                ],
                collectibles: [
                    { x: 180, offsetY: -30, kind: "COIN" },
                    { x: 230, offsetY: -30, kind: "COIN" },
                    { x: 280, offsetY: -30, kind: "STAR" },
                    { x: 430, offsetY: -30, kind: "COIN" },
                    { x: 480, offsetY: -30, kind: "COIN" },
                    { x: 530, offsetY: -30, kind: "STAR" },
                    { x: 580, offsetY: -30, kind: "COIN" }
                ]
            },

            // 4. 高低双路线（高空福利台 + 地面路障）
            {
                type: "HIGH_LOW_SPLIT",
                width: 820,
                minDifficulty: 0,
                platforms: [
                    { x: 0, offsetY: 0, width: 820, kind: "GROUND" },
                    { x: 190, offsetY: -125, width: 180, kind: "FLOATING" },
                    { x: 420, offsetY: -195, width: 220, kind: "FLOATING" }
                ],
                obstacles: [
                    { x: 350, offsetY: 0, kind: "BARRIER" },
                    { x: 660, offsetY: 0, kind: "BARRIER" }
                ],
                collectibles: [
                    { x: 230, offsetY: -170, kind: "COIN" },
                    { x: 280, offsetY: -170, kind: "COIN" },
                    { x: 330, offsetY: -170, kind: "COIN" },
                    { x: 460, offsetY: -245, kind: "STAR" },
                    { x: 515, offsetY: -245, kind: "SHIELD" },
                    { x: 570, offsetY: -245, kind: "STAR" }
                ]
            },

            // 5. 弹簧跳板冲天奖励
            {
                type: "SPRING_SKY_BONUS",
                width: 840,
                minDifficulty: 0,
                platforms: [
                    { x: 0, offsetY: 0, width: 320, kind: "GROUND" },
                    { x: 180, offsetY: 0, width: 65, kind: "SPRING" },
                    { x: 360, offsetY: -220, width: 260, kind: "FLOATING" },
                    { x: 590, offsetY: 0, width: 250, kind: "GROUND" }
                ],
                obstacles: [],
                collectibles: [
                    { x: 255, offsetY: -160, kind: "COIN" },
                    { x: 300, offsetY: -230, kind: "COIN" },
                    { x: 400, offsetY: -270, kind: "STAR" },
                    { x: 455, offsetY: -270, kind: "COIN" },
                    { x: 510, offsetY: -270, kind: "MAGNET" },
                    { x: 565, offsetY: -270, kind: "STAR" },
                    { x: 690, offsetY: -45, kind: "COIN" },
                    { x: 745, offsetY: -45, kind: "COIN" }
                ]
            },

            // 6. 可踩踏小怪兽
            {
                type: "MONSTER_STOMP",
                width: 760,
                minDifficulty: 1,
                platforms: [
                    { x: 0, offsetY: 0, width: 760, kind: "GROUND" }
                ],
                obstacles: [
                    { x: 290, offsetY: 0, kind: "MONSTER", patrolRange: 45 },
                    { x: 570, offsetY: 0, kind: "MONSTER", patrolRange: 50 }
                ],
                collectibles: [
                    { x: 245, offsetY: -120, kind: "COIN" },
                    { x: 290, offsetY: -140, kind: "STAR" },
                    { x: 335, offsetY: -120, kind: "COIN" },
                    { x: 440, offsetY: -45, kind: "COIN" },
                    { x: 570, offsetY: -140, kind: "STAR" }
                ]
            },

            // 7. 导弹预警通道 + 冲刺道具
            {
                type: "MISSILE_RUN",
                width: 800,
                minDifficulty: 1,
                platforms: [
                    { x: 0, offsetY: 0, width: 800, kind: "GROUND" },
                    { x: 240, offsetY: -135, width: 175, kind: "FLOATING" }
                ],
                obstacles: [
                    { x: 600, offsetY: -62, kind: "MISSILE" }
                ],
                collectibles: [
                    { x: 280, offsetY: -180, kind: "COIN" },
                    { x: 328, offsetY: -180, kind: "DASH" },
                    { x: 376, offsetY: -180, kind: "COIN" },
                    { x: 490, offsetY: -45, kind: "COIN" },
                    { x: 540, offsetY: -45, kind: "COIN" },
                    { x: 660, offsetY: -130, kind: "STAR" }
                ]
            },

            // 8. 阶梯悬浮平台
            {
                type: "STAIR_PLATFORMS",
                width: 860,
                minDifficulty: 1,
                platforms: [
                    { x: 0, offsetY: 0, width: 185, kind: "GROUND" },
                    { x: 245, offsetY: -85, width: 155, kind: "FLOATING" },
                    { x: 440, offsetY: -170, width: 155, kind: "FLOATING" },
                    { x: 640, offsetY: 0, width: 220, kind: "GROUND" }
                ],
                obstacles: [],
                collectibles: [
                    { x: 295, offsetY: -135, kind: "COIN" },
                    { x: 345, offsetY: -135, kind: "COIN" },
                    { x: 490, offsetY: -220, kind: "STAR" },
                    { x: 540, offsetY: -220, kind: "COIN" },
                    { x: 600, offsetY: -135, kind: "COIN" },
                    { x: 710, offsetY: -45, kind: "STAR" },
                    { x: 760, offsetY: -45, kind: "COIN" }
                ]
            },

            // 9. 滑铲接跳跃连招（进阶）
            {
                type: "SLIDE_AND_JUMP_COMBO",
                width: 840,
                minDifficulty: 2,
                platforms: [
                    { x: 0, offsetY: 0, width: 840, kind: "GROUND" }
                ],
                obstacles: [
                    { x: 220, offsetY: -52, kind: "OVERHEAD" },
                    { x: 430, offsetY: 0, kind: "BARRIER" },
                    { x: 660, offsetY: 0, kind: "MONSTER", patrolRange: 40 }
                ],
                collectibles: [
                    { x: 180, offsetY: -30, kind: "COIN" },
                    { x: 225, offsetY: -30, kind: "COIN" },
                    { x: 270, offsetY: -30, kind: "COIN" },
                    { x: 390, offsetY: -110, kind: "COIN" },
                    { x: 430, offsetY: -150, kind: "STAR" },
                    { x: 470, offsetY: -110, kind: "COIN" },
                    { x: 660, offsetY: -140, kind: "STAR" }
                ]
            }
        ];

        /**
         * 根据当前难度随机选取下一个关卡块（避免连续两次抽到相同类型）
         * @param difficulty  当前难度等级（0 / 1 / 2）
         * @param excludeType 上一个生成的关卡块类型
         */
        public static pickChunk(difficulty: number, excludeType?: ChunkType | null): ChunkBlueprint {
            const candidates: ChunkBlueprint[] = [];
            for (let i = 0; i < LevelData.CHUNKS.length; i++) {
                const chunk = LevelData.CHUNKS[i];
                if (chunk.minDifficulty <= difficulty && chunk.type !== excludeType) {
                    candidates.push(chunk);
                }
            }
            if (candidates.length === 0) {
                return LevelData.CHUNKS[0];
            }
            const idx = Math.floor(Math.random() * candidates.length);
            return candidates[idx];
        }
    }
}
