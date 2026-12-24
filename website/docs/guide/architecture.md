---
title: BVM architecture and Bun runtime isolation
description: Trace a Bun command through BVM shell shims, runtime directories and registry selection. Explore how the CLI is installed, tested, upgraded and released.
---

# BVM Architecture Map

This is an orientation map for the current design. Verify mutable details against the checked-out repository before acting.

## Contents

1. Runtime model
2. Installation surfaces
3. CLI structure
4. Shims and shell integration
5. Registry and artifact flow
6. Upgrade flow
7. Tests and release
8. Current review hotspots

## 1. Runtime model

BVM keeps two distinct concepts under `BVM_DIR`:

- `runtime/<version>` stores physical Bun runtimes managed by BVM.
- `runtime/current` points to the private Bun runtime that executes BVM.
- `versions/<version>` exposes installed versions to user-facing version management.
- `current` points to the user's active Bun version.
- `aliases/` stores named version targets, including the default alias.
- `src/`, `bin/`, and `shims/` contain the installed CLI core and command proxies.

The private host runtime and active user runtime must remain independently replaceable.

## 2. Installation surfaces

The supported installation surfaces are:

- `install.sh` for POSIX environments.
- `install.ps1` for Windows PowerShell.
- `scripts/postinstall.js` for npm or Bun package installation.

They share behavioral contracts:

1. Resolve BVM package metadata through an npm-compatible registry.
2. Require SHA-512 integrity metadata and verify the downloaded archive.
3. Reject BVM-owned shims as bootstrap runtimes.
4. Establish the private runtime and active-version links or junctions.
5. install the CLI core and platform shims inside `BVM_DIR`.
6. Configure PATH with deterministic BVM precedence.
7. Preserve the official Bun installation and unrelated user files.

The scripts are platform-specific implementations. Keep behavior aligned through contract tests and generated templates rather than forcing textual duplication.

## 3. CLI structure

- `src/index.ts` is the composition root and command registration surface.
- `src/cli/app.ts` parses arguments, validates options, dispatches handlers, and centralizes top-level error reporting.
- `src/commands/` connects CLI commands to version, runtime and platform operations.
- `src/core/version.ts` resolves user selections, aliases and project pins. `src/core/runtime.ts` stages installations and activates user runtimes.
- `src/core/artifacts/` verifies downloads and replaces standalone release files.
- `src/platform/` generates launchers and manages shell profiles and Windows settings.
- `src/api.ts` owns registry and release metadata access.
- `src/utils/` contains focused utilities; `src/utils.ts` still contains shared filesystem helpers.
- `src/command-runner.ts` standardizes progress and failure presentation.

The current handler contract is equivalent to:

```ts
type CliFlags = Record<string, boolean | string | undefined>;
type ActionHandler = (args: string[], flags: CliFlags) => Promise<void> | void;
```

Keep parsing and routing small. Move reusable behavior into commands or focused utilities only when it has a clear owner.

## 4. Shims and shell integration

Generated templates live under `src/templates/` and are exported to `dist/` during build.

Shims check `BVM_ACTIVE_VERSION`, the nearest ancestor or local `.bvmrc` with a nonempty first line, `current`, then the default alias. Both `bvm use` and `bvm install` accept a project pin when no argument is given. Each runtime has its own global tools.

Shell configuration uses standardized markers:

```text
# >>> bvm initialize >>>
# <<< bvm initialize <<<
```

The block is kept at the end of the relevant shell configuration file to preserve PATH precedence. Windows persists PATH through user environment settings and may additionally update the PowerShell profile.

## 5. Registry and artifact flow

BVM uses npm-compatible registry metadata for BVM packages and Bun runtime packages. `src/utils/registry-selector.ts` owns the shared candidate model, versioned health cache, ranking, and explicit-source precedence. Automatic mode ranks npmmirror, Tencent Cloud's npm mirror, and npmjs. Metadata and archive failures advance through that ordered list.

`BVM_REGISTRY` and `BVM_DOWNLOAD_MIRROR` select one authoritative custom source. Explicit mode does not silently fall back to the public catalog. `bvm network` reads the cached ranking; `bvm network test` refreshes connectivity and latency data.

Published BVM artifacts are available through:

- The `bvm-core` npm package, which includes `dist/index.js`, platform shims, installers, and postinstall logic.
- GitHub Release attachments for the immutable release tag.
- The website install function, which resolves the published version and serves the tagged installer.

Git tags do not currently contain generated `dist/` files. Do not construct GitHub jsDelivr `dist/` URLs from a tag.

## 6. Upgrade flow

`src/commands/upgrade.ts` supports two paths:

- Package-manager installation: execute a global npm or Bun package upgrade using the selected registry.
- Standalone installation: read the latest npm release metadata, download the package tarball, then replace the CLI core and the applicable platform shim.

Standalone upgrades verify SHA-512, run the candidate CLI to check its version, and render launchers in a staging directory under `BVM_DIR`. The embedded and packaged shims must match. If replacement fails, BVM restores previously replaced files. The upgrade preserves profiles, PATH and version links. Run `bvm setup` to reconfigure shell integration.

## 7. Tests and release

The current CI matrix covers Ubuntu, macOS, and Windows. POSIX-heavy suites and native Windows suites are intentionally separated. Linux runs coverage. Linux and macOS install the packed npm archive in a temporary home and verify its fingerprints, commands and reinstall behavior.

The local `release` script prepares files for review. On a push to `main`, all three platforms must pass before the production job can run. The job checks npm for a new version, verifies authentication, tests the archive, creates an immutable tag, and publishes the same archive. It uploads release files and a SHA-256 checksum to GitHub, triggers mirror sync and purges jsDelivr's npm cache.

Inspect these files for current behavior:

- `package.json`
- `.github/workflows/ci.yml`
- `.github/workflows/auto-release.yml`
- `scripts/release.ts`
- `test/release_contract.test.ts`

## 8. Current review hotspots

- Keep project selection consistent across the CLI and both platform shims.
- Verify that changes to `src/core/runtime.ts` preserve global tools and the independent private host.
- Check `scripts/postinstall.js`, `install.sh` and `install.ps1` against their installer contracts.
- Exercise rollback and preservation of shell configuration when changing standalone upgrades.
