'use client';

import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  BookOpen,
  Loader2,
  MessageSquareText,
  Send,
  Sparkles,
} from 'lucide-react';
import {
  COACH_MAX_QUESTION_LENGTH,
  SUGGESTED_COACH_QUESTIONS,
  type CoachApiPayload,
} from '@/lib/ai/coach-schema';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface LearningCoachPanelProps {
  storyId: string;
  slug: string;
  storyVersion: string;
  choiceIds: string[];
}

export function LearningCoachPanel({
  storyId,
  slug,
  storyVersion,
  choiceIds,
}: LearningCoachPanelProps) {
  const [question, setQuestion] = useState('');
  const [activePrompt, setActivePrompt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<CoachApiPayload | null>(null);

  async function askCoach(submittedQuestion?: string) {
    const trimmed = (submittedQuestion ?? question).trim();
    if (trimmed.length > COACH_MAX_QUESTION_LENGTH) {
      setErrorMessage(
        `Please keep your question to ${COACH_MAX_QUESTION_LENGTH} characters or fewer.`
      );
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    setActivePrompt(trimmed || 'Explain my overall simulation outcome');

    try {
      const response = await fetch('/api/coach/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storyId,
          slug,
          storyVersion,
          choiceIds,
          ...(trimmed ? { question: trimmed } : {}),
        }),
      });

      const data = (await response.json().catch(() => null)) as
        | (Partial<CoachApiPayload> & { error?: string })
        | null;

      if (data && data.explanation && data.label && data.source) {
        setResult(data as CoachApiPayload);
        if (!response.ok && data.message) {
          setErrorMessage(data.message);
        }
        return;
      }

      if (!response.ok) {
        setErrorMessage(
          data?.error ||
            data?.message ||
            'Unable to reach the Learning Coach right now. Your debrief above is still complete.'
        );
        return;
      }

      setErrorMessage(
        'Received an unexpected reply from the Learning Coach. Your debrief above is unchanged.'
      );
    } catch {
      setErrorMessage(
        'Network issue while contacting the Learning Coach. Please try again in a moment.'
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void askCoach(question);
  }

  function handleSuggestedClick(suggested: string) {
    setQuestion(suggested);
    void askCoach(suggested);
  }

  const labelText = result
    ? result.label
    : 'AI-GENERATED EDUCATIONAL EXPLANATION.';
  const isFallback = result?.source === 'fallback';

  return (
    <GlassCard tone="glass" className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--color-primary)]">
            <MessageSquareText className="h-4 w-4" aria-hidden="true" />
            <span>SplitUp Learning Coach</span>
          </div>
          <h3 className="text-xl font-semibold text-[var(--color-dark)] sm:text-2xl">
            Ask why your timeline unfolded this way
          </h3>
          <p className="max-w-2xl text-sm leading-relaxed text-[var(--color-ink-secondary)]">
            Optional plain-language explanations based strictly on this fictional run&apos;s
            verified numbers. Your authoritative simulation results above never change.
          </p>
        </div>

        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border px-2.5 py-1 text-[11px] font-mono tracking-wide uppercase',
            isFallback
              ? 'border-[var(--color-border-strong)] bg-white/80 text-[var(--color-ink-secondary)]'
              : 'border-[var(--color-primary)]/30 bg-[var(--color-accent-soft)] text-[var(--color-dark)]'
          )}
        >
          {isFallback ? (
            <BookOpen className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
          ) : (
            <Sparkles className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
          )}
          {labelText}
        </span>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium text-[var(--color-ink-muted)]">
          Suggested questions
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {SUGGESTED_COACH_QUESTIONS.map((suggested) => (
            <button
              key={suggested}
              type="button"
              disabled={loading}
              onClick={() => handleSuggestedClick(suggested)}
              className={cn(
                'rounded-[var(--radius-sm)] border px-3.5 py-2.5 text-left text-xs leading-snug transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm',
                activePrompt === suggested
                  ? 'border-[var(--color-dark)] bg-[var(--color-dark)] text-[#f2f7f5]'
                  : 'border-[var(--color-border)] bg-white/70 text-[var(--color-dark)] hover:border-[var(--color-primary)] hover:bg-white'
              )}
            >
              {suggested}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-2">
        <label
          htmlFor="coach-question-input"
          className="block text-xs font-medium text-[var(--color-ink-muted)]"
        >
          Or ask a short question about this fictional story (do not enter personal account info)
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="coach-question-input"
            type="text"
            value={question}
            maxLength={COACH_MAX_QUESTION_LENGTH}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="e.g., Why did my emergency fund drop in this run?"
            disabled={loading}
            className="flex-1 rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-white/90 px-3.5 py-2.5 text-sm text-[var(--color-dark)] placeholder:text-[var(--color-ink-muted)] focus:border-[var(--color-primary)] focus:outline-none disabled:opacity-60"
          />
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={loading}
            className="shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Explaining…</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>Ask Coach</span>
              </>
            )}
          </Button>
        </div>
        <div className="flex items-center justify-between text-[11px] text-[var(--color-ink-muted)]">
          <span>
            {question.length}/{COACH_MAX_QUESTION_LENGTH} characters
          </span>
          {!result && !loading && (
            <button
              type="button"
              onClick={() => void askCoach('')}
              className="font-medium text-[var(--color-primary)] hover:text-[var(--color-dark)] underline-offset-4 hover:underline cursor-pointer"
            >
              Explain my overall outcome
            </button>
          )}
        </div>
      </form>

      {errorMessage && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-white/80 p-3.5 text-xs leading-relaxed text-[var(--color-ink-secondary)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      {loading && !result && (
        <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white/55 p-5 text-sm text-[var(--color-ink-secondary)]">
          Reviewing your verified simulation timeline…
        </div>
      )}

      {result && (
        <div className="space-y-5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white/75 p-5">
          {result.message && result.source === 'fallback' && !errorMessage && (
            <p className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-accent-soft)]/60 px-3 py-2 text-xs text-[var(--color-ink-secondary)]">
              {result.message}
            </p>
          )}

          <div className="space-y-1.5">
            {activePrompt && (
              <p className="text-xs font-medium text-[var(--color-ink-muted)]">
                Question: &ldquo;{activePrompt}&rdquo;
              </p>
            )}
            <p className="text-sm leading-relaxed text-[var(--color-dark)] sm:text-[15px]">
              {result.explanation.simple_explanation}
            </p>
          </div>

          <div className="grid gap-5 border-t border-[var(--color-border)] pt-4 md:grid-cols-2">
            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-[var(--color-dark)]">
                Key learning points
              </h4>
              <ul className="space-y-2 text-sm text-[var(--color-ink-secondary)]">
                {result.explanation.key_learning_points.map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <span className="mt-0.5 font-mono text-xs text-[var(--color-primary)]">
                      —
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-[var(--color-dark)]">
                Trade-offs to notice
              </h4>
              <ul className="space-y-2 text-sm text-[var(--color-ink-secondary)]">
                {result.explanation.trade_offs.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-0.5 font-mono text-xs text-[var(--color-primary)]">
                      —
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-accent-soft)]/50 p-3.5 text-sm">
            <p className="text-xs font-semibold text-[var(--color-dark)]">
              Reflection question
            </p>
            <p className="mt-1 text-sm text-[var(--color-ink-secondary)]">
              {result.explanation.reflection_question}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-3 text-[11px] text-[var(--color-ink-muted)]">
            <span>{result.caveat}</span>
            {result.source === 'ai' && result.model && (
              <span className="font-mono">{result.model}</span>
            )}
          </div>
        </div>
      )}
    </GlassCard>
  );
}
