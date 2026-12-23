// ABOUTME: Scrub the Supabase invite fragment before submitting the password.
'use client';
import { useActionState, useEffect, useRef, useState } from 'react';
import { acceptAdminInvite } from '@/app/actions/accept-admin-invite';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Invite = { access: string; refresh: string };
export function AcceptAdminInviteForm() {
  const [invite, setInvite] = useState<Invite | null | undefined>(undefined);
  const read = useRef(false);
  useEffect(() => {
    if (read.current) return;
    read.current = true;
    const params = new URLSearchParams(window.location.hash.slice(1));
    window.history.replaceState(null, '', window.location.pathname);
    const single = (key: string) => params.getAll(key).length === 1 ? params.get(key) : null;
    const access = single('access_token'), refresh = single('refresh_token');
    const value = single('type') === 'invite' && access && refresh && access.length <= 8192 && refresh.length <= 1024
      ? { access, refresh } : null;
    queueMicrotask(() => setInvite(value));
  }, []);
  const [state, action, pending] = useActionState(async (previous: { error: string }, form: FormData) => {
    if (invite) { form.set('access', invite.access); form.set('refresh', invite.refresh); }
    return acceptAdminInvite(previous, form);
  }, { error: '' });
  if (invite === undefined) return <p>Checking invitation…</p>;
  if (!invite) return <p role="alert">This invitation link is invalid. Request a new invitation.</p>;
  return <form action={action} className="space-y-4">
    <div className="space-y-2">
      <Label htmlFor="new-password">Password</Label>
      <Input id="new-password" name="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
    </div>
    <div className="space-y-2">
      <Label htmlFor="confirm-password">Confirm password</Label>
      <Input id="confirm-password" name="confirmation" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
    </div>
    {state.error && <p role="alert">{state.error}</p>}
    <Button type="submit" disabled={pending}>{pending ? 'Setting password…' : 'Set password'}</Button>
  </form>;
}
