import Docker from 'dockerode';

/**
 * 解析 Docker 客户端连接配置。
 *
 * - 优先读取环境变量 DOCKER_HOST（如 tcp://127.0.0.1:2375）
 * - Windows 且未设置时，默认假设 WSL2 的 Docker daemon 通过 localhost:2375 转发可达
 * - 其余平台（macOS/Linux）交给 dockerode 默认值（unix socket / named pipe）
 */
function resolveOptions() {
  if (process.env.DOCKER_HOST) return {};
  if (process.platform === 'win32') {
    return { host: '127.0.0.1', port: 2375 };
  }
  return {};
}

export const docker = new Docker(resolveOptions());

/** 列出运行中的容器（连接下拉框用） */
export async function listContainers() {
  const list = await docker.listContainers({ all: false });
  return list.map((c) => ({
    id: c.Id,
    name: (c.Names[0] ?? '').replace(/^\//, ''),
    image: c.Image,
    state: c.State,
    status: c.Status,
  }));
}

/** 验证容器存在且在运行，返回基本信息 */
export async function verifyContainer(name) {
  const info = await docker.getContainer(name).inspect();
  if (!info.State?.Running) {
    throw new Error(`容器 ${name} 未在运行`);
  }
  return {
    name,
    image: info.Config?.Image ?? '',
    workdir: info.Config?.WorkingDir ?? '',
  };
}
