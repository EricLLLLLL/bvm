import { afterEach, describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, symlink } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';

const postinstall = require('../scripts/postinstall.js') as {
  isUsablePrivateRuntime?: (bvmDir: string, version: string) => boolean;
};

const testDirs: string[] = [];

afterEach(async () => {
  await Promise.all(testDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe('postinstall private runtime validation', () => {
  test.skipIf(process.platform === 'win32')('rejects a binary reporting a different version', async () => {
    const root = await mkdtemp(join(tmpdir(), 'bvm-postinstall-runtime-'));
    testDirs.push(root);
    const bin = join(root, 'runtime', 'v0.0.1', 'bin');
    await mkdir(bin, { recursive: true });
    await symlink(process.execPath, join(bin, 'bun'));
    expect(postinstall.isUsablePrivateRuntime!(root, 'v0.0.1')).toBe(false);
  });

  test('rejects a runtime without a physical Bun executable', async () => {
    const root = await mkdtemp(join(tmpdir(), 'bvm-postinstall-runtime-'));
    testDirs.push(root);

    expect(typeof postinstall.isUsablePrivateRuntime).toBe('function');
    expect(postinstall.isUsablePrivateRuntime!(root, 'v1.2.3')).toBe(false);
  });
});
