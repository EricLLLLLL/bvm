import { fetchLatestBvmReleaseInfo } from '../api';
import { withSpinner } from '../command-runner';
import { BVM_VERSION, isTestMode } from '../constants';
import { upgradeStandalone } from '../core/artifacts/upgrade';
import { runCommand } from '../helpers/process';
import { getFastestRegistry } from '../utils/network-utils';
import { gt } from '../utils/semver-lite';
import { colors } from '../utils/ui';

export async function upgradeBvm(): Promise<void> {
  const source = process.env.BVM_INSTALL_SOURCE;
  if (source === 'npm' || source === 'bun' || Bun.main.split(/[\\/]/).includes('node_modules')) {
    const manager = source === 'bun' ? 'bun' : 'npm';
    await withSpinner(`Upgrading BVM via ${manager}...`, async spinner => {
      const registry = await getFastestRegistry();
      spinner.update(`Upgrading BVM via ${manager} using ${registry}...`);
      await runCommand([manager, 'install', '-g', 'bvm-core', '--registry', registry]);
      spinner.succeed(colors.green(`BVM upgraded via ${manager} successfully.`));
    }, { failMessage: `${manager} upgrade failed` });
    return;
  }

  await withSpinner('Checking for BVM updates...', async spinner => {
    const latest = isTestMode() ? null : await fetchLatestBvmReleaseInfo();
    if (!latest && !isTestMode()) throw new Error('Unable to resolve a verified BVM release.');
    if (!latest || !gt(latest.version, BVM_VERSION)) {
      spinner.succeed(colors.green(`BVM is already up to date (v${BVM_VERSION}).`));
      return;
    }
    await upgradeStandalone(latest, message => spinner.update(message));
    spinner.succeed(colors.green(`BVM updated to v${latest.version} successfully.`));
    console.log(colors.yellow('Please restart your terminal to apply changes.'));
  }, { failMessage: 'Failed to upgrade BVM' });
}
