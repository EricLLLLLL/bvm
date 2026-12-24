import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import { installBunVersion } from '../src/commands/install';
import { activateRuntime, installRuntime, resolveInstalledRuntime } from '../src/core/runtime';
import { getActiveVersion, resolveLocalVersion } from '../src/core/version';

describe('runtime archive installation', () => {
  const originalEnv = { ...process.env };
  const originalFetch = global.fetch;
  const foundVersion = 'v9.8.7';
  let home: string;
  let root: string;
  let runtime: string;

  beforeEach(async () => {
    home = await mkdtemp(join(tmpdir(), 'bvm-runtime-'));
    root = join(home, '.bvm');
    runtime = join(root, 'runtime', foundVersion);
    process.env.HOME = home;
    process.env.SHELL = '/bin/zsh';
    process.env.BVM_DIR = root;
    process.env.BVM_REGISTRY = 'https://registry.invalid';
    process.env.BVM_TEST_MODE = '';
    process.env.BVM_ACTIVE_VERSION = '';
    await mkdir(join(root, 'cache'), { recursive: true });
    await mkdir(join(home, 'package', 'bin'), { recursive: true });
  });

  afterEach(async () => {
    global.fetch = originalFetch;
    process.env = { ...originalEnv };
    await rm(home, { recursive: true, force: true });
  });

  async function install(options: { tampered?: boolean; broken?: boolean; uncached?: boolean; version?: string } = {}) {
    const url = 'https://registry.invalid/bun.tgz';
    await writeFile(join(home, 'package', 'bin', 'bun'), options.broken
      ? '#!/bin/sh\nexit 1\n' : `#!/bin/sh\necho ${options.version ?? '9.8.7'}\n`);
    const archive = execFileSync('tar', ['-czf', '-', '-C', home, 'package']);
    const integrity = 'sha512-' + createHash('sha512').update(archive).digest('base64');
    if (!options.uncached) {
      await writeFile(join(root, 'cache', foundVersion + '-bun.tgz'), options.tampered ? 'corrupt' : archive);
    }
    global.fetch = mock(async () => new Response(archive)) as typeof fetch;
    await installRuntime({ foundVersion, url, urls: [url], integrity });
    expect(global.fetch).toHaveBeenCalledTimes(options.uncached ? 1 : 0);
  }

  test('rejects a modified cache entry before extraction', async () => {
    await expect(install({ tampered: true })).rejects.toThrow('Integrity check failed');
    expect(global.fetch).not.toHaveBeenCalled();
    expect(await Bun.file(join(runtime, 'bin', 'bun')).exists()).toBe(false);
  });

  test.skipIf(process.platform === 'win32')('installs from metadata through a streamed archive and activates the result', async () => {
    await writeFile(join(home, 'package', 'bin', 'bun'), '#!/bin/sh\necho 9.8.7\n');
    const archive = execFileSync('tar', ['-czf', '-', '-C', home, 'package']);
    const integrity = 'sha512-' + createHash('sha512').update(archive).digest('base64');
    const tarball = 'https://registry.invalid/bun.tgz';
    global.fetch = mock(async input => {
      if (String(input) === tarball) return new Response(archive, { headers: { 'Content-Length': String(archive.length) } });
      if (String(input).endsWith('/bun/9.8.7')) return new Response(null);
      return Response.json({ dist: { tarball, integrity } });
    }) as typeof fetch;
    await installBunVersion('9.8.7');
    expect(global.fetch).toHaveBeenCalledTimes(3);
    expect(await getActiveVersion()).toEqual({ version: foundVersion, source: 'current' });
    expect(await Bun.file(join(root, 'aliases/default')).text()).toBe(foundVersion + '\n');
    expect(await Bun.file(join(home, '.zshrc')).text()).toContain(root);
  });

  test('does not publish a broken runtime or leave staged files behind', async () => {
    await expect(install({ broken: true })).rejects.toThrow('Command failed');
    expect(await readdir(join(root, 'runtime'))).toEqual([]);
    expect(await Bun.file(join(root, 'versions', foundVersion, 'bin', 'bun')).exists()).toBe(false);
  });

  test('does not register a working binary for a different Bun version', async () => {
    await expect(install({ version: '9.8.6' })).rejects.toThrow('Expected Bun v9.8.7');
    expect(await readdir(join(root, 'runtime'))).toEqual([]);
    expect(await resolveLocalVersion(foundVersion)).toBeNull();
  });

  test('rejects invalid version values from session and alias files', async () => {
    process.env.BVM_ACTIVE_VERSION = '../runtime';
    await expect(getActiveVersion()).rejects.toThrow('Invalid Bun version');
    await mkdir(join(root, 'aliases'));
    await writeFile(join(root, 'aliases', 'stable'), '../runtime');
    await expect(resolveLocalVersion('stable')).rejects.toThrow('Invalid Bun version');
  });

  test('publishes the checked binary and anchors configuration to the final location', async () => {
    await install();
    const entry = join(root, 'versions', foundVersion);
    const config = Bun.TOML.parse(await Bun.file(join(entry, 'bunfig.toml')).text());
    expect(config.install.globalDir).toBe(runtime);
    expect(await Bun.file(join(entry, 'bin', 'bunx')).text()).toContain('9.8.7');
    expect(await readdir(join(root, 'runtime'))).toEqual([foundVersion]);
  });

  test('installs a fresh download, resolves versions and activates the checked runtime', async () => {
    expect(await resolveLocalVersion('latest')).toBeNull();
    await expect(resolveInstalledRuntime('latest')).rejects.toThrow('not installed');
    await expect(activateRuntime(foundVersion)).rejects.toThrow('binary missing');
    await install({ uncached: true });
    await mkdir(join(root, 'aliases'));
    await writeFile(join(root, 'aliases', 'default'), '9.8.7');
    expect(await getActiveVersion()).toEqual({ version: foundVersion, source: 'default' });
    expect(await resolveLocalVersion('default')).toBe(foundVersion);
    const selected = await resolveInstalledRuntime('default');
    expect(selected.executable).toBe(join(root, 'versions', foundVersion, 'bin', 'bun'));
    expect(await resolveLocalVersion('9.8')).toBe(foundVersion);
    expect(await resolveLocalVersion('9.8.1')).toBeNull();
    expect(await resolveLocalVersion('not-installed')).toBeNull();
    expect(await resolveLocalVersion('latest')).toBe(foundVersion);
    expect(await resolveLocalVersion('bun-v9.8.7')).toBe(foundVersion);
    await activateRuntime(foundVersion);
    expect(await getActiveVersion()).toEqual({ version: foundVersion, source: 'current' });
    process.env.BVM_ACTIVE_VERSION = '1.0.0';
    expect(await resolveLocalVersion('current')).toBe('v1.0.0');
  });

  test('repairing a missing binary preserves version-specific global tools', async () => {
    await mkdir(join(runtime, 'bin'), { recursive: true });
    const tool = join(runtime, 'bin', 'my-tool');
    await writeFile(tool, 'existing tool');
    await install();
    expect(await Bun.file(tool).text()).toBe('existing tool');
    expect(await Bun.file(join(runtime, 'bin', 'bun')).text()).toContain('9.8.7');
  });
});
