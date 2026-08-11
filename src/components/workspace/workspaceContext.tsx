import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import { useParams } from 'react-router-dom';

import { getWorkspaceService } from '../../services';
import type { FileNode, OpenFile, Repository } from '../../types/workspace';

interface Cursor {
  line: number;
  col: number;
}

interface WorkspaceContextValue {
  repo: Repository | null;
  tree: FileNode[];
  loading: boolean;
  error: string | null;
  openFiles: OpenFile[];
  activePath: string | null;
  expanded: Set<string>;
  saving: boolean;
  saveStatus: string | null;
  cursor: Cursor | null;
  openFile: (path: string) => Promise<void>;
  closeTab: (path: string) => void;
  activateTab: (path: string) => void;
  updateContent: (path: string, content: string) => void;
  saveFile: (path: string) => Promise<void>;
  saveAll: () => Promise<void>;
  toggleDir: (path: string) => void;
  createFile: (path: string) => Promise<void>;
  setCursor: (cursor: Cursor | null) => void;
  /** 触发侧边栏「新建文件」内联输入框 */
  setCreatingFile: Dispatch<SetStateAction<boolean>>;
  creatingFile: boolean;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { repoId } = useParams<{ repoId: string }>();
  const service = useMemo(() => getWorkspaceService(), []);

  const [repo, setRepo] = useState<Repository | null>(null);
  const [tree, setTree] = useState<FileNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openFiles, setOpenFiles] = useState<OpenFile[]>([]);
  const [activePath, setActivePath] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [cursor, setCursor] = useState<Cursor | null>(null);
  const [creatingFile, setCreatingFile] = useState(false);

  // 加载仓库元信息与文件树
  useEffect(() => {
    if (!repoId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setOpenFiles([]);
    setActivePath(null);
    setSaveStatus(null);

    Promise.all([service.listRepositories(), service.getFileTree(repoId)])
      .then(([repos, tree]) => {
        if (cancelled) return;
        const found = repos.find((r) => r.id === repoId);
        if (!found) throw new Error(`仓库不存在: ${repoId}`);
        setRepo(found);
        setTree(tree);
        // 默认展开所有顶层目录
        setExpanded(
          new Set(tree.filter((n) => n.type === 'dir').map((n) => n.path)),
        );
        setLoading(false);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : String(e));
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [repoId, service]);

  const openFile = useCallback(
    async (path: string) => {
      if (!repoId) return;
      setActivePath(path);
      if (openFiles.some((f) => f.path === path)) return;
      try {
        const content = await service.readFile(repoId, path);
        setOpenFiles((prev) =>
          prev.some((f) => f.path === path) ? prev : [...prev, { path, content, dirty: false }],
        );
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : String(e));
      }
    },
    [repoId, service, openFiles],
  );

  const activateTab = useCallback((path: string) => {
    setActivePath(path);
  }, []);

  const closeTab = useCallback(
    (path: string) => {
      setOpenFiles((prev) => prev.filter((f) => f.path !== path));
      setActivePath((prev) => {
        if (prev !== path) return prev;
        const remaining = openFiles.filter((f) => f.path !== path);
        const last = remaining[remaining.length - 1];
        return last ? last.path : null;
      });
    },
    [openFiles],
  );

  const updateContent = useCallback((path: string, content: string) => {
    setSaveStatus(null);
    setOpenFiles((prev) =>
      prev.map((f) => (f.path === path ? { ...f, content, dirty: true } : f)),
    );
  }, []);

  const saveFile = useCallback(
    async (path: string) => {
      if (!repoId) return;
      const file = openFiles.find((f) => f.path === path);
      if (!file) return;
      setSaving(true);
      setSaveStatus(`正在保存 ${file.path} …`);
      try {
        await service.writeFile(repoId, path, file.content);
        setOpenFiles((prev) =>
          prev.map((f) => (f.path === path ? { ...f, dirty: false } : f)),
        );
        setSaveStatus('已保存');
      } catch (e: unknown) {
        setSaveStatus(`保存失败：${e instanceof Error ? e.message : String(e)}`);
      } finally {
        setSaving(false);
      }
    },
    [repoId, service, openFiles],
  );

  const saveAll = useCallback(async () => {
    if (!repoId) return;
    const dirty = openFiles.filter((f) => f.dirty);
    if (dirty.length === 0) {
      setSaveStatus('没有需要保存的修改');
      return;
    }
    setSaving(true);
    setSaveStatus(`正在保存 ${dirty.length} 个文件…`);
    try {
      for (const file of dirty) {
        await service.writeFile(repoId, file.path, file.content);
      }
      setOpenFiles((prev) => prev.map((f) => (f.dirty ? { ...f, dirty: false } : f)));
      setSaveStatus('已保存');
    } catch (e: unknown) {
      setSaveStatus(`保存失败：${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setSaving(false);
    }
  }, [repoId, service, openFiles]);

  const toggleDir = useCallback((path: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  }, []);

  const createFile = useCallback(
    async (path: string) => {
      if (!repoId) return;
      await service.createFile(repoId, path);
      // 刷新文件树以包含新文件，并展开其父目录
      const nextTree = await service.getFileTree(repoId);
      setTree(nextTree);
      const parent = path.split('/').slice(0, -1);
      if (parent.length > 0) {
        setExpanded((prev) => {
          const next = new Set(prev);
          let acc = '';
          for (const segment of parent) {
            acc = acc ? `${acc}/${segment}` : segment;
            next.add(acc);
          }
          return next;
        });
      }
      await openFile(path);
      setCreatingFile(false);
    },
    [repoId, service, openFile],
  );

  const value: WorkspaceContextValue = {
    repo,
    tree,
    loading,
    error,
    openFiles,
    activePath,
    expanded,
    saving,
    saveStatus,
    cursor,
    openFile,
    closeTab,
    activateTab,
    updateContent,
    saveFile,
    saveAll,
    toggleDir,
    createFile,
    setCursor,
    setCreatingFile,
    creatingFile,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace 必须在 WorkspaceProvider 内使用');
  }
  return ctx;
}
