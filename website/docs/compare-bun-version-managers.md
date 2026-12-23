---
title: BVM vs BunVM vs Bum | Choosing a Bun version manager
description: Compare BVM, BunVM and Bum by the commands they install, the project files they read and what happens when you switch Bun versions.
---

# BVM, BunVM and Bum compared

All three tools switch Bun versions. Start by checking the command in your team's setup instructions and the version file in the project root. The names look similar, but the commands and files differ.

| Tool | Switch command | What to look for |
| --- | --- | --- |
| [BVM](/) | `bvm use 1.5.0` | The [`bvm-core` npm package](/bvm-core) and a project `.bvmrc` |
| [BunVM](https://bunvm.com/) | `bunvm use 1.5.0` | A `.bun-version` file and Bash or Zsh integration on macOS or Linux |
| [Bum](https://owenizedd.github.io/bum/) | `bum use 1.5.0` | The `@owenizedd/bum` package or a standalone Rust binary |

## What happens if the version is missing?

With BVM, `bvm use` selects an installed version. Run `bvm install 1.5.0` to download and activate it first. BunVM documents separate `install` and `use` commands. Bum documents that `bum use` installs a missing version automatically.

## Which project file should I use?

If your team already uses `.bun-version` with BunVM, keep that workflow unless you plan a migration. For BVM, put a full version number in [`.bvmrc`](/bun-version-manager#pin-a-version). A teammate can then run `bvm install` in the checkout. This works in PowerShell on Windows as well as on macOS and Linux.

BVM also keeps globally installed tools separate for each Bun version. If a tool disappears after switching, [check which version owns it](/guide/troubleshooting).

This comparison covers the documented commands above. Check each project's linked documentation for current platform support.
