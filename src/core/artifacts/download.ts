import { rm } from 'node:fs/promises';

import { fetchArtifact } from '../../api';
import { verifyFileIntegrity } from '../../utils/integrity';

export type DownloadProgress = (loaded: number, total: number) => void;

async function streamToFile(url: string, destination: string, progress?: DownloadProgress) {
  const response = await fetchArtifact(url);
  const reader = response.body?.getReader();
  if (!reader) throw new Error('Missing download response body.');
  const total = Number(response.headers.get('Content-Length')) || 0;
  const writer = Bun.file(destination).writer();
  let loaded = 0;
  try {
    progress?.(0, total);
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      writer.write(value);
      loaded += value.length;
      progress?.(loaded, total);
    }
  } finally {
    await writer.end();
  }
}

/** Every attempt uses the same digest, even when switching registries. */
export async function downloadVerified(
  urls: string[],
  destination: string,
  integrity: string,
  progress?: DownloadProgress,
): Promise<void> {
  if (!urls.length) throw new Error('No download source available.');
  const failures: string[] = [];
  for (const url of urls) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        await streamToFile(url, destination, progress);
        await verifyFileIntegrity(destination, integrity);
        return;
      } catch (error) {
        failures.push(error instanceof Error ? error.message : String(error));
        await rm(destination, { force: true });
        if (attempt === 0) await Bun.sleep(250);
      }
    }
  }
  throw new Error(`Download failed: ${failures.join('; ')}`);
}
