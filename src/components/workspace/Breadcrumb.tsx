import { useWorkspace } from './workspaceContext';

/** 当前文件的路径面包屑 */
export default function Breadcrumb() {
  const { repo, activePath, openFiles } = useWorkspace();
  if (!activePath) return null;

  const isDirty = openFiles.find((f) => f.path === activePath)?.dirty ?? false;
  const segments = activePath.split('/');

  return (
    <div className="scrollbar-thin flex h-[30px] shrink-0 items-center overflow-x-auto border-b border-border-muted bg-canvas-subtle px-3 font-mono text-xs whitespace-nowrap text-fg-muted">
      <span className="font-semibold text-accent-fg">{repo?.name}</span>
      {segments.map((segment, index) => {
        const isLeaf = index === segments.length - 1;
        return (
          <span className="inline-flex items-center gap-1" key={`${index}-${segment}`}>
            <span className="mx-0.5 text-fg-subtle" aria-hidden="true">
              /
            </span>
            <span className={isLeaf ? 'text-fg-default' : ''}>{segment}</span>
            {isLeaf && isDirty && (
              <span className="h-2 w-2 rounded-full bg-attention-fg" title="有未保存的修改" />
            )}
          </span>
        );
      })}
    </div>
  );
}
