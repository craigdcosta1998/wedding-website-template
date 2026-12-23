# Hosting and operations

## Environments

Use a separate Supabase staging project for synthetic RSVP testing and a production project for real invitations. Keep Vercel Preview variables pointed at staging and Production variables pointed at production. Protect preview deployments in Vercel. The repository's `main` is the original template. Release integration into it requires Craig's explicit authorization.

The free Supabase projects are in Ireland. Both have migrations 00001–00012, the all-households celebrations migration, and the three approved celebration links. No real household invitations have been issued. Event timestamps are date-only midnight UTC placeholders and addresses remain unconfirmed. Update logistics before using the database as a schedule source. The linked CLI project is production, so always inspect the target and dry-run migrations.

## Database setup

1. Create or identify the intended Supabase project. Record its region and reference securely. Match `db.major_version` in `supabase/config.toml` to the hosted PostgreSQL major version.
2. Authenticate the Supabase CLI and link the intended project with `supabase link --project-ref <ref>`. Inspect `supabase migration list` and `supabase db push --dry-run` before `supabase db push`. Back up an existing database first. Never use `--include-seed` on a hosted project. The legacy seed contains development invitation codes.
3. In staging, create synthetic households, named guests, the three current events and explicit `celebration_event_links`. Every household receives all three celebrations without event grants. Existing `household_event_invitations` records are retained for history.
4. Create an admin Auth user and set its UUID in `ADMIN_USER_IDS`. Disable open admin registration if it is unnecessary. Verify anonymous and authenticated public API roles cannot read private tables or execute the service-only RPCs.
5. Verify RSVP save, reload, update, revocation, dietary capture and admin CSV with synthetic data. Run the database and browser tests before production migration. Real invitees and codes require a separate decision.

`scripts/setup-wedding-catalogue.mjs` initializes an empty catalogue with an explicitly confirmed project reference and service key. Run it with a single operator. If linking fails, inspect and reconcile the inserted events before retrying.

## Vercel environment variables

Set these through the project’s secure environment settings for each environment. Never commit or paste secret values into chat.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Environment-specific Supabase URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Environment-specific public API key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only service key |
| `SESSION_SECRET` | Independent random server-only signing and rate-limit secret, at least 32 characters |
| `ADMIN_USER_IDS` | Comma-separated allowed Supabase Auth user UUIDs |
| `SITE_PASSWORD` | Optional shared site gate. Without it, public pages are accessible |
| `HEALTHCHECK_SECRET` | Independent random secret, at least 32 characters, for readiness checks |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL for the environment |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Optional email delivery with a verified sender |

On Vercel, authentication throttling uses the platform's forwarded client IP. Other production hosts must set `TRUST_PROXY_HEADERS=true` only if their trusted proxy overwrites `X-Forwarded-For` and prevents direct access. Missing trusted IPs or database access fail closed for sign-in.

## Monitoring and recovery

Configure an external monitor to request `/api/health` with `Authorization: Bearer <HEALTHCHECK_SECRET>`. A 200 response indicates database access, required configuration and complete event links. A 503 indicates a readiness problem. Unauthenticated requests return 404. Keep the bearer token in the monitor's secret store.

Review Vercel function logs and Supabase database/Auth logs for failures. Configure alerts and backups in the respective dashboards. Confirm the selected Supabase plan's backup retention and test a restore into an isolated project. Keep backups encrypted and access restricted. Rotate service and session secrets if exposed, and redeploy after changing environment variables.

The Supabase Free plan does not include automatic daily database backups. A Windows scheduled task named **Talia Craig Wedding Encrypted Backups** exports application tables daily at 03:00 while the Windows account is signed in. It uses the pinned local Supabase CLI, AES-GCM and Windows user DPAPI. Check Task Scheduler for failures. Exports reside in the ignored `.env.wedding-backups` directory. The task requires the CLI login and installed Node dependencies.

These are best-effort, sequential application exports. They exclude Auth users, platform configuration and transient rate limits, and are not transaction-consistent or off-site. DPAPI recovery requires the original Windows user and machine. Arrange an independently encrypted off-site, transaction-consistent database backup before accepting real guest data. No automatic retention is configured.

Use `scripts/read-wedding-backup.ps1 -BackupPath <file> -VerifyOnly` to authenticate an export. To recover, use `-OutputPath <new-secure-file>` on the original account and machine. The resulting JSON contains private data. In an isolated database, review and restore events and households first, then guests and seating tables, then links, invitations, guest events and seats. Resolve self-references and validate counts and foreign keys before use. Recreate Auth users and update the allowlist separately. Securely remove the plaintext export after recovery.

## Release

The GitHub verification workflow runs lint, types, tests, a production build, a production dependency audit and Chrome RSVP E2E. Verify a protected preview against staging first. Review the candidate and hosted test results before authorizing release integration and production domain assignment. A successful local test does not establish hosted readiness.
