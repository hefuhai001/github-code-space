import { useState } from 'react';
import { Link } from 'react-router-dom';

import { useWorkspace } from './workspaceContext';

function BranchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M9.5 3.25a2.25 2.25 0 1 1 3 2.122V6A2.5 2.5 0 0 1 10 8.5H6a1 1 0 0 0-1 1v1.128a2.251 2.251 0 1 1-1.5 0V5.372a2.25 2.25 0 1 1 1.5 0v1.836A2.493 2.493 0 0 1 6 7h4a1 1 0 0 0 1-1v-.628A2.25 2.25 0 0 1 9.5 3.25Zm-6 0a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Zm8.25-.75a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Z" />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Zm0 2.445L6.615 5.5a.75.75 0 0 1-.564.41l-3.097.45 2.24 2.184a.75.75 0 0 1 .216.664l-.528 3.084 2.769-1.456a.75.75 0 0 1 .698 0l2.77 1.456-.53-3.084a.75.75 0 0 1 .216-.664l2.24-2.183-3.096-.45a.75.75 0 0 1-.564-.41L8 2.694Z" />
    </svg>
  );
}

function ForkIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M5 5.372v.878c0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75v-.878a2.25 2.25 0 1 1 1.5 0v.878a2.25 2.25 0 0 1-2.25 2.25h-1.5v2.128a2.251 2.251 0 1 1-1.5 0V8.5h-1.5A2.25 2.25 0 0 1 3.5 6.25v-.878a2.25 2.25 0 1 1 1.5 0ZM5 3.25a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Zm6.75.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm-3 8.75a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Z" />
    </svg>
  );
}

const FAKE_BRANCHES = ['main', 'dev', 'feature/new-editor'];

/** 仓库信息条：分支选择、Star/Fork、保存 */
export default function RepoHeader() {
  const { repo, saveAll, saving, openFiles, setCreatingFile } = useWorkspace();
  const [starred, setStarred] = useState(false);
  const [forked, setForked] = useState(false);
  const [branch, setBranch] = useState(repo?.defaultBranch ?? 'main');

  if (!repo) return null;
  const dirtyCount = openFiles.filter((f) => f.dirty).length;
  const isDocker = repo.source === 'docker';

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-default bg-canvas-subtle px-4 py-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <Link to="/" className="text-xs whitespace-nowrap text-fg-muted">
          ← 返回仓库列表
        </Link>
        <span className="truncate text-base whitespace-nowrap">
          <Link to="/">{repo.owner}</Link> /{' '}
          <strong>
            <Link to="/">{repo.name}</Link>
          </strong>
        </span>
        {isDocker ? (
          <span
            className="rounded-full border border-success-emphasis/40 bg-success-subtle px-2 text-xs leading-[22px] whitespace-nowrap text-success-fg"
            title={`容器 ${repo.containerName ?? ''}`}
          >
            容器
          </span>
        ) : (
          <>
            <span className="rounded-full border border-border-default bg-[#eaeef2] px-2 text-xs leading-[22px] whitespace-nowrap text-fg-muted">
              {repo.defaultBranch}
            </span>
            <span className="text-xs text-fg-muted">公开</span>
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {!isDocker && (
          <>
            <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border-default bg-btn-bg px-2.5 text-fg-default">
              <BranchIcon />
              <select
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                aria-label="选择分支"
                className="cursor-pointer border-none bg-transparent font-inherit text-inherit outline-none"
              >
                {FAKE_BRANCHES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              className={`btn ${starred ? 'border-accent-fg/40 bg-accent-subtle text-accent-fg hover:bg-[#b6e3ff]' : ''}`}
              onClick={() => setStarred((s) => !s)}
              aria-pressed={starred}
            >
              <StarIcon />
              <span>{starred ? `已收藏 ${repo.stars + 1}` : `收藏 ${repo.stars}`}</span>
            </button>

            <button
              type="button"
              className={`btn ${forked ? 'border-accent-fg/40 bg-accent-subtle text-accent-fg hover:bg-[#b6e3ff]' : ''}`}
              onClick={() => setForked((f) => !f)}
              aria-pressed={forked}
            >
              <ForkIcon />
              <span>{forked ? `已 Fork ${repo.forks + 1}` : `Fork ${repo.forks}`}</span>
            </button>
          </>
        )}

        <button type="button" className="btn" onClick={() => setCreatingFile(true)}>
          <span aria-hidden="true">＋</span> 新建文件
        </button>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => void saveAll()}
          disabled={saving || dirtyCount === 0}
        >
          {saving ? '保存中…' : dirtyCount > 0 ? `保存 (${dirtyCount})` : '已是最新'}
        </button>
      </div>
    </div>
  );
}
