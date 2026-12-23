// ABOUTME: Browser-to-PostgreSQL RSVP test using only loopback services and synthetic fixtures.
import { chromium } from 'playwright-core';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { cp, mkdtemp, rm, symlink, access } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { createRsvpTestDatabase, ids } from './rsvp-test-db.mjs';
import { fixtureAdminId, startRsvpTestApi } from './rsvp-test-api.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const execFileAsync = promisify(execFile);
async function freePort() {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}
async function chromePath() {
  const paths = [process.env.RSVP_CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'];
  for (const path of paths.filter(Boolean)) { try { await access(path); return path; } catch {} }
  throw new Error('Set RSVP_CHROME_PATH to an installed Chrome or Chromium executable.');
}

let db, api, app, browser, directory;
let output = '';
try {
  const executablePath = await chromePath();
  db = await createRsvpTestDatabase();
  await db.exec('SET ROLE service_role');
  api = await startRsvpTestApi(db);
  // Keep Next's generated files and environment separate from the developer's running site.
  directory = await mkdtemp(join(tmpdir(), 'wedding-rsvp-e2e-'));
  for (const file of ['src','package.json','tsconfig.json','next.config.ts','postcss.config.mjs']) {
    await cp(join(root, file), join(directory, file), { recursive: true });
  }
  await symlink(join(root, 'node_modules'), join(directory, 'node_modules'), 'junction');
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  app = spawn(process.execPath, [join(root, 'node_modules/next/dist/bin/next'), 'dev', '--webpack', '--hostname', '127.0.0.1', '--port', String(port)], {
    cwd: directory, windowsHide: true, env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1',
      NEXT_PUBLIC_SUPABASE_URL: api.url, NEXT_PUBLIC_SUPABASE_ANON_KEY: 'fixture-anon',
      SUPABASE_SERVICE_ROLE_KEY: 'fixture-service', SESSION_SECRET: 'fixture-only-signing-secret-at-least-32-characters',
      ADMIN_USER_IDS: fixtureAdminId,
      SITE_PASSWORD: '', RESEND_API_KEY: '', NEXT_PUBLIC_SITE_URL: base, NODE_ENV: 'development' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  for (const stream of [app.stdout, app.stderr]) stream.on('data', chunk => { output = (output + chunk).slice(-12000); });
  let ready = false;
  for (let i = 0; i < 120; i++) {
    if (app.exitCode !== null) throw new Error(`Next exited before startup: ${output}`);
    try { const response = await fetch(`${base}/en/rsvp`); if (response.ok) { ready = true; break; } } catch {}
    await delay(1000);
  }
  if (!ready) throw new Error(`Next did not start: ${output}`);
  browser = await chromium.launch({ executablePath, headless: true });
  const page = await browser.newPage();
  page.setDefaultTimeout(30_000);
  await page.goto(`${base}/en/rsvp`);
  await page.getByText("Make sure you don't go hungry by confirming your attendance! Reply for each person in your household.", { exact: true }).waitFor();
  const contact = page.getByRole('link', { name: 'craigandtalia2027@gmail.com' });
  assert.equal(await contact.getAttribute('href'), 'mailto:craigandtalia2027@gmail.com');
  await contact.focus();
  assert.equal(await contact.evaluate(element => document.activeElement === element), true);
  await page.getByLabel('Household invitation code').fill('WRONG1');
  await page.getByRole('button', { name: 'Open invitation' }).click();
  await page.getByRole('alert').getByText('Invalid code').waitFor();
  await page.getByLabel('Household invitation code').fill('TEST01');
  await page.getByRole('button', { name: 'Open invitation' }).click();
  await page.getByRole('heading', { name: 'Example Household' }).waitFor();
  assert.equal(await page.locator('fieldset').count(), 6);
  await page.locator('fieldset').filter({ hasText: 'The pool party' }).first().waitFor();
  await page.getByRole('button', { name: 'Save household responses' }).click();
  await page.getByRole('alert').getByText('Please answer every celebration', { exact: false }).waitFor();
  const fields = page.locator('fieldset');
  await fields.nth(0).getByLabel('Attending', { exact: true }).check();
  await fields.nth(1).getByLabel('Unable to attend').check();
  await fields.nth(2).getByLabel('Unable to attend').check();
  await fields.nth(3).getByLabel('Unable to attend').check();
  await fields.nth(4).getByLabel('Attending', { exact: true }).check();
  await fields.nth(5).getByLabel('Attending', { exact: true }).check();
  await page.getByLabel('Dietary requirements').nth(0).fill('Peanut allergy');
  await page.getByLabel('Dietary requirements').nth(1).fill('Vegetarian');
  await page.getByRole('button', { name: 'Save household responses' }).click();
  await page.getByRole('heading', { name: 'Thank you for replying.' }).waitFor();
  await page.locator('p').filter({ hasText: 'Peanut allergy' }).waitFor();
  await page.locator('p').filter({ hasText: 'Vegetarian' }).waitFor();
  const guests = await db.query('SELECT id,rsvp_status,dietary_restrictions FROM guests WHERE household_id=$1 ORDER BY id', [ids.household]);
  assert.deepEqual(guests.rows, [
    { id: ids.alex, rsvp_status: 'accepted', dietary_restrictions: 'Peanut allergy' },
    { id: ids.sam, rsvp_status: 'accepted', dietary_restrictions: 'Vegetarian' },
  ]);
  assert.equal((await db.query('SELECT count(*)::int AS n FROM guest_events')).rows[0].n, 6);
  await page.reload();
  await page.getByRole('heading', { name: 'Example Household' }).waitFor();
  assert.equal(await page.getByLabel('Dietary requirements').nth(0).inputValue(), 'Peanut allergy');
  await fields.nth(0).getByLabel('Unable to attend').check();
  await page.getByRole('button', { name: 'Save household responses' }).click();
  await page.getByRole('heading', { name: 'Thank you for replying.' }).waitFor();
  await page.getByText('None recorded (not attending)', { exact: false }).waitFor();
  await page.locator('p').filter({ hasText: 'Vegetarian' }).waitFor();
  assert.equal((await db.query('SELECT dietary_restrictions FROM guests WHERE id=$1', [ids.alex])).rows[0].dietary_restrictions, null);
  assert.equal((await db.query('SELECT count(*)::int AS n FROM guest_events')).rows[0].n, 6);
  await db.query("UPDATE households SET household_code='NEW001' WHERE id=$1", [ids.household]);
  await page.reload();
  await page.getByLabel('Household invitation code').waitFor();
  await page.getByLabel('Household invitation code').fill('TEST02');
  await page.getByRole('button', { name: 'Open invitation' }).click();
  await page.getByRole('heading', { name: 'Other Household' }).waitFor();
  assert.equal(await page.locator('fieldset').count(), 3);
  await page.goto(`${base}/en/admin/login`);
  await page.getByLabel('Email').fill('admin@example.test');
  await page.getByLabel('Password').fill('fixture-password');
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await page.getByRole('heading', { name: /admin|dashboard/i }).waitFor();
  await page.getByText('Vegetarian', { exact: true }).first().waitFor();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /export|csv/i }).click();
  const download = await downloadPromise;
  const stream = await download.createReadStream();
  let csv = '';
  for await (const chunk of stream) csv += chunk.toString();
  // Fixture cells contain no embedded newlines. Decode the quoted CSV fields.
  const rows = csv.split('\n').map(line => Array.from(line.matchAll(/"((?:[^"]|"")*)"/g), match => match[1].replace(/""/g, '"')));
  const headers = rows[0];
  const alex = rows.find(row => row[headers.indexOf('Guest Name')] === 'Alex Example');
  const sam = rows.find(row => row[headers.indexOf('Guest Name')] === 'Sam Example');
  assert.ok(alex && sam);
  assert.equal(alex[headers.indexOf('Roce')], 'No');
  assert.equal(alex[headers.indexOf('Wedding')], 'No');
  assert.equal(alex[headers.indexOf('Pool')], 'No');
  assert.equal(sam[headers.indexOf('Pool')], 'Yes');
  assert.equal(sam[headers.indexOf('Wedding')], 'Yes');
  assert.equal(sam[headers.indexOf('Dietary Restrictions')], 'Vegetarian');
  await db.exec("DELETE FROM celebration_event_links WHERE celebration_key='pool-party'");
  const incomplete = await browser.newPage();
  await incomplete.goto(`${base}/en/rsvp`);
  await incomplete.getByLabel('Household invitation code').fill('TEST02');
  await incomplete.getByRole('button', { name: 'Open invitation' }).click();
  await incomplete.getByRole('alert').getByText('Invitations are not available yet.', { exact: false }).waitFor();
  console.log('RSVP browser E2E passed: entry, all celebrations, validation, save, dietary, reload, update, revocation and admin export.');
} catch (error) {
  console.error(error);
  if (output) console.error(output);
  process.exitCode = 1;
} finally {
  await browser?.close();
  if (app?.pid) {
    if (process.platform === 'win32') await execFileAsync('taskkill', ['/PID', String(app.pid), '/T', '/F']).catch(() => {});
    else app.kill('SIGTERM');
  }
  await api?.close();
  await db?.close();
  if (directory && dirname(resolve(directory)) === resolve(tmpdir()) && basename(directory).startsWith('wedding-rsvp-e2e-')) {
    await rm(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
}
