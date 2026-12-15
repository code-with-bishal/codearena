import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check, CheckCircle2, Clock, Copy, Shield, Wifi, WifiOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { roomApi } from '../api/roomApi';
import StatusFooter from '../components/StatusFooter';

export default function Lobby() {
  const { code } = useParams();
  const roomCode = (code || '').toUpperCase();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, connected } = useSocket();

  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const myId = (user?._id || user?.id || '').toString();

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const data = await roomApi.join(roomCode);
        if (cancelled) return;
        setMatch(data.match);

        if (data.match.status === 'active') {
          navigate(`/duel/${roomCode}`, { replace: true });
        } else if (data.match.status === 'completed') {
          navigate(`/result/${roomCode}`, { replace: true });
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.error || 'Unable to load room');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, [roomCode, navigate]);

  useEffect(() => {
    if (!socket || !connected) return undefined;

    socket.emit('room:join', { roomCode }, (ack) => {
      if (ack?.error) setError(ack.error);
      if (ack?.match) setMatch(ack.match);
    });

    const handleRoomState = (payload) => {
      if (payload?.match) setMatch(payload.match);
    };

    const handleMatchStart = (payload) => {
      if (payload?.roomCode === roomCode) {
        navigate(`/duel/${roomCode}`, { replace: true });
      }
    };

    socket.on('room:state', handleRoomState);
    socket.on('match:start', handleMatchStart);

    return () => {
      socket.off('room:state', handleRoomState);
      socket.off('match:start', handleMatchStart);
    };
  }, [socket, connected, roomCode, navigate]);

  const myPlayer = match?.players?.find((p) => (p.userId?._id || p.userId).toString() === myId);

  const toggleReady = () => {
    if (!socket || !myPlayer) return;
    socket.emit('player:ready', { roomCode, ready: !myPlayer.ready }, (ack) => {
      if (ack?.error) setError(ack.error);
    });
  };

  const copyText = async (text, setter) => {
    try {
      await navigator.clipboard.writeText(text);
      setter(true);
      setTimeout(() => setter(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-bg-base">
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

  const mins = Math.round((match?.durationSec || 900) / 60);

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col justify-between bg-bg-base">
      <div className="mx-auto w-full max-w-[1000px] px-4 py-10 sm:px-6">
        <div className="rounded-lg border border-border-subtle bg-surface-1 p-6 elev-1 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-6">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-accent">
                <span className="relative flex h-2 w-2">
                  <span className="live-dot-halo absolute inline-flex h-full w-full rounded-full bg-accent opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
                </span>
                <span>{match?.mode === 'ranked' ? 'Ranked 1v1 Arena' : 'Private Duel Lobby'}</span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <span className="rounded-md border border-border-subtle bg-surface-3 px-4 py-2 font-mono text-3xl font-medium tracking-widest text-ink-primary sm:text-4xl">
                  {roomCode}
                </span>

                <button
                  type="button"
                  onClick={() => copyText(roomCode, setCopiedCode)}
                  className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-sm border border-border-strong bg-surface-2 px-3 text-xs font-medium text-ink-primary transition-colors duration-150 hover:bg-surface-3"
                >
                  {copiedCode ? <Check className="h-3.5 w-3.5 text-tone-success" strokeWidth={1.5} /> : <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />}
                  <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => copyText(`${window.location.origin}/lobby/${roomCode}`, setCopiedLink)}
                  className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-sm border border-accent-border bg-accent-subtle px-3 text-xs font-medium text-accent transition-colors duration-150"
                >
                  {copiedLink ? <Check className="h-3.5 w-3.5" strokeWidth={1.5} /> : <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />}
                  <span>{copiedLink ? 'Link Copied' : 'Invite Link'}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="flex h-9 items-center gap-1.5 rounded-sm border border-border-subtle bg-surface-2 px-3 text-ink-secondary">
                <Shield className="h-3.5 w-3.5 text-accent" strokeWidth={1.5} />
                Difficulty: <strong className="font-mono text-ink-primary">{match?.requestedDifficulty || 'Any'}</strong>
              </span>
              <span className="flex h-9 items-center gap-1.5 rounded-sm border border-border-subtle bg-surface-2 px-3 text-ink-secondary">
                <Clock className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.5} />
                Duration: <strong className="font-mono text-ink-primary">{String(mins).padStart(2, '0')}:00</strong>
              </span>
              {match?.externalProblemId && (
                <span className="flex h-9 items-center gap-1.5 rounded-sm border border-accent-border bg-accent-subtle px-3 text-accent">
                  Codeforces {match.externalProblemId.code}:{' '}
                  <strong className="text-ink-primary">{match.externalProblemId.title}</strong>
                </span>
              )}
            </div>
          </div>

          {error && (
            <div className="mt-4 rounded-sm border border-tone-danger-border bg-tone-danger-subtle px-4 py-2.5 text-xs text-tone-danger">
              {error}
            </div>
          )}

          {/* Player Slots */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {[0, 1].map((slot) => {
              const p = match?.players?.[slot];
              if (!p) {
                return (
                  <div
                    key={slot}
                    className="flex min-h-[144px] flex-col items-center justify-center rounded-md border border-dashed border-border-strong bg-surface-2 p-5 text-center"
                  >
                    <div className="h-8 w-8 animate-pulse rounded-full bg-surface-3" />
                    <p className="mt-3 text-sm font-medium text-ink-secondary">
                      Waiting for opponent to join...
                    </p>
                    <p className="mt-1 font-mono text-xs text-ink-muted">Share room {roomCode}</p>
                  </div>
                );
              }

              const pUser = p.userId || {};
              const isMe = (pUser._id || p.userId).toString() === myId;

              return (
                <div
                  key={slot}
                  className={`rounded-md border p-5 transition-colors duration-150 ${
                    p.ready
                      ? 'border-tone-success-border bg-tone-success-subtle'
                      : 'border-border-subtle bg-surface-2'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full border border-border-strong bg-surface-3 font-mono text-sm font-medium text-ink-primary">
                        {(pUser.name || 'P').slice(0, 2).toUpperCase()}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-ink-primary">{pUser.name || 'Player'}</span>
                          {isMe && (
                            <span className="rounded-sm bg-accent-subtle px-1.5 py-0.5 font-mono text-[10px] font-medium text-accent">
                              YOU
                            </span>
                          )}
                        </div>
                        <div className="font-mono text-xs text-ink-secondary">
                          Rating: {pUser.rating ?? 1200}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`flex items-center gap-1 font-mono text-xs ${
                        p.connected ? 'text-tone-success' : 'text-tone-warning'
                      }`}
                    >
                      {p.connected ? <Wifi className="h-3.5 w-3.5" strokeWidth={1.5} /> : <WifiOff className="h-3.5 w-3.5" strokeWidth={1.5} />}
                      {p.connected ? 'Online' : 'Offline'}
                    </span>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-border-subtle pt-3">
                    <span className="text-xs text-ink-muted">Readiness</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 font-mono text-xs font-medium ${
                        p.ready
                          ? 'border-tone-success-border bg-tone-success-subtle text-tone-success'
                          : 'border-border-strong bg-surface-3 text-ink-secondary'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {p.ready ? 'Ready' : 'Waiting'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle pt-5">
            <p className="text-xs text-ink-secondary">
              The duel begins automatically once both players are connected and marked Ready.
            </p>

            <button
              type="button"
              onClick={toggleReady}
              disabled={!myPlayer}
              className={`focus-ring h-11 rounded-md px-6 text-sm font-medium transition-colors duration-150 ${
                myPlayer?.ready
                  ? 'border border-border-strong bg-surface-2 text-ink-primary hover:bg-surface-3'
                  : 'bg-accent text-accent-on hover:bg-accent-hover'
              }`}
            >
              {myPlayer?.ready ? 'Cancel Ready' : 'Mark Ready'}
            </button>
          </div>
        </div>
      </div>

      <StatusFooter />
    </div>
  );
}
