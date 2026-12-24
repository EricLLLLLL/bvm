import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export const startMarker = '# >>> bvm initialize >>>';
export const endMarker = '# <<< bvm initialize <<<';

export async function updateProfile(file: string, block: string, newline = '\n'): Promise<boolean> {
  const existing = await readFile(file, 'utf8').catch((error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') throw error;
    return '';
  });
  const managed = new RegExp(startMarker + '[\\s\\S]*?' + endMarker, 'g');
  const userContent = existing.replace(managed, '').trimEnd();
  const prefix = userContent ? userContent + newline + newline : '';
  const next = prefix + block.trim().replace(/\r?\n/g, newline) + newline;
  if (existing === next) return false;
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, next);
  return true;
}
