import { colors } from '../utils/ui';
import { readAlias, resolveLocalVersion } from '../core/version';
import { withSpinner } from '../command-runner';
import { createAlias } from './alias';

/**
 * Manages the global default Bun version.
 * - Displays the current default if no version is provided.
 * - Sets a new default if a version is provided.
 */
export async function defaultBunVersion(targetVersion?: string): Promise<void> {
  if (!targetVersion) {
    // Display current default
    await withSpinner(
      'Checking current default Bun version...',
      async (spinner) => {
        const defaultVer = await readAlias('default');
        if (defaultVer) {
          spinner.succeed(colors.green(`Default Bun version: ${defaultVer}`));
        } else {
          spinner.info(colors.blue('No global default Bun version is set.'));
          console.log(colors.yellow(`Use 'bvm default <version>' to set one.`));
        }
      },
      { failMessage: 'Failed to retrieve default Bun version' },
    );
  } else {
    // Set new default
    await withSpinner(
      `Setting global default to Bun ${targetVersion}...`,
      async (spinner) => {
        const finalResolvedVersion = await resolveLocalVersion(targetVersion);

        if (!finalResolvedVersion) {
          throw new Error(`Bun version '${targetVersion}' is not installed.`);
        }

        await createAlias('default', finalResolvedVersion, { silent: true });
        spinner.succeed(colors.green(`✓ Default set to ${finalResolvedVersion}. New terminals will now start with this version.`));
      },
      { failMessage: `Failed to set global default to Bun ${targetVersion}` },
    );
  }
}
