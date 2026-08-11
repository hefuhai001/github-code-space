import { describe, expect, it } from 'vitest';

import { languageFromPath } from './language';

describe('languageFromPath', () => {
  const cases: Array<[string, string]> = [
    ['src/index.js', 'javascript'],
    ['src/App.jsx', 'javascript'],
    ['src/index.ts', 'typescript'],
    ['src/App.tsx', 'typescript'],
    ['index.html', 'html'],
    ['assets/styles/main.css', 'css'],
    ['package.json', 'json'],
    ['README.md', 'markdown'],
    ['main.py', 'python'],
    ['src/main.c', 'c'],
    ['src/util.hpp', 'cpp'],
    ['.gitignore', 'text'],
    ['data.bin', 'text'],
    ['no-extension', 'text'],
  ];

  it.each(cases)('%s -> %s', (path, expected) => {
    expect(languageFromPath(path)).toBe(expected);
  });
});
