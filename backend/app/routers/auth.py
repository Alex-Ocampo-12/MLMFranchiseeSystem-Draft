
from urllib.parse import urlsplit

from fastapi import (
    APIRouter,
    Depends,
    Request,
    Response,
)

from fastapi.responses import HTMLResponse

from fastapi.security import (
    HTTPAuthorizationCredentials,
)

from app.config import get_settings


# ======================================================
# WEB AUTHENTICATION AND RECOVERY ROUTERS
# ======================================================

from app.routers.web_auth import (
    router as web_auth_router,
)

from app.routers.web_recovery import (
    router as web_recovery_router,
    redirect_web_recovery,
    clear_recovery_code,
    validate_recovery_origin,
)


# ======================================================
# AUTHENTICATION SCHEMAS
# ======================================================

from app.schemas.auth import (
    LoginRequest,
    LoginResponse,
    SessionValidationResponse,
    RefreshRequest,
    RefreshResponse,
    LogoutResponse,
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    ResetPasswordRequest,
    ResetPasswordResponse,
)


# ======================================================
# AUTHENTICATION SERVICES
# ======================================================

from app.services.auth_service import (
    authenticate_user,
)

from app.services.refresh_service import (
    refresh_user_session,
)

from app.services.logout_service import (
    logout_user_session,
)

from app.services.session_service import (
    session_error,
)

from app.services.password_service import (
    request_password_reset,
    recovery_request_pending,
    recovery_service_error,
    RECOVERY_COOKIE_NAME,
    RECOVERY_COOKIE_PATH,
)

from app.services.reset_service import (
    reset_user_password,
    reset_error,
)

from app.services.recovery_page import (
    render_recovery_page,
)

from app.dependencies.auth import (
    require_session,
    bearer_scheme,
)


# ======================================================
# AUTHENTICATION ROUTER
# ======================================================

router = APIRouter(
    prefix="/api/v1/auth",
    tags=["Authentication"],
)


# ======================================================
# REGISTER WEB AUTHENTICATION ROUTES
# ======================================================

router.include_router(web_auth_router)


# ======================================================
# REGISTER WEB PASSWORD RECOVERY ROUTES
# ======================================================

router.include_router(web_recovery_router)


# ======================================================
# 1. LOGIN ENDPOINT
# ======================================================

@router.post(
    "/login",
    response_model=LoginResponse,
)
def login(

    request: LoginRequest,

    response: Response,

):

    response.headers["Cache-Control"] = "no-store"

    return authenticate_user(request)


# ======================================================
# 2. SESSION VALIDATION ENDPOINT
# ======================================================

@router.get(
    "/me",
    response_model=SessionValidationResponse,
)
def get_current_user(

    response: Response,

    session: SessionValidationResponse
        = Depends(require_session),

):

    response.headers["Cache-Control"] = "no-store"

    return session


# ======================================================
# 3. TOKEN REFRESH ENDPOINT
# ======================================================

@router.post(
    "/refresh",
    response_model=RefreshResponse,
)
def refresh(

    request: RefreshRequest,

    response: Response,

):

    response.headers["Cache-Control"] = "no-store"

    return refresh_user_session(request)


# ======================================================
# 4. LOGOUT ENDPOINT
# ======================================================

@router.post(
    "/logout",
    response_model=LogoutResponse,
)
def logout(

    response: Response,

    credentials: HTTPAuthorizationCredentials | None
        = Depends(bearer_scheme),

):

    response.headers["Cache-Control"] = "no-store"

    if (

        credentials is None

        or credentials.scheme.lower() != "bearer"

        or not credentials.credentials

    ):

        raise session_error(

            "ACCESS_TOKEN_REQUIRED",

            "Authentication is required.",

        )

    return logout_user_session(
        credentials.credentials
    )


# ======================================================
# 5. FORGOT PASSWORD ENDPOINT
#
# Security controls:
#
# - Strict request origin validation.
# - Client IP identification.
# - Email-based rate limiting.
# - IP-based rate limiting.
# - Generic password recovery response.
# - Recovery cookie preservation when rate-limited.
# ======================================================

@router.post(
    "/forgot-password",
    response_model=ForgotPasswordResponse,
    status_code=202,
)
def forgot_password(

    payload: ForgotPasswordRequest,

    request: Request,

    response: Response,

):

    response.headers["Cache-Control"] = "no-store"

    settings = get_settings()

    # ==================================================
    # 5.1 VALIDATE REQUEST ORIGIN
    # ==================================================

    if settings.PASSWORD_RECOVERY_FRONTEND_URL:

        validate_recovery_origin(request)

    else:

        # Restrict the fallback recovery request to
        # the configured backend origin.

        callback = urlsplit(
            settings.PASSWORD_RECOVERY_REDIRECT_URL
        )

        expected_origin = (
            f"{callback.scheme}://{callback.netloc}"
        )

        if request.headers.get("origin") != expected_origin:

            raise reset_error(

                403,

                "INVALID_REQUEST_ORIGIN",

                "Password recovery request origin "
                "is not allowed.",

            )

    # ==================================================
    # 5.2 RETRIEVE CLIENT IP ADDRESS
    #
    # Do not read arbitrary X-Forwarded-For headers.
    #
    # Local Uvicorn will run with proxy headers disabled.
    # ==================================================

    if request.client is None:

        raise recovery_service_error()

    client_ip = request.client.host

    # ==================================================
    # 5.3 PROCESS PASSWORD RECOVERY REQUEST
    #
    # The password service handles:
    #
    # - Client IP normalization.
    # - Rolling rate limit windows.
    # - PostgreSQL advisory transaction locks.
    # - Recovery request registration.
    # - PKCE credential generation.
    # - HttpOnly recovery state cookie.
    # - Supabase recovery email request.
    #
    # Rate-limited requests raise HTTP 429 before
    # replacing recovery cookies.
    # ==================================================

    result = request_password_reset(

        payload,

        response,

        client_ip=client_ip,

    )

    # ==================================================
    # 5.4 CLEAR PREVIOUS RECOVERY CODE
    #
    # Only executed after the new recovery request
    # has been permitted.
    #
    # Existing recovery cookies are not cleared when
    # the request is rejected by the rate limiter.
    # ==================================================

    clear_recovery_code(response)

    return result


# ======================================================
# 6. PASSWORD RECOVERY CALLBACK
#
# Primary flow:
# Supabase -> FastAPI -> Expo Create Password page.
#
# Fallback flow:
# Supabase -> FastAPI temporary HTML recovery form.
# ======================================================

@router.get(
    "/recovery",
    response_class=HTMLResponse,
    include_in_schema=False,
)
def password_recovery_page(request: Request):

    # ==================================================
    # 6.1 LOAD APPLICATION CONFIGURATION
    # ==================================================

    settings = get_settings()

    # ==================================================
    # 6.2 REDIRECT TO ACTUAL WEB FRONTEND
    # ==================================================

    if settings.PASSWORD_RECOVERY_FRONTEND_URL:

        return redirect_web_recovery(request)

    # ==================================================
    # 6.3 FALLBACK HTML RECOVERY FORM
    # ==================================================

    authorization_code = request.query_params.get(
        "code"
    )

    recovery_state = request.cookies.get(
        RECOVERY_COOKIE_NAME
    )

    provider_error = (

        request.query_params.get("error")

        or request.query_params.get("error_code")

    )

    # ==================================================
    # 6.4 INVALID OR EXPIRED PROVIDER LINK
    # ==================================================

    if provider_error:

        return render_recovery_page(

            heading="Recovery Link Invalid or Expired",

            message=(
                "Please request a new password reset email."
            ),

            status_code=400,

        )

    # ==================================================
    # 6.5 MISSING AUTHORIZATION CODE
    # ==================================================

    if not authorization_code:

        return render_recovery_page(

            heading="Password Recovery",

            message=(
                "Please open the password reset link "
                "sent to your email."
            ),

        )

    # ==================================================
    # 6.6 MISSING BROWSER RECOVERY COOKIE
    # ==================================================

    if not recovery_state:

        return render_recovery_page(

            heading="Recovery Request Not Found",

            message=(
                "Open the recovery link using the same "
                "browser where you requested your reset."
            ),

            status_code=400,

        )

    # ==================================================
    # 6.7 CHECK PENDING RECOVERY REQUEST
    #
    # Includes invalidated_at and verifier validation.
    # ==================================================

    if not recovery_request_pending(recovery_state):

        return render_recovery_page(

            heading="Recovery Request Invalid or Expired",

            message=(
                "Please request a new password reset email."
            ),

            status_code=400,

        )

    # ==================================================
    # 6.8 DISPLAY TEMPORARY HTML RESET FORM
    # ==================================================

    return render_recovery_page(

        heading="Create New Password",

        message=(
            "Enter and confirm your new password."
        ),

        show_form=True,

    )


# ======================================================
# 7. ORIGINAL RESET PASSWORD ENDPOINT
#
# Retained for the temporary backend recovery form.
#
# Actual Expo frontend uses:
# POST /api/v1/auth/web/recovery/reset
# ======================================================

@router.post(
    "/reset-password",
    response_model=ResetPasswordResponse,
)
def reset_password(

    payload: ResetPasswordRequest,

    request: Request,

    response: Response,

):

    response.headers["Cache-Control"] = "no-store"

    # ==================================================
    # 7.1 VALIDATE REQUEST ORIGIN
    # ==================================================

    redirect_url = urlsplit(

        get_settings().PASSWORD_RECOVERY_REDIRECT_URL

    )

    expected_origin = (

        f"{redirect_url.scheme}://{redirect_url.netloc}"

    )

    if request.headers.get("origin") != expected_origin:

        raise reset_error(

            403,

            "INVALID_REQUEST_ORIGIN",

            "Password reset request origin is not allowed.",

        )

    # ==================================================
    # 7.2 RETRIEVE RECOVERY STATE COOKIE
    # ==================================================

    recovery_state = request.cookies.get(

        RECOVERY_COOKIE_NAME

    )

    # ==================================================
    # 7.3 PROCESS PASSWORD RESET
    #
    # Existing reset service handles:
    #
    # - Password complexity validation.
    # - Password confirmation validation.
    # - One-time recovery request consumption.
    # - PKCE authorization code exchange.
    # - Account eligibility validation.
    # - Supabase password update.
    # - Previous application session revocation.
    # - Failed login counter reset.
    # - Provider session revocation.
    # ==================================================

    result = reset_user_password(

        payload,

        recovery_state,

    )

    # ==================================================
    # 7.4 REMOVE RECOVERY COOKIES AFTER SUCCESS
    # ==================================================

    response.delete_cookie(

        key=RECOVERY_COOKIE_NAME,

        path=RECOVERY_COOKIE_PATH,

        httponly=True,

        secure=redirect_url.scheme == "https",

        samesite="lax",

    )

    clear_recovery_code(response)

    # ==================================================
    # 7.5 RETURN PASSWORD RESET RESULT
    # ==================================================

    return result
