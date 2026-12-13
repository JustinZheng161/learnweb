import { useEffect, useRef, useState } from 'react';
import MDEditor from '@uiw/react-md-editor/common';

// Reuse the same load for all editor instances in a page. Failure only affects
// optional syntax colors, not the editor, live preview, or saved Markdown.
let fullGrammar: Promise<unknown> | undefined;
function loadFullGrammar() {
  return (fullGrammar ??= import('./FullMarkdownGrammar'));
}

function needsFullGrammar(root: HTMLElement) {
  // The UIW common Prism plugin adds language-NAME to the enclosing pre when it
  // recognizes a fenced block. Check actual parsed blocks, not backticks found
  // in source text, and preserve the plugin's diff-NAME convention.
  const blocks = root.querySelectorAll('.w-md-editor-preview pre > code[class*="language-"]');
  return Array.from(blocks).some((block) => {
    const language = Array.from(block.classList)
      .find((name) => name.startsWith('language-'))?.slice('language-'.length).toLowerCase();
    if (!language) return false;
    const normalized = language.startsWith('diff-') ? language.split('-')[1] : language;
    return !block.parentElement?.classList.contains('language-' + normalized);
  });
}

export default function MarkdownEditor({ value, onChange }: {
  value: string;
  onChange: (value: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'common' | 'expanded' | 'unavailable'>('common');

  useEffect(() => {
    const editor = root.current;
    if (!editor) return;
    let live = true;
    let requested = false;
    const check = () => {
      if (requested || !needsFullGrammar(editor)) return;
      requested = true;
      observer.disconnect();
      void loadFullGrammar().then(
        () => { if (live) setState('expanded'); },
        () => { if (live) setState('unavailable'); },
      );
    };
    const observer = new MutationObserver(check);
    observer.observe(editor, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    check();
    return () => {
      live = false;
      observer.disconnect();
    };
  }, []);

  return (
    <div ref={root} data-color-mode="light">
      <MDEditor
        value={value}
        onChange={(next) => onChange(next || '')}
        height={500}
        preview="live"
      />
      {state === 'unavailable' && (
        <p role="status" className="mt-2 text-sm text-gray-600">
          扩展代码着色暂不可用，仍可编辑和保存。
        </p>
      )}
    </div>
  );
}
