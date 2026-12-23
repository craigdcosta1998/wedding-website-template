// ABOUTME: Shared authentication throttling, with a local-only development fallback.
import 'server-only';
import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import { createServiceClient, hasSupabaseServiceConfig } from '@/lib/supabase/server';
import { hasHouseholdSessionConfig } from '@/lib/session';

type Scope = 'household' | 'site-password';
type Decision = 'allowed' | 'limited' | 'unavailable';
type HeaderReader = Pick<Headers, 'get'>;
const local = new Map<string, { count: number; expires: number }>();
const windowMs = 15 * 60 * 1000;

function localDecision(scope: Scope, key: string): Decision {
  const now = Date.now();
  for (const [id, bucket] of local) if (bucket.expires <= now) local.delete(id);
  const id = `${scope}:${key}`;
  const bucket = local.get(id) ?? { count: 0, expires: now + windowMs };
  bucket.count++;
  local.set(id, bucket);
  return bucket.count <= (scope === 'household' ? 10 : 5) ? 'allowed' : 'limited';
}

export async function checkAuthRateLimit(scope: Scope, headers: HeaderReader): Promise<Decision> {
  const production = process.env.NODE_ENV === 'production';
  const onVercel = process.env.VERCEL === '1';
  // Vercel overwrites its forwarded IP header. Other production hosts must supply a trusted proxy.
  const forwarded = onVercel ? (headers.get('x-vercel-forwarded-for') ?? headers.get('x-forwarded-for'))
    : !production || process.env.TRUST_PROXY_HEADERS === 'true' ? headers.get('x-forwarded-for') : null;
  const ip = forwarded?.split(',')[0]?.trim();
  if (production && (!ip || !isIP(ip))) return 'unavailable';
  const address = ip && isIP(ip) ? ip : 'local';
  if (!hasSupabaseServiceConfig()) return production ? 'unavailable' : localDecision(scope, address);
  if (!hasHouseholdSessionConfig()) return 'unavailable';
  try {
    const keyHash = createHmac('sha256', process.env.SESSION_SECRET!)
      .update(`auth-rate-limit:v1:${scope}:${address}`).digest('hex');
    const db = await createServiceClient();
    const { data, error } = await db.rpc('consume_auth_rate_limit', { p_scope: scope, p_key_hash: keyHash });
    if (error || typeof data !== 'boolean') return 'unavailable';
    return data ? 'allowed' : 'limited';
  } catch { return 'unavailable'; }
}
