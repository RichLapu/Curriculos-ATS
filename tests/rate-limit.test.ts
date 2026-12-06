import { describe, expect, it } from 'vitest';
import { createRateLimiter, getClientIp } from '@/lib/rate-limit';

describe('createRateLimiter', () => {
  it('bloqueia após o limite e libera quando a janela expira', () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 1000 });
    expect(limiter.check('ip', 0).allowed).toBe(true);
    expect(limiter.check('ip', 100).allowed).toBe(true);

    const blocked = limiter.check('ip', 200);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(1);

    expect(limiter.check('ip', 1000).allowed).toBe(true);
  });

  it('conta cada chave de forma independente', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000 });
    expect(limiter.check('a', 0).allowed).toBe(true);
    expect(limiter.check('b', 0).allowed).toBe(true);
    expect(limiter.check('a', 0).allowed).toBe(false);
  });

  it('informa quantas requisições restam', () => {
    const limiter = createRateLimiter({ limit: 3, windowMs: 1000 });
    expect(limiter.check('ip', 0).remaining).toBe(2);
    expect(limiter.check('ip', 0).remaining).toBe(1);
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
