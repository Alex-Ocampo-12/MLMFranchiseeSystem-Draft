
import hashlib
import math

from datetime import timedelta
from ipaddress import ip_address

from fastapi import HTTPException


# ======================================================
# RECOVERY SECURITY CONFIGURATION
# ======================================================

RATE_WINDOW_SECONDS = 15 * 60

EMAIL_REQUEST_LIMIT = 3

IP_REQUEST_LIMIT = 10


# ======================================================
# HASH RATE LIMIT IDENTIFIERS
# ======================================================

def hash_identifier(value: str) -> str:

    return hashlib.sha256(
        value.encode("utf-8")
    ).hexdigest()


# ======================================================
# NORMALIZE CLIENT IP ADDRESS
# ======================================================

def normalize_client_ip(value: str) -> str:

    address = ip_address(
        value.split("%", 1)[0]
    )

    mapped = getattr(
        address,
        "ipv4_mapped",
        None,
    )

    if mapped is not None:
        address = mapped

    return address.compressed


# ======================================================
# ACQUIRE TRANSACTION-LEVEL ADVISORY LOCK
# ======================================================

def lock_identifier(
    cur,
    scope: str,
    value: str,
):

    identifier_hash = hash_identifier(value)

    lock_key = (
        f"mlm:password-recovery:"
        f"{scope}:{identifier_hash}"
    )

    cur.execute(
        """
        SELECT pg_advisory_xact_lock(
            hashtextextended(%s, 0)
        )
        """,
        (lock_key,),
    )

    return identifier_hash


# ======================================================
# SERIALIZE RECOVERY OPERATIONS PER EMAIL
# ======================================================

def lock_recovery_email(cur, email: str):

    normalized_email = email.strip().lower()

    return lock_identifier(
        cur,
        "email",
        normalized_email,
    )


# ======================================================
# CHECK AND CONSUME RATE LIMIT ALLOWANCE
#
# Returns:
#   None = request allowed
#   int  = retry-after seconds
#
# Must run inside a PostgreSQL transaction.
# ======================================================

def consume_rate_allowance(
    cur,
    scope: str,
    value: str,
    limit: int,
) -> int | None:

    identifier_hash = lock_identifier(
        cur,
        scope,
        value,
    )

    cur.execute(
        """
        SELECT
            COUNT(*) AS total,
            MIN(created_at) AS oldest_at,
            clock_timestamp() AS checked_at

        FROM private.password_recovery_rate_events

        WHERE scope = %s

            AND key_hash = %s

            AND created_at >
                clock_timestamp()
                - (%s * INTERVAL '1 second')
        """,
        (
            scope,
            identifier_hash,
            RATE_WINDOW_SECONDS,
        ),
    )

    record = cur.fetchone()

    # ==================================================
    # LIMIT ALREADY REACHED
    # ==================================================

    if record["total"] >= limit:

        available_at = (
            record["oldest_at"]
            + timedelta(
                seconds=RATE_WINDOW_SECONDS
            )
        )

        remaining_seconds = (
            available_at
            - record["checked_at"]
        ).total_seconds()

        return max(
            1,
            math.ceil(remaining_seconds),
        )

    # ==================================================
    # RECORD ALLOWED ATTEMPT
    # ==================================================

    cur.execute(
        """
        INSERT INTO private.password_recovery_rate_events
        (
            scope,
            key_hash
        )

        VALUES (%s, %s)
        """,
        (
            scope,
            identifier_hash,
        ),
    )

    return None


# ======================================================
# RESERVE PASSWORD RECOVERY REQUEST
# ======================================================

def reserve_recovery_request(
    cur,
    email: str,
    client_ip: str,
) -> int | None:

    # Always acquire IP lock before email lock.

    ip_retry_after = consume_rate_allowance(
        cur,
        "ip",
        client_ip,
        IP_REQUEST_LIMIT,
    )

    if ip_retry_after is not None:
        return ip_retry_after

    # IP allowance is consumed even if the email
    # allowance has already been exhausted.

    email_retry_after = consume_rate_allowance(
        cur,
        "email",
        email.strip().lower(),
        EMAIL_REQUEST_LIMIT,
    )

    return email_retry_after


# ======================================================
# RATE LIMIT HTTP RESPONSE
# ======================================================

def recovery_rate_limit_error(
    retry_after: int,
):

    return HTTPException(

        status_code=429,

        detail={
            "code": "RECOVERY_RATE_LIMITED",

            "message": (
                "Too many password recovery requests. "
                "Please try again later."
            ),

            "retry_after_seconds": retry_after,
        },

        headers={
            "Cache-Control": "no-store",

            "Retry-After": str(retry_after),
        },
    )
