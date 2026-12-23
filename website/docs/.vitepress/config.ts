import { defineConfig } from 'vitepress';

import { search } from './search';
import {
  buildPageStructuredData,
  PAGE_LANGS,
  pageAlternates,
  pageUrl,
  SEARCH_VERIFICATION,
  SITE_LINKS,
  SITE_URL,
  type PageFaq,
} from './site';

const UMAMI_SRC = process.env.BVM_UMAMI_SRC?.trim();
const UMAMI_WEBSITE_ID = process.env.BVM_UMAMI_WEBSITE_ID?.trim();
const GOOGLE_SITE_VERIFICATION = process.env.BVM_GOOGLE_SITE_VERIFICATION?.trim() || SEARCH_VERIFICATION.googleDefault;
const BING_SITE_VERIFICATION = process.env.BVM_BING_SITE_VERIFICATION?.trim();
const BAIDU_SITE_VERIFICATION = process.env.BVM_BAIDU_SITE_VERIFICATION?.trim() || SEARCH_VERIFICATION.baiduDefault;

const head: NonNullable<ReturnType<typeof defineConfig>['head']> = [
  ['meta', { name: 'viewport', content: 'width=device-width,initial-scale=1' }],
  ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
  ['link', { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32.png' }],
  ['link', { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16.png' }],
  ['link', { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' }],
  ['link', { rel: 'manifest', href: '/site.webmanifest' }],
  ['meta', { property: 'og:site_name', content: 'BVM' }],
  ['meta', { property: 'og:type', content: 'website' }],
  ['meta', { property: 'og:image', content: SITE_LINKS.ogImage }],
  ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
  ['meta', { name: 'twitter:image', content: SITE_LINKS.ogImage }],
  [
    'script',
    { type: 'application/ld+json' },
    JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          '@id': `${SITE_URL}/#website`,
          name: 'BVM',
          alternateName: ['Bun Version Manager', 'BVM (Bun Version Manager)', 'bvm-core'],
          url: `${SITE_URL}/`,
          inLanguage: Object.values(PAGE_LANGS),
          description: 'Official website for BVM, the independent Bun Version Manager published on npm as bvm-core.',
          about: { '@id': `${SITE_URL}/#software` },
        },
        {
          '@type': 'SoftwareApplication',
          '@id': `${SITE_URL}/#software`,
          name: 'BVM',
          alternateName: ['Bun Version Manager', 'bvm-core'],
          applicationCategory: 'DeveloperApplication',
          operatingSystem: ['Windows', 'macOS', 'Linux'],
          url: `${SITE_URL}/`,
          isAccessibleForFree: true,
          license: SITE_LINKS.githubLicense,
          installUrl: `${SITE_URL}/#install-bvm`,
          downloadUrl: SITE_LINKS.npm,
          softwareHelp: `${SITE_URL}/guide/troubleshooting`,
          description: 'BVM installs, switches, and isolates Bun versions across Windows, macOS, and Linux.',
          author: {
            '@type': 'Person',
            name: 'EricLLLLLL',
            url: 'https://github.com/EricLLLLLL',
          },
          sameAs: [SITE_LINKS.githubRepo, SITE_LINKS.npm, 'https://libraries.io/npm/bvm-core'],
        },
        {
          '@type': 'SoftwareSourceCode',
          '@id': `${SITE_URL}/#source`,
          name: 'EricLLLLLL/bvm',
          codeRepository: SITE_LINKS.githubRepo,
          programmingLanguage: 'TypeScript',
          runtimePlatform: ['Bun', 'Node.js'],
          license: SITE_LINKS.githubLicense,
          targetProduct: {
            '@id': `${SITE_URL}/#software`,
          },
        },
      ],
    }),
  ],
];

if (GOOGLE_SITE_VERIFICATION) {
  head.push(['meta', { name: 'google-site-verification', content: GOOGLE_SITE_VERIFICATION }]);
}

if (BING_SITE_VERIFICATION) {
  head.push(['meta', { name: 'msvalidate.01', content: BING_SITE_VERIFICATION }]);
}

if (process.env.NODE_ENV === 'production' && UMAMI_SRC && UMAMI_WEBSITE_ID) {
  head.push(['script', { async: '', src: UMAMI_SRC, 'data-website-id': UMAMI_WEBSITE_ID }]);
}

export default defineConfig({
  head,
  themeConfig: { search },
  cleanUrls: true,
  lastUpdated: true,
  sitemap: { hostname: SITE_URL },
  srcExclude: ['public/**/*.md'],
  ignoreDeadLinks: [/\.\/install/],

  transformPageData(pageData, { siteConfig }) {
    const canonicalUrl = pageUrl(pageData.relativePath);
    pageData.frontmatter.head ??= [];
    if (pageData.relativePath === 'index.md') {
      pageData.frontmatter.head.push(['meta', { name: 'baidu-site-verification', content: BAIDU_SITE_VERIFICATION }]);
    }
    pageData.frontmatter.head.push(['link', { rel: 'canonical', href: canonicalUrl }]);
    const locale = pageData.relativePath.startsWith('zh/') ? PAGE_LANGS.zh : PAGE_LANGS.root;
    pageData.frontmatter.head.push(['meta', { property: 'og:locale', content: locale.replace('-', '_') }]);
    for (const alternate of pageAlternates(pageData.relativePath, siteConfig.pages)) {
      pageData.frontmatter.head.push(['link', { rel: 'alternate', ...alternate }]);
      if (alternate.hreflang !== locale && alternate.hreflang !== 'x-default') {
        pageData.frontmatter.head.push(['meta', {
          property: 'og:locale:alternate', content: alternate.hreflang.replace('-', '_'),
        }]);
      }
    }

    // Per-page og:description from frontmatter description
    const desc = pageData.frontmatter.description || pageData.description;
    if (desc) {
      pageData.frontmatter.head.push(
        ['meta', { property: 'og:description', content: desc }],
        ['meta', { name: 'twitter:description', content: desc }],
      );
    }

    const title = pageData.frontmatter.title || pageData.title;
    if (title) {
      if (/\bBVM\b/.test(title)) pageData.titleTemplate ??= false;
      const displayTitle = pageData.titleTemplate === false ? title : `${title} | BVM`;
      pageData.frontmatter.head.push(
        ['meta', { property: 'og:title', content: displayTitle }],
        ['meta', { name: 'twitter:title', content: displayTitle }],
      );
    }

    // Per-page og:url
    pageData.frontmatter.head.push(
      ['meta', { property: 'og:url', content: canonicalUrl }],
    );

    const faqs = pageData.frontmatter.faqs as PageFaq[] | undefined;
    const structuredData = buildPageStructuredData({
      canonicalUrl,
      relativePath: pageData.relativePath,
      title: title || 'BVM',
      description: desc || 'Official BVM documentation.',
      lastUpdated: pageData.lastUpdated,
      faqs,
    });
    pageData.frontmatter.head.push([
      'script',
      { type: 'application/ld+json' },
      JSON.stringify(structuredData),
    ]);
  },

  locales: {
    root: {
      label: 'English',
      lang: PAGE_LANGS.root,
      title: 'BVM',
      description: 'Bun Version Manager',
      themeConfig: {
        logo: '/logo.svg',
        siteTitle: 'BVM',
        nav: [
          { text: 'Guide', link: '/guide/getting-started' },
          { text: 'Switch versions', link: '/bun-version-manager' },
          {
            text: 'Resources',
            items: [
              { text: 'Troubleshooting', link: '/guide/troubleshooting' },
              { text: 'Verify npm setup', link: '/from/npm' },
              { text: 'For AI clients', link: '/for-ai-clients' },
              { text: 'About BVM', link: '/about' },
            ],
          },
        ],
        sidebar: [
          {
            text: 'Guide',
            items: [
              { text: 'Getting Started', link: '/guide/getting-started' },
              { text: 'Bun download mirrors', link: '/guide/bun-mirrors' },
              { text: 'Switch Bun versions', link: '/bun-version-manager' },
              { text: 'What is bvm-core?', link: '/bvm-core' },
              { text: 'Verify npm setup', link: '/from/npm' },
              { text: 'BVM, BunVM, and Bum', link: '/compare-bun-version-managers' },
              { text: 'About', link: '/about' },
              { text: 'For AI Clients', link: '/for-ai-clients' },
              { text: 'Troubleshooting', link: '/guide/troubleshooting' },
              { text: 'Architecture', link: '/guide/architecture' },
            ],
          },
        ],
        socialLinks: [{ icon: 'github', link: SITE_LINKS.githubRepo }],
        footer: {
          message: 'Released under the MIT License.',
          copyright: 'Copyright © 2024-present EricLLLLLL',
        },
      },
    },
    zh: {
      label: '简体中文',
      lang: PAGE_LANGS.zh,
      title: 'BVM',
      description: 'Bun 版本管理器',
      themeConfig: {
        logo: '/logo.svg',
        siteTitle: 'BVM',
        nav: [
          { text: '指南', link: '/zh/guide/getting-started' },
          { text: '版本切换', link: '/zh/bun-version-manager' },
          {
            text: '更多文档',
            items: [
              { text: '常见问题排查', link: '/zh/guide/troubleshooting' },
              { text: '检查 npm 安装', link: '/zh/from/npm' },
              { text: 'AI 接入', link: '/zh/for-ai-clients' },
              { text: '架构', link: '/zh/guide/architecture' },
              { text: '关于 BVM', link: '/zh/about' },
            ],
          },
        ],
        sidebar: [
          {
            text: '指南',
            items: [
              { text: '快速开始', link: '/zh/guide/getting-started' },
              { text: 'Bun 国内镜像与下载', link: '/zh/guide/bun-mirrors' },
              { text: '切换 Bun 版本', link: '/zh/bun-version-manager' },
              { text: '什么是 bvm-core？', link: '/zh/bvm-core' },
              { text: '检查 npm 安装', link: '/zh/from/npm' },
              { text: 'BVM、BunVM 和 Bum', link: '/zh/compare-bun-version-managers' },
              { text: '关于', link: '/zh/about' },
              { text: 'AI 客户端接入', link: '/zh/for-ai-clients' },
              { text: '排障', link: '/zh/guide/troubleshooting' },
              { text: '架构', link: '/zh/guide/architecture' },
            ],
          },
        ],
        socialLinks: [{ icon: 'github', link: SITE_LINKS.githubRepo }],
        footer: {
          message: '基于 MIT License 发布。',
          copyright: 'Copyright © 2024-present EricLLLLLL',
        },
      },
    },
  },
});
