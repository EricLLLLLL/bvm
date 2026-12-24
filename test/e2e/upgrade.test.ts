import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, test } from 'bun:test';

import { version } from '../../package.json';

const shimName = process.platform === 'win32' ? 'bvm-shim.js' : 'bvm-shim.sh';
const newShim = readFileSync(join('dist', shimName), 'utf8');
const newCli = `
  if (process.argv[2] === '--version') {
    console.log('9.9.9');
    process.exit(0);
  }
  if (process.argv[2] === 'setup' && process.env.FAIL_SETUP) process.exit(1);
` + readFileSync('dist/index.js', 'utf8').replace(/^#![^\n]*\n/, '');

describe('standalone upgrade via local registry', () => {
  let home: string;
  let root: string;
  let cli: string;
  let shim: string;

  beforeEach(async () => {
    home = await mkdtemp(join(tmpdir(), 'bvm-upgrade-'));
    root = join(home, '.bvm');
    cli = join(root, 'src', 'index.js');
    shim = join(root, 'bin', shimName);
    await mkdir(join(root, 'src'), { recursive: true });
    await mkdir(join(root, 'bin'), { recursive: true });
    await writeFile(cli, 'old CLI');
    await writeFile(shim, 'old shim');
  });

  afterEach(async () => {
    await rm(home, { recursive: true, force: true });
  });

  async function upgrade(options: { missing?: string; tamper?: boolean; failSetup?: boolean; latest?: string } = {}) {
    const dist = join(home, 'package', 'dist');
    await mkdir(dist, { recursive: true });
    if (options.missing !== 'index.js') await writeFile(join(dist, 'index.js'), newCli);
    if (options.missing !== shimName) await writeFile(join(dist, shimName), newShim);
    const archive = execFileSync('tar', ['-czf', '-', '-C', home, 'package']);
    const digest = createHash('sha512').update(options.tamper ? 'other' : archive).digest('base64');
    const latest = options.latest ?? '9.9.9';
    const requests: string[] = [];
    const server = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      fetch(req) {
        const url = new URL(req.url);
        requests.push(url.pathname);
        if (url.pathname === '/-/package/bvm-core/dist-tags') return Response.json({ latest });
        if (url.pathname === '/bvm-core/' + latest) {
          return Response.json({ dist: { tarball: url.origin + '/update.tgz', integrity: 'sha512-' + digest } });
        }
        if (url.pathname === '/update.tgz') return new Response(archive);
        return new Response(null, { status: 404 });
      },
    });

    try {
      const proc = Bun.spawn([process.execPath, join(process.cwd(), 'src/index.ts'), 'upgrade'], {
        env: {
          ...process.env, HOME: home, USERPROFILE: home, BVM_DIR: root,
          BVM_REGISTRY: server.url.origin, BVM_INSTALL_SOURCE: '', BVM_TEST_MODE: '',
          FAIL_SETUP: options.failSetup ? '1' : '', NO_COLOR: '1', SHELL: '/bin/zsh',
        },
        stdout: 'pipe', stderr: 'pipe',
      });
      const [code, out, err] = await Promise.all([
        proc.exited, new Response(proc.stdout).text(), new Response(proc.stderr).text(),
      ]);
      expect((await readdir(root)).filter(name => name.startsWith('.upgrade-'))).toEqual([]);
      return { code, output: out + err, requests };
    } finally {
      server.stop(true);
    }
  }

  async function expectUnchanged() {
    expect(await readFile(cli, 'utf8')).toBe('old CLI');
    expect(await readFile(shim, 'utf8')).toBe('old shim');
  }

  test('upgrades all managed launchers without changing user configuration or active versions', async () => {
    const profile = join(home, '.zshrc');
    await writeFile(profile, '# keep my profile\n');
    await mkdir(join(root, 'versions', 'v1.0.0'), { recursive: true });
    await mkdir(join(root, 'aliases'));
    await writeFile(join(root, 'aliases', 'default'), 'v1.0.0');
    const result = await upgrade();
    expect(result.code).toBe(0);
    expect(result.output).toContain('BVM updated to v9.9.9 successfully');
    expect(await readFile(cli, 'utf8')).toBe(newCli);
    expect(await readFile(shim, 'utf8')).toBe(newShim);
    if (process.platform !== 'win32') expect((await stat(shim)).mode & 0o111).toBe(0o111);
    expect(await readFile(profile, 'utf8')).toBe('# keep my profile\n');
    expect(await readdir(root)).not.toContain('current');
    const win = process.platform === 'win32';
    for (const path of [
      join(root, 'bin', win ? 'bvm.cmd' : 'bvm'),
      join(root, 'shims', win ? 'bun.cmd' : 'bun'),
      join(root, 'shims', win ? 'bunx.cmd' : 'bunx'),
    ]) {
      const contents = await readFile(path, 'utf8');
      expect(contents).toContain(root);
      expect(contents).not.toContain('.upgrade-');
    }
  });

  test('rejects a valid archive with the wrong digest before extraction', async () => {
    const result = await upgrade({ tamper: true });
    expect(result.code).toBe(1);
    expect(result.output).toContain('Integrity check failed');
    await expectUnchanged();
  });

  test.each(['index.js', shimName])('rejects packages missing %s', async missing => {
    const result = await upgrade({ missing });
    expect(result.code).toBe(1);
    await expectUnchanged();
  });

  test('does not replace live files if generating launchers fails', async () => {
    const result = await upgrade({ failSetup: true });
    expect(result.code).toBe(1);
    expect(result.output).toContain('Command failed');
    await expectUnchanged();
  });

  test('does not download an already installed version', async () => {
    const result = await upgrade({ latest: version });
    expect(result.code).toBe(0);
    expect(result.requests).not.toContain('/update.tgz');
    await expectUnchanged();
  });
});
