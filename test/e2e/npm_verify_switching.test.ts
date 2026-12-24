import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { expect, test } from 'bun:test';

import { E2ESandbox } from '../../scripts/verify-e2e-npm';

test('installs a verified archive from a pinned registry and switches versions', async () => {
  const sandbox = new E2ESandbox();
  const bin = join(sandbox.homeDir, 'package', 'bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, 'bun'), '#!/bin/sh\necho 1.1.0\n');
  const archive = execFileSync('tar', ['-czf', '-', '-C', sandbox.homeDir, 'package']);
  const integrity = 'sha512-' + createHash('sha512').update(archive).digest('base64');
  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch(req) {
      const url = new URL(req.url);
      if (url.pathname === '/bun/1.1.0') return new Response(null);
      if (url.pathname.startsWith('/@oven/bun-') && url.pathname.endsWith('/1.1.0')) {
        return Response.json({ dist: { tarball: url.origin + '/bun.tgz', integrity } });
      }
      if (url.pathname === '/bun.tgz') return new Response(archive);
      return new Response(null, { status: 404 });
    },
  });
  try {
    const env = sandbox.env({ BVM_REGISTRY: server.url.origin, BVM_TEST_MODE: '' });
    const runtime = join(sandbox.bvmDir, 'runtime', 'v1.1.0', 'bin', 'bun');
    for (const command of ['install', 'use']) {
      const proc = Bun.spawn([process.execPath, 'dist/index.js', command, '1.1.0'], {
        env, stdout: 'inherit', stderr: 'inherit',
      });
      expect(await proc.exited).toBe(0);
    }
    expect(readlinkSync(join(sandbox.bvmDir, 'current'))).toContain('v1.1.0');
    expect(execFileSync(runtime, ['--version'], { encoding: 'utf8' }).trim()).toBe('1.1.0');
  } finally {
    server.stop(true);
    sandbox.cleanup();
  }
});
