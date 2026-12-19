'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, CloudUpload, Check } from 'lucide-react';
import type { CompletedRunSummary, ScenarioDefinition } from '@/types/scenario';
import type { AccountDashboardData } from '@/lib/supabase/repository';
import { formatPaiseINR } from '@/lib/simulation/money';
import { GlassCard } from '@/components/ui/glass-card';
import { ProgressBar } from '@/components/ui/progress-bar';
import { EmptyState } from '@/components/ui/states';
import { Button, buttonVariants } from '@/components/ui/button';
import { SignOutButton } from '@/components/auth/auth-status-control';
import { cn } from '@/lib/utils';

const GUEST_STORAGE_KEY = 'splitup_completed_runs_v1';
const EMPTY_RUNS: CompletedRunSummary[] = [];

function subscribeRuns(callback: () => void) {
  window.addEventListener('storage', callback);
  return () => window.removeEventListener('storage', callback);
}

let lastRaw: string | null = null;
let lastParsed: CompletedRunSummary[] = EMPTY_RUNS;

function getRunsSnapshot(): CompletedRunSummary[] {
  try {
    const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
    if (raw === lastRaw) return lastParsed;
    lastRaw = raw;
    lastParsed = raw ? (JSON.parse(raw) as CompletedRunSummary[]) : EMPTY_RUNS;
    return lastParsed;
  } catch {
    return EMPTY_RUNS;
  }
}

function getServerSnapshot(): CompletedRunSummary[] {
  return EMPTY_RUNS;
}

export function DashboardView({
  scenarios,
  mode = 'guest',
  supabaseConfigured = false,
  accountData,
}: {
  scenarios: ScenarioDefinition[];
  mode?: 'guest' | 'authenticated';
  supabaseConfigured?: boolean;
  accountData?: AccountDashboardData;
}) {
  const router = useRouter();
  const localGuestRuns = useSyncExternalStore(
    subscribeRuns,
    getRunsSnapshot,
    getServerSnapshot
  );

  const [displayName, setDisplayName] = useState(accountData?.profile.displayName ?? '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileStatus, setProfileStatus] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const isAuthenticated = mode === 'authenticated' && Boolean(accountData);
  const completedRuns = isAuthenticated
    ? accountData?.completedRuns ?? EMPTY_RUNS
    : localGuestRuns;

  const coreSlugs = new Set(
    scenarios.filter((item) => item.priority === 'core').map((item) => item.slug)
  );
  const completedUniqueSlugs = new Set(completedRuns.map((r) => r.slug));
  const coreCompletedCount = Array.from(coreSlugs).filter((slug) =>
    completedUniqueSlugs.has(slug)
  ).length;

  const progressByStoryId = new Map(
    (accountData?.learningProgress ?? []).map((item) => [item.storyId, item])
  );

  const handleSaveDisplayName = async () => {
    setProfileSaving(true);
    setProfileStatus(null);
    try {
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: displayName.trim() || null }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        setProfileStatus(data.error || 'Could not update display name.');
        return;
      }
      setProfileStatus('Saved.');
      router.refresh();
    } catch {
      setProfileStatus('Unable to reach server.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleImportGuestRuns = async () => {
    if (localGuestRuns.length === 0) return;
    setSyncing(true);
    setSyncMessage(null);
    setSyncError(null);

    try {
      // Send only story slugs + ordered choice IDs; server replays every calculation.
      const payload = {
        runs: localGuestRuns
          .filter((run) => Array.isArray(run.selectedChoiceIds) && run.selectedChoiceIds.length > 0)
          .map((run) => ({
            slug: run.slug,
            choiceIds: run.selectedChoiceIds,
            completedAt: run.completedAt,
          })),
      };
      const response = await fetch('/api/progress/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        setSyncError(data.error || 'Could not import guest progress.');
        return;
      }

      if (data.importedCount > 0) {
        window.localStorage.removeItem(GUEST_STORAGE_KEY);
        window.dispatchEvent(new Event('storage'));
        setSyncMessage(
          `Saved ${data.importedCount} guest ${data.importedCount === 1 ? 'run' : 'runs'} to your account.`
        );
        router.refresh();
      } else {
        setSyncError('No compatible guest runs could be imported.');
      }
    } catch {
      setSyncError('Unable to reach server to sync guest runs.');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-10">
      {!supabaseConfigured && mode === 'guest' && (
        <div
          role="status"
          className="rounded-[var(--radius-lg)] border border-[rgba(138,90,20,0.25)] bg-[var(--color-caution-bg)] px-5 py-4 text-xs leading-relaxed text-[var(--color-ink-secondary)]"
        >
          <p className="font-semibold text-[var(--color-caution)]">
            Running in local guest mode — cloud persistence is not configured.
          </p>
          <p className="mt-1">
            Add <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{' '}
            <code className="font-mono">.env.local</code> (and run the SQL migration in{' '}
            <code className="font-mono">supabase/migrations/</code>) to enable optional accounts
            and database-backed history.
          </p>
        </div>
      )}

      {isAuthenticated && accountData?.loadError && (
        <div
          role="alert"
          className="rounded-[var(--radius-lg)] border border-[rgba(148,52,48,0.25)] bg-[var(--color-risk-bg)] px-5 py-4 text-xs text-[var(--color-risk)]"
        >
          {accountData.loadError}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        <GlassCard tone="soft" className="space-y-3">
          <p className="text-xs text-[var(--color-ink-muted)]">Mode</p>
          <div className="flex items-start justify-between gap-2">
            <p className="font-[family-name:var(--font-display)] text-2xl font-semibold text-[var(--color-dark)]">
              {isAuthenticated ? 'Signed-in Account' : 'Guest Learner'}
            </p>
            {isAuthenticated && <SignOutButton />}
          </div>
          {isAuthenticated ? (
            <div className="space-y-2 pt-1">
              <p className="text-xs text-[var(--color-ink-muted)] truncate">
                {accountData?.profile.email ?? 'Authenticated learner'}
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  maxLength={80}
                  placeholder="Optional display name"
                  aria-label="Display name"
                  className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-white px-2.5 py-1.5 text-xs text-[var(--color-dark)] focus:border-[var(--color-primary)] focus:outline-none"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleSaveDisplayName}
                  disabled={profileSaving}
                >
                  Save
                </Button>
              </div>
              {profileStatus && (
                <p className="text-[11px] text-[var(--color-primary)]">{profileStatus}</p>
              )}
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-[var(--color-ink-secondary)]">
              No sign-in required. Recent completed runs are kept locally in this browser.
            </p>
          )}
        </GlassCard>

        <GlassCard tone="soft" className="space-y-3">
          <p className="text-xs text-[var(--color-ink-muted)]">Core stories completed</p>
          <p className="font-mono tabular-nums text-3xl font-semibold text-[var(--color-dark)]">
            {coreCompletedCount} / {coreSlugs.size}
          </p>
          <ProgressBar
            value={coreCompletedCount}
            max={coreSlugs.size}
            label="Core pathway progress"
          />
        </GlassCard>

        <GlassCard tone="soft" className="space-y-2">
          <p className="text-xs text-[var(--color-ink-muted)]">Completed runs</p>
          <p className="font-mono tabular-nums text-3xl font-semibold text-[var(--color-dark)]">
            {completedRuns.length}
          </p>
          <p className="text-xs leading-relaxed text-[var(--color-ink-secondary)]">
            Replay any story with a different path to compare deterministic outcomes.
          </p>
        </GlassCard>
      </div>

      {isAuthenticated && localGuestRuns.length > 0 && (
        <GlassCard tone="glass" className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[var(--color-dark)]">
              Associate {localGuestRuns.length} local guest{' '}
              {localGuestRuns.length === 1 ? 'run' : 'runs'} with your account
            </p>
            <p className="text-xs leading-relaxed text-[var(--color-ink-secondary)]">
              Your choices are replayed deterministically on the server before saving — browser
              balances are never trusted.
            </p>
            {syncError && <p className="text-xs text-[var(--color-risk)]">{syncError}</p>}
            {syncMessage && (
              <p className="inline-flex items-center gap-1 text-xs text-[var(--color-positive)]">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                {syncMessage}
              </p>
            )}
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={handleImportGuestRuns}
            disabled={syncing}
            className="shrink-0 w-fit"
          >
            <CloudUpload className="h-3.5 w-3.5" aria-hidden="true" />
            {syncing ? 'Saving…' : 'Save guest runs'}
          </Button>
        </GlassCard>
      )}

      <section aria-labelledby="recent-runs-heading" className="space-y-4">
        <h2
          id="recent-runs-heading"
          className="text-2xl font-semibold text-[var(--color-dark)]"
        >
          Your completed simulations
        </h2>
        {completedRuns.length === 0 ? (
          <EmptyState
            title="No simulation runs yet"
            description="Open any fictional story, make your decisions across its chapters, and inspect the resulting timeline and debrief. Completed runs will appear right here."
            action={
              <Link
                href="/stories"
                className={cn(buttonVariants({ variant: 'primary', size: 'md' }))}
              >
                Explore stories
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />
        ) : (
          <div className="divide-y divide-[var(--color-border)] rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-solid)]">
            {completedRuns.map((run) => (
              <div
                key={run.runId}
                className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <p className="text-xs text-[var(--color-ink-muted)]">
                    {isAuthenticated ? 'Saved account run' : 'Completed fictional run'}
                  </p>
                  <h3 className="text-base font-semibold text-[var(--color-dark)]">
                    {run.title}
                  </h3>
                  <p className="font-mono text-xs tabular-nums text-[var(--color-ink-secondary)]">
                    Cash {formatPaiseINR(run.availableCashPaise)} · Buffer{' '}
                    {formatPaiseINR(run.emergencyFundPaise)} · Savings{' '}
                    {formatPaiseINR(run.savingsPaise)}
                    {run.outstandingDebtPaise > 0 &&
                      ` · Debt ${formatPaiseINR(run.outstandingDebtPaise)}`}
                  </p>
                </div>
                <Link
                  href={`/stories/${run.slug}`}
                  className={cn(
                    buttonVariants({ variant: 'secondary', size: 'sm' }),
                    'w-fit shrink-0'
                  )}
                >
                  Replay story
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="story-checklist-heading" className="space-y-4">
        <h2
          id="story-checklist-heading"
          className="text-2xl font-semibold text-[var(--color-dark)]"
        >
          Learning pathway
        </h2>
        <div className="divide-y divide-[var(--color-border)] rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-solid)]">
          {scenarios.map((scenario) => {
            const dbProgress = progressByStoryId.get(scenario.id);
            const done =
              completedUniqueSlugs.has(scenario.slug) ||
              (dbProgress?.completionCount ?? 0) > 0;
            return (
              <div
                key={scenario.id}
                className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <p className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                    Story {String(scenario.order).padStart(2, '0')} · {scenario.difficulty} ·{' '}
                    {scenario.durationMinutes} min
                    {done && (
                      <span className="ml-1.5 font-medium text-[var(--color-positive)]">
                        {'· '}Completed
                        {dbProgress && dbProgress.completionCount > 1
                          ? ` (${dbProgress.completionCount}×)`
                          : ''}
                      </span>
                    )}
                  </p>
                  <h3 className="text-lg font-semibold text-[var(--color-dark)]">
                    {scenario.title}
                  </h3>
                  <p className="text-sm text-[var(--color-ink-secondary)]">
                    {scenario.subtitle}
                  </p>
                </div>
                <Link
                  href={`/stories/${scenario.slug}`}
                  className={cn(
                    buttonVariants({
                      variant: done ? 'secondary' : 'primary',
                      size: 'sm',
                    }),
                    'w-fit shrink-0'
                  )}
                >
                  {done ? 'Replay' : 'Play story'}
                </Link>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
