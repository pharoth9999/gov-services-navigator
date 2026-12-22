import { rateLimitOptions } from './rate-limit.js';

describe('rate limit configuration', () => {
  it('defaults to 60 requests per route and 10 extraction requests per minute', () => {
    expect(
      rateLimitOptions().map(({ name, ttl, limit }) => ({ name, ttl, limit })),
    ).toEqual([
      { name: 'default', ttl: 60_000, limit: 60 },
      { name: 'extract', ttl: 60_000, limit: 10 },
    ]);
  });

  it('accepts separate positive limits', () => {
    expect(rateLimitOptions('30', '4').map(({ limit }) => limit)).toEqual([
      30, 4,
    ]);
  });

  it.each(['0', '-1', '1.5', 'abc', 'Infinity', '9007199254740992'])(
    'rejects invalid settings: %s',
    (value) => {
      expect(() => rateLimitOptions(value)).toThrow('RATE_LIMIT_PER_MINUTE');
      expect(() => rateLimitOptions(undefined, value)).toThrow(
        'EXTRACT_RATE_LIMIT_PER_MINUTE',
      );
    },
  );
});
