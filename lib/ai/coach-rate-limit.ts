export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface SlidingWindowRateLimiter {
  check: (key: string, nowMs?: number) => RateLimitResult;
  reset: () => void;
}

/**
 * Lightweight in-memory sliding-window rate limiter for per-IP API throttling.
 * Prunes expired entries when the store grows to keep memory bounded.
 */
export function createSlidingWindowRateLimiter(options: {
  maxRequests: number;
  windowMs: number;
  maxKeys?: number;
}): SlidingWindowRateLimiter {
  const { maxRequests, windowMs, maxKeys = 2000 } = options;
  const buckets = new Map<string, number[]>();

  function prune(nowMs: number) {
    const cutoff = nowMs - windowMs;
    for (const [key, timestamps] of buckets.entries()) {
      const fresh = timestamps.filter((ts) => ts > cutoff);
      if (fresh.length === 0) {
        buckets.delete(key);
      } else {
        buckets.set(key, fresh);
      }
    }
  }

  return {
    check(key: string, nowMs: number = Date.now()): RateLimitResult {
      if (buckets.size >= maxKeys) {
        prune(nowMs);
      }

      const cutoff = nowMs - windowMs;
      const existing = buckets.get(key) ?? [];
      const active = existing.filter((ts) => ts > cutoff);

      if (active.length >= maxRequests) {
        const oldestActive = active[0] ?? nowMs;
        const retryAfterMs = Math.max(1000, oldestActive + windowMs - nowMs);
        buckets.set(key, active);
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
        };
      }

      active.push(nowMs);
      buckets.set(key, active);

      return {
        allowed: true,
        remaining: Math.max(0, maxRequests - active.length),
        retryAfterSeconds: 0,
      };
    },
    reset() {
      buckets.clear();
    },
  };
}
