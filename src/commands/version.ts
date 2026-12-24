import { withSpinner } from '../command-runner';
import { resolveLocalVersion } from '../core/version';

export { resolveLocalVersion };

export async function displayVersion(spec: string): Promise<void> {
  await withSpinner(
    `Resolving version '${spec}'...`,
    async () => {
      const version = await resolveLocalVersion(spec);
      if (version) {
        console.log(version);
      } else {
        throw new Error('N/A');
      }
    },
    { failMessage: `Failed to resolve version '${spec}'` },
  );
}
