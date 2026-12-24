/**
 * How many proxies in front of the API to trust for the client's IP, which the
 * rate limit counts by. 0 (the default) trusts none. Too high a number lets a
 * client choose its own IP through X-Forwarded-For.
 */
export function trustProxyHops(value: string | undefined): number {
  if (!value) return 0;
  if (!/^\d$/.test(value)) {
    throw new Error('TRUST_PROXY_HOPS must be a whole number from 0 to 9');
  }
  return Number(value);
}
