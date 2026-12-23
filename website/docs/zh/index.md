---
title: BVM 官网 | Bun 版本管理器安装、切换与项目配置
titleTemplate: false
description: 从 BVM 官网安装开源 Bun 版本管理工具。在 Windows、macOS 和 Linux 上用 bvm use 切换版本，用 .bvmrc 固定项目环境。支持国内镜像下载和全局工具隔离，npm 包名为 bvm-core。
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
      text: GitHub 源码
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
    link: /zh/guide/bun-mirrors
    linkText: 排查下载问题
---

<script setup>
import HomeLanding from '../.vitepress/components/HomeLanding.vue';
</script>

## 安装 BVM {#install-bvm}

[BVM（Bun Version Manager）](/zh/about) 是一个独立开源的 Bun 版本管理器。选择适合你的安装方式即可。通过 npm 安装时，包名是 [`bvm-core`](/zh/bvm-core)，安装后的命令是 `bvm`。已装好但找不到命令时，可以[检查 npm 和终端配置](/zh/from/npm)。

<HomeLanding locale="zh">

## 切换 Bun 版本

重新打开终端，进入不受 `.bvmrc` 约束的目录。以 Bun 1.5.0 为例，首次安装后可以直接检查当前使用的版本。

```sh
bvm install 1.5.0
bun --version
```

如果已经安装了多个版本，用 `bvm ls` 查看列表，运行 `bvm use 1.5.0` 即可切回。不同项目需要不同版本时，可以[用 .bvmrc 固定项目的 Bun 版本](/zh/bun-version-manager#pin-a-version)。

</HomeLanding>

## BVM 官网与下载渠道

本页提供 BVM 安装命令。[GitHub Releases](https://github.com/EricLLLLLL/bvm/releases) 提供各版本的发布记录和下载文件，[npm 上的 bvm-core](https://www.npmjs.com/package/bvm-core) 提供包信息和版本历史。需要核对同名工具时，可查看 [BVM、BunVM 和 Bum 的区别](/zh/compare-bun-version-managers)。
