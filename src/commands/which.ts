import { join } from 'node:path';

import { withSpinner } from '../command-runner';
import { EXECUTABLE_NAME, getBvmPaths } from '../constants';
import { getActiveVersion, resolveLocalVersion } from '../core/version';
import { pathExists } from '../utils';

export async function whichBunVersion(target = 'current'): Promise<void> {
  await withSpinner(
    'Resolving path...',
    async () => {
      const resolved = await resolveLocalVersion(target);
      const command = resolved ? 'bun' : target;
      if (command === '.' || command === '..' || /[\\/]/.test(command)) {
        throw new Error('Expected a command name or Bun version.');
      }
      const version = resolved ?? (await getActiveVersion()).version;
      if (!version) throw new Error('No active Bun version found.');
      const file = command === 'bun' ? EXECUTABLE_NAME : command;
      const binPath = join(getBvmPaths().BVM_VERSIONS_DIR, version, 'bin', file);
      if (!(await pathExists(binPath))) {
        throw new Error(`Command '${command}' not found in Bun ${version}.`);
      }
      console.log(binPath);
    },
    { failMessage: 'Failed to resolve path' },
  );
}
