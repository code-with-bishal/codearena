import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  ExternalLink,
  Filter,
  RefreshCw,
  Search,
  Shuffle,
  Swords,
  X,
} from 'lucide-react';
import { problemApi } from '../api/problemApi';
import { roomApi } from '../api/roomApi';
import { useAuth } from '../context/AuthContext';
import { getDifficultyBadgeClass } from '../utils/verdicts';
import StatusFooter from '../components/StatusFooter';

const ALL_TOPICS = [
  'Arrays',
  'Strings',
  'Hash Maps',
  'Two Pointers',
  'Sliding Window',
  'Stacks',
  'Binary Search',
  'Intervals',
  'Heaps',
  'Trees',
  'Graphs',
  'DP',
  'Greedy',
  'Bit Manipulation',
  'Math',
];

const ARENA_TRACKS = [
  'All',
  'LeetCode Track',
  'GeeksforGeeks Track',
  'HackerRank Track',
  'Codeforces Track',
  'CodeArena Track',
];

const EXTERNAL_PLATFORMS = ['All', 'Codeforces', 'LeetCode', 'HackerRank', 'GeeksforGeeks'];

const BANK_PAGE_SIZE = 20;

export default function Problems() {
  const { isAuthenticated, isAdmin, user } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('bank');

  const [problems, setProblems] = useState([]);
  const [bankLoading, setBankLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedDiffs, setSelectedDiffs] = useState([]);
  const [selectedTopics, setSelectedTopics] = useState([]);
  const [selectedTrack, setSelectedTrack] = useState('All');
  const [selectedId, setSelectedId] = useState(null);
  const [bankPage, setBankPage] = useState(1);

  const [extPlatform, setExtPlatform] = useState('All');
  const [extData, setExtData] = useState({
    problems: [],
    total: 0,
    page: 1,
    totalPages: 1,
    platformCounts: {},
  });
  const [extLoading, setExtLoading] = useState(false);
  const [extPage, setExtPage] = useState(1);
  const [syncing, setSyncing] = useState(false);
  const [syncNote, setSyncNote] = useState('');

  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [launchingId, setLaunchingId] = useState(null);

  const solvedSet = useMemo(
    () => new Set((user?.solvedProblems || []).map(String)),
    [user?.solvedProblems]
  );

  useEffect(() => {
    let cancelled = false;
    problemApi
      .list()
      .then((res) => {
        if (!cancelled) {
          const list = res.problems || [];
          setProblems(list);
          if (list[0]?._id) setSelectedId(list[0]._id);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setBankLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const loadExternal = useCallback(async () => {
    setExtLoading(true);
    try {
      const res = await problemApi.listExternal({
        platform: extPlatform === 'All' ? undefined : extPlatform,
        difficulty: selectedDiffs.length === 1 ? selectedDiffs[0] : undefined,
        tag: selectedTopics.length === 1 ? selectedTopics[0] : undefined,
        search: search.trim() || undefined,
        page: extPage,
        limit: 25,
      });
      setExtData(res);
    } catch {
      // ignore transient error
    } finally {
      setExtLoading(false);
    }
  }, [extPlatform, selectedDiffs, selectedTopics, search, extPage]);

  useEffect(() => {
    if (activeTab === 'external') {
      loadExternal();
    }
  }, [activeTab, loadExternal]);

  const filteredBank = useMemo(() => {
    return problems.filter((p) => {
      if (search && !p.title.toLowerCase().includes(search.toLowerCase())) return false;
      if (selectedDiffs.length > 0 && !selectedDiffs.includes(p.difficulty)) return false;
      if (selectedTrack !== 'All' && (p.sourceTrack || 'CodeArena Track') !== selectedTrack) {
        return false;
      }
      if (
        selectedTopics.length > 0 &&
        !(p.tags || []).some((t) => selectedTopics.includes(t))
      ) {
        return false;
      }
      return true;
    });
  }, [problems, search, selectedDiffs, selectedTrack, selectedTopics]);

  const bankTotalPages = Math.max(1, Math.ceil(filteredBank.length / BANK_PAGE_SIZE));
  const pagedBank = useMemo(() => {
    const start = (bankPage - 1) * BANK_PAGE_SIZE;
    return filteredBank.slice(start, start + BANK_PAGE_SIZE);
  }, [filteredBank, bankPage]);

  useEffect(() => {
    setBankPage(1);
    setExtPage(1);
  }, [search, selectedDiffs, selectedTopics, selectedTrack, extPlatform]);

  const toggleDiff = (d) =>
    setSelectedDiffs((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));

  const toggleTopic = (t) =>
    setSelectedTopics((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));

  const startDuel = async ({ difficulty = 'Any', problemId = undefined } = {}) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setLaunchingId(problemId || 'random');
    try {
      const res = await roomApi.create({ difficulty, problemId, durationSec: 900 });
      navigate(`/lobby/${res.match.roomCode}`);
    } catch {
      navigate('/dashboard');
    } finally {
      setLaunchingId(null);
    }
  };

  const handleDuelExternal = async (item) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setLaunchingId(item._id);
    try {
      const data = await roomApi.create({ externalProblemId: item._id, durationSec: 900 });
      navigate(`/lobby/${data.match.roomCode}`);
    } catch {
      // ignore
    } finally {
      setLaunchingId(null);
    }
  };

  const handleSyncExternal = async () => {
    setSyncing(true);
    setSyncNote('');
    try {
      const { summary } = await problemApi.syncExternal({ limit: 2500 });
      setSyncNote(
        `Synced ${summary.curatedCount} curated + ${summary.codeforcesCount} Codeforces`
      );
      await loadExternal();
    } catch (err) {
      setSyncNote(err.response?.data?.error || 'Sync failed');
    } finally {
      setSyncing(false);
    }
  };

  const totalExternalCount = Object.values(extData.platformCounts || {}).reduce(
    (sum, v) => sum + Number(v || 0),
    0
  );

  const FilterPanel = (
    <div className="space-y-5">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-muted" strokeWidth={1.5} />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search title or code..."
          className="focus-ring h-10 w-full rounded-sm border border-border-subtle bg-surface-3 pl-9 pr-3 text-sm text-ink-primary placeholder-ink-muted"
        />
      </div>

      {activeTab === 'bank' ? (
        <div>
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
            Problem Track
          </div>
          <div className="space-y-1">
            {ARENA_TRACKS.map((track) => (
              <button
                key={track}
                type="button"
                onClick={() => setSelectedTrack(track)}
                className={`flex w-full items-center justify-between rounded-sm px-2.5 py-1.5 text-left text-xs font-medium transition-colors duration-150 ${
                  selectedTrack === track
                    ? 'bg-accent-subtle text-accent'
                    : 'text-ink-secondary hover:bg-surface-2 hover:text-ink-primary'
                }`}
              >
                <span>{track}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div>
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
            Platform Source
          </div>
          <div className="space-y-1">
            {EXTERNAL_PLATFORMS.map((plat) => {
              const count =
                plat === 'All' ? totalExternalCount : extData.platformCounts?.[plat] || 0;
              return (
                <button
                  key={plat}
                  type="button"
                  onClick={() => setExtPlatform(plat)}
                  className={`flex w-full items-center justify-between rounded-sm px-2.5 py-1.5 text-left text-xs font-medium transition-colors duration-150 ${
                    extPlatform === plat
                      ? 'bg-accent-subtle text-accent'
                      : 'text-ink-secondary hover:bg-surface-2 hover:text-ink-primary'
                  }`}
                >
                  <span>{plat}</span>
                  <span className="font-mono text-[11px] text-ink-muted">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
          Difficulty
        </div>
        <div className="space-y-2">
          {['Easy', 'Medium', 'Hard'].map((d) => {
            const checked = selectedDiffs.includes(d);
            return (
              <label key={d} className="flex cursor-pointer items-center gap-2.5 text-[13px] text-ink-primary">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleDiff(d)}
                  className="h-4 w-4 rounded-sm border border-border-strong accent-[var(--accent-default)]"
                />
                <span>{d}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div>
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
          Topics
        </div>
        <div className="flex flex-wrap gap-1.5">
          {ALL_TOPICS.map((t) => {
            const active = selectedTopics.includes(t);
            return (
              <button
                key={t}
                type="button"
                onClick={() => toggleTopic(t)}
                className={`rounded-sm border px-2 py-1 text-xs font-medium transition-colors duration-150 ${
                  active
                    ? 'border-accent-border bg-accent-subtle text-accent'
                    : 'border-border-subtle bg-surface-2 text-ink-secondary hover:bg-surface-3'
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>
      </div>

      {(selectedDiffs.length > 0 ||
        selectedTopics.length > 0 ||
        selectedTrack !== 'All' ||
        extPlatform !== 'All' ||
        search) && (
        <button
          type="button"
          onClick={() => {
            setSearch('');
            setSelectedDiffs([]);
            setSelectedTopics([]);
            setSelectedTrack('All');
            setExtPlatform('All');
          }}
          className="text-xs font-medium text-ink-muted hover:text-ink-primary"
        >
          Clear filters
        </button>
      )}
    </div>
  );

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col justify-between bg-bg-base">
      <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-baseline gap-3">
              <h1 className="font-display text-[32px] font-semibold tracking-[-0.02em] text-ink-primary sm:text-[40px]">
                Problems
              </h1>
              <span className="font-mono text-xs text-ink-muted">
                {activeTab === 'bank'
                  ? `${filteredBank.length} runnable`
                  : `${extData.total || 0} indexed`}
              </span>
            </div>
            <p className="mt-1 text-xs text-ink-secondary">
              Solve in-browser with Judge0 stdin/stdout tests, challenge a live duel, or browse external platform tracks.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-sm border border-border-strong bg-surface-2 px-3 text-[13px] font-medium text-ink-primary lg:hidden"
            >
              <Filter className="h-4 w-4" strokeWidth={1.5} />
              <span>Filter</span>
            </button>

            {activeTab === 'external' && isAdmin && (
              <button
                type="button"
                onClick={handleSyncExternal}
                disabled={syncing}
                className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-sm border border-border-strong bg-surface-2 px-3 text-[13px] font-medium text-ink-primary hover:bg-surface-3 disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} strokeWidth={1.5} />
                <span>{syncing ? 'Syncing...' : 'Sync API'}</span>
              </button>
            )}

            <button
              type="button"
              disabled={launchingId === 'random'}
              onClick={() => startDuel({ difficulty: 'Any' })}
              className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-sm bg-accent px-4 text-[13px] font-medium text-accent-on transition-colors duration-150 hover:bg-accent-hover disabled:opacity-60"
            >
              <Shuffle className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>{launchingId === 'random' ? 'Starting...' : 'Random duel'}</span>
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveTab('bank')}
              className={`relative pb-3 text-sm font-medium transition-colors duration-150 ${
                activeTab === 'bank' ? 'text-ink-primary' : 'text-ink-muted hover:text-ink-secondary'
              }`}
            >
              Arena Bank
              <span className="ml-2 rounded-sm bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-ink-secondary">
                {problems.length}
              </span>
              {activeTab === 'bank' && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 bg-accent" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('external')}
              className={`relative pb-3 text-sm font-medium transition-colors duration-150 ${
                activeTab === 'external' ? 'text-ink-primary' : 'text-ink-muted hover:text-ink-secondary'
              }`}
            >
              External Directory
              <span className="ml-2 rounded-sm bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-ink-secondary">
                CF · LC · HR · GFG
              </span>
              {activeTab === 'external' && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 bg-accent" />
              )}
            </button>
          </div>

          {syncNote && <span className="pb-2 font-mono text-xs text-tone-success">{syncNote}</span>}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <aside className="hidden rounded-md border border-border-subtle bg-surface-1 p-4 elev-1 lg:col-span-3 lg:block">
            {FilterPanel}
          </aside>

          <div className="lg:col-span-9">
            {activeTab === 'bank' ? (
              <>
                <div className="hidden overflow-hidden rounded-md border border-border-subtle bg-surface-1 elev-1 sm:block">
                  <div className="grid h-10 grid-cols-12 items-center border-b border-border-subtle bg-surface-2 px-4 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                    <span className="col-span-1">ID</span>
                    <span className="col-span-4">Title</span>
                    <span className="col-span-2">Difficulty</span>
                    <span className="col-span-3">Topics</span>
                    <span className="col-span-2 text-right">Action</span>
                  </div>

                  {bankLoading ? (
                    <div className="p-8 text-center font-mono text-xs text-ink-muted">
                      Loading runnable problem bank...
                    </div>
                  ) : pagedBank.length === 0 ? (
                    <div className="p-8 text-center text-sm text-ink-muted">
                      No problems match your active filters.
                    </div>
                  ) : (
                    pagedBank.map((p, idx) => {
                      const rowNum = (bankPage - 1) * BANK_PAGE_SIZE + idx + 1;
                      const isSelected = p._id === selectedId;
                      const isSolved = solvedSet.has(String(p._id));
                      const tags = p.tags || [];
                      return (
                        <div
                          key={p._id}
                          onClick={() => setSelectedId(p._id)}
                          className={`relative grid h-12 w-full cursor-pointer grid-cols-12 items-center border-b border-border-subtle px-4 transition-colors duration-150 last:border-b-0 ${
                            isSelected ? 'bg-accent-subtle' : 'hover:bg-surface-2'
                          }`}
                        >
                          {isSelected && (
                            <span className="absolute inset-y-0 left-0 w-0.5 bg-accent" />
                          )}
                          <span className="col-span-1 flex items-center gap-1.5 font-mono text-xs text-ink-muted">
                            {isSolved ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-tone-success" strokeWidth={1.5} />
                            ) : (
                              <Circle className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.5} />
                            )}
                            {String(rowNum).padStart(2, '0')}
                          </span>
                          <div className="col-span-4 min-w-0 pr-3">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/practice/${p._id}`);
                              }}
                              className="block max-w-full truncate text-left text-sm font-medium text-ink-primary hover:text-accent"
                            >
                              {p.title}
                            </button>
                          </div>
                          <span className="col-span-2">
                            <span
                              className={`inline-block rounded-sm border px-2 py-0.5 text-xs font-medium ${getDifficultyBadgeClass(
                                p.difficulty
                              )}`}
                            >
                              {p.difficulty}
                            </span>
                          </span>
                          <span className="col-span-3 flex items-center gap-1.5 overflow-hidden">
                            {tags.slice(0, 1).map((t) => (
                              <span
                                key={t}
                                className="truncate rounded-sm border border-border-subtle bg-surface-2 px-2 py-0.5 text-[11px] text-ink-secondary"
                              >
                                {t}
                              </span>
                            ))}
                            {tags.length > 1 && (
                              <span className="rounded-sm border border-border-strong bg-surface-3 px-1.5 py-0.5 font-mono text-[11px] text-ink-secondary">
                                +{tags.length - 1}
                              </span>
                            )}
                          </span>
                          <div className="col-span-2 flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/practice/${p._id}`);
                              }}
                              className="rounded-sm border border-border-subtle bg-surface-2 px-2 py-1 text-xs font-medium text-ink-primary hover:border-border-strong hover:bg-surface-3"
                            >
                              Solve
                            </button>
                            <button
                              type="button"
                              disabled={launchingId === p._id}
                              onClick={(e) => {
                                e.stopPropagation();
                                startDuel({ difficulty: p.difficulty, problemId: p._id });
                              }}
                              className="inline-flex items-center gap-1 rounded-sm border border-accent-border bg-accent-subtle px-2 py-1 text-xs font-medium text-accent hover:bg-accent hover:text-accent-on disabled:opacity-50"
                              title="Create 1v1 Duel for this problem"
                            >
                              <Swords className="h-3 w-3" strokeWidth={1.5} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="space-y-2 sm:hidden">
                  {pagedBank.map((p, idx) => (
                    <button
                      key={p._id}
                      type="button"
                      onClick={() => navigate(`/practice/${p._id}`)}
                      className="flex h-[72px] w-full flex-col justify-center gap-1 rounded-md border border-border-subtle bg-surface-1 px-3.5 text-left"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium text-ink-primary">{p.title}</span>
                        <span
                          className={`shrink-0 rounded-sm border px-2 py-0.5 text-[11px] font-medium ${getDifficultyBadgeClass(
                            p.difficulty
                          )}`}
                        >
                          {p.difficulty}
                        </span>
                      </div>
                      <div className="font-mono text-xs text-ink-muted">
                        #{(bankPage - 1) * BANK_PAGE_SIZE + idx + 1} · {p.sourceTrack || 'CodeArena'} ·{' '}
                        {(p.tags || []).slice(0, 2).join(' · ')}
                      </div>
                    </button>
                  ))}
                </div>

                {bankTotalPages > 1 && (
                  <div className="mt-4 flex items-center justify-between font-mono text-xs text-ink-muted">
                    <span>
                      Page {bankPage} of {bankTotalPages}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={bankPage <= 1}
                        onClick={() => setBankPage((p) => Math.max(1, p - 1))}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-border-subtle bg-surface-1 text-ink-primary disabled:opacity-40"
                      >
                        <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        disabled={bankPage >= bankTotalPages}
                        onClick={() => setBankPage((p) => Math.min(bankTotalPages, p + 1))}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-border-subtle bg-surface-1 text-ink-primary disabled:opacity-40"
                      >
                        <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="mb-3 rounded-md border border-border-subtle bg-surface-1 px-3.5 py-2.5 font-mono text-xs text-ink-secondary">
                  External Directory: official links & metadata synced from Codeforces Public API plus curated LeetCode, HackerRank, and GeeksforGeeks tracks.
                </div>

                <div className="hidden overflow-hidden rounded-md border border-border-subtle bg-surface-1 elev-1 sm:block">
                  <div className="grid h-10 grid-cols-12 items-center border-b border-border-subtle bg-surface-2 px-4 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                    <span className="col-span-2">Source</span>
                    <span className="col-span-4">Problem</span>
                    <span className="col-span-2">Difficulty</span>
                    <span className="col-span-2">Topics</span>
                    <span className="col-span-2 text-right">External</span>
                  </div>

                  {extLoading ? (
                    <div className="p-8 text-center font-mono text-xs text-ink-muted">
                      Loading external problem directory...
                    </div>
                  ) : extData.problems.length === 0 ? (
                    <div className="p-8 text-center text-sm text-ink-muted">
                      No external entries match your active filters.
                    </div>
                  ) : (
                    extData.problems.map((item) => (
                      <div
                        key={item._id || item.externalId}
                        className="grid h-12 grid-cols-12 items-center border-b border-border-subtle px-4 transition-colors duration-150 last:border-b-0 hover:bg-surface-2"
                      >
                        <div className="col-span-2 min-w-0 pr-2">
                          <span className="font-mono text-xs text-ink-secondary">{item.platform}</span>
                          <div className="font-mono text-[10px] text-ink-muted">{item.code}</div>
                        </div>
                        <div className="col-span-4 truncate pr-3 text-sm font-medium text-ink-primary">
                          {item.title}
                        </div>
                        <div className="col-span-2 flex items-center gap-1.5">
                          <span
                            className={`inline-block rounded-sm border px-2 py-0.5 text-xs font-medium ${getDifficultyBadgeClass(
                              item.difficulty
                            )}`}
                          >
                            {item.difficulty}
                          </span>
                          {item.rating && item.platform === 'Codeforces' && (
                            <span className="font-mono text-[11px] text-ink-muted">
                              {item.rating}
                            </span>
                          )}
                        </div>
                        <div className="col-span-2 flex items-center gap-1 overflow-hidden">
                          {(item.tags || []).slice(0, 1).map((t) => (
                            <span
                              key={t}
                              className="truncate rounded-sm border border-border-subtle bg-surface-2 px-2 py-0.5 text-[11px] text-ink-secondary"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                        <div className="col-span-2 flex items-center justify-end gap-1.5">
                          {item.platform === 'Codeforces' && item._id && (
                            <button
                              type="button"
                              disabled={launchingId === item._id}
                              onClick={() => handleDuelExternal(item)}
                              className="inline-flex items-center gap-1 rounded-sm border border-accent-border bg-accent-subtle px-2 py-1 text-xs font-medium text-accent hover:bg-accent hover:text-accent-on disabled:opacity-50"
                            >
                              <Swords className="h-3 w-3" strokeWidth={1.5} />
                              <span>{launchingId === item._id ? '...' : 'Duel'}</span>
                            </button>
                          )}
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-sm border border-border-subtle bg-surface-2 px-2.5 py-1 text-xs font-medium text-ink-primary hover:border-border-strong hover:bg-surface-3"
                          >
                            <span>Open</span>
                            <ExternalLink className="h-3 w-3 text-ink-muted" strokeWidth={1.5} />
                          </a>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="space-y-2 sm:hidden">
                  {extData.problems.map((item) => (
                    <a
                      key={item._id || item.externalId}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-[72px] w-full flex-col justify-center gap-1 rounded-md border border-border-subtle bg-surface-1 px-3.5 text-left"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium text-ink-primary">{item.title}</span>
                        <span
                          className={`shrink-0 rounded-sm border px-2 py-0.5 text-[11px] font-medium ${getDifficultyBadgeClass(
                            item.difficulty
                          )}`}
                        >
                          {item.difficulty}
                        </span>
                      </div>
                      <div className="flex items-center justify-between font-mono text-xs text-ink-muted">
                        <span>
                          {item.platform} · {item.code}
                        </span>
                        <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </div>
                    </a>
                  ))}
                </div>

                {extData.totalPages > 1 && (
                  <div className="mt-4 flex items-center justify-between font-mono text-xs text-ink-muted">
                    <span>
                      Page {extData.page} of {extData.totalPages} ({extData.total} problems)
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={extPage <= 1}
                        onClick={() => setExtPage((p) => Math.max(1, p - 1))}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-border-subtle bg-surface-1 text-ink-primary disabled:opacity-40"
                      >
                        <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        disabled={extPage >= extData.totalPages}
                        onClick={() => setExtPage((p) => Math.min(extData.totalPages, p + 1))}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-border-subtle bg-surface-1 text-ink-primary disabled:opacity-40"
                      >
                        <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {mobileFilterOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end lg:hidden"
          style={{ backgroundColor: 'var(--scrim)' }}
          onClick={() => setMobileFilterOpen(false)}
        >
          <div
            className="max-h-[82vh] w-full overflow-y-auto rounded-t-lg border-t border-border-strong bg-surface-1 p-5 elev-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1 w-9 rounded-full bg-border-strong" />
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-ink-primary">Filter Problems</h2>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="p-1 text-ink-muted"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
            {FilterPanel}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="mt-5 h-11 w-full rounded-md bg-accent text-sm font-medium text-accent-on"
            >
              Done
            </button>
          </div>
        </div>
      )}

      <StatusFooter />
    </div>
  );
}
