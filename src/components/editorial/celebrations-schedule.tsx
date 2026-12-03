// ABOUTME: Only permitted celebrations are rendered; pending logistics stay explicitly pending
import { ArrowDownRight, ArrowUpRight, MapPin } from 'lucide-react';
import { Fragment } from 'react';
import type { Celebration, CelebrationDetails, CelebrationInterlude, CelebrationVenue } from '@/types/celebrations';
import { EditorialPhoto } from './editorial-photo';
import styles from './celebrations.module.css';

function timeLabel(date: string) {
  return new Intl.DateTimeFormat('en-GB', {
    hour: 'numeric', minute: '2-digit', timeZone: 'Europe/Rome',
  }).format(new Date(date));
}

function safeMapUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : null;
  } catch { return null; }
}

function venueMapUrl(name: string) {
  const query = new URLSearchParams({ api: '1', query: name });
  return `https://www.google.com/maps/search/?${query.toString()}`;
}

export function CelebrationsSchedule({ celebrations, details, interludes = [] }: {
  celebrations: readonly Celebration[];
  details: readonly CelebrationDetails[];
  interludes?: readonly CelebrationInterlude[];
}) {
  const entries = [
    ...celebrations.map(event => ({ kind: 'celebration' as const, date: event.date, event })),
    ...interludes.map(interlude => ({ kind: 'interlude' as const, date: interlude.date, interlude })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div className={styles.schedule}>
      {entries.map((entry, index) => {
        if (entry.kind === 'interlude') {
          return <Fragment key={`interlude-${entry.interlude.date}`}>
            <section className={`${styles.event} ${styles.interlude}`} aria-labelledby={`interlude-${entry.interlude.date}-title`}>
              <div className={styles.dateRail}>
                <time dateTime={entry.date}>
                  <span className={styles.dateNumber}>{entry.date.slice(-2)}</span>
                  <span className={styles.month}>September</span>
                  <span className="sr-only">2027</span>
                </time>
              </div>
              <div className={styles.eventBody}>
                <div className={styles.eventHeading}>
                  <div className={styles.eventInformation}>
                    <h2 id={`interlude-${entry.interlude.date}-title`} className={styles.eventTitle}>{entry.interlude.title}</h2>
                  <p className={styles.interludeDescription}>{entry.interlude.description}</p>
                  </div>
                  <EditorialPhoto
                    photo={null}
                    aspect="landscape"
                    tone="paper"
                    index={entry.date.slice(-2)}
                    placeholderLabel="Florence city photograph to follow"
                    className={styles.eventPhoto}
                    sizes="(max-width: 1000px) 260px, 27vw"
                  />
                </div>
              </div>
            </section>
            {index < entries.length - 1 && <div className={styles.divider} aria-hidden="true">
              <svg viewBox="0 0 1200 14" preserveAspectRatio="none" focusable="false"><path d="M0 7 C60 7 60 2 120 2 S180 12 240 12 S300 2 360 2 S420 12 480 12 S540 2 600 2 S660 12 720 12 S780 2 840 2 S900 12 960 12 S1020 2 1080 2 S1140 12 1200 12" fill="none" stroke="currentColor" strokeWidth="1" /></svg>
            </div>}
          </Fragment>;
        }
        const event = entry.event;
        const detail = details.find(item => item.id === event.databaseEventId);
        const mapUrl = safeMapUrl(detail?.maps_url ?? null);
        const venues: readonly CelebrationVenue[] = event.displayVenues ?? [
          { name: event.venue, kind: event.venueKind ?? 'villa' },
        ];
        return (
          <Fragment key={event.key}>
          <section key={event.key} id={event.key} aria-labelledby={`${event.key}-title`} className={styles.event}>
            <div className={styles.dateRail}>
              <time dateTime={event.date}>
                <span className={styles.dateNumber}>{event.date.slice(-2)}</span>
                <span className={styles.month}>September</span>
                <span className="sr-only">2027</span>
              </time>
            </div>
            <div className={styles.eventBody}>
              <div className={styles.eventHeading}>
                <div className={styles.eventInformation}>
                  <h2 id={`${event.key}-title`} className={styles.eventTitle}>{event.displayTitle ?? event.title}</h2>
                  <div className={styles.venues}>
                    {venues.map(venue => <div className={styles.venue} key={`${event.key}-${venue.name}`}>
                      {venue.label && <p className={styles.venueLabel}>{venue.label}</p>}
                      <p className={styles.venueName}>{venue.name}</p>
                      <a href={venueMapUrl(venue.name)} target="_blank" rel="noopener noreferrer" className={styles.venueMapLink}
                        aria-label={`Open ${venue.name} in Google Maps`} title={`Open ${venue.name} in Google Maps`}>
                        <MapPin size={18} strokeWidth={1.4} aria-hidden="true" focusable="false" />
                      </a>
                    </div>)}
                  </div>
                </div>
                <EditorialPhoto
                  photo={null}
                  aspect="landscape"
                  tone={event.key === 'pool-party' ? 'clay' : 'olive'}
                  index={event.date.slice(-2)}
                  placeholderLabel={event.key === 'roce' ? 'Villa Mangiacane photograph to follow' : event.key === 'pool-party' ? 'Pool Party photograph to follow' : 'Ceremony and reception photographs to follow'}
                  className={styles.eventPhoto}
                  sizes="(max-width: 700px) 82vw, (max-width: 1000px) 62vw, 300px"
                />
              </div>
              {detail && <details className={styles.eventDetails}>
                <summary>Event details <ArrowDownRight size={17} strokeWidth={1} aria-hidden="true" /></summary>
                <div className={styles.detailBody}>
                  {detail.description_en && <p>{detail.description_en}</p>}
                  <dl>
                    <div><dt>Time</dt><dd><time dateTime={detail.event_date}>{timeLabel(detail.event_date)}</time>{detail.event_end_date && <> – <time dateTime={detail.event_end_date}>{timeLabel(detail.event_end_date)}</time></>}</dd></div>
                    {detail.dresscode_en && <div><dt>Dress code</dt><dd>{detail.dresscode_en}</dd></div>}
                    {detail.location_address && <div><dt>Address</dt><dd>{detail.location_address}</dd></div>}
                    {detail.directions_en && <div><dt>Getting there</dt><dd>{detail.directions_en}</dd></div>}
                    {detail.parking_en && <div><dt>Parking</dt><dd>{detail.parking_en}</dd></div>}
                  </dl>
                  {mapUrl && <a href={mapUrl} target="_blank" rel="noopener noreferrer" className={styles.mapLink}>View map <ArrowUpRight size={16} strokeWidth={1} aria-hidden="true" /></a>}
                </div>
              </details>}
            </div>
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
