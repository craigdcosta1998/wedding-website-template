// ABOUTME: Editorial guide to five suggested Florence outings.
import { setRequestLocale } from 'next-intl/server';
import { ArrowUpRight } from 'lucide-react';
import { EXCURSIONS } from '@/config/excursions';
import { ExcursionMedia } from '@/components/editorial/excursion-media';
import { getAvailableExcursionMedia } from '@/components/editorial/excursion-media-availability';
import { EditorialPhoto } from '@/components/editorial/editorial-photo';
import journal from '@/components/editorial/journal.module.css';
import styles from '@/components/editorial/excursions.module.css';

export default async function ExcursionsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const ids = EXCURSIONS.flatMap(item => [...item.photos.map(photo => photo.id), ...(item.video ? [item.video.id] : [])]);
  const available = await getAvailableExcursionMedia(ids);
  return (
    <div className={`${journal.journal} ${styles.excursions}`}>
      <div className={`${journal.page} ${styles.page}`}>
        <section className={styles.hero} aria-labelledby="excursions-heading">
          <h1 id="excursions-heading">Excursions</h1>
          <p className={styles.intro}>{"You're probably going to ignore this section and plan your own itineraries aren't you? Nevertheless, we wanted to share some of our favorite parts of Florence, complete with photographs from our trip."}</p>
        </section>
        <div className={styles.entries}>
          {EXCURSIONS.map((excursion, index) => {
            const photos = excursion.photos.filter(photo => available.has(photo.id));
            const video = excursion.video && available.has(excursion.video.id) ? excursion.video : undefined;
            return (
              <section key={excursion.id} className={styles.entry} aria-labelledby={`excursion-${excursion.id}`}>
                {index > 0 && <div className={styles.divider} aria-hidden="true">
                  <svg viewBox="0 0 1200 14" preserveAspectRatio="none" focusable="false">
                    <path d="M0 7 C60 7 60 2 120 2 S180 12 240 12 S300 2 360 2 S420 12 480 12 S540 2 600 2 S660 12 720 12 S780 2 840 2 S900 12 960 12 S1020 2 1080 2 S1140 12 1200 12" fill="none" stroke="currentColor" strokeWidth="1" />
                  </svg>
                </div>}
                <div className={styles.entryGrid}>
                  <span className={styles.number} aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  <div className={styles.copy}>
                    <h2 id={`excursion-${excursion.id}`}>{excursion.title}</h2>
                    <p className={styles.description}>{excursion.description}</p>
                    {excursion.additionalDescription && <p className={styles.description}>{excursion.additionalDescription}</p>}
                    {excursion.tip && <p className={styles.tip}>{excursion.tip}</p>}
                    {excursion.relatedLinks && <div className={styles.relatedLinks}>
                      {excursion.relatedLinks.map(link => <a key={link.url} className={styles.link} href={link.url} target="_blank" rel="noopener noreferrer">
                        {link.label}<span className="sr-only"> (opens in a new tab)</span><ArrowUpRight size={17} strokeWidth={1.5} aria-hidden="true" />
                      </a>)}
                    </div>}
                    {excursion.link && <a className={styles.link} href={excursion.link.url} target="_blank" rel="noopener noreferrer">
                      {excursion.link.label}<span className="sr-only"> (opens in a new tab)</span>
                      <ArrowUpRight size={17} strokeWidth={1.5} aria-hidden="true" />
                    </a>}
                  </div>
                  <div className={styles.art}>
                    {photos.length ? <ExcursionMedia photos={photos} video={video} /> : <EditorialPhoto photo={null} aspect="portrait" placeholderLabel="Photograph to follow" />}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}