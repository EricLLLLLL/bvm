# BVM 官网的 Google 搜索基线

2026-12-23 在 Google 香港站使用简体中文界面，退出登录状态下抽查了以下查询。搜索结果会随地区和时间变化。

| 查询 | 本次观察 |
| --- | --- |
| `bvm` | 首屏结果以院校、医疗器材和通气技术为主，第一页未见本项目官网。 |
| `bvm bun version manager` | 第一页出现 BunVM、另一同名 GitHub 项目和 jsDelivr 的 bvm-core 包页面，未见官网。 |
| `site:bvm-core.nexsail.top` | 没有返回结果。Google 说明 [site: 查询不保证列出所有已编入索引的网址](https://developers.google.com/search/docs/monitor-debug/search-operators/all-search-site)。 |

## 上线前的证据

- [robots.txt](https://bvm-core.nexsail.top/robots.txt) 允许抓取并声明[站点地图](https://bvm-core.nexsail.top/sitemap.xml)。地图里的 16 个 HTML 页面都直接返回 200，规范网址与请求地址一致，没有发现禁止索引的响应头或网页标签。
- 两个首页的安装部分依赖 JavaScript 挂载后才显示。部分文档标题重复包含 BVM 或 Bun Version Manager。三个英文指南的语言菜单指向当时不存在的中文页面。
- 这些检查只能证明站点对测试请求的响应。实际抓取时间、Google 选择的规范网址及索引排除原因需要在 Search Console 中确认。

## 页面分工

| 查询意图 | 英文 | 中文 |
| --- | --- | --- |
| 识别 BVM、安装 Bun 版本管理器 | [首页](https://bvm-core.nexsail.top/) | [首页](https://bvm-core.nexsail.top/zh/) |
| 切换版本、固定项目运行时 | [Switch Bun versions](https://bvm-core.nexsail.top/bun-version-manager) | [切换版本](https://bvm-core.nexsail.top/zh/bun-version-manager) |
| 确认 npm 包名、核对命令 | [bvm-core](https://bvm-core.nexsail.top/bvm-core) | [bvm-core](https://bvm-core.nexsail.top/zh/bvm-core) |
| 区分容易混淆的项目 | [Comparison](https://bvm-core.nexsail.top/compare-bun-version-managers) | [工具对比](https://bvm-core.nexsail.top/zh/compare-bun-version-managers) |

## 上线后复查

1. **P0** 在 [Search Console](https://search.google.com/search-console?resource_id=https%3A%2F%2Fbvm-core.nexsail.top%2F) 核对站点地图上次读取时间和处理状态。如果尚未提交，提交 `sitemap.xml`。分别检查中英文首页的抓取状态、规范网址及索引结果。对已更新且实时测试通过的首页请求编入索引。
2. **P1** 如果实时测试失败，按具体 HTTP 状态、抓取规则或渲染错误排查。若 Google 选择了其他规范网址，核对对应内容及站内链接。若页面已收录，按查询查看官网实际曝光和点击。
3. **P2** 以部署日期为界对比前后各 28 天的自然搜索数据，分别记录 `bvm`、`bvm bun`、`bvm-core`、`bun version manager` 和 `Bun 版本管理器` 的曝光、点击和着陆页。搜索量过低时保留未知状态。
