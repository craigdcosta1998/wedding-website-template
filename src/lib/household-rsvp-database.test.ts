// @vitest-environment node
// ABOUTME: Exercise the actual migration chain and RSVP function against disposable PostgreSQL.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { createRsvpTestDatabase, exampleReply, ids } from '../../scripts/rsvp-test-db.mjs';

let db: PGlite;
const save = (answers = exampleReply(), version = ids.version) => db.query(
  'SELECT public.save_household_rsvp($1::uuid,$2::uuid,$3::jsonb) AS saved',
  [ids.household, version, JSON.stringify(answers)],
);
beforeAll(async () => { db = await createRsvpTestDatabase(); }, 60_000);
beforeEach(async () => { await db.exec('BEGIN'); });
afterEach(async () => { await db.exec('ROLLBACK'); });
afterAll(async () => { await db?.close(); });

describe('household RSVP PostgreSQL contract', () => {
  it('shares and expires atomic authentication buckets with restricted access', async () => {
    const hash = 'a'.repeat(64);
    await db.exec('SET LOCAL ROLE service_role');
    for (let i = 0; i < 5; i++) {
      const result = await db.query<{ allowed: boolean }>('SELECT consume_auth_rate_limit($1,$2) AS allowed', ['site-password', hash]);
      expect(result.rows[0]?.allowed).toBe(true);
    }
    expect((await db.query<{ allowed: boolean }>('SELECT consume_auth_rate_limit($1,$2) AS allowed', ['site-password', hash])).rows[0]?.allowed).toBe(false);
    expect((await db.query<{ allowed: boolean }>('SELECT consume_auth_rate_limit($1,$2) AS allowed', ['household', hash])).rows[0]?.allowed).toBe(true);
    await db.exec("UPDATE auth_rate_limits SET expires_at=now()-interval '1 second' WHERE scope='site-password'");
    expect((await db.query<{ allowed: boolean }>('SELECT consume_auth_rate_limit($1,$2) AS allowed', ['site-password', hash])).rows[0]?.allowed).toBe(true);
    await db.exec('RESET ROLE');
    const permissions = await db.query<{ allowed: boolean }>(`SELECT has_function_privilege('anon','consume_auth_rate_limit(text,text)','EXECUTE') AS allowed
      UNION ALL SELECT has_function_privilege('authenticated','consume_auth_rate_limit(text,text)','EXECUTE')`);
    expect(permissions.rows.every(row => !row.allowed)).toBe(true);
  });
  it('persists independent attendance and dietary notes, then updates without duplicates', async () => {
    await db.exec('SET LOCAL ROLE service_role');
    expect((await save()).rows).toEqual([{ saved: true }]);
    const updated = exampleReply();
    updated[0]!.answers[0]!.status = 'declined';
    await save(updated);
    const guests = await db.query('SELECT id,rsvp_status,dietary_restrictions FROM guests WHERE household_id=$1 ORDER BY id', [ids.household]);
    expect(guests.rows).toEqual([
      { id: ids.alex, rsvp_status: 'declined', dietary_restrictions: null },
      { id: ids.sam, rsvp_status: 'accepted', dietary_restrictions: 'Vegetarian' },
    ]);
    const answers = await db.query('SELECT guest_id,event_id,status FROM guest_events ORDER BY guest_id,event_id');
    expect(answers.rows).toEqual([
      { guest_id: ids.alex, event_id: ids.roce, status: 'declined' },
      { guest_id: ids.alex, event_id: ids.wedding, status: 'declined' },
      { guest_id: ids.alex, event_id: ids.pool, status: 'declined' },
      { guest_id: ids.sam, event_id: ids.roce, status: 'declined' },
      { guest_id: ids.sam, event_id: ids.wedding, status: 'accepted' },
      { guest_id: ids.sam, event_id: ids.pool, status: 'accepted' },
    ]);
  });

  it('rejects stale authorization and unauthorized event IDs', async () => {
    await db.exec('SAVEPOINT attempt');
    await expect(save(exampleReply(), ids.other)).rejects.toThrow('Invitation expired');
    await db.exec('ROLLBACK TO SAVEPOINT attempt');
    const invalid = exampleReply();
    invalid[0]!.answers[0]!.eventId = ids.pool;
    await expect(save(invalid)).rejects.toThrow('Invalid celebration set');
  });

  it('rolls back earlier members when a later answer fails', async () => {
    await db.exec('SAVEPOINT attempt');
    const invalid = exampleReply();
    invalid[1]!.answers[1]!.status = 'invalid';
    await expect(save(invalid)).rejects.toThrow('Invalid reply');
    await db.exec('ROLLBACK TO SAVEPOINT attempt');
    expect((await db.query('SELECT * FROM guest_events')).rows).toEqual([]);
    expect((await db.query('SELECT DISTINCT rsvp_status FROM guests')).rows).toEqual([{ rsvp_status: 'pending' }]);
  });

  it('ignores legacy grants and rejects a stale two-event form or incomplete catalogue', async () => {
    await db.exec(`DELETE FROM household_event_invitations WHERE household_id='${ids.household}'`);
    expect((await save()).rows).toEqual([{ saved: true }]);
    const stale = exampleReply();
    stale.forEach(person => person.answers.pop());
    await db.exec('SAVEPOINT attempt');
    await expect(save(stale)).rejects.toThrow('Incomplete reply');
    await db.exec('ROLLBACK TO SAVEPOINT attempt');
    await db.exec("DELETE FROM celebration_event_links WHERE celebration_key='pool-party'");
    await expect(save()).rejects.toThrow('Celebrations unavailable');
  });

  it.each(['anon', 'authenticated'])('prevents %s from reading private tables or calling the RPC', async role => {
    const privileges = await db.query<{ readable: boolean }>(`SELECT table_name, has_table_privilege($1, 'public.' || table_name, 'SELECT') AS readable
      FROM unnest(ARRAY['households','guests','events','guest_events','celebration_event_links','household_event_invitations']) AS table_name`, [role]);
    expect(privileges.rows.every((row: { readable: boolean }) => !row.readable)).toBe(true);
    await db.exec(`SET LOCAL ROLE ${role}; SAVEPOINT attempt`);
    await expect(db.query('SELECT * FROM guests')).rejects.toThrow(/permission denied/i);
    await db.exec('ROLLBACK TO SAVEPOINT attempt');
    await expect(save()).rejects.toThrow(/permission denied/i);
  });
});
