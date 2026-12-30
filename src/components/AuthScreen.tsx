import { useState } from 'react';
import { Loader2, ShieldCheck, Users, PieChart } from 'lucide-react';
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-m3-bg px-4 py-10 text-m3-ink">
      <div className="w-full max-w-sm rounded-[28px] border border-m3-outline bg-m3-surface p-7 shadow-sm shadow-m3-ink/5">
        <div className="flex flex-col items-center text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-[20px] bg-m3-primary-container text-3xl font-bold text-m3-on-primary-container">
            ₹
          </span>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-m3-ink">
            Home Expenses
          </h1>
          <p className="mt-1.5 text-sm text-m3-ink-muted">
            Simple shared expense tracking for your family.
          </p>
        </div>

        <div className="mt-6 space-y-2.5 rounded-3xl bg-m3-surface-low p-4 text-xs text-m3-ink-muted">
          <div className="flex items-center gap-2.5">
            <Users className="h-4 w-4 shrink-0 text-m3-primary" />
            <span>Live sync across everyone in your household</span>
          </div>
          <div className="flex items-center gap-2.5">
            <PieChart className="h-4 w-4 shrink-0 text-m3-primary" />
            <span>Daily, calendar & monthly spending breakdowns</span>
          </div>
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-m3-primary" />
            <span>Private — invite-only access with Google Sign-In</span>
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
          className="mt-6 flex w-full items-center justify-center gap-3 rounded-full border border-m3-outline bg-m3-surface px-4 py-3 text-sm font-semibold text-m3-ink shadow-xs transition hover:bg-m3-surface-low active:scale-[0.98] disabled:opacity-50"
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

        <p className="mt-4 text-center text-[11px] text-m3-ink-subtle">
          If you received an invite email, sign in with that exact Google account to auto-join.
        </p>
      </div>
    </div>
  );
}
