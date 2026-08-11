import type { FileNode, Repository } from '../types/workspace';

/**
 * 工作区数据服务接口。
 *
 * 这是「预留 API 接口层」的关键：所有数据访问都经过该接口，
 * Mock 实现（mockService.ts）与真实 GitHub API 实现（githubService.ts）可无缝切换。
 */
export interface WorkspaceService {
  /** 获取仓库列表 */
  listRepositories(): Promise<Repository[]>;
  /** 获取某仓库的根文件树 */
  getFileTree(repoId: string): Promise<FileNode[]>;
  /** 读取文件内容 */
  readFile(repoId: string, path: string): Promise<string>;
  /** 保存文件内容（覆盖写入） */
  writeFile(repoId: string, path: string, content: string): Promise<void>;
  /** 新建文件（内容可选，缺省为空字符串） */
  createFile(repoId: string, path: string, content?: string): Promise<void>;
}
