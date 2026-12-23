// ABOUTME: Production authentication must fail closed when shared throttling is unavailable.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ rpc: vi.fn(), configured: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({ hasSupabaseServiceConfig: mocks.configured, createServiceClient: async () => ({ rpc: mocks.rpc }) }));
import { checkAuthRateLimit } from './rate-limit';

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'production'); vi.stubEnv('VERCEL', '1');
  vi.stubEnv('SESSION_SECRET', 'a-test-only-secret-with-at-least-32-characters');
  mocks.configured.mockReturnValue(true); mocks.rpc.mockResolvedValue({ data: true, error: null });
});
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });
describe('shared authentication limits', () => {
  const headers = () => new Headers({ 'x-vercel-forwarded-for': '203.0.113.10' });
  it('uses scoped hashes without sending the IP to the database', async () => {
    expect(await checkAuthRateLimit('household', headers())).toBe('allowed');
    expect(await checkAuthRateLimit('site-password', headers())).toBe('allowed');
    const first = mocks.rpc.mock.calls[0]?.[1]; const second = mocks.rpc.mock.calls[1]?.[1];
    expect(first.p_key_hash).toMatch(/^[a-f0-9]{64}$/);
    expect(first.p_key_hash).not.toBe(second.p_key_hash);
    expect(JSON.stringify(mocks.rpc.mock.calls)).not.toContain('203.0.113.10');
  });
  it('distinguishes exhausted quotas from outages and missing trusted IPs', async () => {
    mocks.rpc.mockResolvedValueOnce({ data: false, error: null });
    expect(await checkAuthRateLimit('household', headers())).toBe('limited');
    mocks.rpc.mockResolvedValueOnce({ data: null, error: new Error('offline') });
    expect(await checkAuthRateLimit('household', headers())).toBe('unavailable');
    expect(await checkAuthRateLimit('household', new Headers())).toBe('unavailable');
    mocks.configured.mockReturnValue(false);
    expect(await checkAuthRateLimit('household', headers())).toBe('unavailable');
  });
});
