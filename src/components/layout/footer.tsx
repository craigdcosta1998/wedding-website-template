// ABOUTME: Footer component with contact info and copyright
'use client';

import { useTranslations } from 'next-intl';
import { Heart } from 'lucide-react';
import { usePathname } from '@/i18n/routing';
import { EditorialFooter } from '@/components/editorial/site-chrome';

export function Footer() {
  const t = useTranslations('footer');
  const pathname = usePathname();

  if (pathname === '/events' || pathname === '/excursions') return null;
  if (pathname === '/' || pathname === '/our-story' || pathname === '/hotels' || pathname === '/gift' || pathname === '/rsvp') return <EditorialFooter home={pathname === '/'} />;

  return (
    <footer className="border-t py-8 mt-auto">
      <div className="container mx-auto px-4">
        <div className="flex flex-col items-center gap-4 text-center text-sm text-muted-foreground">
          <p className="flex items-center gap-1">
            {t('madeWith')} <Heart className="h-4 w-4 text-red-500 fill-red-500" />
          </p>
        </div>
      </div>
    </footer>
  );
}
