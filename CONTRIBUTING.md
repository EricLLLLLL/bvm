# Contributing to bvm

Thank you for your interest in contributing to bvm! We follow a standard Pull Request workflow.

## Prerequisites

*   [Bun](https://bun.sh/) (v1.0.0 or later) must be installed on your machine.

## Development Workflow

### 1. Fork & Clone
To contribute, you first need to fork the repository to your own GitHub account.
Then, clone your forked repository locally:

```bash
git clone https://github.com/<your-username>/bvm.git
cd bvm
git remote add upstream https://github.com/EricLLLLLL/bvm.git
```
This sets up your local repository to track both your fork (`origin`) and the original `EricLLLLLL/bvm` repository (`upstream`).

### 2. Setup
Install development dependencies:

```bash
bun install
```

### 3. Create a Branch
Create a new branch for your feature or fix. Please use a descriptive name:

```bash
git checkout -b feat/my-awesome-feature
# or
git checkout -b fix/issue-123
```

### 4. Develop & Test
Run the source code directly:

```bash
npx bun run src/index.ts <command>
```

**Running Tests:**

BVM has two types of tests:
1.  **Unit/Integration Tests**: Fast tests for internal logic.
    ```bash
    bun test
    ```
2.  **E2E Tests**: Comprehensive tests that verify the full CLI workflow in an isolated sandbox.
    ```bash
    bun test test/e2e
    ```

**Note:** E2E tests are slower but essential for verifying installation scripts and shell configuration changes. CI runs these automatically on Linux, macOS, and Windows.

### 5. Commit & Push
We follow [Conventional Commits](https://www.conventionalcommits.org/).

```bash
git add .
git commit -m "feat: add support for xyz"
git push origin feat/my-awesome-feature
```

### 6. Submit Pull Request
Go to the GitHub repository and open a Pull Request against the `main` branch.
*   Describe your changes clearly.
*   Link to any related issues.
*   Wait for code review and CI checks.

---

## Project Architecture

*   `src/index.ts`: Entry point.
*   `src/utils/semver-lite.ts`: Minimal semver implementation (replaces `semver`).
*   `install.sh` / `install.ps1`: Installation scripts.

## Release Process (Maintainers Only)

1. From a clean checkout with dependencies installed, run `bun run release patch` (or `minor` or `major`). The script prepares the version, installers, documentation and fingerprints for review. Skip the version bump if those changes are already included.
2. Run `bun run verify` and `bun run test:e2e`. On Linux or macOS, run `bun run test:e2e:npm` to build and install a temporary package offline. To check an existing archive, append its path to the command.
3. Review the prepared changes through the normal pull request process. A push to `main` starts the production workflow. GitHub Actions owns the release tag.
4. After the Ubuntu, macOS and Windows checks pass, the workflow checks for an unpublished npm version and authenticates with the repository's `NPM_TOKEN`. It builds and verifies the npm archive, creates an immutable tag, publishes the tested archive and attaches it with its SHA-256 checksum to GitHub Releases.

An existing npm version skips publication. A registry error stops the workflow. Before retrying a failed release, check the npm version and the commit associated with any existing tag.
