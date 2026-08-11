import { getDockerConnection } from './dockerConnection';
import { DockerWorkspaceService } from './dockerService';
import { GitHubWorkspaceService } from './githubService';
import { MockWorkspaceService } from './mockService';
import type { WorkspaceService } from './workspace';

let mockInstance: WorkspaceService | null = null;

/**
 * 获取工作区数据服务。
 *
 * 优先级：
 * 1. 已连接 Docker 容器 → DockerWorkspaceService（实时读写容器内文件）
 * 2. 设置环境变量 VITE_USE_GITHUB_API=true → 预留的 GitHub API 骨架
 * 3. 默认 → MockWorkspaceService（内置示例数据 + localStorage）
 */
export function getWorkspaceService(): WorkspaceService {
  const docker = getDockerConnection();
  if (docker) {
    return new DockerWorkspaceService(docker);
  }
  if (import.meta.env.VITE_USE_GITHUB_API === 'true') {
    return new GitHubWorkspaceService();
  }
  if (!mockInstance) {
    mockInstance = new MockWorkspaceService();
  }
  return mockInstance;
}

/** 连接/断开 Docker 后调用，清除缓存的 Mock 实例 */
export function resetWorkspaceService(): void {
  mockInstance = null;
}
