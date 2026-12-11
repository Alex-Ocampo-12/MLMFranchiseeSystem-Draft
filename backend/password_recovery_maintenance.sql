BEGIN;

-- Clear expired PKCE verifiers.
UPDATE private.password_recovery_requests
SET code_verifier = ''
WHERE expires_at <= clock_timestamp()
    AND code_verifier <> '';

-- Clear invalidated PKCE verifiers.
UPDATE private.password_recovery_requests
SET code_verifier = ''
WHERE invalidated_at IS NOT NULL
    AND code_verifier <> '';

-- Remove rate limit events older than seven days.
DELETE FROM private.password_recovery_rate_events
WHERE created_at <
    clock_timestamp() - INTERVAL '7 days';

COMMIT;
