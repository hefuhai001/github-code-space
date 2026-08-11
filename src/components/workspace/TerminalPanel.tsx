import { useEffect, useRef, useState } from 'react';

import { getDockerConnection } from '../../services/dockerConnection';

function decodeBase64(b64: string): string {
  try {
    const binary = atob(b64);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder('utf-8').decode(bytes);
  } catch {
    return '';
  }
}

function CloseIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.749.749 0 0 1 1.275.326.749.749 0 0 1-.215.734L9.06 8l3.22 3.22a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L8 9.06l-3.22 3.22a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06Z" />
    </svg>
  );
}

const STATUS_META: Record<string, { label: string; text: string; dot: string }> = {
  connected: { label: '已连接', text: 'text-success-fg', dot: 'bg-success-emphasis' },
  connecting: { label: '连接中…', text: 'text-attention-fg', dot: 'bg-attention-fg animate-gs-blink' },
  closed: { label: '已断开', text: 'text-danger-fg', dot: 'bg-danger-fg' },
};

interface TerminalPanelProps {
  /** 会话起始目录（容器内绝对路径），默认使用连接配置的 workdir */
  cwd?: string;
  onClose: () => void;
}

/** 简易交互终端：WebSocket 桥接容器内的持久 shell 会话 */
export default function TerminalPanel({ cwd, onClose }: TerminalPanelProps) {
  const [output, setOutput] = useState('');
  const [status, setStatus] = useState<'connecting' | 'connected' | 'closed'>('connecting');
  const [input, setInput] = useState('');
  const wsRef = useRef<WebSocket | null>(null);
  const outputRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cfg = getDockerConnection();
    if (!cfg) {
      setStatus('closed');
      return;
    }
    // 优先使用当前仓库目录作为会话起始目录，方便直接运行项目命令
    const startDir = cwd ?? cfg.workdir;
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${proto}://${window.location.host}/api/terminal`);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          type: 'open',
          container: cfg.container,
          workdir: startDir,
          shell: cfg.shell,
        }),
      );
    };
    ws.onmessage = (event) => {
      const msg = JSON.parse(String(event.data)) as {
        type: string;
        data?: string;
        error?: string;
      };
      if (msg.type === 'ready') {
        setStatus('connected');
      } else if (msg.type === 'output') {
        if (typeof msg.data === 'string') {
          const data = msg.data;
          setOutput((prev) => prev + decodeBase64(data));
        }
      } else if (msg.type === 'error') {
        setOutput((prev) => prev + `\n[错误] ${msg.error ?? '未知错误'}\n`);
        setStatus('closed');
      } else if (msg.type === 'exit') {
        setOutput((prev) => prev + '\n[会话已结束]\n');
        setStatus('closed');
      }
    };
    ws.onclose = () => setStatus('closed');
    ws.onerror = () => setStatus('closed');

    return () => {
      try {
        ws.close();
      } catch {
        // 忽略
      }
    };
  }, [cwd]);

  // 自动滚动到底部
  useEffect(() => {
    const el = outputRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [output]);

  const sendInput = () => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    const command = input;
    setInput('');
    ws.send(JSON.stringify({ type: 'input', data: command + '\r' }));
  };

  const interrupt = () => {
    wsRef.current?.send(JSON.stringify({ type: 'input', data: '\u0003' }));
  };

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
            onClick={interrupt}
            disabled={status !== 'connected'}
          >
            Ctrl+C
          </button>
          <button
            type="button"
            className="inline-flex h-6 cursor-pointer items-center justify-center rounded px-2 text-[11px] text-fg-muted hover:bg-[rgba(140,149,159,0.2)] hover:text-fg-default disabled:cursor-default disabled:opacity-50"
            onClick={() => setOutput('')}
            disabled={!output}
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
        className="scrollbar-thin min-h-0 flex-1 overflow-y-auto bg-[#0d1117] px-3 py-2"
        ref={outputRef}
        role="log"
        aria-label="终端输出"
      >
        {output === '' && (
          <span className="text-xs text-[#8b949e]">
            已定位到 {cwd ?? '工作目录'}，直接输入命令运行，如：npm start、ls、node -v
          </span>
        )}
        <pre className="m-0 font-mono text-[12.5px] leading-[1.55] whitespace-pre-wrap break-all text-[#e6edf3]">{output}</pre>
      </div>

      <div className="flex h-[34px] shrink-0 items-center gap-2 border-t border-white/10 bg-[#0d1117] px-3">
        <span className="select-none font-mono text-[13px] text-[#7ee787]">$</span>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') sendInput();
          }}
          disabled={status !== 'connected'}
          placeholder={status === 'connected' ? '输入命令，回车执行' : '等待连接…'}
          aria-label="终端输入"
          className="h-[26px] min-w-0 flex-1 bg-transparent p-0 font-mono text-[13px] text-[#e6edf3] outline-none placeholder:text-[#484f58] disabled:cursor-default"
        />
      </div>
    </div>
  );
}
