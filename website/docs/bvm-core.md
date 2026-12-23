---
title: What is bvm-core? Install the BVM CLI with npm
description: The bvm-core npm package installs BVM, the Bun Version Manager. Verify the package source, check which bvm your shell runs and choose the right upgrade command.
---

# What is bvm-core?

[`bvm-core`](https://www.npmjs.com/package/bvm-core) is the npm package for [BVM (Bun Version Manager)](/). Install the package once, then run `bvm` to manage Bun on Windows, macOS or Linux.

| Name | Where you use it |
| --- | --- |
| BVM | The open-source project maintained at [EricLLLLLL/bvm](https://github.com/EricLLLLLL/bvm) |
| `bvm-core` | The package name you pass to npm |
| `bvm` | The command for managing Bun versions |
| `bun` | The runtime that executes your code |

## Install BVM with npm

If you already use Node.js, check the package metadata before installing. The repository URL should point to `github.com/EricLLLLLL/bvm`.

```sh
npm view bvm-core name version repository.url
npm install -g bvm-core@latest --foreground-scripts
```

You can also use the [Bash or PowerShell installer](/#install-bvm). Choose one installation method so that your shell finds a single copy of BVM.

## Check the command and version

Open a new terminal and run `bvm --version` to see the version manager's release. Run `bun --version` to see the active Bun runtime. These two numbers change independently.

- To update an npm installation of BVM, run `npm install -g bvm-core@latest --foreground-scripts`.
- To download the latest stable Bun runtime, run `bvm install latest`.
- To use a release you already have, [switch versions with bvm use](/bun-version-manager).

If the command is missing after installation, [check the npm and shell setup](/from/npm).
