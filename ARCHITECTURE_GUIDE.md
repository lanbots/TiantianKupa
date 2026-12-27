# 《天天酷跑》Egret 5.4.1 商业级架构设计与学习指南

本文档面向想要深入掌握 **Egret Engine 5.4.1 + EUI/EXML + DragonBones** 商业级竖屏小游戏开发的同学，完整梳理了本项目的 **6 层混合架构**、**4 张核心流程图** 与 **7 阶段源码精读路线**。

---

## 一、整体架构设计原则

本项目采用 **「游戏世界纯 Egret 轻量渲染 + 外围 UI 面板 EUI/EXML 皮肤化」** 的混合架构：

1. **核心跑酷世界（`bgLayer`、`worldLayer`、`fxLayer`）**：使用轻量 `egret.DisplayObjectContainer`、`egret.Bitmap`、`dragonBones.EgretArmatureDisplay` 与 $O(1)$ `ObjectPool`，避免 `eui.Component` 的布局测量开销，保证高速卷轴与大量金币/粒子下的稳定 60FPS。
2. **UI 表现层（`uiLayer`）**：使用 `eui.Component` + `.exml` 皮肤 + `scale9Grid` 九宫格切图，通过 `top / bottom / left / right / horizontalCenter / verticalCenter` 原生约束自适应 `720×1280` ～ `720×1560` 竖屏分辨率，配合 `touchThrough = true` 实现空白区点击穿透至游戏控制。
3. **单一职责与依赖倒置**：底层 `Entity` 与 `System` 不直接持有上层 `View` 引用，通过 `EventBus` 事件解耦，通过 `GameModel` 集中存储单局数值状态。

---

## 二、核心架构流程图

### 1. 六层架构与数据/事件流向图

```mermaid
flowchart TD
    Entry["启动入口层 (Main.ts / LoadingUI.ts / Adapters)"]
    Scene["场景与调度层 (GameScene.ts / GameController.ts)"]
    Model["纯数据与蓝图层 (GameModel.ts / LevelData.ts)"]
    Sys["玩法系统层 (InputSystem / LevelGenerator / PhysicsSystem / BuffSystem / CameraEffectSystem)"]
    View["UI 与视差层 (StartView / HudView / PauseView / GameOverView / ParallaxBackground)"]
    Ent["世界实体层 (Player / PlatformEntity / ObstacleEntity / CollectibleEntity / ParticleSystem)"]
    Core["核心基础设施层 (GameConfig / ScreenAdapter / ObjectPool / StateMachine / EventBus / AudioManager / StorageService)"]

    Entry -->|"初始化与加载"| Scene
    Scene -->|"驱动 StateMachine & ENTER_FRAME"| Sys
    Scene -->|"挂载显示树与刷新 UI"| View
    Sys -->|"读写单局数值与读取蓝图"| Model
    Sys -->|"控制物理位移与对象池复用"| Ent
    View -->|"读取数值展示"| Model
    Ent -->|"通过 EventBus 派发预警与震动"| Core
    Sys -->|"使用 ObjectPool / AudioManager / EventBus"| Core
    View -->|"使用 StorageService / AudioManager"| Core
```

### 2. 启动、多分辨率适配与资源预加载时序图

```mermaid
sequenceDiagram
    participant Browser as "Browser / Index.html"
    participant Main as "Main.ts (eui.UILayer)"
    participant Adapter as "ScreenAdapter.ts"
    participant RES as "RES & eui.Theme"
    participant Scene as "GameScene / GameController"
    participant DB as "DragonBones EgretFactory"

    Browser->>Main: "加载 manifest.json 后执行 createChildren()"
    Main->>Main: "注册 AssetAdapter / ThemeAdapter 与前后台生命周期"
    Main->>Adapter: "ScreenAdapter.apply(stage) 计算 720x1280~1560 缩放"
    Main->>RES: "RES.loadConfig(default.res.json)"
    Main->>RES: "new eui.Theme(default.thm.json) 解析 EXML 皮肤"
    Main->>RES: "RES.loadGroup(preload) 加载龙骨/背景/道具/UI贴图"
    RES-->>Main: "LoadingUI.onProgress 更新进度直至 100%"
    Main->>Scene: "new GameScene() -> controller.init()"
    Scene->>DB: "Player 解析 runner_ske/tex 构建 Runner 骨架"
    Scene->>Scene: "gameFsm 切入 READY 状态，展示 StartView 与待机奔跑"
```

### 3. 单帧主循环（`ENTER_FRAME`）与物理碰撞决策树

```mermaid
flowchart TD
    Frame["ENTER_FRAME 触发 (钳位 dt <= 0.05s)"]
    FSM{"gameFsm.currentState"}
    Ready["READY: 待机视差滚动 + 龙骨 run 动画"]
    Paused["PAUSED: 冻结世界与物理更新"]
    Over["GAME_OVER: 仅更新粒子与震动衰减"]
    Buff["1. BuffSystem.update (连击/无敌/磁铁/冲刺/Fever/速度曲线)"]
    Scroll["2. 计算 scrollDx = currentSpeed * dt 并更新里程与视差"]
    Gen["3. LevelGenerator.update (平移/O(1)回收/无重复补充关卡块)"]
    Phy["4. PhysicsSystem.update"]
    Grav["重力积分 (长按跳跃减重力 0.40x) + 单向平台着陆 (prevY <= platTop+16)"]
    ColItem["收集检测: 金币/星星(连击+Fever) / 磁铁 / 护盾 / 冲刺"]
    ColObs{"障碍物碰撞仲裁"}
    DashKill["冲刺/Fever 中: 撞飞障碍 +100分 + 震动"]
    Stomp["踩踏小怪兽 (vy>0 且脚在顶部上方): 反弹 +150分"]
    ShieldBlock["护盾激活: 破盾无敌 1.2s + 震动"]
    Dead["无保护: 切换 DEAD 状态 -> 进入 GAME_OVER"]
    Render["5. 更新龙骨光环 + 粒子 + 镜头震动/速度线 + HudView"]

    Frame --> FSM
    FSM -->|"READY"| Ready
    FSM -->|"PAUSED"| Paused
    FSM -->|"GAME_OVER"| Over
    FSM -->|"PLAYING"| Buff
    Buff --> Scroll --> Gen --> Phy
    Phy --> Grav --> ColItem --> ColObs
    ColObs -->|"是"| DashKill
    ColObs -->|"否"| Stomp
    Stomp -->|"未触发"| ShieldBlock
    ShieldBlock -->|"无护盾"| Dead
    Phy --> Render
```

### 4. 双有限状态机（宏观流程 FSM + 主角动作 FSM）

```mermaid
stateDiagram-v2
    [*] --> READY: "游戏初始化"
    READY --> PLAYING: "点击开始奔跑 / Enter"
    PLAYING --> PAUSED: "点击暂停 / P / Esc"
    PAUSED --> PLAYING: "点击继续游戏 / P"
    PAUSED --> READY: "点击返回主页"
    PAUSED --> PLAYING: "点击重新开始"
    PLAYING --> GAME_OVER: "碰撞障碍或掉落深渊"
    GAME_OVER --> PLAYING: "点击再来一局 / Enter"
    GAME_OVER --> READY: "点击返回主页"
```

---

## 三、7 阶段源码精读与学习流程

建议按 **从底层基础设施到上层业务编排** 的顺序阅读源码（所有文件均配有详细中文注释）：

### 阶段 1：工程入口与竖屏适配机制
1. [egretProperties.json](file:///Users/lingbo/Documents/egret/TiantianKupa/egretProperties.json) & [scripts/config.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/scripts/config.ts)：理解 Egret 5.4.1 模块声明（`eui`、`dragonBones`）与 `ExmlPlugin` 构建管线。
2. [Main.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/Main.ts) & [ScreenAdapter.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/core/ScreenAdapter.ts)：掌握异步启动流（`loadConfig -> loadTheme -> loadGroup`）以及 `720×1280`～`720×1560` 动态适配公式。
3. [LoadingUI.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/LoadingUI.ts)：学习首屏无图矢量化加载条实现。

### 阶段 2：核心基础设施（游戏通用轮子）
1. [GameConfig.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/core/GameConfig.ts)：理解动态 `groundY` 设计与跳跃手感常量表。
2. [ObjectPool.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/core/ObjectPool.ts)：重点精读 Swap-and-Pop $O(1)$ 对象回收算法。
3. [StateMachine.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/core/StateMachine.ts) & [EventBus.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/core/EventBus.ts)：掌握泛型状态机与发布-订阅解耦模式。
4. [AudioManager.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/core/AudioManager.ts) & [StorageService.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/core/StorageService.ts)：学习 Web Audio 合成音效与浏览器原生手势同步解锁机制。

### 阶段 3：纯数据模型与关卡蓝图
1. [GameModel.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/model/GameModel.ts)：体会数据与表现分离的优雅之处。
2. [LevelData.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/model/LevelData.ts)：学习如何使用相对坐标 `offsetY` 编写跨分辨率关卡块蓝图。

### 阶段 4：实体层与 DragonBones 骨骼动画
1. [EntityBase.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/entity/EntityBase.ts)：理解 `IPoolable` 规范与零 GC 矩形碰撞盒传递。
2. [Player.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/entity/Player.ts)：精读 `dragonBones.EgretFactory` 初始化与脚底中心锚点设计。
3. [PlatformEntity.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/entity/PlatformEntity.ts)、[ObstacleEntity.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/entity/ObstacleEntity.ts)、[CollectibleEntity.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/entity/CollectibleEntity.ts)、[ParticleSystem.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/entity/ParticleSystem.ts)：学习平铺纹理、宽容碰撞盒、磁铁向量吸附与粒子对象池。

### 阶段 5：核心玩法系统（物理与手感精髓）
1. [InputSystem.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/system/InputSystem.ts)：学习双指 `touchPointID` 独立追踪实现左半屏滑铲、右半屏跳跃。
2. [PhysicsSystem.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/system/PhysicsSystem.ts)：**核心必读**——可变跳跃高度（减重力 + 速度截断）、土狼时间、跳跃缓冲、单向平台判定与碰撞仲裁优先级。
3. [LevelGenerator.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/system/LevelGenerator.ts)、[BuffSystem.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/system/BuffSystem.ts)、[CameraEffectSystem.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/system/CameraEffectSystem.ts)。

### 阶段 6：EUI / EXML 商业级界面与视差背景
1. [default.thm.json](file:///Users/lingbo/Documents/egret/TiantianKupa/resource/default.thm.json) & `resource/eui_skins/*.exml`：掌握九宫格切图 `scale9Grid`、按钮多状态 `up,down,disabled` 与约束布局。
2. [StartView.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/view/StartView.ts)、[HudView.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/view/HudView.ts)、[PauseView.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/view/PauseView.ts)、[GameOverView.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/view/GameOverView.ts)：理解 `childrenCreated()` 生命周期与 `touchThrough = true` 穿透原理。
3. [ParallaxBackground.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/view/ParallaxBackground.ts)：掌握双图无缝循环视差滚动。

### 阶段 7：场景编排与主控制器
1. [GameScene.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/scene/GameScene.ts) & [GameController.ts](file:///Users/lingbo/Documents/egret/TiantianKupa/src/scene/GameController.ts)：串联全局宏观状态机与 `ENTER_FRAME` 主循环。

---

## 四、商业化拓展实战练习（推荐动手）

掌握上述架构后，你可以尝试按以下 4 个方向拓展游戏：
1. **角色与坐骑商城**：新增 `ShopView.ts` + `ShopViewSkin.exml`，读取 `StorageService` 中的 `totalCoins` 解锁不同龙骨皮肤或开局自带护盾属性。
2. **三段跳 / 滑翔伞**：在 `Player` 与 `PhysicsSystem` 中扩展 `jumpCount < 3` 或长按滞空滑翔逻辑。
3. **每日任务系统**：监听 `EventBus` 的状态切换与结算数据，解耦统计「单局收集 100 金币」、「累计踩踏 5 只怪兽」等成就。
4. **微信/抖音小游戏平台发布**：在 `Platform.ts` 中接入 `wx.getUserInfo`、`wx.shareAppMessage` 与激励视频广告复活逻辑。
