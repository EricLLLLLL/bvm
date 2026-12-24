import { execFileSync } from 'node:child_process';
import { chmod, copyFile, mkdtemp, rename, rm, symlink } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';

import type { BunDownloadInfo } from '../api';
import {
  EXECUTABLE_NAME, getBvmDir, isTestMode, OS_PLATFORM,
} from '../constants';
import { createSymlink, ensureDir, linkToRegistry, pathExists } from '../utils';
import { extractArchive } from '../utils/archive';
import { verifyFileIntegrity } from '../utils/integrity';
import { getFastestRegistry } from '../utils/network-utils';
import { valid } from '../utils/semver-lite';
import { fixWindowsShims } from '../utils/windows-shim-fixer';
import { downloadVerified, type DownloadProgress } from './artifacts/download';
import { normalizeVersion, resolveLocalVersion } from './version';

/** Staged config must refer to the final physical runtime paths. */
export async function generateBunfig(
  runtime: string,
  options: { platform?: string; registryUrl?: string; outputDir?: string } = {},
) {
  const windows = (options.platform ?? OS_PLATFORM) === 'win32';
  const pathValue = (...parts: string[]) => {
    const value = join(runtime, ...parts);
    return JSON.stringify(windows ? value.replace(/\//g, '\\') : value);
  };
  let content = `[install]
globalDir = ${pathValue()}
globalBinDir = ${pathValue('bin')}

[install.cache]
dir = ${pathValue('install', 'cache')}`;

  const registry = options.registryUrl || (!isTestMode() && await getFastestRegistry().catch(() => null));
  if (registry) content += `\n\n[install.registry]\nurl = ${JSON.stringify(registry)}\n`;
  await Bun.write(join(options.outputDir ?? runtime, 'bunfig.toml'), content);
}

async function ensureBunx(binDir: string, bunPath: string) {
  const bunxName = EXECUTABLE_NAME.replace('bun', 'bunx');
  const bunxPath = join(binDir, bunxName);
  if (await pathExists(bunxPath)) return;
  try {
    await symlink(EXECUTABLE_NAME, bunxPath);
  } catch (e) {
    await Bun.write(Bun.file(bunxPath), Bun.file(bunPath));
    await chmod(bunxPath, 0o755);
  }
}

async function configureRuntime(runtimeDir: string, outputDir = runtimeDir) {
  const bin = join(outputDir, 'bin');
  const bun = join(bin, EXECUTABLE_NAME);
  await chmod(bun, 0o755);
  await ensureDir(join(outputDir, 'install', 'cache'));
  await generateBunfig(runtimeDir, { outputDir });
  await ensureBunx(bin, bun);
  await fixWindowsShims(bin);
}

async function cachedArchive(info: BunDownloadInfo, cache: string, progress?: DownloadProgress) {
  await ensureDir(cache);
  const file = join(cache, info.foundVersion + '-' + basename(new URL(info.url).pathname));
  if (await pathExists(file)) {
    await verifyFileIntegrity(file, info.integrity);
  } else {
    const tmp = file + '.' + crypto.randomUUID() + '.tmp';
    try {
      await downloadVerified(info.urls, tmp, info.integrity, progress);
      await rename(tmp, file);
    } finally {
      await rm(tmp, { force: true });
    }
  }
  return file;
}

async function installArchive(runtime: string, archive: string) {
  await ensureDir(dirname(runtime));
  const stage = await mkdtemp(runtime + '.installing-');
  try {
    await extractArchive(archive, stage);
    const bin = join(stage, 'bin');
    const target = join(bin, EXECUTABLE_NAME);
    await ensureDir(bin);
    if (!(await pathExists(target))) {
      const root = join(stage, EXECUTABLE_NAME);
      const source = await pathExists(root) ? root : join(stage, 'package', 'bin', EXECUTABLE_NAME);
      if (!(await pathExists(source))) throw new Error(`Downloaded archive does not contain ${EXECUTABLE_NAME}.`);
      await rename(source, target);
    }
    await configureRuntime(runtime, stage);
    const expected = basename(runtime);
    const reported = execFileSync(target, ['--version'], { encoding: 'utf8', timeout: 15_000 });
    if (normalizeVersion(reported) !== expected) {
      throw new Error(`Expected Bun ${expected}, received ${reported.trim()}.`);
    }
    // Never replace an existing runtime tree: it can contain user-installed tools.
    if (await pathExists(runtime)) {
      if (!(await pathExists(join(runtime, 'bin', EXECUTABLE_NAME)))) {
        await ensureDir(join(runtime, 'bin'));
        await rename(target, join(runtime, 'bin', EXECUTABLE_NAME));
        await configureRuntime(runtime);
      }
    } else {
      await rename(stage, runtime);
    }
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

export async function installRuntime(info: BunDownloadInfo, progress?: DownloadProgress) {
  if (!valid(info.foundVersion)) throw new Error(`Invalid Bun version: ${info.foundVersion}`);
  const root = getBvmDir();
  const runtime = join(root, 'runtime', info.foundVersion);
  const executable = join(runtime, 'bin', EXECUTABLE_NAME);
  if (!(await pathExists(executable))) {
    if (isTestMode() || normalizeVersion(Bun.version) === info.foundVersion) {
      await ensureDir(join(runtime, 'bin'));
      if (isTestMode()) await writeTestBunBinary(executable, info.foundVersion);
      else await copyFile(process.execPath, executable);
      await configureRuntime(runtime);
    } else {
      await installArchive(runtime, await cachedArchive(info, join(root, 'cache'), progress));
    }
  }

  const entry = join(root, 'versions', info.foundVersion);
  await ensureDir(dirname(entry));
  if (!(await pathExists(entry))) await linkToRegistry(runtime, entry);
}

async function runtimePaths(version: string) {
  if (!valid(version)) throw new Error(`Invalid Bun version: ${version}`);
  const runtime = join(getBvmDir(), 'versions', version);
  const bin = join(runtime, 'bin');
  const executable = join(bin, EXECUTABLE_NAME);
  if (!(await pathExists(executable))) {
    throw new Error(`Version ${version} is not properly installed (binary missing).`);
  }
  return { runtime, bin, executable };
}

export async function resolveInstalledRuntime(spec: string) {
  const version = await resolveLocalVersion(spec);
  if (!version) throw new Error(`Bun ${spec} is not installed. Run bvm install <version> first.`);
  return runtimePaths(version);
}

/** Switch only the user runtime. The host's runtime/current link is independent. */
export async function activateRuntime(version: string) {
  const { runtime, bin } = await runtimePaths(version);
  await fixWindowsShims(bin);
  await createSymlink(runtime, join(getBvmDir(), 'current'));
}

async function writeTestBunBinary(targetPath: string, version: string) {
  const v = version.replace(/^v/, '');
  const script = `#!/usr/bin/env bash\nif [[ $# -gt 0 && "$1" == "--version" ]]; then echo "${v}"; exit 0; fi\nexit 0\n`;
  await Bun.write(targetPath, script);
}
