export const SITE_URL = 'https://bvm-core.nexsail.top';

export const SITE_LINKS = {
  official: SITE_URL,
  officialZh: `${SITE_URL}/zh/`,
  fromNpm: `${SITE_URL}/from/npm`,
  fromNpmZh: `${SITE_URL}/zh/from/npm`,
  installScript: `${SITE_URL}/install`,
  company: 'https://www.nexsail.top',
  winwin: 'https://winwin.nexsail.top',
  githubRepo: 'https://github.com/EricLLLLLL/bvm',
  githubReadme: 'https://github.com/EricLLLLLL/bvm/blob/main/README.md',
  githubReadmeZh: 'https://github.com/EricLLLLLL/bvm/blob/main/README.zh-CN.md',
  githubStargazers: 'https://github.com/EricLLLLLL/bvm/stargazers',
  githubIssues: 'https://github.com/EricLLLLLL/bvm/issues',
  githubDiscussions: 'https://github.com/EricLLLLLL/bvm/discussions',
  githubReleases: 'https://github.com/EricLLLLLL/bvm/releases',
  githubLicense: 'https://github.com/EricLLLLLL/bvm/blob/main/LICENSE',
  npm: 'https://www.npmjs.com/package/bvm-core',
  ogImage: `${SITE_URL}/og.png`,
  robots: `${SITE_URL}/robots.txt`,
  sitemap: `${SITE_URL}/sitemap.xml`,
} as const;

export const SEARCH_VERIFICATION = {
  googleDefault: 'IMcyUrktAh6wU92AAoSovkOXVHMnnklzBuyjGGyFB6Q',
  baiduDefault: 'codeva-Ein8thFUQ7',
} as const;

export const INSTALL_COMMANDS = {
  shell: `curl -fsSL ${SITE_LINKS.installScript} | bash`,
  powershell: `irm ${SITE_LINKS.installScript} | iex`,
  npm: 'npm install -g bvm-core@latest --foreground-scripts',
} as const;

export const PAGE_LANGS = { root: 'en-US', zh: 'zh-CN' } as const;

export function pageUrl(relativePath: string): string {
  const path = relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '');
  return `${SITE_URL}/${path}`;
}

export function pageAlternates(relativePath: string, pages: readonly string[]) {
  const english = relativePath.replace(/^zh\//, '');
  const chinese = `zh/${english}`;
  if (!pages.includes(english) || !pages.includes(chinese)) return [];

  return [
    { hreflang: PAGE_LANGS.root, href: pageUrl(english) },
    { hreflang: PAGE_LANGS.zh, href: pageUrl(chinese) },
    { hreflang: 'x-default', href: pageUrl(english) },
  ];
}

export type PageFaq = {
  question: string;
  answer: string;
};

export type PageStructuredDataInput = {
  canonicalUrl: string;
  relativePath: string;
  title: string;
  description: string;
  lastUpdated?: number;
  faqs?: PageFaq[];
};

function isTechnicalArticle(relativePath: string): boolean {
  const normalized = relativePath.replace(/^zh\//, '');
  return normalized.startsWith('guide/') || [
    'for-ai-clients.md',
    'from/npm.md',
    'bun-version-manager.md',
    'bvm-core.md',
    'compare-bun-version-managers.md',
  ].includes(normalized);
}

export function buildPageStructuredData(input: PageStructuredDataInput): Record<string, unknown>[] {
  const modifiedDate = Number.isFinite(input.lastUpdated)
    ? new Date(input.lastUpdated as number).toISOString()
    : undefined;
  const webpageId = `${input.canonicalUrl}#webpage`;
  const software = { '@id': `${SITE_URL}/#software` };
  const isChinese = input.relativePath.startsWith('zh/');
  const homeUrl = pageUrl(isChinese ? 'zh/index.md' : 'index.md');
  const isHome = input.canonicalUrl === homeUrl;
  const breadcrumbId = `${input.canonicalUrl}#breadcrumb`;
  const shared = {
    name: input.title,
    description: input.description,
    url: input.canonicalUrl,
    inLanguage: isChinese ? PAGE_LANGS.zh : PAGE_LANGS.root,
    ...(modifiedDate ? { dateModified: modifiedDate } : {}),
  };
  const entries: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      '@id': webpageId,
      ...shared,
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: software,
      ...(isHome ? { mainEntity: software } : { breadcrumb: { '@id': breadcrumbId } }),
    },
  ];

  if (!isHome) {
    entries.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      '@id': breadcrumbId,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'BVM', item: homeUrl },
        { '@type': 'ListItem', position: 2, name: input.title, item: input.canonicalUrl },
      ],
    });
  }

  if (isTechnicalArticle(input.relativePath)) {
    entries.push({
      '@context': 'https://schema.org',
      '@type': 'TechArticle',
      '@id': `${input.canonicalUrl}#article`,
      ...shared,
      mainEntityOfPage: { '@id': webpageId },
      about: software,
      author: {
        '@type': 'Person',
        name: 'EricLLLLLL',
        url: 'https://github.com/EricLLLLLL',
      },
    });
  }

  if (input.faqs?.length) {
    entries.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      '@id': `${input.canonicalUrl}#faq`,
      mainEntity: input.faqs.map(({ question, answer }) => ({
        '@type': 'Question',
        name: question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: answer,
        },
      })),
    });
  }

  return entries;
}
