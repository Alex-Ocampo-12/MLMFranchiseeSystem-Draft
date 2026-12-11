"""Development-only integration tests: actual PostgreSQL, mocked email delivery."""
from concurrent.futures import ThreadPoolExecutor
from http.cookies import SimpleCookie
from unittest.mock import patch
from uuid import uuid4

from fastapi import HTTPException, Response

from app.config import get_settings
from app.postgres import get_postgres_connection
from app.schemas.auth import ForgotPasswordRequest
from app.services.password_service import (
    RECOVERY_COOKIE_NAME,
    recovery_request_pending,
    request_password_reset,
)
from app.services.recovery_security import (
    EMAIL_REQUEST_LIMIT,
    IP_REQUEST_LIMIT,
    RATE_WINDOW_SECONDS,
    hash_identifier,
    normalize_client_ip,
)
from app.services.reset_service import consume_recovery_request


RUN_ID = uuid4().hex
PRIMARY_EMAIL = f"qa-{RUN_ID}@example.com"
OTHER_EMAILS = [f"qa-{RUN_ID}-{i}@example.com" for i in range(IP_REQUEST_LIMIT)]
CONCURRENT_EMAIL = f"qa-{RUN_ID}-concurrent@example.com"
STATE_EMAIL = f"qa-{RUN_ID}-state@example.com"
ALL_EMAILS = [PRIMARY_EMAIL, *OTHER_EMAILS, CONCURRENT_EMAIL, STATE_EMAIL]
IP_BASE = ":".join(RUN_ID[i:i + 4] for i in range(0, 16, 4))
IPS = [normalize_client_ip(f"2001:db8:{IP_BASE}::{i}") for i in (1, 2, 3)]
ALL_HASHES = [hash_identifier(v) for v in [*ALL_EMAILS, *IPS]]
passed = 0


def check(condition, description):
    global passed
    if not condition:
        raise AssertionError(description)
    passed += 1
    print(f"[PASS] {description}")


def attempt(email, ip):
    response = Response()
    try:
        result = request_password_reset(
            ForgotPasswordRequest(email=email), response, client_ip=ip
        )
        cookies = SimpleCookie()
        cookies.load(response.headers.get("set-cookie", ""))
        state = cookies[RECOVERY_COOKIE_NAME].value
        return {"status": 202, "success": result.success, "state": state}
    except HTTPException as exc:
        return {
            "status": exc.status_code,
            "detail": exc.detail,
            "headers": exc.headers or {},
            "cookie_set": "set-cookie" in response.headers,
        }


def check_allowed(result):
    check(result["status"] == 202, "Recovery request accepted")
    check(result["success"] is True, "Generic success response")
    check(bool(result["state"]), "Recovery state cookie created")


def check_blocked(result):
    check(result["status"] == 429, "Rate-limited request returns 429")
    check(result["detail"]["code"] == "RECOVERY_RATE_LIMITED", "Rate limit error code")
    retry = int(result["headers"]["Retry-After"])
    check(1 <= retry <= RATE_WINDOW_SECONDS, "Retry-After is within the rate window")
    check(result["detail"]["retry_after_seconds"] == retry, "Retry-After matches JSON")
    check(not result["cookie_set"], "Blocked attempt does not set a new cookie")


def change_state(state, operation):
    # Only update rows created by this test run.
    updates = {
        "invalidate": "invalidated_at = clock_timestamp(), code_verifier = ''",
        # Preserve expires_at > created_at for the existing schema constraint.
        "expire": "created_at = clock_timestamp() - INTERVAL '2 hours', "
                  "expires_at = clock_timestamp() - INTERVAL '1 hour'",
    }
    clause = updates[operation]
    with get_postgres_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                f"UPDATE private.password_recovery_requests SET {clause} "
                "WHERE email = %s AND state_hash = %s",
                (STATE_EMAIL, hash_identifier(state)),
            )
            if cur.rowcount != 1:
                raise AssertionError("Expected exactly one isolated recovery record")


def check_cannot_consume(state, label):
    try:
        consume_recovery_request(state)
    except HTTPException as exc:
        check(exc.status_code == 400, f"{label} rejected during consumption")
    else:
        raise AssertionError(f"{label} should not be consumable")


def run_tests():
    with patch("app.services.password_service._send_recovery_email") as send_email:
        print("\nTEST 1 - EMAIL RATE LIMIT")
        for _ in range(EMAIL_REQUEST_LIMIT):
            check_allowed(attempt(PRIMARY_EMAIL, IPS[0]))
        check_blocked(attempt(PRIMARY_EMAIL, IPS[0]))
        check(send_email.call_count == EMAIL_REQUEST_LIMIT, "Email limit prevents extra provider calls")

        print("\nTEST 2 - IP RATE LIMIT")
        remaining = IP_REQUEST_LIMIT - EMAIL_REQUEST_LIMIT - 1
        for email in OTHER_EMAILS[:remaining]:
            check_allowed(attempt(email, IPS[0]))
        check_blocked(attempt(OTHER_EMAILS[remaining], IPS[0]))
        check(send_email.call_count == IP_REQUEST_LIMIT - 1, "IP limit prevents extra provider calls")

        print("\nTEST 3 - RATE WINDOW EXPIRY")
        with get_postgres_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "UPDATE private.password_recovery_rate_events "
                    "SET created_at = clock_timestamp() - (%s * INTERVAL '1 second') "
                    "WHERE (scope = 'ip' AND key_hash = %s) "
                    "OR (scope = 'email' AND key_hash = %s)",
                    (RATE_WINDOW_SECONDS + 60, hash_identifier(IPS[0]), hash_identifier(PRIMARY_EMAIL)),
                )
        check_allowed(attempt(PRIMARY_EMAIL, IPS[0]))
        check(send_email.call_count == IP_REQUEST_LIMIT, "Allowed after rate window expires")

        print("\nTEST 4 - CONCURRENT EMAIL RATE LIMIT")
        before = send_email.call_count
        count = EMAIL_REQUEST_LIMIT + 2
        with ThreadPoolExecutor(max_workers=count) as pool:
            futures = [pool.submit(attempt, CONCURRENT_EMAIL, IPS[1]) for _ in range(count)]
            results = [f.result() for f in futures]
        allowed = [r for r in results if r["status"] == 202]
        blocked = [r for r in results if r["status"] == 429]
        check(len(allowed) == EMAIL_REQUEST_LIMIT, "Concurrent requests respect email allowance")
        check(len(blocked) == count - EMAIL_REQUEST_LIMIT, "All excess concurrent requests blocked")
        for result in blocked:
            check_blocked(result)
        check(send_email.call_count - before == EMAIL_REQUEST_LIMIT, "Concurrent provider calls stay within allowance")

        print("\nTEST 5 - INVALIDATED, EXPIRED AND CONSUMED RECOVERY STATE")
        states = []
        for _ in range(3):
            result = attempt(STATE_EMAIL, IPS[2])
            check_allowed(result)
            states.append(result["state"])
            check(recovery_request_pending(result["state"]), "Fresh recovery state is pending")

        change_state(states[0], "invalidate")
        check(not recovery_request_pending(states[0]), "Invalidated state is not pending")
        check_cannot_consume(states[0], "Invalidated state")

        change_state(states[1], "expire")
        check(not recovery_request_pending(states[1]), "Expired state is not pending")
        check_cannot_consume(states[1], "Expired state")

        consume_recovery_request(states[2])
        check(not recovery_request_pending(states[2]), "Consumed state is not pending")
        check_cannot_consume(states[2], "Consumed state")
        with get_postgres_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT consumed_at IS NOT NULL AS consumed, "
                    "LENGTH(code_verifier) AS verifier_length "
                    "FROM private.password_recovery_requests WHERE email = %s AND state_hash = %s",
                    (STATE_EMAIL, hash_identifier(states[2])),
                )
                row = cur.fetchone()
        check(row["consumed"] and row["verifier_length"] == 0, "Consumption clears stored verifier")


def cleanup():
    with get_postgres_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM private.password_recovery_requests WHERE email = ANY(%s)", (ALL_EMAILS,))
            cur.execute("DELETE FROM private.password_recovery_rate_events WHERE key_hash = ANY(%s)", (ALL_HASHES,))
    print("Isolated test records cleaned up.")


if __name__ == "__main__":
    if get_settings().APP_ENV != "development":
        raise SystemExit("Refusing to run outside development.")
    if (EMAIL_REQUEST_LIMIT, IP_REQUEST_LIMIT) != (3, 10):
        raise SystemExit("This test expects the current development limits: 3 email / 10 IP.")
    print("PASSWORD RECOVERY SECURITY TEST")
    print("Actual PostgreSQL | Mocked email delivery | No password updates")
    try:
        run_tests()
        print(f"\nTOTAL CHECKS PASSED: {passed}")
    finally:
        cleanup()
