import { chmod, mkdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

import { getBvmDir, getBvmPaths, OS_PLATFORM } from '../constants';
import {
  BVM_SHIM_SH_TEMPLATE, BVM_SHIM_JS_TEMPLATE, BVM_BUN_CMD_TEMPLATE, BVM_BUNX_CMD_TEMPLATE,
  BVM_WRAPPER_CMD_TEMPLATE, BVM_INIT_PS1_TEMPLATE, BVM_INIT_SH_TEMPLATE, BVM_INIT_FISH_TEMPLATE,
} from '../templates/init-scripts';
import { pathExists, readTextFile } from '../utils';

const windows = OS_PLATFORM === 'win32';

// Upgrade only replaces these known outputs, never the rest of bin/ or shims/.
export const managedLaunchers = windows
  ? ['bin/bvm.cmd', 'bin/bvm-init.ps1', 'shims/bun.cmd', 'shims/bunx.cmd']
  : ['bin/bvm', 'bin/bvm-init.sh', 'bin/bvm-init.fish', 'shims/bun', 'shims/bunx'];

function generateWindowsShim(cmdName: string, bvmDirWin: string): string {
    // Delegate to bvm-shim.js for proper version resolution and environment setup
    return `@echo off
:: BVM Shim for ${cmdName} - delegates to bvm-shim.js
set "BVM_DIR=${bvmDirWin}"
if defined BVM_DIR_OVERRIDE set "BVM_DIR=%BVM_DIR_OVERRIDE%"

"%BVM_DIR%\\runtime\\current\\bin\\bun.exe" "%BVM_DIR%\\bin\\bvm-shim.js" "${cmdName}" %*`;
}

export async function writeTextIfChanged(path: string, content: string): Promise<boolean> {
  if (await pathExists(path) && await readTextFile(path) === content) return false;
  await Bun.write(path, content);
  return true;
}

async function executable(path: string, content: string) {
  const changed = await writeTextIfChanged(path, content);
  if (changed || !((await stat(path)).mode & 0o100)) await chmod(path, 0o755);
}

export async function writeCommandShim(command: string, installRoot = getBvmDir()) {
  const { BVM_SHIMS_DIR } = getBvmPaths();
  if (windows) {
    const bvmDirWin = installRoot.replace(/\//g, '\\');
    const template = command === 'bun' ? BVM_BUN_CMD_TEMPLATE
      : command === 'bunx' ? BVM_BUNX_CMD_TEMPLATE : generateWindowsShim(command, bvmDirWin);
    await writeTextIfChanged(join(BVM_SHIMS_DIR, command + '.cmd'), template.split('__BVM_DIR__').join(bvmDirWin));
  } else {
    const wrapper = `#!/bin/bash
export BVM_DIR="${installRoot}"
exec "$BVM_DIR/bin/bvm-shim.sh" "${command}" "$@"
`;
    await executable(join(BVM_SHIMS_DIR, command), wrapper);
  }
}

export async function ensureShimRuntime() {
  const { BVM_BIN_DIR, BVM_SHIMS_DIR } = getBvmPaths();
  await mkdir(BVM_BIN_DIR, { recursive: true });
  await mkdir(BVM_SHIMS_DIR, { recursive: true });
  if (windows) {
    await writeTextIfChanged(join(BVM_BIN_DIR, 'bvm-shim.js'), BVM_SHIM_JS_TEMPLATE);
  } else {
    await executable(join(BVM_BIN_DIR, 'bvm-shim.sh'), BVM_SHIM_SH_TEMPLATE);
  }
}

// Always write under BVM_DIR. During an upgrade it is a private staging
// directory, while paths embedded in the launchers refer to the final install.
export async function installWrappers(installRoot = getBvmDir()) {
  const { BVM_BIN_DIR } = getBvmPaths();
  await ensureShimRuntime();
  const source = process.env.BVM_INSTALL_SOURCE;
  const manager = source === 'npm' || source === 'bun' ? source : '';
  if (windows) {
    const bvmDirWin = installRoot.replace(/\//g, '\\');
    await writeTextIfChanged(join(BVM_BIN_DIR, 'bvm.cmd'), BVM_WRAPPER_CMD_TEMPLATE.replace('__BVM_SOURCE__', manager).split('__BVM_DIR__').join(bvmDirWin));
    await writeTextIfChanged(join(BVM_BIN_DIR, 'bvm-init.ps1'), BVM_INIT_PS1_TEMPLATE);
  } else {
    let bvmWrapper = '';
    const bunkerBun = join(installRoot, 'runtime', 'current', 'bin', 'bun');
    const bvmSrc = join(installRoot, 'src', 'index.js');

    if (manager) {
      // Retain the installer for subsequent setup and upgrade commands.
      bvmWrapper = `#!/bin/bash
export BVM_DIR="${installRoot}"
export BVM_INSTALL_SOURCE="${manager}"
if [ -f "${bunkerBun}" ]; then
  exec "${bunkerBun}" "${bvmSrc}" "$@"
elif command -v bun >/dev/null 2>&1; then
  exec bun "${bvmSrc}" "$@"
else
  echo "BVM runtime missing. Reinstall bvm-core using ${manager}." >&2
  exit 1
fi
`;
    } else {
      bvmWrapper = `#!/bin/bash\nexport BVM_DIR="${installRoot}"\nexec "${bunkerBun}" "${bvmSrc}" "$@"`;
    }
    await executable(join(BVM_BIN_DIR, 'bvm'), bvmWrapper);
    await executable(join(BVM_BIN_DIR, 'bvm-init.sh'), BVM_INIT_SH_TEMPLATE);
    await executable(join(BVM_BIN_DIR, 'bvm-init.fish'), BVM_INIT_FISH_TEMPLATE);
  }
  await writeCommandShim('bun', installRoot);
  await writeCommandShim('bunx', installRoot);
}
