// ABOUTME: Secret-protected readiness probe for deployment monitoring.
import { createHash, timingSafeEqual } from 'node:crypto';
import { CELEBRATIONS } from '@/config/celebrations';
import { hasHouseholdSessionConfig } from '@/lib/session';
import { createServiceClient, hasSupabaseServiceConfig } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'no-store' };
const digest = (value: string) => createHash('sha256').update(value).digest();

export async function GET(request: Request) {
  const secret = process.env.HEALTHCHECK_SECRET;
  const authorization = request.headers.get('authorization') ?? '';
  if (!secret || secret.length < 32 || !timingSafeEqual(digest(authorization), digest(`Bearer ${secret}`))) {
    return new Response(null, { status: 404, headers });
  }
  const unavailable = () => Response.json({ ok: false }, { status: 503, headers });
  if (!hasSupabaseServiceConfig() || !hasHouseholdSessionConfig() || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return unavailable();
  try {
    const db = await createServiceClient();
    const [links, limits] = await Promise.all([
      db.from('celebration_event_links').select('celebration_key'),
      db.from('auth_rate_limits').select('scope').limit(1),
    ]);
    if (links.error || limits.error || !links.data || !CELEBRATIONS.every(event =>
      links.data.some((link: { celebration_key: string }) => link.celebration_key === event.key)
    )) return unavailable();
    return Response.json({ ok: true }, { headers });
  } catch { return unavailable(); }
}
