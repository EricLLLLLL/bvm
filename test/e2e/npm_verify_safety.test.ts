import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { expect, test } from 'bun:test';

import { E2ESandbox } from '../../scripts/verify-e2e-npm';

test.each(['npm', 'bun'])('keeps %s as the upgrade source when refreshing launchers', source => {
  const sandbox = new E2ESandbox();
  const root = join(sandbox.homeDir, 'custom path');
  const windows = process.platform === 'win32';
  try {
    execFileSync(process.execPath, [resolve('dist/index.js'), 'setup', '--silent', '--wrappers-only', root], {
      cwd: sandbox.homeDir,
      env: sandbox.env({ BVM_INSTALL_SOURCE: source }),
    });
    const path = join(sandbox.bvmDir, 'bin', windows ? 'bvm.cmd' : 'bvm');
    const launcher = readFileSync(path, 'utf8');
    expect(launcher).toContain(windows ? `set "BVM_INSTALL_SOURCE=${source}"` : `export BVM_INSTALL_SOURCE="${source}"`);
    expect(launcher).toContain(root);
    expect(existsSync(root)).toBe(false);
    expect(existsSync(join(sandbox.bvmDir, 'current'))).toBe(false);
  } finally {
    sandbox.cleanup();
  }
});
