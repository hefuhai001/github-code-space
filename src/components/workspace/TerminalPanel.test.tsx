import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { configureDockerConnection } from '../../services/dockerConnection';
import TerminalPanel from './TerminalPanel';

/** 极简 WebSocket 假实现：记录发送内容，可模拟 open / 收到消息 */
class FakeWebSocket {
  static instances: FakeWebSocket[] = [];
  static OPEN = 1;

  readyState = 0;
  url: string;
  sent: string[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;

  constructor(url: string) {
    this.url = url;
    FakeWebSocket.instances.push(this);
  }

  send(data: string) {
    this.sent.push(data);
  }

  close() {
    this.readyState = 3;
    this.onclose?.();
  }

  // ---- 测试辅助 ----
  open() {
    this.readyState = FakeWebSocket.OPEN;
    this.onopen?.();
  }

  emit(payload: unknown) {
    this.onmessage?.({ data: JSON.stringify(payload) });
  }
}

describe('TerminalPanel', () => {
  beforeEach(() => {
    configureDockerConnection({ container: 'gs-dev', workdir: '/workspace', shell: 'sh' });
    FakeWebSocket.instances = [];
    vi.stubGlobal('WebSocket', FakeWebSocket);
  });
  afterEach(() => {
    configureDockerConnection(null);
    vi.unstubAllGlobals();
  });

  it('挂载后建立 WS 并发送 open 消息', () => {
    render(<TerminalPanel onClose={() => {}} />);
    const ws = FakeWebSocket.instances[0];
    expect(ws).toBeTruthy();
    expect(ws.url).toContain('/api/terminal');

    act(() => ws.open());
    const openMsg = JSON.parse(ws.sent[0]);
    expect(openMsg).toMatchObject({ type: 'open', container: 'gs-dev', workdir: '/workspace', shell: 'sh' });
  });

  it('传入 cwd 时 open 消息定位到该目录', () => {
    render(<TerminalPanel cwd="/workspace/hello-node" onClose={() => {}} />);
    const ws = FakeWebSocket.instances[0];
    act(() => ws.open());
    const openMsg = JSON.parse(ws.sent[0]);
    expect(openMsg.workdir).toBe('/workspace/hello-node');
  });

  it('收到 ready 后状态为已连接，输入命令回车后发送 input 消息', () => {
    render(<TerminalPanel onClose={() => {}} />);
    const ws = FakeWebSocket.instances[0];
    act(() => ws.open());
    act(() => ws.emit({ type: 'ready' }));
    expect(screen.getByText('已连接')).toBeInTheDocument();

    const input = screen.getByLabelText('终端输入');
    fireEvent.change(input, { target: { value: 'node -v' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    const inputMsg = JSON.parse(ws.sent[ws.sent.length - 1]);
    expect(inputMsg).toMatchObject({ type: 'input', data: 'node -v\r' });
  });

  it('渲染容器回传的输出内容', () => {
    render(<TerminalPanel onClose={() => {}} />);
    const ws = FakeWebSocket.instances[0];
    act(() => ws.open());
    act(() => ws.emit({ type: 'output', data: btoa('v22.19.0\n') }));
    expect(screen.getByText(/v22.19.0/)).toBeInTheDocument();
  });
});
