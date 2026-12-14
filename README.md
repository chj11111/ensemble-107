# 合奏107 · S19 金铲铲阵容编辑器

[下载离线版](https://github.com/chj11111/ensemble-107/raw/refs/heads/main/ensemble-107.html)，保存为 HTML 文件后双击即可使用。无需登录。换电脑时只要复制这个文件，收藏和最近一次编辑记录保留在原浏览器的本地存储中。

## 开源与素材说明

本项目是玩家制作的非官方工具，与腾讯、Riot Games 没有隶属或赞助关系。原创代码采用 [MIT 许可证](LICENSE)。游戏名称、角色和第三方资源归各权利人所有，未以 MIT 许可再授权。详见[第三方声明](THIRD_PARTY_NOTICES.md)和 [Riot Games 粉丝作品政策](https://www.riotgames.com/en/legal)。

公开版默认使用本地生成的彩色文字标识，下载后可断网运行。若已有获准使用的图标，可按 [文件清单](docs/mobile-sources.json) 中的 `path` 将 PNG 文件放入 `public/assets/` 对应位置，例如 `public/assets/champions/Ahri.png`。重启开发服务或重新构建即可使用。缺少的图标会自动显示文字。包含本地图标的构建文件不纳入版本控制。

## 对局中怎么用

1. 点击「编辑弈子」并清空示例，选本局的 5–6 名合奏弈子。支持用外号、拼音首字母检索，或直接输入用空格、逗号、顿号分隔的名单，例如「蜘蛛 死歌 琪亚娜 奎桑提 阿狸」。可以用「常见组合」筛选整组，也能只输入确认过的 3 名弈子。
2. 点击「生成阵容」。九级棋盘会标出合奏弈子。点击羁绊查看计入的弈子，点击弈子查看出装、技能名和解锁条件。拖动棋子调整站位，也可用键盘空格选起点和终点。
3. 依次点击 4–10 级，查看换人顺序、前排和装备交接。主 C 或坦克被抢时，可以在九级的弈子详情中点击「替换弈子」，指定换入目标并重算。点击「换一套」可比较其他方案。
4. 点星标收藏，点复制按钮分享文字版阵容、站位、装备和各等级名单。复制内容用于阅读，无法作为游戏内口令导入。

## 计算口径与限制

- 以 9 个不同弈子同时激活至少 9 个非唯一羁绊为硬条件。其中包含合奏，要求至少 3 名合奏弈子上场。全员按一星、无转职、无额外人口计算。心之钢和 R&B 各上一人即可计入。K/DA 按不同弈子的星级总和计算。未预支两星、娑娜客串或任何专属羁绊。
- 九级阵容不需要七费卡。9 级达到目标后可以解锁史密奇。娑娜需要 10 级且玩家对战中累计触发 20 次灵光一闪。十级方案优先保留三合奏和九羁绊，能用至多两次换人加入史密奇时会尝试双七费，否则直接补娑娜。
- 求解器从当局合奏组合扩展候选，权衡前排、四费及以上远程输出、爵士乐、团队增益与获取成本。默认先找无需任务的 1–4 费方案，未找到时才扩展至五费卡和本局合奏任务卡。过渡从九级逆推，尽量早开合奏、相邻阶段最多替换两张。自定义池缺少低费合奏弈子时，低等级可能无法开三合奏。
- 结果按结构评分筛选，每组最多展示六套。搜索有数量上限，无结果仅表示未找到满足约束的组合。不会预测胜率或读取游戏客户端。请按实际来牌、星级、装备和血量调整。
- 2026-12-14 版本快照。内置 40 组合奏池是根据同赛季云顶数据整理的快捷输入，金铲铲当局显示优先。若有补丁差异可手选名单。未接入在线更新。

## 数据来源

- [腾讯 S19 弈子](https://game.gtimg.cn/images/lol/act/img/tft/js/chess.js)、[乐队](https://game.gtimg.cn/images/lol/act/img/tft/js/race.js)、[职业](https://game.gtimg.cn/images/lol/act/img/tft/js/job.js) 的 2026.S19、16.24 版数据，与 [OP.GG 羁绊资料](https://op.gg/zh-cn/tft/game-guide/synergy) 交叉核对。英雄和羁绊快照位于 [roster.json](src/data/roster.json)。
- [OP.GG 合奏池](https://op.gg/zh-cn/tft/collab) 和 [TopMETA 组合统计](https://topmeta.gg/zh/collab/) 用于整理快捷组合。[史密奇解锁与计数示例](https://mobalytics.gg/tft/guides/set-19-unlock-smeech)、[金铲铲弈子任务](https://mydown.yesky.com/news/389044.html)、[合奏升十思路](https://www.taptap.cn/moment/880477470652894617) 用于核对条件与过渡建议。
- 手游头像、羁绊与装备的参考路径来自腾讯金铲铲 CDN，见[资源清单](docs/mobile-sources.json)。美术归各权利人所有。横幅用内置 imagegen 生成，见[提示词和文件](docs/banner.md)。
- 装备模板参考[金铲铲 19.1a 数据](https://www.dataj.cc/hero)，并结合 [OP.GG](https://op.gg/tft/meta-trends/champion)、[LUM.GG](https://lum.gg/tft/champions) 同赛季的单件统计与英雄职责选取。[各英雄出装来源](docs/gear-evidence.json)可供复核。巴德按取下旅者号角后的战斗装推荐。

## 开发与验证

使用 Node.js 22.12 或更新版本和 npm。

```sh
npm ci
npm run dev
npm run build
npm test
npm run test:ui
```

构建同时生成 dist 静态站点和项目根目录的单文件版 `合奏107.html`。仓库中的 `ensemble-107.html` 是使用干净源码构建的无游戏原图版本。算法测试覆盖全量 40 组、240 套默认方案、各等级站位与过渡、特殊羁绊、搜索和替换。离线界面测试使用本机 Chrome，验证拖放、换人、输入、收藏、复制和响应式布局。
