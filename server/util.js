/**
 * 安全工具：shell 引号转义与容器内路径校验。
 * 所有拼进 `sh -c` 的字符串都必须经过 shq()，防止注入到容器命令中。
 */

/** POSIX shell 单引号转义 */
export function shq(value) {
  return `'${String(value).replace(/'/g, `'\\''`)}'`;
}

/** 校验容器内路径安全：拒绝绝对路径（应传相对路径）、.. 路径穿越、引号与控制字符 */
export function assertSafeRelPath(path) {
  if (typeof path !== 'string' || path.length === 0) {
    throw new Error('路径不能为空');
  }
  if (path.startsWith('/') || path.startsWith('\\')) {
    throw new Error(`路径不能是绝对路径: ${path}`);
  }
  if (path.includes('\0')) {
    throw new Error('路径包含非法字符');
  }
  const segments = path.split(/[\\/]/);
  if (segments.some((s) => s === '..' || s === '')) {
    throw new Error(`路径包含非法片段: ${path}`);
  }
  if (/['"`$(){};&|<>*?\s]/.test(path)) {
    throw new Error(`路径包含非法字符: ${path}`);
  }
  return path;
}

/** 拼接仓库根目录的绝对路径（workdir + repoName），并校验 */
export function repoRootPath(workdir, repoName) {
  if (typeof workdir !== 'string' || !workdir.startsWith('/')) {
    throw new Error(`工作目录必须是容器内绝对路径: ${workdir}`);
  }
  assertSafeRelPath(repoName);
  return `${workdir.replace(/\/+$/, '')}/${repoName}`;
}

/** 拼接仓库内文件绝对路径 */
export function fileAbsPath(repoRoot, relPath) {
  assertSafeRelPath(relPath);
  return `${repoRoot}/${relPath}`;
}
