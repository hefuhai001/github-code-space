import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { configureDockerConnection, getDockerConnection } from '../services/dockerConnection';
import DockerConnect from './DockerConnect';

function stubFetch() {
  const fn = vi.fn(async (url: string, _init?: RequestInit) => {
    const s = String(url);
    let body: unknown = {};
    if (s.includes('/api/health')) body = { ok: true, docker: true };
    if (s.includes('/api/containers')) body = [{ id: 'c1', name: 'gs-dev', image: 'node:22.19.0', status: 'Up' }];
    if (s.includes('/api/containers/verify')) body = { name: 'gs-dev', image: 'node:22.19.0' };
    return { ok: true, status: 200, json: async () => body };
  });
  vi.stubGlobal('fetch', fn);
  return fn;
}

describe('DockerConnect', () => {
  beforeEach(() => {
    configureDockerConnection(null);
    localStorage.clear();
  });
  afterEach(() => {
    configureDockerConnection(null);
    vi.unstubAllGlobals();
  });

  it('未连接时展示「连接服务器」按钮', () => {
    render(<DockerConnect />);
    expect(screen.getByRole('button', { name: /连接服务器/ })).toBeInTheDocument();
  });

  it('点击打开弹窗并列出运行中的容器', async () => {
    stubFetch();
    render(<DockerConnect />);
    fireEvent.click(screen.getByRole('button', { name: /连接服务器/ }));

    expect(await screen.findByRole('dialog', { name: '连接 Docker 容器' })).toBeInTheDocument();
    expect(await screen.findByRole('combobox')).toHaveTextContent('gs-dev');
    expect(await screen.findByText(/后端服务正常/)).toBeInTheDocument();
  });

  it('选择容器并连接后展示连接徽标', async () => {
    stubFetch();
    render(<DockerConnect />);
    fireEvent.click(screen.getByRole('button', { name: /连接服务器/ }));
    await screen.findByRole('combobox');

    fireEvent.click(screen.getByRole('button', { name: '连接' }));

    await waitFor(() => {
      expect(getDockerConnection()).toMatchObject({ container: 'gs-dev', workdir: '/workspace' });
    });
    expect(screen.getByRole('button', { name: 'gs-dev' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('已连接时点击徽标可断开', async () => {
    stubFetch();
    configureDockerConnection({ container: 'gs-dev', workdir: '/workspace', shell: 'sh' });
    render(<DockerConnect />);

    fireEvent.click(screen.getByRole('button', { name: 'gs-dev' }));
    fireEvent.click(await screen.findByRole('button', { name: '断开连接' }));

    await waitFor(() => expect(getDockerConnection()).toBeNull());
    expect(screen.getByRole('button', { name: /连接服务器/ })).toBeInTheDocument();
  });
});
