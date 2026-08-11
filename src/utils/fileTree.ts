import type { FileNode } from '../types/workspace';

/** 将 path（如 src/utils/foo.js）作为叶子节点插入文件树，缺失的目录自动创建 */
export function insertIntoTree(tree: FileNode[], path: string): void {
  const segments = path.split('/').filter(Boolean);
  if (segments.length === 0) return;

  let current = tree;
  segments.forEach((segment, index) => {
    const isLeaf = index === segments.length - 1;
    let child = current.find((n) => n.name === segment);
    if (!child) {
      child = { name: segment, path: segments.slice(0, index + 1).join('/'), type: isLeaf ? 'file' : 'dir' };
      if (!isLeaf) child.children = [];
      current.push(child);
    }
    if (!isLeaf) {
      if (child.type !== 'dir') child.type = 'dir';
      child.children ??= [];
      current = child.children;
    }
  });
}

/** 将文件按路径排序：目录在前，名称升序（与 GitHub 文件树一致，ASCII 大小写敏感） */
export function sortTree(nodes: FileNode[]): FileNode[] {
  const compare = (a: FileNode, b: FileNode): number => {
    if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
    if (a.name < b.name) return -1;
    if (a.name > b.name) return 1;
    return 0;
  };
  const sorted = [...nodes].sort(compare);
  for (const node of sorted) {
    if (node.children) node.children = sortTree(node.children);
  }
  return sorted;
}
