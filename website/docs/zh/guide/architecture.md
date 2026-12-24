---
title: BVM 架构 | Bun 运行时隔离与版本切换原理
description: 从一次 bun 命令出发，了解 BVM 如何解析 .bvmrc、选择运行时和隔离全局工具。查看 Bash、PowerShell 与 npm 安装流程、下载校验、升级和跨平台测试对应的源码位置。
---

# BVM 架构与运行时隔离 {#bvm-architecture-map}

在一个项目里运行 `bun --version` 时，终端首先在 `PATH` 中找到 BVM 的命令入口。这个入口会根据当前终端和项目目录选择 Bun。即使切换了项目的 Bun 版本，执行 `bvm` 命令的私有运行时也可以保持不变。

## 从哪里开始读源码 {#contents}

- 想知道为什么切换后版本号没有变化，可以先看[命令入口和版本优先级](#_4-shims-and-shell-integration)。
- 想排查安装失败，可以从[安装流程](#_2-installation-surfaces)和[下载校验](#_5-registry-and-artifact-flow)开始。
- 准备贡献代码时，可以对照 [GitHub 仓库](https://github.com/EricLLLLLL/bvm) 和[测试与发布流程](#_7-tests-and-release)。

## 私有运行时与项目版本 {#_1-runtime-model}

BVM 的工作目录由 `BVM_DIR` 指定，默认位于用户主目录下的 `.bvm`。其中的两个 `current` 指向不同用途的运行时。

| 相对路径 | 用途 |
| --- | --- |
| `runtime/<version>` | 保存实际的 Bun 运行时文件 |
| `runtime/current` | 指向运行 BVM 自身所需的私有 Bun |
| `versions/<version>` | 为用户安装的 Bun 版本提供入口 |
| `current` | 指向用户当前选择的 Bun |
| `aliases/` | 保存默认版本和自定义别名 |
| `src/`、`bin/`、`shims/` | 保存 CLI 核心、启动脚本和命令代理 |

这种布局允许 BVM 独立更新自身的运行环境。项目仍能继续使用固定的 Bun 版本。

## 安装流程 {#_2-installation-surfaces}

macOS 和 Linux 使用 `install.sh`，Windows 使用 `install.ps1`，通过 npm 安装时会运行 `scripts/postinstall.js`。

安装器会准备私有运行时，避免把 BVM 自己的命令代理当成实际的 Bun 可执行文件。它还会在工作目录中安装 CLI 和对应平台的命令入口，建立版本链接并配置终端搜索路径。用户原先安装的 Bun 可以保留。

## CLI 命令如何分发 {#_3-cli-structure}

`src/index.ts` 注册命令。`src/cli/app.ts` 解析参数、校验选项并调用 `src/commands/` 里的处理函数。`src/api.ts` 负责获取软件包及版本元数据，`src/command-runner.ts` 负责显示进度和错误。

版本选择和别名解析集中在 `src/core/version.ts`。运行时安装和激活由 `src/core/runtime.ts` 负责，下载校验和独立升级位于 `src/core/artifacts/`。命令入口生成、终端配置和 Windows 环境设置由 `src/platform/` 管理。

## 命令入口和版本优先级 {#_4-shims-and-shell-integration}

命令代理（shim）的模板位于 `src/templates/`，构建后会同步到 `dist/`。执行 Bun 命令时，先检查当前终端的 `BVM_ACTIVE_VERSION`，再从工作目录向上查找首行非空的 `.bvmrc`，最后依次检查 `current` 和默认别名。无参数的 `bvm use` 和 `bvm install` 都会读取项目配置。不同 Bun 版本有各自的全局包目录。

`bvm setup` 会刷新命令入口。支持的 Unix shell 在配置文件中使用一对 `bvm initialize` 标记管理初始化代码。Windows 则通过用户环境变量设置路径，也可能更新 PowerShell 配置。修改后需要重新打开终端。[核对终端实际使用的 Bun 路径](/zh/from/npm)。

## 下载源和完整性校验 {#_5-registry-and-artifact-flow}

`src/utils/registry-selector.ts` 维护镜像列表、检测缓存和排序逻辑。自动模式会根据可用性、失败记录和延迟选择镜像。指定 `BVM_REGISTRY` 或兼容变量 `BVM_DOWNLOAD_MIRROR` 后，BVM 只使用指定源。安装下载的运行时之前，还需要通过 SHA-512 校验。

运行 `bvm network` 查看当前顺序，运行 `bvm network test` 刷新检测结果。具体步骤见[国内镜像与下载指南](/zh/guide/bun-mirrors)。

## BVM 如何升级 {#_6-upgrade-flow}

`src/commands/upgrade.ts` 根据安装来源选择升级路径。通过包管理器安装时，由对应的包管理器执行全局升级。独立安装时，BVM 会校验 SHA-512 和 CLI 版本，在临时目录生成启动脚本并核对命令代理。替换失败时会回滚已改动的文件。升级保留终端配置、PATH 和版本链接。需要重新配置终端时，运行 `bvm setup`。

## 测试与发布 {#_7-tests-and-release}

持续集成覆盖 Ubuntu、macOS 和 Windows。Linux 还会检查覆盖率。Linux 和 macOS 会在临时目录安装 npm 包，检查指纹、版本切换和重装行为。具体检查项见 [CI 工作流](https://github.com/EricLLLLLL/bvm/blob/main/.github/workflows/ci.yml)。

本地 `release` 脚本负责准备文件。向主分支推送后，[发布工作流](https://github.com/EricLLLLLL/bvm/blob/main/.github/workflows/auto-release.yml) 先等待三个平台验证通过，再查询 npm。版本已存在时跳过发布，查询异常时停止。新版本通过认证和安装测试后，工作流创建标签、发布经过测试的同一个压缩包，并将压缩包和 SHA-256 校验文件上传到 GitHub Release。

## 修改代码时的检查重点 {#_8-current-review-hotspots}

- 修改安装流程时，同时核对 Shell、PowerShell 和 npm 安装器对下载源和校验失败的处理。
- 修改终端初始化时，确认多次运行 `bvm setup` 不会重复写入配置，并检查已有 Bun 的路径。
- 修改升级逻辑时，验证下载失败、解压失败和回滚场景。发布文件以 [npm 包](/zh/bvm-core) 和 [GitHub Releases](https://github.com/EricLLLLLL/bvm/releases) 为准。
