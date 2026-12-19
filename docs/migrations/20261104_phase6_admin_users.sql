-- ==============================================================================
-- CARDRIVEX PHASE 6: ENTERPRISE DISPATCH, ADMIN SECURITY & AUDIT LOGGING
-- Additive-Only Migration. Preflight Verification. Idempotent DDL.
-- Preserves all Phase 0-5 tables, columns, indexes, and triggers.
-- ==============================================================================

BEGIN;

-- ------------------------------------------------------------------------------
-- 0. PREFLIGHT VERIFICATION & EXTENSIONS BLOCK
-- ------------------------------------------------------------------------------
DO $$
DECLARE
    v_pgcrypto_schema TEXT;
    v_missing_items   TEXT := '';
    v_test_salt       TEXT;
    v_test_hash       TEXT;
    v_test_verify     TEXT;
    v_col_count       INT;
BEGIN
    -- 1. Locate or install pgcrypto extension across all schemas
    SELECT n.nspname INTO v_pgcrypto_schema
    FROM pg_catalog.pg_extension e
    JOIN pg_catalog.pg_namespace n ON e.extnamespace = n.oid
    WHERE e.extname = 'pgcrypto';

    IF v_pgcrypto_schema IS NULL THEN
        IF EXISTS (SELECT 1 FROM pg_catalog.pg_namespace WHERE nspname = 'extensions') THEN
            CREATE EXTENSION "pgcrypto" SCHEMA extensions;
            v_pgcrypto_schema := 'extensions';
        ELSE
            CREATE EXTENSION "pgcrypto" SCHEMA public;
            v_pgcrypto_schema := 'public';
        END IF;
    END IF;

    -- Verify Blowfish gen_salt() + crypt() round-trip execution
    -- Uses cost 4 strictly for a fast (<5ms) preflight capability check.
    EXECUTE pg_catalog.format('SELECT %I.gen_salt($1, $2)', v_pgcrypto_schema)
    INTO v_test_salt
    USING 'bf', 4;

    EXECUTE pg_catalog.format('SELECT %I.crypt($1, $2)', v_pgcrypto_schema)
    INTO v_test_hash
    USING 'CardriveX_Preflight_Sentinel_2026', v_test_salt;

    EXECUTE pg_catalog.format('SELECT %I.crypt($1, $2)', v_pgcrypto_schema)
    INTO v_test_verify
    USING 'CardriveX_Preflight_Sentinel_2026', v_test_hash;

    IF v_test_hash IS NULL OR v_test_verify IS NULL OR v_test_verify <> v_test_hash OR v_test_hash NOT LIKE '$2%' THEN
        RAISE EXCEPTION 'PREFLIGHT_ABORT: pgcrypto crypt() verification failed in schema %', v_pgcrypto_schema
            USING ERRCODE = 'P0020';
    END IF;

    -- 2. Locate or install btree_gist extension for interval exclusion constraints
    IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_extension WHERE extname = 'btree_gist') THEN
        IF EXISTS (SELECT 1 FROM pg_catalog.pg_namespace WHERE nspname = 'extensions') THEN
            CREATE EXTENSION "btree_gist" SCHEMA extensions;
        ELSE
            CREATE EXTENSION "btree_gist" SCHEMA public;
        END IF;
    END IF;

    -- 3. Verify Baseline Tables Existence
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'vehicles') THEN
        v_missing_items := v_missing_items || 'table public.vehicles; ';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'drivers') THEN
        v_missing_items := v_missing_items || 'table public.drivers; ';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'bookings') THEN
        v_missing_items := v_missing_items || 'table public.bookings; ';
    END IF;

    -- 4. Verify Critical Columns on public.bookings
    SELECT COUNT(*) INTO v_col_count
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'bookings'
      AND column_name IN (
          'id', 'booking_reference', 'pickup_date', 'pickup_time', 'trip_type',
          'vehicle_id', 'assigned_driver_id', 'status', 'return_date', 'return_time',
          'duration_hours', 'passenger_count', 'luggage_count'
      );
    IF v_col_count < 13 THEN
        v_missing_items := v_missing_items || 'bookings columns (found ' || v_col_count || ' of 13 critical); ';
    END IF;

    IF v_missing_items <> '' THEN
        RAISE EXCEPTION 'PREFLIGHT_ABORT: Missing Phase 0-5 prerequisites: %', v_missing_items
            USING ERRCODE = 'P0020';
    END IF;

    RAISE NOTICE 'PREFLIGHT: SUCCESS. All Phase 0-5 prerequisites, pgcrypto (%), and btree_gist verified.', v_pgcrypto_schema;
END $$;

-- ------------------------------------------------------------------------------
-- 0.1 TIMESTAMP HELPER FUNCTION (Ensured before trigger creation)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at = pg_catalog.clock_timestamp();
    RETURN NEW;
END;
$$;

-- ------------------------------------------------------------------------------
-- 1. ADMIN USERS TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_users (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username              VARCHAR(60) NOT NULL,
    password_hash         TEXT NOT NULL,
    display_name          VARCHAR(120),
    role                  VARCHAR(30) NOT NULL DEFAULT 'admin' CHECK (role IN ('super_admin', 'superadmin', 'admin', 'dispatcher', 'fleet_manager')),
    is_active             BOOLEAN NOT NULL DEFAULT true,
    token_version         INT NOT NULL DEFAULT 1,
    failed_login_attempts SMALLINT NOT NULL DEFAULT 0,
    locked_until          TIMESTAMPTZ DEFAULT NULL,
    last_login_at         TIMESTAMPTZ DEFAULT NULL,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.clock_timestamp(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.clock_timestamp(),
    CONSTRAINT chk_admin_username_normalized CHECK (username = LOWER(TRIM(username))),
    CONSTRAINT chk_token_version_positive CHECK (token_version >= 1)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_admin_users_normalized_username 
    ON public.admin_users (LOWER(TRIM(username)));

-- ------------------------------------------------------------------------------
-- 2. ADMIN AUDIT LOGS TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_id      UUID REFERENCES public.admin_users(id) ON DELETE SET NULL,
    action        VARCHAR(80) NOT NULL,
    entity_type   VARCHAR(40) NOT NULL,
    entity_id     UUID,
    old_values    JSONB DEFAULT '{}'::jsonb,
    new_values    JSONB DEFAULT '{}'::jsonb,
    ip_address    VARCHAR(45),
    user_agent    TEXT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.clock_timestamp()
);

CREATE INDEX IF NOT EXISTS idx_audit_admin_id ON public.admin_audit_logs (admin_id);
CREATE INDEX IF NOT EXISTS idx_audit_entity ON public.admin_audit_logs (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_created_at ON public.admin_audit_logs (created_at DESC);

-- ------------------------------------------------------------------------------
-- 3. REVOKED TOKENS TABLE (Server-Side JWT Invalidation Denylist)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_revoked_tokens (
    jti        VARCHAR(64) PRIMARY KEY,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.clock_timestamp()
);

CREATE INDEX IF NOT EXISTS idx_revoked_tokens_expires ON public.admin_revoked_tokens (expires_at);

-- ------------------------------------------------------------------------------
-- 4. BOOKING DRIVER & VEHICLE OCCUPIED INTERVALS TABLE (With GiST Exclusion)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.booking_driver_intervals (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id        UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
    booking_reference VARCHAR(30) NOT NULL REFERENCES public.bookings(booking_reference) ON DELETE CASCADE,
    driver_id         UUID NOT NULL REFERENCES public.drivers(id) ON DELETE RESTRICT,
    vehicle_id        UUID REFERENCES public.vehicles(id) ON DELETE RESTRICT,
    leg_type          VARCHAR(30) NOT NULL CHECK (leg_type IN ('outbound', 'outward', 'return', 'hourly_block', 'continuous_hold')),
    interval_start    TIMESTAMPTZ NOT NULL,
    interval_end      TIMESTAMPTZ NOT NULL,
    interval_range    TSTZRANGE GENERATED ALWAYS AS (tstzrange(interval_start, interval_end, '[)')) STORED,
    status            VARCHAR(30) NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'active', 'completed', 'cancelled')),
    is_active         BOOLEAN NOT NULL DEFAULT true,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.clock_timestamp(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.clock_timestamp(),
    CONSTRAINT chk_interval_valid_bounds CHECK (interval_end > interval_start),
    CONSTRAINT uq_booking_leg UNIQUE (booking_id, leg_type),
    CONSTRAINT uq_no_driver_interval_overlap EXCLUDE USING gist (
        driver_id WITH =,
        interval_range WITH &&
    ) WHERE (is_active = true),
    CONSTRAINT uq_no_vehicle_interval_overlap EXCLUDE USING gist (
        vehicle_id WITH =,
        interval_range WITH &&
    ) WHERE (is_active = true AND vehicle_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_intervals_booking_ref 
    ON public.booking_driver_intervals (booking_reference);

CREATE INDEX IF NOT EXISTS idx_intervals_booking_id 
    ON public.booking_driver_intervals (booking_id);

CREATE INDEX IF NOT EXISTS idx_intervals_status 
    ON public.booking_driver_intervals (status);

-- ------------------------------------------------------------------------------
-- 5. HISTORICAL BACKFILL QUARANTINE TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.booking_dispatch_quarantine (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id        UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
    booking_reference VARCHAR(30) NOT NULL,
    quarantine_reason TEXT NOT NULL,
    raw_payload       JSONB NOT NULL,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.clock_timestamp(),
    CONSTRAINT uq_quarantine_booking_id UNIQUE (booking_id)
);

-- ------------------------------------------------------------------------------
-- 6. IMMUTABILITY TRIGGER (admin_audit_logs)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.phase6_enforce_audit_immutability()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    RAISE EXCEPTION 'AUDIT_LOG_IMMUTABLE: UPDATE or DELETE is strictly prohibited on public.admin_audit_logs'
        USING ERRCODE = '55000';
    RETURN NULL;
END;
$$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_catalog.pg_trigger t
        JOIN pg_catalog.pg_class c ON t.tgrelid = c.oid
        JOIN pg_catalog.pg_namespace n ON c.relnamespace = n.oid
        WHERE t.tgname = 'trg_phase6_enforce_audit_immutability'
          AND c.relname = 'admin_audit_logs'
          AND n.nspname = 'public'
    ) THEN
        CREATE TRIGGER trg_phase6_enforce_audit_immutability
        BEFORE UPDATE OR DELETE ON public.admin_audit_logs
        FOR EACH ROW EXECUTE FUNCTION public.phase6_enforce_audit_immutability();
    END IF;
END $$;

-- ------------------------------------------------------------------------------
-- 7. AUTO-UPDATE TRIGGERS
-- ------------------------------------------------------------------------------
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_catalog.pg_trigger t
        JOIN pg_class c ON t.tgrelid = c.oid
        JOIN pg_namespace n ON c.relnamespace = n.oid
        WHERE t.tgname = 'trg_phase6_admin_users_updated_at'
          AND c.relname = 'admin_users'
          AND n.nspname = 'public'
    ) THEN
        CREATE TRIGGER trg_phase6_admin_users_updated_at
        BEFORE UPDATE ON public.admin_users
        FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_timestamp();
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_catalog.pg_trigger t
        JOIN pg_class c ON t.tgrelid = c.oid
        JOIN pg_namespace n ON c.relnamespace = n.oid
        WHERE t.tgname = 'trg_phase6_intervals_updated_at'
          AND c.relname = 'booking_driver_intervals'
          AND n.nspname = 'public'
    ) THEN
        CREATE TRIGGER trg_phase6_intervals_updated_at
        BEFORE UPDATE ON public.booking_driver_intervals
        FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_timestamp();
    END IF;
END $$;

-- ------------------------------------------------------------------------------
-- 8. PRIVILEGE LOCKDOWN & SERVICE_ROLE LEAST-PRIVILEGE CONFIGURATION
-- ------------------------------------------------------------------------------
REVOKE ALL ON TABLE public.admin_users FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.admin_audit_logs FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.admin_revoked_tokens FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.booking_driver_intervals FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.booking_dispatch_quarantine FROM PUBLIC, anon, authenticated;

-- Minimum required operational permissions for service_role backend operations
GRANT SELECT, INSERT, UPDATE ON TABLE public.admin_users TO service_role;
GRANT SELECT, INSERT ON TABLE public.admin_audit_logs TO service_role;
GRANT SELECT, INSERT, DELETE ON TABLE public.admin_revoked_tokens TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.booking_driver_intervals TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.booking_dispatch_quarantine TO service_role;

-- ------------------------------------------------------------------------------
-- 9. ROW LEVEL SECURITY (RLS)
-- ------------------------------------------------------------------------------
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_revoked_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_driver_intervals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_dispatch_quarantine ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_policies WHERE tablename = 'admin_users' AND policyname = 'Deny anon auth admin_users') THEN
        CREATE POLICY "Deny anon auth admin_users" ON public.admin_users FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_policies WHERE tablename = 'admin_audit_logs' AND policyname = 'Deny anon auth admin_audit_logs') THEN
        CREATE POLICY "Deny anon auth admin_audit_logs" ON public.admin_audit_logs FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_policies WHERE tablename = 'admin_revoked_tokens' AND policyname = 'Deny anon auth admin_revoked_tokens') THEN
        CREATE POLICY "Deny anon auth admin_revoked_tokens" ON public.admin_revoked_tokens FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_policies WHERE tablename = 'booking_driver_intervals' AND policyname = 'Deny anon auth booking_driver_intervals') THEN
        CREATE POLICY "Deny anon auth booking_driver_intervals" ON public.booking_driver_intervals FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_policies WHERE tablename = 'booking_dispatch_quarantine' AND policyname = 'Deny anon auth booking_dispatch_quarantine') THEN
        CREATE POLICY "Deny anon auth booking_dispatch_quarantine" ON public.booking_dispatch_quarantine FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
    END IF;
END $$;

COMMIT;
