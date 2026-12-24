import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, test } from 'bun:test';

import { version } from '../package.json';

describe('built installer assets', () => {
  let home: string;
  let root: string;

  beforeEach(async () => {
    home = await mkdtemp(join(tmpdir(), 'bvm-built-'));
    root = join(home, '.bvm');
  });

  afterEach(async () => {
    await rm(home, { recursive: true, force: true });
  });

  function run(...cmd: string[]) {
    return Bun.spawnSync(cmd, {
      env: {
        ...process.env, HOME: home, BVM_DIR: root, BVM_TEST_MODE: 'true', BVM_INSTALL_SOURCE: '',
        BVM_REGION: 'global', SHELL: '/bin/bash', PATH: join(process.cwd(), 'node_modules/.bin') + ':' + process.env.PATH,
      },
    });
  }

  test('installs the current build and runs upgrade through the private host', async () => {
    expect(run('bash', 'install.sh', '--local').exitCode).toBe(0);
    const bvm = join(root, 'bin', 'bvm');
    expect(run(bvm, '--version').stdout.toString().trim()).toBe(version);
    const result = run(bvm, 'upgrade');
    expect(result.exitCode).toBe(0);
    expect(result.stdout.toString()).toContain('already up to date');
    expect(await readFile(join(root, 'bin', 'bvm-shim.sh'), 'utf8'))
      .toBe(await readFile('dist/bvm-shim.sh', 'utf8'));
  });

  test('a populated current directory survives an attempted install', async () => {
    const dir = join(root, 'current');
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, 'keep'), 'existing data');
    expect(run('bash', 'install.sh', '--local').exitCode).not.toBe(0);
    expect(await readFile(join(dir, 'keep'), 'utf8')).toBe('existing data');
  });

  test('PowerShell uses junctions and npm tarballs without recursively deleting link destinations', async () => {
    const ps = await readFile('install.ps1', 'utf8');
    expect(ps).toContain('tar -xf');
    expect(ps).toContain('.tgz');
    expect(ps).toContain('@oven/bun-windows-x64');
    expect(ps).toContain('New-Item -ItemType Junction');
    expect(ps).not.toMatch(/Remove-Item -Recurse -Force \$[A-Z_]+_LINK/);
  });
});
