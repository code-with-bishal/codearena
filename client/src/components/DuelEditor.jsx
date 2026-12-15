import { useRef } from 'react';
import Editor from '@monaco-editor/react';
import { RotateCcw } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { DEFAULT_STARTER_CODE, getMonacoLanguage, LANGUAGE_OPTIONS } from '../utils/languages';

export function getDraftStorageKey(matchId, language) {
  return `codearena_draft_${matchId}_${language}`;
}

export default function DuelEditor({
  matchId,
  language,
  onLanguageChange,
  code,
  onCodeChange,
  starterCode = {},
  disabled = false,
  blockPaste = false,
  onPasteBlocked,
  height = '100%',
}) {
  const { isDark } = useTheme();
  const pasteCallbackRef = useRef(onPasteBlocked);
  pasteCallbackRef.current = onPasteBlocked;

  const handleEditorMount = (editor, monaco) => {
    if (!blockPaste) return;

    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyV, () => {
      pasteCallbackRef.current?.();
    });

    const domNode = editor.getDomNode();
    if (domNode) {
      domNode.addEventListener(
        'paste',
        (e) => {
          e.preventDefault();
          e.stopPropagation();
          pasteCallbackRef.current?.();
        },
        true
      );
    }
  };

  const handleReset = () => {
    const template = starterCode?.[language] || DEFAULT_STARTER_CODE[language] || '';
    if (matchId) {
      localStorage.setItem(getDraftStorageKey(matchId, language), template);
    }
    onCodeChange(template);
  };

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-md border border-border-subtle bg-surface-1 elev-1">
      <div className="flex h-10 items-center justify-between border-b border-border-subtle bg-surface-2 px-3">
        <div className="flex items-center gap-2">
          <label htmlFor="language-select" className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
            Language
          </label>
          <select
            id="language-select"
            value={language}
            disabled={disabled}
            onChange={(e) => onLanguageChange(e.target.value)}
            className="focus-ring rounded-sm border border-border-strong bg-surface-3 px-2.5 py-1 font-mono text-xs text-ink-primary disabled:opacity-50"
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleReset}
          disabled={disabled}
          className="focus-ring flex items-center gap-1.5 rounded-sm border border-border-subtle px-2.5 py-1 text-xs font-medium text-ink-secondary transition-colors duration-150 hover:border-border-strong hover:bg-surface-3 hover:text-ink-primary disabled:opacity-50"
          title="Reset to starter template"
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Reset</span>
        </button>
      </div>

      <div className="min-h-[260px] flex-1">
        <Editor
          height={height}
          language={getMonacoLanguage(language)}
          value={code}
          theme={isDark ? 'vs-dark' : 'vs'}
          onMount={handleEditorMount}
          onChange={(val) => onCodeChange(val ?? '')}
          options={{
            readOnly: disabled,
            contextmenu: !blockPaste,
            minimap: { enabled: false },
            fontSize: 13,
            lineHeight: 20,
            fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            padding: { top: 12, bottom: 12 },
          }}
        />
      </div>

      <div className="flex h-7 items-center justify-between border-t border-border-subtle bg-surface-2 px-3 font-mono text-[11px] text-ink-muted">
        <span>{LANGUAGE_OPTIONS.find((o) => o.id === language)?.label || language} · Spaces: 2</span>
        <span>UTF-8</span>
      </div>
    </div>
  );
}
