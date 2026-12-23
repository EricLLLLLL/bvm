// VitePress serializes this function for the browser. Keep it self-contained.
export function tokenize(text: string): string[] {
  const parts = text.match(/[a-z0-9_]+(?:[.-][a-z0-9_]+)*|\p{Script=Han}+/giu) ?? [];
  if (!/\p{Script=Han}/u.test(text) || !Intl.Segmenter) return parts;

  const words = new Intl.Segmenter('zh-CN', { granularity: 'word' });
  return parts.flatMap((part) => /\p{Script=Han}/u.test(part)
    ? Array.from(words.segment(part), ({ segment }) => segment)
    : [part]);
}

export const search = {
  provider: 'local',
  options: {
    miniSearch: {
      options: { tokenize },
      searchOptions: { combineWith: 'AND', fuzzy: false },
    },
    locales: {
      zh: {
        translations: {
          button: { buttonText: '搜索', buttonAriaLabel: '搜索 BVM 文档' },
          modal: {
            displayDetails: '显示详细内容',
            resetButtonTitle: '清空搜索',
            backButtonTitle: '返回',
            noResultsText: '没有找到相关文档',
            footer: {
              selectText: '选择',
              selectKeyAriaLabel: '回车',
              navigateText: '切换',
              navigateUpKeyAriaLabel: '向上',
              navigateDownKeyAriaLabel: '向下',
              closeText: '关闭',
              closeKeyAriaLabel: '退出',
            },
          },
        },
      },
    },
  },
} as const;
