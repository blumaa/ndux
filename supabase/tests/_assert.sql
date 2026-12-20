-- Assert + impersonation helpers. Loaded after migrations, before *.test.sql.
-- Pass = NOTICE 'ok - ' (runner counts). Fail = exception, aborts file. Pattern: comphq-v3.

CREATE SCHEMA IF NOT EXISTS test;

CREATE OR REPLACE FUNCTION test.ok(cond BOOLEAN, name TEXT) RETURNS VOID
LANGUAGE plpgsql AS $$
BEGIN
  IF cond THEN
    RAISE NOTICE 'ok - %', name;
  ELSE
    RAISE EXCEPTION 'not ok - %', name;
  END IF;
END;
$$;

-- Impersonation. RESET ROLE first: NOINHERIT roles cannot SET ROLE to each other.
CREATE OR REPLACE FUNCTION test.as_anon() RETURNS VOID
LANGUAGE plpgsql AS $$
BEGIN
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '', true);
  SET ROLE anon;
END;
$$;

CREATE OR REPLACE FUNCTION test.as_user(uid UUID) RETURNS VOID
LANGUAGE plpgsql AS $$
BEGIN
  RESET ROLE;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', uid::text, 'role', 'authenticated')::text,
    true
  );
  SET ROLE authenticated;
END;
$$;

CREATE OR REPLACE FUNCTION test.as_service() RETURNS VOID
LANGUAGE plpgsql AS $$
BEGIN
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '', true);
  SET ROLE service_role;
END;
$$;

-- Outcomes. 42501 covers RLS refusal + missing grant. EXCEPTION block = subtransaction.
CREATE OR REPLACE FUNCTION test.denied(stmt TEXT) RETURNS BOOLEAN
LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE stmt;
  RETURN false;
EXCEPTION
  WHEN insufficient_privilege THEN RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION test.allowed(stmt TEXT) RETURNS BOOLEAN
LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE stmt;
  RETURN true;
EXCEPTION
  WHEN insufficient_privilege THEN RETURN false;
END;
$$;

CREATE OR REPLACE FUNCTION test.rejects(stmt TEXT) RETURNS BOOLEAN
LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE stmt;
  RETURN false;
EXCEPTION
  WHEN others THEN RETURN true;
END;
$$;

-- Fails with a specific SQLSTATE only (e.g. 23P01 exclusion, P0001 raise).
CREATE OR REPLACE FUNCTION test.raises(stmt TEXT, state TEXT) RETURNS BOOLEAN
LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE stmt;
  RETURN false;
EXCEPTION
  WHEN others THEN RETURN SQLSTATE = state;
END;
$$;

-- Same, plus error message must contain `needle` (typed app errors).
CREATE OR REPLACE FUNCTION test.raises_msg(stmt TEXT, needle TEXT) RETURNS BOOLEAN
LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE stmt;
  RETURN false;
EXCEPTION
  WHEN others THEN RETURN position(needle IN SQLERRM) > 0;
END;
$$;

-- Rows visible to current role (after RLS). -1 = no privilege.
CREATE OR REPLACE FUNCTION test.visible(stmt TEXT) RETURNS BIGINT
LANGUAGE plpgsql AS $$
DECLARE
  n BIGINT;
BEGIN
  EXECUTE format('SELECT count(*) FROM (%s) s', stmt) INTO n;
  RETURN n;
EXCEPTION
  WHEN insufficient_privilege THEN RETURN -1;
END;
$$;

-- Rows a DML statement touched (RLS-filtered UPDATE/DELETE hit 0 silently). -1 = no privilege.
CREATE OR REPLACE FUNCTION test.affected(stmt TEXT) RETURNS BIGINT
LANGUAGE plpgsql AS $$
DECLARE
  n BIGINT;
BEGIN
  EXECUTE stmt;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
EXCEPTION
  WHEN insufficient_privilege THEN RETURN -1;
END;
$$;

GRANT USAGE ON SCHEMA test TO anon, authenticated, service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA test TO anon, authenticated, service_role;
