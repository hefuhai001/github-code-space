import { useEffect, useRef, useState } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';

import { getDockerConnection } from '../../services/dockerConnection';

const STATUS_META: Record<string, { label: string; text: string; dot: string }> = {
  connected: { label: '已连接', text: 'text-success-fg', dot: 'bg-success-emphasis' },
  connecting: { label: '连接中…', text: 'text-attention-fg', dot: 'bg-attention-fg animate-gs-blink' },
  closed: { label: '已断开', text: 'text-danger-fg', dot: 'bg-danger-fg' },
};

const MONO_FONT =
  'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace';

function CloseIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.749.749 0 0 1 1.275.326.749.749 0 0 1-.215.734L9.06 8l3.22 3.22a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L8 9.06l-3.22 3.22a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06Z" />
    </svg>
  );
}

interface TerminalPanelProps {
  /** 会话起始目录（容器内绝对路径），默认使用连接配置的 workdir */
  cwd?: string;
  onClose: () => void;
}

/**
 * 交互终端：xterm.js 渲染 + WebSocket 桥接容器内的持久 shell 会话。
 * 服务端发送原始二进制帧，由 xterm 完整解析 ANSI / 光标 / 颜色 / spinner。
 */
export default function TerminalPanel({ cwd, onClose }: TerminalPanelProps) {
  const [status, setStatus] = useState<'connecting' | 'connected' | 'closed'>('connecting');
  const wsRef = useRef<WebSocket | null>(null);
  const termRef = useRef<Terminal | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cfg = getDockerConnection();
    if (!cfg) {
      setStatus('closed');
      return;
    }
    const startDir = cwd ?? cfg.workdir;

    // 初始化 xterm.js 终端
    const term = new Terminal({
      convertEol: true,
      cursorBlink: true,
      fontSize: 12.5,
      fontFamily: MONO_FONT,
      theme: {
        background: '#0d1117',
        foreground: '#e6edf3',
        cursor: '#e6edf3',
        selectionBackground: '#264f78',
      },
      scrollback: 2000,
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    termRef.current = term;
    if (containerRef.current) term.open(containerRef.current);

    // WebSocket 连接
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${proto}://${window.location.host}/api/terminal`);
    ws.binaryType = 'arraybuffer';
    wsRef.current = ws;

    const send = (obj: unknown) => {
      if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(obj));
    };

    ws.onopen = () => {
      send({ type: 'open', container: cfg.container, workdir: startDir, shell: cfg.shell });
    };
    ws.onmessage = (event) => {
      if (typeof event.data === 'string') {
        const msg = JSON.parse(event.data) as { type: string; error?: string };
        if (msg.type === 'ready') {
          setStatus('connected');
        } else if (msg.type === 'error') {
          term.writeln(`[错误] ${msg.error ?? '未知错误'}`);
          setStatus('closed');
        } else if (msg.type === 'exit') {
          term.writeln('[会话已结束]');
          setStatus('closed');
        }
      } else if (event.data instanceof ArrayBuffer) {
        // 原始终端输出 → xterm 解析
        term.write(new Uint8Array(event.data));
      }
    };
    ws.onclose = () => setStatus('closed');
    ws.onerror = () => setStatus('closed');

    // 键盘输入 → WS；尺寸变化 → 同步容器 pty
    const dataDisposable = term.onData((data) => send({ type: 'input', data }));
    const resizeDisposable = term.onResize(({ cols, rows }) => send({ type: 'resize', cols, rows }));

    // 尺寸自适应
    const doFit = () => {
      try {
        fit.fit();
      } catch {
        // 容器尚未布局时忽略
      }
    };
    doFit();
    window.addEventListener('resize', doFit);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(doFit) : null;
    if (observer && containerRef.current) observer.observe(containerRef.current);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', doFit);
      dataDisposable.dispose();
      resizeDisposable.dispose();
      try {
        ws.close();
      } catch {
        // 忽略
      }
      term.dispose();
      termRef.current = null;
    };
  }, [cwd]);

  const clear = () => termRef.current?.clear();

  const meta = STATUS_META[status];

  return (
    <div className="flex h-[200px] shrink-0 flex-col border-t border-border-default bg-canvas-inset">
      <div className="flex h-8 shrink-0 items-center justify-between border-b border-border-muted bg-canvas-subtle px-2.5">
        <span className="inline-flex items-center gap-2 text-xs font-semibold">
          终端
          {cwd && (
            <span className="font-mono text-[11px] font-normal text-fg-muted" title={cwd}>
              {cwd.split('/').filter(Boolean).slice(-2).join('/')}
            </span>
          )}
          <span className={`inline-flex items-center gap-1.5 text-[11px] font-normal ${meta.text}`}>
            <span className={`h-2 w-2 rounded-full ${meta.dot}`} aria-hidden="true" />
            {meta.label}
          </span>
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="inline-flex h-6 cursor-pointer items-center justify-center rounded px-2 text-[11px] text-fg-muted hover:bg-[rgba(140,149,159,0.2)] hover:text-fg-default disabled:cursor-default disabled:opacity-50"
            onClick={clear}
            disabled={status !== 'connected'}
          >
            清屏
          </button>
          <button
            type="button"
            className="inline-flex h-6 cursor-pointer items-center justify-center rounded px-2 text-[11px] text-fg-muted hover:bg-[rgba(140,149,159,0.2)] hover:text-fg-default"
            onClick={onClose}
            aria-label="关闭终端"
          >
            <CloseIcon />
          </button>
        </div>
      </div>

      <div
        className="min-h-0 flex-1 overflow-hidden"
        ref={containerRef}
        role="log"
        aria-label="终端输出"
      />
    </div>
  );
}
