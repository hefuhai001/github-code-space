import { afterEach, describe, expect, it, vi } from 'vitest';

import { DockerWorkspaceService } from './dockerService';

const cfg = { container: 'gs-dev', workdir: '/workspace', shell: 'sh' };

function mockFetchOnce(respond: (url: string, init?: RequestInit) => unknown) {
  const fn = vi.fn(async (url: string, init?: RequestInit) => ({
    ok: true,
    status: 200,
    json: async () => respond(url, init),
  }));
  vi.stubGlobal('fetch', fn);
  return fn;
}

describe('DockerWorkspaceService', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('listRepositories 请求携带 container/workdir，并标记 source=docker', async () => {
    const fetchMock = mockFetchOnce(() => [{ id: 'a', name: 'a', owner: 'gs-dev' }]);
    const svc = new DockerWorkspaceService(cfg);
    const repos = await svc.listRepositories();

    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain('/api/repos?');
    expect(url).toContain('container=gs-dev');
    expect(url).toContain('workdir=%2Fworkspace');
    expect(repos[0]).toMatchObject({ source: 'docker', containerName: 'gs-dev' });
  });

  it('getFileTree 用扁平路径构建排序后的文件树', async () => {
    const fetchMock = mockFetchOnce(() => ({
      paths: ['b.txt', 'src/deep/a.ts', 'src/index.js'],
    }));
    const svc = new DockerWorkspaceService(cfg);
    const tree = await svc.getFileTree('demo');

    expect(String(fetchMock.mock.calls[0][0])).toContain('/api/repos/demo/tree?');
    const names = tree.map((n) => n.name);
    expect(names).toEqual(['src', 'b.txt']);
    const src = tree.find((n) => n.name === 'src');
    expect(src?.children?.map((c) => c.name)).toEqual(['deep', 'index.js']);
  });

  it('readFile 返回文件内容', async () => {
    const fetchMock = mockFetchOnce(() => ({ content: 'hello' }));
    const svc = new DockerWorkspaceService(cfg);
    await expect(svc.readFile('demo', 'src/a.js')).resolves.toBe('hello');
    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain('/api/repos/demo/file?');
    expect(url).toContain('path=src%2Fa.js');
  });

  it('writeFile 发送 PUT 与 JSON body', async () => {
    const fetchMock = mockFetchOnce(() => ({ ok: true }));
    const svc = new DockerWorkspaceService(cfg);
    await svc.writeFile('demo', 'src/a.js', 'content-here');

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain('/api/repos/demo/file?');
    expect(init?.method).toBe('PUT');
    expect(init?.headers).toMatchObject({ 'Content-Type': 'application/json' });
    expect(JSON.parse(String(init?.body))).toEqual({ path: 'src/a.js', content: 'content-here' });
  });

  it('createFile 复用 writeFile 空内容', async () => {
    const fetchMock = mockFetchOnce(() => ({ ok: true }));
    const svc = new DockerWorkspaceService(cfg);
    await svc.createFile('demo', 'notes.md');
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({
      path: 'notes.md',
      content: '',
    });
  });

  it('后端返回错误时抛出后端错误信息', async () => {
    const fn = vi.fn(async () => ({
      ok: false,
      status: 500,
      json: async () => ({ error: '容器未在运行' }),
    }));
    vi.stubGlobal('fetch', fn);
    const svc = new DockerWorkspaceService(cfg);
    await expect(svc.readFile('demo', 'a.js')).rejects.toThrow('容器未在运行');
  });
});
