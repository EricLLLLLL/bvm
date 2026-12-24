import { afterEach, beforeEach, describe, expect, mock, spyOn, test, vi } from 'bun:test';

import * as api from '../../src/api';
import { upgradeBvm } from '../../src/commands/upgrade';
import * as standalone from '../../src/core/artifacts/upgrade';
import * as child from '../../src/helpers/process';
import * as network from '../../src/utils/network-utils';

describe('upgrade command dispatch', () => {
  const original = { ...process.env };
  const run = mock(async () => 0);

  beforeEach(() => {
    process.env.BVM_TEST_MODE = '';
    process.env.BVM_INSTALL_SOURCE = '';
    run.mockClear();
    spyOn(child, 'runCommand').mockImplementation(run);
    spyOn(network, 'getFastestRegistry').mockResolvedValue('https://registry.invalid');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    process.env = { ...original };
  });

  test.each(['npm', 'bun'])('uses the original package manager for %s', async manager => {
    process.env.BVM_INSTALL_SOURCE = manager;
    await upgradeBvm();
    expect(run).toHaveBeenCalledWith([manager, 'install', '-g', 'bvm-core', '--registry', 'https://registry.invalid']);
  });

  test('reports unverified metadata instead of declaring the CLI current', async () => {
    spyOn(api, 'fetchLatestBvmReleaseInfo').mockResolvedValue(null);
    await expect(upgradeBvm()).rejects.toThrow('Unable to resolve a verified BVM release');
    expect(run).not.toHaveBeenCalled();
  });

  test('only applies a verified release newer than the running CLI', async () => {
    const release = {
      version: '9.9.9', tarball: 'https://registry.invalid/bvm.tgz',
      urls: ['https://registry.invalid/bvm.tgz'], integrity: 'sha512-' + Buffer.alloc(64).toString('base64'),
    };
    spyOn(api, 'fetchLatestBvmReleaseInfo')
      .mockResolvedValueOnce({ ...release, version: '0.0.1' })
      .mockResolvedValueOnce(release);
    const apply = spyOn(standalone, 'upgradeStandalone').mockResolvedValue(undefined);
    await upgradeBvm();
    expect(apply).not.toHaveBeenCalled();
    await upgradeBvm();
    expect(apply).toHaveBeenCalledWith(release, expect.any(Function));
    expect(run).not.toHaveBeenCalled();
  });
});
