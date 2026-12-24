import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'fs';
import { join } from 'path';

const root = process.cwd();

describe('release safety contract', () => {
  test('publishing depends on the cross-platform verification of the same revision', () => {
    const readWorkflow = (name: string) => Bun.YAML.parse(
      readFileSync(join(root, '.github/workflows', name + '.yml'), 'utf8'),
    );
    const ci = readWorkflow('ci');
    const release = readWorkflow('auto-release');
    expect(ci.on).toHaveProperty('workflow_call');
    expect(ci.jobs.verify.strategy.matrix.os).toEqual(['ubuntu-latest', 'macos-latest', 'windows-latest']);
    expect(release.jobs.verify.uses).toBe('./.github/workflows/ci.yml');
    expect(release.jobs['check-and-publish'].needs).toBe('verify');
  });

  test('local release preparation never stages or commits files', () => {
    const script = readFileSync(join(root, 'scripts/release.ts'), 'utf8');

    expect(script).not.toMatch(/runGit\(['"](?:add|commit|push|tag)['"]/);
    expect(script).not.toMatch(/git\s+(?:add|commit|push|tag)\b/);
    expect(script).toContain('Review these generated changes');
  });

  test('GitHub release verifies before publishing and never force-updates tags', () => {
    const workflow = readFileSync(join(root, '.github/workflows/auto-release.yml'), 'utf8');

    expect(workflow).toContain('run: bun run verify');
    expect(workflow).not.toContain('git tag -f');
    expect(workflow).not.toContain('git push -f');
    expect(workflow).toContain('purge.jsdelivr.net/npm/${{ steps.release.outputs.package }}@${{ steps.release.outputs.version }}/dist/index.js');
    expect(workflow).not.toContain('purge.jsdelivr.net/gh/');
  });

  test('the release checks npm authentication before creating an immutable tag', () => {
    const workflow = readFileSync(join(root, '.github/workflows/auto-release.yml'), 'utf8');
    const auth = workflow.indexOf('npm whoami');
    const tag = workflow.indexOf('git tag -a');
    expect(auth).toBeGreaterThan(workflow.indexOf('steps.npm.outputs.publish'));
    expect(tag).toBeGreaterThan(auth);
    expect(workflow.indexOf('npm publish --access public')).toBeGreaterThan(tag);
    expect(workflow).toContain('NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}');
    expect(workflow).not.toContain('> .npmrc');
  });

  test('release validates the same archive it publishes and only proceeds after a registry 404', () => {
    const workflow = readFileSync(join(root, '.github/workflows/auto-release.yml'), 'utf8');
    expect(workflow).toContain("github.ref == 'refs/heads/main'");
    expect(workflow).toContain('404) echo "publish=true"');
    expect(workflow).toContain('200) echo "publish=false"');
    expect(workflow).toContain('exit 1');
    const pack = workflow.indexOf('npm pack --offline --pack-destination dist');
    const verify = workflow.indexOf('bun run test:e2e:npm "$TARBALL"');
    expect(pack).toBeGreaterThan(workflow.indexOf('bun run scripts/fingerprint.ts'));
    expect(verify).toBeGreaterThan(pack);
    expect(workflow).toContain('TARBALL=./dist/$PACKAGE_NAME-$VERSION.tgz');
    const dryRun = workflow.indexOf('npm publish --dry-run --offline --ignore-scripts --access public "$TARBALL"');
    expect(dryRun).toBeGreaterThan(verify);
    expect(workflow.indexOf('git tag -a')).toBeGreaterThan(dryRun);
    expect(workflow).toContain('npm publish --access public "$TARBALL"');
    expect(readFileSync(join(root, '.github/workflows/ci.yml'), 'utf8')).toContain('bun run test:e2e:npm');
  });

  test('CI and release install the exact Bun version from devDependencies', () => {
    for (const file of ['ci.yml', 'auto-release.yml']) {
      const workflow = readFileSync(join(root, '.github/workflows', file), 'utf8');
      expect(workflow).toContain('uses: ./.github/actions/setup-bun');
      expect(workflow).not.toContain('bun-version:');
    }
    const action = readFileSync(join(root, '.github/actions/setup-bun/action.yml'), 'utf8');
    expect(action).toContain("require('./package.json').devDependencies.bun");
    expect(action).toContain('oven-sh/setup-bun@v2');
    expect(action).toContain('bun-version: ${{ steps.version.outputs.bun }}');
  });

  test('package exposes one reproducible verification entrypoint', () => {
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

    expect(pkg.scripts.typecheck).toBeDefined();
    expect(pkg.scripts['test:unit']).toBeDefined();
    expect(pkg.scripts['test:isolated']).toBeDefined();
    expect(pkg.scripts['test:e2e']).toBeDefined();
    expect(pkg.scripts['test:coverage']).toBeDefined();
    expect(pkg.scripts.verify).toBeDefined();
    const buildStep = pkg.scripts.verify.indexOf('bun run build');
    const unitTestStep = pkg.scripts.verify.indexOf('bun run test:unit');

    expect(buildStep).toBeGreaterThanOrEqual(0);
    expect(unitTestStep).toBeGreaterThanOrEqual(0);
    expect(buildStep).toBeLessThan(unitTestStep);
  });

  test('CI builds generated artifacts before artifact-dependent unit tests', () => {
    const workflow = readFileSync(join(root, '.github/workflows/ci.yml'), 'utf8');
    const buildStep = workflow.indexOf('- run: bun run build');
    const unitTestStep = workflow.indexOf('run: bun run test:unit');

    expect(buildStep).toBeGreaterThanOrEqual(0);
    expect(unitTestStep).toBeGreaterThanOrEqual(0);
    expect(buildStep).toBeLessThan(unitTestStep);
  });

  test('CI typechecks the isolated Remotion project with its own dependencies', () => {
    const websiteTsconfig = readFileSync(join(root, 'website/tsconfig.json'), 'utf8');
    const workflow = readFileSync(join(root, '.github/workflows/ci.yml'), 'utf8');
    const remotionPkg = JSON.parse(readFileSync(join(root, 'website/remotion-bvm/package.json'), 'utf8'));

    expect(websiteTsconfig).toContain('"exclude": ["remotion-bvm"]');
    expect(workflow).toContain('working-directory: website/remotion-bvm');
    expect(workflow).toContain('run: npm ci');
    expect(workflow).toContain('run: npm exec tsc -- --noEmit -p tsconfig.json');
    expect(workflow).not.toContain('npm ci --prefix website/remotion-bvm');
    expect(remotionPkg.devDependencies['@types/node']).toBeDefined();
  });

  test('CI separates POSIX shell unit tests from native Windows checks', () => {
    const workflow = readFileSync(join(root, '.github/workflows/ci.yml'), 'utf8');

    expect(workflow).toContain("if: runner.os != 'Windows'");
    expect(workflow).toContain("if: runner.os == 'Windows'");
    expect(workflow).toContain('test/windows_shim_fixer.test.ts');
    expect(workflow).toContain('Native Windows E2E tests');
    expect(workflow).toContain('test/e2e/install-ps1.test.ts');
  });
});
