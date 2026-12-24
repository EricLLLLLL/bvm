import { beforeAll, afterAll, describe, expect, test } from "bun:test";
import { runBvm, resetTestHome, cleanupTestHome, TEST_HOME, TEST_BVM_DIR, CURRENT_BUN_EXECUTABLE } from "./test-utils";
import { mkdirSync, writeFileSync, chmodSync } from "fs";
import { join } from "path";

describe("Shim Logic Integration", () => {
  beforeAll(async () => {
    await resetTestHome();
    // Install a version to test against
    const installRes = await runBvm(["install", "1.3.4"]); // Use 1.3.4 for testing
    if (installRes.exitCode !== 0) {
      console.error("Install failed:", installRes.allOutput);
    }
    await runBvm(["rehash"]); // Ensure shims are generated
  });

  afterAll(async () => {
    // await cleanupTestHome(); 
  });

  test("shim recursively finds .bvmrc in parent directory", async () => {
    expect((await runBvm(['install', '1.0.0'])).exitCode).toBe(0);
    const parentDir = join(TEST_HOME, "parent");
    const childDir = join(parentDir, "child");
    
    await mkdirSync(childDir, { recursive: true });
    await writeFileSync(join(parentDir, ".bvmrc"), "1.3.4");

    const shimPath = join(TEST_BVM_DIR, "shims", "bun");
    
    // Ensure shim exists
    expect(await Bun.file(shimPath).exists()).toBe(true);

    // Execute shim from child directory
    const proc = Bun.spawn([shimPath, "--version"], {
      cwd: childDir,
      env: {
        ...process.env,
        HOME: TEST_HOME,
        BVM_DIR: TEST_BVM_DIR,
        BVM_ACTIVE_VERSION: '',
        // We must ensure the shim can find 'bvm' command if it needs it (it might not for basic version check)
        // But the shim sets PATH to include version bin.
      },
      stdout: "pipe",
      stderr: "pipe"
    });

    const output = await new Response(proc.stdout).text();
    const error = await new Response(proc.stderr).text();
    await proc.exited;

    expect(proc.exitCode).toBe(0);
    expect(output.trim()).toBe("1.3.4");
    expect((await runBvm(['current'], childDir)).output).toContain('v1.3.4 (.bvmrc)');
    expect((await runBvm(['which'], childDir)).output).toContain('v1.3.4/bin/bun');
    expect((await runBvm(['version', 'current'], childDir)).output).toContain('v1.3.4');
    const session = await runBvm(['current'], childDir, { BVM_ACTIVE_VERSION: '1.0.0' });
    expect(session.output).toContain('v1.0.0 (env)');
    expect((await runBvm(['use'], childDir)).exitCode).toBe(0);
    expect((await runBvm(['current'], TEST_HOME)).output).toContain('v1.3.4 (current)');
  });

  test('CLI and both shims skip an empty file and accept a prefixed project pin', async () => {
    const project = join(TEST_HOME, 'workspace');
    const cwd = join(project, 'packages', 'app');
    mkdirSync(cwd, { recursive: true });
    writeFileSync(join(project, '.bvmrc'), 'bun-v1.3.4\r\n');
    writeFileSync(join(cwd, '.bvmrc'), '  \n');
    const env = { ...process.env, BVM_DIR: TEST_BVM_DIR, BVM_ACTIVE_VERSION: '' };
    expect((await runBvm(['current'], cwd)).output).toContain('v1.3.4 (.bvmrc)');
    const unix = Bun.spawnSync([join(TEST_BVM_DIR, 'shims', 'bun'), '--version'], { cwd, env });
    expect(unix.stdout.toString().trim()).toBe('1.3.4');
    // Use the same test executable as bun.exe to exercise Windows JS routing on POSIX.
    const { symlinkSync } = await import('node:fs');
    symlinkSync('bun', join(TEST_BVM_DIR, 'versions', 'v1.3.4', 'bin', 'bun.exe'));
    const win = Bun.spawnSync([process.execPath, join(process.cwd(), 'src/templates/win/bvm-shim.js'), 'bun', '--version'], { cwd, env });
    expect(win.stdout.toString().trim()).toBe('1.3.4');
  });

  test('CLI and both shims reject paths in a project version pin', async () => {
    const cwd = join(TEST_HOME, 'invalid-pin');
    mkdirSync(cwd, { recursive: true });
    writeFileSync(join(cwd, '.bvmrc'), '../runtime');
    const env = { ...process.env, BVM_DIR: TEST_BVM_DIR, BVM_ACTIVE_VERSION: '' };
    const current = await runBvm(['current'], cwd);
    expect(current.exitCode).toBe(1);
    expect(current.allOutput).toContain('Invalid Bun version');
    for (const command of [
      [join(TEST_BVM_DIR, 'shims', 'bun'), '--version'],
      [process.execPath, join(process.cwd(), 'src/templates/win/bvm-shim.js'), 'bun', '--version'],
    ]) {
      const result = Bun.spawnSync(command, { cwd, env });
      expect(result.exitCode).toBe(1);
      expect(result.stderr.toString()).toContain('Invalid Bun version');
    }
  });

  test("shim injects BUN_INSTALL environment variable", async () => {
    // 1. Setup .bvmrc
    const projectDir = join(TEST_HOME, "env-test");
    await mkdirSync(projectDir, { recursive: true });
    await writeFileSync(join(projectDir, ".bvmrc"), "1.3.4");

    const shimPath = join(TEST_BVM_DIR, "shims", "bun");

    // Overwrite the installed 'bun' binary with a script that just prints BUN_INSTALL
    const versionBin = join(TEST_BVM_DIR, "versions", "v1.3.4", "bin", "bun");
    const debugScript = `#!/bin/sh
echo "$BUN_INSTALL"
echo "$PATH"
`;
    await Bun.write(versionBin, debugScript);
    await chmodSync(versionBin, 0o755);

    // 2. Run 'bun run'
    const proc = Bun.spawn([shimPath, "run"], {
      cwd: projectDir,
      env: {
        ...process.env,
        HOME: TEST_HOME,
        BVM_DIR: TEST_BVM_DIR,
      },
      stdout: "pipe",
      stderr: "pipe"
    });

    const output = await new Response(proc.stdout).text();
    await proc.exited;

    expect(proc.exitCode).toBe(0);
    
    // 3. Verify BUN_INSTALL points to the version directory
    const expectedPath = join(TEST_BVM_DIR, "versions", "v1.3.4");
    const [bunInstall, pathEnv] = output.trim().split("\n");
    
    expect(bunInstall).toBe(expectedPath);
    expect(pathEnv).toContain(join(expectedPath, "bin"));
  });
});
