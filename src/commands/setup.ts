import { join } from 'node:path';

import { getBvmPaths, OS_PLATFORM } from '../constants';
import { readAlias } from '../core/version';
import { installWrappers } from '../platform/shims';
import { configureUnix } from '../platform/unix';
import { configureWindows, ensureVersionJunctions } from '../platform/windows';
import { createSymlink, pathExists } from '../utils';
import { colors } from '../utils/ui';

export { migrateVersionDirectory, updatePowerShellProfile } from '../platform/windows';
export { installWrappers };

export async function configureShell(displayPrompt = true): Promise<void> {
  if (OS_PLATFORM === 'win32') await ensureVersionJunctions();
  if (displayPrompt) console.log(colors.cyan('Refreshing shims and wrappers...'));
  await installWrappers();

  if (OS_PLATFORM === 'win32') {
    await configureWindows(displayPrompt);
  } else {
    await configureUnix(displayPrompt);
    await ensureCurrentSymlinkFromDefaultAlias();
  }
}

async function ensureCurrentSymlinkFromDefaultAlias(): Promise<void> {
  const { BVM_CURRENT_DIR, BVM_VERSIONS_DIR } = getBvmPaths();
  try {
    if (await pathExists(BVM_CURRENT_DIR)) return;
    const version = await readAlias('default');
    if (!version) return;
    const target = join(BVM_VERSIONS_DIR, version);
    if (await pathExists(target)) await createSymlink(target, BVM_CURRENT_DIR);
  } catch {
    // Restoring an optional default must not prevent shell configuration.
  }
}
