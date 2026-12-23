---
title: BVM (Bun Version Manager) | Install and switch Bun versions
titleTemplate: false
description: Install BVM (bvm-core) on Windows, macOS or Linux. Switch Bun versions with bvm use, pin a runtime per project with .bvmrc and keep global tools separate.
layout: home

hero:
  name: "BVM"
  text: "Bun Version Manager"
  tagline: "Install and switch Bun versions on Windows, macOS and Linux. Keep each project on the version it needs."
  image:
    src: /logo.svg
    alt: BVM
  actions:
    - theme: brand
      text: Install BVM
      link: "#install-bvm"
    - theme: alt
      text: Switch Bun versions
      link: /bun-version-manager
    - theme: alt
      text: GitHub
      link: https://github.com/EricLLLLLL/bvm

features:
  - title: One Bun version per project
    details: Put the version in .bvmrc. BVM reads it when you run Bun, including from a subdirectory.
    link: /bun-version-manager
    linkText: Pin a Bun version
  - title: Isolated global tools
    details: Each Bun version has its own global packages. Switch back and the tools you installed there are available again.
    link: /guide/getting-started
    linkText: Read the setup guide
  - title: Reliable public mirrors for mainland China
    details: BVM tries npmmirror, Tencent Cloud and npm, then checks the download against its SHA-512 digest.
    link: /guide/bun-mirrors
    linkText: Troubleshoot downloads
---

<script setup>
import HomeLanding from './.vitepress/components/HomeLanding.vue';
</script>

## Install BVM

[BVM (Bun Version Manager)](/about) is an open-source command-line tool. Choose one installer below. If you use npm, the package is [`bvm-core`](/bvm-core) and the command it installs is `bvm`.

<HomeLanding locale="en">

## Switch Bun versions

Open a new terminal outside a project with a `.bvmrc` file. For example, to run Bun 1.5.0, install it once and check the version your shell runs.

```sh
bvm install 1.5.0
bun --version
```

Already have several versions installed? Run `bvm ls` to list them and `bvm use 1.5.0` to switch back. To keep a project on a specific release, [pin Bun with .bvmrc](/bun-version-manager#pin-a-version). If you installed via npm, [check your shell setup](/from/npm).

</HomeLanding>

## Official BVM downloads

Use the installers above or browse [GitHub Releases](https://github.com/EricLLLLLL/bvm/releases) for release notes and downloads. The [bvm-core package on npm](https://www.npmjs.com/package/bvm-core) lists published package versions. If you found several similarly named tools, [compare BVM, BunVM and Bum](/compare-bun-version-managers).
