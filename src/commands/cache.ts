import { getBvmPaths } from '../constants';
import { removeDir, ensureDir } from '../utils';
import { colors } from '../utils/ui';
import { withSpinner } from '../command-runner';

export async function cacheCommand(action: string): Promise<void> {
  const { BVM_CACHE_DIR } = getBvmPaths();
  if (action === 'dir' || action === 'ls') {
    console.log(BVM_CACHE_DIR);
    return;
  }

  if (action === 'clear') {
    await withSpinner(
      'Clearing cache...',
      async (spinner) => {
        await removeDir(BVM_CACHE_DIR);
        await ensureDir(BVM_CACHE_DIR);
        spinner.succeed(colors.green('Cache cleared.'));
      },
      { failMessage: 'Failed to clear cache' },
    );
    return;
  }

  throw new Error(`Unknown cache command: ${action}. Usage: bvm cache dir | bvm cache ls | bvm cache clear`);
}
