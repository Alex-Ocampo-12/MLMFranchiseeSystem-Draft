
import logging

import psycopg

from fastapi import HTTPException

from app.database import get_supabase_admin
from app.postgres import get_postgres_connection

from app.schemas.auth import LogoutResponse

from app.services.session_service import (
    hash_token,
    session_error,
)


logger = logging.getLogger(__name__)


# ======================================================
# REVOKE CURRENT APPLICATION SESSION
# ======================================================

def logout_user_session(
    access_token: str,
) -> LogoutResponse:

    if not access_token:

        raise session_error(
            "ACCESS_TOKEN_REQUIRED",
            "Authentication is required.",
        )

    access_token_hash = hash_token(access_token)

    try:

        with get_postgres_connection() as conn:

            with conn.cursor() as cur:

                cur.execute(
                    "SET LOCAL lock_timeout = '10s'"
                )

                # ======================================
                # 1. FIND AND LOCK CURRENT SESSION
                # ======================================

                cur.execute(
                    """
                    SELECT
                        id,
                        revoked_at

                    FROM private.user_sessions

                    WHERE access_token_hash = %s

                    FOR UPDATE
                    """,
                    (access_token_hash,),
                )

                record = cur.fetchone()

                if not record:

                    raise session_error(
                        "SESSION_NOT_REGISTERED",
                        "Session is not authorized.",
                    )

                # ======================================
                # 2. REVOKE APPLICATION SESSION
                # ======================================

                if record["revoked_at"] is None:

                    cur.execute(
                        """
                        UPDATE private.user_sessions

                        SET
                            revoked_at = clock_timestamp(),

                            revoked_reason = 'USER_LOGOUT',

                            last_activity_at =
                                clock_timestamp()

                        WHERE id = %s

                        RETURNING
                            id,
                            revoked_at
                        """,
                        (record["id"],),
                    )

                    record = cur.fetchone()

        # ==============================================
        # 3. POSTGRESQL TRANSACTION COMMITTED
        # ==============================================

    except HTTPException:

        raise

    except psycopg.Error as exc:

        logger.error(
            "Logout database error: %s | SQLSTATE=%s",
            type(exc).__name__,
            getattr(exc, "sqlstate", None),
        )

        raise HTTPException(
            status_code=503,
            detail={
                "code": "LOGOUT_SERVICE_UNAVAILABLE",
                "message": (
                    "Unable to complete logout. "
                    "Please try again."
                ),
            },
            headers={
                "Cache-Control": "no-store",
            },
        ) from None

    # ==================================================
    # 4. REVOKE SUPABASE SESSION
    # ==================================================

    provider_revoked = False

    try:

        admin = get_supabase_admin()

        admin.auth.admin.sign_out(
            access_token,
            scope="local",
        )

        provider_revoked = True

    except Exception as exc:

        # Application session remains revoked even
        # if Supabase sign-out fails.

        logger.warning(
            "Supabase session revocation failed: %s",
            type(exc).__name__,
        )

    # ==================================================
    # 5. RETURN LOGOUT RESPONSE
    # ==================================================

    logger.info(
        "Application session revoked. "
        "Provider revoked: %s",
        provider_revoked,
    )

    return LogoutResponse(

        success=True,

        message="Logout successful.",

        session_id=str(record["id"]),

        revoked_at=record["revoked_at"],

        provider_revoked=provider_revoked,

    )
