
BEGIN;

-- =====================================================
-- MLM FRANCHISEE MANAGEMENT SYSTEM
-- Migration: 003_login_security
-- Purpose: Persistent login attempt tracking
-- =====================================================

CREATE SCHEMA IF NOT EXISTS private;

CREATE TABLE IF NOT EXISTS private.login_attempts (

    email TEXT PRIMARY KEY,

    failed_attempts INTEGER NOT NULL DEFAULT 0
        CHECK (failed_attempts BETWEEN 0 AND 5),

    locked_until TIMESTAMPTZ,

    last_failed_at TIMESTAMPTZ,

    last_success_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (
        (failed_attempts = 5 AND locked_until IS NOT NULL)
        OR
        (failed_attempts < 5 AND locked_until IS NULL)
    )

);

CREATE INDEX IF NOT EXISTS idx_login_attempts_locked_until
ON private.login_attempts(locked_until);

ALTER TABLE private.login_attempts
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON SCHEMA private
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON private.login_attempts
FROM PUBLIC, anon, authenticated, service_role;

COMMIT;
