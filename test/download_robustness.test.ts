import { createHash } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import { downloadVerified } from '../src/core/artifacts/download';

describe('verified downloads', () => {
  const integrity = 'sha512-' + createHash('sha512').update('hello').digest('base64');
  const originalFetch = global.fetch;
  let home: string;
  let file: string;

  beforeEach(async () => {
    home = await mkdtemp(join(tmpdir(), 'bvm-download-'));
    file = join(home, 'download.tmp');
  });

  afterEach(async () => {
    global.fetch = originalFetch;
    await rm(home, { recursive: true, force: true });
  });

  test('retries the first source once and checks the same digest on the fallback', async () => {
    const attempts: string[] = [];
    const [first, second] = ['https://a.example/file.tgz', 'https://b.example/file.tgz'];
    global.fetch = mock(async url => {
      attempts.push(String(url));
      return new Response(url === first ? 'incorrect' : 'hello');
    }) as typeof fetch;
    await downloadVerified([first, second], file, integrity);
    expect(attempts).toEqual([first, first, second]);
    expect(await Bun.file(file).text()).toBe('hello');
  });

  test('retries a failed request and reports streaming progress', async () => {
    let count = 0;
    global.fetch = mock(async () => ++count === 1
      ? new Response(null, { status: 500 })
      : new Response('hello', { headers: { 'Content-Length': '5' } })) as typeof fetch;
    const progress = mock(() => {});
    await downloadVerified(['https://a.example'], file, integrity, progress);
    expect(count).toBe(2);
    expect(progress).toHaveBeenCalledWith(5, 5);
    expect(await Bun.file(file).text()).toBe('hello');
  });

  test('removes the partial file on stream failure', async () => {
    global.fetch = mock(async () => new Response(new ReadableStream({
      start(controller) { controller.error(new Error('Stream error')); },
    }))) as typeof fetch;
    await expect(downloadVerified(['https://a.example'], file, integrity)).rejects.toThrow('Stream error');
    expect(await Bun.file(file).exists()).toBe(false);
  });

  test('removes downloads with a mismatched digest on every mirror', async () => {
    global.fetch = mock(async () => new Response('tampered')) as typeof fetch;
    await expect(downloadVerified(['https://a.example', 'https://b.example'], file, integrity))
      .rejects.toThrow('Integrity check failed');
    expect(global.fetch).toHaveBeenCalledTimes(4);
    expect(await Bun.file(file).exists()).toBe(false);
  });
});
