// ABOUTME: Verify the Supabase session and allowlist before changing an admin password.
'use server';
import { createClient } from '@supabase/supabase-js';
import { redirect } from 'next/navigation';

export async function acceptAdminInvite(_previous: { error: string }, form: FormData): Promise<{ error: string }> {
  const access = form.get('access'), refresh = form.get('refresh');
  const password = form.get('password'), confirmation = form.get('confirmation');
  if (typeof access !== 'string' || !access || access.length > 8192 ||
      typeof refresh !== 'string' || !refresh || refresh.length > 1024) return { error: 'Invalid invitation.' };
  if (typeof password !== 'string' || password.length < 12 || password.length > 128 || password !== confirmation)
    return { error: 'Use matching passwords of 12 to 128 characters.' };
  const allowed = (process.env.ADMIN_USER_IDS ?? '').split(',').map(id => id.trim()).filter(Boolean);
  if (!allowed.length || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
    return { error: 'Admin setup is unavailable.' };
  const auth = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const session = await auth.auth.setSession({ access_token: access, refresh_token: refresh });
  if (session.error) return { error: 'This invitation is invalid or expired. Request a new invitation.' };
  const { data: { user }, error } = await auth.auth.getUser();
  if (error || !user || !allowed.includes(user.id)) {
    await auth.auth.signOut({ scope: 'local' });
    return { error: 'This invitation is invalid or expired. Request a new invitation.' };
  }
  const updated = await auth.auth.updateUser({ password });
  await auth.auth.signOut({ scope: 'local' });
  if (updated.error) return { error: 'Password setup failed. Request a new invitation.' };
  redirect('/en/admin/login');
}
