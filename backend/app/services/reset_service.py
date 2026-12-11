import logging
import string

from uuid import UUID

import httpx
import psycopg

from fastapi import HTTPException

from app.config import get_settings
from app.database import get_supabase_admin
from app.postgres import get_postgres_connection

from app.schemas.auth import (
    ResetPasswordRequest,
    ResetPasswordResponse,
)

from app.services.password_service import (
    hash_recovery_state,
)

from app.services.recovery_security import (
    lock_recovery_email,
)


logger = logging.getLogger(__name__)


# ======================================================
# PASSWORD RESET ERROR
# ======================================================

def reset_error(status, code, message):

    return HTTPException(
        status_code=status,
        detail={
            "code": code,
            "message": message,
        },
        headers={
            "Cache-Control": "no-store",
        },
    )


# ======================================================
# PASSWORD COMPLEXITY VALIDATION
# ======================================================

def validate_new_password(password, confirm_password):

    if password != confirm_password:

        raise reset_error(
            422,
            "PASSWORD_MISMATCH",
            "Passwords do not match.",
        )

    if len(password) < 8 or len(password) > 128:

        raise reset_error(
            422,
            "INVALID_PASSWORD_LENGTH",
            "Password must contain 8 to 128 characters.",
        )

    requirements = (
        any(c in string.ascii_uppercase for c in password),
        any(c in string.ascii_lowercase for c in password),
        any(c in string.digits for c in password),
        any(c in string.punctuation for c in password),
    )

    if not all(requirements):

        raise reset_error(
            422,
            "WEAK_PASSWORD",
            "Password must contain uppercase and lowercase "
            "letters, a number, and a special character.",
        )


# ======================================================
# CONSUME ONE-TIME RECOVERY REQUEST
# ======================================================

def consume_recovery_request(recovery_state):

    if not recovery_state or len(recovery_state) > 128:

        raise reset_error(
            400,
            "RECOVERY_REQUEST_NOT_FOUND",
            "Please request a new password reset email.",
        )

    state_hash = hash_recovery_state(recovery_state)

    with get_postgres_connection() as conn:

        with conn.cursor() as cur:

            cur.execute(
                """
                SELECT
                    id,
                    email,
                    code_verifier

                FROM private.password_recovery_requests

                WHERE state_hash = %s

                    AND consumed_at IS NULL
                    AND completed_at IS NULL
                    AND invalidated_at IS NULL
                    AND code_verifier <> ''
                    AND expires_at > clock_timestamp()

                FOR UPDATE
                """,
                (state_hash,),
            )

            record = cur.fetchone()

            if not record:

                raise reset_error(
                    400,
                    "RECOVERY_REQUEST_INVALID",
                    "Recovery request is invalid, "
                    "expired or already used.",
                )

            # Consume the request before exchanging
            # the authorization code.
            #
            # Clear the stored verifier after retrieval.

            cur.execute(
                """
                UPDATE private.password_recovery_requests

                SET
                    consumed_at = clock_timestamp(),
                    code_verifier = ''

                WHERE id = %s
                """,
                (record["id"],),
            )

    return record


# ======================================================
# RESET USER PASSWORD
# ======================================================

def reset_user_password(
    request: ResetPasswordRequest,
    recovery_state: str | None,
) -> ResetPasswordResponse:

    password = request.password.get_secret_value()

    confirm_password = (
        request.confirm_password.get_secret_value()
    )

    authorization_code = request.code.get_secret_value()

    # Validate passwords BEFORE consuming recovery request.

    validate_new_password(
        password,
        confirm_password,
    )

    try:

        authorization_code = str(
            UUID(authorization_code)
        )

    except (ValueError, TypeError):

        raise reset_error(
            400,
            "INVALID_RECOVERY_CODE",
            "Invalid password recovery code.",
        ) from None

    settings = get_settings()

    auth_url = (
        settings.SUPABASE_URL.rstrip("/")
        + "/auth/v1"
    )

    recovery_access_token = None

    password_changed = False
    provider_revoked = False
    reset_completed = False

    try:

        # ==============================================
        # 1. CONSUME RECOVERY REQUEST
        # ==============================================

        recovery = consume_recovery_request(
            recovery_state
        )

        with httpx.Client(
            timeout=20.0,
            follow_redirects=False,
            headers={
                "apikey":
                    settings.SUPABASE_PUBLISHABLE_KEY,
            },
        ) as client:

            # ==========================================
            # 2. EXCHANGE PKCE AUTHORIZATION CODE
            # ==========================================

            exchange = client.post(
                f"{auth_url}/token",

                params={
                    "grant_type": "pkce",
                },

                json={
                    "auth_code": authorization_code,

                    "code_verifier":
                        recovery["code_verifier"],
                },
            )

            if exchange.status_code != 200:

                logger.warning(
                    "Recovery code exchange failed. HTTP=%s",
                    exchange.status_code,
                )

                if exchange.status_code in (
                    400, 401, 403, 404
                ):

                    raise reset_error(
                        400,
                        "INVALID_RECOVERY_CODE",
                        "Recovery code is invalid, "
                        "expired or already used. "
                        "Please request a new reset email.",
                    )

                raise reset_error(
                    503,
                    "RECOVERY_EXCHANGE_FAILED",
                    "Unable to verify recovery code. "
                    "Please request a new reset email.",
                )

            auth_data = exchange.json()

            recovery_access_token = auth_data.get(
                "access_token"
            )

            user = auth_data.get("user") or {}

            user_id = user.get("id")

            recovered_email = (
                user.get("email") or ""
            ).strip().lower()

            if (
                not recovery_access_token
                or not user_id
                or recovered_email != recovery["email"]
            ):

                raise reset_error(
                    400,
                    "RECOVERY_IDENTITY_MISMATCH",
                    "Recovery identity could not be verified.",
                )

            # ==========================================
            # 3. VALIDATE APPLICATION ACCOUNT
            # ==========================================

            with get_postgres_connection() as conn:

                with conn.cursor() as cur:

                    cur.execute(
                        "SET LOCAL lock_timeout = '10s'"
                    )

                    cur.execute(
                        """
                        SET LOCAL
                        idle_in_transaction_session_timeout
                        = '60s'
                        """
                    )

                    # Serialize password resets and new recovery requests
                    # for the same normalized email.
                    lock_recovery_email(cur, recovered_email)

                    # Recheck after obtaining the email lock. Another reset
                    # may have invalidated this consumed request while the
                    # provider authorization code was being exchanged.
                    cur.execute(
                        """
                        SELECT id
                        FROM private.password_recovery_requests
                        WHERE id = %s
                            AND consumed_at IS NOT NULL
                            AND completed_at IS NULL
                            AND invalidated_at IS NULL
                            AND expires_at > clock_timestamp()
                        FOR UPDATE
                        """,
                        (recovery["id"],),
                    )

                    if not cur.fetchone():
                        raise reset_error(
                            400,
                            "RECOVERY_REQUEST_INVALIDATED",
                            "Recovery request is invalid or expired. "
                            "Please request a new password reset email.",
                        )

                    # Serialize with regular login requests.

                    cur.execute(
                        """
                        INSERT INTO private.login_attempts
                            (email)

                        VALUES (%s)

                        ON CONFLICT (email) DO NOTHING
                        """,
                        (recovered_email,),
                    )

                    cur.execute(
                        """
                        SELECT email
                        FROM private.login_attempts
                        WHERE email = %s
                        FOR UPDATE
                        """,
                        (recovered_email,),
                    )

                    cur.execute(
                        """
                        SELECT
                            p.active,

                            LOWER(u.email) AS email,

                            COALESCE(
                                u.banned_until >
                                    clock_timestamp(),
                                FALSE
                            ) AS user_banned

                        FROM public.profiles p

                        JOIN auth.users u
                            ON u.id = p.id

                        WHERE p.id = %s
                        """,
                        (user_id,),
                    )

                    profile = cur.fetchone()

                    if (
                        not profile
                        or not profile["active"]
                        or profile["user_banned"]
                        or profile["email"] != recovered_email
                    ):

                        raise reset_error(
                            403,
                            "ACCOUNT_NOT_ELIGIBLE",
                            "Account is not eligible for "
                            "password recovery. Please contact "
                            "your administrator.",
                        )

                    # ==================================
                    # 4. UPDATE SUPABASE PASSWORD
                    # ==================================

                    update = client.put(

                        f"{auth_url}/user",

                        headers={
                            "Authorization": (
                                "Bearer "
                                + recovery_access_token
                            ),
                        },

                        json={
                            "password": password,
                        },
                    )

                    if update.status_code != 200:

                        logger.warning(
                            "Password update rejected. HTTP=%s",
                            update.status_code,
                        )

                        raise reset_error(
                            400 if update.status_code < 500
                            and update.status_code != 429
                            else 503,

                            "PASSWORD_UPDATE_FAILED",

                            "Unable to update password. "
                            "Please request a new reset email.",
                        )

                    password_changed = True

                    # ==================================
                    # 5. REVOKE APPLICATION SESSIONS
                    # ==================================

                    cur.execute(
                        """
                        UPDATE private.user_sessions

                        SET
                            revoked_at = clock_timestamp(),

                            revoked_reason = 'PASSWORD_RESET'

                        WHERE user_id = %s

                            AND revoked_at IS NULL
                        """,
                        (user_id,),
                    )

                    revoked_sessions = cur.rowcount

                    # ==================================
                    # 6. RESET FAILED LOGIN ATTEMPTS
                    # ==================================

                    cur.execute(
                        """
                        UPDATE private.login_attempts

                        SET
                            failed_attempts = 0,

                            locked_until = NULL,

                            updated_at = clock_timestamp()

                        WHERE email = %s
                        """,
                        (recovered_email,),
                    )

                    # ==================================
                    # 7. COMPLETE RECOVERY REQUEST
                    # ==================================

                    cur.execute(
                        """
                        UPDATE
                            private.password_recovery_requests

                        SET
                            completed_at = clock_timestamp()

                        WHERE id = %s
                        """,
                        (recovery["id"],),
                    )

                    # Invalidate all other incomplete recovery requests
                    # for this email, including consumed-but-incomplete
                    # requests. Preserve their audit history.
                    cur.execute(
                        """
                        UPDATE private.password_recovery_requests
                        SET
                            invalidated_at = clock_timestamp(),
                            code_verifier = ''
                        WHERE email = %s
                            AND id <> %s
                            AND completed_at IS NULL
                            AND invalidated_at IS NULL
                        """,
                        (recovered_email, recovery["id"]),
                    )

                    invalidated_requests = cur.rowcount

                    # ==================================
                    # 8. REVOKE SUPABASE SESSIONS
                    # ==================================

                    try:

                        admin = get_supabase_admin()

                        admin.auth.admin.sign_out(
                            recovery_access_token,
                            scope="global",
                        )

                        provider_revoked = True

                    except Exception as exc:

                        logger.warning(
                            "Provider session revocation "
                            "not confirmed: %s",
                            type(exc).__name__,
                        )

            # PostgreSQL transaction committed.

            reset_completed = True

        logger.info(
            "Password reset completed. "
            "Application sessions revoked: %s | "
            "Outstanding recovery requests invalidated: %s",
            revoked_sessions,
            invalidated_requests,
        )

        return ResetPasswordResponse(

            success=True,

            message=(
                "Password reset successfully. "
                "Please log in using your new password."
            ),

            revoked_sessions=revoked_sessions,

            provider_revoked=provider_revoked,

        )

    except HTTPException:

        raise

    except (psycopg.Error, httpx.RequestError) as exc:

        logger.error(
            "Password reset service error: %s | "
            "Password changed: %s",
            type(exc).__name__,
            password_changed,
        )

        raise reset_error(
            503,
            "PASSWORD_RESET_UNCERTAIN",
            "Password reset could not be fully confirmed. "
            "Please contact your administrator.",
        ) from None

    except Exception as exc:

        logger.error(
            "Unexpected password reset error: %s",
            type(exc).__name__,
        )

        raise reset_error(
            503,
            "PASSWORD_RESET_FAILED",
            "Unable to complete password reset. "
            "Please contact your administrator.",
        ) from None

    finally:

        # Clean up a temporary recovery session
        # if processing fails after code exchange.

        if (
            recovery_access_token
            and not reset_completed
            and not provider_revoked
        ):

            try:

                admin = get_supabase_admin()

                admin.auth.admin.sign_out(
                    recovery_access_token,
                    scope=(
                        "global"
                        if password_changed
                        else "local"
                    ),
                )

            except Exception:

                logger.warning(
                    "Recovery session cleanup failed."
                )
