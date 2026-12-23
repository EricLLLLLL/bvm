import { describe, expect, test } from 'bun:test';

import { search } from '../docs/.vitepress/search';

const { tokenize } = search.options.miniSearch.options;

describe('local documentation search', () => {
  test('finds Chinese words inside sentences and next to commands', () => {
    expect(tokenize('安装BVM并切换版本')).toEqual(expect.arrayContaining(['安装', 'BVM', '切换', '版本']));
    expect(tokenize('版本切换')).toEqual(['版本', '切换']);
  });

  test('keeps package names, version numbers and shell variables searchable', () => {
    expect(tokenize('bvm-core: bvm use 1.5.0 / BVM_DIR')).toEqual(['bvm-core', 'bvm', 'use', '1.5.0', 'BVM_DIR']);
    expect(tokenize('项目的.bvmrc')).toContain('bvmrc');
    expect(tokenize('.bvmrc')).toEqual(tokenize('bvmrc'));
  });

  test('ignores empty inputs and punctuation', () => {
    expect(tokenize('')).toEqual([]);
    expect(tokenize('   . /？—')).toEqual([]);
  });
});
