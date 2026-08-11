import { useEffect, useRef, useState } from 'react';

import type { FileNode } from '../../types/workspace';
import { useWorkspace } from './workspaceContext';

function ChevronRightIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M6.427 4.427a.75.75 0 0 1 1.06 0l4.5 4.5a.751.751 0 0 1 0 1.06l-4.5 4.5a.749.749 0 0 1-1.275-.326.749.749 0 0 1 .215-.734L10.189 8.5 6.427 4.78a.75.75 0 0 1 0-1.06Z" />
    </svg>
  );
}

function ChevronDownIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M12.78 5.22a.749.749 0 0 1 0 1.06l-4.25 4.25a.749.749 0 0 1-1.06 0L3.22 6.28a.749.749 0 1 1 1.06-1.06L8 8.939l3.72-3.719a.749.749 0 0 1 1.06 0Z" />
    </svg>
  );
}

function FolderIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M1.75 1A1.75 1.75 0 0 0 0 2.75v10.5C0 14.216.784 15 1.75 15h12.5A1.75 1.75 0 0 0 16 13.25v-8.5A1.75 1.75 0 0 0 14.25 3H7.5a.25.25 0 0 1-.2-.1l-.9-1.2C6.07 1.26 5.55 1 5 1H1.75Z" />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M2 1.75C2 .784 2.784 0 3.75 0h6.586c.464 0 .909.184 1.237.513l2.914 2.914c.329.328.513.773.513 1.237v9.586A1.75 1.75 0 0 1 13.25 16h-9.5A1.75 1.75 0 0 1 2 14.25Zm1.75-.25a.25.25 0 0 0-.25.25v12.5c0 .138.112.25.25.25h9.5a.25.25 0 0 0 .25-.25V6h-2.75A1.75 1.75 0 0 1 9 4.25V1.5Z" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M7.75 2a.75.75 0 0 1 .75.75V7h4.25a.75.75 0 0 1 0 1.5H8.5v4.25a.75.75 0 0 1-1.5 0V8.5H2.75a.75.75 0 0 1 0-1.5H7V2.75A.75.75 0 0 1 7.75 2Z" />
    </svg>
  );
}

interface TreeNodeProps {
  node: FileNode;
  depth: number;
}

function TreeNode({ node, depth }: TreeNodeProps) {
  const { expanded, toggleDir, openFile, activePath, openFiles } = useWorkspace();
  const isDir = node.type === 'dir';
  const isExpanded = expanded.has(node.path);
  const isActive = activePath === node.path;
  const isDirty = openFiles.find((f) => f.path === node.path)?.dirty ?? false;

  const onClick = () => {
    if (isDir) {
      toggleDir(node.path);
    } else {
      void openFile(node.path);
    }
  };

  return (
    <li>
      <div
        className={`flex h-7 cursor-pointer select-none items-center gap-1.5 rounded-md px-2 text-fg-default hover:bg-[rgba(208,215,222,0.4)] ${
          isActive ? 'bg-[rgba(208,215,222,0.6)] font-medium' : ''
        }`}
        style={{ paddingLeft: 8 + depth * 14 }}
        onClick={onClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') onClick();
        }}
      >
        <span className="inline-flex w-3 shrink-0 items-center text-fg-muted">
          {isDir && (isExpanded ? <ChevronDownIcon /> : <ChevronRightIcon />)}
        </span>
        <span className={`inline-flex shrink-0 items-center text-fg-muted ${isDir ? 'text-[#54aeff]' : ''}`}>
          {isDir ? <FolderIcon /> : <FileIcon />}
        </span>
        <span className="min-w-0 flex-1 truncate text-[13px]">{node.name}</span>
        {isDirty && <span className="h-2 w-2 shrink-0 rounded-full bg-success-fg" title="有未保存的修改" />}
      </div>
      {isDir && isExpanded && node.children && (
        <ul className="m-0 list-none p-0">
          {node.children.map((child) => (
            <TreeNode key={child.path} node={child} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

/** 新建文件内联输入框 */
function NewFileInput() {
  const { createFile, setCreatingFile, activePath, tree } = useWorkspace();
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // 新建文件默认放在当前文件所在目录（无则根目录）
  const baseDir = activePath ? activePath.slice(0, activePath.lastIndexOf('/') + 1) : '';

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const pathExists = (nodes: FileNode[], path: string): boolean =>
    nodes.some((n) => n.path === path || (n.children ? pathExists(n.children, path) : false));

  const commit = async () => {
    const name = value.trim();
    if (!name) return;
    const path = baseDir + name;
    if (pathExists(tree, path)) {
      setValue('');
      return;
    }
    try {
      await createFile(path);
    } catch {
      setValue('');
    }
  };

  return (
    <div className="flex flex-col gap-1 border-b border-border-muted px-3 py-2">
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') void commit();
          if (e.key === 'Escape') setCreatingFile(false);
        }}
        placeholder={baseDir ? `新建于 ${baseDir}，如 notes.md` : '新建于根目录，如 notes.md'}
        aria-label="新建文件名"
        className="h-7 rounded-md border border-accent-emphasis bg-canvas-default px-2 text-[13px] text-fg-default shadow-[0_0_0_3px_rgba(9,105,218,0.3)] outline-none placeholder:text-fg-subtle"
      />
      <span className="text-xs text-fg-muted">回车确认，Esc 取消</span>
    </div>
  );
}

/** 侧边栏：文件树 + 新建文件入口 */
export default function FileTree() {
  const { tree, creatingFile, setCreatingFile, repo } = useWorkspace();

  return (
    <>
      <div className="flex items-center justify-between border-b border-border-muted px-3 py-2.5 text-xs font-semibold tracking-wide text-fg-muted uppercase">
        <span>资源管理器</span>
        <button
          type="button"
          className="flex h-[22px] w-[22px] cursor-pointer items-center justify-center rounded text-fg-muted hover:bg-[rgba(140,149,159,0.2)] hover:text-fg-default"
          onClick={() => setCreatingFile((c) => !c)}
          aria-label="新建文件"
          title="新建文件"
        >
          <PlusIcon />
        </button>
      </div>

      {creatingFile && <NewFileInput />}

      <ul className="m-0 list-none pt-1 pb-3">
        {tree.map((node) => (
          <TreeNode key={node.path} node={node} depth={0} />
        ))}
      </ul>

      {repo && tree.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-2 py-6 text-center text-fg-muted">
          <p className="text-xs">仓库为空，点击右上角 + 新建文件</p>
        </div>
      )}
    </>
  );
}
