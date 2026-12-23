---
title: 如何用 BVM 切换 Bun 版本并用 .bvmrc 固定项目版本
description: 用 bvm install 安装指定版本，用 bvm use 切换 Bun。了解 .bvmrc 的生效范围、如何临时测试新版本，以及切换后版本号不变时怎么排查。
---

# 如何用 BVM 切换 Bun 版本

如果 Bun 1.5.0 已经安装，运行 `bvm use 1.5.0` 就能切换。想让两个项目各自使用不同的 Bun 版本，可以在各自的根目录放一份 `.bvmrc`。

下文用的是 [BVM（Bun Version Manager）](/zh/)。首次使用时，先[安装 BVM](/zh/#install-bvm) 并重新打开终端。通过 npm 安装时，包名是 [`bvm-core`](/zh/bvm-core)。

## 用 bvm install 安装、用 bvm use 切换 Bun 版本 {#安装和切换-bun}

先在没有指定项目版本的目录里运行 `bvm ls`，查看本机已有的版本。如果缺少 1.5.0，再运行安装命令。

```sh
bvm ls
bvm install 1.5.0
bun --version
```

安装完成后，BVM 会启用这个版本。下次切回来只需要运行 `bvm use 1.5.0`。这会影响所有使用 BVM 且没有指定项目版本或终端版本的会话。

| 你想做什么 | 命令 |
| --- | --- |
| 下载并启用最新稳定版 Bun | `bvm install latest` |
| 切换到本机已安装的最高版本 | `bvm use latest` |
| 临时用已安装的 Bun 1.5.0 跑一次测试 | `bvm run 1.5.0 test` |
| 升级 BVM 工具本身 | `bvm upgrade` |

## 用 .bvmrc 固定项目版本 {#pin-a-version}

假设一个项目要求 Bun 1.5.0，其他项目跟随最新稳定版。在这个项目根目录创建纯文本文件 `.bvmrc`，只写一行完整版本号。

```text
1.5.0
```

将这个文件纳入版本控制。团队成员拉取代码后，在项目目录执行下面两条命令即可。Windows、macOS 和 Linux 的用法相同。

```sh
bvm install
bun --version
```

省略版本号时，`bvm install` 会从当前目录向上查找最近的 `.bvmrc`，安装其中指定的版本。写成 `1.5` 这样的不完整版本号会导致安装失败。

要验证配置，可以在项目外切换到另一个已安装的版本，再分别在项目内外运行 `bun --version`。项目内应当仍然显示 `1.5.0`，子目录同样生效。

## 为什么执行 bvm use 后版本号没变？

BVM 先看当前终端的 `BVM_ACTIVE_VERSION`，再查找最近的 `.bvmrc`，之后才使用 `bvm use` 选中的版本。检查时别漏掉父目录里的配置。

运行 `bvm doctor` 查看环境。PowerShell 用 `Get-Command bun`，macOS 或 Linux 用 `command -v bun` 查看实际命中的可执行文件。如果终端优先找到了其他位置的 Bun，运行 `bvm setup` 后重新打开终端，再检查一次。

[排查 PATH 和下载问题](/zh/guide/troubleshooting) · [比较 Bun 版本管理工具](/zh/compare-bun-version-managers)
