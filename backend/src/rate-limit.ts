import type { ThrottlerOptions } from '@nestjs/throttler';
import { ExtractController } from './extract/extract.controller.js';

function positiveLimit(
  value: string | undefined,
  fallback: number,
  name: string,
): number {
  if (value === undefined) return fallback;
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) {
    throw new Error(`${name} must be a positive integer`);
  }
  return Number(value);
}

/** Both limits apply to extraction, so a lower global setting still wins. */
export function rateLimitOptions(
  globalValue?: string,
  extractValue?: string,
): ThrottlerOptions[] {
  return [
    {
      name: 'default',
      ttl: 60_000,
      limit: positiveLimit(globalValue, 60, 'RATE_LIMIT_PER_MINUTE'),
    },
    {
      name: 'extract',
      ttl: 60_000,
      limit: positiveLimit(extractValue, 10, 'EXTRACT_RATE_LIMIT_PER_MINUTE'),
      skipIf: (context) => context.getClass() !== ExtractController,
    },
  ];
}
