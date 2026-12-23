---
title: 用 BVM 在国内安装 Bun | 镜像选择与下载失败排查
description: 查看 npmmirror、腾讯云与 npm 官方源的连通性，用 bvm network test 排查超时，在 macOS、Linux 和 Windows 上为单次 Bun 安装指定镜像。
---

# 在国内用镜像安装 Bun

如果 `bvm install` 下载慢或超时，先测试当前网络，再决定是否指定镜像。BVM 默认会在 npmmirror、腾讯云和 npm 官方源中选择可用的下载源。还没有 `bvm` 命令时，先从 [BVM 官网安装版本管理器](/zh/#install-bvm)。

## 测试国内镜像和 npm 官方源

```sh
bvm network
bvm network test
```

`bvm network` 显示当前顺序。自动模式下，检测结果会缓存 24 小时。刚换过网络时，`bvm network test` 会重新测试各个源的 `/-/ping` 接口，刷新缓存。

| 输出 | 下一步 |
| --- | --- |
| `automatic`，至少一个源显示 `reachable` | 用 `bvm install latest` 安装最新稳定版。项目已有 `.bvmrc` 时，在项目目录执行 `bvm install` |
| `explicit`，只有一行 `custom` | 检查当前终端是否配置了 `BVM_REGISTRY` 或 `BVM_DOWNLOAD_MIRROR`。指定来源后，BVM 会停用公共源回退 |
| 所有源都显示 `unreachable` | 先检查代理、防火墙或网络限制。企业网络可能只允许访问内部 npm 镜像 |

## 为一次下载指定镜像

以下示例只对本次安装使用 npmmirror。企业环境请替换为获准使用的地址。

### macOS 或 Linux

```sh
BVM_REGISTRY=https://registry.npmmirror.com bvm install 1.5.0
```

### Windows PowerShell

在子进程里设置镜像，命令结束后当前 PowerShell 的配置保持不变。

```powershell
cmd.exe /d /c "set BVM_REGISTRY=https://registry.npmmirror.com&& bvm install 1.5.0"
```

安装后执行 `bun --version`。如果版本号与预期不同，检查[项目版本和终端设置](/zh/bun-version-manager#pin-a-version)。

## 源能连通，为什么下载仍然失败？

能连通检测接口，只说明该接口有响应。镜像还需要提供对应系统和架构的 Bun 包、下载地址以及 SHA-512 校验信息。

- **找不到版本**。新版本可能尚未同步。核对版本号和目标平台，稍后重试，或换用已同步的可信源。
- **SHA-512 校验失败**。不要手动解压使用该文件。确认下载源，改用可信源重新安装。
- **只有 `bun install` 安装项目依赖失败**。检查项目的 `bunfig.toml` 和 npm 配置。`BVM_REGISTRY` 控制 BVM 下载运行时的来源。

[查看 BVM 选源实现](https://github.com/EricLLLLLL/bvm/blob/main/src/utils/registry-selector.ts) · [排查 PATH 和全局工具问题](/zh/guide/troubleshooting)
