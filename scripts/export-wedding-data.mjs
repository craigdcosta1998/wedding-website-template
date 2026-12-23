// ABOUTME: Streams application tables for an encrypted local backup. Auth users are excluded.
import { createClient } from '@supabase/supabase-js';

const ref = process.env.WEDDING_BACKUP_PROJECT_REF;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!ref || !/^[a-z0-9]{20}$/.test(ref) || !key) process.exit(1);
const db = createClient(`https://${ref}.supabase.co`, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const tables = {
  events: ['id'], households: ['id'], guests: ['id'], guest_events: ['id'],
  celebration_event_links: ['celebration_key'], household_event_invitations: ['household_id', 'event_id'],
  seating_tables: ['id'], seating_seats: ['id'],
};
try {
  const data = {};
  for (const [table, order] of Object.entries(tables)) {
    data[table] = [];
    for (let offset = 0; ; offset += 500) {
      let query = db.from(table).select('*');
      for (const column of order) query = query.order(column);
      const result = await query.range(offset, offset + 499);
      if (result.error || !result.data) throw new Error('Export failed');
      data[table].push(...result.data);
      if (result.data.length < 500) break;
    }
  }
  process.stdout.write(JSON.stringify({ version: 1, project: ref, exportedAt: new Date().toISOString(), tables: data }));
} catch {
  console.error('Application data export failed.');
  process.exitCode = 1;
}
