import { useWorkspace } from './workspaceContext';
import './statusBar.css';

interface StatusBarProps {
  cursor: { line: number; col: number } | null;
  /** 是否展示终端开关（Docker 模式） */
  showTerminalToggle?: boolean;
  terminalOpen?: boolean;
  onToggleTerminal?: () => void;
}

function BranchIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M9.5 3.25a2.25 2.25 0 1 1 3 2.122V6A2.5 2.5 0 0 1 10 8.5H6a1 1 0 0 0-1 1v1.128a2.251 2.251 0 1 1-1.5 0V5.372a2.25 2.25 0 1 1 1.5 0v1.836A2.493 2.493 0 0 1 6 7h4a1 1 0 0 0 1-1v-.628A2.25 2.25 0 0 1 9.5 3.25Zm-6 0a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Zm8.25-.75a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Z" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z" />
    </svg>
  );
}

/** 编辑器底部状态栏：分支、文件统计、光标位置、保存状态 */
export default function StatusBar({ cursor, showTerminalToggle, terminalOpen, onToggleTerminal }: StatusBarProps) {
  const { repo, openFiles, saving, saveStatus } = useWorkspace();
  const dirtyCount = openFiles.filter((f) => f.dirty).length;

  return (
    <footer className="status-bar">
      <div className="status-bar-left">
        <span className="status-item" title="当前分支">
          <BranchIcon />
          {repo?.defaultBranch ?? 'main'}
        </span>
        <span className="status-sep" />
        <span className="status-item">{openFiles.length} 个已打开文件</span>
        {dirtyCount > 0 && (
          <span className="status-item status-dirty" title="未保存的修改">
            {dirtyCount} 个未保存
          </span>
        )}
      </div>
      <div className="status-bar-right">
        {showTerminalToggle && onToggleTerminal && (
          <>
            <button
              type="button"
              className={`status-terminal-toggle ${terminalOpen ? 'active' : ''}`}
              onClick={onToggleTerminal}
              title={terminalOpen ? '关闭终端' : '打开终端'}
            >
              终端
            </button>
            <span className="status-sep" />
          </>
        )}
        {cursor && (
          <span className="status-item status-cursor">
            行 {cursor.line}，列 {cursor.col}
          </span>
        )}
        <span className="status-sep" />
        <span
          className={`status-item status-save ${saving ? 'status-save-spinner' : ''} ${
            saveStatus?.includes('失败') ? 'status-save-error' : ''
          }`}
        >
          {saving && <span className="spinner" aria-hidden="true" />}
          {!saving && saveStatus?.includes('已保存') && <CheckIcon />}
          {saveStatus ?? (dirtyCount > 0 ? '有未保存的修改，按 Ctrl+S 保存' : '所有修改已保存')}
        </span>
      </div>
    </footer>
  );
}
