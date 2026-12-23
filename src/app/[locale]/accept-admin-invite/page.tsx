// ABOUTME: Admin invitation acceptance never consumes a token on page load.
import type { Metadata } from 'next';
import Link from 'next/link';
import { AcceptAdminInviteForm } from '@/components/admin/accept-admin-invite-form';
import styles from './page.module.css';

export const metadata: Metadata = { referrer: 'no-referrer', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default function AcceptAdminInvitePage() {
  return <section className={`${styles.invite} mx-auto flex min-h-[60vh] max-w-md flex-col justify-center gap-6 px-4 py-12`}>
    <h1 className="font-serif text-3xl">Set your admin password</h1>
    <AcceptAdminInviteForm />
    <Link className="underline" href="/en/admin/login">Return to admin login</Link>
  </section>;
}
