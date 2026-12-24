import { selectRegistries } from './registry-selector';

export { fetchWithTimeout } from './http';

export async function getFastestRegistry(options: { cacheFile?: string } = {}): Promise<string> {
  const { candidates } = await selectRegistries(options);
  return candidates[0].url;
}
