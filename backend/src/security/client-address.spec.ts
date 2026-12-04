import { clientAddress } from './client-address';

describe('clientAddress', () => {
  it('uses the socket address and ignores forwarding headers', () => {
    const request = {
      socket: { remoteAddress: '203.0.113.10' },
      headers: {
        'x-forwarded-for': '198.51.100.20',
        'x-real-ip': '198.51.100.21',
      },
    };

    expect(clientAddress(request)).toBe('203.0.113.10');
  });

  it('does not fall back to a missing socket', () => {
    expect(
      clientAddress({ headers: { 'x-forwarded-for': '198.51.100.20' } }),
    ).toBe('unknown');
  });
});
