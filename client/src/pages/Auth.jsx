import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Check, Eye, EyeOff, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandMark from '../components/BrandMark';
import GoogleAuthButton from '../components/GoogleAuthButton';
import TurnstileWidget from '../components/TurnstileWidget';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || '';

const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (pw) => pw.length >= 8 },
  { id: 'upper', label: 'One uppercase letter (A-Z)', test: (pw) => /[A-Z]/.test(pw) },
  { id: 'lower', label: 'One lowercase letter (a-z)', test: (pw) => /[a-z]/.test(pw) },
  { id: 'number', label: 'One number (0-9)', test: (pw) => /[0-9]/.test(pw) },
  { id: 'special', label: 'One special character (!@#$...)', test: (pw) => /[^A-Za-z0-9]/.test(pw) },
];

export default function Auth({ defaultMode = 'login' }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { login, register, loginWithGoogle, isAuthenticated } = useAuth();

  const initialMode = location.pathname === '/register' ? 'register' : defaultMode;
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const passwordChecks = useMemo(
    () => PASSWORD_RULES.map((rule) => ({ ...rule, passed: rule.test(password) })),
    [password]
  );
  const passedCount = passwordChecks.filter((c) => c.passed).length;
  const isPasswordStrong = passedCount === PASSWORD_RULES.length;

  useEffect(() => {
    setMode(location.pathname === '/register' ? 'register' : 'login');
    setError('');
    setConfirmPassword('');
    setTurnstileToken('');
    setTurnstileResetKey((k) => k + 1);
  }, [location.pathname]);

  useEffect(() => {
    if (isAuthenticated) {
      const dest = location.state?.from?.pathname || '/dashboard';
      navigate(dest, { replace: true });
    }
  }, [isAuthenticated, navigate, location.state]);

  const resetCaptcha = () => {
    setTurnstileToken('');
    setTurnstileResetKey((k) => k + 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'register' && name.trim().length < 2) {
      setError('Display name must be at least 2 characters.');
      return;
    }
    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (mode === 'register') {
      if (!isPasswordStrong) {
        setError('Please meet all password strength requirements.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    } else if (!password) {
      setError('Please enter your password.');
      return;
    }

    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setError('Please complete the Cloudflare CAPTCHA verification.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await register({ name: name.trim(), email: email.trim(), password, turnstileToken });
      } else {
        await login({ email: email.trim(), password, turnstileToken });
      }
      const dest = location.state?.from?.pathname || '/dashboard';
      navigate(dest, { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Authentication failed. Please try again.');
      resetCaptcha();
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleCredential = async (idToken) => {
    setError('');
    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setError('Please complete the Cloudflare CAPTCHA verification before continuing with Google.');
      return;
    }

    setSubmitting(true);
    try {
      await loginWithGoogle({ idToken, turnstileToken });
      const dest = location.state?.from?.pathname || '/dashboard';
      navigate(dest, { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Google sign-in failed. Please try again.');
      resetCaptcha();
    } finally {
      setSubmitting(false);
    }
  };

  const strengthColor =
    passedCount <= 2
      ? 'bg-tone-danger'
      : passedCount <= 4
        ? 'bg-amber-400'
        : 'bg-emerald-500';

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-bg-base px-4 py-12">
      <div className="w-full max-w-[420px] rounded-lg border border-border-strong bg-surface-1 p-7 elev-2">
        <div className="flex items-center gap-2">
          <BrandMark size={24} />
          <span className="font-display text-lg font-semibold text-ink-primary">CodeArena</span>
        </div>

        <h1 className="mt-5 font-display text-[28px] font-semibold leading-tight tracking-[-0.015em] text-ink-primary">
          {mode === 'login' ? 'Sign in to CodeArena' : 'Create your arena account'}
        </h1>
        <p className="mt-1 text-xs text-ink-secondary">
          {mode === 'login'
            ? 'Enter the live duel lobby and ranked ladder.'
            : 'Start at 1200 Elo and compete in real time.'}
        </p>

        {/* Mode Segmented Control */}
        <div className="mt-5 grid grid-cols-2 gap-1 rounded-sm border border-border-subtle bg-surface-3 p-1">
          <Link
            to="/login"
            className={`rounded-sm py-1.5 text-center text-xs font-medium transition-colors duration-150 ${
              mode === 'login'
                ? 'border border-border-subtle bg-surface-1 text-ink-primary elev-1'
                : 'text-ink-secondary hover:text-ink-primary'
            }`}
          >
            Sign in
          </Link>
          <Link
            to="/register"
            className={`rounded-sm py-1.5 text-center text-xs font-medium transition-colors duration-150 ${
              mode === 'register'
                ? 'border border-border-subtle bg-surface-1 text-ink-primary elev-1'
                : 'text-ink-secondary hover:text-ink-primary'
            }`}
          >
            Sign up
          </Link>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-sm border border-tone-danger-border bg-tone-danger-subtle p-3 text-xs text-tone-danger">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span>{error}</span>
          </div>
        )}

        {/* Google Sign-In */}
        <div className="mt-5">
          <GoogleAuthButton
            clientId={GOOGLE_CLIENT_ID}
            mode={mode}
            disabled={submitting}
            onCredential={handleGoogleCredential}
            onUnconfiguredClick={() =>
              setError('Google Sign-In requires VITE_GOOGLE_CLIENT_ID to be configured in client/.env.')
            }
            onError={(msg) => setError(msg)}
          />
        </div>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-border-subtle" />
          <span className="text-[11px] uppercase tracking-wider text-ink-muted">or continue with email</span>
          <div className="h-px flex-1 bg-border-subtle" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="mb-1 block text-xs font-medium text-ink-secondary">
                Handle
              </label>
              <input
                id="auth-name"
                type="text"
                name="username"
                autoComplete="username"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="focus-ring h-10 w-full rounded-sm border border-border-subtle bg-surface-3 px-3 text-sm text-ink-primary placeholder-ink-muted"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="mb-1 block text-xs font-medium text-ink-secondary">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="focus-ring h-10 w-full rounded-sm border border-border-subtle bg-surface-3 px-3 text-sm text-ink-primary placeholder-ink-muted"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="mb-1 block text-xs font-medium text-ink-secondary">
              Password
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="focus-ring h-10 w-full rounded-sm border border-border-subtle bg-surface-3 pl-3 pr-10 text-sm text-ink-primary placeholder-ink-muted"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-2.5 text-ink-muted hover:text-ink-primary"
              >
                {showPassword ? <EyeOff className="h-4 w-4" strokeWidth={1.5} /> : <Eye className="h-4 w-4" strokeWidth={1.5} />}
              </button>
            </div>

            {mode === 'register' && password.length > 0 && (
              <div className="mt-2 space-y-2 rounded-sm border border-border-subtle bg-surface-3 p-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-ink-secondary">Password strength</span>
                  <span className="font-medium text-ink-primary">
                    {passedCount <= 2 ? 'Weak' : passedCount <= 4 ? 'Fair' : 'Strong'}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-1">
                  <div
                    className={`h-full transition-all duration-200 ${strengthColor}`}
                    style={{ width: `${(passedCount / PASSWORD_RULES.length) * 100}%` }}
                  />
                </div>
                <ul className="space-y-1">
                  {passwordChecks.map((rule) => (
                    <li
                      key={rule.id}
                      className={`flex items-center gap-1.5 text-[11px] ${
                        rule.passed ? 'text-emerald-400' : 'text-ink-muted'
                      }`}
                    >
                      {rule.passed ? (
                        <Check className="h-3 w-3 shrink-0" strokeWidth={2} />
                      ) : (
                        <X className="h-3 w-3 shrink-0" strokeWidth={2} />
                      )}
                      <span>{rule.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {mode === 'register' && (
            <div>
              <label htmlFor="auth-confirm-password" className="mb-1 block text-xs font-medium text-ink-secondary">
                Confirm password
              </label>
              <div className="relative">
                <input
                  id="auth-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="focus-ring h-10 w-full rounded-sm border border-border-subtle bg-surface-3 pl-3 pr-10 text-sm text-ink-primary placeholder-ink-muted"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-2.5 top-2.5 text-ink-muted hover:text-ink-primary"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.5} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.5} />
                  )}
                </button>
              </div>
              {confirmPassword.length > 0 && confirmPassword !== password && (
                <p className="mt-1 text-[11px] text-tone-danger">Passwords do not match.</p>
              )}
            </div>
          )}

          {TURNSTILE_SITE_KEY && (
            <div className="pt-1">
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-ink-secondary">
                <ShieldCheck className="h-3.5 w-3.5 text-accent" strokeWidth={1.5} />
                <span>Human verification</span>
              </div>
              <TurnstileWidget
                siteKey={TURNSTILE_SITE_KEY}
                resetKey={turnstileResetKey}
                onVerify={(token) => setTurnstileToken(token)}
                onExpire={() => setTurnstileToken('')}
                onError={() => setTurnstileToken('')}
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || (TURNSTILE_SITE_KEY ? !turnstileToken : false)}
            className="focus-ring flex h-11 w-full items-center justify-center gap-2 rounded-md bg-accent text-sm font-medium text-accent-on transition-colors duration-150 hover:bg-accent-hover disabled:opacity-60"
          >
            <span>{submitting ? 'Authenticating...' : mode === 'login' ? 'Sign in' : 'Create account'}</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </form>

        <div className="mt-5 border-t border-border-subtle pt-4 text-center text-xs text-ink-muted">
          Demo: <code className="text-ink-secondary">bikash@codearena.dev</code> /{' '}
          <code className="text-ink-secondary">CodeArena123!</code>
        </div>
      </div>
    </div>
  );
}
