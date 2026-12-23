---
title: How to switch Bun versions and pin a project with BVM
description: Use bvm install and bvm use to switch Bun versions, set a project version in .bvmrc and test another Bun release without changing the project.
---

# How to switch Bun versions with BVM

Use `bvm use 1.5.0` to switch to an installed Bun release. If a project needs to stay on a particular version, add a `.bvmrc` file to its root. You can then work in two terminals with different versions of Bun.

These examples use [BVM (Bun Version Manager)](/), the `bvm` command provided by [`bvm-core`](/bvm-core). [Install BVM](/#install-bvm) first and open a new terminal.

## Switch Bun versions with bvm use {#switch-the-active-bun-version}

From a directory without a project version, list the releases on your machine. Install 1.5.0 if it is missing.

```sh
bvm ls
bvm install 1.5.0
bun --version
```

Installing a release makes it active. To switch back to an **already installed** release, run `bvm use 1.5.0`. This updates the shared selection for terminals that use BVM and have no project or shell override.

| What you want | Command |
| --- | --- |
| Download the latest stable Bun | `bvm install latest` |
| Use the newest Bun already installed | `bvm use latest` |
| Run the test suite once with Bun 1.5.0 | `bvm run 1.5.0 test` |
| Update the BVM tool itself | `bvm upgrade` |

## Pin a project version with .bvmrc {#pin-a-version}

Suppose your app needs Bun 1.5.0 while your other repositories follow the latest stable release. Create a plain text file named `.bvmrc` at the root of the app with just this line.

```text
1.5.0
```

Keep the file in version control. A teammate can run the following commands in a fresh checkout on Windows, macOS or Linux.

```sh
bvm install
bun --version
```

Without an argument, `bvm install` reads the nearest `.bvmrc` and installs that release. Use a full version like `1.5.0`. A partial version like `1.5` will fail.

To check the pin, switch to a different installed version outside the project. Run `bun --version` in both directories. The app should still report `1.5.0`, even in its subdirectories.

## Why does Bun still show the old version?

BVM checks a shell override (`BVM_ACTIVE_VERSION`) first, then the closest `.bvmrc`, then the shared selection. Check the parent directories for a pin if `bvm use` appears to have no effect.

Run `bvm doctor` to check your setup. Use `Get-Command bun` in PowerShell or `command -v bun` in a POSIX shell to see which executable the terminal finds. If another Bun installation takes precedence, run `bvm setup`, reopen your terminal and check again.

[Fix PATH and download issues](/guide/troubleshooting) · [Compare Bun version managers](/compare-bun-version-managers)
