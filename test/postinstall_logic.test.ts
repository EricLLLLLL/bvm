import { afterEach, describe, expect, test } from 'bun:test';
import { mkdtemp, mkdir, realpath, rm, writeFile, readFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';

const postinstall = require('../scripts/postinstall.js') as {
  installSource: (env: Record<string, string>) => string;
  detectAvx2Support?: (
    platform: string,
    arch: string,
    run: (command: string, args: string[]) => { status: number; stdout: string },
  ) => boolean;
  requireSuccessfulCommand: (
    result: { status: number | null; stderr?: string | Buffer } | null,
    label: string,
  ) => void;
  replaceDirectoryLink?: (target: string, link: string) => void;
};
const { requireSuccessfulCommand } = postinstall;

const testDirs: string[] = [];

afterEach(async () => {
  await Promise.all(testDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe('postinstall command validation', () => {
  test('prefers the installing executable over an inherited user agent', () => {
    const bun = { npm_config_user_agent: 'bun/1.5.0' };
    expect(postinstall.installSource({ ...bun, npm_execpath: '/usr/bin/npm-cli.js' })).toBe('npm');
    expect(postinstall.installSource({ npm_execpath: '/usr/bin/bun.exe' })).toBe('bun');
    expect(postinstall.installSource(bun)).toBe('bun');
    expect(postinstall.installSource({})).toBe('npm');
  });

  test('accepts a successful child process result', () => {
    expect(() => requireSuccessfulCommand({ status: 0 }, 'bvm setup')).not.toThrow();
  });

  test('reports the failed step and stderr', () => {
    expect(() => requireSuccessfulCommand({ status: 1, stderr: 'permission denied' }, 'bvm setup'))
      .toThrow('bvm setup failed: permission denied');
  });

  test('replaces an existing directory link and exposes failures', async () => {
    const root = await mkdtemp(join(tmpdir(), 'bvm-postinstall-link-'));
    testDirs.push(root);
    const target = join(root, 'target');
    const link = join(root, 'current');
    await mkdir(target);
    await mkdir(link);

    expect(typeof postinstall.replaceDirectoryLink).toBe('function');
    postinstall.replaceDirectoryLink!(target, link);
    expect(await realpath(link)).toBe(await realpath(target));
  });

  test('never removes a populated directory to create a link', async () => {
    const root = await mkdtemp(join(tmpdir(), 'bvm-safe-link-'));
    testDirs.push(root);
    const link = join(root, 'current');
    await mkdir(link);
    await writeFile(join(link, 'keep'), 'existing data');
    expect(() => postinstall.replaceDirectoryLink!(root, link)).toThrow();
    expect(await readFile(join(link, 'keep'), 'utf8')).toBe('existing data');
  });

  test('detects missing AVX2 on Windows through the processor feature probe', () => {
    const run = () => ({ status: 0, stdout: 'False\r\n' });

    expect(typeof postinstall.detectAvx2Support).toBe('function');
    expect(postinstall.detectAvx2Support!('win32', 'x64', run)).toBe(false);
  });
});
