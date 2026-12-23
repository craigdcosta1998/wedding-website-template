// ABOUTME: Readiness is private and fails closed when configuration or database access is missing.
import { afterEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ configured: vi.fn(), session: vi.fn(), from: vi.fn() }));
vi.mock('@/lib/session', () => ({ hasHouseholdSessionConfig: mocks.session }));
vi.mock('@/lib/supabase/server', () => ({ hasSupabaseServiceConfig: mocks.configured, createServiceClient: async () => ({ from: mocks.from }) }));
import { GET } from './route';

afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });
it('hides readiness from unauthenticated callers and rejects missing configuration', async () => {
  const secret = 'test-health-secret-with-at-least-32-characters';
  vi.stubEnv('HEALTHCHECK_SECRET', secret);
  expect((await GET(new Request('http://localhost/api/health'))).status).toBe(404);
  mocks.configured.mockReturnValue(false);
  expect((await GET(new Request('http://localhost/api/health', { headers: { authorization: `Bearer ${secret}` } }))).status).toBe(503);
});
it('checks the database and complete event mapping', async () => {
  const secret = 'test-health-secret-with-at-least-32-characters';
  vi.stubEnv('HEALTHCHECK_SECRET', secret); vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'fixture');
  mocks.configured.mockReturnValue(true); mocks.session.mockReturnValue(true);
  mocks.from.mockImplementation((table: string) => ({ select: () => table === 'celebration_event_links'
    ? Promise.resolve({ data: [{ celebration_key: 'roce' }, { celebration_key: 'wedding' }, { celebration_key: 'pool-party' }], error: null })
    : { limit: async () => ({ data: [], error: null }) } }));
  const request = () => new Request('http://localhost/api/health', { headers: { authorization: `Bearer ${secret}` } });
  expect((await GET(request())).status).toBe(200);
  mocks.from.mockReturnValue({ select: () => ({ limit: async () => ({ error: new Error('offline') }) }) });
  expect((await GET(request())).status).toBe(503);
});
