// ABOUTME: Shared schedules must not expose private database details to anonymous visitors.
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CelebrationDetails } from '@/types/celebrations';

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
import { getCelebrationsPageData } from './celebration-access';
import EventsPage from '@/app/[locale]/events/page';
import { CelebrationsSchedule } from '@/components/editorial/celebrations-schedule';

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

describe('shared celebration schedule', () => {
  it('shows all approved celebrations without a household in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    for (const preview of [undefined, 'planning', 'guest']) {
      const html = await page(preview);
      for (const key of ['roce', 'wedding', 'pool-party']) expect(html).toContain(`id="${key}"`);
      expect(html).toContain('>Break</h2>');
      expect(html).not.toContain('Planning preview');
      expect(html).not.toContain('/api/local-photo/');
    }
    expect(mocks.createServiceClient).not.toHaveBeenCalled();
  });
  it('loads database details only for a verified household', async () => {
    mocks.configured.mockReturnValue(true);
    mocks.household.mockResolvedValue({ celebrations: CELEBRATIONS.map(e => ({ ...e, databaseEventId: e.key + '-id' })) });
    mocks.in.mockResolvedValue({ data: [detail('roce-id')], error: null });
    expect(await page()).toContain('Confirmed details for roce-id');
    expect(mocks.in).toHaveBeenCalledWith('id', ['roce-id', 'wedding-id', 'pool-party-id']);
  });
  it('keeps local planning imagery and details out of production', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    const html = await page('planning');
    expect(html).toContain('Planning preview');
    expect(html).toContain('/api/local-photo/');
    expect(html.match(/aria-labelledby="(?:roce|wedding|pool-party)-title"/g)).toHaveLength(3);
    expect(mocks.household).not.toHaveBeenCalled();
    vi.stubEnv('NODE_ENV', 'production');
    expect(await page('planning')).not.toContain('/api/local-photo/');
  });
  it('renders supplied schedule details and the display-only break', async () => {
    const html = await page();
    expect(html).toContain('Catholic ceremony from 3 to 4 PM');
    expect(html).toContain('Cocktail hour from 6 to 7 PM');
    expect(html).toContain('>Break</h2>');
    expect(html).toContain('Villa Mangiacane');
    expect(html).not.toContain('Welcome Party');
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

  it('shows the schedule without querying private details for anonymous visitors', async () => {
    mocks.configured.mockReturnValue(true);
    const result = await getCelebrationsPageData(false);
    expect(result.celebrations).toHaveLength(3);
    expect(result.details).toEqual([]);
    expect(mocks.createServiceClient).not.toHaveBeenCalled();
  });

  it('requests only verified household records and removes unexpected records', async () => {
    mocks.configured.mockReturnValue(true);
    mocks.household.mockResolvedValue({ celebrations: [{ ...CELEBRATIONS[1], databaseEventId: 'wedding-record' }] });
    mocks.in.mockResolvedValue({ data: [detail('private-record'), detail('wedding-record')], error: null });
    const result = await getCelebrationsPageData(false);
    expect(mocks.in).toHaveBeenCalledWith('id', ['wedding-record']);
    expect(result.details.map(record => record.id)).toEqual(['wedding-record']);
  });

  it('keeps the shared schedule available if the detail source fails', async () => {
    mocks.configured.mockReturnValue(true);
    mocks.household.mockResolvedValue({ celebrations: CELEBRATIONS.map(event => ({ ...event, databaseEventId: `${event.key}-record` })) });
    mocks.in.mockRejectedValue(new Error('Unavailable'));
    const html = await page();
    expect(html).toContain('Villa Corsini');
    expect(html).toContain('Villa Mangiacane');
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
