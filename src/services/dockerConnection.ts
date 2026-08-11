import { useEffect, useReducer } from 'react';

/**
 * Docker 连接配置：模块级单例 + localStorage 持久化 + 简易订阅。
 * 与 services/index.ts 工厂解耦（工厂只读 getDockerConnection），避免循环依赖。
 */

export interface DockerConnectionConfig {
  /** 容器名或 ID */
  container: string;
  /** 容器内工作目录（子目录映射为仓库） */
  workdir: string;
  /** 终端默认 shell */
  shell: string;
}

const STORAGE_KEY = 'gs:docker:connection';
const listeners = new Set<() => void>();

let current: DockerConnectionConfig | null = load();

function load(): DockerConnectionConfig | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DockerConnectionConfig>;
    if (typeof parsed.container === 'string' && typeof parsed.workdir === 'string') {
      return {
        container: parsed.container,
        workdir: parsed.workdir,
        shell: typeof parsed.shell === 'string' ? parsed.shell : 'sh',
      };
    }
  } catch {
    // localStorage 不可用或数据损坏时忽略
  }
  return null;
}

export function getDockerConnection(): DockerConnectionConfig | null {
  return current;
}

export function isDockerConnected(): boolean {
  return current !== null;
}

/** 建立或断开连接（传 null 断开），并通知所有订阅者 */
export function configureDockerConnection(config: DockerConnectionConfig | null): void {
  current = config;
  try {
    if (config) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // 忽略存储错误
  }
  for (const listener of listeners) listener();
}

/** React Hook：连接配置变化时触发重渲染 */
export function useDockerConnection(): DockerConnectionConfig | null {
  const [, force] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    listeners.add(force);
    return () => {
      listeners.delete(force);
    };
  }, []);
  return current;
}
