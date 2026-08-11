import type { FileNode, Repository } from '../types/workspace';
import type { WorkspaceService } from './workspace';

/**
 * 预留的 GitHub API 实现骨架。
 *
 * 启用方式：设置环境变量 VITE_USE_GITHUB_API=true 后重新构建（见 services/index.ts）。
 * 切换后无需修改任何业务代码。
 *
 * TODO 完整实现（需要 GitHub Token，速率限制 5000 次/小时）：
 *   - listRepositories: GET /user/repos
 *   - getFileTree:      GET /repos/{owner}/{repo}/git/trees/{branch}?recursive=1
 *   - readFile:         GET  /repos/{owner}/{repo}/contents/{path}（Base64 解码）
 *   - writeFile:        PUT  /repos/{owner}/{repo}/contents/{path}
 *   - createFile:       PUT  /repos/{owner}/{repo}/contents/{path}
 */
export class GitHubWorkspaceService implements WorkspaceService {
  protected readonly baseUrl = 'https://api.github.com';

  async listRepositories(): Promise<Repository[]> {
    throw new Error('GitHubWorkspaceService.listRepositories 尚未实现，请先配置 GITHUB_TOKEN');
  }

  async getFileTree(_repoId: string): Promise<FileNode[]> {
    throw new Error('GitHubWorkspaceService.getFileTree 尚未实现');
  }

  async readFile(_repoId: string, _path: string): Promise<string> {
    throw new Error('GitHubWorkspaceService.readFile 尚未实现');
  }

  async writeFile(_repoId: string, _path: string, _content: string): Promise<void> {
    throw new Error('GitHubWorkspaceService.writeFile 尚未实现');
  }

  async createFile(_repoId: string, _path: string, _content?: string): Promise<void> {
    throw new Error('GitHubWorkspaceService.createFile 尚未实现');
  }
}
