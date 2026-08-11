import { useMemo } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { css } from '@codemirror/lang-css';
import { cpp } from '@codemirror/lang-cpp';
import { html } from '@codemirror/lang-html';
import { javascript } from '@codemirror/lang-javascript';
import { json } from '@codemirror/lang-json';
import { markdown } from '@codemirror/lang-markdown';
import { python } from '@codemirror/lang-python';
import { githubLight } from '@uiw/codemirror-theme-github';
import type { Extension } from '@codemirror/state';

import { languageFromPath } from '../../utils/language';

const LANGUAGE_EXTENSIONS: Record<string, Extension> = {
  javascript: javascript({ jsx: true }),
  typescript: javascript({ typescript: true, jsx: true }),
  html: html(),
  css: css(),
  json: json(),
  markdown: markdown(),
  python: python(),
  c: cpp(),
  cpp: cpp(),
};

interface CodeEditorProps {
  path: string;
  value: string;
  onChange: (value: string) => void;
  /** 光标位置变化回调（行、列均从 1 开始） */
  onCursor?: (line: number, col: number) => void;
}

/** 基于 CodeMirror 6 的代码编辑器，按文件扩展名启用语法高亮 */
export default function CodeEditor({ path, value, onChange, onCursor }: CodeEditorProps) {
  const extensions = useMemo(() => {
    const ext = LANGUAGE_EXTENSIONS[languageFromPath(path)];
    return ext ? [ext] : [];
  }, [path]);

  return (
    <CodeMirror
      value={value}
      onChange={onChange}
      extensions={extensions}
      theme={githubLight}
      height="100%"
      style={{ height: '100%', overflow: 'hidden', fontSize: 14 }}
      onUpdate={(viewUpdate) => {
        const { selection, doc } = viewUpdate.state;
        const head = selection.main.head;
        const line = doc.lineAt(head);
        onCursor?.(line.number, head - line.from + 1);
      }}
    />
  );
}
