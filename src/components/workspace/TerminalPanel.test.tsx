import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { configureDockerConnection } from '../../services/dockerConnection';
import TerminalPanel from './TerminalPanel';

const { FakeTerminal } = vi.hoisted(() => {
  class FakeTerminal {
    static instances: FakeTerminal[] = [];
    written: Array<string | Uint8Array> = [];
    cleared = false;
    disposed = false;
    onDataCb: ((data: string) => void) | null = null;
    onResizeCb: ((size: { cols: number; rows: number }) => void) | null = null;

    constructor() {
      FakeTerminal.instances.push(this);
    }

    open() {}
    write(data: string | Uint8Array) {
      this.written.push(data);
    }
    writeln(data: string) {
      this.written.push(data + '\n');
    }
    clear() {
      this.cleared = true;
    }
    loadAddon() {}
    onData(cb: (data: string) => void) {
      this.onDataCb = cb;
      return { dispose() {} };
    }
    onResize(cb: (size: { cols: number; rows: number }) => void) {
      this.onResizeCb = cb;
      return { dispose() {} };
    }
    dispose() {
      this.disposed = true;
    }
  }
  return { FakeTerminal };
});

vi.mock('@xterm/xterm', () => ({ Terminal: FakeTerminal }));
vi.mock('@xterm/addon-fit', () => ({ FitAddon: class FitAddon { fit() {} } }));

/** 极简 WebSocket 假实现：记录发送内容，可模拟 open / 收文本 / 收二进制 */
class FakeWebSocket {
  static instances: FakeWebSocket[] = [];
  static OPEN = 1;

  readyState = 0;
  url: string;
  sent: string[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: string | ArrayBuffer }) => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  binaryType = 'blob';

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

  emitText(payload: unknown) {
    this.onmessage?.({ data: JSON.stringify(payload) });
  }

  emitBinary(bytes: Uint8Array) {
    this.onmessage?.({ data: bytes.buffer as ArrayBuffer });
  }
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

describe('TerminalPanel', () => {
  beforeEach(() => {
    configureDockerConnection({ container: 'gs-dev', workdir: '/workspace', shell: 'sh' });
    FakeTerminal.instances = [];
    FakeWebSocket.instances = [];
    vi.stubGlobal('WebSocket', FakeWebSocket);
  });
  afterEach(() => {
    configureDockerConnection(null);
    vi.unstubAllGlobals();
  });

  function lastWs(): FakeWebSocket {
    return FakeWebSocket.instances[FakeWebSocket.instances.length - 1];
  }

  it('挂载后建立 WS、初始化 xterm 并发送 open 消息', () => {
    render(<TerminalPanel onClose={() => {}} />);
    const ws = lastWs();
    expect(ws).toBeTruthy();
    expect(ws.url).toContain('/api/terminal');
    expect(FakeTerminal.instances).toHaveLength(1);

    act(() => ws.open());
    const openMsg = JSON.parse(ws.sent[0]);
    expect(openMsg).toMatchObject({ type: 'open', container: 'gs-dev', workdir: '/workspace', shell: 'sh' });
  });

  it('传入 cwd 时 open 消息定位到该目录', () => {
    render(<TerminalPanel cwd="/workspace/hello-node" onClose={() => {}} />);
    const ws = lastWs();
    act(() => ws.open());
    expect(JSON.parse(ws.sent[0]).workdir).toBe('/workspace/hello-node');
  });

  it('收到 ready 后状态为已连接，键盘输入转发为 input 消息', () => {
    render(<TerminalPanel onClose={() => {}} />);
    const ws = lastWs();
    const term = FakeTerminal.instances[0];
    act(() => ws.open());
    act(() => ws.emitText({ type: 'ready' }));
    expect(screen.getByText('已连接')).toBeInTheDocument();

    act(() => term.onDataCb?.('npm start\r'));
    expect(JSON.parse(ws.sent[ws.sent.length - 1])).toMatchObject({
      type: 'input',
      data: 'npm start\r',
    });
  });

  it('二进制帧直接写入 xterm，UTF-8 完整解码', () => {
    render(<TerminalPanel onClose={() => {}} />);
    const ws = lastWs();
    const term = FakeTerminal.instances[0];
    act(() => ws.open());
    act(() => ws.emitBinary(encoder.encode('v22.19.0\n')));

    const lastWrite = term.written[term.written.length - 1];
    expect(lastWrite).toBeInstanceOf(Uint8Array);
    expect(decoder.decode(lastWrite as Uint8Array)).toBe('v22.19.0\n');
  });

  it('清屏按钮调用 term.clear()', () => {
    render(<TerminalPanel onClose={() => {}} />);
    const ws = lastWs();
    act(() => ws.open());
    act(() => ws.emitText({ type: 'ready' }));

    fireEvent.click(screen.getByRole('button', { name: '清屏' }));
    expect(FakeTerminal.instances[0].cleared).toBe(true);
  });
});
