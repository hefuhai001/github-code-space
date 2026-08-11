import { extract, pack } from 'tar-stream';

import { docker } from './dockerClient.js';
import { execInContainer } from './exec.js';
import { fileAbsPath, repoRootPath, shq } from './util.js';

/** 排除的目录（构建产物 / 依赖 / 版本控制），文件树中不可见 */
const PRUNE_DIRS = ['node_modules', '.git', 'dist', '.venv', 'venv', '__pycache__'];

/**
 * 工作目录下的顶层子目录 → 仓库列表。
 * 每个目录即一个可编辑的「仓库」。
 */
export async function listRepositories(container, workdir) {
  if (!container || typeof workdir !== 'string' || !workdir.startsWith('/')) {
    throw new Error('缺少 container 或 workdir（须为容器内绝对路径）');
  }
  const { stdout, exitCode } = await execInContainer(
    container,
    `find ${shq(workdir)} -maxdepth 1 -mindepth 1 -type d -print`,
  );
  if (exitCode && exitCode !== 0 && !stdout) {
    throw new Error(`读取 ${workdir} 失败`);
  }
  const now = new Date().toISOString();
  return stdout
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((fullPath) => ({
      id: fullPath.slice(fullPath.lastIndexOf('/') + 1),
      owner: container,
      name: fullPath.slice(fullPath.lastIndexOf('/') + 1),
      description: `容器 ${container} · ${fullPath}`,
      language: 'Container',
      stars: 0,
      forks: 0,
      defaultBranch: 'container',
      updatedAt: now,
      source: 'docker',
    }));
}

/**
 * 仓库内全部文件相对路径（扁平列表，前端构建文件树）。
 * 使用 find + prune 跳过 PRUNE_DIRS。
 */
export async function getRepoFilePaths(container, repoRoot) {
  const prune = PRUNE_DIRS.map((d) => `-o -name ${shq(d)}`).join(' ');
  const cmd = `find ${shq(repoRoot)} \\( -name node_modules ${prune} \\) -prune -o -type f -print`;
  const { stdout, exitCode } = await execInContainer(container, cmd);
  if (exitCode && exitCode !== 0) {
    throw new Error(`遍历目录失败: ${repoRoot}`);
  }
  return stdout
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((fullPath) => fullPath.slice(repoRoot.length + 1));
}

/** 读取仓库内文件内容（utf-8） */
export async function readRepoFile(container, repoRoot, relPath) {
  const absPath = fileAbsPath(repoRoot, relPath);
  const files = await getArchiveEntries(container, absPath);
  const file = files[0];
  if (!file) throw new Error(`文件不存在或不可读: ${relPath}`);
  return file.content.toString('utf8');
}

/** 写入 / 新建仓库内文件 */
export async function writeRepoFile(container, repoRoot, relPath, content) {
  const absPath = fileAbsPath(repoRoot, relPath);
  const parentDir = absPath.slice(0, absPath.lastIndexOf('/'));
  await execInContainer(container, `mkdir -p ${shq(parentDir)}`);

  const tarStream = pack();
  tarStream.entry(
    { name: absPath.replace(/^\//, ''), size: Buffer.byteLength(content) },
    Buffer.from(content, 'utf8'),
  );
  tarStream.finalize();

  const containerObj = docker.getContainer(container);
  await containerObj.putArchive(tarStream, { path: '/' });
}

/** docker cp 语义读取：getArchive 返回的 tar 流 → 解出各文件内容 */
function getArchiveEntries(container, absPath) {
  return docker.getContainer(container).getArchive({ path: absPath }).then((tarStream) => {
    const extractor = extract();
    const files = [];
    return new Promise((resolve, reject) => {
      extractor.on('entry', (header, stream, next) => {
        const chunks = [];
        stream.on('data', (chunk) => chunks.push(chunk));
        stream.on('end', () => {
          files.push({ name: header.name, content: Buffer.concat(chunks) });
          next();
        });
        stream.resume();
      });
      extractor.on('finish', () => resolve(files));
      extractor.on('error', reject);
      tarStream.on('error', reject);
      tarStream.pipe(extractor);
    });
  });
}

/** 便捷：listRepositories + 仓库根路径的工厂函数 */
export function makeRepoPath(workdir, repoName) {
  return repoRootPath(workdir, repoName);
}
