import { join } from 'node:path';

import { checkBunVersionExists, fetchBunDistTags, findBunDownloadUrl } from '../api';
import { withSpinner } from '../command-runner';
import { getBvmPaths, OS_PLATFORM } from '../constants';
import { activateRuntime, installRuntime } from '../core/runtime';
import { getProjectVersion, normalizeVersion } from '../core/version';
import { pathExists } from '../utils';
import { colors, ProgressBar } from '../utils/ui';
import { createAlias } from './alias';
import { configureShell } from './setup';
import { rehash } from './rehash';

export { generateBunfig } from '../core/runtime';

async function resolveInstallVersion(spec: string): Promise<string> {
  if (spec === 'latest') {
    const { latest } = await fetchBunDistTags();
    if (latest) return normalizeVersion(latest);
  }
  if (/^v?\d+\.\d+$/.test(spec) || /[xX*^~<>=]/.test(spec)) {
    throw new Error('Fuzzy matching (e.g. "1.1") is disabled for install. Please specify a full version like "1.1.20".');
  }
  const version = normalizeVersion(spec);
  if (!/^v\d+\.\d+\.\d+$/.test(version)) throw new Error('Could not resolve version.');
  if (!(await checkBunVersionExists(version))) throw new Error(`Version ${version} not found.`);
  return version;
}

export async function installBunVersion(targetVersion?: string, _options: { global?: boolean } = {}): Promise<void> {
  const spec = targetVersion || await getProjectVersion();
  if (!spec) throw new Error('No version specified.');

  const installed = await withSpinner(`Finding Bun ${spec}...`, async spinner => {
    const version = await resolveInstallVersion(spec);
    const info = await findBunDownloadUrl(version);
    if (!info) throw new Error('Incompatible system.');

    let bar: ProgressBar | undefined;
    let nextPercent = 0;
    try {
      await installRuntime(info, (loaded, total) => {
        if (!loaded) {
          spinner.stop();
          bar?.stop();
          bar = undefined;
          if (total && OS_PLATFORM !== 'win32') {
            bar = new ProgressBar(total);
            bar.start();
          } else {
            console.log(`Downloading Bun ${version}...`);
            nextPercent = 0;
          }
        }
        if (bar) bar.update(loaded);
        else if (total) {
          while (nextPercent <= 100 && loaded * 100 >= nextPercent * total) {
            console.log(`> ${nextPercent}%`);
            nextPercent += 10;
          }
        }
      });
    } finally {
      bar?.stop();
    }
    spinner.succeed(colors.green(`Bun ${info.foundVersion} physically installed.`));
    return info.foundVersion;
  });

  await configureShell(false);
  await activateRuntime(installed);
  await rehash({ silent: true });
  if (!(await pathExists(join(getBvmPaths().BVM_ALIAS_DIR, 'default')))) {
    await createAlias('default', installed, { silent: true });
  }
}
