---
title: 关于 BVM | 官网、GitHub 源码和 npm 下载入口
description: 核对 Bun 版本管理器 BVM 的官网、GitHub 发布记录和 bvm-core 软件包，了解如何识别同名项目，以及 BVM 与 Bun、Node.js 的关系。
faqs:
  - question: BVM 由 Bun 团队维护吗？
    answer: BVM 是 EricLLLLLL 维护的独立开源项目。Bun 团队在 bun.com 发布运行时。
  - question: BVM 和 Node.js 版本管理器可以一起用吗？
    answer: 可以。BVM 管理 Bun，你可以继续用 nvm 或 fnm 管理 Node.js。
---

# 关于 BVM（Bun Version Manager）

BVM 是适用于 Windows、macOS 和 Linux 的开源 Bun 版本管理器。你可以[切换 Bun 版本](/zh/bun-version-manager)，也可以让旧项目继续使用测试通过的版本。每个 Bun 版本有独立的全局工具目录。

## BVM 官网、源码与下载入口

| 需要做什么 | 去哪里找 |
| --- | --- |
| 安装 BVM | [BVM 中文官网](/zh/#install-bvm) 提供 Bash、PowerShell 和 npm 安装命令 |
| 查阅源码和许可证 | GitHub 仓库 [EricLLLLLL/bvm](https://github.com/EricLLLLLL/bvm)，采用 [MIT 许可证](https://github.com/EricLLLLLL/bvm/blob/main/LICENSE) |
| 查看更新记录或下载指定版本 | [GitHub Releases](https://github.com/EricLLLLLL/bvm/releases) |
| 通过 npm 安装 | [bvm-core](https://www.npmjs.com/package/bvm-core)，安装后提供 `bvm` 命令 |
| 反馈问题 | [GitHub Issues](https://github.com/EricLLLLLL/bvm/issues) |

## 如何确认找到的是这个 BVM？

运行 `npm view bvm-core name version repository.url`，核对源码地址是否指向 `github.com/EricLLLLLL/bvm`。把查询到的版本号与 `bvm --version` 对照，就能知道本机的版本管理器是否已更新。`bun --version` 显示的是 Bun 运行时的版本。

遇到同名工具时，可以[比较 BVM、BunVM 和 Bum](/zh/compare-bun-version-managers)，或[核对 npm 安装后的命令路径](/zh/from/npm)。

## BVM 由 Bun 团队维护吗？

BVM 是 [EricLLLLLL](https://github.com/EricLLLLLL) 维护的独立开源项目。Bun 团队在 [bun.com](https://bun.com/) 发布运行时。

## BVM 和 Node.js 版本管理器可以一起用吗？

可以。BVM 管理 Bun，你可以继续用 nvm 或 fnm 管理 Node.js。
