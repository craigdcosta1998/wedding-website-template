// ABOUTME: Both password entry points enforce the shared throttle and fail closed on outages.
import { afterEach, expect, it, vi } from 'vitest';
import type { NextRequest } from 'next/server';
const mocks = vi.hoisted(() => ({ limit: vi.fn(), headers: vi.fn(), cookies: vi.fn() }));
vi.mock('@/lib/rate-limit', () => ({ checkAuthRateLimit: mocks.limit }));
vi.mock('next/headers', () => ({ headers: mocks.headers, cookies: mocks.cookies }));
import { verifyPassword } from './password';
import { POST } from '@/app/api/password/route';

afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });
it.each(['limited', 'unavailable'])('rejects %s requests on both password paths', async decision => {
  const headers = new Headers();
  mocks.headers.mockResolvedValue(headers); mocks.limit.mockResolvedValue(decision);
  const request = new Request('http://localhost/api/password', { method: 'POST', body: '{}' });
  expect((await verifyPassword('unused')).success).toBe(false);
  expect((await POST(request as NextRequest)).status).toBe(decision === 'limited' ? 429 : 503);
  expect(mocks.limit).toHaveBeenCalledWith('site-password', headers);
  expect(mocks.limit).toHaveBeenCalledWith('site-password', request.headers);
});
