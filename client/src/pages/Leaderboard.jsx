import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { leaderboardApi } from '../api/leaderboardApi';
import { useAuth } from '../context/AuthContext';
import StatusFooter from '../components/StatusFooter';

export default function Leaderboard() {
  const { user: currentUser, isAuthenticated } = useAuth();
  const currentId = (currentUser?._id || currentUser?.id || '').toString();

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await leaderboardApi.list({ page, limit: 20, search });
        if (!cancelled) {
          setUsers(data.users || []);
          setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
        }
      } catch {
        // ignore network errors cleanly
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [page, search]);

  // Restrained podium for top 3 when on page 1 without search
  const showPodium = page === 1 && !search && users.length >= 3;
  const podiumOrder = showPodium ? [users[1], users[0], users[2]] : [];

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col justify-between bg-bg-base">
      <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6">
        <div>
          <h1 className="font-display text-[32px] font-semibold tracking-[-0.02em] text-ink-primary sm:text-[40px]">
            Global Rankings
          </h1>
          <p className="mt-1 font-mono text-xs text-ink-muted">
            {pagination.total} ranked competitors · Updated live after every duel
          </p>
        </div>

        {/* Restrained 3-card Podium (no gold gradients, no crowns — Rank #1 gets 2px accent top border) */}
        {showPodium && (
          <div className="mt-6 grid items-end gap-4 md:grid-cols-3">
            {podiumOrder.map((p) => {
              const isFirst = p.rank === 1;
              return (
                <div
                  key={p._id}
                  className={`flex flex-col justify-between rounded-md border bg-surface-1 p-5 elev-1 ${
                    isFirst
                      ? 'min-h-[168px] border-border-subtle border-t-2 border-t-accent'
                      : p.rank === 2
                      ? 'min-h-[148px] border-border-subtle'
                      : 'min-h-[136px] border-border-subtle'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-display text-2xl font-semibold ${
                        isFirst ? 'text-accent' : 'text-ink-muted'
                      }`}
                    >
                      #{String(p.rank).padStart(2, '0')}
                    </span>
                    <span className="font-mono text-xs text-tone-success">{p.winRate}% WR</span>
                  </div>

                  <div className="mt-4 flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full border border-border-strong bg-surface-3 font-mono text-xs font-medium text-ink-primary">
                      {(p.name || 'U').slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      {isAuthenticated ? (
                        <Link
                          to={`/profile/${p._id}`}
                          className="block truncate text-sm font-medium text-ink-primary hover:text-accent"
                        >
                          {p.name}
                        </Link>
                      ) : (
                        <div className="truncate text-sm font-medium text-ink-primary">{p.name}</div>
                      )}
                      <div className="font-mono text-xs text-ink-secondary">{p.rating} Elo</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Filter + Search Strip */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 border-b border-border-subtle">
            <span className="border-b-2 border-accent pb-2 text-xs font-medium text-ink-primary">
              Global
            </span>
            <span className="pb-2 text-xs font-medium text-ink-muted">Elo Ladder</span>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" strokeWidth={1.5} />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Find handle..."
              className="focus-ring h-10 w-full rounded-sm border border-border-subtle bg-surface-3 pl-9 pr-14 text-sm text-ink-primary placeholder-ink-muted"
            />
            <span className="keycap pointer-events-none absolute right-2.5 top-2.5">Cmd K</span>
          </div>
        </div>

        {/* Table */}
        <div className="mt-4 overflow-hidden rounded-md border border-border-subtle bg-surface-1 elev-1">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border-subtle bg-surface-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                <tr>
                  <th className="px-5 py-3">Rank</th>
                  <th className="px-5 py-3">Coder</th>
                  <th className="px-5 py-3">Rating</th>
                  <th className="px-5 py-3">W / L / D</th>
                  <th className="px-5 py-3">Win Rate</th>
                  <th className="px-5 py-3">Solved</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center font-mono text-xs text-ink-muted">
                      Loading rankings...
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-sm text-ink-muted">
                      No coders matched your search.
                    </td>
                  </tr>
                ) : (
                  users.map((row) => {
                    const isMe = row._id.toString() === currentId;
                    return (
                      <tr
                        key={row._id}
                        className={`h-12 transition-colors duration-150 ${
                          isMe ? 'bg-accent-subtle' : 'hover:bg-surface-2'
                        }`}
                      >
                        <td
                          className={`px-5 font-mono text-[13px] font-medium ${
                            isMe ? 'text-accent' : 'text-ink-muted'
                          }`}
                        >
                          #{String(row.rank).padStart(2, '0')}
                        </td>
                        <td className="px-5">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface-3 font-mono text-[10px] font-medium text-ink-primary">
                              {(row.name || 'U').slice(0, 2).toUpperCase()}
                            </span>
                            {isAuthenticated ? (
                              <Link
                                to={`/profile/${row._id}`}
                                className="max-w-[220px] truncate font-medium text-ink-primary hover:text-accent"
                              >
                                {row.name}
                              </Link>
                            ) : (
                              <span className="max-w-[220px] truncate font-medium text-ink-primary">
                                {row.name}
                              </span>
                            )}
                            {isMe && (
                              <span className="rounded-sm bg-accent-subtle px-1.5 py-0.5 font-mono text-[10px] font-medium text-accent">
                                YOU
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 font-mono text-[13px] font-medium text-ink-primary">
                          {row.rating}
                        </td>
                        <td className="px-5 font-mono text-xs text-ink-secondary">
                          {row.wins} / {row.losses} / {row.draws}
                        </td>
                        <td className="px-5 font-mono text-xs text-tone-success">{row.winRate}%</td>
                        <td className="px-5 font-mono text-xs text-ink-muted">{row.solvedCount}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-border-subtle px-5 py-3 font-mono text-xs text-ink-muted">
            <span>
              Page {pagination.page} of {pagination.totalPages}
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
                disabled={page >= pagination.totalPages}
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
