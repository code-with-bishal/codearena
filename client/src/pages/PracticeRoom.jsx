import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { ArrowLeft, CheckCircle2, Clock, Play, Send, Swords } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { problemApi } from '../api/problemApi';
import { roomApi } from '../api/roomApi';
import { submissionApi } from '../api/submissionApi';
import DuelEditor from '../components/DuelEditor';
import TestConsole from '../components/TestConsole';
import StatusFooter from '../components/StatusFooter';
import { DEFAULT_STARTER_CODE } from '../utils/languages';
import { getDifficultyBadgeClass } from '../utils/verdicts';

function practiceStorageKey(problemId, lang) {
  return `codearena_practice_${problemId}_${lang}`;
}

export default function PracticeRoom() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user, refreshUser } = useAuth();

  const [problem, setProblem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [language, setLanguage] = useState('javascript');
  const [sourceCode, setSourceCode] = useState('');
  const [consoleTab, setConsoleTab] = useState('sample');
  const [mobileSegment, setMobileSegment] = useState('code');
  const [sampleRunResult, setSampleRunResult] = useState(null);
  const [submitResult, setSubmitResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [startingDuel, setStartingDuel] = useState(false);
  const [execError, setExecError] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);

  const hydrateDraft = useCallback((prob, lang) => {
    if (!prob?._id) return;
    const saved = localStorage.getItem(practiceStorageKey(prob._id, lang));
    if (saved !== null) {
      setSourceCode(saved);
      return;
    }
    const starter = prob.starterCode?.[lang] || DEFAULT_STARTER_CODE[lang] || '';
    setSourceCode(starter);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    problemApi
      .getById(id)
      .then((res) => {
        if (cancelled) return;
        setProblem(res.problem);
        hydrateDraft(res.problem, language);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.response?.data?.error || 'Problem not found');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (problem?._id) {
      hydrateDraft(problem, language);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, problem?._id]);

  useEffect(() => {
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [id]);

  const handleCodeChange = (nextCode) => {
    setSourceCode(nextCode);
    if (problem?._id) {
      localStorage.setItem(practiceStorageKey(problem._id, language), nextCode);
    }
  };

  const handleRunSample = useCallback(async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (!problem?._id || !sourceCode.trim() || running) return;
    setRunning(true);
    setExecError('');
    setConsoleTab('sample');
    setMobileSegment('results');
    try {
      const data = await submissionApi.runPracticeSample({
        problemId: problem._id,
        language,
        code: sourceCode,
      });
      setSampleRunResult(data);
    } catch (err) {
      setExecError(err.response?.data?.error || 'Sample execution failed');
    } finally {
      setRunning(false);
    }
  }, [isAuthenticated, navigate, problem?._id, sourceCode, running, language]);

  const handleSubmit = useCallback(async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (!problem?._id || !sourceCode.trim() || submitting) return;
    setSubmitting(true);
    setExecError('');
    setConsoleTab('submit');
    setMobileSegment('results');
    try {
      const data = await submissionApi.submitPractice({
        problemId: problem._id,
        language,
        code: sourceCode,
      });
      setSubmitResult(data.submission);
      if (data.submission?.verdict === 'Accepted' && typeof refreshUser === 'function') {
        refreshUser().catch(() => {});
      }
    } catch (err) {
      setExecError(err.response?.data?.error || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  }, [isAuthenticated, navigate, problem?._id, sourceCode, submitting, language, refreshUser]);

  const handleDuelProblem = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (!problem?._id) return;
    setStartingDuel(true);
    try {
      const res = await roomApi.create({
        problemId: problem._id,
        difficulty: problem.difficulty,
        durationSec: 900,
      });
      navigate(`/lobby/${res.match.roomCode}`);
    } catch {
      navigate('/dashboard');
    } finally {
      setStartingDuel(false);
    }
  };

  // Keyboard shortcuts: Cmd/Ctrl + Enter (Run), Cmd/Ctrl + ' (Submit)
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        handleRunSample();
      } else if ((e.metaKey || e.ctrlKey) && e.key === "'") {
        e.preventDefault();
        handleSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRunSample, handleSubmit]);

  const formatElapsed = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-bg-base font-mono text-xs text-ink-muted">
        Loading practice workspace...
      </div>
    );
  }

  if (error || !problem) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h2 className="font-display text-xl font-semibold text-ink-primary">Problem unavailable</h2>
        <p className="mt-2 text-sm text-ink-secondary">{error}</p>
        <Link
          to="/problems"
          className="mt-5 inline-flex h-9 items-center rounded-sm bg-accent px-4 text-[13px] font-medium text-accent-on"
        >
          Back to Problems
        </Link>
      </div>
    );
  }

  const isSolved = (user?.solvedProblems || []).map(String).includes(String(problem._id));

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col bg-bg-base">
      {/* 48px Precision Workspace Top Bar */}
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border-subtle bg-surface-1 px-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to="/problems"
            className="inline-flex h-7 w-7 items-center justify-center rounded-sm border border-border-subtle bg-surface-2 text-ink-secondary hover:text-ink-primary"
            title="Back to Problems"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
          </Link>
          <span className="truncate text-sm font-semibold text-ink-primary">
            {problem.title}
          </span>
          <span
            className={`hidden shrink-0 rounded-sm border px-2 py-0.5 text-[11px] font-medium sm:inline-block ${getDifficultyBadgeClass(
              problem.difficulty
            )}`}
          >
            {problem.difficulty}
          </span>
          {problem.sourceTrack && (
            <span className="hidden rounded-sm border border-border-subtle bg-surface-2 px-2 py-0.5 font-mono text-[11px] text-ink-muted md:inline-block">
              {problem.sourceTrack}
            </span>
          )}
          {isSolved && (
            <span className="hidden items-center gap-1 rounded-sm border border-tone-success/30 bg-tone-success-subtle px-2 py-0.5 font-mono text-[11px] text-tone-success sm:inline-flex">
              <CheckCircle2 className="h-3 w-3" strokeWidth={1.5} />
              Solved
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1.5 rounded-sm border border-border-subtle bg-surface-2 px-2.5 py-1 font-mono text-xs text-ink-secondary sm:flex">
            <Clock className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.5} />
            <span className="tabular-nums">{formatElapsed(elapsedSec)}</span>
          </div>

          <button
            type="button"
            onClick={handleDuelProblem}
            disabled={startingDuel}
            className="focus-ring hidden h-8 items-center gap-1.5 rounded-sm border border-border-strong bg-surface-2 px-3 text-xs font-medium text-ink-primary transition-colors duration-150 hover:bg-surface-3 sm:inline-flex"
          >
            <Swords className="h-3.5 w-3.5 text-accent" strokeWidth={1.5} />
            <span>{startingDuel ? 'Creating...' : 'Duel on this'}</span>
          </button>

          <button
            type="button"
            onClick={handleRunSample}
            disabled={running}
            className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-sm border border-border-strong bg-surface-2 px-3 text-xs font-medium text-ink-primary transition-colors duration-150 hover:bg-surface-3 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>{running ? 'Running' : 'Run'}</span>
            <kbd className="keycap hidden sm:inline-flex">Ctrl+Enter</kbd>
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-sm bg-accent px-3.5 text-xs font-medium text-accent-on transition-colors duration-150 hover:bg-accent-hover disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>{submitting ? 'Judging...' : 'Submit'}</span>
            <kbd className="keycap hidden border-white/25 bg-black/20 text-accent-on sm:inline-flex">
              Ctrl+&apos;
            </kbd>
          </button>
        </div>
      </div>

      {/* Mobile Segmented Control */}
      <div className="flex border-b border-border-subtle bg-surface-1 p-1 lg:hidden">
        {['problem', 'code', 'results'].map((seg) => (
          <button
            key={seg}
            type="button"
            onClick={() => setMobileSegment(seg)}
            className={`flex-1 rounded-sm py-1.5 text-xs font-medium capitalize transition-colors ${
              mobileSegment === seg ? 'bg-surface-3 text-ink-primary' : 'text-ink-muted'
            }`}
          >
            {seg}
          </button>
        ))}
      </div>

      {/* Main Split Workspace */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Left Pane: Problem Statement */}
        <div
          className={`${
            mobileSegment === 'problem' ? 'flex' : 'hidden'
          } min-h-0 flex-col overflow-y-auto border-border-subtle bg-surface-1 p-5 lg:flex lg:w-[44%] lg:border-r`}
        >
          <div className="mb-3 flex flex-wrap items-center gap-2 font-mono text-xs text-ink-muted">
            <span>Time: {problem.timeLimitSec || 2}s</span>
            <span>·</span>
            <span>Memory: {Math.round((problem.memoryLimitKb || 256000) / 1024)} MB</span>
            <span>·</span>
            <span>Acceptance: {(problem.acceptanceRate || 52).toFixed(1)}%</span>
          </div>

          <div className="prose prose-sm max-w-none text-[15px] leading-[1.7] text-ink-primary prose-headings:text-ink-primary prose-code:rounded-sm prose-code:bg-surface-3 prose-code:px-1.5 prose-code:py-0.5 prose-code:font-mono prose-code:text-xs prose-code:text-ink-primary prose-strong:text-ink-primary">
            <ReactMarkdown>{problem.statement}</ReactMarkdown>
          </div>

          {problem.constraints && (
            <div className="mt-5 rounded-md border border-border-subtle bg-surface-2 p-3.5">
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                Constraints
              </div>
              <div className="prose prose-sm max-w-none font-mono text-xs text-ink-secondary prose-code:text-ink-primary">
                <ReactMarkdown>{problem.constraints}</ReactMarkdown>
              </div>
            </div>
          )}

          {problem.sampleTests?.length > 0 && (
            <div className="mt-5 space-y-3">
              <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                Examples
              </div>
              {problem.sampleTests.map((tc, idx) => (
                <div
                  key={idx}
                  className="rounded-md border border-border-subtle bg-surface-3 p-3.5 font-mono text-xs"
                >
                  <div className="text-ink-muted">Input #{idx + 1}</div>
                  <pre className="mt-1 whitespace-pre-wrap text-ink-primary">{tc.input}</pre>
                  <div className="mt-2.5 text-ink-muted">Output</div>
                  <pre className="mt-1 whitespace-pre-wrap text-tone-success">{tc.expectedOutput}</pre>
                  {tc.explanation && (
                    <p className="mt-2 font-sans text-xs text-ink-secondary">{tc.explanation}</p>
                  )}
                </div>
              ))}
            </div>
          )}

          {problem.tags?.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-1.5 border-t border-border-subtle pt-4">
              {problem.tags.map((t) => (
                <span
                  key={t}
                  className="rounded-sm border border-border-subtle bg-surface-2 px-2 py-0.5 text-[11px] text-ink-secondary"
                >
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* 4px Resizer Divider */}
        <div className="hidden w-1 shrink-0 bg-border-subtle transition-colors hover:bg-accent lg:block" />

        {/* Right Pane: Editor + Console */}
        <div
          className={`${
            mobileSegment === 'problem' ? 'hidden' : 'flex'
          } min-h-0 flex-1 flex-col bg-bg-base lg:flex`}
        >
          <div
            className={`${
              mobileSegment === 'results' ? 'hidden lg:flex' : 'flex'
            } min-h-0 flex-1 flex-col p-3 pb-1.5`}
          >
            <DuelEditor
              matchId={`practice_${problem._id}`}
              language={language}
              onLanguageChange={setLanguage}
              code={sourceCode}
              onCodeChange={handleCodeChange}
              starterCode={problem.starterCode || {}}
            />
          </div>

          <div
            className={`${
              mobileSegment === 'code' ? 'hidden lg:flex' : 'flex'
            } h-64 shrink-0 flex-col p-3 pt-1.5 lg:h-[40%]`}
          >
            <TestConsole
              activeTab={consoleTab}
              onTabChange={setConsoleTab}
              sampleTests={problem.sampleTests || []}
              sampleRunResult={sampleRunResult}
              submitResult={submitResult}
              running={running}
              submitting={submitting}
              error={execError}
            />
          </div>
        </div>
      </div>

      <StatusFooter />
    </div>
  );
}
