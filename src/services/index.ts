import { GitHubWorkspaceService } from './githubService';
import { MockWorkspaceService } from './mockService';
import type { WorkspaceService } from './workspace';

let instance: WorkspaceService | null = null;

/**
 * 获取工作区数据服务（单例）。
 *
 * 默认使用 Mock 实现；设置环境变量 VITE_USE_GITHUB_API=true
 * 可切换到预留的 GitHub API 骨架实现。
 */
export function getWorkspaceService(): WorkspaceService {
  if (!instance) {
    instance =
      import.meta.env.VITE_USE_GITHUB_API === 'true'
        ? new GitHubWorkspaceService()
        : new MockWorkspaceService();
  }
  return instance;
}
