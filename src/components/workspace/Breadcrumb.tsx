import { useWorkspace } from './workspaceContext';
import './breadcrumb.css';

/** 当前文件的路径面包屑 */
export default function Breadcrumb() {
  const { repo, activePath, openFiles } = useWorkspace();
  if (!activePath) return null;

  const isDirty = openFiles.find((f) => f.path === activePath)?.dirty ?? false;
  const segments = activePath.split('/');

  return (
    <div className="breadcrumb">
      <span className="breadcrumb-root">{repo?.name}</span>
      {segments.map((segment, index) => {
        const isLeaf = index === segments.length - 1;
        return (
          <span className="breadcrumb-item" key={`${index}-${segment}`}>
            <span className="breadcrumb-sep" aria-hidden="true">
              /
            </span>
            <span className={isLeaf ? 'breadcrumb-leaf' : ''}>{segment}</span>
            {isLeaf && isDirty && (
              <span className="breadcrumb-dirty" title="有未保存的修改" />
            )}
          </span>
        );
      })}
    </div>
  );
}
