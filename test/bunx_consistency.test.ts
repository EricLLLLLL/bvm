import { mkdtemp, readFile, readlink, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, test, vi } from 'bun:test';

import { createAlias } from '../src/commands/alias';
import { defaultBunVersion } from '../src/commands/default';
import { doctor } from '../src/commands/doctor';
import { installBunVersion } from '../src/commands/install';
import { rehash } from '../src/commands/rehash';
import { displayVersion } from '../src/commands/version';
import { whichBunVersion } from '../src/commands/which';
import { readAlias } from '../src/core/version';

// Exercise the real command handlers with temporary POSIX launchers and no network.
describe.skipIf(process.platform === 'win32')('installation directory isolation', () => {
  const env = { ...process.env };
  let home: string;
  let root: string;

  beforeEach(async () => {
    home = await mkdtemp(join(tmpdir(), 'bvm-commands-'));
    root = join(home, 'first');
    Object.assign(process.env, {
      HOME: home, SHELL: '/bin/bash', BVM_DIR: root, BVM_ACTIVE_VERSION: '',
      BVM_INSTALL_SOURCE: '', BVM_TEST_MODE: 'true',
    });
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    process.env = { ...env };
    await rm(home, { recursive: true, force: true });
  });

  test('creates a working bunx proxy, then switches roots without reusing aliases or shims', async () => {
    await installBunVersion('1.3.4');
    expect(await readlink(join(root, 'versions/v1.3.4/bin/bunx'))).toBe('bun');
    const proxy = join(root, 'shims/bunx');
    const proc = Bun.spawnSync([proxy, '--version'], { cwd: home });
    expect(proc.stdout.toString().trim()).toBe('1.3.4');
    expect(await readAlias('default')).toBe('v1.3.4');
    await createAlias('work', '1.3');
    await expect(createAlias('work', '1.3.4')).rejects.toThrow('already exists');
    await expect(createAlias('unavailable', '3.3.3')).rejects.toThrow('not installed');
    await writeFile(join(root, 'versions/v1.3.4/bin/mytool'), 'tool');
    await writeFile(join(root, 'shims/stale'), 'old');
    await rehash();
    expect(await Bun.file(join(root, 'shims/stale')).exists()).toBe(false);

    const second = join(home, 'second');
    process.env.BVM_DIR = second;
    await installBunVersion('latest');
    expect(await readAlias('default')).toBe('v1.1.20');
    expect(await readAlias('work')).toBeNull();
    expect(await readFile(join(root, 'aliases/default'), 'utf8')).toBe('v1.3.4\n');
    expect(await readFile(join(root, 'shims/mytool'), 'utf8')).toContain(root);
    expect(await readFile(join(second, 'shims/bunx'), 'utf8')).toContain(second);
  });

  test('default, version, which and doctor agree with the selected installation', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    await defaultBunVersion();
    await installBunVersion('1.0.0');
    await installBunVersion('1.3.4');
    await defaultBunVersion('1.3');
    expect(await readAlias('default')).toBe('v1.3.4');
    await defaultBunVersion();
    await displayVersion('default');
    expect(log).toHaveBeenCalledWith('v1.3.4');
    await whichBunVersion('default');
    expect(log).toHaveBeenCalledWith(join(root, 'versions/v1.3.4/bin/bun'));
    await expect(displayVersion('missing')).rejects.toThrow('N/A');
    await expect(defaultBunVersion('missing')).rejects.toThrow('not installed');
    log.mockClear();
    await doctor();
    expect(log.mock.calls.flat().join('\n')).toContain(join(root, 'shims'));
  });

  test('invalid and unavailable versions leave no default', async () => {
    await expect(installBunVersion('1.3')).rejects.toThrow('Fuzzy matching');
    await expect(installBunVersion('invalid')).rejects.toThrow('Could not resolve');
    await expect(installBunVersion('9.9.9')).rejects.toThrow('not found');
    expect(await readAlias('default')).toBeNull();
  });
});
