# Yan Zhang

[学术主页](https://njuzhangyan.github.io/zh/) · [English](https://njuzhangyan.github.io/) · [研究数据与代码](https://github.com/njuzhangyan/Inter_city_mobility_typhoon)

这个中英文网站基于 [PRISM 2.0](https://github.com/xyjoey/PRISM) 的 Classic 主题，网站语言默认跟随访客的浏览器。右上角可以切换语言和明暗模式。

## 更新网站

| 想修改的内容 | 英文 | 中文 |
| --- | --- | --- |
| 姓名、个人链接、导航 | [config.toml](content/config.toml) | [config.toml](content_zh/config.toml) |
| 个人简介 | [bio.md](content/bio.md) | [bio.md](content_zh/bio.md) |
| 研究兴趣和首页项目 | [about.toml](content/about.toml) | [about.toml](content_zh/about.toml) |
| 最新动态 | [news.toml](content/news.toml) | [news.toml](content_zh/news.toml) |
| 研究详情 | [research.toml](content/research.toml) | [research.toml](content_zh/research.toml) |
| 数据与代码 | [resources.toml](content/resources.toml) | [resources.toml](content_zh/resources.toml) |

把照片放在 `public/`，在 `content/config.toml` 的 `[author]` 中将 `avatar` 改为对应的文件路径，例如 `"/photo.jpg"`。中文站会沿用这张照片。单位可填在同一处的 `institution`，联系邮箱可填在 `[social]` 的 `email`。

要添加论文页，请参阅 [PRISM 论文说明](https://github.com/xyjoey/PRISM/wiki/Papers)。两个语言版本的导航分别写在各自的 `config.toml` 中。

## 本地运行

使用 Node.js 22.18 或更新版本。

```sh
npm ci
npm run dev
```

本地预览地址为 http://127.0.0.1:3000/ 。也可以运行 `npm run builder` 在本地用表单编辑。交互图表使用了自定义 React 组件，完整效果以本地构建或部署为准。

```sh
npm run check
npm run typecheck
npm run lint
npm run build
npm test
npm run test:browser
```

浏览器测试会使用本机 Chromium。若未安装，可运行 `npx playwright install chromium`。生成的静态网站位于 `out/`。

## GitHub Pages

在仓库的 [Settings → Pages](https://github.com/njuzhangyan/njuzhangyan.github.io/settings/pages) 中把 Source 设为 **GitHub Actions**。首次启用后，如果上一次提交发生在启用之前，在 [Deploy to GitHub Pages](https://github.com/njuzhangyan/njuzhangyan.github.io/actions/workflows/deploy.yml) 里选 **Run workflow**，使用 `main` 分支。以后对 `main` 的提交会自动构建和发布。

## 数据来源

[研究页图表](custom/sections/Mobility.tsx) 和[项目缩略图](public/bebinca.svg)使用 Yan Zhang 和 Yuwen Lu 的[长三角城际出行项目](https://github.com/njuzhangyan/Inter_city_mobility_typhoon/tree/813c2b958e3573fb1b0b61a95763bd237d3d1c06/datasets)中的数据。

图表将 2024 年 9 月 8—18 日的两种高德指数分别按日汇总，对 1,640 个有向城市对取算术平均值，保留零值，再将每个序列首日的均值设为 100。缩略图标出了 41 个城市、同期实际出行指数均值最高的 50 条有向连线及抽样台风路径。

PRISM 的原始许可见 [LICENSE](LICENSE)。研究数据、论文和其他外部资料按各自来源的使用条件处理。
