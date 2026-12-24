import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, test } from 'bun:test';

import { runBvm } from './test-utils';

describe('generated shell configuration', () => {
  let home: string;
  let root: string;

  beforeEach(async () => {
    home = await mkdtemp(join(tmpdir(), 'bvm-path-order-'));
    root = join(home, '.bvm');
  });

  afterEach(async () => {
    await rm(home, { recursive: true, force: true });
  });

  test.each(['bash', 'zsh'])('%s keeps shims first and current/bin last', async shell => {
    const profile = join(home, '.' + shell + 'rc');
    await writeFile(profile, '# existing content\n');
    const env = { HOME: home, BVM_DIR: root, SHELL: '/bin/' + shell };
    const result = await runBvm(['setup', '--silent'], home, env);
    expect(result.exitCode).toBe(0);
    const content = await readFile(profile, 'utf8');
    expect(content).toStartWith('# existing content\n');
    expect(content).toContain('export PATH="$BVM_DIR/shims:$BVM_DIR/bin:$PATH:$BVM_DIR/current/bin"');
    if (Bun.which(shell)) {
      const proc = Bun.spawnSync([shell, '-c', 'source "$1" && printf "%s" "$PATH"', shell, profile], {
        env: { ...process.env, ...env, PATH: '/usr/bin:/bin' },
      });
      expect(proc.exitCode).toBe(0);
      expect(proc.stdout.toString()).toBe(root + '/shims:' + root + '/bin:/usr/bin:/bin:' + root + '/current/bin');
    }
  });

  test('fish config appends current/bin and preserves a single managed block', async () => {
    const env = { HOME: home, BVM_DIR: root, SHELL: '/usr/bin/fish' };
    const profile = join(home, '.config', 'fish', 'config.fish');
    for (let i = 0; i < 2; i++) {
      expect((await runBvm(['setup'], home, env)).exitCode).toBe(0);
    }
    const content = await readFile(profile, 'utf8');
    expect(content.match(/# >>> bvm initialize >>>/g)).toHaveLength(1);
    expect(content).toContain('source "$BVM_DIR/bin/bvm-init.fish"');
  });

  test.skipIf(!Bun.which('fish'))('fish preserves PATH priority across repeated initialization', async () => {
    const env = { HOME: home, BVM_DIR: root, SHELL: '/usr/bin/fish', XDG_CONFIG_HOME: join(home, '.config') };
    await mkdir(join(root, 'current', 'bin'), { recursive: true });
    expect((await runBvm(['setup'], home, env)).exitCode).toBe(0);
    const profile = join(home, '.config', 'fish', 'config.fish');
    const command = 'source "$argv[1]"; source "$argv[1]"; string join : $PATH';
    const result = Bun.spawnSync([Bun.which('fish')!, '--no-config', '-c', command, profile], {
      env: { ...process.env, ...env, PATH: '/usr/bin:/bin' },
    });
    expect(result.exitCode).toBe(0);
    expect(result.stdout.toString().trim()).toBe(root + '/shims:' + root + '/bin:/usr/bin:/bin:' + root + '/current/bin');
  });

  test.skipIf(!Bun.which('pwsh'))('PowerShell does not reorder unrelated PATH entries', () => {
    const entries = ['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'zeta', 'eta'].map(name => join(home, name));
    const init = join(process.cwd(), 'src', 'templates', 'win', 'bvm-init.ps1');
    const command = '$env:PATH = $env:INPUT_PATH; . $env:INIT; __bvm_normalize_path; $env:PATH';
    const result = Bun.spawnSync(['pwsh', '-NoProfile', '-NonInteractive', '-Command', command], {
      env: { ...process.env, HOME: home, BVM_DIR: root, INIT: init, INPUT_PATH: [...entries, entries[0]].join(';') },
    });
    expect(result.exitCode).toBe(0);
    expect(result.stdout.toString().trim().split(';')).toEqual([
      join(root, 'shims'), join(root, 'bin'), ...entries, join(root, 'current', 'bin'),
    ]);
  });

  test('Windows rebuilds user PATH in order even if shims already occur later', async () => {
    const source = await readFile(join(process.cwd(), 'src/platform/windows.ts'), 'utf8');
    expect(source).toContain('$owned -notcontains $_');
    expect(source).toContain('@($shimsPath, $binPath) + $rest + @($currentBinPath)');
  });
});
