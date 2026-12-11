
import logging
import math

import psycopg

from fastapi import HTTPException

from app.postgres import get_postgres_connection

from app.services.session_service import (
    register_login_session,
)


logger = logging.getLogger(__name__)


# ======================================================
# LOGIN SECURITY CONFIGURATION
# ======================================================

MAX_FAILED_ATTEMPTS = 5

LOCKOUT_SECONDS = 15 * 60


# ======================================================
# ACCOUNT LOCKED RESPONSE
# ======================================================

def locked_error(retry_after):

    retry_after = max(1, math.ceil(retry_after))

    return HTTPException(
        status_code=429,
        detail={
            "code": "ACCOUNT_LOCKED",
            "message": (
                "Too many failed login attempts. "
                "Please try again later."
            ),
            "retry_after_seconds": retry_after,
        },
        headers={
            "Retry-After": str(retry_after),
            "Cache-Control": "no-store",
        },
    )


# ======================================================
# AUTHENTICATION WITH LOGIN LOCKOUT
# ======================================================

def authenticate_with_lockout(request, authenticate):

    email = str(request.email).strip().lower()

    pending_error = None
    result = None

    try:

        with get_postgres_connection() as conn:

            with conn.cursor() as cur:

                cur.execute(
                    "SET LOCAL lock_timeout = '10s'"
                )

                cur.execute(
                    "SET LOCAL "
                    "idle_in_transaction_session_timeout = '60s'"
                )

                # ======================================
                # 1. INITIALIZE LOGIN ATTEMPT RECORD
                # ======================================

                cur.execute(
                    """
                    INSERT INTO private.login_attempts (
                        email
                    )
                    VALUES (%s)
                    ON CONFLICT (email) DO NOTHING
                    """,
                    (email,),
                )

                # ======================================
                # 2. LOCK RECORD FOR CONCURRENT REQUESTS
                # ======================================

                cur.execute(
                    """
                    SELECT
                        failed_attempts,
                        locked_until
                    FROM private.login_attempts
                    WHERE email = %s
                    FOR UPDATE
                    """,
                    (email,),
                )

                record = cur.fetchone()

                failed_attempts = record["failed_attempts"]

                locked_until = record["locked_until"]

                cur.execute(
                    "SELECT clock_timestamp() AS current_time"
                )

                current_time = cur.fetchone()["current_time"]

                # ======================================
                # 3. CHECK EXISTING LOCKOUT
                # ======================================

                if locked_until is not None:

                    if locked_until > current_time:

                        remaining = (
                            locked_until - current_time
                        ).total_seconds()

                        pending_error = locked_error(
                            remaining
                        )

                    else:

                        # Existing lockout has expired.

                        failed_attempts = 0

                        cur.execute(
                            """
                            UPDATE private.login_attempts
                            SET
                                failed_attempts = 0,
                                locked_until = NULL,
                                updated_at = clock_timestamp()
                            WHERE email = %s
                            """,
                            (email,),
                        )

                # ======================================
                # 4. AUTHENTICATE USER
                # ======================================

                if pending_error is None:

                    try:

                        result = authenticate(request)

                    except HTTPException as exc:

                        detail = exc.detail

                        is_failed_login = (
                            exc.status_code == 401
                            and isinstance(detail, dict)
                            and detail.get("code")
                            == "INVALID_CREDENTIALS"
                        )

                        if is_failed_login:

                            failed_attempts += 1

                            # ==========================
                            # 5. ACCOUNT LOCKOUT
                            # ==========================

                            if (
                                failed_attempts
                                >= MAX_FAILED_ATTEMPTS
                            ):

                                cur.execute(
                                    """
                                    UPDATE private.login_attempts
                                    SET
                                        failed_attempts = %s,

                                        locked_until =
                                            clock_timestamp()
                                            + (
                                                %s *
                                                INTERVAL '1 second'
                                            ),

                                        last_failed_at =
                                            clock_timestamp(),

                                        updated_at =
                                            clock_timestamp()

                                    WHERE email = %s
                                    """,
                                    (
                                        MAX_FAILED_ATTEMPTS,
                                        LOCKOUT_SECONDS,
                                        email,
                                    ),
                                )

                                pending_error = locked_error(
                                    LOCKOUT_SECONDS
                                )

                            else:

                                cur.execute(
                                    """
                                    UPDATE private.login_attempts
                                    SET
                                        failed_attempts = %s,

                                        last_failed_at =
                                            clock_timestamp(),

                                        updated_at =
                                            clock_timestamp()

                                    WHERE email = %s
                                    """,
                                    (
                                        failed_attempts,
                                        email,
                                    ),
                                )

                                pending_error = HTTPException(
                                    status_code=401,
                                    detail={
                                        "code":
                                            "INVALID_CREDENTIALS",

                                        "message": (
                                            "Incorrect email "
                                            "or password."
                                        ),

                                        "attempts_remaining": (
                                            MAX_FAILED_ATTEMPTS
                                            - failed_attempts
                                        ),
                                    },
                                    headers={
                                        "Cache-Control": "no-store",
                                    },
                                )

                        else:

                            # Do not count other account
                            # restrictions, service failures
                            # or native rate limits as
                            # incorrect password attempts.

                            pending_error = exc

                    else:

                        # ==============================
                        # 6. SUCCESSFUL LOGIN
                        # ==============================

                        cur.execute(
                            """
                            UPDATE private.login_attempts
                            SET
                                failed_attempts = 0,
                                locked_until = NULL,

                                last_success_at =
                                    clock_timestamp(),

                                updated_at =
                                    clock_timestamp()

                            WHERE email = %s
                            """,
                            (email,),
                        )

                        # ==============================
                        # 7. REGISTER USER SESSION
                        # ==============================

                        result = register_login_session(
                            cur,
                            request,
                            result,
                        )

        # PostgreSQL transaction committed successfully.
        #
        # HTTP errors are raised outside the transaction
        # to preserve failed login attempt records.

    except psycopg.Error as exc:

        logger.error(
            "Login security database error: %s | SQLSTATE=%s",
            type(exc).__name__,
            getattr(exc, "sqlstate", None),
        )

        raise HTTPException(
            status_code=503,
            detail={
                "code": "LOGIN_SECURITY_UNAVAILABLE",
                "message": (
                    "Login service is temporarily unavailable. "
                    "Please try again later."
                ),
            },
            headers={
                "Cache-Control": "no-store",
            },
        ) from None

    # ==================================================
    # 8. RETURN AUTHENTICATION RESULT
    # ==================================================

    if pending_error is not None:

        raise pending_error

    logger.info(
        "Application login session registered successfully."
    )

    return result
