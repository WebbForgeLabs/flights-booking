import type { FastifyRequest } from 'fastify';
import { clientIp } from './client-ip.js';

function ipRateLimit(max: number, timeWindow = '1 minute') {
  return {
    config: {
      rateLimit: {
        max,
        timeWindow,
        keyGenerator: (req: FastifyRequest) => `ip:${clientIp(req)}`,
      },
    },
  };
}

export type RateLimitBudgets = {
  buscas: number;
  reservas: number;
};

export const DEFAULT_RATE_LIMITS: RateLimitBudgets = {
  buscas: 30,
  reservas: 20,
};

export function buildRateLimits(budgets: RateLimitBudgets = DEFAULT_RATE_LIMITS) {
  return {
    buscas: ipRateLimit(budgets.buscas),
    reservas: ipRateLimit(budgets.reservas),
  } as const;
}
