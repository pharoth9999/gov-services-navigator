import { trustProxyHops } from './trust-proxy.js';

describe('trustProxyHops', () => {
  it('trusts no proxy by default', () => {
    expect(trustProxyHops(undefined)).toBe(0);
    expect(trustProxyHops('')).toBe(0);
  });

  it('reads the number of proxies', () => {
    expect(trustProxyHops('3')).toBe(3);
  });

  it.each(['true', '-1', '1.5', '10', ' 3'])('refuses %j', (value) => {
    expect(() => trustProxyHops(value)).toThrow('TRUST_PROXY_HOPS');
  });
});
