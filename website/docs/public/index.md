## Install BVM

[BVM (Bun Version Manager)](/about) is an open-source command-line tool. Choose one installer below. If you use npm, the package is [`bvm-core`](/bvm-core) and the command it installs is `bvm`.

- macOS / Linux (Bash) · `curl -fsSL https://bvm-core.nexsail.top/install | bash`
- Windows (PowerShell) · `irm https://bvm-core.nexsail.top/install | iex`
- npm · `npm install -g bvm-core@latest --foreground-scripts`

## Switch Bun versions

Open a new terminal outside a project with a `.bvmrc` file. For example, to run Bun 1.5.0, install it once and check the version your shell runs.

```sh
bvm install 1.5.0
bun --version
```

Already have several versions installed? Run `bvm ls` to list them and `bvm use 1.5.0` to switch back. To keep a project on a specific release, [pin Bun with .bvmrc](/bun-version-manager#pin-a-version). If you installed via npm, [check your shell setup](/from/npm).

## Official BVM downloads

Use the installers above or browse [GitHub Releases](https://github.com/EricLLLLLL/bvm/releases) for release notes and downloads. The [bvm-core package on npm](https://www.npmjs.com/package/bvm-core) lists published package versions. If you found several similarly named tools, [compare BVM, BunVM and Bum](/compare-bun-version-managers).
