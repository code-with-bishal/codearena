import { useEffect, useMemo, useState } from 'react';
import { Clock } from 'lucide-react';

export default function CountdownTimer({ endTime, serverNow }) {
  const clockOffset = useMemo(() => {
    if (!serverNow) return 0;
    return serverNow - Date.now();
  }, [serverNow]);

  const [secondsLeft, setSecondsLeft] = useState(() => {
    if (!endTime) return 0;
    const endMs = new Date(endTime).getTime();
    return Math.max(0, Math.floor((endMs - (Date.now() + clockOffset)) / 1000));
  });

  useEffect(() => {
    if (!endTime) return undefined;
    const endMs = new Date(endTime).getTime();

    const tick = () => {
      const syncedNow = Date.now() + clockOffset;
      const remaining = Math.max(0, Math.floor((endMs - syncedNow) / 1000));
      setSecondsLeft(remaining);
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endTime, clockOffset]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const isUrgent = secondsLeft < 120;

  return (
    <div
      className={`flex h-7 items-center gap-1.5 rounded-sm border px-2.5 font-mono text-[13px] font-medium transition-colors duration-150 ${
        isUrgent
          ? 'border-tone-danger-border bg-tone-danger-subtle text-tone-danger'
          : 'border-border-subtle bg-surface-2 text-ink-primary'
      }`}
    >
      <Clock className={`h-3.5 w-3.5 ${isUrgent ? 'text-tone-danger' : 'text-accent'}`} strokeWidth={1.5} />
      <span>{formatted}</span>
    </div>
  );
}
