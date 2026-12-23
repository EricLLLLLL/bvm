---
title: npm 安装 bvm-core 后找不到 bvm 命令？检查 BVM 和 PATH
description: 用 npm ls 和 npm prefix 核对 bvm-core 的安装位置。在 Windows PowerShell、macOS 和 Linux 中检查 bvm 和 bun 的实际路径，排查版本切换不生效的问题。
---

# npm 安装后找不到 bvm 命令怎么办？

从 [npm 的 bvm-core 页面](https://www.npmjs.com/package/bvm-core) 过来？这个包安装的命令叫 `bvm`。还没安装时，先查看 [BVM 官网的安装方式](/zh/#install-bvm) 或[核对 npm 包名和来源](/zh/bvm-core)。

## 检查 npm 全局安装目录

重新打开终端，执行以下命令。

```sh
npm ls -g bvm-core --depth=0
npm prefix -g
bvm --version
```

如果第一行没有列出 `bvm-core@版本号`，当前 npm 环境里就没有这个全局包。用过 Node.js 版本管理器时，先检查是否切换过 Node.js，再决定是否需要[重新安装](/zh/bvm-core)。

如果能看到包，终端却提示 `bvm: command not found` 或“无法将 bvm 识别为命令”，检查系统能否在 `PATH` 中找到下面的目录。

| 系统 | npm 放置全局命令的目录 |
| --- | --- |
| Windows | `npm prefix -g` 输出的目录 |
| macOS、Linux | `npm prefix -g` 输出的目录下的 `bin` |

## 核对 Windows PowerShell 里的命令路径

```powershell
Get-Command bvm, bun -All
where.exe bun
```

默认配置下，`.bvm\shims\bun.cmd` 应排在其他 Bun 可执行文件前面。

## 核对 macOS 和 Linux 里的命令路径

```sh
command -v bvm
command -v bun
```

默认情况下，第二条命令应指向 `~/.bvm/shims/bun`。自定义过 `BVM_DIR` 时，在对应目录下查找 `shims`。

## bvm 能运行，bun 版本却没有切换

先执行 `bvm doctor`。如果终端优先找到了其他位置的 Bun，执行 `bvm setup` 更新终端配置，重新打开终端，再用 `bun --version` 验证。

如果路径正确，检查[项目的 .bvmrc 和当前终端的版本设置](/zh/bun-version-manager#pin-a-version)。下载失败或找不到全局工具时，参阅[常见问题排查](/zh/guide/troubleshooting)。
