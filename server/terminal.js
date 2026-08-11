import { randomUUID } from 'node:crypto';

import { docker } from './dockerClient.js';
import { shq } from './util.js';

/**
 * 简易交互终端：
 * dockerode 以 Tty:true 启动持久 shell，exec 的流与 WebSocket 双向桥接，
 * 因此 cd 等 shell 状态跨命令保留。
 */

const sessions = new Map();

export function attachTerminal(wss) {
  wss.on('connection', (ws) => {
    ws.on('message', (raw) => {
      void handleMessage(ws, raw);
    });
    ws.on('close', () => {
      if (ws.terminalSessionId) cleanup(ws.terminalSessionId);
    });
  });
}

async function handleMessage(ws, raw) {
  let msg;
  try {
    msg = JSON.parse(String(raw));
  } catch {
    return;
  }

  if (msg.type === 'open') {
    try {
      const session = await openSession(ws, {
        container: msg.container,
        workdir: msg.workdir,
        shell: msg.shell ?? 'sh',
      });
      ws.terminalSessionId = session.id;
      send(ws, { type: 'ready', sessionId: session.id });
    } catch (err) {
      send(ws, { type: 'error', error: err?.message ?? String(err) });
    }
    return;
  }

  const session = sessions.get(ws.terminalSessionId);
  if (!session) return;

  if (msg.type === 'input' && typeof msg.data === 'string') {
    session.stream.write(Buffer.from(msg.data, 'utf8'));
  } else if (msg.type === 'resize' && typeof msg.cols === 'number' && typeof msg.rows === 'number') {
    // 终端尺寸变化（xterm onResize），让容器内的 pty 同步
    session.exec.resize({ h: msg.rows, w: msg.cols }).catch(() => {});
  } else if (msg.type === 'close') {
    cleanup(session.id);
  }
}

async function openSession(ws, { container, workdir, shell }) {
  if (!container) throw new Error('缺少容器名');
  const cmd = workdir
    ? `cd ${shq(workdir)} 2>/dev/null; exec ${shq(shell)}`
    : `exec ${shq(shell)}`;

  const exec = await docker.getContainer(container).exec({
    Cmd: ['sh', '-c', cmd],
    AttachStdin: true,
    AttachStdout: true,
    AttachStderr: true,
    Tty: true,
    Env: ['TERM=xterm-256color', 'LANG=C.UTF-8'],
  });

  const stream = await exec.start({ hijack: true, stdin: true, tty: true });

  const id = randomUUID();
  const session = { id, container, exec, stream, ws };
  sessions.set(id, session);

  stream.on('data', (chunk) => {
    // 原始二进制帧交给 xterm.js 解析（ANSI/光标/多字节字符安全）
    if (ws.readyState === ws.OPEN) {
      ws.send(chunk);
    }
  });
  stream.on('end', () => {
    send(ws, { type: 'exit' });
    cleanup(id);
  });
  stream.on('error', () => cleanup(id));

  return session;
}

function cleanup(id) {
  const session = sessions.get(id);
  if (!session) return;
  sessions.delete(id);
  try {
    session.stream.destroy();
  } catch {
    // 忽略
  }
}

function send(ws, payload) {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}
