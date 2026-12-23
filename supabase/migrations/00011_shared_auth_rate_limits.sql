-- ABOUTME: Service-only atomic authentication rate limits shared across application instances.
BEGIN;
CREATE TABLE public.auth_rate_limits (
  scope text NOT NULL CHECK (scope IN ('household', 'site-password')),
  key_hash text NOT NULL CHECK (key_hash ~ '^[0-9a-f]{64}$'),
  attempts integer NOT NULL CHECK (attempts > 0),
  expires_at timestamptz NOT NULL,
  PRIMARY KEY (scope, key_hash)
);
CREATE INDEX auth_rate_limits_expiry ON public.auth_rate_limits(expires_at);
ALTER TABLE public.auth_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.auth_rate_limits FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.auth_rate_limits TO service_role;

CREATE FUNCTION public.consume_auth_rate_limit(p_scope text, p_key_hash text)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  maximum integer;
  current_attempts integer;
  current_time_value timestamptz := clock_timestamp();
BEGIN
  IF p_scope IS NULL OR p_scope NOT IN ('household', 'site-password') OR
     p_key_hash IS NULL OR p_key_hash !~ '^[0-9a-f]{64}$' THEN
    RAISE EXCEPTION 'Invalid rate limit key';
  END IF;
  maximum := CASE WHEN p_scope = 'household' THEN 10 ELSE 5 END;
  -- Bound cleanup work and avoid waiting on concurrent requests.
  DELETE FROM public.auth_rate_limits WHERE (scope, key_hash) IN (
    SELECT scope, key_hash FROM public.auth_rate_limits WHERE expires_at <= current_time_value
    ORDER BY expires_at LIMIT 100 FOR UPDATE SKIP LOCKED
  );
  INSERT INTO public.auth_rate_limits AS bucket(scope, key_hash, attempts, expires_at)
    VALUES (p_scope, p_key_hash, 1, current_time_value + interval '15 minutes')
    ON CONFLICT (scope, key_hash) DO UPDATE SET
      attempts = CASE WHEN bucket.expires_at <= current_time_value THEN 1 ELSE least(bucket.attempts + 1, maximum + 1) END,
      expires_at = CASE WHEN bucket.expires_at <= current_time_value THEN current_time_value + interval '15 minutes' ELSE bucket.expires_at END
    RETURNING attempts INTO current_attempts;
  RETURN current_attempts <= maximum;
END;
$$;
REVOKE ALL ON FUNCTION public.consume_auth_rate_limit(text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_auth_rate_limit(text,text) TO service_role;
COMMIT;
