import { useState } from 'react';
import { CheckCircle2, Clock, Cpu, XCircle } from 'lucide-react';
import { getVerdictBadgeClass } from '../utils/verdicts';

export default function TestConsole({
  activeTab,
  onTabChange,
  sampleRunResult,
  submitResult,
  running,
  submitting,
  error,
}) {
  const [selectedCase, setSelectedCase] = useState(0);
  const results = sampleRunResult?.results || [];
  const activeCase = results[selectedCase] || results[0];

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-md border border-border-subtle bg-surface-1 elev-1">
      <div className="flex h-10 items-center justify-between border-b border-border-subtle bg-surface-2 px-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onTabChange('sample')}
            className={`relative px-3 py-2 text-xs font-medium transition-colors duration-150 ${
              activeTab === 'sample' ? 'text-ink-primary' : 'text-ink-muted hover:text-ink-secondary'
            }`}
          >
            Testcase
            {activeTab === 'sample' && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-accent" />
            )}
          </button>
          <button
            type="button"
            onClick={() => onTabChange('submit')}
            className={`relative px-3 py-2 text-xs font-medium transition-colors duration-150 ${
              activeTab === 'submit' ? 'text-ink-primary' : 'text-ink-muted hover:text-ink-secondary'
            }`}
          >
            Test Result
            {activeTab === 'submit' && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-accent" />
            )}
          </button>
        </div>

        {(running || submitting) && (
          <span className="flex items-center gap-2 font-mono text-xs text-accent">
            <span className="h-1.5 w-1.5 rounded-full bg-accent live-dot-halo" />
            {submitting ? 'Judging hidden tests...' : 'Running sample tests...'}
          </span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 text-xs">
        {error && (
          <div className="mb-3 rounded-sm border border-tone-danger-border bg-tone-danger-subtle p-2.5 text-tone-danger">
            {error}
          </div>
        )}

        {activeTab === 'sample' && (
          <>
            {!sampleRunResult ? (
              <p className="text-ink-muted">
                Press <span className="keycap">Ctrl+Enter</span> or click{' '}
                <span className="font-medium text-ink-primary">Run</span> to execute sample cases.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {results.map((r, idx) => {
                      const passed = r.verdict === 'Accepted';
                      const isSel = idx === (results[selectedCase] ? selectedCase : 0);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setSelectedCase(idx)}
                          className={`focus-ring flex items-center gap-1.5 rounded-sm border px-2.5 py-1 font-mono text-xs transition-colors duration-150 ${
                            isSel
                              ? passed
                                ? 'border-tone-success-border bg-tone-success-subtle text-ink-primary'
                                : 'border-tone-danger-border bg-tone-danger-subtle text-ink-primary'
                              : 'border-border-subtle bg-surface-2 text-ink-secondary hover:border-border-strong'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              passed ? 'bg-tone-success' : 'bg-tone-danger'
                            }`}
                          />
                          <span>Case {idx + 1}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-3 font-mono text-ink-secondary">
                    <span
                      className={`rounded-sm border px-2 py-0.5 text-[11px] font-medium ${getVerdictBadgeClass(
                        sampleRunResult.verdict
                      )}`}
                    >
                      {sampleRunResult.verdict}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.5} />
                      {sampleRunResult.runtimeMs} ms
                    </span>
                    <span className="flex items-center gap-1">
                      <Cpu className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.5} />
                      {sampleRunResult.memoryKb} KB
                    </span>
                  </div>
                </div>

                {activeCase && (
                  <div className="space-y-2">
                    <div className="rounded-sm border border-border-subtle bg-surface-3 p-2.5 font-mono">
                      <div className="text-[11px] text-ink-muted">Input</div>
                      <pre className="mt-1 whitespace-pre-wrap text-ink-primary">{activeCase.input}</pre>
                    </div>

                    <div className="grid gap-2 rounded-sm border border-border-subtle bg-surface-3 p-2.5 font-mono sm:grid-cols-2">
                      <div
                        className="rounded-sm px-2 py-1.5"
                        style={{
                          backgroundColor:
                            activeCase.verdict === 'Accepted'
                              ? 'var(--surface-2)'
                              : 'var(--diff-removed)',
                        }}
                      >
                        <div className="flex items-center gap-1 text-[11px] text-ink-muted">
                          {activeCase.verdict !== 'Accepted' && (
                            <XCircle className="h-3 w-3 text-tone-danger" strokeWidth={1.5} />
                          )}
                          <span>Output</span>
                        </div>
                        <pre className="mt-0.5 whitespace-pre-wrap text-ink-primary">
                          {activeCase.stdout || (activeCase.stderr ? '' : '(empty)')}
                        </pre>
                        {activeCase.stderr && (
                          <pre className="mt-1 whitespace-pre-wrap text-tone-danger">{activeCase.stderr}</pre>
                        )}
                      </div>

                      <div
                        className="rounded-sm px-2 py-1.5"
                        style={{ backgroundColor: 'var(--diff-added)' }}
                      >
                        <div className="flex items-center gap-1 text-[11px] text-ink-muted">
                          <CheckCircle2 className="h-3 w-3 text-tone-success" strokeWidth={1.5} />
                          <span>Expected</span>
                        </div>
                        <pre className="mt-0.5 whitespace-pre-wrap text-tone-success">
                          {activeCase.expectedOutput}
                        </pre>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {activeTab === 'submit' && (
          <>
            {!submitResult ? (
              <p className="text-ink-muted">
                Press <span className="keycap">Ctrl+&apos;</span> or click{' '}
                <span className="font-medium text-accent">Submit</span> to judge all hidden test cases.
              </p>
            ) : (
              <div className="rounded-sm border border-border-subtle bg-surface-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`rounded-sm border px-2.5 py-1 font-mono text-sm font-semibold ${getVerdictBadgeClass(
                      submitResult.verdict
                    )}`}
                  >
                    {submitResult.verdict}
                  </span>
                  <div className="flex items-center gap-4 font-mono text-ink-secondary">
                    <span>
                      Hidden Tests:{' '}
                      <strong className="text-ink-primary">
                        {submitResult.testsPassed}/{submitResult.totalTests}
                      </strong>
                    </span>
                    <span>{submitResult.runtimeMs} ms</span>
                    <span>{submitResult.memoryKb} KB</span>
                  </div>
                </div>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-1">
                  <div
                    className={`h-full transition-all duration-150 ${
                      submitResult.verdict === 'Accepted' ? 'bg-tone-success' : 'bg-tone-warning'
                    }`}
                    style={{
                      width: `${
                        submitResult.totalTests > 0
                          ? Math.round((submitResult.testsPassed / submitResult.totalTests) * 100)
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
