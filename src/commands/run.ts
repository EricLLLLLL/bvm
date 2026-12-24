import { withSpinner } from '../command-runner';
import { resolveInstalledRuntime } from '../core/runtime';
import { runCommand } from '../helpers/process';

export async function runWithBunVersion(targetVersion: string, args: string[]): Promise<void> {
  await withSpinner(
    `Preparing to run with Bun ${targetVersion}...`,
    async spinner => {
      const { runtime, bin, executable } = await resolveInstalledRuntime(targetVersion);
      spinner.stop();
      await runCommand([executable, ...args], {
        prependPath: bin,
        env: { BUN_INSTALL: runtime },
      });
    },
    { failMessage: `Failed to run command with Bun ${targetVersion}` },
  );
}
