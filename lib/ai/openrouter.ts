import {
  parseCoachJson,
  type CoachExplanation,
} from './coach-schema';

export const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
export const DEFAULT_OPENROUTER_MODEL = 'google/gemma-4-26b-a4b-it:free';
export const DEFAULT_TIMEOUT_MS = 12_000;
export const MAX_TRANSIENT_RETRIES = 1;

export type OpenRouterErrorStatus = 400 | 401 | 402 | 403 | 404 | 429 | 502;

export type OpenRouterErrorReason =
  | 'not_configured'
  | 'empty_response'
  | 'invalid_json'
  | 'timeout'
  | 'upstream_error'
  | 'rate_limited';

export class OpenRouterCoachError extends Error {
  readonly status: OpenRouterErrorStatus;
  readonly reason: OpenRouterErrorReason;
  readonly retryable: boolean;

  constructor(params: {
    status: OpenRouterErrorStatus;
    reason: OpenRouterErrorReason;
    message: string;
    retryable?: boolean;
  }) {
    super(params.message);
    this.name = 'OpenRouterCoachError';
    this.status = params.status;
    this.reason = params.reason;
    this.retryable = Boolean(params.retryable);
  }
}

export interface OpenRouterClientConfig {
  apiKey?: string;
  model?: string;
  siteUrl?: string;
  appName?: string;
  timeoutMs?: number;
  maxRetries?: number;
  retryDelayMs?: number;
  fetchFn?: typeof fetch;
}

export interface OpenRouterChatResult {
  explanation: CoachExplanation;
  model: string;
  attempts: number;
}

function mapUpstreamStatus(status: number): OpenRouterCoachError {
  switch (status) {
    case 400:
      return new OpenRouterCoachError({
        status: 400,
        reason: 'upstream_error',
        message: 'The coach could not process this explanation request.',
        retryable: false,
      });
    case 401:
      return new OpenRouterCoachError({
        status: 401,
        reason: 'upstream_error',
        message: 'The AI Learning Coach is not authorized right now.',
        retryable: false,
      });
    case 402:
      return new OpenRouterCoachError({
        status: 402,
        reason: 'upstream_error',
        message: 'The AI Learning Coach quota is temporarily unavailable.',
        retryable: false,
      });
    case 403:
      return new OpenRouterCoachError({
        status: 403,
        reason: 'upstream_error',
        message: 'Access to the AI Learning Coach model was declined.',
        retryable: false,
      });
    case 404:
      return new OpenRouterCoachError({
        status: 404,
        reason: 'upstream_error',
        message: 'The configured AI Learning Coach model is currently unavailable.',
        retryable: false,
      });
    case 429:
      return new OpenRouterCoachError({
        status: 429,
        reason: 'rate_limited',
        message: 'The AI Learning Coach is busy right now. Please try again shortly.',
        retryable: false,
      });
    case 502:
    case 503:
    case 504:
      return new OpenRouterCoachError({
        status: 502,
        reason: 'upstream_error',
        message: 'The AI Learning Coach could not be reached right now.',
        retryable: true,
      });
    default:
      return new OpenRouterCoachError({
        status: 502,
        reason: 'upstream_error',
        message: 'The AI Learning Coach returned an unexpected response.',
        retryable: false,
      });
  }
}

function wait(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractMessageContent(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const choices = (payload as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || choices.length === 0) return null;
  const first = choices[0];
  if (!first || typeof first !== 'object') return null;
  const message = (first as { message?: unknown }).message;
  if (!message || typeof message !== 'object') return null;
  const content = (message as { content?: unknown }).content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    const joined = content
      .map((part) => {
        if (typeof part === 'string') return part;
        if (part && typeof part === 'object' && typeof (part as { text?: unknown }).text === 'string') {
          return (part as { text: string }).text;
        }
        return '';
      })
      .join('');
    return joined.length > 0 ? joined : null;
  }
  return null;
}

/**
 * Server-only OpenRouter chat completion client for SplitUp Learning Coach.
 * Uses bounded retries exclusively for transient gateway/network failures.
 * Never retries 400/401/402/403/404/429 and never exposes raw upstream errors or keys.
 */
export async function requestOpenRouterCoachExplanation(params: {
  systemPrompt: string;
  userPrompt: string;
  config: OpenRouterClientConfig;
}): Promise<OpenRouterChatResult> {
  const { systemPrompt, userPrompt, config } = params;
  const apiKey = config.apiKey?.trim();
  if (!apiKey) {
    throw new OpenRouterCoachError({
      status: 502,
      reason: 'not_configured',
      message: 'The AI Learning Coach is not configured on this server.',
      retryable: false,
    });
  }

  const model = config.model?.trim() || DEFAULT_OPENROUTER_MODEL;
  const timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxRetries = Math.min(config.maxRetries ?? MAX_TRANSIENT_RETRIES, 1);
  const retryDelayMs = config.retryDelayMs ?? 250;
  const fetchFn = config.fetchFn ?? fetch;

  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
    'X-OpenRouter-Title': config.appName?.trim() || 'SplitUp',
  };

  if (config.siteUrl?.trim()) {
    headers['HTTP-Referer'] = config.siteUrl.trim();
  }

  const requestBody = JSON.stringify({
    model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    stream: false,
    temperature: 0.3,
    max_tokens: 600,
  });

  let lastError: OpenRouterCoachError | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (attempt > 0) {
      await wait(retryDelayMs * attempt);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetchFn(OPENROUTER_API_URL, {
        method: 'POST',
        headers,
        body: requestBody,
        signal: controller.signal,
        cache: 'no-store',
      });

      if (!response.ok) {
        const mapped = mapUpstreamStatus(response.status);
        lastError = mapped;
        if (mapped.retryable && attempt < maxRetries) {
          continue;
        }
        throw mapped;
      }

      let jsonPayload: unknown;
      try {
        jsonPayload = await response.json();
      } catch {
        throw new OpenRouterCoachError({
          status: 502,
          reason: 'invalid_json',
          message: 'The AI Learning Coach returned an unreadable response.',
          retryable: false,
        });
      }

      const content = extractMessageContent(jsonPayload);
      const parsed = parseCoachJson(content);
      if (!parsed.ok) {
        throw new OpenRouterCoachError({
          status: 502,
          reason: parsed.reason,
          message:
            parsed.reason === 'empty_response'
              ? 'The AI Learning Coach returned an empty reply.'
              : 'The AI Learning Coach reply could not be verified safely.',
          retryable: false,
        });
      }

      return {
        explanation: parsed.data,
        model,
        attempts: attempt + 1,
      };
    } catch (err) {
      if (err instanceof OpenRouterCoachError) {
        lastError = err;
        if (err.retryable && attempt < maxRetries) {
          continue;
        }
        throw err;
      }

      const isTimeout =
        err instanceof Error && (err.name === 'AbortError' || err.name === 'TimeoutError');

      lastError = new OpenRouterCoachError({
        status: 502,
        reason: isTimeout ? 'timeout' : 'upstream_error',
        message: isTimeout
          ? 'The AI Learning Coach took too long to respond.'
          : 'Unable to connect to the AI Learning Coach right now.',
        retryable: true,
      });

      if (attempt < maxRetries) {
        continue;
      }
      throw lastError;
    } finally {
      clearTimeout(timer);
    }
  }

  throw (
    lastError ??
    new OpenRouterCoachError({
      status: 502,
      reason: 'upstream_error',
      message: 'The AI Learning Coach could not be reached right now.',
      retryable: false,
    })
  );
}
