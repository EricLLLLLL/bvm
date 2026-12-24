#!/usr/bin/env node

/**
 * BVM Post-install Script (Smart Edition)
 * Bunker-First: Manages BVM private runtime in runtime/ bunker.
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { createHash, timingSafeEqual } = require('crypto');
const os = require('os');

const IS_WINDOWS = process.platform === 'win32';
const HOME = process.env.HOME || os.homedir();
const BVM_DIR = process.env.BVM_DIR || path.join(HOME, '.bvm');
const BVM_SRC_DIR = path.join(BVM_DIR, 'src');
const BVM_BIN_DIR = path.join(BVM_DIR, 'bin');
const PKG_ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(PKG_ROOT, 'dist');
const FALLBACK_BUN_VERSION = '1.5.0';

function log(msg) { console.log(`[bvm] ${msg}`); }
function error(msg) { console.error(`\x1b[31m[bvm] ERROR: ${msg}\x1b[0m`); }

function run(cmd, args, opts = {}) {
    const options = Object.assign({ encoding: 'utf-8' }, opts);
    if (IS_WINDOWS) {
        // Avoid shell: true to prevent DEP0190, but handle .cmd manually
        if (cmd.endsWith('.cmd') || cmd.endsWith('.bat') || cmd === 'npm') {
             // npm might be npm.cmd or npm.ps1, safest is cmd /c
             return spawnSync('cmd', ['/d', '/s', '/c', cmd, ...args], { ...options, windowsVerbatimArguments: true });
        }
        // For executables like curl.exe, tar.exe, execute directly
        return spawnSync(cmd, args, options);
    }
    // Unix: avoid shell: true for raw commands to prevent DEP0190
    return spawnSync(cmd, args, options);
}

function requireSuccessfulCommand(result, label) {
    if (result && result.status === 0) return;
    const details = result && result.stderr ? String(result.stderr).trim() : '';
    throw new Error(`${label} failed${details ? `: ${details}` : '.'}`);
}

function replaceDirectoryLink(target, link, linkType = IS_WINDOWS ? 'junction' : 'dir') {
    const existing = fs.lstatSync(link, { throwIfNoEntry: false });
    if (existing?.isSymbolicLink()) fs.unlinkSync(link);
    else if (existing?.isDirectory()) fs.rmdirSync(link); // Only an empty legacy placeholder is safe.
    else if (existing) throw new Error(`Refusing to replace a non-link path: ${link}`);
    fs.symlinkSync(target, link, linkType);
}

function isUsablePrivateRuntime(bvmDir, version) {
    const bunPath = path.join(bvmDir, 'runtime', version, 'bin', IS_WINDOWS ? 'bun.exe' : 'bun');
    if (!fs.existsSync(bunPath) || !fs.statSync(bunPath).isFile()) return false;
    const result = run(bunPath, ['--version']);
    const versionOutput = result && result.stdout ? String(result.stdout).trim().replace(/^v/, '') : '';
    return result.status === 0 && `v${versionOutput}` === version;
}

function verifyIntegrity(filePath, integrity) {
    if (typeof integrity !== 'string' || !integrity.startsWith('sha512-')) {
        throw new Error('Registry metadata is missing a valid SHA-512 integrity value.');
    }
    const expected = Buffer.from(integrity.slice(7), 'base64');
    if (expected.length !== 64) throw new Error('Registry SHA-512 integrity value has an invalid length.');
    const actual = createHash('sha512').update(fs.readFileSync(filePath)).digest();
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
        throw new Error(`SHA-512 integrity verification failed for ${filePath}.`);
    }
}

function setupBunker(ver) {
    const runtimeRoot = path.join(BVM_DIR, 'runtime');
    const bunkerDir = path.join(runtimeRoot, ver);
    const currentLink = path.join(runtimeRoot, 'current');
    const userCurrentLink = path.join(BVM_DIR, 'current');
    const versionsDir = path.join(BVM_DIR, 'versions');
    if (!fs.existsSync(versionsDir)) fs.mkdirSync(versionsDir, { recursive: true });
    const versionLink = path.join(versionsDir, ver);

    // Reinstalling the package must not reset the user's active version or default.
    if (!fs.existsSync(versionLink)) replaceDirectoryLink(bunkerDir, versionLink);
    if (!fs.existsSync(currentLink) || fs.realpathSync(currentLink) !== fs.realpathSync(bunkerDir)) {
        replaceDirectoryLink(bunkerDir, currentLink);
    }
    const aliasDir = path.join(BVM_DIR, 'aliases');
    fs.mkdirSync(aliasDir, { recursive: true });
    const defaultAlias = path.join(aliasDir, 'default');
    if (!fs.lstatSync(defaultAlias, { throwIfNoEntry: false })) fs.writeFileSync(defaultAlias, ver);
    if (!fs.existsSync(userCurrentLink)) {
        const preferred = fs.readFileSync(defaultAlias, 'utf8').trim();
        const target = /^v\d+\.\d+\.\d+$/.test(preferred) && fs.existsSync(path.join(versionsDir, preferred))
            ? path.join(versionsDir, preferred) : versionLink;
        replaceDirectoryLink(target, userCurrentLink);
    }

    if (fs.existsSync(path.join(bunkerDir, 'bunfig.toml'))) return;
    const binDir = path.join(bunkerDir, 'bin');
    const bunkerAbs = path.resolve(bunkerDir);
    const binAbs = path.resolve(binDir);
    const winBunker = bunkerAbs.replace(/\\/g, '\\\\');
    const winBin = binAbs.replace(/\\/g, '\\\\');
    const bunfigContent = `[install]\nglobalDir = "${winBunker}"\nglobalBinDir = "${winBin}"\n`;
    fs.writeFileSync(path.join(bunkerDir, 'bunfig.toml'), bunfigContent);
}

function getNativeArch(platform = process.platform, arch = process.arch, env = process.env) {
    if (platform === 'win32') {
        const native = env.PROCESSOR_ARCHITEW6432 || env.PROCESSOR_ARCHITECTURE;
        if (native?.toUpperCase() === 'ARM64') return 'arm64';
    }
    if (platform === 'darwin' && arch === 'x64') {
        try {
            const check = spawnSync('sysctl', ['-n', 'sysctl.proc_translated'], { encoding: 'utf-8' });
            if (check.stdout.trim() === '1') return 'arm64';
        } catch (e) {}
    }
    return arch;
}

function detectAvx2Support(platform, arch, runner = run) {
    if (arch !== 'x64') return true;
    try {
        if (platform === 'win32') {
            const result = runner('powershell', [
                '-NoProfile',
                '-Command',
                `(Add-Type -MemberDefinition '[DllImport("kernel32.dll")] public static extern bool IsProcessorFeaturePresent(int ProcessorFeature);' -Name 'Kernel32' -Namespace 'Win32' -PassThru)::IsProcessorFeaturePresent(40);`,
            ]);
            return result.status === 0 && String(result.stdout || '').trim() === 'True';
        }
        if (platform === 'darwin') {
            const result = runner('sysctl', ['-n', 'machdep.cpu']);
            return result.status === 0 && String(result.stdout || '').includes('AVX2');
        }
        if (platform === 'linux') {
            const result = runner('cat', ['/proc/cpuinfo']);
            return result.status === 0 && String(result.stdout || '').includes('avx2');
        }
    } catch (e) {}
    return false;
}

function hasAvx2() {
    return detectAvx2Support(process.platform, getNativeArch());
}

function getRegistryCandidates() {
    const explicit = process.env.BVM_REGISTRY || process.env.BVM_DOWNLOAD_MIRROR;
    if (explicit) {
        return [{ name: 'custom', url: explicit.replace(/\/+$/, ''), time: 0 }];
    }
    const registries = [
        { name: 'npmmirror', url: 'https://registry.npmmirror.com' },
        { name: 'tencent', url: 'https://mirrors.cloud.tencent.com/npm' },
        { name: 'npmjs', url: 'https://registry.npmjs.org' }
    ];
    log('Racing registries for speed...');
    const results = registries.map(reg => {
        const start = Date.now();
        const res = run('curl', ['-s', '--fail', '--connect-timeout', '2', `${reg.url}/-/ping`]);
        return { ...reg, time: res.status === 0 ? (Date.now() - start) : 9999 };
    });
    results.sort((a, b) => a.time - b.time);
    log(`Winner: ${results[0].name} (${results[0].time}ms)`);
    return results;
}

function runtimePackageName() {
    const platform = process.platform === 'win32' ? 'windows' : process.platform;
    const arch = getNativeArch() === 'arm64' ? 'aarch64' : 'x64';
    return `@oven/bun-${platform}-${arch}${ (arch === 'x64' && !hasAvx2()) ? '-baseline' : ''}`;
}

function downloadAndInstall() {
    const pkgName = runtimePackageName();
    const sortedRegs = getRegistryCandidates();
    const versionsToTry = ['latest', FALLBACK_BUN_VERSION];

    for (const verReq of versionsToTry) {
        log(`\n--- Attempting Bun ${verReq} ---`);
        for (const reg of sortedRegs) {
            const target = verReq === 'latest' ? pkgName : `${pkgName}@${verReq}`;
            log(`Checking ${target} from ${reg.name}...`);
            const infoRes = run('npm', ['info', target, '--json', '--registry', reg.url]);
            if (infoRes.status !== 0 || !infoRes.stdout) continue;
            const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'bvm-postinstall-'));
            try {
                const info = JSON.parse(infoRes.stdout);
                const data = Array.isArray(info) ? info[0] : info;
                if (!data.dist?.tarball || !data.dist.integrity) continue;
                const verName = 'v' + data.version.replace(/^v/, '');
                const tempTgz = path.join(stage, 'runtime.tgz');
                log(`Downloading Bun ${verName} from ${reg.name}...`);
                const dl = run('curl', ['-L', '--fail', '--connect-timeout', '20', '--max-time', '600',
                    '--retry', '3', '-o', tempTgz, '--', data.dist.tarball.trim()], { stdio: 'inherit' });
                if (dl.status !== 0) continue;
                verifyIntegrity(tempTgz, data.dist.integrity);
                const ex = run('tar', ['-xzf', tempTgz, '-C', stage, 'package/bin/' + bunName]);
                if (ex.status !== 0) continue;
                const foundBin = path.join(stage, 'package', 'bin', bunName);
                if (fs.lstatSync(foundBin).isFile() && tryRuntime(foundBin, verName)) {
                    log(`Successfully installed Bun ${verName} via ${reg.name}.`);
                    return true;
                }
            } catch (err) {
                error(err.message);
            } finally {
                fs.rmSync(stage, { recursive: true, force: true });
            }
        }
    }
    return false;
}

const bunName = IS_WINDOWS ? 'bun.exe' : 'bun';
const cli = path.join(DIST_DIR, 'index.js');

function tryRuntime(candidate, expectedVersion) {
    try {
        const binary = fs.realpathSync(candidate);
        if (!fs.statSync(binary).isFile()) return false;
        if (IS_WINDOWS) {
            if (!binary.toLowerCase().endsWith('.exe')) return false;
        } else {
            const fd = fs.openSync(binary, 'r');
            try {
                const header = Buffer.alloc(2);
                fs.readSync(fd, header, 0, 2, 0);
                if (header.toString() === '#!') return false;
            } finally {
                fs.closeSync(fd);
            }
        }
        const probe = run(binary, ['--version']);
        const version = 'v' + (probe.stdout || '').trim().replace(/^v/, '');
        if (probe.status !== 0 || !/^v\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/.test(version)) return false;
        if (expectedVersion && version !== expectedVersion) return false;
        const smoke = run(binary, [cli, '--version'], { env: { ...process.env, CI: '1', BVM_DIR } });
        if (smoke.status !== 0 || smoke.stdout.trim() !== require('../package.json').version) return false;

        const bin = path.join(BVM_DIR, 'runtime', version, 'bin');
        const destination = path.join(bin, bunName);
        fs.mkdirSync(bin, { recursive: true });
        if (!fs.existsSync(destination)) fs.copyFileSync(binary, destination, fs.constants.COPYFILE_EXCL);
        if (!isUsablePrivateRuntime(BVM_DIR, version)) return false;
        setupBunker(version);
        return true;
    } catch (err) {
        if (err.code !== 'ENOENT') throw err;
        return false;
    }
}

function bootstrapRuntime() {
    // Prefer the existing private host, even when the first bun on PATH is our shim.
    const host = path.join(BVM_DIR, 'runtime', 'current', 'bin', bunName);
    if (tryRuntime(host)) return true;
    const check = run(IS_WINDOWS ? 'where' : 'which', IS_WINDOWS ? ['bun'] : ['-a', 'bun']);
    for (const candidate of (check.stdout || '').trim().split(/\r?\n/)) {
        if (candidate && tryRuntime(candidate)) return true;
    }
    // The platform package ships a binary without adding a bun command to PATH.
    let bundled;
    try {
        bundled = require.resolve(runtimePackageName() + '/bin/' + bunName);
    } catch (err) {
        if (err.code !== 'MODULE_NOT_FOUND') throw err;
    }
    return bundled ? tryRuntime(bundled, 'v' + FALLBACK_BUN_VERSION) : false;
}

function installSource(env) {
    // A nested npm install can inherit Bun's user agent from the invoking script.
    if (env.npm_execpath) return /^bun(?:\.exe)?$/i.test(path.basename(env.npm_execpath)) ? 'bun' : 'npm';
    return env.npm_config_user_agent?.startsWith('bun/') ? 'bun' : 'npm';
}

function main() {
    log('Starting BVM post-install setup...');
    if (!fs.existsSync(cli)) return;
    [BVM_SRC_DIR, BVM_BIN_DIR].forEach(d => { if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true }); });
    
    // Windows-specific diagnostics
    if (IS_WINDOWS) {
        log('Windows detected. Checking PATH configuration...');
        const userPath = process.env.PATH || '';
        const bvmInPath = userPath.includes('.bvm\\shims') || userPath.includes('.bvm\\bin');
        if (!bvmInPath) {
            console.log('\x1b[33m[bvm] WARNING: BVM directories not found in PATH.\x1b[0m');
            console.log('\x1b[33m[bvm] After installation, please run: bvm setup\x1b[0m');
        }
    }
    const hasValidBun = bootstrapRuntime() || downloadAndInstall();
    if (!hasValidBun) throw new Error('Unable to establish a usable BVM private runtime.');
    const bvmEntry = path.join(BVM_SRC_DIR, 'index.js');
    fs.copyFileSync(cli, bvmEntry);
    const host = path.join(BVM_DIR, 'runtime', 'current', 'bin', bunName);
    const source = installSource(process.env);
    const baseEnv = { ...process.env, BVM_DIR, BVM_INSTALL_SOURCE: source, BVM_INSTALL_RUNNING: '1' };
    const setupResult = run(host, [bvmEntry, 'setup', '--silent'], { env: baseEnv });
    requireSuccessfulCommand(setupResult, 'bvm setup');
    const rehashResult = run(host, [bvmEntry, 'rehash', '--silent'], { env: baseEnv });
    requireSuccessfulCommand(rehashResult, 'bvm rehash');
    log('🎉 BVM initialized successfully.');
    
    // Final Windows instructions
    if (IS_WINDOWS) {
        console.log('\n\x1b[36m[bvm] Next steps for Windows:\x1b[0m');
        console.log('  1. Close and reopen your terminal/PowerShell');
        console.log('  2. Run: bvm --version');
        console.log('  3. If command not found, run: bvm setup');
        console.log('  4. Add BVM to PATH manually if needed:');
        console.log(`     %USERPROFILE%\\.bvm\\shims`);
        console.log(`     %USERPROFILE%\\.bvm\\bin`);
    }
}

module.exports = {
    installSource,
    detectAvx2Support,
    getNativeArch,
    isUsablePrivateRuntime,
    requireSuccessfulCommand,
    replaceDirectoryLink,
};

if (require.main === module) {
    try { main(); } catch (e) { error(e.message); process.exit(1); }
}
