# Yan Zhang · 张岩

[中文主页](https://njuzhangyan.github.io/zh/) · [English](https://njuzhangyan.github.io/) · [论文](https://njuzhangyan.github.io/zh/publications/) · [项目](https://njuzhangyan.github.io/zh/projects/) · [学术活动](https://njuzhangyan.github.io/zh/activities/) · [奖项](https://njuzhangyan.github.io/zh/awards/) · [简历](https://njuzhangyan.github.io/zh/cv/)

我是南京大学建筑与城市规划学院城乡规划学博士研究生，现于伦敦大学学院 SpaceTimeLab 访学。我的研究关注城市韧性、交通与人口流动、气候灾害与防灾减灾。

[Google Scholar](https://scholar.google.com/citations?user=4apPjr0AAAAJ&hl=zh-CN) · [ResearchGate](https://www.researchgate.net/profile/Yan-Zhang-605) · [ORCID](https://orcid.org/0000-0002-5076-1540) · [LinkedIn](https://www.linkedin.com/in/yan-zhang-524597440/?locale=zh)

## 维护主页

网站基于 [PRISM 2.0](https://github.com/xyjoey/PRISM) 的 Classic 主题。首次访问时跟随浏览器语言，右上角可以切换语言和明暗模式。英文内容位于 [content](content/)，中文内容位于 [content_zh](content_zh/)。

| 内容 | 两个目录中的对应文件 |
| --- | --- |
| 个人资料、社交链接、导航 | `config.toml` |
| 个人简介、研究方向、首页布局 | `bio.md` 和 `about.toml` |
| 动态 | `news.toml` |
| 论文、期刊信息和 DOI | `publications.bib` 和 `publications.toml` |
| 科研项目与规划实践 | `projects.toml` |
| 学术活动 | `activities.toml` |
| 奖项 | `awards.toml` |
| 教育与工作经历 | `cv.toml` |
| 城际出行研究数据与代码 | `research.toml` 和 `resources.toml` |

新增论文时，请保持中英文 BibTeX 的文献键一致，这样切换语言时会指向同一篇论文。中文期刊论文的 `abstract` 在英文站使用刊出的英文摘要，在中文站使用中文摘要。英文期刊论文两站均使用英文摘要。摘要保留单段原文，`description` 分别填写英文和中文简介。用 `selected = {true}` 标记精选论文，首页最多展示三篇。更新简历时请同步替换 [公开版 PDF](public/Yan-Zhang-CV.pdf)。两种语言共用 [头像](public/yan-zhang.jpg)。

## 本地运行与发布

使用 Node.js 22.18 或更新版本。运行 `npm ci` 和 `npm run dev` 后，在 http://127.0.0.1:3000/ 预览。

```sh
npm run check
npm run typecheck
npm run lint
npm run build
npm test
npm run test:browser
```

浏览器测试使用 Chromium。若本机未安装，可运行 `npx playwright install chromium`。提交到 `main` 后，[GitHub Actions](https://github.com/njuzhangyan/njuzhangyan.github.io/actions/workflows/deploy.yml) 自动构建并将 `out/` 发布至 GitHub Pages。

## 来源与许可

中文期刊论文的英文摘要来源包括[《地理科学进展》论文第 896 页](https://www.progressingeography.com/CN/PDF/10.18306/dlkxjz.2026.04.015)、[《上海城市规划》论文第 49 页](https://www.shplanning.com.cn/archive/detail/id/1122.html)、[《小城镇建设》](https://www.dosct.cn/cn/article/doi/10.3969/j.issn.1009-1483.2021.03.006)和[《城市学报》](https://cshi.cbpt.cnki.net/portal/journal/portal/client/paper/e62b442863ada10bdda196e98035fd9f)的期刊页面，以及[《规划师》论文在 ResearchGate 上的英文摘要](https://www.researchgate.net/publication/414490597_The_Human-centered_Value_Shift_in_Resilient_Urban_Construction_and_Its_Integration_Strategies_in_Planning)。

[城际出行图表](custom/sections/Mobility.tsx) 使用 Yan Zhang 和 Yuwen Lu 的[长三角城际出行项目数据](https://github.com/njuzhangyan/Inter_city_mobility_typhoon/tree/813c2b958e3573fb1b0b61a95763bd237d3d1c06/datasets)。[研究页](https://njuzhangyan.github.io/zh/research/) 提供计算方法与数据链接。

PRISM 的原始许可见 [LICENSE](LICENSE)。研究数据、论文和其他外部资料按各自来源的使用条件处理。
