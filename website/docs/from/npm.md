---
title: Fix bvm command not found after installing BVM with npm
description: Verify the global bvm-core package and check PATH in Windows PowerShell, macOS or Linux. Find which Bun executable runs if your version does not change.
---

# Fix “bvm command not found” after npm installation

The [bvm-core package on npm](https://www.npmjs.com/package/bvm-core) installs a command named `bvm`. If you haven't installed it yet, [choose an installer on the BVM website](/#install-bvm) or [check the package and its source](/bvm-core).

## Check the global npm directory

Open a new terminal and run these checks.

```sh
npm ls -g bvm-core --depth=0
npm prefix -g
bvm --version
```

If the first command doesn't list a version of `bvm-core`, the package is missing from the active npm environment. If you use a Node.js version manager, check whether you switched Node.js versions before [installing again](/bvm-core).

If npm lists the package but your shell reports `bvm: command not found` or “bvm is not recognized”, check that your `PATH` includes the global command directory.

| Platform | Where npm puts global commands |
| --- | --- |
| Windows | The directory printed by `npm prefix -g` |
| macOS and Linux | The `bin` directory under the path printed by `npm prefix -g` |

## Check command paths in Windows PowerShell

```powershell
Get-Command bvm, bun -All
where.exe bun
```

With the default setup, `.bvm\shims\bun.cmd` should appear before any other Bun executable.

## Check command paths on macOS and Linux

```sh
command -v bvm
command -v bun
```

The second command should point to `~/.bvm/shims/bun` by default. If you set a custom `BVM_DIR`, look for the `shims` directory there.

## BVM runs but the Bun version stays the same

Run `bvm doctor`. If another Bun installation takes priority, run `bvm setup` to update your shell configuration. Reopen the terminal and check `bun --version`.

If the path is correct, check [the project's .bvmrc file and any shell override](/bun-version-manager#pin-a-version). For failed downloads or missing global tools, see [Troubleshooting](/guide/troubleshooting).
