-- ABOUTME: Support projects with automatic public grants disabled.
BEGIN;
-- The application accesses these tables through its server-only service client.
REVOKE ALL ON public.households, public.guests, public.events, public.guest_events,
  public.seating_tables, public.seating_seats FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.households, public.guests, public.events,
  public.guest_events, public.seating_tables, public.seating_seats TO service_role;

-- Seating operations are administrative RPCs.
REVOKE ALL ON FUNCTION public.place_guest(uuid,uuid), public.place_guest_in_table(uuid,uuid),
  public.unseat_guest(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_guest(uuid,uuid), public.place_guest_in_table(uuid,uuid),
  public.unseat_guest(uuid) TO service_role;
COMMIT;
