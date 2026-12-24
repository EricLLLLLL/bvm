import { withSpinner } from '../command-runner';
import { resolveLocalVersion } from '../core/version';
import { colors } from '../utils/ui';

/**
 * Outputs a command to set the active Bun version for the current shell session.
 * @param targetVersion The version to activate for the session (e.g., "1.0.0", "latest").
 */
export async function shellBunVersion(targetVersion: string): Promise<void> {
  await withSpinner(
    `Resolving session version for Bun ${targetVersion}...`,
    async (spinner) => {
      const version = await resolveLocalVersion(targetVersion);
      if (!version) {
        throw new Error(`Bun version '${targetVersion}' is not installed or cannot be resolved.`);
      }

      spinner.succeed(colors.green(`Bun ${version} will be active in this session.`));
      console.log(`export BVM_ACTIVE_VERSION=${version}`);
      console.log(colors.dim('Run `eval $(bvm shell <version>)` or `export BVM_ACTIVE_VERSION=...` to activate.'));
    },
    { failMessage: `Failed to set session version for Bun ${targetVersion}` },
  );
}
