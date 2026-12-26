# 洪荒纪元 3D · 从微末至永恒超脱

[进入游戏](https://eason20050822.github.io/honghuang-ascension-3d/)

单人离线修仙网页游戏。使用 Vite、React、TypeScript、Tailwind、Three.js、React Three Fiber、Drei 与 Postprocessing。剧情和数值为本作设定。所有音效均由 Web Audio 实时合成。

## 起步

- 首次进入以先天人族开始，点左上头像可以选择其他出身。身世与天赋在同一处。隐藏身份在大罗金仙或轮回后解锁。
- 点击吐纳积攒修为。50 灵石可闭关 90 游戏秒，期间自动修炼加速至四倍。界面左侧可切换 1、2、5 倍速。每阶修满后手动突破，多余修为不跨阶累积。
- 在法宝栏用 20 灵石垂钓，穿戴同脉法宝。大境界渡劫前可去丹房炼制护劫丹。失败时保留八成修为，再试时把握提高。
- 拖动环顾，滚轮或双指缩放。右上角可调画质、切换声音、隐藏界面，Esc 可返回。鼠标在名词上停留可查释义，手机打开右上角辞典查阅。
- 访问九州地标探索、拜访大能。量劫中共工撞山后，不周山断裂。每篇的选择倾向决定收录的结局，轮回后可收集其他结局。
- 虚空斗法按当前流派和装备计算回合，可展开战报。星河中的每个晶体对应一条法则。第六纪可融合成对星辰，第七纪可开辟子世界，第八纪可挑战虚无塔。
- 存档只存在当前浏览器与站点下。长时间离开前建议导出备份，不要同时在多个标签页玩同一存档。初次成功缓存后，支持在同一浏览器离线重新打开。

## 本地开发

使用 Node.js 24，在仓库根目录运行以下命令。

```sh
npm ci
npm run dev
```

```sh
npm run check
npm test
npm run build
npx playwright install chromium
npm run e2e
```

生产测试在本机启动 Vite Preview。页面截图写入 `test-results/`。若要测试线上地址，可用环境变量 `TEST_URL` 指定包含子路径的网址。自动化浏览器使用独立上下文。

## 源码

| 目录 | 用途 |
| --- | --- |
| `src/data` | 分篇数据、强类型聚合、境界与法则配方 |
| `src/engine` | 十进制大数、战斗回放、修仙循环、参谋、合成音和存档校验 |
| `src/scenes` | 共享 WebGL 画布、五舞台与程序化模型 |
| `src/ui` | 玻璃 HUD、各玩法面板与词典 |
| `assets/art` | 本项目生成的原创游戏原画。生产版读取 public 内的 WebP |
| `scripts` | 数据与数值回归测试、浏览器测试和部署脚本 |

内置马善政楷书与站酷小薇体的项目字形子集，使用 SIL OFL 1.1，授权文件随字体存放于 `public`。已提交可用子集。新增大量文案后可安装 Python 的 fonttools 和 brotli，运行 `python scripts/fonts.py` 重新提取。

## 部署

主分支推送触发 `.github/workflows/deploy-pages.yml`，自动执行数据验收、构建与 GitHub Pages 发布。首次发布使用已登录的 GitHub CLI 和具有工作流推送权限的 Git。部署脚本限定到指定公开仓库，不强制推送。

```sh
gh auth login -h github.com -s workflow
npm run deploy
```


更多浏览器回归命令及已知验证范围见 [交接记录](OVERNIGHT_HANDOFF.md)。
