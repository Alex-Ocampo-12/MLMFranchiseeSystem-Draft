
import logging
import math

from datetime import datetime, timezone
from hmac import compare_digest

import psycopg

from fastapi import (
    APIRouter,
    HTTPException,
    Request,
    Response,
)

from pydantic import BaseModel

from app.database import get_supabase_admin
from app.postgres import get_postgres_connection

from app.schemas.auth import (
    LoginRequest,
    RefreshRequest,
    SessionResponse,
    UserResponse,
)

from app.services.auth_service import authenticate_user

from app.services.refresh_service import (
    refresh_user_session,
)

from app.services.session_service import (
    hash_token,
    session_error,
)


logger = logging.getLogger(__name__)


# ======================================================
# WEB AUTHENTICATION CONFIGURATION
# LOCAL DEVELOPMENT ONLY
# ======================================================

WEB_COOKIE_NAME = "mlm_refresh_token"

WEB_COOKIE_PATH = "/api/v1/auth/web"

WEB_COOKIE_SECURE = False

ALLOWED_WEB_ORIGINS = {
    "http://127.0.0.1:8081",
    "http://127.0.0.1:8082",
}


router = APIRouter(prefix="/web")


# ======================================================
# WEB RESPONSE SCHEMAS
# Refresh tokens are intentionally excluded.
# ======================================================

class WebSessionResponse(BaseModel):

    access_token: str
    token_type: str
    expires_in: int

    session_id: str
    session_expires_at: datetime

    remember_me: bool


class WebLoginResponse(BaseModel):

    success: bool = True
    message: str = "Login successful."

    user: UserResponse
    session: WebSessionResponse


class WebRefreshResponse(BaseModel):

    success: bool = True
    message: str = "Session refreshed successfully."

    session: WebSessionResponse


class WebLogoutResponse(BaseModel):

    success: bool = True
    message: str = "Browser signed out."

    session_revoked: bool
    provider_revoked: bool


# ======================================================
# VALIDATE WEB REQUEST ORIGIN
# CSRF PROTECTION
# ======================================================

def validate_web_origin(request: Request):

    origin = request.headers.get("origin")

    if (
        origin not in ALLOWED_WEB_ORIGINS
        or request.url.hostname != "127.0.0.1"
    ):

        raise HTTPException(
            status_code=403,
            detail={
                "code": "INVALID_REQUEST_ORIGIN",
                "message": (
                    "Web authentication request "
                    "origin is not allowed."
                ),
            },
            headers={
                "Cache-Control": "no-store",
            },
        )


# ======================================================
# CREATE PUBLIC SESSION RESPONSE
# ======================================================

def public_session(
    session: SessionResponse,
) -> WebSessionResponse:

    if (
        not session.session_id
        or not session.session_expires_at
    ):

        raise HTTPException(
            status_code=500,
            detail={
                "code": "INVALID_SESSION_RESPONSE",
                "message": (
                    "Unable to establish a web session."
                ),
            },
            headers={
                "Cache-Control": "no-store",
            },
        )

    return WebSessionResponse(

        access_token=session.access_token,

        token_type=session.token_type,

        expires_in=session.expires_in,

        session_id=session.session_id,

        session_expires_at=session.session_expires_at,

        remember_me=session.remember_me,

    )


# ======================================================
# SET HTTPONLY REFRESH COOKIE
# ======================================================

def set_refresh_cookie(
    response: Response,
    session: SessionResponse,
):

    if not session.session_expires_at:

        raise session_error(
            "INVALID_SESSION",
            "Unable to establish a web session.",
        )

    remaining_seconds = math.floor(

        (
            session.session_expires_at
            - datetime.now(timezone.utc)
        ).total_seconds()

    )

    if remaining_seconds <= 0:

        raise session_error(
            "SESSION_EXPIRED",
            "Your session has expired.",
        )

    # Remember Me:
    # Checked   = persistent cookie
    # Unchecked = browser session cookie

    max_age = (
        min(remaining_seconds, 30 * 86400)
        if session.remember_me
        else None
    )

    response.set_cookie(

        key=WEB_COOKIE_NAME,

        value=session.refresh_token,

        max_age=max_age,

        path=WEB_COOKIE_PATH,

        httponly=True,

        secure=WEB_COOKIE_SECURE,

        samesite="strict",

    )

    response.headers["Cache-Control"] = "no-store"


# ======================================================
# REMOVE REFRESH COOKIE
# ======================================================

def clear_refresh_cookie(response: Response):

    response.delete_cookie(

        key=WEB_COOKIE_NAME,

        path=WEB_COOKIE_PATH,

        httponly=True,

        secure=WEB_COOKIE_SECURE,

        samesite="strict",

    )

    response.headers["Cache-Control"] = "no-store"


# ======================================================
# 1. WEB LOGIN
# ======================================================

@router.post(
    "/login",
    response_model=WebLoginResponse,
)
def web_login(

    payload: LoginRequest,

    request: Request,

    response: Response,

):

    validate_web_origin(request)

    response.headers["Cache-Control"] = "no-store"

    # Reuse existing authentication, account lockout,
    # role validation and session registration.

    result = authenticate_user(payload)

    session = public_session(result.session)

    # Refresh token goes into an HttpOnly cookie.

    set_refresh_cookie(
        response,
        result.session,
    )

    # Only the access token is returned in JSON.

    return WebLoginResponse(

        success=True,

        message=result.message,

        user=result.user,

        session=session,

    )


# ======================================================
# 2. WEB TOKEN REFRESH
# ======================================================

@router.post(
    "/refresh",
    response_model=WebRefreshResponse,
)
def web_refresh(

    request: Request,

    response: Response,

):

    validate_web_origin(request)

    response.headers["Cache-Control"] = "no-store"

    refresh_token = request.cookies.get(
        WEB_COOKIE_NAME
    )

    if not refresh_token:

        raise session_error(
            "REFRESH_COOKIE_REQUIRED",
            "Please log in to continue.",
        )

    # Reuse the existing token rotation service.

    result = refresh_user_session(

        RefreshRequest(
            refresh_token=refresh_token,
        )

    )

    session = public_session(result.session)

    # Replace the cookie with the rotated token.
    # Original application expiration is retained.

    set_refresh_cookie(
        response,
        result.session,
    )

    return WebRefreshResponse(

        success=True,

        message=result.message,

        session=session,

    )


# ======================================================
# 3. WEB LOGOUT
# ======================================================

@router.post(
    "/logout",
    response_model=WebLogoutResponse,
)
def web_logout(

    request: Request,

    response: Response,

):

    validate_web_origin(request)

    response.headers["Cache-Control"] = "no-store"

    refresh_token = request.cookies.get(
        WEB_COOKIE_NAME
    )

    authorization = request.headers.get(
        "authorization",
        "",
    )

    scheme, _, access_token = (
        authorization.partition(" ")
    )

    if scheme.lower() != "bearer":

        access_token = ""

    # No cookie means there is no browser session
    # credential available to revoke.

    if not refresh_token:

        clear_refresh_cookie(response)

        return WebLogoutResponse(

            session_revoked=False,

            provider_revoked=False,

        )

    refresh_hash = hash_token(refresh_token)

    session_revoked = False

    matching_access_token = False

    try:

        with get_postgres_connection() as conn:

            with conn.cursor() as cur:

                cur.execute(
                    "SET LOCAL lock_timeout = '10s'"
                )

                # Locate the registered browser session
                # using the refresh-token hash.

                cur.execute(
                    """
                    SELECT
                        id,
                        access_token_hash,
                        revoked_at

                    FROM private.user_sessions

                    WHERE refresh_token_hash = %s

                    FOR UPDATE
                    """,
                    (refresh_hash,),
                )

                record = cur.fetchone()

                if record:

                    if record["revoked_at"] is None:

                        cur.execute(
                            """
                            UPDATE private.user_sessions

                            SET
                                revoked_at =
                                    clock_timestamp(),

                                revoked_reason =
                                    'USER_LOGOUT',

                                last_activity_at =
                                    clock_timestamp()

                            WHERE id = %s
                            """,
                            (record["id"],),
                        )

                    session_revoked = True

                    # Only use a bearer token for provider
                    # logout if it belongs to this session.

                    if access_token:

                        matching_access_token = (
                            compare_digest(
                                hash_token(access_token),
                                record["access_token_hash"],
                            )
                        )

    except psycopg.Error as exc:

        logger.error(
            "Web logout database error: %s",
            type(exc).__name__,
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

    # Database revocation has been committed.

    provider_revoked = False

    if matching_access_token:

        try:

            admin = get_supabase_admin()

            admin.auth.admin.sign_out(
                access_token,
                scope="local",
            )

            provider_revoked = True

        except Exception as exc:

            logger.warning(
                "Web provider logout failed: %s",
                type(exc).__name__,
            )

    # Remove the browser cookie after DB processing.

    clear_refresh_cookie(response)

    logger.info(
        "Web logout completed. "
        "Application revoked=%s | Provider revoked=%s",
        session_revoked,
        provider_revoked,
    )

    return WebLogoutResponse(

        session_revoked=session_revoked,

        provider_revoked=provider_revoked,

    )
