# 洪荒纪元 3D 交接

## 已完成

- 五个可旋转、缩放的 3D 舞台，三档画质，程序音频，WebGL 兜底，PWA 离线缓存。
- 8 纪、39 大境、199 阶。原清单的分纪明细合计为 39，大境不删减，圣境九重天计在小阶。
- 5 个出身、30 项天赋、60 章身世、6 流派、156 件法宝、100 门功法、49 位大能、150 位首领、208 个双选事件、17 个结局。
- 20 处地标、120 条基础法则、24 条复合大道、4 种创世主律、128 个白话词条。
- 本地存档、导入校验、离线结算、轮回传承。速度和离线时间均计入收益，修满当前阶后需要手动突破。
- Pages 工作流随 main 推送执行。目标为 [游戏](https://eason20050822.github.io/honghuang-ascension-3d/) 与 [代码仓库](https://github.com/eason20050822/honghuang-ascension-3d)。

## 复验与续跑

用 Node 24 在项目根目录执行。

```sh
npm ci
npm run check
npm test
npm run build
npx playwright install chromium
npm run e2e
npm run scenes
node scripts/mobile.mjs
```

游戏逻辑与测试分别在 `src/engine/gameLoop.ts` 和 `scripts/qa`。浏览器测试在独立浏览器上下文使用生产构建。快速体验高阶场景时使用了阶段存档，六流派数值模拟从第一级起步，逐级突破。复验图像和浏览器报告保存在本地 `test-results`。

## 后续核验项

- 尚未在实体手机、Safari、Firefox 或不同硬件显卡上进行长时间测试。本次浏览器实测使用 Chromium 和软件 WebGL。
- 量劫两侧选项与结局规则已跑回归，未穷举全部选择序列。六流派的通关测试采用固定随机种子，后续可依据玩家反馈调整强度。
- 大数以 42 位有效数字表示，非整数幂为近似值。存档仅在本浏览器的本地存储中保存，切换设备前请导出存档码。
