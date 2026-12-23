## 安装 BVM

[BVM（Bun Version Manager）](/zh/about) 是一个开源的 Bun 版本管理工具。以下安装方式任选一种。使用 npm 时，安装的包名是 [`bvm-core`](/zh/bvm-core)，安装后使用的命令是 `bvm`。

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
