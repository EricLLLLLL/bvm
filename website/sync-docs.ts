import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { SITE_URL } from './docs/.vitepress/site';

const root = join(import.meta.dir, '..');
const docsRoot = join(import.meta.dir, 'docs');

type DocSyncTarget = {
  source: string;
  destination: string;
  title: string;
  description: string;
};

export const DOC_SYNC_TARGETS: readonly DocSyncTarget[] = [
  {
    source: 'README.md',
    destination: 'guide/getting-started.md',
    title: 'Install BVM on Windows, macOS or Linux',
    description: 'Choose the PowerShell, Bash or npm installer, check your first Bun version and learn the BVM commands for managing multiple projects and global packages.',
  },
  {
    source: 'README.zh-CN.md',
    destination: 'zh/guide/getting-started.md',
    title: 'BVM 安装指南（Windows、macOS 和 Linux）',
    description: '在 Windows、macOS 或 Linux 上通过 PowerShell、Bash 或 npm 安装 BVM。查看常用命令，测试国内镜像，用 .bvmrc 固定项目版本，排查全局工具冲突。',
  },
  {
    source: 'my-skills/bvm-architect/references/architecture.md',
    destination: 'guide/architecture.md',
    title: 'BVM architecture and Bun runtime isolation',
    description: 'Trace a Bun command through BVM shell shims, runtime directories and registry selection. Explore how the CLI is installed, tested, upgraded and released.',
  },
] as const;

export function rewriteForDocs(content: string, destination: string): string {
  let rewritten = content.replaceAll(`](${SITE_URL}/`, '](/');

  if (destination === 'guide/getting-started.md') {
    rewritten = rewritten
      .replaceAll('./README.zh-CN.md', '/zh/guide/getting-started')
      .replaceAll('./install.md', '/for-ai-clients');
  }

  if (destination === 'zh/guide/getting-started.md') {
    rewritten = rewritten
      .replaceAll('./README.md', '/guide/getting-started')
      .replaceAll('./install.md', '/zh/for-ai-clients');
  }

  return rewritten.replace(/[ \t]+$/gm, '');
}

function frontmatter(target: DocSyncTarget): string {
  return `---\ntitle: ${target.title}\ndescription: ${target.description}\n---\n\n`;
}

async function syncWithFrontmatter(target: DocSyncTarget): Promise<void> {
  const sourcePath = join(root, target.source);
  const destinationPath = join(docsRoot, target.destination);
  const content = await readFile(sourcePath, 'utf-8');

  await mkdir(dirname(destinationPath), { recursive: true });
  await writeFile(destinationPath, frontmatter(target) + rewriteForDocs(content, target.destination));
  console.log(`✅ Synced ${target.source} to website/docs/${target.destination}`);
}

export async function syncDocs(): Promise<void> {
  try {
    for (const target of DOC_SYNC_TARGETS) {
      await syncWithFrontmatter(target);
    }
  } catch (err: any) {
    console.error('❌ Sync failed:', err.message);
    process.exit(1);
  }
}

if (import.meta.main) {
  await syncDocs();
}
