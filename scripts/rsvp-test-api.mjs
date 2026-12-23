// ABOUTME: Loopback-only Supabase REST adapter for the disposable RSVP browser test.
import { createServer } from 'node:http';

const columns = {
  households: ['id','auth_version','primary_contact_name','primary_contact_email','household_code'],
  guests: ['id','household_id','first_name','last_name','dietary_restrictions','created_at'],
  household_event_invitations: ['household_id','event_id'],
  celebration_event_links: ['celebration_key','event_id'],
  guest_events: ['guest_id','event_id','status'],
  events: ['id','name_de','name_en','sort_order'],
};
export const fixtureAdminId = '50000000-0000-4000-8000-000000000001';
const adminUser = { id: fixtureAdminId, aud: 'authenticated', role: 'authenticated', email: 'admin@example.test',
  app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' };
function fixtureToken() {
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: fixtureAdminId, role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 })}.fixture`;
}

export async function startRsvpTestApi(db) {
  const server = createServer(async (req, res) => {
    res.setHeader('access-control-allow-origin', '*');
    res.setHeader('access-control-allow-headers', 'authorization,apikey,content-type,x-client-info,x-supabase-api-version');
    res.setHeader('access-control-allow-methods', 'GET,POST,OPTIONS');
    const send = (status, data) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(data)); };
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (req.method === 'OPTIONS') return send(200, {});
      if (url.pathname === '/auth/v1/token' && req.method === 'POST') {
        let body = '';
        for await (const chunk of req) body += chunk;
        const credentials = JSON.parse(body);
        if (credentials.email !== 'admin@example.test' || credentials.password !== 'fixture-password') return send(400, { message: 'Invalid fixture login' });
        return send(200, { access_token: fixtureToken(), refresh_token: 'fixture-refresh', token_type: 'bearer', expires_in: 3600, user: adminUser });
      }
      if (url.pathname === '/auth/v1/user' && req.method === 'GET') {
        if (req.headers.authorization !== `Bearer ${fixtureToken()}`) {
          // The token expiry is time based, so validate its fixed fixture identity instead.
          const token = req.headers.authorization?.split(' ')[1];
          try {
            const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
            if (payload.sub !== fixtureAdminId || !token.endsWith('.fixture')) return send(401, {});
          } catch { return send(401, {}); }
        }
        return send(200, adminUser);
      }
      const path = url.pathname.replace('/rest/v1/', '');
      if (req.method === 'POST' && path === 'rpc/consume_auth_rate_limit') {
        let body = '';
        for await (const chunk of req) body += chunk;
        const data = JSON.parse(body);
        const result = await db.query('SELECT public.consume_auth_rate_limit($1,$2) AS allowed', [data.p_scope, data.p_key_hash]);
        return send(200, result.rows[0].allowed);
      }
      if (req.method === 'POST' && path === 'rpc/save_household_rsvp') {
        let body = '';
        for await (const chunk of req) { body += chunk; if (body.length > 100_000) return send(413, {}); }
        const data = JSON.parse(body);
        const result = await db.query('SELECT public.save_household_rsvp($1::uuid,$2::uuid,$3::jsonb) AS saved',
          [data.p_household_id, data.p_auth_version, JSON.stringify(data.p_answers)]);
        return send(200, result.rows[0].saved);
      }
      if (req.method !== 'GET' || !Object.hasOwn(columns, path)) return send(404, {});
      if (path === 'households' && url.searchParams.get('select')?.includes('guests(')) {
        const result = await db.query(`SELECT h.id,h.household_code,h.primary_contact_name,h.primary_contact_email,h.invitation_type,
          coalesce((SELECT json_agg(json_build_object('id',g.id,'first_name',g.first_name,'last_name',g.last_name,
            'rsvp_status',g.rsvp_status,'meal_choice',g.meal_choice,'dietary_restrictions',g.dietary_restrictions,'age_category',g.age_category) ORDER BY g.id)
            FROM guests g WHERE g.household_id=h.id), '[]'::json) AS guests FROM households h ORDER BY h.id`);
        return send(200, result.rows);
      }
      const allowed = columns[path];
      const selected = (url.searchParams.get('select') || '').split(',').map(c => c.trim());
      if (!selected.length || selected.some(c => !allowed.includes(c))) return send(400, {});
      const args = [];
      const conditions = [];
      for (const [key, value] of url.searchParams) {
        if (key === 'select' || key === 'order' || key === 'limit') continue;
        if (!allowed.includes(key)) return send(400, {});
        if (value.startsWith('eq.')) {
          args.push(value.slice(3)); conditions.push(`${key} = $${args.length}`);
        } else if (value.startsWith('in.(') && value.endsWith(')')) {
          const values = value.slice(4, -1).split(',').map(v => v.replace(/^"|"$/g, ''));
          const slots = values.map(v => { args.push(v); return `$${args.length}`; });
          conditions.push(`${key} IN (${slots.join(',')})`);
        } else return send(400, {});
      }
      const order = (url.searchParams.get('order') || '').split(',').filter(Boolean).map(part => {
        const [col, direction] = part.split('.');
        if (!allowed.includes(col) || (direction && !['asc','desc'].includes(direction))) throw new Error('Invalid ordering');
        return `${col} ${direction || 'asc'}`;
      });
      const limit = url.searchParams.get('limit');
      if (limit !== null && !/^\d{1,4}$/.test(limit)) return send(400, {});
      const result = await db.query(`SELECT ${selected.join(',')} FROM ${path}${conditions.length ? ` WHERE ${conditions.join(' AND ')}` : ''}${order.length ? ` ORDER BY ${order.join(',')}` : ''}${limit ? ` LIMIT ${Number(limit)}` : ''}`, args);
      return send(200, result.rows);
    } catch { return send(400, { message: 'Fixture database request failed' }); }
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  return { url: `http://127.0.0.1:${server.address().port}`, close: () => new Promise(resolve => server.close(resolve)) };
}
