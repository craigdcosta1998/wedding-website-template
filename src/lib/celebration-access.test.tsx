// ABOUTME: Invitation-only celebrations must not leak through guest HTML or detail payloads
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CelebrationDetails, CelebrationKey } from '@/types/celebrations';

const mocks = vi.hoisted(() => ({
  configured: vi.fn(),
  createServiceClient: vi.fn(),
  from: vi.fn(),
  select: vi.fn(),
  in: vi.fn(),
  household: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
  hasSupabaseServiceConfig: mocks.configured,
  createServiceClient: mocks.createServiceClient,
}));
vi.mock('next-intl/server', () => ({ setRequestLocale: vi.fn() }));
vi.mock('@/lib/household-access', () => ({ getVerifiedHousehold: mocks.household }));
vi.mock('@/i18n/routing', () => ({
  Link: ({ href, children }: { href: string; children: ReactNode }) => <a href={href}>{children}</a>,
}));

import { CELEBRATIONS, CELEBRATION_INTERLUDES } from '@/config/celebrations';
import { getCelebrationsPageData, selectInvitedCelebrations } from './celebration-access';
import EventsPage from '@/app/[locale]/events/page';
import { CelebrationsSchedule } from '@/components/editorial/celebrations-schedule';

async function page(preview?: string | string[]) {
  return renderToStaticMarkup(await EventsPage({
    params: Promise.resolve({ locale: 'en' }), searchParams: Promise.resolve({ preview }),
  }));
}

function detail(id: string): CelebrationDetails {
  return {
    id, event_date: '2027-09-14T14:00:00Z', event_end_date: null,
    description_en: 'Confirmed details', location_address: 'Confirmed address', maps_url: null,
    dresscode_en: null, directions_en: null, parking_en: null,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('NODE_ENV', 'test');
  mocks.configured.mockReturnValue(false);
  mocks.household.mockResolvedValue(null);
  mocks.createServiceClient.mockResolvedValue({ from: mocks.from });
  mocks.from.mockReturnValue({ select: mocks.select });
  mocks.select.mockReturnValue({ in: mocks.in });
  mocks.in.mockResolvedValue({ data: [], error: null });
});

afterEach(() => {
  for (const event of CELEBRATIONS) delete event.databaseEventId;
  vi.unstubAllEnvs();
});

describe('celebration invitation filtering', () => {
  it('renders only current household grants in the schedule and scopes details, then removes revoked private access', async () => {
    mocks.configured.mockReturnValue(true);
    const celebrations = CELEBRATIONS.filter(e => e.key !== 'pool-party').map(e => ({ ...e, databaseEventId: `${e.key}-id` }));
    mocks.household.mockResolvedValue({ celebrations });
    mocks.in.mockResolvedValue({ data: [detail('roce-id'), detail('pool-party-id')], error: null });
    const html = await page();
    expect(html).toContain('id="roce"');
    expect(html).toContain('>Roce</h2>');
    expect(html).not.toContain('pool-party');
    expect(html).not.toContain('Pool party');
    expect(mocks.in).toHaveBeenCalledWith('id', ['roce-id', 'wedding-id']);
    mocks.household.mockResolvedValue(null);
    mocks.in.mockClear();
    const revoked = await page();
    expect(revoked).not.toContain('id="roce"');
    expect(revoked).not.toContain('>Roce</h2>');
    expect(mocks.in).not.toHaveBeenCalled();
  });
  it('shows only the common celebrations without verified invitations', () => {
    expect(selectInvitedCelebrations([]).map(event => [event.date, event.title, event.venue])).toEqual([
      ['2027-09-14', 'The wedding', 'Villa Corsini'],
    ]);
  });

  it.each([
    { grants: ['roce'], keys: ['roce', 'wedding'] },
    { grants: ['pool-party'], keys: ['wedding', 'pool-party'] },
    { grants: ['roce', 'pool-party'], keys: ['roce', 'wedding', 'pool-party'] },
  ])('supports independent invitations for $grants without assigning any guests', ({ grants, keys }) => {
    expect(selectInvitedCelebrations(grants as CelebrationKey[]).map(event => event.key)).toEqual(keys);
  });

  it('does not treat the legacy all_events RSVP tier as a grant', () => {
    expect(selectInvitedCelebrations(['all_events'] as unknown as CelebrationKey[])).toHaveLength(1);
  });

  it('renders the revised guest copy and omits private titles, venues, and sections', async () => {
    const html = await page();
    expect(html).not.toContain('Serre Torrigiani');
    expect(html).toContain('Villa Corsini');
    expect(html).toContain('Santa Maria Novella');
    expect(html).not.toContain('Welcome Party');
    expect(html).toContain('Wedding Day');
    expect(html).toContain('>Break</h2>');
    expect(html).toContain('A day to catch your breath and enjoy Florence');
    expect(html).toContain('dateTime="2027-09-13"');
    expect(html).toContain('Specific timings to follow.');
    expect(html).toContain('We cannot wait to celebrate with you!');
    expect(html).toContain('The <span>Celebrations</span>');
    expect(html.match(/viewBox="0 0 1200 14"/g)).toHaveLength(1);
    expect(html).not.toContain('The plans so far');
    expect(html).not.toContain('The setting');
    expect(html).not.toContain('TALIA &amp; CRAIG / FLORENCE, ITALY');
    expect(html).not.toContain('DAY 02');
    expect(html).not.toContain('aria-label="Celebrations"');
    expect(html).not.toContain('TUESDAY, 14 SEPTEMBER 2027');
    expect(html).toContain('dateTime="2027-09-14"');
    for (const privateText of ['Villa Mangiacane', 'Roce</h2>', 'Pool Party', 'id="roce"', 'id="pool-party"']) {
      expect(html).not.toContain(privateText);
    }
    expect(html).not.toContain('Planning preview');
    expect(CELEBRATION_INTERLUDES).toEqual([{ date: '2027-09-13', title: 'Break', description: 'A day to catch your breath and enjoy Florence' }]);
    expect(CELEBRATIONS.map(event => event.key)).not.toContain('welcome-party');
    expect(CELEBRATIONS.map(event => event.title)).not.toContain('Break');
    expect(mocks.createServiceClient).not.toHaveBeenCalled();
  });

  it('keeps the default and planning query invitation-filtered in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    for (const preview of [undefined, 'planning', 'guest']) {
      const html = await page(preview);
      expect(html).not.toContain('Villa Mangiacane');
      expect(html).not.toContain('Planning preview');
      expect(html).not.toContain('Serre Torrigiani');
      expect(html).toContain('Wedding Day');
    }
  });

  it('defaults to all celebrations in development and provides an explicit restricted guest view', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    const allEventsHtml = await page();
    expect(allEventsHtml).toContain('Planning preview');
    expect(allEventsHtml).toContain('href="/events?preview=guest"');
    expect(allEventsHtml).toContain('>Roce</h2>');
    expect(allEventsHtml).toContain('dateTime="2027-09-12"');
    expect(allEventsHtml).toContain('dateTime="2027-09-15"');
    expect(allEventsHtml).not.toContain('SUNDAY, 12 SEPTEMBER 2027');
    expect(allEventsHtml).not.toContain('WEDNESDAY, 15 SEPTEMBER 2027');
    expect(allEventsHtml).toContain('>Pool Party</h2>');
    expect(allEventsHtml).toContain('>Break</h2>');
    expect(allEventsHtml).toContain('A day to catch your breath and enjoy Florence');
    expect(allEventsHtml).not.toContain('Welcome Party');
    expect(allEventsHtml).not.toContain('Serre Torrigiani');
    expect(allEventsHtml.match(/aria-labelledby="(?:roce|wedding|pool-party)-title"/g)).toHaveLength(3);
    expect(allEventsHtml.match(/viewBox="0 0 1200 14"/g)).toHaveLength(3);
    expect(mocks.household).not.toHaveBeenCalled();

    const guestHtml = await page('guest');
    expect(guestHtml).not.toContain('Planning preview');
    expect(guestHtml).not.toContain('Villa Mangiacane');
    expect(guestHtml).not.toContain('>Roce</h2>');
    expect(guestHtml).not.toContain('>Pool Party</h2>');
    expect(guestHtml).toContain('>Wedding Day</h2>');
    expect(guestHtml).toContain('>Break</h2>');
    expect(mocks.household).not.toHaveBeenCalled();

    expect(await page('planning')).toContain('>Pool Party</h2>');
  });

  it('does not let production preview parameters bypass verified household grants', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const celebrations = CELEBRATIONS.filter(event => event.key !== 'pool-party').map(event => ({ ...event, databaseEventId: `${event.key}-id` }));
    mocks.household.mockResolvedValue({ celebrations });

    for (const preview of [undefined, 'planning', 'guest']) {
      const html = await page(preview);
      expect(html).toContain('>Roce</h2>');
      expect(html).not.toContain('>Pool Party</h2>');
      expect(html).not.toContain('Planning preview');
    }
  });

  it('does not accept duplicate or different preview parameters as an access grant', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    expect(await page(['planning', 'planning'])).not.toContain('Villa Mangiacane');
    expect(await page('all_events')).not.toContain('Villa Mangiacane');
  });

  it('works without database access until existing event records are deliberately linked', async () => {
    mocks.configured.mockReturnValue(true);
    const result = await getCelebrationsPageData(false);
    expect(result.celebrations).toHaveLength(1);
    expect(result.details).toEqual([]);
    expect(mocks.createServiceClient).not.toHaveBeenCalled();
  });

  it('requests details only for permitted records and removes unexpected records from the payload', async () => {
    mocks.configured.mockReturnValue(true);
    CELEBRATIONS.find(event => event.key === 'roce')!.databaseEventId = 'private-record';
    CELEBRATIONS.find(event => event.key === 'wedding')!.databaseEventId = 'wedding-record';
    mocks.in.mockResolvedValue({ data: [detail('private-record'), detail('wedding-record')], error: null });
    const result = await getCelebrationsPageData(false);
    expect(mocks.in).toHaveBeenCalledWith('id', ['wedding-record']);
    expect(result.details.map(record => record.id)).toEqual(['wedding-record']);
  });

  it('keeps private sections absent if the detail source fails', async () => {
    mocks.configured.mockReturnValue(true);
    CELEBRATIONS.find(event => event.key === 'wedding')!.databaseEventId = 'wedding-record';
    mocks.in.mockRejectedValue(new Error('Unavailable'));
    const html = await page();
    expect(html).toContain('Villa Corsini');
    expect(html).not.toContain('Villa Mangiacane');
    expect(html).not.toContain('Event details');
  });

  it('renders only confirmed linked details and rejects executable map URLs', () => {
    const wedding = { ...CELEBRATIONS.find(event => event.key === 'wedding')!, databaseEventId: 'wedding-record' };
    const record = { ...detail('wedding-record'), maps_url: 'javascript:alert(1)' };
    const unsafeHtml = renderToStaticMarkup(<CelebrationsSchedule celebrations={[wedding]} details={[record]} />);
    expect(unsafeHtml).toContain('Confirmed address');
    expect(unsafeHtml).toContain('16:00');
    expect(unsafeHtml).not.toContain('javascript:');
    expect(unsafeHtml).not.toContain('View map');
    record.maps_url = 'https://example.com/map';
    const safeHtml = renderToStaticMarkup(<CelebrationsSchedule celebrations={[wedding]} details={[record]} />);
    expect(safeHtml).toContain('href="https://example.com/map"');
  });

  it('shows the wedding church before the villa with accessible place-name map links', () => {
    const wedding = CELEBRATIONS.find(event => event.key === 'wedding')!;
    const html = renderToStaticMarkup(<CelebrationsSchedule celebrations={[wedding]} details={[]} />);

    expect(html.indexOf('Santa Maria Novella')).toBeLessThan(html.indexOf('Villa Corsini'));
    expect(html.indexOf('>Wedding Day</h2>')).toBeLessThan(html.indexOf('Ceremony'));
    expect(html.indexOf('Ceremony')).toBeLessThan(html.indexOf('Santa Maria Novella'));
    expect(html.indexOf('Reception')).toBeLessThan(html.indexOf('Villa Corsini'));
    expect(html).toContain('role="img" aria-label="Ceremony and reception photographs to follow"');
    expect(html).toContain('aria-label="Open Santa Maria Novella in Google Maps"');
    expect(html).toContain('aria-label="Open Villa Corsini in Google Maps"');
    expect(html).toContain('href="https://www.google.com/maps/search/?api=1&amp;query=Santa+Maria+Novella"');
    expect(html).toContain('href="https://www.google.com/maps/search/?api=1&amp;query=Villa+Corsini"');
    expect(html).toContain('target="_blank" rel="noopener noreferrer"');
  });

  it('gives the Break interlude the shared event title style and a Florence photo placeholder', () => {
    const wedding = CELEBRATIONS.find(event => event.key === 'wedding')!;
    const html = renderToStaticMarkup(<CelebrationsSchedule celebrations={[wedding]} details={[]} interludes={CELEBRATION_INTERLUDES} />);
    const breakHeading = html.match(/<h2 id="interlude-2027-09-13-title" class="([^"]+)"/);
    const weddingHeading = html.match(/<h2 id="wedding-title" class="([^"]+)"/);

    expect(breakHeading?.[1]).toBe(weddingHeading?.[1]);
    expect(html).toContain('role="img" aria-label="Florence city photograph to follow"');
    expect(html.indexOf('>Break</h2>')).toBeLessThan(html.indexOf('Florence city photograph to follow'));
  });
});
