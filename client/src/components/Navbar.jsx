import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Home, List, LogOut, Moon, Search, Shield, Sun, Swords, Trophy, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import BrandMark from './BrandMark';
import CommandPalette from './CommandPalette';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [cmdOpen, setCmdOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `px-2.5 py-1.5 rounded-sm text-[13px] font-medium transition-colors duration-150 focus-ring ${
      isActive
        ? 'text-ink-primary bg-surface-2 border border-border-subtle'
        : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-2'
    }`;

  const isDuelWorkspace = location.pathname.startsWith('/duel/');

  return (
    <>
      <header className="sticky top-0 z-40 h-16 border-b border-border-subtle bg-bg-base/95 backdrop-blur-sm">
        <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Link to="/" className="focus-ring flex items-center gap-2 rounded-sm">
              <BrandMark size={24} />
              <span className="font-display text-[19px] font-semibold tracking-tight text-ink-primary">
                CodeArena
              </span>
            </Link>

            <nav className="hidden items-center gap-1 md:flex">
              <NavLink to="/problems" className={navLinkClass}>
                Problems
              </NavLink>
              <NavLink to="/dashboard" className={navLinkClass}>
                Arena
              </NavLink>
              <NavLink to="/leaderboard" className={navLinkClass}>
                Leaderboard
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin" className={navLinkClass}>
                  Admin
                </NavLink>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="focus-ring hidden h-8 w-44 items-center justify-between rounded-sm border border-border-subtle bg-surface-2 px-2.5 text-xs text-ink-muted transition-colors duration-150 hover:border-border-strong hover:text-ink-secondary sm:flex"
            >
              <span className="flex items-center gap-1.5">
                <Search className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Search...</span>
              </span>
              <span className="keycap">Cmd K</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="focus-ring flex h-9 w-9 items-center justify-center rounded-sm border border-border-subtle bg-surface-1 text-ink-secondary transition-colors duration-150 hover:border-border-strong hover:bg-surface-2 hover:text-ink-primary"
              title={theme === 'dark' ? 'Switch to Warm Paper Light' : 'Switch to Precision Dark'}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" strokeWidth={1.5} /> : <Moon className="h-4 w-4" strokeWidth={1.5} />}
            </button>

            {isAuthenticated ? (
              <>
                <Link
                  to={`/profile/${user._id || user.id}`}
                  className="focus-ring hidden h-9 items-center gap-2 rounded-sm border border-border-subtle bg-surface-1 px-3 text-[13px] font-medium text-ink-primary transition-colors duration-150 hover:border-border-strong hover:bg-surface-2 sm:flex"
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full border border-border-strong bg-surface-3 font-mono text-[10px] font-medium text-ink-primary">
                    {(user.name || 'U').slice(0, 2).toUpperCase()}
                  </span>
                  <span className="max-w-[110px] truncate">{user.name}</span>
                  <span className="font-mono text-xs font-medium text-accent">{user.rating}</span>
                </Link>

                {isAdmin && (
                  <Link
                    to="/admin"
                    className="focus-ring flex h-9 w-9 items-center justify-center rounded-sm border border-border-subtle bg-surface-1 text-ink-secondary hover:bg-surface-2 hover:text-ink-primary md:hidden"
                    title="Admin"
                  >
                    <Shield className="h-4 w-4" strokeWidth={1.5} />
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleLogout}
                  className="focus-ring flex h-9 items-center gap-1.5 rounded-sm border border-border-subtle bg-surface-1 px-3 text-[13px] font-medium text-ink-secondary transition-colors duration-150 hover:border-tone-danger-border hover:bg-tone-danger-subtle hover:text-tone-danger"
                  title="Sign out"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.5} />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="focus-ring flex h-9 items-center rounded-sm px-3 text-[13px] font-medium text-ink-secondary transition-colors duration-150 hover:bg-surface-2 hover:text-ink-primary"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="focus-ring flex h-9 items-center rounded-sm bg-accent px-3.5 text-[13px] font-medium text-accent-on transition-colors duration-150 hover:bg-accent-hover"
                >
                  Start competing
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar (hidden inside full-screen duel IDE) */}
      {!isDuelWorkspace && (
        <nav
          aria-label="Mobile Navigation"
          className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-center justify-around border-t border-border-subtle bg-surface-1 px-2 md:hidden"
        >
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `flex h-12 w-16 flex-col items-center justify-center gap-1 rounded-md text-[11px] font-medium ${
                isActive ? 'text-accent' : 'text-ink-muted'
              }`
            }
          >
            <Home className="h-4 w-4" strokeWidth={1.5} />
            <span>Home</span>
          </NavLink>

          <NavLink
            to="/problems"
            className={({ isActive }) =>
              `flex h-12 w-16 flex-col items-center justify-center gap-1 rounded-md text-[11px] font-medium ${
                isActive ? 'text-accent' : 'text-ink-muted'
              }`
            }
          >
            <List className="h-4 w-4" strokeWidth={1.5} />
            <span>Problems</span>
          </NavLink>

          <NavLink
            to={isAuthenticated ? '/dashboard' : '/register'}
            className="flex h-12 w-16 flex-col items-center justify-center gap-1 rounded-md bg-accent text-[11px] font-semibold text-accent-on"
          >
            <Swords className="h-4 w-4" strokeWidth={1.5} />
            <span>Arena</span>
          </NavLink>

          <NavLink
            to="/leaderboard"
            className={({ isActive }) =>
              `flex h-12 w-16 flex-col items-center justify-center gap-1 rounded-md text-[11px] font-medium ${
                isActive ? 'text-accent' : 'text-ink-muted'
              }`
            }
          >
            <Trophy className="h-4 w-4" strokeWidth={1.5} />
            <span>Ranks</span>
          </NavLink>

          <NavLink
            to={isAuthenticated ? `/profile/${user?._id || user?.id}` : '/login'}
            className={({ isActive }) =>
              `flex h-12 w-16 flex-col items-center justify-center gap-1 rounded-md text-[11px] font-medium ${
                isActive ? 'text-accent' : 'text-ink-muted'
              }`
            }
          >
            <User className="h-4 w-4" strokeWidth={1.5} />
            <span>Profile</span>
          </NavLink>
        </nav>
      )}

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </>
  );
}
