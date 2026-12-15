import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { leaderboardApi } from '../api/leaderboardApi';
import { analyticsApi } from '../api/analyticsApi';
import BrandMark from '../components/BrandMark';

const FALLBACK_TOP5 = [
  { _id: '1', rank: 1, name: 'n0va', rating: 2841, delta: '+42' },
  { _id: '2', rank: 2, name: '0xferris', rating: 2790, delta: '+18' },
  { _id: '3', rank: 3, name: 'bitwise_ana', rating: 2744, delta: '+11' },
  { _id: '4', rank: 4, name: 'kira_dev', rating: 2312, delta: '+28' },
  { _id: '5', rank: 5, name: 'vectorvik', rating: 2289, delta: '+15' },
];

export default function Home() {
  const { isAuthenticated } = useAuth();
  const [topPlayers, setTopPlayers] = useState(FALLBACK_TOP5);
  const [reach, setReach] = useState(null);

  useEffect(() => {
    let cancelled = false;
    leaderboardApi
      .list({ page: 1, limit: 5 })
      .then((res) => {
        if (!cancelled && Array.isArray(res?.users) && res.users.length > 0) {
          setTopPlayers(res.users);
        }
      })
      .catch(() => {
        // Keep static preview rows when backend is offline
      });
    analyticsApi
      .getSummary()
      .then((res) => {
        if (!cancelled && res) setReach(res);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="bg-bg-base text-ink-primary">
      {/* Hero Section (Asymmetric 12-col grid, subtle 2% dot grid texture) */}
      <section className="relative overflow-hidden border-b border-border-subtle">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage: 'radial-gradient(var(--text-primary) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />
        <div className="relative mx-auto grid max-w-[1200px] items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
          {/* Left Copy */}
          <div className="lg:col-span-5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-accent">
              COMPETITIVE CODING ARENA
            </div>

            <h1 className="mt-4 font-display text-[38px] font-semibold leading-[1.08] tracking-[-0.025em] text-ink-primary sm:text-[56px] lg:text-[64px]">
              Write fast code.
              <br />
              Beat real people.
            </h1>

            <p className="mt-5 max-w-[420px] text-[15px] leading-6 text-ink-secondary">
              Authoritative 1v1 algorithmic duels, live ranked ladders, and sub-second Judge0 execution across 4 languages.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to={isAuthenticated ? '/dashboard' : '/register'}
                className="focus-ring inline-flex h-11 items-center gap-2 rounded-md bg-accent px-5 text-[14px] font-medium text-accent-on transition-colors duration-150 hover:bg-accent-hover"
              >
                <span>{isAuthenticated ? 'Enter the arena' : 'Enter the arena'}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Link>

              <Link
                to="/problems"
                className="focus-ring inline-flex h-11 items-center rounded-md px-4 text-[14px] font-medium text-ink-secondary transition-colors duration-150 hover:bg-surface-2 hover:text-ink-primary"
              >
                Browse problems
              </Link>
            </div>

            <div className="mt-8 font-mono text-xs text-ink-muted">
              {reach ? (
                <>
                  {reach.uniqueVisitors.toLocaleString()} visitors ·{' '}
                  {reach.registeredUsers.toLocaleString()} coders ·{' '}
                  {reach.completedDuels.toLocaleString()} duels ·{' '}
                  {reach.liveOnline.toLocaleString()} online now
                </>
              ) : (
                'K=32 Elo · 4 languages · 60s reconnect grace'
              )}
            </div>
          </div>

          {/* Right App Crop (Real IDE Preview) */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-lg border border-border-strong bg-surface-1 elev-2">
              <div className="flex items-center justify-between border-b border-border-subtle bg-surface-2 px-4 py-2.5">
                <span className="text-xs font-medium text-ink-primary">
                  0300 · Longest Increasing Subsequence
                </span>
                <span className="inline-flex items-center gap-2 rounded-sm border border-accent-border bg-accent-subtle px-2.5 py-1 font-mono text-[11px] font-medium text-accent">
                  <span className="relative flex h-2 w-2">
                    <span className="live-dot-halo absolute inline-flex h-full w-full rounded-full bg-accent opacity-60" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
                  </span>
                  Rank #14 · 48 ms
                </span>
              </div>

              <div className="bg-surface-1 py-3 font-mono text-[12px] leading-6 sm:text-[13px]">
                {[
                  ['1', <><span style={{ color: 'var(--code-keyword)' }}>from </span>bisect <span style={{ color: 'var(--code-keyword)' }}>import </span><span style={{ color: 'var(--code-function)' }}>bisect_left</span></>],
                  ['2', <span className="opacity-30">&nbsp;</span>],
                  ['3', <><span style={{ color: 'var(--code-keyword)' }}>class </span><span style={{ color: 'var(--code-function)' }}>Solution</span>:</>],
                  ['4', <>&nbsp;&nbsp;&nbsp;&nbsp;<span style={{ color: 'var(--code-keyword)' }}>def </span><span style={{ color: 'var(--code-function)' }}>lengthOfLIS</span>(self, nums: list[int]) -&gt; int:</>],
                  ['5', <span style={{ color: 'var(--code-comment)' }}>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;# Maintain smallest tail per length</span>],
                  ['6', <>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;tails: list[int] = []</>],
                  ['7', <>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span style={{ color: 'var(--code-keyword)' }}>for </span>x <span style={{ color: 'var(--code-keyword)' }}>in </span>nums:</>],
                  ['8', <>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;idx = <span style={{ color: 'var(--code-function)' }}>bisect_left</span>(tails, x)</>],
                  ['9', <>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span style={{ color: 'var(--code-keyword)' }}>if </span>idx == <span style={{ color: 'var(--code-function)' }}>len</span>(tails): tails.<span style={{ color: 'var(--code-function)' }}>append</span>(x)</>],
                  ['10', <>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span style={{ color: 'var(--code-keyword)' }}>else</span>: tails[idx] = x<span className="ml-0.5 inline-block h-4 w-0.5 align-middle bg-accent" /></>, true],
                  ['11', <>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span style={{ color: 'var(--code-keyword)' }}>return </span><span style={{ color: 'var(--code-function)' }}>len</span>(tails)</>],
                ].map(([ln, content, active]) => (
                  <div
                    key={ln}
                    className="flex items-center"
                    style={active ? { backgroundColor: 'var(--code-line-hl)' } : undefined}
                  >
                    <span className="w-11 shrink-0 select-none bg-surface-3 pr-3 text-right text-[11px] text-ink-muted">
                      {ln}
                    </span>
                    <span className="overflow-hidden whitespace-nowrap pl-3 text-ink-primary">
                      {content}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-surface-2 px-4 py-2.5">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                  {['Case 1 · 12 ms', 'Case 2 · 14 ms', 'Case 3 · 48 ms'].map((c) => (
                    <span
                      key={c}
                      className="inline-flex items-center gap-1.5 rounded-sm border border-border-subtle bg-surface-1 px-2 py-1 text-ink-primary"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-tone-success" />
                      {c}
                    </span>
                  ))}
                </div>
                <span className="font-mono text-[11px] text-ink-muted">Python 3 · Spaces: 4</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Arena Strip */}
      <section className="border-b border-border-subtle bg-surface-1">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="relative flex h-2.5 w-2.5">
              <span className="live-dot-halo absolute inline-flex h-full w-full rounded-full bg-accent opacity-60" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-accent" />
            </span>
            <span className="text-[13px] font-medium text-ink-primary">Ranked 1v1 Matchmaking</span>
            <span className="font-mono text-xs text-ink-secondary">±150 Elo · 15 min duels</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs font-medium text-accent">LIVE ARENA READY</span>
            <Link
              to={isAuthenticated ? '/dashboard' : '/register'}
              className="focus-ring rounded-sm border border-border-strong bg-surface-2 px-3 py-1 text-xs font-medium text-ink-primary transition-colors duration-150 hover:bg-surface-3"
            >
              Queue now
            </Link>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="mx-auto max-w-[1200px] space-y-16 px-4 py-16 sm:px-6">
        {/* Feature Row 1: Elo Telemetry */}
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="rounded-md border border-border-subtle bg-surface-1 p-5 elev-1 lg:col-span-6">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                Rating Progression
              </span>
              <span className="font-mono text-xs font-medium text-ink-primary">WC411 · 1847</span>
            </div>
            <svg viewBox="0 0 480 150" className="w-full" fill="none">
              {[25, 60, 95, 130].map((y) => (
                <line key={y} x1="0" y1={y} x2="480" y2={y} stroke="var(--border-subtle)" strokeWidth="1" />
              ))}
              <path
                d="M12 126 L88 106 L164 114 L240 76 L316 82 L392 48 L468 24 L468 140 L12 140 Z"
                fill="var(--accent-default)"
                fillOpacity="0.08"
              />
              <path
                d="M12 126 L88 106 L164 114 L240 76 L316 82 L392 48 L468 24"
                stroke="var(--accent-default)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {[
                [12, 126],
                [88, 106],
                [164, 114],
                [240, 76],
                [316, 82],
                [392, 48],
                [468, 24],
              ].map(([cx, cy], idx) => (
                <circle
                  key={idx}
                  cx={cx}
                  cy={cy}
                  r="3.5"
                  fill={idx === 6 ? 'var(--accent-default)' : 'var(--surface-1)'}
                  stroke="var(--accent-default)"
                  strokeWidth="2"
                />
              ))}
            </svg>
          </div>

          <div className="lg:col-span-6">
            <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-accent">
              ELO RATING TELEMETRY
            </div>
            <h2 className="mt-2 font-display text-[28px] font-semibold leading-tight tracking-[-0.015em] text-ink-primary">
              Every duel updates your rating.
            </h2>
            <p className="mt-3 max-w-md text-[15px] leading-6 text-ink-secondary">
              Track Elo progression across private rooms and ranked 1v1 matches with authoritative server timers and zero noise.
            </p>
          </div>
        </div>

        {/* Feature Row 2: Diffs & Percentiles */}
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="order-2 lg:order-1 lg:col-span-6">
            <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-accent">
              SUB-SECOND JUDGE0 RUNS
            </div>
            <h2 className="mt-2 font-display text-[28px] font-semibold leading-tight tracking-[-0.015em] text-ink-primary">
              Pinpoint failing edge cases fast.
            </h2>
            <p className="mt-3 max-w-md text-[15px] leading-6 text-ink-secondary">
              Inspect stdout diffs against expected outputs and compare hidden test progress live without leaking opponent code.
            </p>
          </div>

          <div className="order-1 space-y-3 rounded-md border border-border-subtle bg-surface-1 p-5 elev-1 lg:order-2 lg:col-span-6">
            <div className="space-y-1.5 rounded-sm border border-border-subtle bg-surface-3 p-3 font-mono text-xs">
              <div className="rounded-sm px-2 py-1 text-tone-danger" style={{ backgroundColor: 'var(--diff-removed)' }}>
                - Output: &nbsp;&nbsp;3 &nbsp;[2, 5, 18]
              </div>
              <div className="rounded-sm px-2 py-1 text-tone-success" style={{ backgroundColor: 'var(--diff-added)' }}>
                + Expected: 4 &nbsp;[2, 3, 7, 101]
              </div>
            </div>

            <div className="flex h-20 items-end justify-between gap-1.5 rounded-sm border border-border-subtle bg-surface-3 px-4 py-3">
              {[18, 28, 42, 66, 84, 96, 74, 52, 34, 22, 14].map((h, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-[3px]"
                  style={{
                    height: `${h}%`,
                    backgroundColor: i === 2 ? 'var(--success)' : 'var(--border-strong)',
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Leaderboard Preview (Top 5) */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-ink-primary">Global Top 5</h2>
            <Link
              to="/leaderboard"
              className="focus-ring inline-flex items-center gap-1 rounded-sm px-2.5 py-1 text-xs font-medium text-ink-secondary hover:bg-surface-2 hover:text-ink-primary"
            >
              <span>Full rankings</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
            </Link>
          </div>

          <div className="overflow-hidden rounded-md border border-border-subtle bg-surface-1 elev-1">
            {topPlayers.map((p, idx) => {
              const rk = p.rank || idx + 1;
              const isHighlighted = rk === 4;
              return (
                <div
                  key={p._id || p.name}
                  className={`flex h-12 items-center justify-between border-b border-border-subtle px-4 last:border-b-0 ${
                    isHighlighted ? 'bg-accent-subtle' : 'hover:bg-surface-2'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <span
                      className={`w-9 font-mono text-[13px] font-medium ${
                        isHighlighted ? 'text-accent' : 'text-ink-muted'
                      }`}
                    >
                      #{String(rk).padStart(2, '0')}
                    </span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border border-border-strong bg-surface-3 font-mono text-[11px] font-medium text-ink-primary">
                      {(p.name || 'CA').slice(0, 2).toUpperCase()}
                    </span>
                    <span className="text-sm font-medium text-ink-primary">{p.name}</span>
                  </div>

                  <div className="flex items-center gap-5 font-mono text-[13px]">
                    <span className="font-medium text-ink-primary">{p.rating}</span>
                    <span className="hidden items-center gap-1 text-xs text-tone-success sm:inline-flex">
                      <ArrowUp className="h-3 w-3" strokeWidth={1.5} />
                      {p.delta || `${p.winRate ?? 68}%`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Varied-width Developer Testimonials */}
        <section className="grid gap-5 md:grid-cols-12">
          {[
            {
              cols: 'md:col-span-5',
              ini: 'KR',
              who: 'kira_dev · 2312',
              quote: 'Zero bloat. I open a problem, hit Cmd Enter, and see the diff in under a second.',
            },
            {
              cols: 'md:col-span-4',
              ini: '0X',
              who: '0xferris · 2790',
              quote: 'The 1v1 duel lobby feels like a tournament client, not a textbook website.',
            },
            {
              cols: 'md:col-span-3',
              ini: 'LC',
              who: 'lena.codes · 1984',
              quote: 'Warm paper light mode at noon, precision dark mode at 2 AM.',
            },
          ].map((t) => (
            <div
              key={t.who}
              className={`${t.cols} flex flex-col justify-between rounded-md border border-border-subtle bg-surface-1 p-5 elev-1`}
            >
              <p className="text-[14px] leading-6 text-ink-primary">&ldquo;{t.quote}&rdquo;</p>
              <div className="mt-4 flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full border border-border-strong bg-surface-3 font-mono text-[10px] font-medium text-ink-primary">
                  {t.ini}
                </span>
                <span className="font-mono text-xs text-ink-secondary">{t.who}</span>
              </div>
            </div>
          ))}
        </section>
      </div>

      {/* Footer */}
      <footer className="border-t border-border-subtle bg-bg-base">
        <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-4">
            <div>
              <div className="flex items-center gap-2">
                <BrandMark size={20} />
                <span className="font-display text-base font-semibold text-ink-primary">CodeArena</span>
              </div>
              <p className="mt-3 text-xs leading-5 text-ink-muted">
                Authoritative competitive coding duels and rated Elo arenas.
              </p>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">Arena</div>
              <ul className="mt-2.5 space-y-1.5 text-xs text-ink-secondary">
                <li><Link to="/problems" className="hover:text-ink-primary">Problem Set</Link></li>
                <li><Link to="/dashboard" className="hover:text-ink-primary">1v1 Ranked Duels</Link></li>
                <li><Link to="/leaderboard" className="hover:text-ink-primary">Global Leaderboard</Link></li>
              </ul>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">Stack</div>
              <ul className="mt-2.5 space-y-1.5 text-xs text-ink-secondary">
                <li>Judge0 CE Sandbox</li>
                <li>Socket.IO Sync</li>
                <li>K=32 Elo Rating</li>
              </ul>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">Access</div>
              <ul className="mt-2.5 space-y-1.5 text-xs text-ink-secondary">
                <li><Link to="/login" className="hover:text-ink-primary">Sign in</Link></li>
                <li><Link to="/register" className="hover:text-ink-primary">Create account</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-6 font-mono text-[11px] text-ink-muted">
            <span>© {new Date().getFullYear()} CodeArena</span>
            <span className="flex items-center gap-2 text-ink-secondary">
              <span className="h-1.5 w-1.5 rounded-full bg-tone-success" />
              All systems operational
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
