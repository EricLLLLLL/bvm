import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export class E2ESandbox {
  public homeDir: string;
  public bvmDir: string;
  public npmPrefix: string;

  constructor() {
    this.homeDir = mkdtempSync(join(tmpdir(), 'bvm-e2e-npm-'));
    this.bvmDir = join(this.homeDir, '.bvm');
    this.npmPrefix = join(this.homeDir, '.npm-prefix');
  }

  env(extra: Record<string, string> = {}) {
    const npmBinDir = join(this.npmPrefix, 'node_modules', '.bin');
    const sep = process.platform === 'win32' ? ';' : ':';
    // Make sure BVM shims/bin take precedence in THIS process too (avoid interactive prompts).
    const bvmShimDir = join(this.bvmDir, 'shims');
    const bvmBinDir = join(this.bvmDir, 'bin');
    const path = `${bvmShimDir}${sep}${bvmBinDir}${sep}${npmBinDir}${sep}${process.env.PATH || ''}`;
    return {
      ...process.env,
      HOME: this.homeDir,
      USERPROFILE: this.homeDir,
      BVM_DIR: this.bvmDir,
      CI: '1',
      BVM_ACTIVE_VERSION: '',
      BVM_INSTALL_SOURCE: '',
      BVM_TEST_MODE: '',
      PATH: path,
      NO_COLOR: '1',
      ...extra,
    };
  }

  cleanup() {
    rmSync(this.homeDir, { recursive: true, force: true });
  }
}

function verifyArtifacts(root: string, version: string) {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.name, 'bvm-core');
  assert.equal(pkg.version, version);
  const files = {
    cli: 'dist/index.js',
    shim_win: 'dist/bvm-shim.js',
    shim_unix: 'dist/bvm-shim.sh',
    install_sh: 'install.sh',
    install_ps1: 'install.ps1',
  };
  for (const [key, file] of Object.entries(files)) {
    const bytes = readFileSync(join(root, file));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), pkg.bvm_artifact_sha256[key], file);
  }
  assert.ok(readFileSync(join(root, 'install.sh'), 'utf8').includes(`DEFAULT_BVM_VERSION="v${version}"`));
  assert.ok(readFileSync(join(root, 'install.ps1'), 'utf8').includes(`$DEFAULT_BVM_VER = "v${version}"`));
}

function runProtocol(tarball?: string) {
  // Native Windows setup persists the user PATH even with a temporary HOME.
  if (process.platform === 'win32') throw new Error('Run npm package verification in Linux, WSL or macOS.');
  const sandbox = new E2ESandbox();
  const { homeDir, npmPrefix, bvmDir } = sandbox;
  try {
    const tools = join(homeDir, 'tools');
    mkdirSync(tools);
    symlinkSync(process.execPath, join(tools, 'bun'));
    const env = sandbox.env({
      PATH: join(bvmDir, 'shims') + ':' + tools + ':' + process.env.PATH,
      SHELL: '/bin/bash',
      npm_config_cache: join(homeDir, 'npm-cache'),
      npm_config_offline: 'true',
      BVM_REGISTRY: 'http://127.0.0.1:1',
    });
    const run = (cmd: string, args: string[], cwd = homeDir) =>
      execFileSync(cmd, args, { cwd, env, encoding: 'utf8', timeout: 90_000 }).trim();
    const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
    if (!tarball) {
      run(process.execPath, ['run', 'build'], process.cwd());
      run(process.execPath, ['run', 'scripts/fingerprint.ts'], process.cwd());
      run('npm', ['pack', '--offline', '--pack-destination', homeDir], process.cwd());
      tarball = join(homeDir, `bvm-core-${version}.tgz`);
    }
    run('npm', ['install', '--prefix', npmPrefix, '--offline', '--omit=optional', '--no-audit',
      '--no-fund', '--foreground-scripts', resolve(tarball)]);
    const installed = join(npmPrefix, 'node_modules', 'bvm-core');
    verifyArtifacts(installed, version);
    const entry = join(npmPrefix, 'node_modules', '.bin', 'bvm');
    const wrapper = join(bvmDir, 'bin', 'bvm');
    const shim = join(bvmDir, 'shims', 'bun');
    assert.equal(run(entry, ['--version']), version);
    assert.equal(run(wrapper, ['--version']), version);
    assert.match(readFileSync(wrapper, 'utf8'), /export BVM_INSTALL_SOURCE="npm"/);
    assert.equal(run(shim, ['--version']), Bun.version);
    assert.ok(run(wrapper, ['ls']).includes('v' + Bun.version));
    run(wrapper, ['use', 'default']);
    const bin = join(bvmDir, 'current', 'bin');
    writeFileSync(join(bin, 'local-tool'), '#!/bin/sh\necho "$BUN_INSTALL"\n', { mode: 0o755 });
    run(wrapper, ['rehash', '--silent']);
    assert.equal(run(join(bvmDir, 'shims', 'local-tool'), []), join(bvmDir, 'versions', 'v' + Bun.version));

    // Simulate a package update after the user has switched away from the private host.
    const alternate = join(bvmDir, 'versions', 'v0.0.1', 'bin');
    mkdirSync(alternate, { recursive: true });
    writeFileSync(join(alternate, 'bun'), '#!/bin/sh\necho 0.0.1\n', { mode: 0o755 });
    run(wrapper, ['default', '0.0.1']);
    run(wrapper, ['use', 'default']);
    const current = readlinkSync(join(bvmDir, 'current'));
    run('npm', ['rebuild', 'bvm-core', '--prefix', npmPrefix, '--offline', '--foreground-scripts'], npmPrefix);
    assert.match(readFileSync(wrapper, 'utf8'), /export BVM_INSTALL_SOURCE="npm"/);
    assert.equal(readlinkSync(join(bvmDir, 'current')), current);
    assert.equal(readFileSync(join(bvmDir, 'aliases', 'default'), 'utf8').trim(), 'v0.0.1');
    assert.equal(run(shim, ['--version']), '0.0.1');
    assert.equal(run(entry, ['--version']), version);
    assert.ok(!existsSync(join(homeDir, '.bun')), 'Global tools leaked outside BVM_DIR');
    // Exercise the published Bash installer using this archive as a local registry.
    // No dist-tags file: the installer must request the exact fallback version.
    const registry = join(homeDir, 'registry');
    mkdirSync(join(registry, 'bvm-core'), { recursive: true });
    const integrity = 'sha512-' + createHash('sha512').update(readFileSync(tarball)).digest('base64');
    writeFileSync(join(registry, 'bvm-core', version), JSON.stringify({
      dist: { tarball: pathToFileURL(resolve(tarball)).href, integrity },
    }));
    const standalone = join(homeDir, 'standalone');
    const standaloneEnv = sandbox.env({
      PATH: tools + ':' + process.env.PATH,
      SHELL: '/bin/bash',
      BVM_REGION: 'global',
      BVM_DIR: standalone,
      BVM_REGISTRY: pathToFileURL(registry).href,
      BVM_INSTALL_VERSION: '',
    });
    const opts = { cwd: homeDir, env: standaloneEnv, encoding: 'utf8' as const, timeout: 30_000 };
    execFileSync('bash', [join(installed, 'install.sh')], opts);
    assert.equal(execFileSync(join(standalone, 'bin', 'bvm'), ['--version'], opts).trim(), version);
    assert.equal(execFileSync(join(standalone, 'shims', 'bun'), ['--version'], opts).trim(), Bun.version);
    console.log(`Verified bvm-core@${version} npm install, fingerprints, launchers, switching, reinstall and Bash installer.`);
  } finally {
    sandbox.cleanup();
  }
}

if (import.meta.main) runProtocol(process.argv[2]);
