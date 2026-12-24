import { lstat, mkdir, readdir, readlink, rename, rm, stat, symlink, unlink } from 'node:fs/promises';
import { basename } from 'node:path';

export { stat, lstat };
export { getActiveVersion, getInstalledVersions, normalizeVersion, resolveVersion } from './core/version';

export async function ensureDir(dirPath: string): Promise<void> {
  await mkdir(dirPath, { recursive: true });
}

export async function pathExists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      return false;
    }
    throw error;
  }
}

export async function createSymlink(target: string, path: string): Promise<void> {
  const existing = await lstat(path).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  const windows = process.platform === 'win32';
  if (!existing) return symlink(target, path, windows ? 'junction' : 'dir');

  // readlink also handles dangling links. Never remove a real directory.
  const previous = await readlink(path);
  if (previous === target) return;
  if (windows) {
    await unlink(path);
    try {
      await symlink(target, path, 'junction');
    } catch (error) {
      await symlink(previous, path, 'junction');
      throw error;
    }
    return;
  }

  const staged = path + '.link-' + crypto.randomUUID();
  await symlink(target, staged, 'dir');
  try {
    await rename(staged, path);
  } catch (error) {
    await unlink(staged);
    throw error;
  }
}

export async function linkToRegistry(target: string, path: string): Promise<void> {
  const link = process.platform === 'win32' ? target : '../runtime/' + basename(target);
  await createSymlink(link, path);
}

export async function getSymlinkTarget(path: string): Promise<string | null> {
  try {
    return await readlink(path);
  } catch (error: any) {
    if (error.code === 'ENOENT' || error.code === 'EINVAL') {
      return null;
    }
    throw error;
  }
}

export async function removeDir(dirPath: string): Promise<void> {
  await rm(dirPath, { recursive: true, force: true });
}

export async function readDir(dirPath: string): Promise<string[]> {
  try {
    return await readdir(dirPath);
  } catch (error: any) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

export async function readTextFile(filePath: string): Promise<string> {
  const file = Bun.file(filePath);
  return await file.text();
}

export async function writeTextFile(filePath: string, data: string | Uint8Array): Promise<void> {
  await Bun.write(filePath, data);
}
