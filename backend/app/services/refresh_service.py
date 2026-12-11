
import logging

import psycopg

from fastapi import HTTPException

from app.database import get_supabase_client
from app.postgres import get_postgres_connection

from app.schemas.auth import (
    RefreshRequest,
    RefreshResponse,
    SessionResponse,
)

from app.services.session_service import (
    hash_token,
    extract_supabase_session_id,
    session_error,
)


logger = logging.getLogger(__name__)


# ======================================================
# REFRESH APPLICATION SESSION
# ======================================================

def refresh_user_session(
    request: RefreshRequest,
) -> RefreshResponse:

    refresh_token = (
        request.refresh_token.get_secret_value()
    )

    if not refresh_token:

        raise session_error(
            "REFRESH_TOKEN_REQUIRED",
            "Refresh token is required.",
        )

    refresh_token_hash = hash_token(refresh_token)

    try:

        with get_postgres_connection() as conn:

            with conn.cursor() as cur:

                # ======================================
                # 1. TRANSACTION CONFIGURATION
                # ======================================

                cur.execute(
                    "SET LOCAL lock_timeout = '10s'"
                )

                cur.execute(
                    "SET LOCAL "
                    "idle_in_transaction_session_timeout = '60s'"
                )

                # ======================================
                # 2. FIND AND LOCK APPLICATION SESSION
                # ======================================

                cur.execute(
                    """
                    SELECT
                        s.id,
                        s.user_id,
                        s.supabase_session_id,
                        s.remember_me,
                        s.expires_at,
                        s.revoked_at,

                        p.active,

                        r.id AS assigned_role,

                        COALESCE(
                            u.banned_until > clock_timestamp(),
                            FALSE
                        ) AS user_banned

                    FROM private.user_sessions s

                    JOIN public.profiles p
                        ON p.id = s.user_id

                    JOIN auth.users u
                        ON u.id = s.user_id

                    LEFT JOIN public.roles r
                        ON r.id = p.role_id

                    WHERE s.refresh_token_hash = %s

                    FOR UPDATE OF s
                    """,
                    (refresh_token_hash,),
                )

                record = cur.fetchone()

                # ======================================
                # 3. VALIDATE SESSION REGISTRATION
                # ======================================

                if not record:

                    raise session_error(
                        "INVALID_REFRESH_TOKEN",
                        "Invalid or previously used "
                        "refresh token. Please log in again.",
                    )

                # ======================================
                # 4. CHECK SESSION REVOCATION
                # ======================================

                if record["revoked_at"] is not None:

                    raise session_error(
                        "SESSION_REVOKED",
                        "Your session has been revoked. "
                        "Please log in again.",
                    )

                # ======================================
                # 5. CHECK APPLICATION EXPIRATION
                # ======================================

                cur.execute(
                    "SELECT clock_timestamp() AS current_time"
                )

                current_time = (
                    cur.fetchone()["current_time"]
                )

                if record["expires_at"] <= current_time:

                    raise session_error(
                        "SESSION_EXPIRED",
                        "Your session has expired. "
                        "Please log in again.",
                    )

                # ======================================
                # 6. CHECK ACCOUNT STATUS
                # ======================================

                if (
                    not record["active"]
                    or record["user_banned"]
                ):

                    raise HTTPException(
                        status_code=403,
                        detail={
                            "code": "ACCOUNT_INACTIVE",
                            "message": (
                                "Your account is inactive "
                                "or restricted. Please "
                                "contact your administrator."
                            ),
                        },
                        headers={
                            "Cache-Control": "no-store",
                        },
                    )

                # ======================================
                # 7. CHECK ROLE ASSIGNMENT
                # ======================================

                if record["assigned_role"] is None:

                    raise HTTPException(
                        status_code=403,
                        detail={
                            "code": "ROLE_NOT_ASSIGNED",
                            "message": (
                                "Account permissions "
                                "are not configured."
                            ),
                        },
                        headers={
                            "Cache-Control": "no-store",
                        },
                    )

                # ======================================
                # 8. REFRESH SUPABASE SESSION
                # ======================================

                client = get_supabase_client()

                auth_response = (
                    client.auth.refresh_session(
                        refresh_token
                    )
                )

                if (
                    not auth_response
                    or not auth_response.session
                    or not auth_response.user
                ):

                    raise session_error(
                        "REFRESH_SESSION_FAILED",
                        "Unable to refresh your session. "
                        "Please log in again.",
                    )

                new_session = auth_response.session
                user = auth_response.user

                # ======================================
                # 9. VERIFY USER AND SESSION IDENTITY
                # ======================================

                new_supabase_session_id = (
                    extract_supabase_session_id(
                        new_session.access_token
                    )
                )

                if (
                    str(user.id)
                    != str(record["user_id"])

                    or new_supabase_session_id
                    != str(record["supabase_session_id"])
                ):

                    logger.error(
                        "Refresh session identity mismatch."
                    )

                    raise session_error(
                        "SESSION_MISMATCH",
                        "Session validation failed. "
                        "Please log in again.",
                    )

                # ======================================
                # 10. HASH RENEWED TOKENS
                # ======================================

                new_access_token_hash = hash_token(
                    new_session.access_token
                )

                new_refresh_token_hash = hash_token(
                    new_session.refresh_token
                )

                # Require refresh-token rotation.

                if (
                    new_refresh_token_hash
                    == refresh_token_hash
                ):

                    raise session_error(
                        "TOKEN_ROTATION_FAILED",
                        "Unable to renew your session. "
                        "Please log in again.",
                    )

                # ======================================
                # 11. UPDATE REGISTERED TOKEN HASHES
                # ======================================

                cur.execute(
                    """
                    UPDATE private.user_sessions

                    SET
                        access_token_hash = %s,

                        refresh_token_hash = %s,

                        last_refreshed_at =
                            clock_timestamp(),

                        last_activity_at =
                            clock_timestamp()

                    WHERE id = %s

                        AND revoked_at IS NULL

                        AND expires_at > clock_timestamp()

                    RETURNING
                        id,
                        expires_at,
                        remember_me
                    """,
                    (
                        new_access_token_hash,
                        new_refresh_token_hash,
                        record["id"],
                    ),
                )

                updated_record = cur.fetchone()

                if not updated_record:

                    raise session_error(
                        "SESSION_EXPIRED",
                        "Your session has expired. "
                        "Please log in again.",
                    )

                # ======================================
                # 12. PREPARE REFRESH RESPONSE
                # ======================================

                result = RefreshResponse(

                    success=True,

                    message=(
                        "Session refreshed successfully."
                    ),

                    session=SessionResponse(

                        access_token=(
                            new_session.access_token
                        ),

                        refresh_token=(
                            new_session.refresh_token
                        ),

                        token_type="bearer",

                        expires_in=(
                            new_session.expires_in
                        ),

                        session_id=str(
                            updated_record["id"]
                        ),

                        session_expires_at=(
                            updated_record["expires_at"]
                        ),

                        remember_me=(
                            updated_record["remember_me"]
                        ),

                    ),
                )

        # PostgreSQL transaction committed.

        logger.info(
            "Application session refreshed successfully."
        )

        return result

    # ==================================================
    # HANDLE APPLICATION ERRORS
    # ==================================================

    except HTTPException:

        raise

    # ==================================================
    # HANDLE POSTGRESQL ERRORS
    # ==================================================

    except psycopg.Error as exc:

        logger.error(
            "Refresh database error: %s | SQLSTATE=%s",
            type(exc).__name__,
            getattr(exc, "sqlstate", None),
        )

        raise HTTPException(
            status_code=503,
            detail={
                "code": "REFRESH_SERVICE_UNAVAILABLE",
                "message": (
                    "Session refresh is temporarily "
                    "unavailable. Please try again."
                ),
            },
            headers={
                "Cache-Control": "no-store",
            },
        ) from None

    # ==================================================
    # HANDLE SUPABASE AUTH ERRORS
    # ==================================================

    except Exception as exc:

        error_code = getattr(exc, "code", None)

        error_status = getattr(exc, "status", None)

        # Native Supabase rate limit.

        if (
            error_status == 429
            or error_code == "over_request_rate_limit"
        ):

            raise HTTPException(
                status_code=429,
                detail={
                    "code": "RATE_LIMIT_EXCEEDED",
                    "message": (
                        "Too many requests. "
                        "Please try again later."
                    ),
                },
                headers={
                    "Cache-Control": "no-store",
                },
            ) from None

        # Invalid, expired or revoked provider session.

        if (
            error_status in (400, 401, 403, 404)

            or error_code in (
                "refresh_token_not_found",
                "refresh_token_already_used",
                "session_not_found",
                "session_expired",
                "user_not_found",
                "bad_jwt",
            )
        ):

            raise session_error(
                "INVALID_REFRESH_TOKEN",
                "Invalid or expired refresh token. "
                "Please log in again.",
            ) from None

        # Unexpected service failure.

        logger.error(
            "Session refresh failed: %s",
            type(exc).__name__,
        )

        raise HTTPException(
            status_code=503,
            detail={
                "code": "SESSION_REFRESH_FAILED",
                "message": (
                    "Unable to refresh your session. "
                    "Please try again later."
                ),
            },
            headers={
                "Cache-Control": "no-store",
            },
        ) from None
