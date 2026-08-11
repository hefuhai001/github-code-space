import type { FileNode, Repository } from '../types/workspace';
import { insertIntoTree, sortTree } from '../utils/fileTree';
import type { DockerConnectionConfig } from './dockerConnection';
import type { WorkspaceService } from './workspace';

/**
 * 基于后端 API（server/）的 Docker 容器数据服务。
 * 通过 Vite 代理（开发）或后端静态托管（生产）访问同源 /api。
 */
export class DockerWorkspaceService implements WorkspaceService {
  private readonly cfg: DockerConnectionConfig;

  constructor(cfg: DockerConnectionConfig) {
    this.cfg = cfg;
  }

  private params(extra: Record<string, string> = {}): string {
    return new URLSearchParams({
      container: this.cfg.container,
      workdir: this.cfg.workdir,
      ...extra,
    }).toString();
  }

  private async request<T>(url: string, init?: RequestInit): Promise<T> {
    const res = await fetch(url, init);
    const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
    if (!res.ok) {
      throw new Error(data?.error ?? `请求失败 HTTP ${res.status}`);
    }
    return data;
  }

  async listRepositories(): Promise<Repository[]> {
    const repos = await this.request<Repository[]>(`/api/repos?${this.params()}`);
    return repos.map((repo) => ({
      ...repo,
      source: 'docker',
      containerName: this.cfg.container,
    }));
  }

  async getFileTree(repoId: string): Promise<FileNode[]> {
    const { paths } = await this.request<{ paths: string[] }>(
      `/api/repos/${encodeURIComponent(repoId)}/tree?${this.params()}`,
    );
    const tree: FileNode[] = [];
    for (const p of paths) insertIntoTree(tree, p);
    return sortTree(tree);
  }

  async readFile(repoId: string, path: string): Promise<string> {
    const { content } = await this.request<{ content: string }>(
      `/api/repos/${encodeURIComponent(repoId)}/file?${this.params({ path })}`,
    );
    return content;
  }

  async writeFile(repoId: string, path: string, content: string): Promise<void> {
    await this.request<{ ok: boolean }>(
      `/api/repos/${encodeURIComponent(repoId)}/file?${this.params()}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path, content }),
      },
    );
  }

  async createFile(repoId: string, path: string, content = ''): Promise<void> {
    await this.writeFile(repoId, path, content);
  }
}
