import { afterEach, describe, expect, test, vi } from 'bun:test';

import { checkBunVersionExists, fetchBunDistTags, findBunDownloadUrl } from '../src/api';
import * as selector from '../src/utils/registry-selector';

const validIntegrity = `sha512-${Buffer.alloc(64, 3).toString('base64')}`;

function rankMirrors(...ids: selector.RegistryId[]) {
  vi.spyOn(selector, 'selectRegistries').mockResolvedValue({
    mode: 'automatic',
    candidates: ids.map(id => selector.REGISTRY_CANDIDATES.find(item => item.id === id)!),
    health: [],
    cacheExpiresAt: null,
  });
}

describe('Bun distribution metadata', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    delete process.env.BVM_REGISTRY;
    delete process.env.BVM_DOWNLOAD_MIRROR;
    vi.restoreAllMocks();
  });

  test('checks exact versions across the ordered public mirrors', async () => {
    rankMirrors('npmmirror', 'tencent', 'npmjs');
    const requestedUrls: string[] = [];
    global.fetch = vi.fn((url: string | URL | Request) => {
      requestedUrls.push(String(url));
      return Promise.resolve({ ok: requestedUrls.length === 2 } as Response);
    }) as typeof fetch;

    expect(await checkBunVersionExists('1.3.11')).toBe(true);
    expect(requestedUrls[0]).toContain('registry.npmmirror.com/bun/1.3.11');
    expect(requestedUrls[1]).toContain('mirrors.cloud.tencent.com/npm/bun/1.3.11');
  });

  test('keeps the complete health ranking after the first source fails', async () => {
    rankMirrors('tencent', 'npmjs', 'npmmirror');
    const seen: string[] = [];
    global.fetch = vi.fn(async url => {
      seen.push(new URL(String(url)).hostname);
      return new Response(null, { status: 503 });
    }) as typeof fetch;
    expect(await checkBunVersionExists('1.3.11')).toBe(false);
    expect(seen).toEqual(['mirrors.cloud.tencent.com', 'registry.npmjs.org', 'registry.npmmirror.com']);
  });

  test('falls back across public mirrors for distribution tags', async () => {
    rankMirrors('npmmirror', 'tencent', 'npmjs');
    const requestedUrls: string[] = [];
    global.fetch = vi.fn((url: string | URL | Request) => {
      requestedUrls.push(String(url));
      if (requestedUrls.length === 1) return Promise.resolve({ ok: false, status: 503 } as Response);
      return Promise.resolve({ ok: true, json: async () => ({ latest: '1.3.11' }) } as Response);
    }) as typeof fetch;

    expect(await fetchBunDistTags()).toEqual({ latest: '1.3.11' });
    expect(requestedUrls[1]).toContain('mirrors.cloud.tencent.com/npm');
  });

  test('does not fall back from an explicit registry', async () => {
    process.env.BVM_REGISTRY = 'https://private.example/';
    const requestedUrls: string[] = [];
    global.fetch = vi.fn((url: string | URL | Request) => {
      requestedUrls.push(String(url));
      return Promise.resolve({ ok: false, status: 503 } as Response);
    }) as typeof fetch;

    expect(await checkBunVersionExists('1.3.11')).toBe(false);
    expect(requestedUrls).toEqual(['https://private.example/bun/1.3.11']);
  });

  test('keeps a pinned mirror when metadata advertises a public tarball', async () => {
    process.env.BVM_REGISTRY = 'https://private.example/npm/';
    global.fetch = vi.fn(async () => Response.json({
      dist: { tarball: 'https://registry.npmjs.org/bun.tgz', integrity: validIntegrity },
    })) as typeof fetch;
    const info = await findBunDownloadUrl('1.3.11', { platform: 'linux', arch: 'arm64' });
    expect(info?.urls).toEqual(['https://private.example/npm/@oven/bun-linux-aarch64/-/bun-linux-aarch64-1.3.11.tgz']);
    expect(info?.url).toBe(info?.urls[0]);
  });

  test('uses registry metadata tarball and SHA-512 integrity', async () => {
    rankMirrors('npmjs', 'npmmirror', 'tencent');
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        dist: {
          tarball: 'https://registry.npmjs.org/@oven/bun-test/-/bun-test-1.3.11.tgz',
          integrity: validIntegrity,
        },
      }),
    }) as typeof fetch;

    const result = await findBunDownloadUrl('1.3.11');

    expect(result?.url).toContain('bun-test-1.3.11.tgz');
    expect(result?.urls[0]).toBe(result?.url);
    expect(result?.urls[1]).toContain('registry.npmmirror.com');
    expect(result?.urls[2]).toContain('mirrors.cloud.tencent.com/npm');
    expect(result?.integrity).toBe(validIntegrity);
  });

  test('rejects metadata without integrity', async () => {
    rankMirrors('npmjs', 'npmmirror', 'tencent');
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ dist: { tarball: 'https://example.com/bun.tgz' } }),
    }) as typeof fetch;

    await expect(findBunDownloadUrl('1.3.11')).rejects.toThrow('integrity');
  });

  test('falls back to the next registry when metadata lookup fails', async () => {
    rankMirrors('npmmirror', 'tencent', 'npmjs');
    const requestedUrls: string[] = [];
    global.fetch = vi.fn((url: string | URL | Request) => {
      requestedUrls.push(String(url));
      if (requestedUrls.length === 1) {
        return Promise.resolve({ ok: false, status: 503 } as Response);
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({
          dist: {
            tarball: 'https://mirrors.cloud.tencent.com/npm/@oven/bun-test.tgz',
            integrity: validIntegrity,
          },
        }),
      } as Response);
    }) as typeof fetch;

    const result = await findBunDownloadUrl('1.3.11');

    expect(requestedUrls[0]).toContain('registry.npmmirror.com');
    expect(requestedUrls[1]).toContain('mirrors.cloud.tencent.com/npm');
    expect(result?.integrity).toBe(validIntegrity);
  });

  test('rejects unsupported architectures before requesting an x64 package', async () => {
    global.fetch = vi.fn() as typeof fetch;
    await expect(findBunDownloadUrl('1.5.0', { platform: 'win32', arch: 'ia32' }))
      .rejects.toThrow('Unsupported platform/arch for NPM download: win32-ia32');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test.each([
    ['linux', 'x64', '@oven/bun-linux-x64-baseline'],
    ['win32', 'arm64', '@oven/bun-windows-aarch64'],
  ])('selects the correct %s %s package without AVX2', async (platform, arch, name) => {
    rankMirrors('npmjs', 'npmmirror', 'tencent');
    let requestedUrl = '';
    global.fetch = vi.fn((url: string | URL | Request) => {
      requestedUrl = String(url);
      return Promise.resolve({
        ok: true,
        json: async () => ({
          dist: {
            tarball: 'https://registry.npmjs.org/bun-baseline.tgz',
            integrity: validIntegrity,
          },
        }),
      } as Response);
    }) as typeof fetch;

    await findBunDownloadUrl('1.5.0', { platform, arch, hasAvx2: false });

    expect(requestedUrl).toContain(`${name}/1.5.0`);
  });
});
