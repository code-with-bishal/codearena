import { Link } from 'react-router-dom';
import StatusFooter from '../components/StatusFooter';

export default function PrivacyPolicy() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col justify-between bg-bg-base text-ink-primary">
      <div className="mx-auto w-full max-w-[760px] px-4 py-12 sm:px-6">
        <div className="mb-8 border-b border-border-subtle pb-6">
          <p className="font-mono text-xs uppercase tracking-wider text-accent">Legal</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink-primary sm:text-4xl">
            Privacy Policy
          </h1>
          <p className="mt-2 text-sm text-ink-muted">Last updated: December 2026</p>
        </div>

        <div className="space-y-6 text-sm leading-6 text-ink-secondary">
          <section>
            <h2 className="text-base font-semibold text-ink-primary">1. Information We Collect</h2>
            <p className="mt-2">
              When you create an account on CodeArena, we collect your username, email address, and
              authentication credentials (either a hashed password or your Google account
              identifier if you sign in with Google). We also store your duel history, Elo rating,
              and code submissions so you can review past matches and track progress.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink-primary">2. How We Use Your Data</h2>
            <p className="mt-2">
              Your information is used solely to run the platform: authenticating your session,
              matching you with opponents, calculating Elo ratings, and displaying public
              leaderboard rankings and profile statistics.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink-primary">3. Code Execution</h2>
            <p className="mt-2">
              Code you run or submit in practice rooms and 1v1 duels is sent to the Judge0
              execution sandbox to compile and evaluate test cases. Do not include secrets, API
              keys, or sensitive personal data in your code submissions.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink-primary">4. Browser Storage &amp; Analytics</h2>
            <p className="mt-2">
              CodeArena uses browser <code className="font-mono text-xs text-ink-primary">localStorage</code>{' '}
              and <code className="font-mono text-xs text-ink-primary">sessionStorage</code> to keep
              you signed in, remember your light/dark theme preference, and count unique site
              visits using a random anonymous visitor ID. No third-party advertising trackers are
              used.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink-primary">5. Data Retention &amp; Contact</h2>
            <p className="mt-2">
              Your account and match records remain stored while your account is active. If you have
              questions about this policy or want your account data removed, please contact the site
              maintainer, Bishal Kumar.
            </p>
          </section>
        </div>

        <div className="mt-10 border-t border-border-subtle pt-6">
          <Link to="/" className="text-sm font-medium text-accent hover:text-accent-hover">
            &larr; Back to Home
          </Link>
        </div>
      </div>

      <StatusFooter />
    </div>
  );
}
