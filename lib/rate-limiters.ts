import 'server-only';
import { createRateLimiter } from './rate-limit';

const HOUR = 60 * 60 * 1000;

/** Instâncias compartilhadas entre as rotas (um contador por tipo de operação). */
export const optimizeLimiter = createRateLimiter({
  limit: Number(process.env.RATE_LIMIT_PER_HOUR) || 15,
  windowMs: HOUR,
  prefix: 'optimize',
});

export const kitLimiter = createRateLimiter({
  limit: Number(process.env.KIT_RATE_LIMIT_PER_HOUR) || 20,
  windowMs: HOUR,
  prefix: 'kit',
});
