---
title: BVM 安装指南（Windows、macOS 和 Linux）
description: 在 Windows、macOS 或 Linux 上通过 PowerShell、Bash 或 npm 安装 BVM。查看常用命令，测试国内镜像，用 .bvmrc 固定项目版本，排查全局工具冲突。
---

# BVM（Bun 版本管理器）

BVM（Bun Version Manager）让你在 Windows、macOS 和 Linux 上安装和切换 Bun 版本。用 `.bvmrc` 固定每个项目的版本，切换项目时可以保留各自版本的全局工具。

[BVM 官网](/zh/) · [安装 BVM](/zh/#install-bvm) · [切换 Bun 版本](/zh/bun-version-manager) · [English](/guide/getting-started)

<div align="center">
  <p align="center">
    <a href="https://github.com/EricLLLLLL/bvm/releases">
      <img src="https://img.shields.io/github/v/release/EricLLLLLL/bvm?color=f472b6&label=latest" alt="Release" />
    </a>
    <a href="https://github.com/EricLLLLLL/bvm/stargazers">
      <img src="https://img.shields.io/github/stars/EricLLLLLL/bvm?style=social" alt="GitHub stars" />
    </a>
    <a href="https://github.com/EricLLLLLL/bvm/blob/main/LICENSE">
      <img src="https://img.shields.io/github/license/EricLLLLLL/bvm?color=orange" alt="License" />
    </a>
    <a href="#">
      <img src="https://img.shields.io/badge/platform-win%20%7C%20mac%20%7C%20linux-blue" alt="Platform" />
    </a>
  </p>
</div>

## 安装 BVM

以下方式任选一种。为了在中国大陆可靠下载和安装 Bun，BVM 会在 npmmirror、腾讯云和 npm 官方源之间自动选择可用镜像，下载后校验 SHA-512。

### macOS 和 Linux（Bash）

```bash
curl -fsSL https://bvm-core.nexsail.top/install | bash
```

### Windows (PowerShell)

```powershell
irm https://bvm-core.nexsail.top/install | iex
```

在 Windows ARM64 上，BVM 下载 Bun 时会选择原生 ARM64 安装包。请指定提供 Windows ARM64 构建的版本，例如 Bun 1.5.0。

### 使用 npm 安装 bvm-core

如果已安装 Node.js 和 npm，使用 [`bvm-core`](https://www.npmjs.com/package/bvm-core) 安装 `bvm` 命令。

```bash
npm install -g bvm-core@latest --foreground-scripts
```

### 验证安装并选择 Bun 版本

重新打开终端，进入项目目录。如果项目有 `.bvmrc`，执行 `bvm install` 安装指定版本。没有指定版本时可以安装最新稳定版。

```sh
bvm --version
bvm install latest
bun --version
```

遇到问题可以[检查 npm 安装和 PATH](/zh/from/npm)，或运行 `bvm doctor` 检查环境。AI 编程工具可参考[自动安装和验证指南](/zh/for-ai-clients)。

---

## 核心特性

- **🚀 不注入 Shell 启动钩子**：BVM 只在 shim 被调用时解析 Bun 版本，不在 Shell 启动阶段运行版本管理逻辑。
- **🛡️ 地堡架构 (Bunker Architecture)**：BVM 拥有独立的私有运行环境，即使卸载系统 Bun，BVM 依然能稳定工作并自愈。
- **🛡️ 原子化隔离**：每个 Bun 版本拥有独立的全局包目录，彻底告别依赖冲突。
- **🌏 中国大陆优先**：根据健康缓存排序 npmmirror、腾讯云和 npmjs，并在元数据或运行时下载失败时自动回退。
- **📦 零依赖自举**：BVM 自身能够实现环境自举。安装无需预设环境（它会自动复用系统 Bun 或按需下载）。

---

## 公共镜像引擎

自动模式使用三个公共 registry：

1. `https://registry.npmmirror.com`
2. `https://mirrors.cloud.tencent.com/npm`
3. `https://registry.npmjs.org`

健康结果缓存 24 小时。查看当前顺序或强制重新检测：

```bash
bvm network
bvm network test
```

需要固定源时，设置 `BVM_REGISTRY`，兼容变量为 `BVM_DOWNLOAD_MIRROR`。显式源具有最高优先级，BVM 不会静默切换到公共镜像：

```bash
BVM_REGISTRY=https://registry.npmmirror.com bvm install 1.5.0
```

这两个变量控制 BVM 的元数据和运行时下载；`~/.bunfig.toml` 中的 registry 控制 Bun 后续执行的包安装。

---

## 快速上手

### 常用命令

*   `bvm install latest`: 安装最新的稳定版 Bun。
*   `bvm install 1.1.0`: 安装指定版本。
*   `bvm use 1.1.0`: 立即切换活跃的 Bun 版本。
*   `bvm default 1.1.0`: 设置全局默认版本（新窗口生效）。
*   `bvm ls`: 列出本地已安装的所有版本。
*   `bvm ls-remote`: 列出注册表上可用的所有版本。
*   `bvm network`: 查看公共镜像的缓存顺序和健康状态。
*   `bvm network test`: 重新检测所有生效镜像并刷新健康缓存。
*   `bvm uninstall 1.1.0`: 卸载指定版本。
*   `bvm upgrade` 升级 BVM。独立安装版会先校验安装包，在临时目录生成启动脚本，再替换 CLI 和脚本。替换出错时会回滚已改动的文件。升级保留 Shell 配置、PATH 和版本链接，如需刷新环境配置，可运行 `bvm setup`。通过包管理器安装的版本由 npm 或 Bun 执行升级。

### 执行命令

您可以在不切换全局环境的情况下，使用特定版本运行命令：
```bash
bvm run 1.0.30 index.ts
```

### 别名管理

为特定版本创建自定义名称：
```bash
bvm alias prod 1.1.0
bvm use prod
```

### 项目级配置 (.bvmrc)

在项目根目录创建 `.bvmrc`，第一行写入完整的 Bun 版本号。

```bash
echo "1.1.0" > .bvmrc
```

在项目或子目录中，运行 `bvm install` 安装指定版本，已安装时可直接运行 `bvm use` 切换。两个命令都会向上查找最近的 `.bvmrc`，跳过首行为空的文件。运行 `bun` 和 `bunx` 时，版本选择按会话变量、项目配置、`current`、默认别名的顺序生效。

---

## 常见问题 / FAQ

<details>
<summary><strong>Windows / macOS / Linux 怎么快速切换 Bun 版本？</strong></summary>

安装 BVM 后，直接使用 `bvm install <version>` 安装版本，再用 `bvm use <version>` 切换即可。三大平台命令一致。
</details>

<details>
<summary><strong>BVM 是 Bun 版的 nvm/fnm 吗？</strong></summary>

可以这么理解。BVM 是 Bun 的版本管理器，在 nvm/fnm 思路上补充了 Bun 场景的版本隔离、shim 机制和自举运行时能力。
</details>

<details>
<summary><strong>为什么切换 Bun 版本后，全局包命令不见了？</strong></summary>

这是预期行为。BVM 采用“按版本隔离”的全局包目录。你需要在目标 Bun 版本下重新安装对应全局工具。
</details>

<details>
<summary><strong>`.bvmrc` 怎么做项目级版本锁定？</strong></summary>

在项目根目录创建 `.bvmrc`，写入版本号（例如 `1.1.0`）。BVM 会按该版本解析并用于项目工作流。
</details>

<details>
<summary><strong>支持 skills 自动安装吗（例如读取 SKILL.md 自动装）？</strong></summary>

不支持。BVM 只负责 Bun 运行时和版本切换；skills 的安装与管理由 AI Agent 框架或对应工具链负责。
</details>

<details>
<summary><strong>怎么快速定位 BVM 环境问题？</strong></summary>

运行 `bvm doctor`。它会检查 `BVM_DIR`、`PATH`、shell 类型、目录权限和镜像连通性，并输出可直接复制的修复命令。使用 `bvm network test` 查看每个 registry 的延迟和失败信息。
</details>

---

## 设计哲学

### ArchSense (架构自举)
BVM 不分发沉重的预编译二进制文件。相反，它利用 **Bun 管理 Bun**。安装程序会首先下载一个极简的 Bun 运行时作为 BVM 的执行引擎，确保管理器自身始终运行在最优化的环境中。

### 原子化隔离
不同于仅切换 `PATH` 的管理器，BVM 实现了 **文件系统级锁定**。它在执行命令前动态注入唯一的 `BUN_INSTALL` 路径，确保不同版本间安装的全局包永不冲突。

---

## 排障

- **镜像下载失败**：运行 `bvm network test`。企业环境需要固定源时，使用 `BVM_REGISTRY=https://your-registry.example bvm install <version>`；显式模式不会使用公共回退。
- **切换版本后还存在 pm2/cowsay 等全局命令**：先执行 `bvm setup`，重启终端，再检查 `command -v bun`（macOS/Linux）是否指向 `~/.bvm/shims/bun`；Windows 用 `where.exe bun` 并确保 `...\\.bvm\\shims\\bun.cmd` 排第一。
- **切换版本后找不到某个全局命令**：这是预期行为（按版本隔离），请在当前版本下重新 `bun install -g <pkg>`。

---

## 项目链接

[关于 BVM](/zh/about) · [比较 Bun 版本管理器](/zh/compare-bun-version-managers) · [提交问题](https://github.com/EricLLLLLL/bvm/issues) · [参与讨论](https://github.com/EricLLLLLL/bvm/discussions)

## 开源协议

MIT © [EricLLLLLL](https://github.com/EricLLLLLL)
