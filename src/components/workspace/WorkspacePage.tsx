import { useEffect, useState } from 'react';

import { useDockerConnection } from '../../services/dockerConnection';
import Breadcrumb from './Breadcrumb';
import CodeEditor from './CodeEditor';
import EditorTabs from './EditorTabs';
import FileTree from './FileTree';
import RepoHeader from './RepoHeader';
import StatusBar from './StatusBar';
import TerminalPanel from './TerminalPanel';
import { useWorkspace, WorkspaceProvider } from './workspaceContext';
import './workspace.css';

function WorkspaceInner() {
  const {
    repo,
    loading,
    error,
    activePath,
    openFiles,
    updateContent,
    saveFile,
    cursor,
    setCursor,
  } = useWorkspace();

  const dockerConnected = useDockerConnection() !== null;
  const [showTerminal, setShowTerminal] = useState(false);
  const activeFile = openFiles.find((f) => f.path === activePath) ?? null;

  // Ctrl+S / Cmd+S 保存当前文件
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (activePath) void saveFile(activePath);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePath, saveFile]);

  if (loading) {
    return <div className="workspace-status-page">正在加载工作区…</div>;
  }

  if (error || !repo) {
    return <div className="workspace-status-page workspace-status-error">{error}</div>;
  }

  return (
    <div className="workspace">
      <RepoHeader />
      <div className="workspace-body">
        <aside className="workspace-sidebar">
          <FileTree />
        </aside>
        <main className="workspace-main">
          <EditorTabs />
          <Breadcrumb />
          <div className="editor-pane">
            {activeFile ? (
              <CodeEditor
                path={activeFile.path}
                value={activeFile.content}
                onChange={(value) => updateContent(activeFile.path, value)}
                onCursor={(line, col) => setCursor({ line, col })}
              />
            ) : (
              <div className="empty-state">
                <p>从左侧文件树选择一个文件开始编辑</p>
                {dockerConnected ? (
                  <p className="text-small text-muted">当前编辑的是容器 {repo.containerName} 内的文件</p>
                ) : (
                  <p className="text-small text-muted">
                    提示：修改代码后按 Ctrl+S 保存，刷新页面内容依然保留
                  </p>
                )}
              </div>
            )}
          </div>
          {showTerminal && dockerConnected && <TerminalPanel onClose={() => setShowTerminal(false)} />}
          <StatusBar
            cursor={cursor}
            showTerminalToggle={dockerConnected}
            terminalOpen={showTerminal}
            onToggleTerminal={() => setShowTerminal((v) => !v)}
          />
        </main>
      </div>
    </div>
  );
}

export default function WorkspacePage() {
  return (
    <WorkspaceProvider>
      <WorkspaceInner />
    </WorkspaceProvider>
  );
}
