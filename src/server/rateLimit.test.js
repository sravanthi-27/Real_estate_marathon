import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));

vi.mock('server-only', () => ({}));
vi.mock('./supabase', () => ({
  getAdminClient: () => ({ rpc }),
}));

import { enforceRateLimit } from './rateLimit';

describe('enforceRateLimit', () => {
  beforeEach(() => {
    vi.stubEnv('NODE_ENV', 'production');
    rpc.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('uses the shared Supabase counter in production', async () => {
    rpc.mockResolvedValue({ data: 1, error: null });
    const request = new Request('https://example.test/api/login', {
      headers: { 'x-forwarded-for': '203.0.113.10' },
    });

    await expect(enforceRateLimit(request, 'profile-login', 10, 60000)).resolves.toBeUndefined();
    expect(rpc).toHaveBeenCalledWith('consume_api_rate_limit', {
      p_key: expect.stringMatching(/^profile-login:[a-f0-9]{64}$/),
      p_window_ms: 60000,
    });
  });

  it('rejects requests over the configured limit', async () => {
    rpc.mockResolvedValue({ data: 11, error: null });
    const request = new Request('https://example.test/api/login');

    await expect(enforceRateLimit(request, 'profile-login', 10, 60000))
      .rejects.toMatchObject({ status: 429 });
  });

  it('fails closed when the shared limiter is unavailable', async () => {
    rpc.mockResolvedValue({ data: null, error: new Error('database unavailable') });
    const request = new Request('https://example.test/api/login');

    await expect(enforceRateLimit(request, 'profile-login', 10, 60000))
      .rejects.toMatchObject({ status: 503, message: 'Rate limiting service is unavailable.' });
  });
});
