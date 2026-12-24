import { colors } from '../utils/ui';
import { getBvmPaths } from '../constants';
import { pathExists } from '../utils';
import { resolveAliasPath } from '../utils/alias-name';
import { unlink } from 'fs/promises';
import { withSpinner } from '../command-runner';

/**
 * Removes an existing alias.
 * @param aliasName The name of the alias to remove.
 */
export async function removeAlias(aliasName: string): Promise<void> {
  const aliasFilePath = resolveAliasPath(getBvmPaths().BVM_ALIAS_DIR, aliasName);
  await withSpinner(
    `Removing alias '${aliasName}'...`,
    async (spinner) => {
      // 1. Check if the alias file exists
      if (!(await pathExists(aliasFilePath))) {
        throw new Error(`Alias '${aliasName}' does not exist.`);
      }

      // 2. Remove the alias file
      await unlink(aliasFilePath);

      spinner.succeed(colors.green(`Alias '${aliasName}' removed successfully.`));
    },
    { failMessage: `Failed to remove alias '${aliasName}'` },
  );
}
