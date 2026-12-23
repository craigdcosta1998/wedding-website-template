// ABOUTME: Disposable PostgreSQL fixture for RSVP integration tests; never connects to a hosted database.
import { PGlite } from '@electric-sql/pglite';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export const ids = {
  household: '10000000-0000-4000-8000-000000000001', other: '10000000-0000-4000-8000-000000000002',
  version: '20000000-0000-4000-8000-000000000001',
  alex: '30000000-0000-4000-8000-000000000001', sam: '30000000-0000-4000-8000-000000000002',
  otherGuest: '30000000-0000-4000-8000-000000000003',
  roce: '40000000-0000-4000-8000-000000000001', wedding: '40000000-0000-4000-8000-000000000002',
  pool: '40000000-0000-4000-8000-000000000003',
};

export async function createRsvpTestDatabase() {
  const db = new PGlite();
  try {
    await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;`);
    const directory = fileURLToPath(new URL('../supabase/migrations/', import.meta.url));
    for (const name of (await readdir(directory)).filter(n => n.endsWith('.sql')).sort()) {
      await db.exec(await readFile(new URL(`../supabase/migrations/${name}`, import.meta.url), 'utf8'));
    }
    // Supabase supplies service-role table privileges through its defaults.
    await db.exec('GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role; GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;');
    await db.exec(`
      INSERT INTO households(id,household_code,primary_contact_name,auth_version) VALUES
        ('${ids.household}','TEST01','Example Household','${ids.version}'),
        ('${ids.other}','TEST02','Other Household','20000000-0000-4000-8000-000000000002');
      INSERT INTO guests(id,household_id,first_name,last_name) VALUES
        ('${ids.alex}','${ids.household}','Alex','Example'),
        ('${ids.sam}','${ids.household}','Sam','Example'),
        ('${ids.otherGuest}','${ids.other}','Other','Example');
      INSERT INTO events(id,name_de,name_en,event_date,location_name,location_address) VALUES
        ('${ids.roce}','Roce','Roce','2027-09-12','Fixture','Fixture'),
        ('${ids.wedding}','Wedding','Wedding','2027-09-14','Fixture','Fixture'),
        ('${ids.pool}','Pool','Pool','2027-09-15','Fixture','Fixture');
      INSERT INTO celebration_event_links VALUES ('roce','${ids.roce}'),('wedding','${ids.wedding}'),('pool-party','${ids.pool}');
      INSERT INTO household_event_invitations VALUES ('${ids.other}','${ids.pool}');
    `);
    return db;
  } catch (error) {
    await db.close();
    throw error;
  }
}

export function exampleReply() {
  return [
    { id: ids.alex, dietaryRequirements: '  Peanut allergy  ', answers: [
      { eventId: ids.roce, status: 'accepted' }, { eventId: ids.wedding, status: 'declined' }, { eventId: ids.pool, status: 'declined' },
    ] },
    { id: ids.sam, dietaryRequirements: 'Vegetarian', answers: [
      { eventId: ids.roce, status: 'declined' }, { eventId: ids.wedding, status: 'accepted' }, { eventId: ids.pool, status: 'accepted' },
    ] },
  ];
}
