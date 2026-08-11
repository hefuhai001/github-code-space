import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import express from 'express';
import { WebSocketServer } from 'ws';

import routes from './routes.js';
import { attachTerminal } from './terminal.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3001);

const app = express();
app.use(express.json({ limit: '20mb' }));
app.use('/api', routes);

// 生产模式：托管前端构建产物
const distDir = path.resolve(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  // SPA 回退（Express 5 不支持 * 通配，改用中间件）
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      res.sendFile(path.join(distDir, 'index.html'));
    } else {
      next();
    }
  });
}

// 统一错误响应（Express 5 会自动捕获 async handler 的 rejection）
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('[gs-server]', err);
  res.status(500).json({ error: err?.message ?? String(err) });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (req, socket, head) => {
  let url;
  try {
    url = new URL(req.url, 'http://localhost');
  } catch {
    socket.destroy();
    return;
  }
  if (url.pathname === '/api/terminal') {
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
  } else {
    socket.destroy();
  }
});
attachTerminal(wss);

// 仅绑定本机回环地址：本服务会在容器内执行任意命令，不得暴露到局域网
server.listen(PORT, '127.0.0.1', () => {
  console.log(`[gs-server] 已启动 http://127.0.0.1:${PORT}/api`);
  console.log(`[gs-server] DOCKER_HOST = ${process.env.DOCKER_HOST ?? 'auto (win32 默认 tcp://127.0.0.1:2375)'}`);
});
