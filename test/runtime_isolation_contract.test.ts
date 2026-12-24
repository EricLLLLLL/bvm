import { mkdir, mkdtemp, readFile, readlink, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, test } from 'bun:test';

import { runBvm } from './test-utils';

describe('isolation of the private host and user version', () => {
  let home: string;
  let root: string;

  beforeEach(async () => {
    home = await mkdtemp(join(tmpdir(), 'bvm-isolation-'));
    root = join(home, '.bvm');
    await mkdir(join(root, 'runtime', 'v1.5.0'), { recursive: true });
    await symlink('v1.5.0', join(root, 'runtime', 'current'));
    await mkdir(join(root, 'versions', 'v1.3.4', 'bin'), { recursive: true });
    await writeFile(join(root, 'versions', 'v1.3.4', 'bin', 'bun'), 'fixture');
  });

  afterEach(async () => {
    await rm(home, { recursive: true, force: true });
  });

  const run = (...args: string[]) => runBvm(args, home, { HOME: home, BVM_DIR: root, SHELL: '/bin/bash' });

  test('setup and activation never replace the host even when the default differs', async () => {
    expect((await run('default', '1.3.4')).exitCode).toBe(0);
    expect((await run('setup', '--silent')).exitCode).toBe(0);
    expect(await readlink(join(root, 'runtime', 'current'))).toBe('v1.5.0');
    expect((await run('use', '1.3.4')).exitCode).toBe(0);
    expect(await readlink(join(root, 'current'))).toEndWith('versions/v1.3.4');
    expect(await readlink(join(root, 'runtime', 'current'))).toBe('v1.5.0');
  });

  test('refuses to replace a real current directory containing user data', async () => {
    await mkdir(join(root, 'current'));
    const marker = join(root, 'current', 'keep');
    await writeFile(marker, 'user data');
    expect((await run('use', '1.3.4')).exitCode).toBe(1);
    expect(await readFile(marker, 'utf8')).toBe('user data');
  });

  test('recovers a dangling current link without changing the private runtime', async () => {
    await symlink('versions/v0.0.0', join(root, 'current'));
    expect((await run('use', '1.3.4')).exitCode).toBe(0);
    expect(await readlink(join(root, 'current'))).toEndWith('versions/v1.3.4');
    expect(await readlink(join(root, 'runtime', 'current'))).toBe('v1.5.0');
  });

  test('commands reject invalid version or command paths before using the filesystem', async () => {
    for (const args of [['run', '../invalid'], ['exec', '../invalid', 'true'], ['which', '../invalid'], ['uninstall', '../invalid']]) {
      expect((await run(...args)).exitCode).toBe(1);
    }
    expect(await readlink(join(root, 'runtime', 'current'))).toBe('v1.5.0');
  });
});
