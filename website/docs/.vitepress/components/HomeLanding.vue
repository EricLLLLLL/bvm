<script setup lang="ts">
import { computed, ref } from 'vue';

import { INSTALL_COMMANDS } from '../site';

const props = defineProps<{
  locale: 'en' | 'zh';
}>();

const copied = ref('');
const { shell: unixCommand, powershell: winCommand, npm: npmCommand } = INSTALL_COMMANDS;

const content = computed(() => {
  if (props.locale === 'zh') {
    return {
      unixOs: 'macOS / Linux（推荐）',
      unixBadge: 'Shell',
      winOs: 'Windows（推荐）',
      winBadge: 'PowerShell',
      npmOs: 'npm（可选）',
      copiedLabel: '已复制',
      copyLabel: '复制',
      compareTitle: '如何选择安装方式',
      compareHeaders: ['方式', '适合谁', '备注'],
      compareRows: [
        ['Shell（macOS/Linux）', '大多数用户', '校验 SHA-512 并自动配置终端'],
        ['PowerShell（Windows）', 'Windows 开发', '与 Shell 安装器使用同一镜像规则'],
        ['npm', '已安装 Node.js', '下载失败时自动切换镜像'],
      ],
      calloutTitle: '镜像连接不稳定？',
      calloutBody: '运行 bvm network test 查看 npmmirror、腾讯云和 npmjs 的实时状态、延迟及当前选择。',
      calloutLink: '查看国内镜像与下载指南 →',
      calloutHref: '/zh/guide/bun-mirrors',
      demoTitle: '安装方式对比（动画）',
    };
  }

  return {
    unixOs: 'macOS / Linux (Recommended)',
    unixBadge: 'Shell',
    winOs: 'Windows (Recommended)',
    winBadge: 'PowerShell',
    npmOs: 'npm (Optional)',
    copiedLabel: 'Copied!',
    copyLabel: 'Copy',
    compareTitle: 'Which installer should I use?',
    compareHeaders: ['Method', 'Best for', 'Notes'],
    compareRows: [
      ['Shell (macOS/Linux)', 'Most users', 'Checks SHA-512 and sets up your shell'],
      ['PowerShell (Windows)', 'Windows dev', 'Uses the same mirrors as the shell installer'],
      ['npm', 'Already using Node', 'Tries another mirror if a download fails'],
    ],
    calloutTitle: 'Unstable registry connectivity?',
    calloutBody: 'Run bvm network test to inspect npmmirror, Tencent Cloud, and npmjs status, latency, and selection.',
    calloutLink: 'Check the Bun mirror guide →',
    calloutHref: '/guide/bun-mirrors',
    demoTitle: 'Install methods (animated)',
  };
});

const copyCommand = (text: string, type: string) => {
  navigator.clipboard.writeText(text);
  copied.value = type;
  setTimeout(() => {
    copied.value = '';
  }, 2000);
};
</script>

<template>
  <div class="home-landing">
    <div class="install-section">
      <div class="command-box recommended surface-card">
        <div class="header">
          <span class="os">{{ content.unixOs }}</span>
          <span class="badge">{{ content.unixBadge }}</span>
        </div>
        <div class="code-block">
          <code>{{ unixCommand }}</code>
          <button @click="copyCommand(unixCommand, 'unix')" :class="{ copied: copied === 'unix' }">
            {{ copied === 'unix' ? content.copiedLabel : content.copyLabel }}
          </button>
        </div>
      </div>

      <div class="command-box recommended surface-card">
        <div class="header">
          <span class="os">{{ content.winOs }}</span>
          <span class="badge">{{ content.winBadge }}</span>
        </div>
        <div class="code-block">
          <code>{{ winCommand }}</code>
          <button @click="copyCommand(winCommand, 'win')" :class="{ copied: copied === 'win' }">
            {{ copied === 'win' ? content.copiedLabel : content.copyLabel }}
          </button>
        </div>
      </div>

      <div class="command-box optional surface-card">
        <div class="header">
          <span class="os">{{ content.npmOs }}</span>
        </div>
        <div class="code-block">
          <code>{{ npmCommand }}</code>
          <button @click="copyCommand(npmCommand, 'npm')" :class="{ copied: copied === 'npm' }">
            {{ copied === 'npm' ? content.copiedLabel : content.copyLabel }}
          </button>
        </div>
      </div>
    </div>

    <slot />

    <div class="compare-section">
      <h2>{{ content.compareTitle }}</h2>
      <table class="compare-table">
        <thead>
          <tr>
            <th v-for="header in content.compareHeaders" :key="header">{{ header }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in content.compareRows" :key="row[0]">
            <td><strong>{{ row[0] }}</strong></td>
            <td>{{ row[1] }}</td>
            <td>{{ row[2] }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="callout-section">
      <div class="callout-card">
        <div class="callout-title">{{ content.calloutTitle }}</div>
        <div class="callout-body">{{ content.calloutBody }}</div>
        <a class="callout-link" :href="content.calloutHref">{{ content.calloutLink }}</a>
      </div>
    </div>

    <div class="demo-section">
      <h2>{{ content.demoTitle }}</h2>
      <video class="demo-video" controls playsinline preload="none" poster="/media/bvm-install-methods.png" src="/media/bvm-install-methods.mp4"></video>
    </div>
  </div>
</template>

<style scoped>
.home-landing {
  --ease-out-strong: cubic-bezier(0.23, 1, 0.32, 1);
}

.surface-card {
  transition:
    transform 220ms var(--ease-out-strong),
    box-shadow 220ms var(--ease-out-strong),
    border-color 220ms ease;
  transform-origin: center top;
}

.code-block button,
.callout-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
}

.install-section {
  margin: 1.5rem 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.5rem;
}

.command-box {
  width: 100%;
  max-width: 900px;
  background: var(--vp-c-bg-alt);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  overflow: hidden;
}

.command-box.recommended {
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.06);
}

.command-box.optional {
  opacity: 0.9;
  transform: scale(0.99);
  margin-top: 0.5rem;
}

.header {
  padding: 0.6rem 1rem;
  background: var(--vp-c-bg-soft);
  border-bottom: 1px solid var(--vp-c-divider);
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.badge {
  font-size: 0.75rem;
  color: var(--vp-c-text-2);
}

.code-block {
  padding: 1rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  background: var(--vp-code-block-bg) !important;
}

.code-block code {
  font-family: var(--vp-font-family-mono);
  color: var(--vp-c-brand-1);
  font-size: 0.95rem;
  overflow-wrap: anywhere;
}

.code-block button {
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
  padding: 0.3rem 0.8rem;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.8rem;
  flex-shrink: 0;
}

.code-block button:hover {
  background: var(--vp-c-brand-1);
  color: white;
}

.code-block button.copied {
  background: var(--vp-c-brand-2);
  border-color: var(--vp-c-brand-2);
  color: white;
}

.compare-section {
  margin-top: 3.5rem;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}

.compare-table {
  width: 100%;
  max-width: 900px;
  border-collapse: collapse;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  overflow-x: auto;
  background: var(--vp-c-bg-alt);
}

.compare-table th,
.compare-table td {
  padding: 0.75rem 0.9rem;
  border-bottom: 1px solid var(--vp-c-divider);
  vertical-align: top;
}

.compare-table th {
  text-align: left;
  background: var(--vp-c-bg-soft);
  font-size: 0.9rem;
}

.compare-table td {
  font-size: 0.95rem;
  color: var(--vp-c-text-1);
}

.callout-section {
  margin-top: 2rem;
  display: flex;
  justify-content: center;
}

.callout-card {
  width: 100%;
  max-width: 900px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  border-radius: 12px;
  padding: 1rem 1.1rem;
}

.callout-title {
  font-weight: 700;
  color: var(--vp-c-text-1);
  margin-bottom: 0.35rem;
}

.callout-body {
  color: var(--vp-c-text-2);
  margin-bottom: 0.6rem;
}

.callout-link {
  color: var(--vp-c-brand-1);
  font-weight: 600;
}

.demo-section {
  margin-top: 3.5rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}

.demo-video {
  width: 100%;
  aspect-ratio: 16 / 9;
  max-width: 900px;
  border-radius: 12px;
  border: 1px solid var(--vp-c-divider);
  background: #000;
}

@media (hover: hover) and (pointer: fine) {
  .surface-card:hover {
    transform: translateY(-3px);
  }

  .command-box:hover {
    border-color: color-mix(in srgb, var(--vp-c-brand-1) 32%, var(--vp-c-divider));
    box-shadow: 0 16px 32px rgba(15, 23, 42, 0.09);
  }

  .code-block button:hover,
  .callout-link:hover {
    transform: translateY(-1px);
  }
}

.code-block button:active,
.callout-link:active {
  transform: scale(0.97);
}

@media (prefers-reduced-motion: reduce) {
  .surface-card,
  .code-block button,
  .callout-link {
    transition-duration: 0ms !important;
    transition-delay: 0ms !important;
    transform: none !important;
  }
}
</style>
