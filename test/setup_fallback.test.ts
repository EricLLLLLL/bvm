import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterEach, beforeEach, describe, expect, test } from 'bun:test';

import { configureShell } from '../src/commands/setup';

describe.skipIf(process.platform === 'win32')('setup with no SHELL', () => {
  const originalEnv = { ...process.env };
  let home: string;
  let root: string;

  beforeEach(async () => {
    home = await mkdtemp(join(tmpdir(), 'bvm-shell-fallback-'));
    root = join(home, '.bvm');
    Object.assign(process.env, { HOME: home, SHELL: '', BVM_DIR: root });
  });

  afterEach(async () => {
    process.env = { ...originalEnv };
    await rm(home, { recursive: true, force: true });
  });

  test.each(['.zshrc', '.bashrc', '.bash_profile', '.config/fish/config.fish'])('detects %s under the current home', async file => {
    const path = join(home, file);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, '# existing\n');
    await configureShell(false);
    const content = await readFile(path, 'utf8');
    expect(content).toStartWith('# existing\n');
    expect(content).toContain(root);
    expect(content).toContain(file.endsWith('.fish') ? 'bvm-init.fish' : 'bvm-init.sh');
    expect(await Bun.file(join(root, 'bin', 'bvm')).exists()).toBe(true);
  });
});
