# 天天酷跑（Q版国潮三国 H5）

基于 **Egret Engine 5.4.1**、**EUI/EXML** 与 **DragonBones** 开发的竖屏无尽跑酷 H5 游戏，采用 Q 版国潮三国美术风格与商业级分层架构。

---

## 核心特性

- **竖屏多分辨率适配**：设计分辨率 `720×1440`，动态适配范围 `720×1280` ～ `720×1560`。
- **移动端分屏多点触控 + 桌面键盘测试**：
  - **右半屏 / 右下「跳跃」圆章**：一段跳、二段跳；短按低跳、长按高跳，支持土狼时间与跳跃缓冲。
  - **左半屏 / 左下「滑铲」圆章**：地面滑铲（最低保持 `0.45s`），空中快速下坠。
  - **桌面测试快捷键**：`Space` / `↑` / `W` 跳跃，`↓` / `S` 滑铲，`P` / `Esc` 暂停，`Enter` 开始/重开。
- **核心玩法与道具**：
  - **无双觉醒（Fever）**：积满能量进入无双冲刺与金光场景。
  - **道具系统**：聚宝令（磁铁吸附）、八卦金盾（抵挡伤害与深渊救援）、神行冲刺、朱金战鼓弹簧。
  - **多障碍组合**：地面拒马、高空飞檐宫灯（需滑铲）、巡逻小兵（可踩踏消灭）、穿云箭预警。
- **昼夜与三层视差场景**：昼景古城、黄昏水乡、长安星夜、无双觉醒平滑交叉淡入切换，断崖处内置三层视差云海刀戟阵。

---

## 目录结构

```text
TiantianKupa/
├── index.html              # H5 入口页（竖屏 fixedWidth 适配）
├── manifest.json           # Egret 运行库与业务脚本清单
├── server.js               # 零依赖 Node.js 静态服务器（Cloud Run 入口）
├── Dockerfile              # node:20-alpine 容器构建配置
├── package.json            # npm start -> node server.js
├── ARCHITECTURE_GUIDE.md   # 详细架构设计与学习指南
├── libs/                   # Egret 5.4.1 / EUI / DragonBones 运行库
├── resource/               # 美术图集、DragonBones 骨骼、EXML 皮肤与 RES 配置
├── bin-debug/              # 编译后的 ES5 运行时 JS
└── src/
    ├── core/               # 屏幕适配、对象池、有限状态机、事件总线、本地存档、WebAudio 音效
    ├── model/              # 局内数值模型与关卡模板数据
    ├── entity/             # 主角（DragonBones）、平台、障碍物、收集物、粒子系统
    ├── system/             # 触控/键盘输入、关卡生成、物理碰撞、Buff、镜头震动
    ├── view/               # 多层视差背景与 EUI 界面（Start / Hud / Pause / GameOver）
    └── scene/              # 场景分层容器（GameScene）与主控制器（GameController）
```

> 详细模块交互流程与代码讲解见 [ARCHITECTURE_GUIDE.md](./ARCHITECTURE_GUIDE.md)。

---

## 本地运行与编译

### 1. 直接启动静态预览（推荐）
```bash
node server.js
# 浏览器访问 http://localhost:8080/
```

### 2. 修改 TypeScript 后重新编译
```bash
egret build
# 或直接使用 tsc 编译到 bin-debug/
tsc -p tsconfig.json
```

---

## 云端部署（Antigravity Remote / Cloud Run）

项目已内置零依赖 Node.js 静态入口 [server.js](./server.js) 与 [Dockerfile](./Dockerfile)，无需在云端安装 Egret 编译器：

- **启动命令**：`node server.js`
- **监听端口**：`process.env.PORT || 8080`（`0.0.0.0`）
- **健康检查**：`GET /healthz` 返回 `200 OK`

将仓库推送到 GitHub 后，在 **Antigravity Remote** 会话中关联本仓库并发送：
> 请使用 Starter Tier 免费层把这个项目直接部署到 Cloud Run，启动命令是 `node server.js`（端口 8080），并给我公网访问链接。
