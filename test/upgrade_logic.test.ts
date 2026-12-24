import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import { version as builtVersion } from '../package.json';
import { upgradeStandalone } from '../src/core/artifacts/upgrade';

describe('standalone upgrade replacement', () => {
  const originalFetch = global.fetch;
  const shimName = process.platform === 'win32' ? 'bvm-shim.js' : 'bvm-shim.sh';
  const wrapperName = process.platform === 'win32' ? 'bvm.cmd' : 'bvm';
  const bunxName = process.platform === 'win32' ? 'bunx.cmd' : 'bunx';
  let root: string;
  let cli: string;
  let shim: string;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'bvm-apply-'));
    cli = join(root, 'src', 'index.js');
    shim = join(root, 'bin', shimName);
    await mkdir(join(root, 'src'));
    await mkdir(join(root, 'bin'));
    await mkdir(join(root, 'package', 'dist'), { recursive: true });
    await writeFile(cli, 'old CLI');
  });

  afterEach(async () => {
    global.fetch = originalFetch;
    await rm(root, { recursive: true, force: true });
  });

  async function apply(version = builtVersion, failSetup = false, shimContents?: string) {
    const script = failSetup
      ? `if (process.argv[2] === '--version') console.log('${builtVersion}'); else process.exit(1);`
      : await readFile('dist/index.js', 'utf8');
    await writeFile(join(root, 'package', 'dist', 'index.js'), script);
    await writeFile(join(root, 'package', 'dist', shimName), shimContents ?? await readFile(join('dist', shimName)));
    const archive = execFileSync('tar', ['-czf', '-', '-C', root, 'package']);
    const integrity = 'sha512-' + createHash('sha512').update(archive).digest('base64');
    const tarball = 'https://registry.invalid/bvm-core.tgz';
    global.fetch = mock(async () => new Response(archive)) as typeof fetch;
    await upgradeStandalone({ version, tarball, urls: [tarball], integrity }, () => {}, root);
  }

  test('installs a missing shim and cleans up staging', async () => {
    await apply();
    expect(await readFile(shim, 'utf8')).toBe(await readFile(join('dist', shimName), 'utf8'));
    const launcher = await readFile(join(root, 'bin', wrapperName), 'utf8');
    expect(launcher).toContain(root);
    expect(launcher).not.toContain('.upgrade-');
    expect((await readdir(root)).filter(file => file.startsWith('.upgrade-'))).toEqual([]);
  });

  test('a different CLI version fails before any replacement', async () => {
    await expect(apply('2.0.1')).rejects.toThrow('Expected BVM 2.0.1');
    expect(await readFile(cli, 'utf8')).toBe('old CLI');
    expect(await readdir(join(root, 'bin'))).toEqual([]);
  });

  test('restores the old CLI if the second destination cannot be replaced', async () => {
    await mkdir(shim);
    await writeFile(join(shim, 'keep'), 'user file');
    await expect(apply()).rejects.toThrow('Refusing to overwrite');
    expect(await readFile(cli, 'utf8')).toBe('old CLI');
    expect(await readFile(join(shim, 'keep'), 'utf8')).toBe('user file');
  });

  test('rejects a shim that disagrees with the CLI template before any replacement', async () => {
    await expect(apply(builtVersion, false, 'different shim')).rejects.toThrow('Packaged shim differs');
    expect(await readFile(cli, 'utf8')).toBe('old CLI');
    expect(await readdir(join(root, 'bin'))).toEqual([]);
  });

  test('never installs the CLI or a missing shim if launcher generation fails', async () => {
    await expect(apply(builtVersion, true)).rejects.toThrow('Command failed');
    expect(await readFile(cli, 'utf8')).toBe('old CLI');
    expect(await readdir(join(root, 'bin'))).toEqual([]);
  });

  test('restores launchers and removes newly created files on a late replacement failure', async () => {
    const launcher = join(root, 'bin', wrapperName);
    const conflict = join(root, 'shims', bunxName);
    await mkdir(conflict, { recursive: true });
    await writeFile(join(conflict, 'keep'), 'unrelated data');
    await writeFile(launcher, 'previous wrapper');
    await writeFile(shim, 'previous shim');
    await expect(apply()).rejects.toThrow('Refusing to overwrite');
    expect(await readFile(cli, 'utf8')).toBe('old CLI');
    expect(await readFile(launcher, 'utf8')).toBe('previous wrapper');
    expect(await readFile(shim, 'utf8')).toBe('previous shim');
    expect(await readFile(join(conflict, 'keep'), 'utf8')).toBe('unrelated data');
    expect((await readdir(join(root, 'bin'))).sort()).toEqual([shimName, wrapperName].sort());
    expect(await readdir(join(root, 'shims'))).toEqual([bunxName]);
  });

  test('does not follow a redirected launcher directory', async () => {
    const redirected = join(root, 'unrelated');
    await mkdir(redirected);
    await symlink(redirected, join(root, 'shims'), process.platform === 'win32' ? 'junction' : 'dir');
    await expect(apply()).rejects.toThrow('Refusing to write through a link');
    expect(await readdir(redirected)).toEqual([]);
    expect(await readFile(cli, 'utf8')).toBe('old CLI');
    expect(await readdir(join(root, 'bin'))).toEqual([]);
  });
});
