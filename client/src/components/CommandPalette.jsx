import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Code2, Home, List, Moon, Search, Sun, Swords, Trophy, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function CommandPalette({ open, onClose }) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) onClose();
      } else if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const items = [
    { label: 'Home Overview', tag: 'Page', icon: Home, action: () => navigate('/') },
    { label: 'Problem Set · Browse DSA Bank', tag: 'Problems', icon: List, action: () => navigate('/problems') },
    { label: 'Duel Arena · Create or Join Match', tag: 'Arena', icon: Swords, action: () => navigate('/dashboard') },
    { label: 'Global Elo Leaderboard', tag: 'Ranks', icon: Trophy, action: () => navigate('/leaderboard') },
    ...(isAuthenticated
      ? [{ label: `Profile · ${user?.name}`, tag: `${user?.rating || 1200} Elo`, icon: User, action: () => navigate(`/profile/${user._id || user.id}`) }]
      : [{ label: 'Sign in / Create account', tag: 'Auth', icon: Code2, action: () => navigate('/login') }]),
    {
      label: `Switch to ${theme === 'dark' ? 'Light (Warm Paper)' : 'Dark'} Theme`,
      tag: 'Theme',
      icon: theme === 'dark' ? Sun : Moon,
      action: () => toggleTheme(),
    },
  ].filter((item) => item.label.toLowerCase().includes(query.toLowerCase()));

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-24"
      style={{ backgroundColor: 'var(--scrim)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[520px] overflow-hidden rounded-lg border border-border-strong bg-surface-1 elev-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex h-12 items-center gap-3 border-b border-border-subtle px-4">
          <Search className="h-4 w-4 text-accent" strokeWidth={1.5} />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to problem, arena, rankings, or theme..."
            className="flex-1 bg-transparent text-sm text-ink-primary placeholder-ink-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="keycap focus-ring hover:text-ink-primary"
            aria-label="Close command palette"
          >
            ESC
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-ink-muted hover:text-ink-primary sm:hidden"
            aria-label="Close"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto p-3">
          <div className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
            Navigation & Actions
          </div>
          {items.length === 0 ? (
            <div className="px-3 py-6 text-center text-xs text-ink-muted">No matching commands.</div>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    item.action();
                    onClose();
                  }}
                  className={`flex w-full items-center justify-between rounded-sm px-3 py-2 text-left text-sm transition-colors duration-150 ${
                    idx === 0
                      ? 'bg-accent-subtle text-ink-primary'
                      : 'text-ink-secondary hover:bg-surface-2 hover:text-ink-primary'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 ${idx === 0 ? 'text-accent' : 'text-ink-secondary'}`}
                      strokeWidth={1.5}
                    />
                    <span className="font-medium">{item.label}</span>
                  </span>
                  <span className="font-mono text-xs text-ink-muted">{item.tag}</span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border-subtle bg-surface-2 px-4 py-2 font-mono text-[11px] text-ink-muted">
          <span>↑↓ Navigate · ↵ Open · Esc Close</span>
          <span>CodeArena CLI</span>
        </div>
      </div>
    </div>
  );
}
