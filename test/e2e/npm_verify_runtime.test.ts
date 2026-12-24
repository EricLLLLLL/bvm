import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readlinkSync, symlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { expect, test } from 'bun:test';

import { E2ESandbox } from '../../scripts/verify-e2e-npm';

test.skipIf(process.platform === 'win32')('bootstraps from the platform dependency without Bun on PATH', () => {
  const sandbox = new E2ESandbox();
  const { bvmDir, homeDir } = sandbox;
  try {
    const tools = join(homeDir, 'tools');
    mkdirSync(tools);
    for (const name of ['which', 'sysctl', 'cat']) {
      const binary = Bun.which(name);
      if (binary) symlinkSync(binary, join(tools, name));
    }
    const modules = join(homeDir, 'node_modules');
    const root = join(modules, 'bvm-core');
    for (const file of ['package.json', 'scripts/postinstall.js', 'dist/index.js']) {
      mkdirSync(dirname(join(root, file)), { recursive: true });
      copyFileSync(file, join(root, file));
    }
    const arch = process.arch === 'arm64' ? 'aarch64' : 'x64';
    const bin = join(modules, '@oven', `bun-${process.platform}-${arch}`, 'bin');
    mkdirSync(bin, { recursive: true });
    symlinkSync(process.execPath, join(bin, 'bun'));
    const env = sandbox.env({ PATH: tools, SHELL: '/bin/bash', npm_execpath: 'npm-cli.js' });
    execFileSync(Bun.which('node')!, [join(root, 'scripts/postinstall.js')], { cwd: root, env });
    expect(readlinkSync(join(bvmDir, 'current'))).toEndWith('versions/v' + Bun.version);
    expect(readlinkSync(join(bvmDir, 'runtime', 'current'))).toEndWith('runtime/v' + Bun.version);
    const version = execFileSync(join(bvmDir, 'bin', 'bvm'), ['--version'], { env, encoding: 'utf8' });
    expect(version.trim()).toBe(require('../../package.json').version);
  } finally {
    sandbox.cleanup();
  }
}, 30_000);
