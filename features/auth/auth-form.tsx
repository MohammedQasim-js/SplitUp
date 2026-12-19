'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, LockKeyhole } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { authSignInSchema, authSignUpSchema } from '@/lib/validation/supabase';
import { Button, buttonVariants } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/glass-card';
import { cn } from '@/lib/utils';

export function AuthForm({
  mode,
  supabaseConfigured,
  nextPath = '/dashboard',
}: {
  mode: 'sign-in' | 'sign-up';
  supabaseConfigured: boolean;
  nextPath?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const isSignUp = mode === 'sign-up';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setInfo(null);

    if (!supabaseConfigured) {
      setError('Account sign-in is unavailable until Supabase credentials are configured.');
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError('Unable to initialize Supabase client. Continue as a guest anytime.');
      return;
    }

    if (isSignUp) {
      const parsed = authSignUpSchema.safeParse({
        email,
        password,
        displayName: displayName.trim() || undefined,
      });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? 'Please review your account details.');
        return;
      }

      setSubmitting(true);
      try {
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: {
            emailRedirectTo: redirectTo,
            data: parsed.data.displayName ? { display_name: parsed.data.displayName } : undefined,
          },
        });
        if (signUpError) {
          setError(signUpError.message);
          return;
        }
        if (data.session) {
          router.push(nextPath);
          router.refresh();
        } else {
          setInfo(
            'Account created. Please check your email inbox to confirm your address before signing in.'
          );
        }
      } catch {
        setError('Unable to reach authentication service. Please try again.');
      } finally {
        setSubmitting(false);
      }
    } else {
      const parsed = authSignInSchema.safeParse({ email, password });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? 'Please enter a valid email and password.');
        return;
      }

      setSubmitting(true);
      try {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        });
        if (signInError) {
          setError(signInError.message);
          return;
        }
        router.push(nextPath);
        router.refresh();
      } catch {
        setError('Unable to reach authentication service. Please try again.');
      } finally {
        setSubmitting(false);
      }
    }
  };

  return (
    <GlassCard tone="glass" className="mx-auto w-full max-w-md space-y-6 p-7 sm:p-8">
      <div className="space-y-2">
        <div className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-accent-soft)] text-[var(--color-dark)]">
          <LockKeyhole className="h-4 w-4" aria-hidden="true" />
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--color-dark)]">
          {isSignUp ? 'Create an optional account' : 'Sign in to SplitUp'}
        </h1>
        <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">
          {isSignUp
            ? 'Save your completed stories and bring local guest runs along whenever you choose.'
            : 'Access your saved simulations and learning progress across sessions.'}
        </p>
      </div>

      {!supabaseConfigured && (
        <div
          role="status"
          className="rounded-[var(--radius-md)] border border-[rgba(138,90,20,0.28)] bg-[var(--color-caution-bg)] px-4 py-3 text-xs leading-relaxed text-[var(--color-caution)]"
        >
          <p className="font-semibold">Cloud accounts are not configured here yet.</p>
          <p className="mt-1 text-[var(--color-ink-secondary)]">
            Set <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in{' '}
            <code className="font-mono">.env.local</code> to enable sign-in and database sync. You
            can keep playing every story in guest mode right now.
          </p>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-[var(--radius-md)] border border-[rgba(148,52,48,0.28)] bg-[var(--color-risk-bg)] px-4 py-3 text-xs text-[var(--color-risk)]"
        >
          {error}
        </div>
      )}

      {info && (
        <div
          role="status"
          className="rounded-[var(--radius-md)] border border-[rgba(62,142,126,0.3)] bg-[var(--color-accent-soft)] px-4 py-3 text-xs text-[var(--color-dark)]"
        >
          {info}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {isSignUp && (
          <div className="space-y-1.5">
            <label htmlFor="auth-display-name" className="block text-xs font-medium text-[var(--color-dark)]">
              Display name (optional)
            </label>
            <input
              id="auth-display-name"
              type="text"
              autoComplete="nickname"
              maxLength={80}
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              placeholder="How should we greet you?"
              disabled={!supabaseConfigured || submitting}
              className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white px-3.5 py-2.5 text-sm text-[var(--color-dark)] placeholder:text-[var(--color-ink-muted)] focus:border-[var(--color-primary)] focus:outline-none disabled:opacity-60"
            />
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="auth-email" className="block text-xs font-medium text-[var(--color-dark)]">
            Email address
          </label>
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            disabled={!supabaseConfigured || submitting}
            className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white px-3.5 py-2.5 text-sm text-[var(--color-dark)] placeholder:text-[var(--color-ink-muted)] focus:border-[var(--color-primary)] focus:outline-none disabled:opacity-60"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="auth-password" className="block text-xs font-medium text-[var(--color-dark)]">
            Password
          </label>
          <input
            id="auth-password"
            type="password"
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={isSignUp ? 'At least 8 characters' : 'Your password'}
            disabled={!supabaseConfigured || submitting}
            className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white px-3.5 py-2.5 text-sm text-[var(--color-dark)] placeholder:text-[var(--color-ink-muted)] focus:border-[var(--color-primary)] focus:outline-none disabled:opacity-60"
          />
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={!supabaseConfigured || submitting}
          className="w-full justify-center"
        >
          {submitting
            ? isSignUp
              ? 'Creating account…'
              : 'Signing in…'
            : isSignUp
              ? 'Create account'
              : 'Sign in'}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </form>

      <div className="space-y-3 border-t border-[var(--color-border)] pt-4 text-center text-xs text-[var(--color-ink-secondary)]">
        <p>
          {isSignUp ? 'Already have an account? ' : 'New to SplitUp? '}
          <Link
            href={
              isSignUp
                ? `/auth/sign-in?next=${encodeURIComponent(nextPath)}`
                : `/auth/sign-up?next=${encodeURIComponent(nextPath)}`
            }
            className="font-medium text-[var(--color-dark)] underline underline-offset-4"
          >
            {isSignUp ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
        <Link
          href="/stories"
          className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'w-full justify-center')}
        >
          Continue as guest without signing in
        </Link>
      </div>
    </GlassCard>
  );
}
