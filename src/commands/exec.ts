import { spawn } from 'node:child_process';
import { delimiter } from 'node:path';

import { withSpinner } from '../command-runner';
import { resolveInstalledRuntime } from '../core/runtime';

export async function execWithBunVersion(targetVersion: string, command: string, args: string[]): Promise<void> {
  await withSpinner(
    `Preparing to execute with Bun ${targetVersion}...`,
    async spinner => {
      const { runtime, bin } = await resolveInstalledRuntime(targetVersion);
      spinner.stop();
      await new Promise<void>((resolve, reject) => {
        const child = spawn(command, args, {
          stdio: 'inherit',
          shell: true,
          env: {
            ...process.env,
            PATH: bin + delimiter + (process.env.PATH || ''),
            BUN_INSTALL: runtime,
          },
        });
        child.on('error', reject);
        child.on('exit', code => {
          if (code === 0) resolve();
          else reject(new Error(`Command exited with code ${code}`));
        });
      });
    },
    { failMessage: `Failed to execute command with Bun ${targetVersion}` },
  );
}
