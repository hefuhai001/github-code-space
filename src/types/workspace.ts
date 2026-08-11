/** 仓库元信息（GitHub 仓库列表卡片所需字段） */
export interface Repository {
  id: string;
  /** 所有者的名字，如 octocat */
  owner: string;
  /** 仓库短名，如 hello-world */
  name: string;
  description: string;
  /** 主语言，如 TypeScript */
  language: string;
  stars: number;
  forks: number;
  defaultBranch: string;
  /** ISO 时间字符串 */
  updatedAt: string;
  /** 数据来源：mock（内置示例）或 docker（容器内目录） */
  source?: 'mock' | 'docker';
  /** docker 模式下的容器名 */
  containerName?: string;
}

export type FileType = 'file' | 'dir';

/** 文件树节点（路径为仓库内的相对路径，如 src/index.js） */
export interface FileNode {
  name: string;
  path: string;
  type: FileType;
  children?: FileNode[];
}

/** 工作区中已打开的标签页 */
export interface OpenFile {
  path: string;
  content: string;
  /** 是否有未保存的修改 */
  dirty: boolean;
}
