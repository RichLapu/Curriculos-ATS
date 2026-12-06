/**
 * Rate limit em memória com janela fixa.
 *
 * Limitação conhecida: em ambientes serverless (Vercel) cada instância tem seu
 * próprio Map, que zera em cold starts. Para produção com tráfego real, troque
 * por um store compartilhado (ex: Upstash Redis + @upstash/ratelimit).
 */
export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  const hits = new Map<string, { count: number; windowStart: number }>();

  function prune(now: number) {
    for (const [key, entry] of hits) {
      if (now - entry.windowStart >= windowMs) hits.delete(key);
    }
  }

  return {
    check(key: string, now = Date.now()): RateLimitResult {
      if (hits.size > 5_000) prune(now);

      const entry = hits.get(key);
      if (!entry || now - entry.windowStart >= windowMs) {
        hits.set(key, { count: 1, windowStart: now });
        return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0 };
      }

      if (entry.count >= limit) {
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: Math.ceil((entry.windowStart + windowMs - now) / 1000),
        };
      }

      entry.count += 1;
      return { allowed: true, remaining: limit - entry.count, retryAfterSeconds: 0 };
    },
    reset() {
      hits.clear();
    },
  };
}

/**
 * Obtém o IP do cliente. O header x-forwarded-for pode conter uma lista
 * ("cliente, proxy1, proxy2"); o primeiro item é o IP de origem.
 */
export function getClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  const first = forwarded?.split(',')[0]?.trim();
  return first || headers.get('x-real-ip')?.trim() || 'anonymous';
}
