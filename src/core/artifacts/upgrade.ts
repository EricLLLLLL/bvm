import { execFileSync } from 'node:child_process';
import { chmod, copyFile, lstat, mkdir, mkdtemp, readFile, rename, rm } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';

import type { BvmRelease } from '../../api';
import { getBvmDir, OS_PLATFORM } from '../../constants';
import { runCommand } from '../../helpers/process';
import { managedLaunchers } from '../../platform/shims';
import { downloadVerified } from './download';

interface Replacement {
  target: string;
  backup?: string;
}

async function backUpFile(target: string, backup: string): Promise<Replacement> {
  const existing = await lstat(target).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  if (!existing) return { target };
  if (!existing.isFile()) throw new Error(`Refusing to overwrite non-file: ${target}`);
  await copyFile(target, backup);
  return { target, backup };
}

export async function upgradeStandalone(
  release: BvmRelease,
  report: (message: string) => void,
  root = getBvmDir(),
) {
  const shim = OS_PLATFORM === 'win32' ? 'bvm-shim.js' : 'bvm-shim.sh';
  root = resolve(root);
  await mkdir(root, { recursive: true });
  // Keep staged files and backups on the same volume as the installed CLI.
  const stage = await mkdtemp(join(root, '.upgrade-'));
  const archive = join(stage, 'bvm-core.tgz');
  const dist = join(stage, 'package', 'dist');
  const generated = join(stage, 'generated');
  const cli = join(dist, 'index.js');
  const changed: Replacement[] = [];
  let keepBackups = false;
  try {
    report('Downloading and verifying update...');
    await downloadVerified(release.urls, archive, release.integrity);
    report('Checking update package...');
    await runCommand(['tar', '-xzf', archive, '-C', stage, 'package/dist/index.js', 'package/dist/' + shim]);
    for (const name of ['index.js', shim]) {
      const file = await lstat(join(dist, name));
      if (!file.isFile() || !file.size) throw new Error(`Invalid update component: ${name}`);
    }
    if (OS_PLATFORM !== 'win32') await chmod(join(dist, shim), 0o755);
    const version = execFileSync(process.execPath, [cli, '--version'], {
      encoding: 'utf8', timeout: 15_000,
    }).trim();
    if (version !== release.version) throw new Error(`Expected BVM ${release.version}, received ${version}.`);

    // Render with the new CLI's templates before touching the live installation.
    // A full setup would also edit shell profiles, PATH and active version links.
    report('Preparing launchers...');
    await runCommand([process.execPath, cli, 'setup', '--silent', '--wrappers-only', root], {
      env: { BVM_DIR: generated, BVM_INSTALL_SOURCE: '' },
    });
    const embeddedShim = await readFile(join(generated, 'bin', shim));
    if (!embeddedShim.equals(await readFile(join(dist, shim)))) {
      throw new Error('Packaged shim differs from the one embedded in the new CLI.');
    }
    const launchers = managedLaunchers.map(path => ({ source: join(generated, path), path }));
    for (const { source, path } of launchers) {
      const file = await lstat(source);
      if (!file.isFile() || !file.size) throw new Error(`Invalid launcher: ${path}`);
    }

    report('Applying update...');
    const files = [
      { source: cli, path: 'src/index.js' },
      { source: join(dist, shim), path: 'bin/' + shim },
      ...launchers,
    ];
    for (const { source, path } of files) {
      const target = join(root, path);
      const parent = dirname(target);
      await mkdir(parent, { recursive: true });
      if (!(await lstat(parent)).isDirectory()) throw new Error(`Refusing to write through a link: ${parent}`);
      const previous = await backUpFile(target, join(stage, basename(path) + '.bak'));
      await rename(source, target);
      changed.push(previous);
    }
  } catch (error) {
    const failures: unknown[] = [];
    for (const { target, backup } of changed.reverse()) {
      try {
        if (backup) await rename(backup, target);
        else await rm(target, { force: true });
      } catch (failure) {
        failures.push(failure);
      }
    }
    if (failures.length) {
      keepBackups = true;
      throw new AggregateError([error, ...failures], `Rollback incomplete. Recovery files: ${stage}`);
    }
    throw error;
  } finally {
    if (!keepBackups) await rm(stage, { recursive: true, force: true });
  }
}
