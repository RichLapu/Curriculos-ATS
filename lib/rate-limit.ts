/**
 * Rate limit por janela fixa.
 *
 * - Com UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN configurados, o contador
 *   fica no Redis da Upstash e é compartilhado entre todas as instâncias serverless.
 * - Sem eles, usa um Map em memória (cada instância tem o seu e ele zera em cold starts),
 *   suficiente para desenvolvimento e demos.
 */
export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface RateLimiter {
  check(key: string, now?: number): Promise<RateLimitResult>;
}

interface LimiterOptions {
  limit: number;
  windowMs: number;
}

function toResult(count: number, limit: number, msUntilReset: number): RateLimitResult {
  const allowed = count <= limit;
  return {
    allowed,
    remaining: Math.max(0, limit - count),
    retryAfterSeconds: allowed ? 0 : Math.max(1, Math.ceil(msUntilReset / 1000)),
  };
}

export function createMemoryRateLimiter({ limit, windowMs }: LimiterOptions) {
  const hits = new Map<string, { count: number; windowStart: number }>();

  function prune(now: number) {
    for (const [key, entry] of hits) {
      if (now - entry.windowStart >= windowMs) hits.delete(key);
    }
  }

  return {
    async check(key: string, now = Date.now()): Promise<RateLimitResult> {
      if (hits.size > 5_000) prune(now);

      let entry = hits.get(key);
      if (!entry || now - entry.windowStart >= windowMs) {
        entry = { count: 0, windowStart: now };
        hits.set(key, entry);
      }

      // Requisições bloqueadas não aumentam o contador
      if (entry.count >= limit) {
        return toResult(limit + 1, limit, entry.windowStart + windowMs - now);
      }
      entry.count += 1;
      return toResult(entry.count, limit, entry.windowStart + windowMs - now);
    },
  };
}

export function createUpstashRateLimiter(
  { limit, windowMs }: LimiterOptions,
  { url, token, prefix = 'ratelimit' }: { url: string; token: string; prefix?: string },
  fetchImpl: typeof fetch = fetch
): RateLimiter {
  const fallback = createMemoryRateLimiter({ limit, windowMs });

  return {
    async check(key: string): Promise<RateLimitResult> {
      const redisKey = `${prefix}:${key}`;
      try {
        // INCR + expiração apenas na primeira requisição da janela + TTL restante
        const res = await fetchImpl(`${url.replace(/\/$/, '')}/pipeline`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify([
            ['INCR', redisKey],
            ['PEXPIRE', redisKey, String(windowMs), 'NX'],
            ['PTTL', redisKey],
          ]),
          signal: AbortSignal.timeout(3_000),
        });
        if (!res.ok) throw new Error(`Upstash HTTP ${res.status}`);

        const [incr, , pttl] = (await res.json()) as Array<{ result?: number; error?: string }>;
        if (typeof incr?.result !== 'number') throw new Error(incr?.error ?? 'resposta inválida');

        const ttl = typeof pttl?.result === 'number' && pttl.result > 0 ? pttl.result : windowMs;
        return toResult(incr.result, limit, ttl);
      } catch (err) {
        // Se o Redis falhar, o app continua funcionando com o limite em memória
        console.warn('[rate-limit] Upstash indisponível, usando memória', err);
        return fallback.check(key);
      }
    },
  };
}

export function createRateLimiter(options: LimiterOptions & { prefix?: string }): RateLimiter {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    return createUpstashRateLimiter(options, { url, token, prefix: options.prefix });
  }
  return createMemoryRateLimiter(options);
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
