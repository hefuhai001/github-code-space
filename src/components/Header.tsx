import { useNavigate, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import DockerConnect from './DockerConnect';

function Mark() {
  return (
    <svg width="28" height="28" viewBox="0 0 48 48" aria-hidden="true">
      <rect width="48" height="48" rx="10" fill="#24292f" />
      <g fill="none" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round">
        <circle cx="15" cy="14" r="4.6" />
        <circle cx="15" cy="34" r="4.6" />
        <circle cx="33" cy="24" r="4.6" />
        <path d="M15 18.6v10.8" />
        <path d="M33 28.6c0 4.2-3 5.4-6 5.4h-3.5" />
        <path d="M33 19.4c0-4.2-3-5.4-6-5.4h-3.5" />
      </g>
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M10.68 11.74a6 6 0 0 1-7.922-8.982 6 6 0 0 1 8.982 7.922l3.04 3.04a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215ZM11.5 7a4.499 4.499 0 1 0-8.997 0A4.499 4.499 0 0 0 11.5 7Z" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 16a2 2 0 0 0 1.985-1.75c.017-.137-.097-.25-.235-.25h-3.5c-.138 0-.252.113-.235.25A2 2 0 0 0 8 16Z" />
      <path d="M8 1.5A3.5 3.5 0 0 0 4.5 5v2.947c0 .346-.102.683-.294.97l-1.703 2.556a.018.018 0 0 0-.003.01l.001.006c0 .002.002.004.004.006l.007.005H13.49l.007-.005.004-.006.001-.006a.018.018 0 0 0-.003-.01l-1.703-2.557a1.745 1.745 0 0 1-.294-.97V5A3.5 3.5 0 0 0 8 1.5Z" />
    </svg>
  );
}

/** 顶部导航栏：logo + 搜索 + 装饰性导航链接 + 连接服务器入口 */
export default function Header() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') ?? '');

  const doSearch = () => {
    const q = query.trim();
    navigate(q ? `/?q=${encodeURIComponent(q)}` : '/');
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    doSearch();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border-default bg-canvas-default">
      <div className="mx-auto flex h-14 max-w-[1280px] items-center gap-4 px-4">
        <div className="flex items-center gap-6">
          <a className="flex items-center gap-2 text-base font-semibold text-fg-default hover:no-underline" href="/" aria-label="GitHub Space 首页">
            <Mark />
            <span className="tracking-tight">GitHub Space</span>
          </a>
          <nav className="hidden items-center gap-4 md:flex" aria-label="主导航">
            <a className="text-sm font-medium text-fg-default hover:text-accent-fg hover:no-underline" href="/">
              仓库
            </a>
            <a className="text-sm font-medium text-fg-default hover:text-accent-fg hover:no-underline" href="/">
              代码
            </a>
            <a className="text-sm font-medium text-fg-default hover:text-accent-fg hover:no-underline" href="/">
              问题
            </a>
            <a className="text-sm font-medium text-fg-default hover:text-accent-fg hover:no-underline" href="/">
              帮助
            </a>
          </nav>
        </div>

        <form className="mx-auto flex max-w-[440px] flex-1 items-center gap-1.5" role="search" onSubmit={submit}>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                doSearch();
              }
            }}
            placeholder="搜索仓库…"
            aria-label="搜索仓库"
            className="h-8 min-w-0 flex-1 rounded-md border border-border-muted bg-canvas-subtle px-3 text-sm text-fg-default outline-none transition-[border-color,box-shadow] duration-100 placeholder:text-fg-subtle focus:border-accent-emphasis focus:bg-canvas-default focus:ring-3 focus:ring-accent-emphasis/30"
          />
          <button
            type="submit"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border-muted bg-canvas-subtle text-fg-muted hover:bg-btn-hover hover:text-accent-fg"
            aria-label="搜索"
            title="搜索"
          >
            <SearchIcon />
          </button>
        </form>

        <div className="flex items-center gap-3">
          <DockerConnect />
          <button
            type="button"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-fg-default hover:bg-canvas-subtle"
            aria-label="通知"
          >
            <BellIcon />
          </button>
          <span className="flex h-7 w-7 select-none items-center justify-center rounded-full bg-[#8957e5] text-xs font-semibold text-white" aria-hidden="true">
            GS
          </span>
        </div>
      </div>
    </header>
  );
}
