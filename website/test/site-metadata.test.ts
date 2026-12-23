import { describe, expect, test } from 'bun:test';

import { buildPageStructuredData, pageAlternates, pageUrl, SITE_URL } from '../docs/.vitepress/site';

const baseInput = {
  canonicalUrl: 'https://bvm-core.nexsail.top/about',
  relativePath: 'about.md',
  title: 'About BVM',
  description: 'Official BVM entity page.',
};

describe('canonical and localized links', () => {
  test('matches VitePress clean URLs and only strips whole index filenames', () => {
    expect(pageUrl('index.md')).toBe(`${SITE_URL}/`);
    expect(pageUrl('zh/index.md')).toBe(`${SITE_URL}/zh/`);
    expect(pageUrl('guide/getting-started.md')).toBe(`${SITE_URL}/guide/getting-started`);
    expect(pageUrl('guide/reindex.md')).toBe(`${SITE_URL}/guide/reindex`);
  });

  test('both translations link to themselves, each other and the English fallback', () => {
    const pages = ['bun-version-manager.md', 'zh/bun-version-manager.md'];
    for (const path of pages) {
      expect(pageAlternates(path, pages)).toEqual([
        { hreflang: 'en-US', href: `${SITE_URL}/bun-version-manager` },
        { hreflang: 'zh-CN', href: `${SITE_URL}/zh/bun-version-manager` },
        { hreflang: 'x-default', href: `${SITE_URL}/bun-version-manager` },
      ]);
    }
  });

  test('omits missing translations in both languages', () => {
    const pages = ['bvm-core.md', 'zh/guide/architecture.md'];
    for (const path of pages) expect(pageAlternates(path, pages)).toEqual([]);
  });
});

describe('page structured data', () => {
  test('both home pages describe the same software in the correct language', () => {
    for (const [relativePath, inLanguage] of [['index.md', 'en-US'], ['zh/index.md', 'zh-CN']] as const) {
      const data = buildPageStructuredData({ ...baseInput, relativePath, canonicalUrl: pageUrl(relativePath) });
      expect(data.some(entry => entry['@type'] === 'BreadcrumbList')).toBe(false);
      expect(data).toContainEqual(expect.objectContaining({
        '@type': 'WebPage',
        inLanguage,
        mainEntity: { '@id': `${SITE_URL}/#software` },
      }));
    }
  });

  test('connects each document to the right localized home without inventing directory pages', () => {
    for (const prefix of ['', 'zh/']) {
      const relativePath = prefix + 'from/npm.md';
      const canonicalUrl = pageUrl(relativePath);
      const data = buildPageStructuredData({ ...baseInput, relativePath, canonicalUrl, title: 'npm' });
      const id = canonicalUrl + '#breadcrumb';
      expect(data).toContainEqual(expect.objectContaining({
        '@type': 'WebPage', breadcrumb: { '@id': id },
      }));
      expect(data).toContainEqual(expect.objectContaining({
        '@id': id,
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'BVM', item: SITE_URL + '/' + prefix },
          { '@type': 'ListItem', position: 2, name: 'npm', item: canonicalUrl },
        ],
      }));
    }
  });

  test('emits WebPage for every canonical HTML page', () => {
    const data = buildPageStructuredData(baseInput);

    expect(data).toContainEqual(expect.objectContaining({
      '@type': 'WebPage',
      '@id': 'https://bvm-core.nexsail.top/about#webpage',
      url: 'https://bvm-core.nexsail.top/about',
    }));
  });

  test('emits TechArticle for documentation pages with a valid modified date', () => {
    const data = buildPageStructuredData({
      ...baseInput,
      canonicalUrl: 'https://bvm-core.nexsail.top/guide/getting-started',
      relativePath: 'guide/getting-started.md',
      lastUpdated: Date.parse('2026-07-15T08:30:00Z'),
    });

    expect(data).toContainEqual(expect.objectContaining({
      '@type': 'TechArticle',
      dateModified: '2026-07-15T08:30:00.000Z',
      mainEntityOfPage: { '@id': 'https://bvm-core.nexsail.top/guide/getting-started#webpage' },
    }));
  });

  test('omits invalid modified dates', () => {
    const data = buildPageStructuredData({ ...baseInput, lastUpdated: Number.NaN });

    expect(data.some((entry) => 'dateModified' in entry)).toBe(false);
  });

  test('emits FAQPage only when visible FAQ data is supplied', () => {
    const withoutFaq = buildPageStructuredData(baseInput);
    const withFaq = buildPageStructuredData({
      ...baseInput,
      faqs: [{ question: 'Is BVM official Bun?', answer: 'No. BVM is an independent open-source project.' }],
    });

    expect(withoutFaq.some((entry) => entry['@type'] === 'FAQPage')).toBe(false);
    expect(withFaq).toContainEqual(expect.objectContaining({
      '@type': 'FAQPage',
      mainEntity: [expect.objectContaining({
        '@type': 'Question',
        name: 'Is BVM official Bun?',
      })],
    }));
  });
});
