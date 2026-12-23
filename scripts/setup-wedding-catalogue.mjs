// ABOUTME: Initializes the three approved celebration links in an empty Supabase project.
import { createClient } from '@supabase/supabase-js';

const ref = process.env.WEDDING_SETUP_PROJECT_REF;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!ref || !/^[a-z0-9]{20}$/.test(ref) || process.env.WEDDING_SETUP_CONFIRM !== ref || !key) {
  throw new Error('Set the project reference, matching confirmation and service key.');
}
const db = createClient(`https://${ref}.supabase.co`, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const catalogue = [
  { key: 'roce', name: 'The Roce', date: '2027-09-12', venue: 'Villa Mangiacane', visibility: 'all_events' },
  { key: 'wedding', name: 'The wedding', date: '2027-09-14', venue: 'Villa Corsini', visibility: 'all' },
  { key: 'pool-party', name: 'The pool party', date: '2027-09-15', venue: 'Villa Mangiacane', visibility: 'all_events' },
];

// Run with a single operator. If linking fails, inspect the newly inserted events and
// reconcile them manually before retrying; the two API requests are separate.
const existing = await Promise.all(['events', 'celebration_event_links'].map(table =>
  db.from(table).select('*', { count: 'exact', head: true })));
if (existing.some(result => result.error || result.count !== 0)) {
  throw new Error('Catalogue must be empty and accessible. Inspect existing records before proceeding.');
}

// Midnight UTC is a date-only placeholder. Confirm full timestamps and addresses before using
// the database as a logistics source. The website schedule uses the approved configuration.
const rows = catalogue.map((event, index) => ({
  name_de: event.name, name_en: event.name, event_date: `${event.date}T00:00:00Z`,
  location_name: event.venue, location_address: 'To be confirmed',
  visibility: event.visibility, sort_order: index,
}));
const inserted = await db.from('events').insert(rows).select('id,name_en');
if (inserted.error || inserted.data?.length !== catalogue.length) throw new Error('Event creation failed.');
const links = catalogue.map(event => ({
  celebration_key: event.key,
  event_id: inserted.data.find(row => row.name_en === event.name)?.id,
}));
const linked = await db.from('celebration_event_links').insert(links);
if (linked.error) {
  throw new Error('Link creation failed. Review the newly created events before retrying.');
}
console.log('Created and linked three celebrations. No household invitations were issued.');
