import { lstat, mkdir, rename, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { getBvmDir, getBvmPaths, OS_PLATFORM } from '../constants';
import { createSymlink, pathExists, readDir } from '../utils';
import { colors } from '../utils/ui';
import { endMarker, startMarker, updateProfile } from './profile';

/**
 * Ensures versions/vX.X.X is a junction to runtime/vX.X.X on Windows.
 * This fixes issues where install.sh created Unix symlinks instead of Windows junctions.
 */
export async function migrateVersionDirectory(
    versionsPath: string,
    runtimePath: string,
    createJunction: (target: string, path: string) => Promise<void> = createSymlink,
): Promise<void> {
    if (await pathExists(runtimePath)) {
        const runtimeContent = await readDir(runtimePath);
        if (runtimeContent.length > 0) {
            throw new Error(`Cannot migrate ${versionsPath}: destination is not empty (${runtimePath}).`);
        }
        await rm(runtimePath, { recursive: true, force: true });
    }

    await mkdir(dirname(runtimePath), { recursive: true });
    await rename(versionsPath, runtimePath);
    try {
        await createJunction(runtimePath, versionsPath);
    } catch (error) {
        await rename(runtimePath, versionsPath);
        throw error;
    }
}

export async function ensureVersionJunctions(): Promise<void> {
    if (OS_PLATFORM !== 'win32') return;
    const { BVM_VERSIONS_DIR, BVM_RUNTIME_DIR } = getBvmPaths();

    try {
        if (!await pathExists(BVM_VERSIONS_DIR)) return;

        const versions = await readDir(BVM_VERSIONS_DIR);
        for (const version of versions) {
            if (!version.startsWith('v')) continue;

            const versionsPath = join(BVM_VERSIONS_DIR, version);
            const runtimePath = join(BVM_RUNTIME_DIR, version);

            // Check if versionsPath is a real directory rather than a junction.
            try {
                const lstats = await lstat(versionsPath);
                if (lstats.isSymbolicLink() || !lstats.isDirectory()) continue;
            } catch {
                continue;
            }

            // versionsPath is a real directory, need to convert to junction
            console.log(colors.yellow(`[bvm] Fixing: versions/${version} -> runtime/${version}`));

            try {
                console.log(colors.gray('  Moving the complete version directory to runtime...'));
                await migrateVersionDirectory(versionsPath, runtimePath);
                console.log(colors.green('  [OK] Junction created'));
            } catch (e) {
                console.log(colors.red(`  [SKIP] Migration was not safe: ${e}`));
            }
        }
    } catch (e) {
        // Ignore errors
    }
}

export async function configureWindows(displayPrompt: boolean = true): Promise<void> {
    const { BVM_DIR, BVM_BIN_DIR: bvmBinPath, BVM_SHIMS_DIR: bvmShimsPath } = getBvmPaths();

    if (displayPrompt) {
        console.log(colors.cyan('Configuring Windows environment variables (Registry)...'));
    }

    // PowerShell script to safely update User PATH and BVM_DIR
    // We include current/bin for native performance. Native shims now resolve via logical anchor.
    const psCommand = `
        $targetDir = "${BVM_DIR}";
        $shimsPath = "${bvmShimsPath}";
        $binPath = "${bvmBinPath}";
        $currentBinPath = "${join(BVM_DIR, 'current', 'bin')}";

        # Set BVM_DIR
        [Environment]::SetEnvironmentVariable("BVM_DIR", $targetDir, "User");

        # Get current PATH
        $oldPath = [Environment]::GetEnvironmentVariable("PATH", "User");
        $paths = $oldPath -split ";" | Where-Object { $_ -ne "" }

        $owned = @($shimsPath, $binPath, $currentBinPath)
        $rest = @($paths | Where-Object { $owned -notcontains $_ })
        $finalPathString = (@($shimsPath, $binPath) + $rest + @($currentBinPath)) -join ";"
        [Environment]::SetEnvironmentVariable("PATH", $finalPathString, "User");
        return "SUCCESS"
    `;

    try {
        const proc = Bun.spawnSync({
            cmd: ['powershell', '-NoProfile', '-Command', psCommand],
            stdout: 'pipe',
            stderr: 'pipe'
        });

        const result = proc.stdout.toString().trim();
        if (proc.success) {
            if (displayPrompt) {
                if (result === 'SUCCESS') {
                    console.log(colors.green('✓ Successfully updated User PATH and BVM_DIR in Registry.'));
                } else {
                    console.log(colors.gray('✓ Environment variables are already up to date.'));
                }
            }
        } else {
            throw new Error(proc.stderr.toString());
        }
    } catch (e: any) {
        throw new Error(`Failed to update environment variables: ${e.message}`);
    }

    // Also try to update PowerShell profile as a secondary convenience, but make it completely non-fatal
    let profilePath = '';
    try {
        const proc = Bun.spawnSync({
            cmd: ['powershell', '-NoProfile', '-Command', 'echo $PROFILE.CurrentUserAllHosts'],
            stdout: 'pipe'
        });
        profilePath = proc.stdout.toString().trim();
        if (profilePath) {
            await updatePowerShellProfile(profilePath, false); // Silent update
        }
    } catch (e) {
        // Ignore profile errors since we already updated the Registry
    }

    if (displayPrompt) {
        console.log(colors.yellow('Please restart your terminal or IDE to apply the new PATH.'));
    }
}

export async function updatePowerShellProfile(profilePath: string, displayPrompt: boolean = true): Promise<void> {
    const psStr = `
${startMarker}
# !! Contents within this block are managed by 'bvm setup' !!
$env:BVM_DIR = "${getBvmDir()}"
if (Test-Path "$env:BVM_DIR\\bin\\bvm-init.ps1") {
    . "$env:BVM_DIR\\bin\\bvm-init.ps1"
}
${endMarker}
`;
    await updateProfile(profilePath, psStr, '\r\n');
    if (displayPrompt) {
        console.log(colors.green(`✓ Successfully configured BVM path in ${profilePath}`));
    }
}
