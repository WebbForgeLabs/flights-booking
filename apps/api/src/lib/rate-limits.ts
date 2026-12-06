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
  searches: number;
  selections: number;
  reservations: number;
};

export const DEFAULT_RATE_LIMITS: RateLimitBudgets = {
  searches: 30,
  selections: 30,
  reservations: 20,
};

export function buildRateLimits(budgets: RateLimitBudgets = DEFAULT_RATE_LIMITS) {
  return {
    searches: ipRateLimit(budgets.searches),
    selections: ipRateLimit(budgets.selections),
    reservations: ipRateLimit(budgets.reservations),
  } as const;
}
