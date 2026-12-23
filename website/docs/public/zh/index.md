## 安装 BVM

[BVM（Bun Version Manager）](/zh/about) 是一个独立开源的 Bun 版本管理器。选择适合你的安装方式即可。通过 npm 安装时，包名是 [`bvm-core`](/zh/bvm-core)，安装后的命令是 `bvm`。已装好但找不到命令时，可以[检查 npm 和终端配置](/zh/from/npm)。

- macOS / Linux (Bash) · `curl -fsSL https://bvm-core.nexsail.top/install | bash`
- Windows (PowerShell) · `irm https://bvm-core.nexsail.top/install | iex`
- npm · `npm install -g bvm-core@latest --foreground-scripts`

## 切换 Bun 版本

重新打开终端，进入不受 `.bvmrc` 约束的目录。以 Bun 1.5.0 为例，首次安装后可以直接检查当前使用的版本。

```sh
bvm install 1.5.0
bun --version
```

如果已经安装了多个版本，用 `bvm ls` 查看列表，运行 `bvm use 1.5.0` 即可切回。不同项目需要不同版本时，可以[用 .bvmrc 固定项目的 Bun 版本](/zh/bun-version-manager#pin-a-version)。

## BVM 官网与下载渠道

本页提供 BVM 安装命令。[GitHub Releases](https://github.com/EricLLLLLL/bvm/releases) 提供各版本的发布记录和下载文件，[npm 上的 bvm-core](https://www.npmjs.com/package/bvm-core) 提供包信息和版本历史。需要核对同名工具时，可查看 [BVM、BunVM 和 Bum 的区别](/zh/compare-bun-version-managers)。
