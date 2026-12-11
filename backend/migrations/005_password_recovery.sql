
BEGIN;

-- =====================================================
-- MLM FRANCHISEE MANAGEMENT SYSTEM
-- Migration: 005_password_recovery
-- Purpose: Secure PKCE password recovery
-- =====================================================

CREATE TABLE IF NOT EXISTS private.password_recovery_requests (

    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    email TEXT NOT NULL,

    state_hash TEXT NOT NULL UNIQUE
        CHECK (LENGTH(state_hash) = 64),

    code_verifier TEXT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    expires_at TIMESTAMPTZ NOT NULL,

    consumed_at TIMESTAMPTZ,

    completed_at TIMESTAMPTZ,

    CHECK (expires_at > created_at),

    CHECK (
        completed_at IS NULL
        OR consumed_at IS NOT NULL
    )

);

CREATE INDEX IF NOT EXISTS idx_password_recovery_email
ON private.password_recovery_requests(email);

CREATE INDEX IF NOT EXISTS idx_password_recovery_expiry
ON private.password_recovery_requests(expires_at);

-- =====================================================
-- SECURITY
-- =====================================================

ALTER TABLE private.password_recovery_requests
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON private.password_recovery_requests
FROM PUBLIC, anon, authenticated, service_role;

COMMIT;
