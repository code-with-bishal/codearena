import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChevronLeft, ChevronRight, Flame } from 'lucide-react';
import { userApi } from '../api/userApi';
import { getDifficultyBadgeClass } from '../utils/verdicts';
import StatusFooter from '../components/StatusFooter';

export default function Profile() {
  const { id } = useParams();

  const [stats, setStats] = useState(null);
  const [matchesData, setMatchesData] = useState({ matches: [], pagination: { page: 1, totalPages: 1 } });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setPage(1);
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [statsRes, matchesRes] = await Promise.all([
          userApi.getStats(id),
          userApi.getMatches(id, { page, limit: 10 }),
        ]);
        if (!cancelled) {
          setStats(statsRes);
          setMatchesData(matchesRes);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.error || 'Failed to load profile');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id, page]);

  // 53x7 UTC calendar activity grid from real duels & submissions
  const heatmapCells = useMemo(() => {
    const activityMap = new Map();
    for (const item of stats?.activity || []) {
      activityMap.set(item.date, item);
    }

    const now = new Date();
    const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const endOfWeek = new Date(todayUtc);
    endOfWeek.setUTCDate(endOfWeek.getUTCDate() + (6 - endOfWeek.getUTCDay()));

    const startDate = new Date(endOfWeek);
    startDate.setUTCDate(startDate.getUTCDate() - (53 * 7 - 1));

    const cells = [];
    for (let i = 0; i < 53 * 7; i++) {
      const cellDate = new Date(startDate);
      cellDate.setUTCDate(startDate.getUTCDate() + i);
      const isFuture = cellDate > todayUtc;
      const dateStr = cellDate.toISOString().slice(0, 10);
      const entry = activityMap.get(dateStr);
      const count = entry?.count || 0;
      const duels = entry?.duels || 0;
      const submissions = entry?.submissions || 0;

      let lvl = 0;
      if (count >= 6) lvl = 4;
      else if (count >= 4) lvl = 3;
      else if (count >= 2) lvl = 2;
      else if (count >= 1) lvl = 1;

      const label = isFuture
        ? ''
        : count === 0
        ? `${dateStr}: No activity`
        : `${dateStr}: ${duels} duel${duels === 1 ? '' : 's'}, ${submissions} submission${
            submissions === 1 ? '' : 's'
          }`;

      cells.push({ dateStr, lvl, isFuture, label });
    }
    return cells;
  }, [stats?.activity]);

  if (loading && !stats) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-bg-base">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      </div>
    );
  }

  if (error || !stats?.user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-md border border-tone-danger-border bg-tone-danger-subtle p-6 text-sm text-tone-danger">
          {error || 'User not found'}
        </div>
      </div>
    );
  }

  const profile = stats.user;

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col justify-between bg-bg-base">
      <div className="mx-auto w-full max-w-[1200px] space-y-6 px-4 py-8 sm:px-6">
        {/* Profile Header */}
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-md border border-border-subtle bg-surface-1 p-6 elev-1">
          <div className="flex items-center gap-4">
            <span className="flex h-16 w-16 items-center justify-center rounded-full border border-border-strong bg-surface-3 font-mono text-lg font-medium text-ink-primary">
              {(profile.name || 'U').slice(0, 2).toUpperCase()}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-[28px] font-semibold tracking-[-0.015em] text-ink-primary">
                  {profile.name}
                </h1>
                <span className="font-mono text-sm font-medium text-accent">
                  {profile.rating >= 1800 ? 'Expert' : 'Competitor'} · {profile.rating}
                </span>
              </div>
              <p className="mt-1 font-mono text-xs text-ink-secondary">
                {profile.solvedCount} problems solved · {profile.matchesPlayed} duels completed
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              ['Elo Rating', profile.rating, 'text-accent'],
              ['W / L / D', `${profile.wins}/${profile.losses}/${profile.draws}`, 'text-ink-primary'],
              ['Win Rate', `${profile.winRate}%`, 'text-tone-success'],
              ['Solved', profile.solvedCount, 'text-ink-primary'],
              [
                'Streak',
                `${stats.streaks?.current || 0}d`,
                (stats.streaks?.current || 0) > 0 ? 'text-accent' : 'text-ink-muted',
              ],
            ].map(([lbl, val, cls]) => (
              <div key={lbl} className="rounded-sm border border-border-subtle bg-surface-2 px-4 py-2.5">
                <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                  {lbl === 'Streak' && <Flame className="h-3 w-3 text-accent" strokeWidth={1.75} />}
                  <span>{lbl}</span>
                </div>
                <div className={`mt-0.5 font-mono text-base font-medium ${cls}`}>{val}</div>
              </div>
            ))}
          </div>
        </div>

        {/* 53x7 Submission Heatmap */}
        <div className="rounded-md border border-border-subtle bg-surface-1 p-6 elev-1">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-ink-primary">
              Activity Telemetry · 53 weeks
            </span>
            <div className="flex flex-wrap items-center gap-4">
              <span className="font-mono text-xs text-ink-muted">
                {profile.matchesPlayed} duels · {profile.solvedCount} solved · best streak{' '}
                {stats.streaks?.longest || 0}d
              </span>
              <div className="hidden items-center gap-1 font-mono text-[10px] text-ink-muted sm:flex">
                <span>Less</span>
                {[0, 1, 2, 3, 4].map((lvl) => (
                  <span
                    key={lvl}
                    className="h-2.5 w-2.5 rounded-[2px]"
                    style={{ backgroundColor: `var(--heat-${lvl})` }}
                  />
                ))}
                <span>More</span>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto pb-1">
            <div
              className="grid grid-flow-col grid-rows-7 gap-[3px]"
              style={{ width: 'max-content' }}
            >
              {heatmapCells.map((cell) => (
                <span
                  key={cell.dateStr}
                  title={cell.label}
                  className={`h-3 w-3 rounded-[2px] ${cell.isFuture ? 'invisible' : ''}`}
                  style={{ backgroundColor: `var(--heat-${cell.lvl})` }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Recharts Difficulty & Topic Analytics */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-md border border-border-subtle bg-surface-1 p-6 elev-1">
            <h2 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
              Performance by Difficulty
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.byDifficulty || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis dataKey="difficulty" stroke="var(--text-muted)" fontSize={12} />
                  <YAxis stroke="var(--text-muted)" fontSize={12} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--surface-2)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: '6px',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <Legend />
                  <Bar dataKey="solved" name="Solved" fill="var(--success)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="attempts" name="Submissions" fill="var(--accent-default)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-md border border-border-subtle bg-surface-1 p-6 elev-1">
            <h2 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
              Topic Breakdown
            </h2>
            {stats.byTag?.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.byTag}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                    <XAxis dataKey="tag" stroke="var(--text-muted)" fontSize={11} />
                    <YAxis stroke="var(--text-muted)" fontSize={12} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--surface-2)',
                        border: '1px solid var(--border-strong)',
                        borderRadius: '6px',
                        color: 'var(--text-primary)',
                      }}
                    />
                    <Legend />
                    <Bar dataKey="solved" name="Solved" fill="var(--success)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="attempts" name="Attempts" fill="var(--accent-default)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex h-64 items-center justify-center font-mono text-xs text-ink-muted">
                Submit solutions in duels to unlock topic analytics.
              </div>
            )}
          </div>
        </div>

        {/* Geometric Badges */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {(stats.badges || []).map((b) => (
            <div
              key={b.id}
              title={b.description}
              className={`flex flex-col items-center justify-center gap-2 rounded-md border p-4 transition-opacity ${
                b.unlocked
                  ? 'border-border-strong bg-surface-1'
                  : 'border-border-subtle bg-surface-1 opacity-45'
              }`}
            >
              <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
                <polygon
                  points="14,2 25,8 25,20 14,26 3,20 3,8"
                  fill={b.unlocked ? 'var(--accent-default)' : 'var(--heat-0)'}
                  stroke={b.unlocked ? 'none' : 'var(--border-strong)'}
                  strokeWidth={b.unlocked ? 0 : 1.5}
                />
              </svg>
              <span
                className={`text-center text-xs font-medium ${
                  b.unlocked ? 'text-ink-primary' : 'text-ink-muted'
                }`}
              >
                {b.name}
              </span>
            </div>
          ))}
        </div>

        {/* Match History */}
        <div className="overflow-hidden rounded-md border border-border-subtle bg-surface-1 elev-1">
          <div className="border-b border-border-subtle px-5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
            Match History
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border-subtle bg-surface-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                <tr>
                  <th className="px-5 py-3">Problem</th>
                  <th className="px-5 py-3">Opponent</th>
                  <th className="px-5 py-3">Mode</th>
                  <th className="px-5 py-3">Result</th>
                  <th className="px-5 py-3">Score</th>
                  <th className="px-5 py-3">Delta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {matchesData.matches.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-sm text-ink-muted">
                      No completed duels yet.
                    </td>
                  </tr>
                ) : (
                  matchesData.matches.map((m) => (
                    <tr key={m._id} className="h-12 hover:bg-surface-2">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-ink-primary">{m.problem?.title || 'Problem'}</span>
                          {m.problem?.difficulty && (
                            <span
                              className={`rounded-sm border px-1.5 py-0.5 text-[10px] ${getDifficultyBadgeClass(
                                m.problem.difficulty
                              )}`}
                            >
                              {m.problem.difficulty}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        {m.opponent ? (
                          <Link
                            to={`/profile/${m.opponent._id}`}
                            className="text-ink-secondary hover:text-accent"
                          >
                            {m.opponent.name} ({m.opponent.rating})
                          </Link>
                        ) : (
                          <span className="text-ink-muted">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3 font-mono text-xs uppercase text-ink-muted">{m.mode}</td>
                      <td className="px-5 py-3">
                        <span
                          className={`rounded-sm border px-2 py-0.5 font-mono text-xs uppercase ${
                            m.result === 'win'
                              ? 'border-tone-success-border bg-tone-success-subtle text-tone-success'
                              : m.result === 'loss'
                              ? 'border-tone-danger-border bg-tone-danger-subtle text-tone-danger'
                              : 'border-tone-warning-border bg-tone-warning-subtle text-tone-warning'
                          }`}
                        >
                          {m.result}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-ink-secondary">
                        {m.bestTestsPassed}/{m.totalTests}
                      </td>
                      <td
                        className={`px-5 py-3 font-mono text-xs font-medium ${
                          m.ratingDelta > 0
                            ? 'text-tone-success'
                            : m.ratingDelta < 0
                            ? 'text-tone-danger'
                            : 'text-ink-muted'
                        }`}
                      >
                        {m.ratingDelta >= 0 ? '+' : ''}
                        {m.ratingDelta}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-border-subtle px-5 py-3 font-mono text-xs text-ink-muted">
            <span>
              Page {matchesData.pagination.page} of {matchesData.pagination.totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="focus-ring inline-flex h-7 items-center gap-1 rounded-sm border border-border-strong bg-surface-2 px-2.5 text-ink-primary hover:bg-surface-3 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
                Prev
              </button>
              <button
                type="button"
                disabled={page >= matchesData.pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="focus-ring inline-flex h-7 items-center gap-1 rounded-sm border border-border-strong bg-surface-2 px-2.5 text-ink-primary hover:bg-surface-3 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <StatusFooter />
    </div>
  );
}
