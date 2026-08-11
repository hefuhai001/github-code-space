import { useEffect, useState } from 'react';

import { resetWorkspaceService } from '../services';
import {
  configureDockerConnection,
  useDockerConnection,
} from '../services/dockerConnection';

interface ContainerInfo {
  id: string;
  name: string;
  image: string;
  status: string;
}

interface HealthInfo {
  ok: boolean;
  docker?: boolean;
  error?: string;
}

function ServerIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M1.75 1A1.75 1.75 0 0 0 0 2.75v10.5C0 14.216.784 15 1.75 15h12.5A1.75 1.75 0 0 0 16 13.25V2.75A1.75 1.75 0 0 0 14.25 1ZM1.75 2.5h12.5a.25.25 0 0 1 .25.25v4.5a.25.25 0 0 1-.25.25H1.75a.25.25 0 0 1-.25-.25v-4.5a.25.25 0 0 1 .25-.25Zm0 8h12.5a.25.25 0 0 1 .25.25v2.5a.25.25 0 0 1-.25.25H1.75a.25.25 0 0 1-.25-.25v-2.5a.25.25 0 0 1 .25-.25Z" />
      <path d="M4 4.5A.5.5 0 0 1 4.5 4h1a.5.5 0 0 1 0 1h-1a.5.5 0 0 1-.5-.5Zm4 0a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 0 1h-1a.5.5 0 0 1-.5-.5Zm-4 5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 0 1h-1a.5.5 0 0 1-.5-.5Z" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.749.749 0 0 1 1.275.326.749.749 0 0 1-.215.734L9.06 8l3.22 3.22a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L8 9.06l-3.22 3.22a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06Z" />
    </svg>
  );
}

/** Header 中的「连接服务器」按钮 + 连接弹窗 */
export default function DockerConnect() {
  const connection = useDockerConnection();
  const [open, setOpen] = useState(false);

  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [containers, setContainers] = useState<ContainerInfo[]>([]);
  const [container, setContainer] = useState(connection?.container ?? '');
  const [workdir, setWorkdir] = useState(connection?.workdir ?? '/workspace');
  const [shell, setShell] = useState(connection?.shell ?? 'sh');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    setError(null);
    try {
      const h = (await (await fetch('/api/health')).json()) as HealthInfo;
      setHealth(h);
    } catch (e) {
      setHealth({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
    try {
      const list = (await (await fetch('/api/containers')).json()) as ContainerInfo[];
      setContainers(list);
      setContainer((prev) => prev || list[0]?.name || '');
    } catch (e) {
      setContainers([]);
      setHealth(() => ({
        ok: false,
        error: `无法获取容器列表: ${e instanceof Error ? e.message : String(e)}`,
      }));
    }
  };

  useEffect(() => {
    if (open) void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const connect = async () => {
    if (!container) {
      setError('请先选择容器');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/containers/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ container }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data?.error ?? `连接失败 HTTP ${res.status}`);
      configureDockerConnection({
        container,
        workdir: workdir.trim() || '/workspace',
        shell: shell.trim() || 'sh',
      });
      resetWorkspaceService();
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const disconnect = () => {
    configureDockerConnection(null);
    resetWorkspaceService();
    setOpen(false);
  };

  return (
    <>
      {connection ? (
        <button
          type="button"
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-success-emphasis/40 bg-success-subtle px-3 text-[13px] font-medium text-success-fg hover:bg-[#b6e7c1]"
          onClick={() => setOpen(true)}
          title={`已连接容器 ${connection.container}，点击管理`}
        >
          <span className="h-2 w-2 rounded-full bg-success-emphasis" aria-hidden="true" />
          {connection.container}
        </button>
      ) : (
        <button type="button" className="btn" onClick={() => setOpen(true)}>
          <ServerIcon />
          连接服务器
        </button>
      )}

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(31,35,40,0.5)] p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-[460px] overflow-y-auto rounded-lg border border-border-default bg-canvas-default shadow-[0_8px_24px_rgba(66,74,83,0.12),0_8px_16px_rgba(66,74,83,0.12)]"
            role="dialog"
            aria-label="连接 Docker 容器"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border-muted p-4">
              <h3 className="m-0 text-base">连接 Docker 容器</h3>
              <button
                type="button"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-fg-muted hover:bg-canvas-subtle"
                onClick={() => setOpen(false)}
                aria-label="关闭"
              >
                <CloseIcon />
              </button>
            </div>

            <div className="flex flex-col gap-3.5 p-4">
              <div className="flex items-center gap-2">
                {health === null && <span className="text-xs text-fg-muted">检查后端服务…</span>}
                {health && (
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                      health.ok ? 'bg-success-emphasis' : 'bg-danger-fg'
                    }`}
                    aria-hidden="true"
                  />
                )}
                {health?.ok && <span className="text-xs">后端服务正常 · Docker daemon 可达</span>}
                {health && !health.ok && (
                  <span className="text-xs text-danger-fg">
                    后端/daemon 不可达：{health.error ?? '未知错误'}
                  </span>
                )}
              </div>

              <label className="flex flex-col gap-1.5 text-[13px] font-medium">
                <span>运行中的容器</span>
                <div className="flex gap-2">
                  <select
                    value={container}
                    onChange={(e) => setContainer(e.target.value)}
                    disabled={containers.length === 0}
                    className="h-8 flex-1 rounded-md border border-border-default bg-canvas-default px-2.5 text-sm text-fg-default outline-none focus:border-accent-emphasis focus:ring-3 focus:ring-accent-emphasis/30"
                  >
                    {containers.length === 0 && <option value="">（未获取到容器）</option>}
                    {containers.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name} · {c.image}
                      </option>
                    ))}
                  </select>
                  <button type="button" className="btn" onClick={() => void refresh()}>
                    刷新
                  </button>
                </div>
              </label>

              <label className="flex flex-col gap-1.5 text-[13px] font-medium">
                <span>工作目录（其下子目录将映射为仓库）</span>
                <input
                  type="text"
                  value={workdir}
                  onChange={(e) => setWorkdir(e.target.value)}
                  placeholder="/workspace"
                  className="h-8 rounded-md border border-border-default bg-canvas-default px-2.5 text-sm text-fg-default outline-none focus:border-accent-emphasis focus:ring-3 focus:ring-accent-emphasis/30"
                />
              </label>

              <label className="flex flex-col gap-1.5 text-[13px] font-medium">
                <span>终端 shell</span>
                <input
                  type="text"
                  value={shell}
                  onChange={(e) => setShell(e.target.value)}
                  placeholder="sh"
                  className="h-8 rounded-md border border-border-default bg-canvas-default px-2.5 text-sm text-fg-default outline-none focus:border-accent-emphasis focus:ring-3 focus:ring-accent-emphasis/30"
                />
              </label>

              {error && (
                <div className="rounded-md border border-[#ffc1c0] bg-[#ffebe9] px-3 py-2.5 text-sm text-danger-fg">
                  {error}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-border-muted px-4 py-3">
              {connection && (
                <button type="button" className="btn btn-danger" onClick={disconnect}>
                  断开连接
                </button>
              )}
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void connect()}
                disabled={busy}
              >
                {busy ? '连接中…' : '连接'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
