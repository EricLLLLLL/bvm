---
title: BVM、BunVM 和 Bum 怎么选？三种 Bun 版本管理工具对比
description: 对比 BVM、BunVM 和 Bum 的安装包名、切换命令和项目配置文件，了解 .bvmrc 与 .bun-version 的区别，以及本地缺少目标版本时怎么办。
---

# BVM、BunVM 和 Bum 怎么选？

接手已有项目时，先看团队文档里的命令和项目根目录里的版本文件。这三个工具都能切换 Bun 版本，使用的命令和约定各有不同。

| 工具 | 切换命令 | 如何识别 |
| --- | --- | --- |
| [BVM](/zh/) | `bvm use 1.5.0` | npm 包名是 [`bvm-core`](/zh/bvm-core)，项目使用 `.bvmrc` |
| [BunVM](https://bunvm.com/) | `bunvm use 1.5.0` | 读取 `.bun-version`，在 macOS 和 Linux 上支持 Bash 和 Zsh 补全 |
| [Bum](https://owenizedd.github.io/bum/) | `bum use 1.5.0` | npm 包名是 `@owenizedd/bum`，也可直接安装 Rust 编写的二进制程序 |

## 本机还没有目标版本怎么办？

BVM 的 `bvm use` 从本机已安装的版本中选择。首次使用时，运行 `bvm install 1.5.0` 下载并启用这个版本。BunVM 的文档分别介绍了 `install` 和 `use`，Bum 的文档则说明 `bum use` 会自动安装缺少的版本。

## 团队项目用哪个配置文件？

如果团队已经用 BunVM 管理 `.bun-version`，可以沿用这个约定。使用 BVM 时，把完整版本号写入 [`.bvmrc`](/zh/bun-version-manager#pin-a-version)。团队成员拉取项目后，运行 `bvm install` 即可安装指定版本。Windows PowerShell、macOS 和 Linux 可以共用同一份配置。

BVM 还会按 Bun 版本隔离全局工具。如果切换后找不到某条命令，可以[检查工具安装在哪个版本下](/zh/guide/troubleshooting)。

以上对比依据各项目公开的命令说明。最新的平台支持情况可查看表格中的项目链接。
