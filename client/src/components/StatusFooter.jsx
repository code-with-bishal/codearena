import { Link } from 'react-router-dom';

export default function StatusFooter() {
  return (
    <div className="flex h-8 items-center justify-between border-t border-border-subtle bg-surface-1 px-4 font-mono text-[11px] text-ink-muted">
      <span>© {new Date().getFullYear()} Bishal Kumar · CodeArena</span>
      <Link to="/privacy" className="text-ink-secondary hover:text-ink-primary">
        Privacy Policy
      </Link>
    </div>
  );
}
