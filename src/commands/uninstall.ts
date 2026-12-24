import { unlink } from 'node:fs/promises';
import { basename, join } from 'node:path';

import { withSpinner } from '../command-runner';
import { EXECUTABLE_NAME, getBvmPaths } from '../constants';
import { checkedVersion, normalizeVersion, readAlias } from '../core/version';
import { getSymlinkTarget, pathExists, removeDir } from '../utils';
import { colors } from '../utils/ui';
import { rehash } from './rehash';

export async function uninstallBunVersion(targetVersion: string): Promise<void> {
  await withSpinner(
    `Attempting to uninstall Bun ${targetVersion}...`,
    async spinner => {
      const version = checkedVersion(targetVersion, 'uninstall');
      const { BVM_CURRENT_DIR, BVM_VERSIONS_DIR } = getBvmPaths();
      const entry = join(BVM_VERSIONS_DIR, version);
      if (!(await pathExists(join(entry, 'bin', EXECUTABLE_NAME)))) {
        throw new Error(`Bun ${targetVersion} is not installed.`);
      }
      if (await readAlias('default') === version) {
        throw new Error(`Bun ${targetVersion} is currently set as default. Run bvm default <version> before uninstalling.`);
      }

      const current = await getSymlinkTarget(BVM_CURRENT_DIR);
      if (current && normalizeVersion(basename(current)) === version) {
        await unlink(BVM_CURRENT_DIR);
      }
      // Only remove the user-facing entry. The private host may still use this runtime.
      await removeDir(entry);
      spinner.succeed(colors.green(`Bun ${version} uninstalled successfully.`));
      await rehash();
    },
    { failMessage: `Failed to uninstall Bun ${targetVersion}` },
  );
}
