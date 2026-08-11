import { findMockRepo, mockRepos } from '../data/mockRepos';
import type { FileNode, Repository } from '../types/workspace';
import { insertIntoTree, sortTree } from '../utils/fileTree';
import type { WorkspaceService } from './workspace';

export { insertIntoTree, sortTree } from '../utils/fileTree';

/**
 * 本地存储 key 前缀：gs:repo:{repoId}:file:{path}
 * 保存到 localStorage，刷新页面后修改依然保留，用来真实演示「保存」效果。
 */
const KEY_PREFIX = 'gs:repo:';

function storageKey(repoId: string, path: string): string {
  return `${KEY_PREFIX}${repoId}:file:${path}`;
}

function filePathFromKey(repoId: string, key: string): string | null {
  const prefix = `${KEY_PREFIX}${repoId}:file:`;
  return key.startsWith(prefix) ? key.slice(prefix.length) : null;
}

/**
 * Mock 实现：内置示例数据 + localStorage 持久化用户修改。
 * 不依赖网络，开箱即用。
 */
export class MockWorkspaceService implements WorkspaceService {
  private readonly storage: Storage;

  constructor(storage: Storage = localStorage) {
    this.storage = storage;
  }

  async listRepositories(): Promise<Repository[]> {
    return mockRepos.map(({ tree: _tree, files: _files, ...repo }) => repo);
  }

  async getFileTree(repoId: string): Promise<FileNode[]> {
    const repo = findMockRepo(repoId);
    // 克隆内置树，避免被后续插入修改污染
    const tree: FileNode[] = JSON.parse(JSON.stringify(repo.tree));
    // 合并用户通过「新建文件」创建、且不包含在内置树中的文件
    const builtinPaths = new Set(Object.keys(repo.files));
    for (const path of this.storedPaths(repoId)) {
      if (!builtinPaths.has(path)) insertIntoTree(tree, path);
    }
    return sortTree(tree);
  }

  async readFile(repoId: string, path: string): Promise<string> {
    const repo = findMockRepo(repoId);
    const stored = this.storage.getItem(storageKey(repoId, path));
    if (stored !== null) return stored;
    if (path in repo.files) return repo.files[path];
    throw new Error(`文件不存在: ${repoId}/${path}`);
  }

  async writeFile(repoId: string, path: string, content: string): Promise<void> {
    findMockRepo(repoId); // 校验仓库存在
    this.storage.setItem(storageKey(repoId, path), content);
  }

  async createFile(repoId: string, path: string, content = ''): Promise<void> {
    findMockRepo(repoId); // 校验仓库存在
    this.storage.setItem(storageKey(repoId, path), content);
  }

  /** 该仓库在存储中所有已保存文件的路径（含新建文件） */
  private storedPaths(repoId: string): string[] {
    const paths: string[] = [];
    for (let i = 0; i < this.storage.length; i += 1) {
      const key = this.storage.key(i);
      if (key === null) continue;
      const path = filePathFromKey(repoId, key);
      if (path) paths.push(path);
    }
    return paths;
  }
}
