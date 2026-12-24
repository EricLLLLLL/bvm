import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

/** Use the nearest non-empty project version, including parent directories. */
export async function getRcVersion(directory = process.cwd()): Promise<string | null> {
  while (true) {
    try {
      const text = await readFile(join(directory, '.bvmrc'), 'utf8');
      const version = text.split('\n', 1)[0].trim();
      if (version) return version;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
    const parent = dirname(directory);
    if (parent === directory) return null;
    directory = parent;
  }
}
