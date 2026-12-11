
BEGIN;

-- =====================================================
-- 1. RECOVERY REQUEST INVALIDATION
-- =====================================================

ALTER TABLE private.password_recovery_requests
ADD COLUMN IF NOT EXISTS invalidated_at TIMESTAMPTZ;


CREATE INDEX IF NOT EXISTS idx_recovery_pending_email
ON private.password_recovery_requests (email)
WHERE completed_at IS NULL
  AND invalidated_at IS NULL;


-- =====================================================
-- 2. PASSWORD RECOVERY RATE LIMIT EVENTS
-- =====================================================

CREATE TABLE IF NOT EXISTS
private.password_recovery_rate_events
(
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    scope TEXT NOT NULL
        CHECK (scope IN ('email', 'ip')),

    key_hash TEXT NOT NULL
        CHECK (LENGTH(key_hash) = 64),

    created_at TIMESTAMPTZ NOT NULL
        DEFAULT clock_timestamp()
);


CREATE INDEX IF NOT EXISTS idx_recovery_rate_lookup
ON private.password_recovery_rate_events
(
    scope,
    key_hash,
    created_at
);


CREATE INDEX IF NOT EXISTS idx_recovery_rate_created
ON private.password_recovery_rate_events
(
    created_at
);


-- =====================================================
-- 3. RESTRICT DATABASE ACCESS
-- =====================================================

ALTER TABLE private.password_recovery_rate_events
ENABLE ROW LEVEL SECURITY;


REVOKE ALL
ON TABLE private.password_recovery_rate_events
FROM PUBLIC, anon, authenticated, service_role;


-- =====================================================
-- 4. INVALIDATE HISTORICAL RECOVERY REQUESTS
--
-- Preserve audit records, but invalidate requests
-- created before a subsequent successful password reset.
-- =====================================================

UPDATE private.password_recovery_requests AS pending

SET
    invalidated_at = clock_timestamp(),
    code_verifier = ''

WHERE pending.completed_at IS NULL

    AND pending.invalidated_at IS NULL

    AND EXISTS (

        SELECT 1

        FROM private.password_recovery_requests AS completed

        WHERE completed.email = pending.email

            AND completed.completed_at IS NOT NULL

            AND completed.completed_at >= pending.created_at

    );


-- =====================================================
-- 5. CLEAR EXPIRED PKCE VERIFIERS
-- =====================================================

UPDATE private.password_recovery_requests

SET code_verifier = ''

WHERE expires_at <= clock_timestamp()

    AND code_verifier <> '';


COMMIT;
