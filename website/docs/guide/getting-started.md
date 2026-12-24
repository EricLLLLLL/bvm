---
title: Install BVM on Windows, macOS or Linux
description: Choose the PowerShell, Bash or npm installer, check your first Bun version and learn the BVM commands for managing multiple projects and global packages.
---

# BVM (Bun Version Manager)

BVM installs and switches Bun versions on Windows, macOS and Linux. Pin a version per project with `.bvmrc` and keep global tools separate for each Bun version.

[Official BVM website](/) · [Install BVM](/#install-bvm) · [Switch Bun versions](/bun-version-manager) · [中文文档](/zh/guide/getting-started)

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

## Install BVM

Choose one installer. For reliable Bun installation in mainland China, BVM selects a reachable registry from npmmirror, Tencent Cloud and npm and verifies the downloaded runtime with SHA-512.

### macOS and Linux (Bash)

```bash
curl -fsSL https://bvm-core.nexsail.top/install | bash
```

### Windows (PowerShell)

```powershell
irm https://bvm-core.nexsail.top/install | iex
```

On Windows ARM64, BVM selects the native ARM64 package when downloading Bun. Choose a release with a Windows ARM64 build, such as Bun 1.5.0.

### Install bvm-core with npm

If you have Node.js and npm, the [`bvm-core` package](https://www.npmjs.com/package/bvm-core) provides the `bvm` command.

```bash
npm install -g bvm-core@latest --foreground-scripts
```

### Verify the installation and choose a Bun version

Open a new terminal in your project. If it has a `.bvmrc` file, run `bvm install` to use the pinned version. For a project without a pin, try the latest stable release.

```sh
bvm --version
bvm install latest
bun --version
```

If a command is missing, [check the npm setup and PATH](/from/npm) or run `bvm doctor`. For coding agents, see the [automated installation and verification guide](/for-ai-clients).

---

## Key Features

- **🚀 No Shell Startup Hook**: BVM resolves Bun versions when its shims are invoked instead of running a version-manager hook during shell startup.
- **🛡️ Bunker Architecture**: BVM manages its own isolated Bun runtime, ensuring stability even if your system Bun is broken or missing.
- **🛡️ Atomic Isolation**: Each Bun version has its own global package directory. No more conflicts.
- **🌏 Mainland China First**: Ranks npmmirror, Tencent Cloud, and npmjs by cached health, then falls back across them for metadata and runtime downloads.
- **📦 Zero Dependency**: BVM bootstraps itself. No pre-requisites required (it can reuse your system Bun or download its own).

---

## Public Mirror Engine

Automatic mode uses these public registries:

1. `https://registry.npmmirror.com`
2. `https://mirrors.cloud.tencent.com/npm`
3. `https://registry.npmjs.org`

Health results are cached for 24 hours. Inspect the current order or force a fresh connectivity test:

```bash
bvm network
bvm network test
```

To pin a source, set `BVM_REGISTRY` (or the compatibility alias `BVM_DOWNLOAD_MIRROR`). An explicit source is authoritative, so BVM does not silently fall back to public registries:

```bash
BVM_REGISTRY=https://registry.npmmirror.com bvm install 1.5.0
```

These variables control BVM metadata and runtime downloads. The registry in `~/.bunfig.toml` controls later package installation performed by Bun.

---

## Usage

### Basic Commands

*   `bvm install latest`: Install the latest stable version of Bun.
*   `bvm install 1.1.0`: Install a specific version.
*   `bvm use 1.1.0`: Switch the active Bun version immediately.
*   `bvm default 1.1.0`: Set a global default version for new shell sessions.
*   `bvm ls`: List all locally installed versions.
*   `bvm ls-remote`: List all available versions from the registry.
*   `bvm network`: Show the cached public-mirror order and health.
*   `bvm network test`: Test every active mirror and refresh the health cache.
*   `bvm uninstall 1.1.0`: Remove a specific version.
*   `bvm upgrade` updates BVM. Standalone installations verify the package and stage the CLI and launchers before replacing files. A replacement error triggers rollback. Shell profiles, PATH and version links are left alone. Run `bvm setup` to refresh shell integration. Package manager installations use npm or Bun for upgrades.

### Running Commands

You can run a command with a specific Bun version without switching your global environment:
```bash
bvm run 1.0.30 index.ts
```

### Aliases

Create custom names for specific versions:
```bash
bvm alias prod 1.1.0
bvm use prod
```

### Configuration (.bvmrc)

Pin a full Bun version in the first line of `.bvmrc` at the project root.

```bash
echo "1.1.0" > .bvmrc
```

From the project or a subdirectory, run `bvm install` to install the pin or `bvm use` to switch to it if already installed. Both commands search upward for the nearest `.bvmrc` with a nonempty first line. For `bun` and `bunx`, a session override takes priority over the project pin, followed by `current` and the default alias.

---

## Frequently asked questions

<details>
<summary><strong>How to switch Bun versions on Windows/macOS/Linux quickly?</strong></summary>

Install with one command, then use `bvm install <version>` and `bvm use <version>`. BVM supports Windows, macOS, and Linux with the same CLI workflow.
</details>

<details>
<summary><strong>Is BVM like nvm/fnm but for Bun?</strong></summary>

Yes. BVM is a Bun version manager, similar in concept to nvm/fnm. It adds Bun-focused isolation, shell shims, and self-bootstrap runtime behavior for stable multi-version workflows.
</details>

<details>
<summary><strong>Why do global packages disappear after switching Bun versions?</strong></summary>

This is expected. BVM uses per-version global package isolation. Install global tools under each Bun version that needs them.
</details>

<details>
<summary><strong>How does `.bvmrc` work for project-level Bun version pinning?</strong></summary>

Create a `.bvmrc` file in your project root with a version string (for example, `1.1.0`). BVM resolves and applies that version for project workflows.
</details>

<details>
<summary><strong>Does BVM auto-install AI agent skills from SKILL.md?</strong></summary>

No. BVM manages Bun runtimes and version switching. Skill installation is handled by your AI agent framework/tooling, not by BVM itself.
</details>

<details>
<summary><strong>How to diagnose BVM environment issues quickly?</strong></summary>

Run `bvm doctor`. It checks `BVM_DIR`, `PATH`, shell type, permissions, and mirror connectivity, and prints copy-ready fix commands. Run `bvm network test` for per-registry latency and failure details.
</details>

---

## Troubleshooting

- **Quick diagnostics (`doctor`)**
  ```bash
  bvm doctor
  ```
  `bvm doctor` now checks `BVM_DIR`, `PATH`, shell type, directory permission, and network connectivity.
  Each item is shown as `PASS / WARN / FAIL` with a copy-ready fix command.

- **Mirror download failures**: run `bvm network test`. If your organization requires one registry, retry with `BVM_REGISTRY=https://your-registry.example bvm install <version>`; explicit mode will not use public fallbacks.

- **Global tools are not isolated after switching versions**: run `bvm setup`, restart your terminal, and make sure `command -v bun` points to `~/.bvm/shims/bun` (macOS/Linux). On Windows, use `where.exe bun` and ensure `...\\.bvm\\shims\\bun.cmd` is first.
- **A global tool is missing after switching versions**: this is expected (per-version isolation). Reinstall it under the active Bun version.

---

## Design Philosophy

### ArchSense (Self-Bootstrapping)
BVM does not ship with heavy pre-compiled binaries. Instead, it uses **Bun to manage Bun**. The installer downloads a minimal Bun runtime to serve as BVM's execution engine, ensuring the manager itself is always running on the most optimized environment.

### Atomic Isolation
Unlike managers that only switch the `PATH`, BVM performs **Filesystem-level Locking**. It dynamically injects a unique `BUN_INSTALL` path for every version, ensuring that global packages installed in one version never conflict with another.

---

## Project links

[About BVM](/about) · [Compare Bun version managers](/compare-bun-version-managers) · [Report a bug](https://github.com/EricLLLLLL/bvm/issues) · [Discussions](https://github.com/EricLLLLLL/bvm/discussions)

## License

MIT © [EricLLLLLL](https://github.com/EricLLLLLL)
