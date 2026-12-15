import { Activity, Wifi, WifiOff } from 'lucide-react';
import { getVerdictBadgeClass } from '../utils/verdicts';

export default function OpponentStatusBar({ opponent, liveStatus }) {
  if (!opponent) {
    return (
      <div className="rounded-sm border border-border-subtle bg-surface-2 px-2.5 py-1 font-mono text-xs text-ink-muted">
        Waiting for rival...
      </div>
    );
  }

  const name = opponent.userId?.name || 'Opponent';
  const rating = opponent.userId?.rating || 1200;
  const isConnected = opponent.connected !== false;

  let statusLabel = 'Coding';
  let badgeClass = 'border-border-subtle bg-surface-2 text-ink-secondary';

  if (!isConnected) {
    statusLabel = 'Reconnecting...';
    badgeClass = 'border-tone-warning-border bg-tone-warning-subtle text-tone-warning';
  } else if (liveStatus?.status === 'running') {
    statusLabel = 'Running tests...';
    badgeClass = 'border-accent-border bg-accent-subtle text-accent';
  } else if (
    opponent.totalTests > 0 &&
    opponent.lastVerdict &&
    opponent.lastVerdict !== 'Coding' &&
    opponent.lastVerdict !== 'Idle'
  ) {
    statusLabel = `${opponent.bestTestsPassed}/${opponent.totalTests} · ${opponent.lastVerdict}`;
    badgeClass = getVerdictBadgeClass(opponent.lastVerdict);
  }

  return (
    <div className={`flex h-7 items-center gap-2 rounded-sm border px-2.5 text-xs font-medium ${badgeClass}`}>
      {isConnected ? <Wifi className="h-3.5 w-3.5" strokeWidth={1.5} /> : <WifiOff className="h-3.5 w-3.5" strokeWidth={1.5} />}
      <span className="max-w-[96px] truncate font-medium">{name}</span>
      <span className="font-mono text-[11px] opacity-80">{rating}</span>
      <span className="opacity-40">·</span>
      <Activity className="h-3.5 w-3.5" strokeWidth={1.5} />
      <span className="font-mono text-[11px]">{statusLabel}</span>
    </div>
  );
}
