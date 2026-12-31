import { useState } from 'react';
import {
  Loader2,
  ShieldCheck,
  Users,
  PieChart,
  CalendarDays,
  FolderKanban,
  Smartphone,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

export function AuthScreen() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });
    if (authError) {
      setError(authError.message);
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-m3-bg text-m3-ink">
      {/* Public header */}
      <header className="mx-auto flex w-full max-w-4xl items-center justify-between px-5 py-5">
        <div className="flex items-center gap-2.5">
          <img
            src="/icon.svg"
            alt="Home Expenses logo"
            className="h-9 w-9 rounded-xl"
          />
          <span className="text-base font-bold tracking-tight text-m3-ink">
            Home Expenses
          </span>
        </div>
        <nav className="flex items-center gap-4 text-xs font-medium text-m3-ink-muted">
          <a href="/privacy.html" className="hover:text-m3-ink hover:underline">
            Privacy Policy
          </a>
          <a href="/terms.html" className="hover:text-m3-ink hover:underline">
            Terms
          </a>
        </nav>
      </header>

      {/* Main public landing content + sign-in */}
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-5 pb-12 pt-4">
        <div className="grid items-center gap-8 md:grid-cols-[1.15fr_0.85fr]">
          {/* App overview (visible without logging in) */}
          <section>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-m3-primary-container px-3 py-1 text-xs font-semibold text-m3-on-primary-container">
              Shared Household Expense Tracker
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-m3-ink sm:text-4xl">
              Simple, transparent expense tracking for your family.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-m3-ink-muted sm:text-base">
              Home Expenses helps households record everyday spending in one shared place,
              organize purchases by category, and understand monthly budgets together — no
              spreadsheets required.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-m3-outline bg-m3-surface p-3.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-m3-ink">
                  <Users className="h-4 w-4 text-m3-primary" />
                  <span>Shared Households</span>
                </div>
                <p className="mt-1 text-xs text-m3-ink-muted">
                  Create a household and invite family members by email to track expenses together.
                </p>
              </div>
              <div className="rounded-2xl border border-m3-outline bg-m3-surface p-3.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-m3-ink">
                  <CalendarDays className="h-4 w-4 text-m3-primary" />
                  <span>Daily &amp; Monthly Views</span>
                </div>
                <p className="mt-1 text-xs text-m3-ink-muted">
                  Log entries in seconds and review spending across daily lists and calendar views.
                </p>
              </div>
              <div className="rounded-2xl border border-m3-outline bg-m3-surface p-3.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-m3-ink">
                  <FolderKanban className="h-4 w-4 text-m3-primary" />
                  <span>Custom Categories</span>
                </div>
                <p className="mt-1 text-xs text-m3-ink-muted">
                  Organize spending with custom categories and subcategories that fit your home.
                </p>
              </div>
              <div className="rounded-2xl border border-m3-outline bg-m3-surface p-3.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-m3-ink">
                  <PieChart className="h-4 w-4 text-m3-primary" />
                  <span>Clear Breakdowns</span>
                </div>
                <p className="mt-1 text-xs text-m3-ink-muted">
                  See category charts and monthly totals synced live across everyone in your group.
                </p>
              </div>
            </div>
          </section>

          {/* Sign-in card */}
          <section className="w-full rounded-[28px] border border-m3-outline bg-m3-surface p-6 shadow-sm shadow-m3-ink/5 sm:p-7">
            <div className="flex flex-col items-center text-center">
              <img
                src="/icon.svg"
                alt="Home Expenses icon"
                className="h-14 w-14 rounded-[18px]"
              />
              <h2 className="mt-3 text-xl font-bold tracking-tight text-m3-ink">
                Get started with Home Expenses
              </h2>
              <p className="mt-1 text-xs text-m3-ink-muted">
                Sign in with your Google account to create or join a household.
              </p>
            </div>

            <div className="mt-5 space-y-2 rounded-2xl bg-m3-surface-low p-3.5 text-xs text-m3-ink-muted">
              <div className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-m3-primary" />
                <span>
                  We only request your basic Google profile (email &amp; display name) to sign you
                  in and match household invites.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-m3-primary" />
                <span>
                  Works on web and installs as a lightweight app on mobile and desktop.
                </span>
              </div>
            </div>

            {!isSupabaseConfigured && (
              <div className="mt-4 rounded-2xl border border-amber-200 bg-m3-tertiary-container px-3.5 py-2.5 text-xs text-m3-on-tertiary-container">
                Missing <code>VITE_SUPABASE_URL</code> or <code>VITE_SUPABASE_ANON_KEY</code> in{' '}
                <code>.env.local</code>. Restart the dev server after saving them.
              </div>
            )}

            {error && (
              <div className="mt-4 rounded-2xl bg-m3-error-container px-3.5 py-2.5 text-xs font-medium text-m3-error">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading || !isSupabaseConfigured}
              className="mt-5 flex w-full items-center justify-center gap-3 rounded-full border border-m3-outline bg-m3-surface px-4 py-3 text-sm font-semibold text-m3-ink shadow-xs transition hover:bg-m3-surface-low active:scale-[0.98] disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-4.5 w-4.5 animate-spin text-slate-500" />
              ) : (
                <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14A11.995 11.995 0 0 0 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24A7.18 7.18 0 0 1 4.9 12c0-.78.14-1.54.38-2.24V6.62H1.29A11.995 11.995 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A11.995 11.995 0 0 0 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
              )}
              Continue with Google
            </button>

            <p className="mt-4 text-center text-[11px] leading-relaxed text-m3-ink-subtle">
              By continuing, you agree to our{' '}
              <a href="/terms.html" className="underline hover:text-m3-ink">
                Terms of Service
              </a>{' '}
              and{' '}
              <a href="/privacy.html" className="underline hover:text-m3-ink">
                Privacy Policy
              </a>
              . If you received a household invite, sign in with that exact Google account to
              auto-join.
            </p>
          </section>
        </div>
      </main>

      {/* Public footer */}
      <footer className="border-t border-m3-outline bg-m3-surface/60">
        <div className="mx-auto flex w-full max-w-4xl flex-col items-center justify-between gap-2 px-5 py-4 text-xs text-m3-ink-muted sm:flex-row">
          <span>&copy; {new Date().getFullYear()} Home Expenses</span>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <a href="/privacy.html" className="hover:text-m3-ink hover:underline">
              Privacy Policy
            </a>
            <a href="/terms.html" className="hover:text-m3-ink hover:underline">
              Terms of Service
            </a>
            <a href="mailto:arun.ar.work@gmail.com" className="hover:text-m3-ink hover:underline">
              arun.ar.work@gmail.com
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
