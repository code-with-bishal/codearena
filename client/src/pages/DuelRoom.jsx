import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { AlertTriangle, ArrowLeft, Check, Copy, ExternalLink, Flag, Play, RefreshCw, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { roomApi } from '../api/roomApi';
import { submissionApi } from '../api/submissionApi';
import DuelEditor, { getDraftStorageKey } from '../components/DuelEditor';
import CountdownTimer from '../components/CountdownTimer';
import OpponentStatusBar from '../components/OpponentStatusBar';
import TestConsole from '../components/TestConsole';
import StatusFooter from '../components/StatusFooter';
import { DEFAULT_STARTER_CODE } from '../utils/languages';
import { getDifficultyBadgeClass } from '../utils/verdicts';

export default function DuelRoom() {
  const { code } = useParams();
  const roomCode = (code || '').toUpperCase();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, connected } = useSocket();

  const myId = (user?._id || user?.id || '').toString();

  const [match, setMatch] = useState(null);
  const [serverNow, setServerNow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [language, setLanguage] = useState('javascript');
  const [sourceCode, setSourceCode] = useState('');
  const [consoleTab, setConsoleTab] = useState('sample');
  const [mobileSegment, setMobileSegment] = useState('code'); // problem | code | results
  const [sampleRunResult, setSampleRunResult] = useState(null);
  const [submitResult, setSubmitResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [execError, setExecError] = useState('');
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [opponentLiveStatus, setOpponentLiveStatus] = useState(null);
  const [confirmForfeit, setConfirmForfeit] = useState(false);
  const [cfHandle, setCfHandle] = useState(user?.codeforcesHandle || '');
  const [cfChecking, setCfChecking] = useState(false);
  const [cfFeedback, setCfFeedback] = useState('');
  const [antiCheatWarning, setAntiCheatWarning] = useState('');
  const [tabSwitches, setTabSwitches] = useState(0);
  const lastTabSwitchRef = useRef(0);

  const problem = match?.problemId;
  const externalProblem = match?.externalProblemId;

  const hydrateDraft = useCallback((matchObj, lang) => {
    if (!matchObj?._id) return;
    const saved = localStorage.getItem(getDraftStorageKey(matchObj._id, lang));
    if (saved !== null) {
      setSourceCode(saved);
      return;
    }
    const starter = matchObj.problemId?.starterCode?.[lang] || DEFAULT_STARTER_CODE[lang] || '';
    setSourceCode(starter);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const data = await roomApi.getState(roomCode);
        if (cancelled) return;
        setMatch(data.match);
        setServerNow(data.serverNow);
        const me = data.match.players?.find((p) => (p.userId?._id || p.userId).toString() === myId);
        if (me?.codeforcesHandle || me?.userId?.codeforcesHandle) {
          setCfHandle(me.codeforcesHandle || me.userId.codeforcesHandle);
        }
        if (typeof me?.tabSwitches === 'number') {
          setTabSwitches(me.tabSwitches);
        }

        if (data.match.status === 'waiting') {
          navigate(`/lobby/${roomCode}`, { replace: true });
          return;
        }
        if (data.match.status === 'completed') {
          navigate(`/result/${roomCode}`, { replace: true });
          return;
        }
        hydrateDraft(data.match, language);
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.error || 'Failed to load duel room');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomCode, navigate]);

  useEffect(() => {
    if (match?._id) {
      hydrateDraft(match, language);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, match?._id]);

  const handleCodeChange = (nextCode) => {
    setSourceCode(nextCode);
    if (match?._id) {
      localStorage.setItem(getDraftStorageKey(match._id, language), nextCode);
    }
  };

  useEffect(() => {
    if (!socket || !connected) return undefined;

    socket.emit('room:join', { roomCode }, (ack) => {
      if (ack?.match) {
        setMatch(ack.match);
        setServerNow(ack.serverNow);
      }
    });

    const handleRoomState = (payload) => {
      if (payload?.match) {
        setMatch(payload.match);
        if (payload.serverNow) setServerNow(payload.serverNow);
      }
    };

    const handleOpponentStatus = (evt) => {
      if (evt.userId !== myId) {
        setOpponentLiveStatus(evt);
        setMatch((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            players: prev.players.map((p) =>
              (p.userId?._id || p.userId).toString() === evt.userId
                ? { ...p, connected: evt.status !== 'disconnected' }
                : p
            ),
          };
        });
      }
    };

    const handleSubmissionUpdate = (evt) => {
      if (evt.userId !== myId) {
        setOpponentLiveStatus(evt);
        setMatch((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            players: prev.players.map((p) => {
              if ((p.userId?._id || p.userId).toString() !== evt.userId) return p;
              if (evt.status === 'running') return p;
              return {
                ...p,
                bestTestsPassed: Math.max(p.bestTestsPassed || 0, evt.testsPassed || 0),
                totalTests: evt.totalTests || p.totalTests,
                lastVerdict: evt.verdict || p.lastVerdict,
              };
            }),
          };
        });
      }
    };

    const handleMatchEnd = () => {
      navigate(`/result/${roomCode}`, { replace: true });
    };

    socket.on('room:state', handleRoomState);
    socket.on('opponent:status', handleOpponentStatus);
    socket.on('submission:update', handleSubmissionUpdate);
    socket.on('match:end', handleMatchEnd);

    return () => {
      socket.off('room:state', handleRoomState);
      socket.off('opponent:status', handleOpponentStatus);
      socket.off('submission:update', handleSubmissionUpdate);
      socket.off('match:end', handleMatchEnd);
    };
  }, [socket, connected, roomCode, myId, navigate]);

  const handleRunSamples = useCallback(async () => {
    if (!match?._id || running || submitting) return;
    setExecError('');
    setConsoleTab('sample');
    setMobileSegment('results');
    setRunning(true);
    try {
      const data = await submissionApi.runSample({
        matchId: match._id,
        language,
        code: sourceCode,
      });
      setSampleRunResult(data);
    } catch (err) {
      setExecError(err.response?.data?.error || 'Sample execution failed');
    } finally {
      setRunning(false);
    }
  }, [match?._id, running, submitting, language, sourceCode]);

  const handleSubmit = useCallback(async () => {
    if (!match?._id || running || submitting) return;
    setExecError('');
    setConsoleTab('submit');
    setMobileSegment('results');
    setSubmitting(true);
    if (socket) {
      socket.emit('submission:running', { roomCode });
    }
    try {
      const data = await submissionApi.submit({
        matchId: match._id,
        language,
        code: sourceCode,
      });
      setSubmitResult(data.submission);
    } catch (err) {
      setExecError(err.response?.data?.error || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  }, [match?._id, running, submitting, socket, roomCode, language, sourceCode]);

  // Keyboard shortcuts: Cmd/Ctrl+Enter -> Run, Cmd/Ctrl+' -> Submit
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        handleRunSamples();
      } else if ((e.metaKey || e.ctrlKey) && e.key === "'") {
        e.preventDefault();
        handleSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRunSamples, handleSubmit]);

  const handleForfeit = () => {
    if (!confirmForfeit) {
      setConfirmForfeit(true);
      setTimeout(() => setConfirmForfeit(false), 3500);
      return;
    }
    if (socket) {
      socket.emit('match:forfeit', { roomCode });
    }
  };

  const copySample = async (text, idx) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  useEffect(() => {
    if (match?.status !== 'active' || externalProblem) return undefined;

    const recordSwitch = () => {
      const now = Date.now();
      if (now - lastTabSwitchRef.current < 1500) return;
      lastTabSwitchRef.current = now;

      setTabSwitches((prev) => {
        const next = prev + 1;
        setAntiCheatWarning(
          `Tab switch detected (${next}/3). Leaving the duel tab 3 times forfeits the match.`
        );
        return next;
      });
      if (socket) {
        socket.emit('anticheat:tab_switch', { roomCode });
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) recordSwitch();
    };
    const onBlur = () => {
      recordSwitch();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onBlur);
    };
  }, [match?.status, externalProblem, socket, roomCode]);

  const handleVerifyCf = async () => {
    if (!cfHandle.trim()) {
      setCfFeedback('Enter your Codeforces handle first.');
      return;
    }
    setCfChecking(true);
    setCfFeedback('');
    try {
      const res = await roomApi.verifyCfSubmission(roomCode, cfHandle.trim());
      setCfFeedback(res.message || '');
    } catch (err) {
      setCfFeedback(err.response?.data?.error || 'Could not verify Codeforces submission.');
    } finally {
      setCfChecking(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-bg-base">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      </div>
    );
  }

  if (error && !match) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-md border border-tone-danger-border bg-tone-danger-subtle p-6 text-sm text-tone-danger">
          {error}
        </div>
      </div>
    );
  }

  const opponent = match?.players?.find((p) => (p.userId?._id || p.userId).toString() !== myId);

  if (externalProblem) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] flex-col bg-bg-base">
        <div className="flex min-h-12 flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-surface-1 px-4 py-2">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="focus-ring flex h-7 w-7 items-center justify-center rounded-sm text-ink-secondary hover:bg-surface-2 hover:text-ink-primary"
              title="Back to Arena"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
            </Link>
            <h1 className="text-[13px] font-medium text-ink-primary sm:text-sm">
              {externalProblem.code} · {externalProblem.title}
            </h1>
            <span
              className={`rounded-sm border px-2 py-0.5 text-[11px] font-medium ${getDifficultyBadgeClass(
                externalProblem.difficulty
              )}`}
            >
              {externalProblem.difficulty}
              {externalProblem.rating ? ` (${externalProblem.rating})` : ''}
            </span>
            <span className="hidden font-mono text-xs text-ink-muted sm:inline">#{roomCode}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <OpponentStatusBar opponent={opponent} liveStatus={opponentLiveStatus} />
            <CountdownTimer endTime={match?.endTime} serverNow={serverNow} />
            <button
              type="button"
              onClick={handleForfeit}
              className={`focus-ring inline-flex h-7 items-center gap-1.5 rounded-sm border px-2.5 text-xs font-medium transition-colors duration-150 ${
                confirmForfeit
                  ? 'border-tone-danger bg-tone-danger text-accent-on'
                  : 'border-tone-danger-border bg-tone-danger-subtle text-tone-danger hover:bg-tone-danger hover:text-accent-on'
              }`}
            >
              <Flag className="h-3 w-3" strokeWidth={1.5} />
              <span>{confirmForfeit ? 'Confirm?' : 'Forfeit'}</span>
            </button>
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-10">
          <div className="rounded-lg border border-border-strong bg-surface-1 p-6 elev-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="font-mono text-xs uppercase tracking-wider text-accent">
                  Codeforces External Duel
                </span>
                <h2 className="mt-1 font-display text-2xl font-semibold text-ink-primary">
                  {externalProblem.code}. {externalProblem.title}
                </h2>
              </div>
              <a
                href={externalProblem.url}
                target="_blank"
                rel="noopener noreferrer"
                className="focus-ring inline-flex h-10 items-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-accent-on hover:bg-accent-hover"
              >
                <span>Open on Codeforces</span>
                <ExternalLink className="h-4 w-4" strokeWidth={1.5} />
              </a>
            </div>

            {externalProblem.tags?.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {externalProblem.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-sm border border-border-subtle bg-surface-2 px-2 py-0.5 text-xs text-ink-secondary"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-6 space-y-3 rounded-md border border-border-subtle bg-surface-2 p-4">
              <p className="text-xs text-ink-secondary">
                1. Open the problem on Codeforces and submit your solution there.
                <br />
                2. Enter your Codeforces handle below and click <strong>Verify Submission</strong> — the first player with an <strong>Accepted (OK)</strong> submission wins!
              </p>

              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={cfHandle}
                  onChange={(e) => setCfHandle(e.target.value)}
                  placeholder="Your Codeforces handle (e.g. tourist)"
                  className="focus-ring h-10 flex-1 rounded-sm border border-border-subtle bg-surface-3 px-3 text-sm text-ink-primary placeholder-ink-muted"
                />
                <button
                  type="button"
                  disabled={cfChecking}
                  onClick={handleVerifyCf}
                  className="focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-md border border-accent-border bg-accent-subtle px-4 text-sm font-medium text-accent hover:bg-accent hover:text-accent-on disabled:opacity-60"
                >
                  <RefreshCw className={`h-4 w-4 ${cfChecking ? 'animate-spin' : ''}`} strokeWidth={1.5} />
                  <span>{cfChecking ? 'Checking CF...' : 'Verify Submission'}</span>
                </button>
              </div>

              {cfFeedback && (
                <p className="text-xs font-medium text-ink-primary">{cfFeedback}</p>
              )}
            </div>
          </div>
        </div>
        <StatusFooter />
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col overflow-hidden bg-bg-base">
      {/* Workspace Top Bar (48px) */}
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-surface-1 px-4 py-2">
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard"
            className="focus-ring flex h-7 w-7 items-center justify-center rounded-sm text-ink-secondary hover:bg-surface-2 hover:text-ink-primary"
            title="Back to Arena"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
          </Link>
          <h1 className="text-[13px] font-medium text-ink-primary sm:text-sm">
            {problem?.title || 'Loading Problem...'}
          </h1>
          {problem?.difficulty && (
            <span
              className={`rounded-sm border px-2 py-0.5 text-[11px] font-medium ${getDifficultyBadgeClass(
                problem.difficulty
              )}`}
            >
              {problem.difficulty}
            </span>
          )}
          <span className="hidden font-mono text-xs text-ink-muted sm:inline">#{roomCode}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <OpponentStatusBar opponent={opponent} liveStatus={opponentLiveStatus} />
          <CountdownTimer endTime={match?.endTime} serverNow={serverNow} />

          <div className="hidden items-center gap-2 lg:flex">
            <button
              type="button"
              disabled={running || submitting}
              onClick={handleRunSamples}
              className="focus-ring inline-flex h-7 items-center gap-2 rounded-sm border border-border-strong bg-surface-2 px-3 text-xs font-medium text-ink-primary transition-colors duration-150 hover:bg-surface-3 disabled:opacity-50"
            >
              <Play className="h-3 w-3" strokeWidth={1.5} />
              <span>{running ? 'Running...' : 'Run'}</span>
              <span className="keycap">Ctrl+Enter</span>
            </button>
            <button
              type="button"
              disabled={running || submitting}
              onClick={handleSubmit}
              className="focus-ring inline-flex h-7 items-center gap-2 rounded-sm bg-accent px-3 text-xs font-medium text-accent-on transition-colors duration-150 hover:bg-accent-hover disabled:opacity-50"
            >
              <Send className="h-3 w-3" strokeWidth={1.5} />
              <span>{submitting ? 'Judging...' : 'Submit'}</span>
              <span className="rounded border border-current/30 px-1.5 py-0.5 font-mono text-[10px]">
                Ctrl+&apos;
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleForfeit}
            className={`focus-ring inline-flex h-7 items-center gap-1.5 rounded-sm border px-2.5 text-xs font-medium transition-colors duration-150 ${
              confirmForfeit
                ? 'border-tone-danger bg-tone-danger text-accent-on'
                : 'border-tone-danger-border bg-tone-danger-subtle text-tone-danger hover:bg-tone-danger hover:text-accent-on'
            }`}
          >
            <Flag className="h-3 w-3" strokeWidth={1.5} />
            <span>{confirmForfeit ? 'Confirm?' : 'Forfeit'}</span>
          </button>
        </div>
      </div>

      {/* Mobile Segmented Switcher */}
      {antiCheatWarning && (
        <div className="flex items-center justify-between gap-2 border-b border-tone-danger-border bg-tone-danger-subtle px-4 py-2 text-xs text-tone-danger">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
            <span>{antiCheatWarning}</span>
          </div>
          {tabSwitches > 0 && (
            <span className="font-mono text-[11px]">Strikes: {tabSwitches}/3</span>
          )}
        </div>
      )}
      <div className="border-b border-border-subtle bg-surface-1 px-4 py-2 lg:hidden">
        <div className="grid grid-cols-3 gap-1 rounded-sm border border-border-subtle bg-surface-3 p-1">
          {[
            ['problem', 'Problem'],
            ['code', 'Code'],
            ['results', 'Results'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMobileSegment(key)}
              className={`rounded-sm py-1 text-xs font-medium transition-colors duration-150 ${
                mobileSegment === key
                  ? 'border border-border-subtle bg-surface-1 text-ink-primary elev-1'
                  : 'text-ink-secondary'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Split Workspace */}
      <div className="flex flex-1 flex-col overflow-hidden lg:flex-row">
        {/* Left Pane: Problem Description */}
        <div
          className={`${
            mobileSegment === 'problem' ? 'flex' : 'hidden'
          } flex-1 flex-col overflow-y-auto bg-surface-1 p-5 lg:flex lg:w-[42%] lg:flex-none`}
        >
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            {(problem?.tags || []).map((tag) => (
              <span
                key={tag}
                className="rounded-sm border border-border-subtle bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-ink-secondary"
              >
                {tag}
              </span>
            ))}
          </div>

          <h2 className="font-display text-2xl font-semibold tracking-[-0.015em] text-ink-primary">
            {problem?.title}
          </h2>
          <div className="mt-1 font-mono text-xs text-ink-muted">
            Time Limit: {problem?.timeLimitSec || 2}s · Memory: {Math.round((problem?.memoryLimitKb || 256000) / 1000)} MB
          </div>

          <div className="mt-4 space-y-3 text-[15px] leading-[26px] text-ink-primary">
            <ReactMarkdown>{problem?.statement || ''}</ReactMarkdown>
          </div>

          {problem?.constraints && (
            <div className="mt-5 rounded-sm border border-border-subtle bg-surface-3 p-3.5">
              <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                Constraints
              </div>
              <div className="mt-2 font-mono text-xs leading-5 text-ink-secondary">
                <ReactMarkdown>{problem.constraints}</ReactMarkdown>
              </div>
            </div>
          )}

          <div className="mt-5 space-y-3">
            <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
              Sample Test Cases
            </div>
            {(problem?.sampleTests || []).map((tc, idx) => (
              <div
                key={idx}
                className="rounded-sm border border-border-subtle bg-surface-3 p-3 font-mono text-xs"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-sans text-xs font-medium text-ink-secondary">
                    Example {idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => copySample(tc.input, idx)}
                    className="inline-flex items-center gap-1 rounded-sm border border-border-strong bg-surface-2 px-2 py-0.5 font-sans text-[11px] text-ink-secondary hover:text-ink-primary"
                  >
                    {copiedIdx === idx ? (
                      <Check className="h-3 w-3 text-tone-success" strokeWidth={1.5} />
                    ) : (
                      <Copy className="h-3 w-3" strokeWidth={1.5} />
                    )}
                    <span>{copiedIdx === idx ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <div className="text-[10px] uppercase text-ink-muted">Input</div>
                    <pre className="mt-0.5 whitespace-pre-wrap text-ink-primary">{tc.input}</pre>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-ink-muted">Expected</div>
                    <pre className="mt-0.5 whitespace-pre-wrap text-tone-success">
                      {tc.expectedOutput}
                    </pre>
                  </div>
                </div>
                {tc.explanation && (
                  <p className="mt-2 font-sans text-xs text-ink-secondary">{tc.explanation}</p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 4px Precision Split Handle */}
        <div className="hidden w-1 shrink-0 items-center justify-center bg-border-subtle transition-colors hover:bg-accent lg:flex">
          <div className="h-8 w-0.5 rounded-full bg-border-strong" />
        </div>

        {/* Right Column: Editor + Bottom Result Console */}
        <div
          className={`${
            mobileSegment === 'code' || mobileSegment === 'results' ? 'flex' : 'hidden'
          } flex-1 flex-col gap-3 overflow-hidden bg-bg-base p-3 lg:flex`}
        >
          <div
            className={`${
              mobileSegment === 'code' ? 'flex-1' : 'hidden lg:block'
            } min-h-0 lg:flex-[3]`}
          >
            <DuelEditor
              matchId={match?._id}
              language={language}
              onLanguageChange={setLanguage}
              code={sourceCode}
              onCodeChange={handleCodeChange}
              starterCode={problem?.starterCode}
              blockPaste={true}
              onPasteBlocked={() =>
                setAntiCheatWarning('Paste is disabled during live Arena duels.')
              }
            />
          </div>

          <div
            className={`${
              mobileSegment === 'results' ? 'flex-1' : 'hidden lg:block'
            } min-h-[170px] lg:flex-[2]`}
          >
            <TestConsole
              activeTab={consoleTab}
              onTabChange={setConsoleTab}
              sampleRunResult={sampleRunResult}
              submitResult={submitResult}
              running={running}
              submitting={submitting}
              error={execError}
            />
          </div>
        </div>
      </div>

      {/* Mobile Fixed Run / Submit Action Bar */}
      <div className="flex items-center gap-3 border-t border-border-subtle bg-surface-1 px-4 py-2.5 lg:hidden">
        <button
          type="button"
          disabled={running || submitting}
          onClick={handleRunSamples}
          className="h-11 flex-1 rounded-md border border-border-strong bg-surface-2 text-sm font-medium text-ink-primary disabled:opacity-50"
        >
          {running ? 'Running...' : 'Run'}
        </button>
        <button
          type="button"
          disabled={running || submitting}
          onClick={handleSubmit}
          className="h-11 flex-1 rounded-md bg-accent text-sm font-medium text-accent-on disabled:opacity-50"
        >
          {submitting ? 'Submitting...' : 'Submit'}
        </button>
      </div>

      <div className="hidden lg:block">
        <StatusFooter />
      </div>
    </div>
  );
}
