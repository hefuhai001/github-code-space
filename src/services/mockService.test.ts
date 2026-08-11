import { beforeEach, describe, expect, it } from 'vitest';

import { MockWorkspaceService } from './mockService';
import { mockRepos } from '../data/mockRepos';
import type { FileNode } from '../types/workspace';
import { insertIntoTree } from '../utils/fileTree';

/** 内存版 Storage，便于单测隔离 */
function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key) => map.get(key) ?? null,
    key: (index) => [...map.keys()][index] ?? null,
    removeItem: (key) => void map.delete(key),
    setItem: (key, value) => void map.set(key, String(value)),
  };
}

describe('MockWorkspaceService', () => {
  let storage: Storage;

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('列出所有仓库，且不含内部文件数据', async () => {
    const svc = new MockWorkspaceService(storage);
    const repos = await svc.listRepositories();
    expect(repos).toHaveLength(mockRepos.length);
    expect(repos[0]).toMatchObject({
      id: mockRepos[0].id,
      name: mockRepos[0].name,
      owner: mockRepos[0].owner,
      language: mockRepos[0].language,
    });
    expect(repos[0]).not.toHaveProperty('files');
    expect(repos[0]).not.toHaveProperty('tree');
  });

  it('返回文件树，目录在前且名称升序', async () => {
    const svc = new MockWorkspaceService(storage);
    const tree = await svc.getFileTree('hello-world');
    const names = tree.map((n) => n.name);
    // 与 GitHub 一致：目录在前，文件在后
    expect(names).toEqual(['src', 'tests', '.gitignore', 'README.md', 'package.json']);
    const src = tree.find((n) => n.name === 'src');
    expect(src?.type).toBe('dir');
    expect(src?.children?.map((c) => c.name)).toEqual(['index.js', 'utils.js']);
  });

  it('读取内置文件内容', async () => {
    const svc = new MockWorkspaceService(storage);
    const content = await svc.readFile('hello-world', 'src/utils.js');
    expect(content).toContain('export function greet');
  });

  it('writeFile 持久化到存储，新实例仍可读取（模拟刷新）', async () => {
    const svc = new MockWorkspaceService(storage);
    await svc.writeFile('hello-world', 'src/index.js', '// edited');
    expect(await svc.readFile('hello-world', 'src/index.js')).toBe('// edited');

    // 模拟页面刷新：使用同一 storage 的新实例
    const svc2 = new MockWorkspaceService(storage);
    expect(await svc2.readFile('hello-world', 'src/index.js')).toBe('// edited');
  });

  it('createFile 后文件树包含新建文件', async () => {
    const svc = new MockWorkspaceService(storage);
    await svc.createFile('hello-world', 'src/notes.md', '# notes');
    const tree = await svc.getFileTree('hello-world');
    const src = tree.find((n) => n.name === 'src');
    expect(src?.children?.map((c) => c.name)).toContain('notes.md');
    expect(await svc.readFile('hello-world', 'src/notes.md')).toBe('# notes');
  });

  it('读取不存在的仓库/文件时抛错', async () => {
    const svc = new MockWorkspaceService(storage);
    await expect(svc.getFileTree('nope')).rejects.toThrow('仓库不存在');
    await expect(svc.readFile('hello-world', 'nope.txt')).rejects.toThrow('文件不存在');
  });
});

describe('insertIntoTree', () => {
  it('在嵌套路径插入叶子节点并自动建目录', () => {
    const tree: FileNode[] = [{ name: 'a.txt', path: 'a.txt', type: 'file' }];
    insertIntoTree(tree, 'src/deep/file.ts');
    const src = tree.find((n) => n.name === 'src');
    expect(src).toBeDefined();
    expect(src?.children?.[0]).toMatchObject({ name: 'deep', type: 'dir' });
    expect(src?.children?.[0]?.children?.[0]).toMatchObject({
      name: 'file.ts',
      path: 'src/deep/file.ts',
      type: 'file',
    });
  });

  it('路径已存在时不重复插入', () => {
    const tree: FileNode[] = [
      {
        name: 'src',
        path: 'src',
        type: 'dir',
        children: [{ name: 'index.ts', path: 'src/index.ts', type: 'file' }],
      },
    ];
    insertIntoTree(tree, 'src/index.ts');
    expect(tree).toHaveLength(1);
  });
});
