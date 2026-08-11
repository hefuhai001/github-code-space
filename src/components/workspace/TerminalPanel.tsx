import { useEffect, useRef, useState } from 'react';

import { getDockerConnection } from '../../services/dockerConnection';
import './terminal.css';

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

/** 简易交互终端：WebSocket 桥接容器内的持久 shell 会话 */
export default function TerminalPanel({ onClose }: { onClose: () => void }) {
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
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${proto}://${window.location.host}/api/terminal`);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          type: 'open',
          container: cfg.container,
          workdir: cfg.workdir,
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
  }, []);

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

  return (
    <div className="terminal-panel">
      <div className="terminal-header">
        <span className="terminal-title">
          终端
          <span
            className={`terminal-status ${status}`}
            title={
              status === 'connected'
                ? '已连接'
                : status === 'connecting'
                  ? '连接中…'
                  : '已断开'
            }
          >
            {status === 'connected' ? '已连接' : status === 'connecting' ? '连接中…' : '已断开'}
          </span>
        </span>
        <div className="terminal-actions">
          <button type="button" className="terminal-btn" onClick={interrupt} disabled={status !== 'connected'}>
            Ctrl+C
          </button>
          <button
            type="button"
            className="terminal-btn"
            onClick={() => setOutput('')}
            disabled={!output}
          >
            清屏
          </button>
          <button type="button" className="terminal-btn" onClick={onClose} aria-label="关闭终端">
            <CloseIcon />
          </button>
        </div>
      </div>

      <div className="terminal-output" ref={outputRef} role="log" aria-label="终端输出">
        {output === '' && <span className="terminal-placeholder">等待输入… 例如：node -v、ls、npm start</span>}
        <pre className="terminal-text">{output}</pre>
      </div>

      <div className="terminal-input-row">
        <span className="terminal-prompt">$</span>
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
        />
      </div>
    </div>
  );
}
