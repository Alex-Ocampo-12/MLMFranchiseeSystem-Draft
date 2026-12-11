
BEGIN;

-- =====================================================
-- MLM FRANCHISEE MANAGEMENT SYSTEM
-- Migration: 004_session_management
-- Purpose: Application session management
-- =====================================================

CREATE SCHEMA IF NOT EXISTS private;

CREATE TABLE IF NOT EXISTS private.user_sessions (

    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES public.profiles(id)
        ON DELETE CASCADE,

    supabase_session_id UUID NOT NULL UNIQUE,

    access_token_hash TEXT NOT NULL UNIQUE
        CHECK (LENGTH(access_token_hash) = 64),

    refresh_token_hash TEXT NOT NULL UNIQUE
        CHECK (LENGTH(refresh_token_hash) = 64),

    remember_me BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL
        DEFAULT NOW(),

    expires_at TIMESTAMPTZ NOT NULL,

    last_activity_at TIMESTAMPTZ NOT NULL
        DEFAULT NOW(),

    last_refreshed_at TIMESTAMPTZ,

    revoked_at TIMESTAMPTZ,

    revoked_reason TEXT,

    CHECK (expires_at > created_at)

);

-- =====================================================
-- INDEXES
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id
ON private.user_sessions(user_id);

CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at
ON private.user_sessions(expires_at);

CREATE INDEX IF NOT EXISTS idx_user_sessions_active
ON private.user_sessions(user_id, expires_at)
WHERE revoked_at IS NULL;

-- =====================================================
-- SECURITY
-- =====================================================

ALTER TABLE private.user_sessions
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON SCHEMA private
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON private.user_sessions
FROM PUBLIC, anon, authenticated, service_role;

COMMIT;
