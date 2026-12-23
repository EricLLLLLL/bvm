---
title: bvm-core 是什么？用 npm 安装 BVM 命令行工具
description: bvm-core 是 Bun 版本管理器 BVM 的 npm 包名。安装前核对源码仓库，安装后用 bvm 管理 Bun，并区分工具升级和运行时升级。
---

# bvm-core 是什么？

[`bvm-core`](https://www.npmjs.com/package/bvm-core) 是 [BVM（Bun Version Manager）](/zh/) 在 npm 上的包名。安装一次后，就能用 `bvm` 命令管理 Windows、macOS 或 Linux 上的 Bun 版本。

| 名称 | 用途 |
| --- | --- |
| BVM | 开源项目名称，源码在 [EricLLLLLL/bvm](https://github.com/EricLLLLLL/bvm) |
| `bvm-core` | 交给 npm 安装的包名 |
| `bvm` | 管理 Bun 版本的命令 |
| `bun` | 执行项目代码的运行时 |

## 用 npm 安装 BVM

如果已经安装了 Node.js，可以先查看 npm 上的包信息。确认仓库地址指向 `github.com/EricLLLLLL/bvm` 后再执行安装命令。

```sh
npm view bvm-core name version repository.url
npm install -g bvm-core@latest --foreground-scripts
```

也可以用 [Bash 或 PowerShell 脚本](/zh/#install-bvm)。选择一种安装方式即可，避免终端找到多份 BVM。

## 为什么 bvm 和 bun 的版本号不同？

重新打开终端，`bvm --version` 显示版本管理器自身的版本，`bun --version` 显示当前执行项目的 Bun 版本。两者独立更新。

- 升级由 npm 安装的 BVM，运行 `npm install -g bvm-core@latest --foreground-scripts`。
- 下载最新稳定版 Bun，运行 `bvm install latest`。
- 使用本机已有的 Bun 版本，参考 [bvm use 的用法](/zh/bun-version-manager)。

如果安装后找不到命令，可以[检查 npm 和终端配置](/zh/from/npm)。
