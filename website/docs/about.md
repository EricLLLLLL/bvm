---
title: About BVM | Official website, GitHub releases and npm package
description: Find the official BVM (Bun Version Manager) website, source repository and bvm-core package. Check where a release came from before installing it.
faqs:
  - question: Is BVM maintained by the Bun team?
    answer: BVM is an independent open-source project maintained by EricLLLLLL. The Bun team publishes the runtime at bun.com.
  - question: Can I use BVM alongside a Node.js version manager?
    answer: Yes. BVM manages Bun. You can keep using nvm or fnm for Node.js.
---

# About BVM (Bun Version Manager)

BVM is an open-source tool for managing Bun on Windows, macOS and Linux. Use it to [switch Bun versions](/bun-version-manager) or keep an older project on a release that still passes its tests. Each Bun version has its own global tools.

## Official BVM website, releases and source code

| What you need | Where to find it |
| --- | --- |
| Install BVM | [BVM website](/#install-bvm) with Bash, PowerShell and npm instructions |
| Inspect the code or license | [EricLLLLLL/bvm](https://github.com/EricLLLLLL/bvm) on GitHub, under the [MIT license](https://github.com/EricLLLLLL/bvm/blob/main/LICENSE) |
| Read release notes or download a specific release | [GitHub Releases](https://github.com/EricLLLLLL/bvm/releases) |
| Install with npm | [bvm-core](https://www.npmjs.com/package/bvm-core), which provides the `bvm` command |
| Report a bug | [GitHub Issues](https://github.com/EricLLLLLL/bvm/issues) |

## How can I check which BVM I found?

Different tools use similar names. Run `npm view bvm-core name version repository.url` and check that the repository points to `github.com/EricLLLLLL/bvm`. Compare the package version with `bvm --version` to see if your installed copy is current. The command `bun --version` reports the runtime version.

See [how BVM, BunVM and Bum differ](/compare-bun-version-managers) or [check the command paths after npm installation](/from/npm).

## Is BVM maintained by the Bun team?

BVM is an independent open-source project maintained by [EricLLLLLL](https://github.com/EricLLLLLL). The Bun team publishes the runtime at [bun.com](https://bun.com/).

## Can I use BVM alongside a Node.js version manager?

Yes. BVM manages Bun. You can keep using nvm or fnm for Node.js.
