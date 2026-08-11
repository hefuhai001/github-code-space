import { useRef } from 'react';

import { useWorkspace } from './workspaceContext';
import './editorTabs.css';

function CloseIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.749.749 0 0 1 1.275.326.749.749 0 0 1-.215.734L9.06 8l3.22 3.22a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L8 9.06l-3.22 3.22a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06Z" />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M2 1.75C2 .784 2.784 0 3.75 0h6.586c.464 0 .909.184 1.237.513l2.914 2.914c.329.328.513.773.513 1.237v9.586A1.75 1.75 0 0 1 13.25 16h-9.5A1.75 1.75 0 0 1 2 14.25Zm1.75-.25a.25.25 0 0 0-.25.25v12.5c0 .138.112.25.25.25h9.5a.25.25 0 0 0 .25-.25V6h-2.75A1.75 1.75 0 0 1 9 4.25V1.5Z" />
    </svg>
  );
}

function baseName(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1);
}

/** 已打开文件的标签页栏 */
export default function EditorTabs() {
  const { openFiles, activePath, activateTab, closeTab } = useWorkspace();
  const scrollRef = useRef<HTMLDivElement>(null);

  if (openFiles.length === 0) {
    return (
      <div className="editor-tabs editor-tabs-empty">
        <span className="text-muted text-small">未打开文件</span>
      </div>
    );
  }

  return (
    <div className="editor-tabs" role="tablist" aria-label="已打开的文件">
      <div className="editor-tabs-scroll" ref={scrollRef}>
        {openFiles.map((file) => {
          const isActive = file.path === activePath;
          return (
            <div
              key={file.path}
              role="tab"
              aria-selected={isActive}
              className={`editor-tab ${isActive ? 'editor-tab-active' : ''}`}
              onClick={() => activateTab(file.path)}
              title={file.path}
            >
              <span className="editor-tab-icon">
                <FileIcon />
              </span>
              <span className="editor-tab-name">{baseName(file.path)}</span>
              {file.dirty && <span className="editor-tab-dirty" title="有未保存的修改" />}
              <button
                type="button"
                className="editor-tab-close"
                aria-label={`关闭 ${file.path}`}
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(file.path);
                }}
              >
                <CloseIcon />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
