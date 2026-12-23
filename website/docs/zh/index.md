---
title: BVM（Bun 版本管理器）| 安装、切换和固定 Bun 版本
titleTemplate: false
description: 用 BVM（Bun Version Manager）在 Windows、macOS 和 Linux 上安装和切换 Bun 版本。支持国内镜像下载、用 .bvmrc 固定项目版本，以及按版本隔离全局工具。npm 包名为 bvm-core。
layout: home

hero:
  name: "BVM"
  text: "Bun 版本管理器"
  tagline: "在 Windows、macOS 和 Linux 上安装和切换 Bun，让每个项目使用自己的版本。"
  image:
    src: /logo.svg
    alt: BVM
  actions:
    - theme: brand
      text: 安装 BVM
      link: "#install-bvm"
    - theme: alt
      text: 切换 Bun 版本
      link: /zh/bun-version-manager
    - theme: alt
      text: 在 GitHub 上加星
      link: https://github.com/EricLLLLLL/bvm

features:
  - title: 为每个项目固定 Bun 版本
    details: 把版本号写入 .bvmrc。在项目根目录或子目录运行 Bun 时，BVM 会自动读取它。
    link: /zh/bun-version-manager
    linkText: 查看多项目示例
  - title: 按版本隔离全局工具
    details: 各个 Bun 版本有独立的全局包目录。切回原来的版本，就能继续使用之前安装的工具。
    link: /zh/guide/getting-started
    linkText: 阅读使用指南
  - title: 中国大陆公共镜像可靠下载
    details: 支持 npmmirror、腾讯云和 npm 官方源。下载失败时自动换源，下载完成后校验 SHA-512。
    link: /zh/guide/troubleshooting
    linkText: 排查下载问题
---

<script setup>
import HomeLanding from '../.vitepress/components/HomeLanding.vue';
</script>

## 安装 BVM {#install-bvm}

[BVM（Bun Version Manager）](/zh/about) 是一个开源的 Bun 版本管理工具。以下安装方式任选一种。使用 npm 时，安装的包名是 [`bvm-core`](/zh/bvm-core)，安装后使用的命令是 `bvm`。

<HomeLanding locale="zh">

## 切换 Bun 版本

重新打开终端，进入不受 `.bvmrc` 约束的目录。以 Bun 1.5.0 为例，首次安装后可以直接检查当前使用的版本。

```sh
bvm install 1.5.0
bun --version
```

如果已经安装了多个版本，用 `bvm ls` 查看列表，运行 `bvm use 1.5.0` 即可切回。不同项目需要不同版本时，可以[用 .bvmrc 固定项目的 Bun 版本](/zh/bun-version-manager#pin-a-version)。

</HomeLanding>
