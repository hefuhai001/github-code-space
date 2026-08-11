import { Router } from 'express';

import { docker, listContainers, verifyContainer } from './dockerClient.js';
import { runCommand } from './exec.js';
import {
  getRepoFilePaths,
  listRepositories,
  readRepoFile,
  writeRepoFile,
  makeRepoPath,
} from './repos.js';

const router = Router();

/** Docker daemon 可达性检查 */
router.get('/health', async (_req, res) => {
  try {
    await docker.ping();
    res.json({ ok: true, docker: true });
  } catch (err) {
    res.json({ ok: false, docker: false, error: err?.message ?? String(err) });
  }
});

/** 运行中的容器列表 */
router.get('/containers', async (_req, res) => {
  res.json(await listContainers());
});

/** 验证容器可连接 */
router.post('/containers/verify', async (req, res) => {
  const { container } = req.body ?? {};
  if (!container) return res.status(400).json({ error: '缺少容器名' });
  res.json(await verifyContainer(container));
});

/** 工作目录下的顶层目录 → 仓库列表 */
router.get('/repos', async (req, res) => {
  const { container, workdir } = req.query;
  res.json(await listRepositories(container, workdir));
});

/** 仓库内全部文件路径（扁平列表） */
router.get('/repos/:repo/tree', async (req, res) => {
  const { container, workdir } = req.query;
  const root = makeRepoPath(workdir, req.params.repo);
  res.json({ paths: await getRepoFilePaths(container, root) });
});

/** 读取文件 */
router.get('/repos/:repo/file', async (req, res) => {
  const { container, workdir, path } = req.query;
  const root = makeRepoPath(workdir, req.params.repo);
  res.json({ content: await readRepoFile(container, root, path) });
});

/** 写入 / 新建文件 */
router.put('/repos/:repo/file', async (req, res) => {
  const { container, workdir } = req.query;
  const { path, content } = req.body ?? {};
  if (typeof path !== 'string' || path.length === 0) {
    return res.status(400).json({ error: '缺少 path' });
  }
  const root = makeRepoPath(workdir, req.params.repo);
  await writeRepoFile(container, root, path, typeof content === 'string' ? content : '');
  res.json({ ok: true });
});

/** 在容器内执行命令 */
router.post('/exec', async (req, res) => {
  res.json(await runCommand(req.body ?? {}));
});

export default router;
