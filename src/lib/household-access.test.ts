// ABOUTME: Verify household identity and the shared celebration catalogue.
import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ session: vi.fn(), config: vi.fn(), from: vi.fn(), create: vi.fn() }));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined }) }));
vi.mock('@/lib/session', () => ({ getSession: mocks.session, hasHouseholdSessionConfig: () => true }));
vi.mock('@/lib/supabase/server', () => ({ hasSupabaseServiceConfig: mocks.config, createServiceClient: mocks.create }));
import { getVerifiedHousehold } from './household-access';
let versionMatches = true;
let brokenTable = '';
beforeEach(() => {
  vi.clearAllMocks(); vi.stubEnv('SITE_PASSWORD', '');
  versionMatches = true; brokenTable = '';
  mocks.config.mockReturnValue(true);
  mocks.session.mockResolvedValue({ householdId: 'h1', authVersion: 'version1' });
  mocks.create.mockResolvedValue({ from: mocks.from });
  mocks.from.mockImplementation((table: string) => {
    const data = () => {
      if (table === 'households') return versionMatches ? { id: 'h1', auth_version: 'version1', primary_contact_name: 'Example' } : null;
      if (table === 'guests') return [{ id: 'g1', first_name: 'Example', last_name: 'Guest' }];
      if (table === 'celebration_event_links') return ['roce', 'wedding', 'pool-party'].map(key => ({ celebration_key: key, event_id: key + '-id' }));
      throw Error('Unexpected table');
    };
    const result = () => ({ data: table === brokenTable ? null : data(), error: table === brokenTable ? Error('Offline') : null });
    const query = { select: () => query, eq: () => query, order: () => query, maybeSingle: async () => result(),
      then: (resolve: (value: unknown) => unknown) => Promise.resolve(result()).then(resolve) };
    return query;
  });
});
describe('verified household access', () => {
  it('rejects missing and rotated sessions before loading members', async () => {
    mocks.session.mockResolvedValue(null);
    expect(await getVerifiedHousehold()).toBeNull();
    expect(mocks.create).not.toHaveBeenCalled();
    mocks.session.mockResolvedValue({ householdId: 'h1', authVersion: 'version1' });
    versionMatches = false;
    expect(await getVerifiedHousehold()).toBeNull();
    expect(mocks.from).toHaveBeenCalledTimes(1);
  });
  it('loads all celebrations without household event grants', async () => {
    expect((await getVerifiedHousehold())?.celebrations.map(e => e.key)).toEqual(['roce', 'wedding', 'pool-party']);
    expect(mocks.from).not.toHaveBeenCalledWith('household_event_invitations');
  });
  it.each(['households', 'guests', 'celebration_event_links'])('fails closed if %s is unavailable', async table => {
    brokenTable = table;
    expect(await getVerifiedHousehold()).toBeNull();
  });
});
