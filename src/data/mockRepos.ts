import type { FileNode, FileType, Repository } from '../types/workspace';

/** 内置示例仓库：仓库元信息 + 文件树 + 文件内容 */
export interface MockRepo extends Repository {
  tree: FileNode[];
  /** path -> 文件内容 */
  files: Record<string, string>;
}

const node = (name: string, path: string, type: FileType, children?: FileNode[]): FileNode => ({
  name,
  path,
  type,
  children,
});

/* ------------------------------------------------------------------ */
/* 仓库 1：hello-world（JS 项目）                                      */
/* ------------------------------------------------------------------ */

const helloWorldTree: FileNode[] = [
  node('.gitignore', '.gitignore', 'file'),
  node('README.md', 'README.md', 'file'),
  node('package.json', 'package.json', 'file'),
  node('src', 'src', 'dir', [
    node('index.js', 'src/index.js', 'file'),
    node('utils.js', 'src/utils.js', 'file'),
  ]),
  node('tests', 'tests', 'dir', [
    node('index.test.js', 'tests/index.test.js', 'file'),
  ]),
];

const helloWorldFiles: Record<string, string> = {
  'README.md': `# hello-world

一个用于演示 GitHub Space 在线编辑器的示例 Node.js 项目。

## 功能

- 读取用户输入，打印问候语
- 提供一组字符串工具函数
- 使用 Node 内置 test runner 编写单元测试

## 运行

\`\`\`bash
npm install
npm test
npm start
\`\`\`
`,
  '.gitignore': `node_modules/
dist/
*.log
.DS_Store
`,
  'package.json': `{
  "name": "hello-world",
  "version": "1.0.0",
  "description": "Demo Node.js project for GitHub Space",
  "type": "module",
  "main": "src/index.js",
  "scripts": {
    "start": "node src/index.js",
    "test": "node --test tests/"
  },
  "engines": {
    "node": ">=18"
  }
}
`,
  'src/index.js': `import { greet, toTitleCase } from './utils.js';

/**
 * 程序入口：读取命令行参数并打印问候语。
 */
function main() {
  const name = process.argv[2] ?? 'World';
  console.log(greet(name));

  const sentence = 'the quick brown fox jumps over the lazy dog';
  console.log('Title case:', toTitleCase(sentence));
}

main();
`,
  'src/utils.js': `/** 拼接问候语 */
export function greet(name) {
  return \`Hello, \${name}!\`;
}

/** 将字符串转为标题格式 */
export function toTitleCase(text) {
  return text
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
`,
  'tests/index.test.js': `import { test } from 'node:test';
import assert from 'node:assert/strict';

import { greet, toTitleCase } from '../src/utils.js';

test('greet 拼接问候语', () => {
  assert.equal(greet('GitHub'), 'Hello, GitHub!');
});

test('toTitleCase 将单词首字母大写', () => {
  assert.equal(toTitleCase('hello world'), 'Hello World');
});
`,
};

/* ------------------------------------------------------------------ */
/* 仓库 2：awesome-site（静态站点）                                    */
/* ------------------------------------------------------------------ */

const awesomeSiteTree: FileNode[] = [
  node('README.md', 'README.md', 'file'),
  node('index.html', 'index.html', 'file'),
  node('assets', 'assets', 'dir', [
    node('styles', 'assets/styles', 'dir', [node('main.css', 'assets/styles/main.css', 'file')]),
    node('scripts', 'assets/scripts', 'dir', [
      node('app.js', 'assets/scripts/app.js', 'file'),
      node('api.js', 'assets/scripts/api.js', 'file'),
    ]),
  ]),
];

const awesomeSiteFiles: Record<string, string> = {
  'README.md': `# awesome-site

一个纯前端的静态示例站点，无需构建工具即可打开。

## 目录结构

\`\`\`text
├── index.html          入口页面
├── assets/
│   ├── styles/main.css 全局样式
│   └── scripts/        页面脚本
\`\`\`
`,
  'index.html': `<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Awesome Site</title>
    <link rel="stylesheet" href="assets/styles/main.css" />
  </head>
  <body>
    <main class="container">
      <h1 id="title">Awesome Site</h1>
      <p id="subtitle">加载中...</p>
      <button id="refresh-btn" type="button">刷新数据</button>
    </main>
    <script src="assets/scripts/api.js"></script>
    <script src="assets/scripts/app.js"></script>
  </body>
</html>
`,
  'assets/styles/main.css': `:root {
  --color-bg: #ffffff;
  --color-text: #1f2328;
  --color-accent: #0969da;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: -apple-system, "Segoe UI", sans-serif;
  background: var(--color-bg);
  color: var(--color-text);
}

.container {
  max-width: 640px;
  margin: 4rem auto;
  padding: 0 1rem;
  text-align: center;
}

h1 {
  color: var(--color-accent);
}

button {
  padding: 6px 16px;
  border: 1px solid rgba(27, 31, 36, 0.15);
  border-radius: 6px;
  background: #f6f8fa;
  cursor: pointer;
}

button:hover {
  background: #f3f4f6;
}
`,
  'assets/scripts/api.js': `/** 模拟的远端 API：返回一条随机文案 */
export async function fetchQuote() {
  const quotes = [
    'Talk is cheap. Show me the code.',
    'Simplicity is the ultimate sophistication.',
    'Stay hungry, stay foolish.',
  ];
  await new Promise((resolve) => setTimeout(resolve, 400));
  return quotes[Math.floor(Math.random() * quotes.length)];
}
`,
  'assets/scripts/app.js': `import { fetchQuote } from './api.js';

async function loadQuote() {
  const subtitle = document.getElementById('subtitle');
  subtitle.textContent = await fetchQuote();
}

document.getElementById('refresh-btn').addEventListener('click', loadQuote);

loadQuote();
`,
};

/* ------------------------------------------------------------------ */
/* 仓库 3：data-tools（Python）                                        */
/* ------------------------------------------------------------------ */

const dataToolsTree: FileNode[] = [
  node('README.md', 'README.md', 'file'),
  node('requirements.txt', 'requirements.txt', 'file'),
  node('main.py', 'main.py', 'file'),
  node('utils', 'utils', 'dir', [
    node('helpers.py', 'utils/helpers.py', 'file'),
    node('io.py', 'utils/io.py', 'file'),
  ]),
];

const dataToolsFiles: Record<string, string> = {
  'README.md': `# data-tools

一组轻量的数据处理工具函数。

## 用法

\`\`\`bash
pip install -r requirements.txt
python main.py data/sample.csv
\`\`\`
`,
  'requirements.txt': `# 基础依赖
pandas>=2.0
numpy>=1.24
`,
  'main.py': `"""数据工具入口：读取 CSV 并输出统计信息。"""
import sys

from utils.helpers import summarize
from utils.io import read_csv


def main(path: str) -> None:
    df = read_csv(path)
    print(summarize(df))


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("用法: python main.py <csv路径>")
    main(sys.argv[1])
`,
  'utils/helpers.py': `"""与数据形态无关的通用统计函数。"""
from typing import Dict

import pandas as pd


def summarize(df: pd.DataFrame) -> Dict[str, object]:
    """返回 DataFrame 的行列数与数值列均值。"""
    numeric = df.select_dtypes(include="number")
    return {
        "rows": len(df),
        "columns": len(df.columns),
        "mean_by_column": numeric.mean().to_dict(),
    }
`,
  'utils/io.py': `"""文件读写相关工具。"""
import pandas as pd


def read_csv(path: str) -> pd.DataFrame:
    """读取 CSV 文件，自动推断列类型。"""
    return pd.read_csv(path, encoding="utf-8")
`,
};

/* ------------------------------------------------------------------ */
/* 仓库 4：ts-playground（TypeScript）                                 */
/* ------------------------------------------------------------------ */

const tsPlaygroundTree: FileNode[] = [
  node('.gitignore', '.gitignore', 'file'),
  node('README.md', 'README.md', 'file'),
  node('package.json', 'package.json', 'file'),
  node('tsconfig.json', 'tsconfig.json', 'file'),
  node('src', 'src', 'dir', [
    node('index.ts', 'src/index.ts', 'file'),
    node('types.ts', 'src/types.ts', 'file'),
  ]),
];

const tsPlaygroundFiles: Record<string, string> = {
  'README.md': `# ts-playground

TypeScript 示例项目，演示类型系统与泛型。

\`\`\`bash
npm install
npm run build
\`\`\`
`,
  '.gitignore': `node_modules/
dist/
`,
  'package.json': `{
  "name": "ts-playground",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "build": "tsc"
  },
  "devDependencies": {
    "typescript": "^5.5.0"
  }
}
`,
  'tsconfig.json': `{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "outDir": "dist"
  },
  "include": ["src"]
}
`,
  'src/types.ts': `/** 用户资料 */
export interface User {
  id: number;
  login: string;
  name: string;
  starred: string[];
}

/** 泛型工具：将对象数组按键分组 */
export function groupBy<T, K extends keyof T>(items: T[], key: K): Map<T[K], T[]> {
  const map = new Map<T[K], T[]>();
  for (const item of items) {
    const k = item[key];
    const list = map.get(k) ?? [];
    list.push(item);
    map.set(k, list);
  }
  return map;
}
`,
  'src/index.ts': `import { groupBy, type User } from './types.js';

const users: User[] = [
  { id: 1, login: 'octocat', name: 'Octo Cat', starred: ['react', 'vite'] },
  { id: 2, login: 'hubot', name: 'Hub Bot', starred: ['typescript'] },
];

for (const [language, list] of groupBy(users, 'login')) {
  console.log(language, list.map((u) => u.name).join(', '));
}
`,
};

/* ------------------------------------------------------------------ */

export const mockRepos: MockRepo[] = [
  {
    id: 'hello-world',
    owner: 'octocat',
    name: 'hello-world',
    description: '示例 Node.js 项目，用于演示在线编辑器的文件浏览与保存功能。',
    language: 'JavaScript',
    stars: 128,
    forks: 34,
    defaultBranch: 'main',
    updatedAt: '2026-07-30T08:00:00Z',
    tree: helloWorldTree,
    files: helloWorldFiles,
  },
  {
    id: 'awesome-site',
    owner: 'hubot',
    name: 'awesome-site',
    description: '纯前端静态示例站点，展示 HTML / CSS / JavaScript 三种语言的语法高亮。',
    language: 'HTML',
    stars: 56,
    forks: 9,
    defaultBranch: 'main',
    updatedAt: '2026-08-02T12:30:00Z',
    tree: awesomeSiteTree,
    files: awesomeSiteFiles,
  },
  {
    id: 'data-tools',
    owner: 'octocat',
    name: 'data-tools',
    description: '一组基于 pandas 的轻量数据处理工具函数。',
    language: 'Python',
    stars: 203,
    forks: 61,
    defaultBranch: 'main',
    updatedAt: '2026-08-05T03:20:00Z',
    tree: dataToolsTree,
    files: dataToolsFiles,
  },
  {
    id: 'ts-playground',
    owner: 'github-bot',
    name: 'ts-playground',
    description: 'TypeScript 示例项目，演示泛型与严格类型检查。',
    language: 'TypeScript',
    stars: 87,
    forks: 15,
    defaultBranch: 'main',
    updatedAt: '2026-08-09T18:45:00Z',
    tree: tsPlaygroundTree,
    files: tsPlaygroundFiles,
  },
];

export function findMockRepo(repoId: string): MockRepo {
  const repo = mockRepos.find((r) => r.id === repoId);
  if (!repo) {
    throw new Error(`仓库不存在: ${repoId}`);
  }
  return repo;
}
