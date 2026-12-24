import { readFile, readdir, realpath } from 'node:fs/promises';
import { basename, join } from 'node:path';

import { getBvmDir } from '../constants';
import { getRcVersion } from '../rc';
import { resolveAliasPath } from '../utils/alias-name';
import { rcompare, satisfies, valid } from '../utils/semver-lite';

export function normalizeVersion(version: string): string {
  let normalized = version.trim();
  if (normalized.startsWith('bun-v')) {
    normalized = normalized.substring(4);
  }
  // Only prepend 'v' if it doesn't already have it and looks like a version (starts with digit)
  if (!normalized.startsWith('v') && /^\d/.test(normalized)) {
    normalized = `v${normalized}`;
  }
  return normalized;
}

function missing(error: NodeJS.ErrnoException): null {
  if (error.code !== 'ENOENT') throw error;
  return null;
}

// Only concrete versions may become directory names or shell exports.
export function checkedVersion(raw: string, source: string): string {
  const version = normalizeVersion(raw);
  if (!valid(version)) throw new Error(`Invalid Bun version in ${source}. Expected a full version like 1.3.4.`);
  return version;
}

export async function getProjectVersion(): Promise<string | null> {
  const pin = await getRcVersion();
  return pin ? checkedVersion(pin, '.bvmrc') : null;
}

export async function getInstalledVersions(): Promise<string[]> {
  const entries = await readdir(join(getBvmDir(), 'versions')).catch(missing);
  return (entries ?? []).map(normalizeVersion).filter(version => valid(version)).sort(rcompare);
}

export async function readAlias(name: string): Promise<string | null> {
  let path: string;
  try {
    path = resolveAliasPath(join(getBvmDir(), 'aliases'), name);
  } catch {
    return null;
  }
  const text = await readFile(path, 'utf8').catch(missing);
  return text?.trim() ? checkedVersion(text, `alias '${name}'`) : null;
}

interface ActiveVersion {
  version: string | null;
  source: 'env' | '.bvmrc' | 'current' | 'default' | null;
}

/** Keep resolution order in sync with the two native shim templates. */
export async function getActiveVersion(): Promise<ActiveVersion> {
  const session = process.env.BVM_ACTIVE_VERSION?.trim();
  if (session) return { version: checkedVersion(session, 'BVM_ACTIVE_VERSION'), source: 'env' };

  const project = await getProjectVersion();
  if (project) return { version: project, source: '.bvmrc' };

  const current = await realpath(join(getBvmDir(), 'current')).catch(missing);
  if (current) return { version: checkedVersion(basename(current), 'current'), source: 'current' };

  const version = await readAlias('default');
  return { version, source: version ? 'default' : null };
}

export async function resolveLocalVersion(spec: string): Promise<string | null> {
  if (spec === 'current') return (await getActiveVersion()).version;
  if (spec !== 'latest') {
    const alias = await readAlias(spec);
    if (alias) return alias;
  }
  return resolveVersion(spec, await getInstalledVersions());
}

export function resolveVersion(targetVersion: string, availableVersions: string[]): string | null {
  if (!targetVersion || availableVersions.length === 0) {
    return null;
  }

  const normalizedTarget = normalizeVersion(targetVersion);

  // 1. Exact match (Highest priority)
  if (availableVersions.includes(normalizedTarget)) {
    return normalizedTarget;
  }

  // 2. Handle 'latest'
  if (targetVersion.toLowerCase() === 'latest') {
    return availableVersions[0];
  }

  // 3. Strict Check: If it's a full 3-part version (x.y.z) and didn't match exactly, fail.
  // This prevents '1.3.3' from matching '1.3.5' via fuzzy logic.
  const isFullVersion = /^\d+\.\d+\.\d+$/.test(targetVersion.replace(/^v/, ''));
  if (isFullVersion) {
    return null;
  }

  // Ensure targetVersion looks like a version/range before fuzzy matching
  if (!/^[v\d]/.test(targetVersion)) {
    return null;
  }

  // 4. Fuzzy / Range match for partial versions (e.g., "1.3" -> "~1.3.0")
  const range = targetVersion.startsWith('v') ? `~${targetVersion.substring(1)}` : `~${targetVersion}`;
  const matches = availableVersions.filter(v => satisfies(v, range));

  if (matches.length > 0) {
    return matches.sort(rcompare)[0];
  }

  return null;
}
