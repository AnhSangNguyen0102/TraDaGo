-- ============================================================
-- TraDaGo - Supabase security rules (Row Level Security)
-- ============================================================
-- Architecture:
--   * The React/Capacitor frontend talks to Supabase ONLY for Auth
--     (supabase.auth.signUp / signInWithOAuth / setSession).
--   * ALL application data is read and written by the FastAPI backend,
--     which connects with the database owner role (postgres) through
--     DATABASE_URL. The table owner bypasses RLS, so the backend is not
--     affected by these rules.
--
-- Therefore the safest rule set is "deny everything through the public
-- Data API": every table in schema public gets RLS enabled with NO
-- policies, and the anon / authenticated roles lose their grants. Anyone
-- holding the public anon key can no longer read or modify app tables
-- via https://<project>.supabase.co/rest/v1/...
--
-- If a future feature needs the frontend to read a table directly
-- (e.g. realtime), add an explicit, narrow policy for that table only.
--
-- Safe to run multiple times.
-- ============================================================

DO $$
DECLARE
    t record;
BEGIN
    FOR t IN
        SELECT tablename
        FROM pg_tables
        WHERE schemaname = 'public'
    LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
        EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon, authenticated', t.tablename);
    END LOOP;
END
$$;

-- Sequences (SERIAL / IDENTITY primary keys)
DO $$
DECLARE
    s record;
BEGIN
    FOR s IN
        SELECT sequence_name
        FROM information_schema.sequences
        WHERE sequence_schema = 'public'
    LOOP
        EXECUTE format('REVOKE ALL ON SEQUENCE public.%I FROM anon, authenticated', s.sequence_name);
    END LOOP;
END
$$;

-- Tables / sequences / functions created later by the backend (postgres role)
-- must not be exposed to the Data API by default either.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
    REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
    REVOKE ALL ON SEQUENCES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
    REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated;
