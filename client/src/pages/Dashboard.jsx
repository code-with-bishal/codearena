import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Clock, KeyRound, Loader2, PlusCircle, Search, Swords, Trophy, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { roomApi } from '../api/roomApi';
import { userApi } from '../api/userApi';
import StatusFooter from '../components/StatusFooter';

export default function Dashboard() {
  const { user } = useAuth();
  const { socket, connected } = useSocket();
  const navigate = useNavigate();

  const [difficulty, setDifficulty] = useState('Any');
  const [durationSec, setDurationSec] = useState('auto');
  const [joinCode, setJoinCode] = useState('');
  const [busyAction, setBusyAction] = useState('');
  const [error, setError] = useState('');
  const [recentMatches, setRecentMatches] = useState([]);

  const [searching, setSearching] = useState(false);
  const [waitSeconds, setWaitSeconds] = useState(0);

  const userId = user?._id || user?.id;

  useEffect(() => {
    if (!userId) return;
    userApi
      .getMatches(userId, { page: 1, limit: 5 })
      .then((res) => setRecentMatches(res.matches || []))
      .catch(() => {});
  }, [userId]);

  useEffect(() => {
    if (!searching) {
      setWaitSeconds(0);
      return undefined;
    }
    const id = setInterval(() => setWaitSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [searching]);

  useEffect(() => {
    if (!socket) return undefined;

    const handleFound = ({ roomCode }) => {
      setSearching(false);
      navigate(`/lobby/${roomCode}`);
    };

    const handleCancelled = () => {
      setSearching(false);
    };

    socket.on('matchmaking:found', handleFound);
    socket.on('matchmaking:cancelled', handleCancelled);

    return () => {
      socket.off('matchmaking:found', handleFound);
      socket.off('matchmaking:cancelled', handleCancelled);
    };
  }, [socket, navigate]);

  const handleCreateRoom = async () => {
    setError('');
    setBusyAction('create');
    try {
      const data = await roomApi.create({ difficulty, durationSec });
      navigate(`/lobby/${data.match.roomCode}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create room');
    } finally {
      setBusyAction('');
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length !== 6) {
      setError('Please enter a valid 6-character room code.');
      return;
    }
    setError('');
    setBusyAction('join');
    try {
      const data = await roomApi.join(cleaned);
      if (data.match.status === 'active') {
        navigate(`/duel/${data.match.roomCode}`);
      } else if (data.match.status === 'completed') {
        navigate(`/result/${data.match.roomCode}`);
      } else {
        navigate(`/lobby/${data.match.roomCode}`);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Could not join room');
    } finally {
      setBusyAction('');
    }
  };

  const handleStartMatchmaking = () => {
    setError('');
    if (!socket || !connected) {
      setError('Socket connection is not ready yet. Please wait a second and retry.');
      return;
    }
    setSearching(true);
    socket.emit('matchmaking:join', {}, (ack) => {
      if (ack?.error) {
        setSearching(false);
        setError(ack.error);
      }
    });
  };

  const handleCancelMatchmaking = () => {
    if (socket) {
      socket.emit('matchmaking:cancel');
    }
    setSearching(false);
  };

  const totalMatches = (user?.wins || 0) + (user?.losses || 0) + (user?.draws || 0);
  const winRate = totalMatches > 0 ? Math.round(((user?.wins || 0) / totalMatches) * 100) : 0;

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col justify-between bg-bg-base">
      <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6">
        {/* Header Bar */}
        <div className="flex flex-col justify-between gap-4 rounded-md border border-border-subtle bg-surface-1 p-6 elev-1 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-accent">
              <span className="relative flex h-2 w-2">
                <span className="live-dot-halo absolute inline-flex h-full w-full rounded-full bg-accent opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
              </span>
              <span>Arena Command Center</span>
            </div>
            <h1 className="mt-1.5 font-display text-[28px] font-semibold tracking-[-0.015em] text-ink-primary">
              Ready to duel, {user?.name}
            </h1>
            <p className="mt-1 flex items-center gap-2 text-xs text-ink-secondary">
              <span>Challenge a rival via room code or queue for Elo matchmaking.</span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-[11px] ${
                  connected
                    ? 'border-tone-success-border bg-tone-success-subtle text-tone-success'
                    : 'border-tone-warning-border bg-tone-warning-subtle text-tone-warning'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${connected ? 'bg-tone-success' : 'bg-tone-warning'}`} />
                {connected ? 'Socket Online' : 'Connecting...'}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-5 rounded-sm border border-border-subtle bg-surface-2 px-5 py-3">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-muted">Elo</div>
              <div className="font-mono text-2xl font-medium text-accent">{user?.rating ?? 1200}</div>
            </div>
            <div className="h-8 w-px bg-border-subtle" />
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-muted">W / L / D</div>
              <div className="font-mono text-sm font-medium text-ink-primary">
                {user?.wins ?? 0} / {user?.losses ?? 0} / {user?.draws ?? 0}
              </div>
            </div>
            <div className="h-8 w-px bg-border-subtle" />
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-muted">Win Rate</div>
              <div className="font-mono text-sm font-medium text-ink-primary">{winRate}%</div>
            </div>
          </div>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-sm border border-tone-danger-border bg-tone-danger-subtle px-4 py-3 text-xs text-tone-danger">
            <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span>{error}</span>
          </div>
        )}

        {/* 3 Action Cards */}
        <div className="mt-6 grid gap-5 lg:grid-cols-3">
          {/* Ranked Matchmaking (Primary Accent Action) */}
          <div className="flex flex-col justify-between rounded-md border border-border-subtle bg-surface-1 p-6 elev-1">
            <div>
              <div className="flex items-center gap-2 text-accent">
                <Swords className="h-4 w-4" strokeWidth={1.5} />
                <h2 className="text-base font-semibold text-ink-primary">Ranked 1v1 Queue</h2>
              </div>
              <p className="mt-1 text-xs leading-5 text-ink-secondary">
                Pairs you with an opponent near your Elo (±150 expanding +100 every 10s).
              </p>

              <div className="mt-5 space-y-2 rounded-sm border border-border-subtle bg-surface-3 p-3.5 font-mono text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">Elo Bracket</span>
                  <span className="text-ink-primary">
                    {Math.max(100, (user?.rating ?? 1200) - (150 + Math.floor(waitSeconds / 10) * 100))} –{' '}
                    {(user?.rating ?? 1200) + (150 + Math.floor(waitSeconds / 10) * 100)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">Format</span>
                  <span className="text-ink-primary">10/15/25m (by difficulty) · K=32 Elo</span>
                </div>
              </div>
            </div>

            <div className="mt-5">
              {searching ? (
                <div className="space-y-2">
                  <div className="flex h-10 items-center justify-center gap-2 rounded-sm border border-accent-border bg-accent-subtle text-xs font-medium text-accent">
                    <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
                    <span className="font-mono">Searching... ({waitSeconds}s)</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCancelMatchmaking}
                    className="focus-ring flex h-9 w-full items-center justify-center gap-1.5 rounded-sm border border-border-strong bg-surface-2 text-xs font-medium text-ink-secondary hover:text-ink-primary"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Cancel Queue</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleStartMatchmaking}
                  className="focus-ring flex h-10 w-full items-center justify-center gap-2 rounded-sm bg-accent text-[13px] font-medium text-accent-on transition-colors duration-150 hover:bg-accent-hover"
                >
                  <Search className="h-4 w-4" strokeWidth={1.5} />
                  <span>Find Opponent</span>
                </button>
              )}
            </div>
          </div>

          {/* Create Private Room */}
          <div className="flex flex-col justify-between rounded-md border border-border-subtle bg-surface-1 p-6 elev-1">
            <div>
              <div className="flex items-center gap-2 text-ink-primary">
                <PlusCircle className="h-4 w-4 text-accent" strokeWidth={1.5} />
                <h2 className="text-base font-semibold">Create Private Room</h2>
              </div>
              <p className="mt-1 text-xs leading-5 text-ink-secondary">
                Generate a 6-char invite code with custom difficulty and timer.
              </p>

              <div className="mt-5 space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-secondary">Difficulty</label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className="focus-ring h-10 w-full rounded-sm border border-border-subtle bg-surface-3 px-3 text-sm text-ink-primary"
                  >
                    <option value="Any">Any Difficulty</option>
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-secondary">Duration</label>
                  <select
                    value={durationSec}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDurationSec(val === 'auto' ? 'auto' : Number(val));
                    }}
                    className="focus-ring h-10 w-full rounded-sm border border-border-subtle bg-surface-3 px-3 text-sm text-ink-primary"
                  >
                    <option value="auto">
                      Auto (
                      {difficulty === 'Easy'
                        ? '10 min'
                        : difficulty === 'Medium'
                        ? '15 min'
                        : difficulty === 'Hard'
                        ? '25 min'
                        : '10m / 15m / 25m'}
                      )
                    </option>
                    <option value={600}>10 Minutes</option>
                    <option value={900}>15 Minutes</option>
                    <option value={1200}>20 Minutes</option>
                    <option value={1500}>25 Minutes</option>
                    <option value={1800}>30 Minutes</option>
                  </select>
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={busyAction === 'create'}
              onClick={handleCreateRoom}
              className="focus-ring mt-5 h-10 w-full rounded-sm border border-border-strong bg-surface-2 text-[13px] font-medium text-ink-primary transition-colors duration-150 hover:bg-surface-3 disabled:opacity-60"
            >
              {busyAction === 'create' ? 'Creating Room...' : 'Create Room'}
            </button>
          </div>

          {/* Join by Code */}
          <form
            onSubmit={handleJoinRoom}
            className="flex flex-col justify-between rounded-md border border-border-subtle bg-surface-1 p-6 elev-1"
          >
            <div>
              <div className="flex items-center gap-2 text-ink-primary">
                <KeyRound className="h-4 w-4 text-accent" strokeWidth={1.5} />
                <h2 className="text-base font-semibold">Join Room by Code</h2>
              </div>
              <p className="mt-1 text-xs leading-5 text-ink-secondary">
                Enter your opponent&apos;s 6-character code to enter their duel lobby.
              </p>

              <div className="mt-5">
                <label className="mb-1 block text-xs font-medium text-ink-secondary">Room Code</label>
                <input
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="A7K9P2"
                  className="focus-ring h-10 w-full rounded-sm border border-border-subtle bg-surface-3 px-3 font-mono text-base uppercase tracking-widest text-ink-primary placeholder-ink-muted"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busyAction === 'join'}
              className="focus-ring mt-5 h-10 w-full rounded-sm border border-border-strong bg-surface-2 text-[13px] font-medium text-ink-primary transition-colors duration-150 hover:bg-surface-3 disabled:opacity-60"
            >
              {busyAction === 'join' ? 'Joining Lobby...' : 'Join Lobby'}
            </button>
          </form>
        </div>

        {/* Recent 5 Duels */}
        <div className="mt-6 rounded-md border border-border-subtle bg-surface-1 p-6 elev-1">
          <div className="flex items-center justify-between border-b border-border-subtle pb-4">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-ink-muted" strokeWidth={1.5} />
              <h2 className="text-base font-semibold text-ink-primary">Recent Duels</h2>
            </div>
            <Link
              to={`/profile/${userId}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:text-accent-hover"
            >
              <Trophy className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Full telemetry</span>
            </Link>
          </div>

          {recentMatches.length === 0 ? (
            <p className="pt-4 text-sm text-ink-muted">
              No recent matches yet. Queue for a ranked match or create a private room above.
            </p>
          ) : (
            <div className="divide-y divide-border-subtle">
              {recentMatches.map((m) => (
                <div key={m._id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <Link to={`/result/${m.roomCode}`} className="font-medium text-ink-primary hover:text-accent">
                      {m.problem?.title || `Room ${m.roomCode}`}
                    </Link>
                    <div className="font-mono text-xs text-ink-muted">
                      vs {m.opponent?.name || 'Opponent'} · {m.mode}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 font-mono text-xs">
                    <span
                      className={`rounded-sm border px-2 py-0.5 uppercase ${
                        m.result === 'win'
                          ? 'border-tone-success-border bg-tone-success-subtle text-tone-success'
                          : m.result === 'loss'
                          ? 'border-tone-danger-border bg-tone-danger-subtle text-tone-danger'
                          : 'border-tone-warning-border bg-tone-warning-subtle text-tone-warning'
                      }`}
                    >
                      {m.result}
                    </span>
                    <span
                      className={
                        m.ratingDelta > 0
                          ? 'text-tone-success'
                          : m.ratingDelta < 0
                          ? 'text-tone-danger'
                          : 'text-ink-muted'
                      }
                    >
                      {m.ratingDelta >= 0 ? '+' : ''}
                      {m.ratingDelta}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <StatusFooter />
    </div>
  );
}
