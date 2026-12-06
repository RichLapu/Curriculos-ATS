import { describe, expect, it, vi } from 'vitest';
import { createMemoryRateLimiter, createUpstashRateLimiter, getClientIp } from '@/lib/rate-limit';

describe('createMemoryRateLimiter', () => {
  it('bloqueia após o limite e libera quando a janela expira', async () => {
    const limiter = createMemoryRateLimiter({ limit: 2, windowMs: 1000 });
    expect((await limiter.check('ip', 0)).allowed).toBe(true);
    expect((await limiter.check('ip', 100)).allowed).toBe(true);

    const blocked = await limiter.check('ip', 200);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(1);

    expect((await limiter.check('ip', 1000)).allowed).toBe(true);
  });

  it('conta cada chave de forma independente', async () => {
    const limiter = createMemoryRateLimiter({ limit: 1, windowMs: 1000 });
    expect((await limiter.check('a', 0)).allowed).toBe(true);
    expect((await limiter.check('b', 0)).allowed).toBe(true);
    expect((await limiter.check('a', 0)).allowed).toBe(false);
  });

  it('informa quantas requisições restam', async () => {
    const limiter = createMemoryRateLimiter({ limit: 3, windowMs: 1000 });
    expect((await limiter.check('ip', 0)).remaining).toBe(2);
    expect((await limiter.check('ip', 0)).remaining).toBe(1);
  });
});

describe('createUpstashRateLimiter', () => {
  const upstash = { url: 'https://redis.example.com/', token: 't0k3n', prefix: 'test' };

  function mockFetch(count: number, ttl = 30_000) {
    return vi.fn(async () =>
      new Response(JSON.stringify([{ result: count }, { result: 1 }, { result: ttl }]), { status: 200 })
    );
  }

  it('envia INCR, PEXPIRE NX e PTTL em um único pipeline autenticado', async () => {
    const fetchMock = mockFetch(1);
    const limiter = createUpstashRateLimiter({ limit: 5, windowMs: 60_000 }, upstash, fetchMock);
    const result = await limiter.check('1.2.3.4');

    expect(result).toEqual({ allowed: true, remaining: 4, retryAfterSeconds: 0 });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://redis.example.com/pipeline');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer t0k3n');
    expect(JSON.parse(init.body as string)).toEqual([
      ['INCR', 'test:1.2.3.4'],
      ['PEXPIRE', 'test:1.2.3.4', '60000', 'NX'],
      ['PTTL', 'test:1.2.3.4'],
    ]);
  });

  it('bloqueia quando o contador passa do limite e usa o TTL no Retry-After', async () => {
    const limiter = createUpstashRateLimiter({ limit: 5, windowMs: 60_000 }, upstash, mockFetch(6, 12_500));
    expect(await limiter.check('ip')).toEqual({ allowed: false, remaining: 0, retryAfterSeconds: 13 });
  });

  it('cai para o limite em memória se o Redis falhar', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const failing = vi.fn(async () => new Response('erro', { status: 500 }));
    const limiter = createUpstashRateLimiter({ limit: 1, windowMs: 60_000 }, upstash, failing);
    expect((await limiter.check('ip')).allowed).toBe(true);
    expect((await limiter.check('ip')).allowed).toBe(false);
    warn.mockRestore();
  });
});

describe('getClientIp', () => {
  it('usa o primeiro IP da lista do x-forwarded-for', () => {
    const headers = new Headers({ 'x-forwarded-for': '203.0.113.7, 10.0.0.1, 10.0.0.2' });
    expect(getClientIp(headers)).toBe('203.0.113.7');
  });

  it('recorre ao x-real-ip e depois a um valor padrão', () => {
    expect(getClientIp(new Headers({ 'x-real-ip': '198.51.100.1' }))).toBe('198.51.100.1');
    expect(getClientIp(new Headers())).toBe('anonymous');
  });
});
