---
title: Install Bun with BVM mirrors in mainland China
description: Check npmmirror, Tencent Cloud and npm with bvm network test. Choose a registry for one Bun download on Windows, macOS or Linux and diagnose failed installs.
---

# Install Bun with a mirror in mainland China

If `bvm install` times out, test the network before changing your registry. BVM automatically selects from npmmirror, Tencent Cloud and the npm registry. If you don't have the `bvm` command yet, [install BVM first](/#install-bvm).

## Test the Bun download mirrors

```sh
bvm network
bvm network test
```

`bvm network` shows the current order. In automatic mode, BVM caches results for 24 hours. After changing networks, run `bvm network test` to probe each registry's `/-/ping` endpoint and refresh the cache.

| Output | What to do |
| --- | --- |
| `automatic` with at least one `reachable` registry | Run `bvm install latest` for the latest stable release. In a project with a `.bvmrc`, run `bvm install` to use its pin |
| `explicit` with a single `custom` entry | Check your shell for `BVM_REGISTRY` or `BVM_DOWNLOAD_MIRROR`. Setting a registry disables fallback to the other mirrors |
| All entries show `unreachable` | Check the proxy, firewall or network policy. Your organization may require an internal npm mirror |

## Use a mirror for one download

These examples use npmmirror for a single installation. If your organization requires a specific registry, substitute its approved URL.

### macOS or Linux

```sh
BVM_REGISTRY=https://registry.npmmirror.com bvm install 1.5.0
```

### Windows PowerShell

Run the command in a child process to keep your PowerShell environment unchanged.

```powershell
cmd.exe /d /c "set BVM_REGISTRY=https://registry.npmmirror.com&& bvm install 1.5.0"
```

Run `bun --version` after installation. If the version differs from what you expect, check [project pins and shell overrides](/bun-version-manager#pin-a-version).

## Why can a reachable registry fail to install Bun?

The connectivity test checks one endpoint. The registry also needs to serve the Bun package for your platform and architecture, a download URL and SHA-512 integrity metadata.

- **Version missing.** A new release may still be syncing. Check the version and platform, then retry later or use a trusted registry that has the release.
- **SHA-512 mismatch.** Avoid using the downloaded archive. Verify the source and retry the installation with a trusted registry.
- **Only project dependencies fail during `bun install`.** Check your project's `bunfig.toml` and npm configuration. `BVM_REGISTRY` controls where BVM looks for the runtime.

[Read the registry selection code](https://github.com/EricLLLLLL/bvm/blob/main/src/utils/registry-selector.ts) · [Troubleshoot PATH and global tools](/guide/troubleshooting)
