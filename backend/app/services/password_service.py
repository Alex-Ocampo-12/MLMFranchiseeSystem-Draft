
import base64
import hashlib
import logging
import secrets

import httpx
import psycopg

from fastapi import HTTPException, Response

from app.config import get_settings
from app.postgres import get_postgres_connection

from app.schemas.auth import (
    ForgotPasswordRequest,
    ForgotPasswordResponse,
)

from app.services.recovery_security import (
    normalize_client_ip,
    reserve_recovery_request,
    recovery_rate_limit_error,
)


logger = logging.getLogger(__name__)


# ======================================================
# PASSWORD RECOVERY CONFIGURATION
# ======================================================

RECOVERY_REQUEST_SECONDS = 60 * 60

RECOVERY_COOKIE_NAME = "mlm_recovery_state"

RECOVERY_COOKIE_PATH = "/api/v1/auth"


# ======================================================
# HASH RECOVERY STATE
# ======================================================

def hash_recovery_state(state: str) -> str:

    return hashlib.sha256(
        state.encode("utf-8")
    ).hexdigest()


# ======================================================
# GENERATE PKCE CREDENTIALS
# ======================================================

def generate_pkce_credentials():

    code_verifier = secrets.token_urlsafe(64)

    digest = hashlib.sha256(
        code_verifier.encode("ascii")
    ).digest()

    code_challenge = (
        base64.urlsafe_b64encode(digest)
        .decode("ascii")
        .rstrip("=")
    )

    return code_verifier, code_challenge


# ======================================================
# PASSWORD RECOVERY SERVICE ERROR
# ======================================================

def recovery_service_error():

    return HTTPException(

        status_code=503,

        detail={
            "code": "PASSWORD_RECOVERY_UNAVAILABLE",

            "message": (
                "Password recovery is temporarily "
                "unavailable. Please try again later."
            ),
        },

        headers={
            "Cache-Control": "no-store",
        },

    )


# ======================================================
# REQUEST SUPABASE RECOVERY EMAIL
# ======================================================

def _send_recovery_email(
    settings,
    email: str,
    redirect_url: str,
    code_challenge: str,
):

    auth_url = (
        settings.SUPABASE_URL.rstrip("/")
        + "/auth/v1/recover"
    )

    try:

        with httpx.Client(
            timeout=30.0,
            follow_redirects=False,
        ) as client:

            provider_response = client.post(

                auth_url,

                params={
                    "redirect_to": redirect_url,
                },

                headers={
                    "apikey":
                        settings.SUPABASE_PUBLISHABLE_KEY,

                    "Content-Type":
                        "application/json",
                },

                json={
                    "email": email,

                    "code_challenge":
                        code_challenge,

                    "code_challenge_method":
                        "s256",
                },

            )

        if provider_response.status_code == 200:

            logger.info(
                "PKCE recovery email request "
                "accepted by Supabase Auth."
            )

        elif provider_response.status_code == 429:

            logger.warning(
                "Supabase password recovery "
                "rate limit reached."
            )

        else:

            logger.warning(
                "Supabase recovery request rejected. "
                "HTTP status: %s",

                provider_response.status_code,
            )

    except httpx.RequestError as exc:

        logger.warning(
            "Password recovery request failed: %s",

            type(exc).__name__,
        )


# ======================================================
# REQUEST PASSWORD RECOVERY
# ======================================================

def request_password_reset(
    request: ForgotPasswordRequest,
    response: Response,
    client_ip: str,
) -> ForgotPasswordResponse:

    email = str(request.email).strip().lower()

    # ==================================================
    # 1. LOAD CONFIGURATION AND GENERATE CREDENTIALS
    # ==================================================

    try:

        settings = get_settings()

        client_ip = normalize_client_ip(
            client_ip
        )

        redirect_url = (
            settings.PASSWORD_RECOVERY_REDIRECT_URL
        )

        recovery_state = secrets.token_urlsafe(32)

        state_hash = hash_recovery_state(
            recovery_state
        )

        code_verifier, code_challenge = (
            generate_pkce_credentials()
        )

    except Exception as exc:

        logger.error(
            "Recovery initialization failed: %s",

            type(exc).__name__,
        )

        raise recovery_service_error() from None

    # ==================================================
    # 2. CHECK RATE LIMITS AND REGISTER RECOVERY
    #
    # Rate limit allowance and recovery registration
    # share the same PostgreSQL transaction.
    # ==================================================

    retry_after = None

    try:

        with get_postgres_connection() as conn:

            with conn.cursor() as cur:

                cur.execute(
                    "SET LOCAL lock_timeout = '10s'"
                )

                # ======================================
                # CHECK EMAIL AND IP RATE LIMITS
                # ======================================

                retry_after = reserve_recovery_request(
                    cur,
                    email,
                    client_ip,
                )

                # ======================================
                # REGISTER ONLY ALLOWED REQUESTS
                # ======================================

                if retry_after is None:

                    cur.execute(
                        """
                        INSERT INTO
                            private.password_recovery_requests
                        (
                            email,
                            state_hash,
                            code_verifier,
                            expires_at
                        )

                        VALUES (
                            %s,
                            %s,
                            %s,

                            clock_timestamp()
                                + (%s * INTERVAL '1 second')
                        )
                        """,
                        (
                            email,
                            state_hash,
                            code_verifier,
                            RECOVERY_REQUEST_SECONDS,
                        ),
                    )

        # PostgreSQL transaction committed.
        #
        # This includes IP allowance consumed
        # by requests blocked by the email limit.

    except psycopg.Error as exc:

        logger.error(
            "Recovery database error: %s | SQLSTATE=%s",

            type(exc).__name__,

            getattr(exc, "sqlstate", None),
        )

        raise recovery_service_error() from None

    # ==================================================
    # 3. REJECT RATE-LIMITED REQUESTS
    #
    # Do not create another recovery request.
    # Do not replace existing recovery cookies.
    # Do not send another recovery email.
    # ==================================================

    if retry_after is not None:

        logger.warning(
            "Application password recovery "
            "rate limit reached."
        )

        raise recovery_rate_limit_error(
            retry_after
        )

    logger.info(
        "PKCE password recovery request registered."
    )

    # ==================================================
    # 4. SET BROWSER RECOVERY COOKIE
    # ==================================================

    response.set_cookie(

        key=RECOVERY_COOKIE_NAME,

        value=recovery_state,

        max_age=RECOVERY_REQUEST_SECONDS,

        httponly=True,

        secure=redirect_url.startswith("https://"),

        samesite="lax",

        path=RECOVERY_COOKIE_PATH,

    )

    # ==================================================
    # 5. REQUEST SUPABASE RECOVERY EMAIL
    # ==================================================

    _send_recovery_email(

        settings,

        email,

        redirect_url,

        code_challenge,

    )

    # ==================================================
    # 6. RETURN GENERIC RECOVERY RESPONSE
    #
    # Do not disclose whether the email belongs
    # to a registered account.
    #
    # Do not guarantee actual email delivery.
    # ==================================================

    response.headers["Cache-Control"] = "no-store"

    return ForgotPasswordResponse(

        success=True,

        message=(
            "If an eligible account exists for this email, "
            "password reset instructions will be sent."
        ),

    )


# ======================================================
# CHECK PENDING RECOVERY REQUEST
# ======================================================

def recovery_request_pending(
    recovery_state: str,
) -> bool:

    # ==================================================
    # VALIDATE RECOVERY STATE FORMAT
    # ==================================================

    if not recovery_state:
        return False

    if len(recovery_state) > 128:
        return False

    state_hash = hash_recovery_state(
        recovery_state
    )

    # ==================================================
    # CHECK RECOVERY REQUEST IN POSTGRESQL
    # ==================================================

    try:

        with get_postgres_connection() as conn:

            with conn.cursor() as cur:

                cur.execute(
                    """
                    SELECT EXISTS (

                        SELECT 1

                        FROM
                            private.password_recovery_requests

                        WHERE state_hash = %s

                            AND consumed_at IS NULL

                            AND completed_at IS NULL

                            AND invalidated_at IS NULL

                            AND code_verifier <> ''

                            AND expires_at >
                                clock_timestamp()

                    ) AS request_pending
                    """,
                    (state_hash,),
                )

                record = cur.fetchone()

                return bool(
                    record["request_pending"]
                )

    except psycopg.Error as exc:

        logger.error(
            "Recovery lookup failed: %s",

            type(exc).__name__,
        )

        raise recovery_service_error() from None
