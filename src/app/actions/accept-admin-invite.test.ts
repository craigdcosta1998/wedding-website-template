import { afterEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ session: vi.fn(), user: vi.fn(), update: vi.fn(), signOut: vi.fn(), redirect: vi.fn() }));
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ auth: {
  setSession: mocks.session, getUser: mocks.user, updateUser: mocks.update, signOut: mocks.signOut,
} }) }));
vi.mock('next/navigation', () => ({ redirect: mocks.redirect }));
import { acceptAdminInvite } from './accept-admin-invite';
const form = (password = 'a-long-test-password', confirmation = password) => {
  const data = new FormData(); data.set('access', 'access'); data.set('refresh', 'refresh');
  data.set('password', password); data.set('confirmation', confirmation); return data;
};
function configure() {
  vi.stubEnv('ADMIN_USER_IDS', 'allowed'); vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.test');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'fixture');
  mocks.session.mockResolvedValue({ error: null });
}
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });
it('validates before starting a session', async () => {
  expect((await acceptAdminInvite({ error: '' }, form('short'))).error).toMatch(/matching/);
  expect(mocks.session).not.toHaveBeenCalled();
});
it('rejects a verified non-admin', async () => {
  configure(); mocks.user.mockResolvedValue({ data: { user: { id: 'other' } }, error: null });
  expect((await acceptAdminInvite({ error: '' }, form())).error).toMatch(/invalid or expired/);
  expect(mocks.update).not.toHaveBeenCalled(); expect(mocks.signOut).toHaveBeenCalled();
});
it('sets the verified allowlisted user password', async () => {
  configure(); mocks.user.mockResolvedValue({ data: { user: { id: 'allowed' } }, error: null });
  mocks.update.mockResolvedValue({ error: null });
  await acceptAdminInvite({ error: '' }, form());
  expect(mocks.update).toHaveBeenCalledWith({ password: 'a-long-test-password' });
  expect(mocks.redirect).toHaveBeenCalledWith('/en/admin/login');
});
