import { join } from 'node:path';
import { describe, it, expect, mock, afterEach } from 'bun:test';
import { generateBunfig } from '../src/commands/install';

describe("Bunfig Generation", () => {
    const originalWrite = Bun.write;

    afterEach(() => {
        Bun.write = originalWrite;
    });

    it('writes the staged file with final runtime paths', async () => {
        const mockWrite = mock(() => Promise.resolve(0));
        Bun.write = mockWrite;
        const runtime = join('runtime', 'v1.5.0');
        const staging = `${runtime}.installing-123-456`;
        await generateBunfig(runtime, { outputDir: staging, registryUrl: 'https://registry.npmjs.org' });

        const [file, content] = mockWrite.mock.calls[0];
        expect(file).toBe(join(staging, 'bunfig.toml'));
        const { install } = Bun.TOML.parse(content);
        expect(install.globalDir).toBe(runtime);
        expect(install.globalBinDir).toBe(join(runtime, 'bin'));
        expect(install.cache.dir).toBe(join(runtime, 'install', 'cache'));
    });

    it("should escape backslashes on Windows", async () => {
        const mockWrite = mock(() => Promise.resolve(0));
        Bun.write = mockWrite;

        const testPath = "C:\\Users\\User\\.bvm\\versions\\v1.0.0";
        await generateBunfig(testPath, { platform: "win32", registryUrl: "https://registry.npmmirror.com" });

        const callArgs = mockWrite.mock.calls[0];
        const content = callArgs[1] as string;

        // Expect double backslashes in the output content
        expect(content).toContain('globalDir = "C:\\\\Users\\\\User\\\\.bvm\\\\versions\\\\v1.0.0"');
        expect(content).toContain('globalBinDir = "C:\\\\Users\\\\User\\\\.bvm\\\\versions\\\\v1.0.0\\\\bin"');
    });

    it("should include the fastest registry in bunfig.toml", async () => {
        const mockWrite = mock(() => Promise.resolve(0));
        Bun.write = mockWrite;

        const testPath = "C:\\Users\\User\\.bvm\\versions\\v1.0.0";
        await generateBunfig(testPath, { platform: "win32", registryUrl: "https://registry.npmmirror.com" });

        const content = mockWrite.mock.calls[0][1] as string;
        
        // This is the new requirement
        expect(content).toContain('[install.registry]');
        expect(content).toContain('url = "https://registry.npmmirror.com"');
    });
});
