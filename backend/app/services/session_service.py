import psycopg

from app.database import get_supabase_client
from app.postgres import get_postgres_connection

from app.schemas.auth import (
    UserResponse,
    SessionValidationResponse,
)
import base64
import hashlib
import json
import logging

from uuid import UUID

from fastapi import HTTPException

from app.schemas.auth import (
    LoginRequest,
    LoginResponse,
)


logger = logging.getLogger(__name__)


# ======================================================
# SESSION CONFIGURATION
# ======================================================

STANDARD_SESSION_SECONDS = 8 * 60 * 60

REMEMBER_ME_SESSION_SECONDS = 30 * 24 * 60 * 60


# ======================================================
# TOKEN HASHING
# ======================================================

def hash_token(token: str) -> str:

    return hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()


# ======================================================
# EXTRACT SUPABASE SESSION ID
# ======================================================

def extract_supabase_session_id(access_token: str) -> str:

    # Only decode tokens received directly from a
    # successful Supabase authentication response.
    #
    # JWT decoding is not signature validation.

    try:

        parts = access_token.split(".")

        if len(parts) != 3:
            raise ValueError("Invalid token format")

        payload = parts[1]

        payload += "=" * (-len(payload) % 4)

        decoded_payload = base64.urlsafe_b64decode(
            payload
        )

        claims = json.loads(decoded_payload)

        session_id = claims["session_id"]

        return str(UUID(session_id))

    except Exception:

        logger.error(
            "Unable to extract Supabase session ID."
        )

        raise HTTPException(
            status_code=503,
            detail={
                "code": "SESSION_CREATION_FAILED",
                "message": (
                    "Unable to establish user session. "
                    "Please try again."
                ),
            },
            headers={
                "Cache-Control": "no-store",
            },
        ) from None


# ======================================================
# REGISTER APPLICATION SESSION
# ======================================================

def register_login_session(
    cur,
    request: LoginRequest,
    result: LoginResponse,
) -> LoginResponse:

    session = result.session

    # ==================================================
    # 1. GET SUPABASE SESSION ID
    # ==================================================

    supabase_session_id = extract_supabase_session_id(
        session.access_token
    )

    # ==================================================
    # 2. DETERMINE SESSION DURATION
    # ==================================================

    if request.remember_me:

        duration_seconds = REMEMBER_ME_SESSION_SECONDS

    else:

        duration_seconds = STANDARD_SESSION_SECONDS

    # ==================================================
    # 3. HASH TOKENS
    # ==================================================

    access_token_hash = hash_token(
        session.access_token
    )

    refresh_token_hash = hash_token(
        session.refresh_token
    )

    # ==================================================
    # 4. INSERT APPLICATION SESSION
    # ==================================================

    cur.execute(
        """
        INSERT INTO private.user_sessions (

            user_id,
            supabase_session_id,
            access_token_hash,
            refresh_token_hash,
            remember_me,
            expires_at

        )

        VALUES (

            %s,
            %s,
            %s,
            %s,
            %s,

            clock_timestamp()
                + (%s * INTERVAL '1 second')

        )

        RETURNING
            id,
            expires_at,
            remember_me
        """,
        (
            result.user.id,
            supabase_session_id,
            access_token_hash,
            refresh_token_hash,
            request.remember_me,
            duration_seconds,
        ),
    )

    record = cur.fetchone()

    if not record:

        raise HTTPException(
            status_code=503,
            detail={
                "code": "SESSION_CREATION_FAILED",
                "message": (
                    "Unable to establish user session. "
                    "Please try again."
                ),
            },
        )

    # ==================================================
    # 5. UPDATE LOGIN RESPONSE
    # ==================================================

    session.session_id = str(record["id"])

    session.session_expires_at = record["expires_at"]

    session.remember_me = record["remember_me"]

    return result


# ======================================================
# INVALID SESSION RESPONSE
# ======================================================

def session_error(code: str, message: str):

    return HTTPException(
        status_code=401,
        detail={
            "code": code,
            "message": message,
        },
        headers={
            "WWW-Authenticate": "Bearer",
            "Cache-Control": "no-store",
        },
    )


# ======================================================
# VALIDATE APPLICATION SESSION
# ======================================================

def validate_session(
    access_token: str,
) -> SessionValidationResponse:

    try:

        # ==============================================
        # 1. VERIFY SUPABASE ACCESS TOKEN
        # ==============================================

        client = get_supabase_client()

        response = client.auth.get_user(
            access_token
        )

        if not response or not response.user:

            raise session_error(
                "INVALID_ACCESS_TOKEN",
                "Invalid or expired access token.",
            )

        user = response.user

        supabase_session_id = extract_supabase_session_id(
            access_token
        )

        access_token_hash = hash_token(
            access_token
        )

        # ==============================================
        # 2. RETRIEVE REGISTERED APPLICATION SESSION
        # ==============================================

        with get_postgres_connection() as conn:

            with conn.cursor() as cur:

                cur.execute(
                    """
                    SELECT
                        s.id,
                        s.user_id,
                        s.remember_me,
                        s.expires_at,
                        s.revoked_at,

                        s.expires_at <= clock_timestamp()
                            AS session_expired,

                        p.name,
                        p.active,
                        p.role_id,
                        p.access_mode,
                        p.custom_access,

                        r.name AS role_name,
                        r.access AS role_access,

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

                    WHERE s.access_token_hash = %s

                        AND s.user_id = %s

                        AND s.supabase_session_id = %s

                    FOR UPDATE OF s

                    """,
                    (
                        access_token_hash,
                        str(user.id),
                        supabase_session_id,
                    ),
                )

                record = cur.fetchone()

                # ======================================
                # 3. CHECK SESSION REGISTRATION
                # ======================================

                if not record:

                    raise session_error(
                        "SESSION_NOT_REGISTERED",
                        "Session is not authorized. "
                        "Please log in again.",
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

                if record["session_expired"]:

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
                # 7. CHECK ROLE AND PERMISSIONS
                # ======================================

                if record["role_name"] is None:

                    raise HTTPException(
                        status_code=403,
                        detail={
                            "code": "ROLE_NOT_ASSIGNED",
                            "message": (
                                "Account permissions "
                                "are not configured."
                            ),
                        },
                    )

                if record["access_mode"] == "custom":

                    permissions = record["custom_access"]

                else:

                    permissions = record["role_access"]

                # ======================================
                # 8. UPDATE LAST ACTIVITY
                # ======================================

                cur.execute(
                    """
                    UPDATE private.user_sessions

                    SET last_activity_at =
                        clock_timestamp()

                    WHERE id = %s
                    """,
                    (record["id"],),
                )

                # ======================================
                # 9. PREPARE RESPONSE
                # ======================================

                result = SessionValidationResponse(

                    success=True,

                    message="Session is valid.",

                    user=UserResponse(
                        id=str(user.id),
                        name=record["name"],
                        email=user.email,
                        role=record["role_name"],
                        roleId=record["role_id"],
                        access=permissions,
                        accessMode=record["access_mode"],
                        active=record["active"],
                    ),

                    session_id=str(record["id"]),

                    session_expires_at=record["expires_at"],

                    remember_me=record["remember_me"],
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
            "Session database error: %s | SQLSTATE=%s",
            type(exc).__name__,
            getattr(exc, "sqlstate", None),
        )

        raise HTTPException(
            status_code=503,
            detail={
                "code": "SESSION_SERVICE_UNAVAILABLE",
                "message": (
                    "Session validation is temporarily "
                    "unavailable. Please try again."
                ),
            },
        ) from None

    # ==================================================
    # HANDLE SUPABASE AUTH ERRORS
    # ==================================================

    except Exception as exc:

        error_code = getattr(exc, "code", None)
        error_status = getattr(exc, "status", None)

        if (
            error_status in (400, 401, 403, 404)
            or error_code in (
                "bad_jwt",
                "invalid_jwt",
                "jwt_expired",
                "session_not_found",
                "session_expired",
                "user_not_found",
                "user_banned",
            )
        ):

            raise session_error(
                "INVALID_ACCESS_TOKEN",
                "Invalid or expired access token.",
            ) from None

        logger.error(
            "Session validation failed: %s",
            type(exc).__name__,
        )

        raise HTTPException(
            status_code=503,
            detail={
                "code": "SESSION_VALIDATION_FAILED",
                "message": (
                    "Unable to validate your session. "
                    "Please try again."
                ),
            },
        ) from None
