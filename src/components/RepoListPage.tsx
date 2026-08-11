import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import { getWorkspaceService } from '../services';
import { useDockerConnection } from '../services/dockerConnection';
import type { Repository } from '../types/workspace';

/** 主流语言对应的 GitHub 语言标签颜色 */
const LANGUAGE_COLORS: Record<string, string> = {
  JavaScript: '#f1e05a',
  HTML: '#e34c26',
  Python: '#3572a5',
  TypeScript: '#3178c6',
  CSS: '#663399',
  Java: '#b07219',
  Go: '#00add8',
  Rust: '#dea584',
};

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return '刚刚更新';
  if (minutes < 60) return `${minutes} 分钟前更新`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前更新`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} 天前更新`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} 个月前更新`;
  return `${Math.floor(months / 12)} 年前更新`;
}

function StarIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z" />
    </svg>
  );
}

function ForkIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M5 5.372v.878c0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75v-.878a2.25 2.25 0 1 1 1.5 0v.878a2.25 2.25 0 0 1-2.25 2.25h-1.5v2.128a2.251 2.251 0 1 1-1.5 0V8.5h-1.5A2.25 2.25 0 0 1 3.5 6.25v-.878a2.25 2.25 0 1 1 1.5 0ZM5 3.25a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Zm6.75.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm-3 8.75a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Z" />
    </svg>
  );
}

export default function RepoListPage() {
  const [repos, setRepos] = useState<Repository[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dockerConnected = useDockerConnection() !== null;
  const query = (searchParams.get('q') ?? '').trim().toLowerCase();

  useEffect(() => {
    getWorkspaceService()
      .listRepositories()
      .then(setRepos)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, [dockerConnected]);

  const filtered = (repos ?? []).filter(
    (r) =>
      query === '' ||
      r.name.toLowerCase().includes(query) ||
      r.description.toLowerCase().includes(query) ||
      r.owner.toLowerCase().includes(query),
  );

  return (
    <div className="mx-auto max-w-[1012px] px-4">
      <div className="mb-2 mt-6 flex items-center justify-between gap-4">
        <h2 className="m-0 text-xl font-semibold">仓库</h2>
        <span className="text-xs text-fg-muted">
          {repos?.length ?? '…'} {dockerConnected ? '个容器目录' : '个示例仓库'}
        </span>
      </div>

      {error && (
        <div className="mt-4 mb-4 rounded-md border border-[#ffc1c0] bg-[#ffebe9] px-4 py-3 text-danger-fg">
          加载失败：{error}
        </div>
      )}

      {repos === null && !error && <div className="text-fg-muted">加载中…</div>}

      {repos !== null && filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-fg-muted">
          <p>没有找到与「{query}」匹配的仓库</p>
          <Link to="/">清除搜索</Link>
        </div>
      )}

      <ul className="m-0 mb-12 list-none overflow-hidden rounded-lg border border-border-default p-0">
        {filtered.map((repo) => (
          <li
            key={repo.id}
            className="flex items-center justify-between gap-4 border-b border-border-muted p-4 hover:bg-canvas-subtle last:border-b-0"
          >
            <div className="min-w-0">
              <h3 className="mb-1 text-base font-medium">
                <Link to={`/repo/${repo.id}`}>
                  {repo.owner} / <strong>{repo.name}</strong>
                </Link>
              </h3>
              <p className="mb-2.5 truncate text-fg-muted">{repo.description}</p>
              <div className="flex items-center gap-4 text-xs text-fg-muted">
                {repo.source === 'docker' ? (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: '#1f883d' }} />
                    容器 · {repo.containerName ?? 'Docker'}
                  </span>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: LANGUAGE_COLORS[repo.language] ?? '#8b949e' }}
                      />
                      {repo.language}
                    </span>
                    <span className="inline-flex items-center gap-1" title="Star">
                      <StarIcon />
                      {repo.stars}
                    </span>
                    <span className="inline-flex items-center gap-1" title="Fork">
                      <ForkIcon />
                      {repo.forks}
                    </span>
                  </>
                )}
                <span className="text-fg-muted">{relativeTime(repo.updatedAt)}</span>
              </div>
            </div>
            <button type="button" className="btn" onClick={() => navigate(`/repo/${repo.id}`)}>
              打开编辑器
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
