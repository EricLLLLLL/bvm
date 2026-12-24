import { existsSync } from 'node:fs';
import { delimiter, join } from 'node:path';

import { expect, test } from 'bun:test';

import { E2ESandbox } from '../../scripts/verify-e2e-npm';

test('npm verification isolates commands and cleanup between installations', () => {
  const first = new E2ESandbox();
  const second = new E2ESandbox();
  try {
    const env = first.env();
    expect(env.HOME).toBe(first.homeDir);
    expect(env.USERPROFILE).toBe(first.homeDir);
    expect(env.BVM_DIR).toBe(join(first.homeDir, '.bvm'));
    expect(env.PATH.split(delimiter).slice(0, 3)).toEqual([
      join(first.bvmDir, 'shims'),
      join(first.bvmDir, 'bin'),
      join(first.npmPrefix, 'node_modules', '.bin'),
    ]);
    first.cleanup();
    expect(existsSync(first.homeDir)).toBe(false);
    expect(existsSync(second.homeDir)).toBe(true);
  } finally {
    first.cleanup();
    second.cleanup();
  }
});
