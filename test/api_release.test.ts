import { afterEach, describe, expect, test, vi } from 'bun:test';

import { fetchLatestBvmReleaseInfo } from '../src/api';
import * as selector from '../src/utils/registry-selector';

const originalFetch = global.fetch;
const integrity = 'sha512-' + Buffer.alloc(64, 1).toString('base64');

afterEach(() => {
  global.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe('BVM release metadata', () => {
  test('skips malformed digests and preserves the selected version and digest across mirrors', async () => {
    vi.spyOn(selector, 'selectRegistries').mockResolvedValue({
      mode: 'automatic', candidates: selector.REGISTRY_CANDIDATES, health: [], cacheExpiresAt: null,
    });
    global.fetch = vi.fn(async input => {
      const url = String(input);
      if (url.endsWith('dist-tags')) return Response.json({ latest: '1.1.11' });
      return Response.json({ dist: {
        tarball: 'https://mirrors.cloud.tencent.com/npm/bvm-core/-/bvm-core-1.1.11.tgz',
        integrity: url.includes('npmmirror') ? 'sha512-invalid' : integrity,
      } });
    }) as typeof fetch;

    const info = await fetchLatestBvmReleaseInfo();
    expect(info?.version).toBe('1.1.11');
    expect(info?.integrity).toBe(integrity);
    expect(info?.urls).toEqual([
      'https://mirrors.cloud.tencent.com/npm/bvm-core/-/bvm-core-1.1.11.tgz',
      'https://registry.npmmirror.com/bvm-core/-/bvm-core-1.1.11.tgz',
      'https://registry.npmjs.org/bvm-core/-/bvm-core-1.1.11.tgz',
    ]);
  });

  test('returns null when no valid metadata is available', async () => {
    vi.spyOn(selector, 'selectRegistries').mockResolvedValue({
      mode: 'automatic', candidates: selector.REGISTRY_CANDIDATES, health: [], cacheExpiresAt: null,
    });
    global.fetch = vi.fn(async () => new Response(null, { status: 500 })) as typeof fetch;
    expect(await fetchLatestBvmReleaseInfo()).toBeNull();
  });
});
