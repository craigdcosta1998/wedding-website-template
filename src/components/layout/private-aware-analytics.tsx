// ABOUTME: Never send invitation-token URLs to analytics.
'use client';
import { Analytics } from '@vercel/analytics/next';
import { usePathname } from 'next/navigation';

export function PrivateAwareAnalytics() {
  const pathname = usePathname();
  if (pathname?.replace(/\/$/, '') === '/en/accept-admin-invite') return null;
  return <Analytics beforeSend={event => {
    try {
      if (new URL(event.url).pathname.replace(/\/$/, '') === '/en/accept-admin-invite') return null;
    } catch { return null; }
    return event;
  }} />;
}
