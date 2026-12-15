import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { ArrowLeft, CheckCircle2, Code2, RotateCcw, Scale, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useTheme } from '../context/ThemeContext';
import { roomApi } from '../api/roomApi';
import { getMonacoLanguage } from '../utils/languages';
import { getVerdictBadgeClass } from '../utils/verdicts';
import StatusFooter from '../components/StatusFooter';

function formatEndReason(reason) {
  switch (reason) {
    case 'all_tests_passed':
      return '100% Hidden Test Cases Passed';
    case 'timeout':
      return 'Timer Expired';
    case 'forfeit':
      return 'Forfeit / Disconnect';
    default:
      return 'Match Completed';
  }
}

export default function Result() {
  const { code } = useParams();
  const roomCode = (code || '').toUpperCase();
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const { socket } = useSocket();
  const { isDark } = useTheme();
  const myId = (user?._id || user?.id || '').toString();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rematching, setRematching] = useState(false);
  const [incomingRematch, setIncomingRematch] = useState(null);
  const [joiningRematch, setJoiningRematch] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await roomApi.getState(roomCode);
        if (cancelled) return;
        setData(res);
        await refreshUser();
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.error || 'Unable to load match result');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [roomCode, refreshUser]);

  useEffect(() => {
    if (!socket) return undefined;
    const onRematchInvited = (payload) => {
      if (payload?.previousRoomCode === roomCode && payload?.newRoomCode) {
        setIncomingRematch(payload);
      }
    };
    socket.on('rematch:invited', onRematchInvited);
    return () => {
      socket.off('rematch:invited', onRematchInvited);
    };
  }, [socket, roomCode]);

  const handleAcceptRematch = async () => {
    if (!incomingRematch?.newRoomCode) return;
    setJoiningRematch(true);
    try {
      await roomApi.join(incomingRematch.newRoomCode);
      navigate(`/lobby/${incomingRematch.newRoomCode}`);
    } catch {
      setJoiningRematch(false);
    }
  };

  const handleDeclineRematch = () => {
    if (socket && incomingRematch?.fromUser?._id) {
      socket.emit('rematch:decline', {
        previousRoomCode: roomCode,
        toUserId: incomingRematch.fromUser._id,
      });
    }
    setIncomingRematch(null);
  };

  const handleRematch = async () => {
    if (incomingRematch?.newRoomCode) {
      await handleAcceptRematch();
      return;
    }
    if (!data?.match) return;
    setRematching(true);
    try {
      const created = await roomApi.create({
        difficulty: data.match.requestedDifficulty || 'Any',
        durationSec:
          data.match.autoDuration !== false ? 'auto' : data.match.durationSec || 900,
      });
      if (socket) {
        socket.emit('rematch:invite', {
          previousRoomCode: roomCode,
          newRoomCode: created.match.roomCode,
        });
      }
      navigate(`/lobby/${created.match.roomCode}`);
    } catch {
      setRematching(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-bg-base">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      </div>
    );
  }

  if (error || !data?.match) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-md border border-tone-danger-border bg-tone-danger-subtle p-6 text-sm text-tone-danger">
          {error || 'Result not available'}
        </div>
      </div>
    );
  }

  const { match, submissionsByPlayer } = data;
  const myPlayer = match.players.find((p) => (p.userId?._id || p.userId).toString() === myId);
  const iWon = !match.isDraw && match.winnerId?.toString() === myId;
  const winnerPlayer = match.players.find(
    (p) => (p.userId?._id || p.userId).toString() === match.winnerId?.toString()
  );

  const durationUsedSec =
    match.startTime && match.endTime
      ? Math.max(0, Math.round((new Date(match.endTime) - new Date(match.startTime)) / 1000))
      : 0;
  const minsUsed = Math.floor(durationUsedSec / 60);
  const secsUsed = durationUsedSec % 60;

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col justify-between bg-bg-base">
      <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6">
        {/* Outcome Banner */}
        <div
          className={`rounded-lg border p-6 elev-1 ${
            match.isDraw
              ? 'border-tone-warning-border bg-tone-warning-subtle'
              : iWon
              ? 'border-tone-success-border bg-tone-success-subtle'
              : 'border-tone-danger-border bg-tone-danger-subtle'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-md border bg-surface-1 ${
                  match.isDraw
                    ? 'border-tone-warning-border text-tone-warning'
                    : iWon
                    ? 'border-tone-success-border text-tone-success'
                    : 'border-tone-danger-border text-tone-danger'
                }`}
              >
                {match.isDraw ? (
                  <Scale className="h-6 w-6" strokeWidth={1.5} />
                ) : iWon ? (
                  <CheckCircle2 className="h-6 w-6" strokeWidth={1.5} />
                ) : (
                  <XCircle className="h-6 w-6" strokeWidth={1.5} />
                )}
              </div>
              <div>
                <h1
                  className={`font-display text-[28px] font-semibold leading-tight tracking-[-0.015em] ${
                    match.isDraw
                      ? 'text-tone-warning'
                      : iWon
                      ? 'text-tone-success'
                      : 'text-tone-danger'
                  }`}
                >
                  {match.isDraw
                    ? 'Match Drawn'
                    : iWon
                    ? 'Accepted · Duel Victory'
                    : `${winnerPlayer?.userId?.name || 'Opponent'} Won`}
                </h1>
                <p className="mt-1 font-mono text-xs text-ink-secondary">
                  {match.problemId?.title || 'DSA Challenge'} · {formatEndReason(match.endReason)} ·{' '}
                  {minsUsed}m {secsUsed}s
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {myPlayer && (
                <div className="rounded-sm border border-border-strong bg-surface-1 px-4 py-2 text-right">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                    Elo Delta
                  </div>
                  <div
                    className={`font-mono text-lg font-medium ${
                      (myPlayer.ratingDelta || 0) > 0
                        ? 'text-tone-success'
                        : (myPlayer.ratingDelta || 0) < 0
                        ? 'text-tone-danger'
                        : 'text-ink-secondary'
                    }`}
                  >
                    {(myPlayer.ratingDelta || 0) >= 0 ? '+' : ''}
                    {myPlayer.ratingDelta ?? 0}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleRematch}
                disabled={rematching}
                className="focus-ring inline-flex h-10 items-center gap-1.5 rounded-sm bg-accent px-4 text-[13px] font-medium text-accent-on transition-colors duration-150 hover:bg-accent-hover disabled:opacity-60"
              >
                <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
                <span>{rematching ? 'Creating...' : 'Rematch'}</span>
              </button>

              <Link
                to="/dashboard"
                className="focus-ring inline-flex h-10 items-center gap-1.5 rounded-sm border border-border-strong bg-surface-1 px-4 text-[13px] font-medium text-ink-primary transition-colors duration-150 hover:bg-surface-2"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
                <span>Arena</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Incoming Rematch Invite Banner */}
        {incomingRematch && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-accent bg-accent-subtle px-5 py-3.5 elev-1">
            <div className="text-sm text-ink-primary">
              <span className="font-medium">{incomingRematch.fromUser?.name || 'Opponent'}</span>
              {incomingRematch.fromUser?.rating ? (
                <span className="ml-1.5 font-mono text-xs text-ink-secondary">
                  ({incomingRematch.fromUser.rating})
                </span>
              ) : null}{' '}
              invited you to a rematch in room{' '}
              <span className="font-mono font-medium text-accent">{incomingRematch.newRoomCode}</span>.
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDeclineRematch}
                disabled={joiningRematch}
                className="focus-ring inline-flex h-8 items-center rounded-sm border border-border-strong bg-surface-1 px-3 text-xs font-medium text-ink-secondary hover:bg-surface-2 disabled:opacity-50"
              >
                Decline
              </button>
              <button
                type="button"
                onClick={handleAcceptRematch}
                disabled={joiningRematch}
                className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-sm bg-accent px-3.5 text-xs font-medium text-accent-on hover:bg-accent-hover disabled:opacity-60"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>{joiningRematch ? 'Joining...' : 'Accept & Join'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Comparison Table */}
        <div className="mt-6 overflow-hidden rounded-md border border-border-subtle bg-surface-1 elev-1">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border-subtle bg-surface-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                <tr>
                  <th className="px-5 py-3">Coder</th>
                  <th className="px-5 py-3">Tests Passed</th>
                  <th className="px-5 py-3">Final Verdict</th>
                  <th className="px-5 py-3">Rating</th>
                  <th className="px-5 py-3">Delta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {match.players.map((p) => {
                  const uid = (p.userId?._id || p.userId).toString();
                  const isMe = uid === myId;
                  const isWinner = !match.isDraw && match.winnerId?.toString() === uid;
                  return (
                    <tr key={uid} className={isMe ? 'bg-accent-subtle' : ''}>
                      <td className="px-5 py-3.5 font-medium text-ink-primary">
                        <Link to={`/profile/${uid}`} className="hover:text-accent">
                          {p.userId?.name || 'Player'}
                        </Link>
                        {isMe && (
                          <span className="ml-2 rounded-sm bg-accent-subtle px-1.5 py-0.5 font-mono text-[10px] font-medium text-accent">
                            YOU
                          </span>
                        )}
                        {isWinner && (
                          <span className="ml-2 rounded-sm bg-tone-success-subtle px-1.5 py-0.5 font-mono text-[10px] font-medium text-tone-success">
                            WIN
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-ink-primary">
                        {p.bestTestsPassed} / {p.totalTests}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`rounded-sm border px-2 py-0.5 font-mono text-xs ${getVerdictBadgeClass(
                            p.lastVerdict
                          )}`}
                        >
                          {p.lastVerdict || 'Idle'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-ink-secondary">
                        {p.ratingBefore ?? p.userId?.rating ?? 1200} →{' '}
                        {p.ratingAfter ?? p.userId?.rating ?? 1200}
                      </td>
                      <td
                        className={`px-5 py-3.5 font-mono font-medium ${
                          (p.ratingDelta || 0) > 0
                            ? 'text-tone-success'
                            : (p.ratingDelta || 0) < 0
                            ? 'text-tone-danger'
                            : 'text-ink-muted'
                        }`}
                      >
                        {(p.ratingDelta || 0) >= 0 ? '+' : ''}
                        {p.ratingDelta ?? 0}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Side-by-Side Code Review */}
        <div className="mt-6">
          <div className="mb-3 flex items-center gap-2">
            <Code2 className="h-4 w-4 text-accent" strokeWidth={1.5} />
            <h2 className="text-base font-semibold text-ink-primary">Side-by-Side Solutions</h2>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {match.players.map((p) => {
              const uid = (p.userId?._id || p.userId).toString();
              const sub = submissionsByPlayer?.[uid];
              return (
                <div
                  key={uid}
                  className="overflow-hidden rounded-md border border-border-subtle bg-surface-1 elev-1"
                >
                  <div className="flex items-center justify-between border-b border-border-subtle bg-surface-2 px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-ink-primary">{p.userId?.name || 'Player'}</span>
                      {sub?.language && (
                        <span className="rounded-sm border border-border-subtle bg-surface-3 px-2 py-0.5 font-mono text-[11px] text-ink-secondary">
                          {sub.language}
                        </span>
                      )}
                    </div>
                    {sub ? (
                      <span
                        className={`rounded-sm border px-2 py-0.5 font-mono text-xs ${getVerdictBadgeClass(
                          sub.verdict
                        )}`}
                      >
                        {sub.verdict} ({sub.testsPassed}/{sub.totalTests})
                      </span>
                    ) : (
                      <span className="font-mono text-xs text-ink-muted">No submission</span>
                    )}
                  </div>

                  <div className="h-[340px]">
                    <Editor
                      height="340px"
                      language={getMonacoLanguage(sub?.language || 'javascript')}
                      value={sub?.code || '// Player did not submit code during this match.'}
                      theme={isDark ? 'vs-dark' : 'vs'}
                      options={{
                        readOnly: true,
                        minimap: { enabled: false },
                        fontSize: 13,
                        lineHeight: 20,
                        fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
                        scrollBeyondLastLine: false,
                        automaticLayout: true,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <StatusFooter />
    </div>
  );
}
