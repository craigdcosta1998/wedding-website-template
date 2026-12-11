// ABOUTME: Only permitted celebrations are rendered; pending logistics stay explicitly pending
import { ChevronDown, MapPin } from 'lucide-react';
import Image from 'next/image';
import { Fragment } from 'react';
import type { Celebration, CelebrationDetails, CelebrationInterlude, CelebrationKey, CelebrationScheduleLine, CelebrationVenue, CelebrationVenueDetails } from '@/types/celebrations';
import { EditorialPhoto } from './editorial-photo';
import { PoolPartySurprise } from './pool-party-surprise';
import styles from './celebrations.module.css';

function venueMapUrl(name: string) {
  const query = new URLSearchParams({ api: '1', query: name });
  return `https://www.google.com/maps/search/?${query.toString()}`;
}

function safeWebUrl(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : null;
  } catch { return null; }
}

function confirmedText(value: string | null | undefined) {
  const text = value?.trim();
  if (!text || /\b(?:tbd|to be determined|to be confirmed|to follow|pending|not yet confirmed)\b/i.test(text)) return null;
  return text;
}

function displayTime(value: string | null | undefined) {
  const text = confirmedText(value);
  if (!text || /^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const dateTime = text.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}:\d{2})?$/i);
  if (!dateTime) return text;
  if (dateTime[2] === '00' && dateTime[3] === '00' && (!dateTime[4] || dateTime[4] === 'Z' || dateTime[4] === '+00:00' || dateTime[4] === '-00:00')) return null;
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return null;
  const localTime = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Rome',
  }).formatToParts(date);
  const localHour = Number(localTime.find(part => part.type === 'hour')?.value);
  const localMinute = Number(localTime.find(part => part.type === 'minute')?.value);
  if (localHour === 0 && localMinute === 0) return null;
  return new Intl.DateTimeFormat('en-GB', {
    hour: 'numeric', minute: '2-digit', timeZone: 'Europe/Rome',
  }).format(date);
}

function sameVenue(left: string, right: string) {
  return left.trim().toLocaleLowerCase('en') === right.trim().toLocaleLowerCase('en');
}

interface VenueDetailContent {
  description: string | null;
  scheduleLines: readonly CelebrationScheduleLine[];
  arrivalTime: string | null;
  startTime: string | null;
  endTime: string | null;
  departureTime: string | null;
  address: string | null;
  dressCode: string | null;
  directions: string | null;
  parking: string | null;
  transport: string | null;
  lookbookUrl: string | null;
  lookbookPending: boolean;
}

function venueDetailContent(venueDetails: CelebrationVenueDetails | undefined, record: CelebrationDetails | undefined): VenueDetailContent {
  return {
    description: confirmedText(record?.description_en) ?? confirmedText(venueDetails?.description),
    scheduleLines: venueDetails?.scheduleLines ?? [],
    arrivalTime: displayTime(venueDetails?.arrivalTime),
    startTime: displayTime(record?.event_date) ?? displayTime(venueDetails?.startTime),
    endTime: displayTime(record?.event_end_date) ?? displayTime(venueDetails?.endTime),
    departureTime: displayTime(venueDetails?.departureTime),
    address: confirmedText(record?.location_address) ?? confirmedText(venueDetails?.address),
    dressCode: confirmedText(record?.dresscode_en) ?? confirmedText(venueDetails?.dressCode),
    directions: confirmedText(record?.directions_en) ?? confirmedText(venueDetails?.directions),
    parking: confirmedText(record?.parking_en) ?? confirmedText(venueDetails?.parking),
    transport: confirmedText(venueDetails?.transport),
    lookbookUrl: safeWebUrl(venueDetails?.lookbookUrl),
    lookbookPending: !safeWebUrl(venueDetails?.lookbookUrl) && venueDetails?.lookbookPending === true,
  };
}

function hasVenueDetails(details: VenueDetailContent) {
  return Boolean(details.description || details.scheduleLines.length > 0 || details.arrivalTime || details.startTime || details.endTime || details.departureTime ||
    details.address || details.dressCode || details.directions || details.parking || details.transport || details.lookbookUrl || details.lookbookPending);
}

function detailHeading(venue: CelebrationVenue) {
  return venue.detailsTitle ?? '';
}

function LookbookControl({ url, pending }: { url: string | null; pending: boolean }) {
  if (url) return <a href={url} target="_blank" rel="noopener noreferrer" className={styles.lookbookLink}>
    View lookbook <span aria-hidden="true">↗</span>
  </a>;
  if (pending) return <span className={`${styles.lookbookLink} ${styles.lookbookPending}`} aria-disabled="true">
    View lookbook <span aria-hidden="true">↗</span>
  </span>;
  return null;
}

const exampleDescription = 'Example only — placeholder copy for layout review. Not final event information.';
const backdropPositionByEvent: Record<CelebrationKey, string> = {
  roce: styles.eventBackdropImageRoce!,
  wedding: styles.eventBackdropImageWedding!,
  'pool-party': styles.eventBackdropImagePoolParty!,
};

function VenueDetails({ event, venue, content, index }: {
  event: Celebration;
  venue: CelebrationVenue;
  content: VenueDetailContent;
  index: number;
}) {
  const timeRange = content.startTime && content.endTime ? `${content.startTime} – ${content.endTime}` : null;
  const rows = [
    ['Arrival', content.arrivalTime],
    ['Time', timeRange],
    ['Starts', timeRange ? null : content.startTime],
    ['Ends', timeRange ? null : content.endTime],
    ['Departure', content.departureTime],
    ['Dress code', content.dressCode],
    ['Address', content.address],
    ['Getting there', content.directions],
    ['Parking', content.parking],
    ['Transport', content.transport],
  ].filter((row): row is [string, string] => Boolean(row[1]));
  const title = detailHeading(venue);

  return (
    <section className={styles.detailSection} aria-label={title || `${event.displayTitle ?? event.title} details`}>
      {title && <h3 id={`${event.key}-detail-${index}-title`} className={styles.detailTitle}>{title}</h3>}
      {event.key === 'pool-party' && content.description && content.lookbookUrl
        ? <PoolPartySurprise description={content.description} time={timeRange} lookbookUrl={content.lookbookUrl} />
        : <>
          {content.description && <p className={styles.detailDescription}>{content.description}</p>}
          {rows.length > 0 && <dl className={styles.detailList}>
            {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>}
          <LookbookControl url={content.lookbookUrl} pending={content.lookbookPending} />
        </>}
    </section>
  );
}

export function CelebrationsSchedule({ celebrations, details, interludes = [], showExampleDetails = false, showLocalPhotos = false }: {
  celebrations: readonly Celebration[];
  details: readonly CelebrationDetails[];
  interludes?: readonly CelebrationInterlude[];
  showExampleDetails?: boolean;
  showLocalPhotos?: boolean;
}) {
  const entries = [
    ...celebrations.map(event => ({ kind: 'celebration' as const, date: event.date, event })),
    ...interludes.map(interlude => ({ kind: 'interlude' as const, date: interlude.date, interlude })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div className={styles.schedule}>
      {entries.map((entry, index) => {
        if (entry.kind === 'interlude') {
          const localPhotoSrc = showLocalPhotos && entry.interlude.localPhotoPreviewId
            ? `/api/local-photo/${entry.interlude.localPhotoPreviewId}`
            : null;
          return <Fragment key={`interlude-${entry.interlude.date}`}>
            <section className={`${styles.event} ${styles.interlude}`} aria-labelledby={`interlude-${entry.interlude.date}-title`}>
              <div className={`${styles.eventFeature} ${localPhotoSrc ? styles.eventFeatureWithBackdrop : ''}`}>
              {localPhotoSrc && <div className={styles.eventBackdrop} aria-hidden="true">
                <Image src={localPhotoSrc} alt="" fill unoptimized
                  sizes="(max-width: 900px) 92vw, 94vw"
                  className={`${styles.eventBackdropImage} ${entry.interlude.localPhotoPreviewId === 'celebration-break-florence' ? styles.eventBackdropImageBreak : ''}`} />
              </div>}
              <div className={`${styles.eventGrid} ${localPhotoSrc ? styles.eventGridBackdrop : ''}`}>
                <div className={styles.dateRail}>
                  <time dateTime={entry.date}>
                    <span className={styles.dateNumber}>{entry.date.slice(-2)}</span>
                    <span className={styles.month}>September</span>
                    <span className="sr-only">2027</span>
                  </time>
                </div>
                <div className={styles.eventBody}>
                  <h2 id={`interlude-${entry.interlude.date}-title`} className={styles.eventTitle}>{entry.interlude.title}</h2>
                  <p className={styles.interludeDescription}>{entry.interlude.description}</p>
                </div>
                {!localPhotoSrc && <EditorialPhoto
                  photo={null}
                  aspect="landscape"
                  tone="paper"
                  index={entry.date.slice(-2)}
                  placeholderLabel="Florence city photograph to follow"
                  className={styles.eventPhoto}
                  sizes="(max-width: 900px) 90vw, (max-width: 1200px) 32vw, 380px"
                />}
              </div>
              </div>
            </section>
            {index < entries.length - 1 && <div className={styles.divider} aria-hidden="true">
              <svg viewBox="0 0 1200 14" preserveAspectRatio="none" focusable="false"><path d="M0 7 C60 7 60 2 120 2 S180 12 240 12 S300 2 360 2 S420 12 480 12 S540 2 600 2 S660 12 720 12 S780 2 840 2 S900 12 960 12 S1020 2 1080 2 S1140 12 1200 12" fill="none" stroke="currentColor" strokeWidth="1" /></svg>
            </div>}
          </Fragment>;
        }
        const event = entry.event;
        const venues: readonly CelebrationVenue[] = event.displayVenues ?? [
          { name: event.venue, kind: event.venueKind ?? 'villa' },
        ];
        const record = details.find(item => item.id === event.databaseEventId);
        const actualVenueDetails = venues.map(venue => {
          const venueRecord = record && sameVenue(record.location_name, venue.matchName ?? venue.name) ? record : undefined;
          const content = venueDetailContent(venue.details, venueRecord);
          return { venue, content };
        }).filter(item => hasVenueDetails(item.content));
        const venueDetails = actualVenueDetails.length > 0 || !showExampleDetails
          ? actualVenueDetails
          : venues.map(venue => ({
            venue,
            content: venueDetailContent({ description: exampleDescription }, undefined),
          }));
        const weddingSchedule = event.key === 'wedding'
          ? venueDetails.flatMap(({ content }) => content.scheduleLines)
          : [];
        const weddingLookbook = event.key === 'wedding'
          ? venueDetails.find(({ content }) => content.lookbookUrl || content.lookbookPending)?.content
          : undefined;
        const weddingSupplementalDetails = event.key === 'wedding'
          ? venueDetails.filter(({ content }) => content.description || content.arrivalTime || content.startTime || content.endTime || content.departureTime ||
            content.address || content.dressCode || content.directions || content.parking || content.transport || content.lookbookUrl)
          : [];
        const localPhoto = showLocalPhotos && event.localPhotoPreviewId ? {
          src: `/api/local-photo/${event.localPhotoPreviewId}`,
          alt: '',
        } : null;
        return (
          <Fragment key={event.key}>
          <section id={event.key} aria-labelledby={`${event.key}-title`} className={styles.event}>
            <div className={`${styles.eventFeature} ${localPhoto ? styles.eventFeatureWithBackdrop : ''}`}>
            {localPhoto && <div className={styles.eventBackdrop} aria-hidden="true">
              <Image src={localPhoto.src} alt={localPhoto.alt} fill unoptimized
                sizes="(max-width: 900px) 92vw, 94vw" className={`${styles.eventBackdropImage} ${backdropPositionByEvent[event.key]}`} />
            </div>}
            <div className={`${styles.eventGrid} ${localPhoto ? styles.eventGridBackdrop : ''}`}>
              <div className={styles.dateRail}>
                <time dateTime={event.date}>
                  <span className={styles.dateNumber}>{event.date.slice(-2)}</span>
                  <span className={styles.month}>September</span>
                  <span className="sr-only">2027</span>
                </time>
              </div>
              <div className={styles.eventBody}>
                <h2 id={`${event.key}-title`} className={styles.eventTitle}>{event.displayTitle ?? event.title}</h2>
                <div className={styles.venues}>
                  {venues.map(venue => <div className={styles.venue} key={`${event.key}-${venue.name}`}>
                    {venue.label && <p className={styles.venueLabel}>{venue.label}</p>}
                    <a href={venueMapUrl(venue.name)} target="_blank" rel="noopener noreferrer" className={styles.venueMapLink}
                      aria-label={`Open ${venue.name} in Google Maps`} title={`Open ${venue.name} in Google Maps`}>
                      <MapPin size={18} strokeWidth={1.4} aria-hidden="true" focusable="false" />
                      <span className={styles.venueName}>{venue.name}</span>
                    </a>
                  </div>)}
                </div>
              </div>
              {!localPhoto && <EditorialPhoto
                photo={null}
                aspect="landscape"
                tone={event.key === 'pool-party' ? 'clay' : 'olive'}
                index={event.date.slice(-2)}
                placeholderLabel={event.key === 'roce' ? 'Villa Mangiacane photograph to follow' : event.key === 'pool-party' ? 'Pool Party photograph to follow' : 'Ceremony and reception photographs to follow'}
                className={styles.eventPhoto}
                sizes="(max-width: 900px) 90vw, (max-width: 1200px) 32vw, 380px"
              />}
            </div>
            </div>
            {venueDetails.length > 0 && <details className={styles.eventDetails}>
              <summary>
                <span className={styles.showDetails}>View Details</span>
                <span className={styles.hideDetails}>Hide Details</span>
                <ChevronDown size={17} strokeWidth={1.4} aria-hidden="true" focusable="false" />
              </summary>
              <div className={styles.detailBody}>
                {event.key === 'wedding' && weddingSchedule.length > 0 && <section className={styles.detailSection} aria-label="Wedding schedule">
                  <ol className={styles.scheduleLines}>
                    {weddingSchedule.map((line, lineIndex) => <li key={lineIndex}>{line.segments.map((segment, segmentIndex) => segment.emphasis === 'strong'
                      ? <strong key={segmentIndex}>{segment.text}</strong>
                      : <Fragment key={segmentIndex}>{segment.text}</Fragment>)}</li>)}
                  </ol>
                  <LookbookControl url={weddingLookbook?.lookbookUrl ?? null} pending={weddingLookbook?.lookbookPending ?? false} />
                </section>}
                {(event.key === 'wedding' ? weddingSupplementalDetails : venueDetails).map(({ venue, content }, detailIndex) => <VenueDetails key={`${event.key}-details-${venue.name}`}
                  event={event} venue={venue} content={content} index={detailIndex} />)}
              </div>
            </details>}
          </section>
          {index < entries.length - 1 && <div className={styles.divider} aria-hidden="true">
            <svg viewBox="0 0 1200 14" preserveAspectRatio="none" focusable="false">
              <path d="M0 7 C60 7 60 2 120 2 S180 12 240 12 S300 2 360 2 S420 12 480 12 S540 2 600 2 S660 12 720 12 S780 2 840 2 S900 12 960 12 S1020 2 1080 2 S1140 12 1200 12" fill="none" stroke="currentColor" strokeWidth="1" />
            </svg>
          </div>}
          </Fragment>
        );
      })}
    </div>
  );
}
