import { chmod, unlink, lstat, rm } from 'node:fs/promises';
import { join } from 'node:path';

import { getBvmPaths, OS_PLATFORM } from '../constants';
import { getActiveVersion } from '../core/version';
import { ensureShimRuntime, writeCommandShim } from '../platform/shims';
import { pathExists, readDir } from '../utils';
import { colors } from '../utils/ui';
import { fixWindowsShims } from '../utils/windows-shim-fixer';

export { writeTextIfChanged } from '../platform/shims';

export async function rehash(options: { silent?: boolean } = {}) {
  const { BVM_SHIMS_DIR, BVM_VERSIONS_DIR } = getBvmPaths();
  await ensureShimRuntime();
  const executables = new Set(['bun', 'bunx']);
  const { version } = await getActiveVersion();
  if (version) {
    const binDir = join(BVM_VERSIONS_DIR, version, 'bin');
    if (await pathExists(binDir)) {
      await fixWindowsShims(binDir);
      for (const file of await readDir(binDir)) {
        const name = file.replace(/\.(exe|ps1|cmd|bunx)$/i, '');
        if (name) executables.add(name);
      }
    }
  }

  await pruneStaleShims(BVM_SHIMS_DIR, executables);
  for (const bin of executables) {
    await writeCommandShim(bin);
    if (OS_PLATFORM === 'win32') {
      // Cleanup conflicting shims
      const ps1 = join(BVM_SHIMS_DIR, `${bin}.ps1`);
      if (await pathExists(ps1)) await unlink(ps1);
      const exe = join(BVM_SHIMS_DIR, `${bin}.exe`);
      if (bin !== 'bun' && bin !== 'bunx' && await pathExists(exe)) await unlink(exe);
    }
  }

  if (!options.silent) {
    console.log(colors.green(`✓ Managed ${executables.size} command proxies.`));
  }
}

async function pruneStaleShims(shims: string, expectedExecutables: Set<string>): Promise<void> {
  try {
    const files = await readDir(shims);
    for (const fileName of files) {
      // Always keep bun/bunx shims managed by setup.ts
      if (fileName === 'bun' || fileName === 'bunx' || fileName === 'bun.cmd' || fileName === 'bunx.cmd') {
        continue;
      }

      // Normalize Windows shim naming to a logical command name
      const logicalName = fileName.replace(/\.(cmd|ps1|exe)$/i, '');
      if (expectedExecutables.has(logicalName)) continue;

      const fullPath = join(shims, fileName);
      try {
        const st = await lstat(fullPath);
        if (st.isDirectory()) continue;
        try {
          await unlink(fullPath);
        } catch {
          // Windows can mark files as read-only; best-effort remove.
          try { await chmod(fullPath, 0o666); } catch {}
          try { await unlink(fullPath); } catch {}
          try { await rm(fullPath, { force: true }); } catch {}
        }
      } catch {
        // ignore individual failures
      }
    }
  } catch {
    // non-fatal: pruning is best-effort
  }
}
