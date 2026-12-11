// ABOUTME: Editorial programme defaults to all celebrations locally and uses invitation filtering for guest views
export const dynamic = 'force-dynamic';

import { ArrowUpRight } from 'lucide-react';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { WEDDING_CONFIG } from '@/config/wedding';
import { CELEBRATION_INTERLUDES } from '@/config/celebrations';
import { getCelebrationsPageData } from '@/lib/celebration-access';
import { CelebrationsSchedule } from '@/components/editorial/celebrations-schedule';
import { CelebrationWelcome } from '@/components/editorial/celebration-welcome';
import journal from '@/components/editorial/journal.module.css';
import styles from '@/components/editorial/celebrations.module.css';

interface EventsPageProps {
  params: Promise<{ locale: string }>;
  searchParams?: Promise<{ preview?: string | string[] }>;
}

export default async function EventsPage({ params, searchParams }: EventsPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const query = await searchParams;
  const preview = query?.preview;
  const planningPreviewRequested = preview === 'planning' || (preview === undefined && process.env.NODE_ENV === 'development');
  const guestPreviewRequested = preview === 'guest';
  const { celebrations, details, isPlanningPreview } = await getCelebrationsPageData(planningPreviewRequested, guestPreviewRequested);

  return (
    <div className={`${journal.journal} ${styles.celebrations}`}>
      <div className={`${journal.page} ${styles.page}`}>
        {isPlanningPreview && <aside className={styles.preview} aria-label="Planning preview">
          <p>Planning preview · All celebrations</p>
          <Link href="/events?preview=guest">View guest page</Link>
        </aside>}
        <section className={styles.hero} aria-labelledby="celebrations-heading">
          <h1 id="celebrations-heading" className={styles.title}>The <span>Celebrations</span></h1>
          <div className={styles.heroBottom}>
            <div className={styles.heroDateGroup}>
              <p className={styles.dateRange}>{WEDDING_CONFIG.celebrationDateRange}</p>
              <CelebrationWelcome />
            </div>
          </div>
        </section>
        <CelebrationsSchedule celebrations={celebrations} details={details} interludes={CELEBRATION_INTERLUDES}
          showExampleDetails={isPlanningPreview} showLocalPhotos={isPlanningPreview} />
        <div className={styles.closing}>
          <p>We cannot wait to celebrate with you!</p>
          <Link href="/rsvp" className={journal.textLink}>RSVP <ArrowUpRight size={17} strokeWidth={1} aria-hidden="true" /></Link>
        </div>
      </div>
    </div>
  );
}
