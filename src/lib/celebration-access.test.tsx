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
import celebrationStyles from '@/components/editorial/celebrations.module.css';

async function page(preview?: string | string[]) {
  return renderToStaticMarkup(await EventsPage({
    params: Promise.resolve({ locale: 'en' }), searchParams: Promise.resolve({ preview }),
  }));
}

function detail(id: string, overrides: Partial<CelebrationDetails> = {}): CelebrationDetails {
  return {
    id, event_date: '2027-09-14T14:00:00Z', event_end_date: null,
    description_en: `Confirmed details for ${id}`,
    location_name: id.includes('roce') || id.includes('pool') ? 'Villa Mangiacane' : 'Villa Corsini',
    location_address: 'Confirmed address', maps_url: null,
    dresscode_en: null, directions_en: null, parking_en: null,
    ...overrides,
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
    expect(html).toContain('Confirmed details for roce-id');
    expect(html).not.toContain('Confirmed details for pool-party-id');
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
    expect(html).not.toContain('Specific timings to follow.');
    expect(html).toContain('Click to start celebrating early');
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
    expect(CELEBRATION_INTERLUDES).toEqual([{
      date: '2027-09-13', title: 'Break', description: 'A day to catch your breath and enjoy Florence',
      localPhotoPreviewId: 'celebration-break-florence',
    }]);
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
      expect(html).not.toContain('/api/local-photo/');
      expect(html).toContain('Wedding Day');
    }
  });

  it('defaults to all celebrations in development and provides an explicit restricted guest view', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    const allEventsHtml = await page();
    expect(allEventsHtml).toContain('Planning preview');
    expect(allEventsHtml).toContain('href="/events?preview=guest"');
    expect(allEventsHtml).toContain('>Roce</h2>');
    expect(allEventsHtml).toContain('src="/api/local-photo/celebration-villa-mangiacane"');
    expect(allEventsHtml).toContain('src="/api/local-photo/celebration-wedding-villa"');
    expect(allEventsHtml).toContain('src="/api/local-photo/celebration-break-florence"');
    expect(allEventsHtml).not.toContain('Florence city photograph to follow');
    expect(allEventsHtml).not.toContain('Ceremony and reception photographs to follow');
    const pageDocument = new DOMParser().parseFromString(allEventsHtml, 'text/html');
    expect(pageDocument.querySelector('#roce img')?.classList.contains(celebrationStyles.eventBackdropImageRoce!)).toBe(true);
    expect(pageDocument.querySelector('#wedding img')?.classList.contains(celebrationStyles.eventBackdropImageWedding!)).toBe(true);
    expect(pageDocument.querySelector('#pool-party img')?.classList.contains(celebrationStyles.eventBackdropImagePoolParty!)).toBe(true);
    expect(pageDocument.querySelector('section[aria-labelledby="interlude-2027-09-13-title"] img')?.classList.contains(celebrationStyles.eventBackdropImageBreak!)).toBe(true);
    expect(pageDocument.querySelectorAll(`.${celebrationStyles.eventFeatureWithBackdrop}`)).toHaveLength(4);
    const roceSection = pageDocument.querySelector('#roce');
    const roceFeature = Array.from(roceSection?.querySelectorAll('div') ?? []).find(element => element.className.includes('eventFeature'));
    const roceDetails = roceSection?.querySelector('details');
    expect(roceFeature?.querySelector('img')?.getAttribute('alt')).toBe('');
    expect(roceDetails?.previousElementSibling).toBe(roceFeature);
    expect(allEventsHtml).toContain('dateTime="2027-09-12"');
    expect(allEventsHtml).toContain('dateTime="2027-09-15"');
    expect(allEventsHtml).not.toContain('SUNDAY, 12 SEPTEMBER 2027');
    expect(allEventsHtml).not.toContain('WEDNESDAY, 15 SEPTEMBER 2027');
    expect(allEventsHtml).toContain('>Pool Party</h2>');
    expect(allEventsHtml).toContain('src="/api/local-photo/celebration-pool-party"');
    expect(allEventsHtml).toContain('>Break</h2>');
    expect(allEventsHtml).toContain('A day to catch your breath and enjoy Florence');
    expect(allEventsHtml).not.toContain('Welcome Party');
    expect(allEventsHtml).not.toContain('Serre Torrigiani');
    expect(allEventsHtml.match(/aria-labelledby="(?:roce|wedding|pool-party)-title"/g)).toHaveLength(3);
    expect(allEventsHtml.match(/viewBox="0 0 1200 14"/g)).toHaveLength(3);
    expect(mocks.household).not.toHaveBeenCalled();

    const guestHtml = await page('guest');
    expect(guestHtml).not.toContain('/api/local-photo/');
    expect(guestHtml).not.toContain(celebrationStyles.eventFeatureWithBackdrop);
    expect(guestHtml).not.toContain('Planning preview');
    expect(guestHtml).not.toContain('Villa Mangiacane');
    expect(guestHtml).not.toContain('>Roce</h2>');
    expect(guestHtml).not.toContain('>Pool Party</h2>');
    expect(guestHtml).toContain('>Wedding Day</h2>');
    expect(guestHtml).toContain('>Break</h2>');
    expect(guestHtml).toContain('Florence city photograph to follow');
    expect(guestHtml).toContain('Ceremony and reception photographs to follow');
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

  it('renders the supplied event details in the planning preview without placeholder copy', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    const planningHtml = await page();
    expect(planningHtml.match(/View Details/g)).toHaveLength(3);
    expect(planningHtml).not.toContain('Example only');
    expect(planningHtml).toContain('Catholic tradition, Indian roots, Dubai upbringing, but set in Florence!');
    expect(planningHtml).toContain('Catholic ceremony from 3 to 4 PM');
    expect(planningHtml).toContain('Cocktail hour from 6 to 7 PM');
    expect(planningHtml).toContain('Reception from 8 PM to very, <strong>very</strong> late');
    expect(planningHtml).not.toContain('Wedding Mass');
    expect(planningHtml).not.toContain('Wedding Reception');
    expect(planningHtml).toContain('aria-label="Wedding schedule"');
    expect(planningHtml).toContain('aria-disabled="true">View lookbook');
    expect(planningHtml).toContain('1:00 PM – 5:00 PM');
    expect(planningHtml).toContain('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    expect(planningHtml.match(/<span class="_[^"]*venueName_[^"]*">Villa Mangiacane<\/span>/g)).toHaveLength(2);
    expect(planningHtml).not.toContain('Break details');

    const guestHtml = await page('guest');
    expect(guestHtml).toContain('Catholic ceremony from 3 to 4 PM');
    expect(guestHtml).not.toContain('Roce');
    expect(guestHtml).not.toContain('Pool Party');
    expect(guestHtml).not.toContain('Example only');

    vi.stubEnv('NODE_ENV', 'production');
    const productionHtml = await page('planning');
    expect(productionHtml).toContain('Catholic ceremony from 3 to 4 PM');
    expect(productionHtml).not.toContain('Example only');
  });

  it('shows example copy when a linked record has no meaningful venue details', () => {
    const roce = {
      ...CELEBRATIONS.find(event => event.key === 'roce')!, databaseEventId: 'roce-record',
      displayVenues: [{ name: 'Villa Mangiacane', kind: 'villa' as const }],
    };
    const html = renderToStaticMarkup(<CelebrationsSchedule celebrations={[roce]} details={[
      detail('roce-record', {
        description_en: null, event_date: '2027-09-12T00:00:00Z', location_address: '',
        maps_url: null, dresscode_en: null, directions_en: null, parking_en: null,
      }),
    ]} showExampleDetails />);
    expect(html).toContain('Example only');
    expect(html).toContain('<details');
  });

  it('does not mix examples into a wedding with one confirmed venue description', () => {
    const baseWedding = CELEBRATIONS.find(event => event.key === 'wedding')!;
    const wedding = {
      ...baseWedding, databaseEventId: 'wedding-record',
      displayVenues: baseWedding.displayVenues?.map(venue => ({ name: venue.name, kind: venue.kind, label: venue.label })),
    };
    const ceremony = wedding.displayVenues?.[0];
    if (!ceremony) throw new Error('Expected ceremony venue');
    const withCeremonyDetails = {
      ...wedding,
      displayVenues: [{ ...ceremony, details: { description: 'Confirmed ceremony description.' } }, ...wedding.displayVenues!.slice(1)],
    };
    const html = renderToStaticMarkup(<CelebrationsSchedule celebrations={[withCeremonyDetails]} details={[]} showExampleDetails />);
    expect(html).toContain('Confirmed ceremony description.');
    expect(html).not.toContain('Example only');
    expect(html).not.toContain('Wedding reception');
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

  it('omits the disclosure when no meaningful confirmed detail exists', () => {
    const baseWedding = CELEBRATIONS.find(event => event.key === 'wedding')!;
    const wedding = {
      ...baseWedding, databaseEventId: 'wedding-record',
      displayVenues: baseWedding.displayVenues?.map(venue => ({ name: venue.name, kind: venue.kind, label: venue.label })),
    };
    const html = renderToStaticMarkup(<CelebrationsSchedule celebrations={[wedding]} details={[
      detail('wedding-record', {
        event_date: '2027-09-14T00:00:00Z', description_en: 'To be confirmed',
        location_address: '', maps_url: 'javascript:alert(1)', dresscode_en: 'TBD', directions_en: null, parking_en: null,
      }),
    ]} />);
    expect(html).not.toContain('<details');
    expect(html).not.toContain('Event details');
    expect(html).not.toContain('Confirmed address');
    expect(html).not.toContain('javascript:');
  });

  it('does not present a midnight timestamp in Florence as an event time', () => {
    const wedding = { ...CELEBRATIONS.find(event => event.key === 'wedding')!, databaseEventId: 'wedding-record' };
    const html = renderToStaticMarkup(<CelebrationsSchedule celebrations={[wedding]} details={[
      detail('wedding-record', { event_date: '2027-09-14T00:00:00+02:00' }),
    ]} />);
    expect(html).toContain('View Details');
    expect(html).not.toContain('00:00');
  });

  it('renders meaningful linked details without repeating the venue map', () => {
    const wedding = { ...CELEBRATIONS.find(event => event.key === 'wedding')!, databaseEventId: 'wedding-record' };
    const record = detail('wedding-record', { maps_url: 'javascript:alert(1)' });
    const unsafeHtml = renderToStaticMarkup(<CelebrationsSchedule celebrations={[wedding]} details={[record]} />);
    expect(unsafeHtml).toContain('View Details');
    expect(unsafeHtml).toContain('Hide Details');
    expect(unsafeHtml).toContain('Confirmed details for wedding-record');
    expect(unsafeHtml).toContain('Confirmed address');
    expect(unsafeHtml).toContain('16:00');
    expect(unsafeHtml).toContain('Cocktail hour from 6 to 7 PM');
    expect(unsafeHtml).not.toContain('Catholic wedding ceremony');
    expect(unsafeHtml).not.toContain('javascript:');

    record.maps_url = 'https://example.com/map';
    const safeHtml = renderToStaticMarkup(<CelebrationsSchedule celebrations={[wedding]} details={[record]} />);
    expect(safeHtml).not.toContain('href="https://example.com/map"');
  });

  it('renders only secure explicitly configured lookbook URLs', () => {
    const roce = CELEBRATIONS.find(event => event.key === 'roce')!;
    const unsafe = {
      ...roce,
      displayVenues: [{ name: roce.venue, kind: 'villa' as const, details: {
        description: 'Confirmed event description', lookbookUrl: 'javascript:alert(1)',
      } }],
    };
    const unsafeHtml = renderToStaticMarkup(<CelebrationsSchedule celebrations={[unsafe]} details={[]} />);
    expect(unsafeHtml).toContain('Confirmed event description');
    expect(unsafeHtml).not.toContain('javascript:');
    expect(unsafeHtml).not.toContain('View lookbook');

    const safe = {
      ...unsafe,
      displayVenues: [{ name: roce.venue, kind: 'villa' as const, details: {
        description: 'Confirmed event description', lookbookUrl: 'https://example.com/lookbook',
      } }],
    };
    const safeHtml = renderToStaticMarkup(<CelebrationsSchedule celebrations={[safe]} details={[]} />);
    expect(safeHtml).toContain('href="https://example.com/lookbook"');
    expect(safeHtml).toContain('View lookbook');
  });

  it('renders Wedding Day schedule as one vertical list and retains legacy church venue matching', () => {
    const wedding = {
      ...CELEBRATIONS.find(event => event.key === 'wedding')!,
      databaseEventId: 'wedding-record',
      displayVenues: [
        { name: 'Basilica di Santa Maria Novella', matchName: 'Santa Maria Novella', kind: 'church' as const, label: 'Ceremony', details: {
          description: 'Confirmed ceremony information', scheduleLines: [{ segments: [{ text: 'Catholic ceremony from 3 to 4 PM' }] }],
        } },
        { name: 'Villa Corsini', kind: 'villa' as const, label: 'Reception', details: {
          scheduleLines: [{ segments: [{ text: 'Cocktail hour from 6 to 7 PM' }] }, { segments: [{ text: 'Reception from 8 PM' }] }],
        } },
      ],
    };
    const html = renderToStaticMarkup(<CelebrationsSchedule celebrations={[wedding]} details={[detail('wedding-record')]} />);
    expect(html).toContain('aria-label="Wedding schedule"');
    expect(html).not.toContain('Wedding Mass');
    expect(html).not.toContain('Wedding Reception');
    expect(html).toContain('Confirmed ceremony information');
    expect(html).toContain('Confirmed details for wedding-record');
    expect(html.indexOf('Catholic ceremony from 3 to 4 PM')).toBeLessThan(html.indexOf('Cocktail hour from 6 to 7 PM'));
    expect(html.indexOf('Cocktail hour from 6 to 7 PM')).toBeLessThan(html.indexOf('Reception from 8 PM'));

    const unmatched = renderToStaticMarkup(<CelebrationsSchedule celebrations={[wedding]} details={[
      detail('wedding-record', { location_name: 'Unmatched venue' }),
    ]} />);
    expect(unmatched).toContain('Catholic ceremony from 3 to 4 PM');
    expect(unmatched).not.toContain('Wedding reception');
    expect(unmatched).not.toContain('Confirmed details for wedding-record');
  });

  it('shows the wedding church before the villa with accessible place-name map links', () => {
    const wedding = CELEBRATIONS.find(event => event.key === 'wedding')!;
    const html = renderToStaticMarkup(<CelebrationsSchedule celebrations={[wedding]} details={[]} />);

    expect(html.indexOf('Santa Maria Novella')).toBeLessThan(html.indexOf('Villa Corsini'));
    expect(html.indexOf('>Wedding Day</h2>')).toBeLessThan(html.indexOf('Ceremony'));
    expect(html.indexOf('Ceremony')).toBeLessThan(html.indexOf('Santa Maria Novella'));
    expect(html.indexOf('Reception')).toBeLessThan(html.indexOf('Villa Corsini'));
    expect(html).toContain('role="img" aria-label="Ceremony and reception photographs to follow"');
    expect(html).toContain('aria-label="Open Basilica di Santa Maria Novella in Google Maps"');
    expect(html).toContain('aria-label="Open Villa Corsini in Google Maps"');
    expect(html).toContain('href="https://www.google.com/maps/search/?api=1&amp;query=Basilica+di+Santa+Maria+Novella"');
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
