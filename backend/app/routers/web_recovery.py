
from hmac import compare_digest
from urllib.parse import urlsplit
from uuid import UUID

from fastapi import (
    APIRouter,
    HTTPException,
    Request,
    Response,
)

from fastapi.responses import (
    JSONResponse,
    RedirectResponse,
)

from pydantic import (
    BaseModel,
    SecretStr,
    ValidationError,
)

from app.config import get_settings

from app.schemas.auth import (
    ResetPasswordRequest,
    ResetPasswordResponse,
)

from app.services.password_service import (
    hash_recovery_state,
    recovery_request_pending,
    RECOVERY_COOKIE_NAME,
    RECOVERY_COOKIE_PATH,
)

from app.services.reset_service import (
    reset_user_password,
    reset_error,
)


# ======================================================
# WEB PASSWORD RECOVERY CONFIGURATION
# ======================================================

RECOVERY_CODE_COOKIE = "mlm_recovery_code"

RECOVERY_CODE_COOKIE_PATH = (
    "/api/v1/auth/web/recovery"
)

RECOVERY_CODE_SECONDS = 300


router = APIRouter(
    prefix="/web/recovery",
)


# ======================================================
# REQUEST AND RESPONSE SCHEMAS
# ======================================================

class WebResetPasswordRequest(BaseModel):

    password: SecretStr
    confirm_password: SecretStr


class RecoveryStatusResponse(BaseModel):

    success: bool = True
    ready: bool = True


# ======================================================
# GET CONFIGURED FRONTEND RECOVERY URL
# ======================================================

def get_frontend_recovery_url() -> str:

    settings = get_settings()

    url = settings.PASSWORD_RECOVERY_FRONTEND_URL

    if not url:

        raise reset_error(
            503,
            "RECOVERY_FRONTEND_NOT_CONFIGURED",
            "Password recovery is unavailable.",
        )

    parts = urlsplit(url)

    callback = urlsplit(
        settings.PASSWORD_RECOVERY_REDIRECT_URL
    )

    # ==================================================
    # REQUIRE HTTPS OUTSIDE DEVELOPMENT
    # ==================================================

    if settings.APP_ENV != "development":

        if (
            parts.scheme != "https"
            or callback.scheme != "https"
        ):

            raise reset_error(
                503,
                "INSECURE_RECOVERY_CONFIGURATION",
                "Password recovery is unavailable.",
            )

    # ==================================================
    # ALLOW LOCAL DEVELOPMENT URLs
    # ==================================================

    valid_local_url = (

        settings.APP_ENV == "development"

        and parts.scheme == "http"

        and parts.netloc in (
            "127.0.0.1:8081",
            "127.0.0.1:8082",
        )

    )

    # ==================================================
    # VALIDATE FRONTEND REDIRECT CONFIGURATION
    # ==================================================

    if (

        not parts.hostname

        or parts.username is not None

        or parts.password is not None

        or parts.path != "/create-password"

        or parts.query

        or parts.fragment

        or not (
            parts.scheme == "https"
            or valid_local_url
        )

    ):

        raise reset_error(
            503,
            "INVALID_RECOVERY_FRONTEND_URL",
            "Password recovery is unavailable.",
        )

    return url


# ======================================================
# COOKIE SECURITY CONFIGURATION
# ======================================================

def recovery_cookie_secure() -> bool:

    return urlsplit(

        get_settings().PASSWORD_RECOVERY_REDIRECT_URL

    ).scheme == "https"


# ======================================================
# VALIDATE FRONTEND REQUEST ORIGIN
# ======================================================

def validate_recovery_origin(request: Request):

    frontend = urlsplit(
        get_frontend_recovery_url()
    )

    expected_origin = (
        f"{frontend.scheme}://{frontend.netloc}"
    )

    if request.headers.get("origin") != expected_origin:

        raise reset_error(

            403,

            "INVALID_REQUEST_ORIGIN",

            "Password recovery request origin "
            "is not allowed.",

        )


# ======================================================
# REMOVE TEMPORARY AUTHORIZATION CODE COOKIE
# ======================================================

def clear_recovery_code(response: Response):

    response.delete_cookie(

        key=RECOVERY_CODE_COOKIE,

        path=RECOVERY_CODE_COOKIE_PATH,

        httponly=True,

        secure=recovery_cookie_secure(),

        samesite="lax",

    )


# ======================================================
# REMOVE ALL RECOVERY COOKIES
# ======================================================

def clear_recovery_cookies(response: Response):

    clear_recovery_code(response)

    response.delete_cookie(

        key=RECOVERY_COOKIE_NAME,

        path=RECOVERY_COOKIE_PATH,

        httponly=True,

        secure=recovery_cookie_secure(),

        samesite="lax",

    )


# ======================================================
# SAFE FRONTEND REDIRECT
# ======================================================

def frontend_redirect(
    invalid: bool = False,
) -> RedirectResponse:

    url = get_frontend_recovery_url()

    if invalid:

        url += "?recovery=invalid"

    return RedirectResponse(

        url=url,

        status_code=303,

        headers={
            "Cache-Control": "no-store",
            "Referrer-Policy": "no-referrer",
        },

    )


# ======================================================
# PROCESS SUPABASE RECOVERY CALLBACK
# ======================================================

def redirect_web_recovery(
    request: Request,
) -> RedirectResponse:

    provider_error = (

        request.query_params.get("error")

        or request.query_params.get("error_code")

    )

    authorization_code = request.query_params.get(
        "code"
    )

    recovery_state = request.cookies.get(
        RECOVERY_COOKIE_NAME
    )

    # ==================================================
    # 1. CHECK PROVIDER RESPONSE AND BROWSER STATE
    # ==================================================

    if (

        provider_error

        or not authorization_code

        or not recovery_state

        or len(recovery_state) > 128

    ):

        return frontend_redirect(invalid=True)

    # ==================================================
    # 2. VALIDATE AUTHORIZATION CODE FORMAT
    # ==================================================

    try:

        authorization_code = str(
            UUID(authorization_code)
        )

    except (ValueError, TypeError):

        return frontend_redirect(invalid=True)

    # ==================================================
    # 3. CHECK PENDING RECOVERY REQUEST
    #
    # Includes:
    # - Expiration validation
    # - Consumed request validation
    # - Invalidated request validation
    # - Stored PKCE verifier validation
    # ==================================================

    if not recovery_request_pending(
        recovery_state
    ):

        return frontend_redirect(invalid=True)

    # ==================================================
    # 4. BIND AUTHORIZATION CODE COOKIE TO STATE
    # ==================================================

    state_hash = hash_recovery_state(
        recovery_state
    )

    cookie_value = (
        f"{state_hash}.{authorization_code}"
    )

    # ==================================================
    # 5. REDIRECT TO ACTUAL FRONTEND
    #
    # Authorization code is excluded from the
    # frontend URL and JSON responses.
    # ==================================================

    response = frontend_redirect()

    response.set_cookie(

        key=RECOVERY_CODE_COOKIE,

        value=cookie_value,

        max_age=RECOVERY_CODE_SECONDS,

        path=RECOVERY_CODE_COOKIE_PATH,

        httponly=True,

        secure=recovery_cookie_secure(),

        samesite="lax",

    )

    return response


# ======================================================
# RETRIEVE AND VALIDATE RECOVERY CREDENTIALS
# ======================================================

def get_recovery_credentials(
    request: Request,
) -> tuple[str, str]:

    recovery_state = request.cookies.get(
        RECOVERY_COOKIE_NAME
    )

    code_cookie = request.cookies.get(
        RECOVERY_CODE_COOKIE
    )

    # ==================================================
    # 1. CHECK REQUIRED RECOVERY COOKIES
    # ==================================================

    if (

        not recovery_state

        or len(recovery_state) > 128

        or not code_cookie

        or len(code_cookie) > 128

    ):

        raise reset_error(

            400,

            "RECOVERY_REQUEST_NOT_FOUND",

            "Recovery link is invalid or expired. "
            "Please request a new password reset email.",

        )

    # ==================================================
    # 2. VALIDATE RECOVERY STATE BINDING
    # ==================================================

    state_hash, separator, authorization_code = (
        code_cookie.partition(".")
    )

    expected_hash = hash_recovery_state(
        recovery_state
    )

    if (

        not separator

        or not state_hash.isascii()

        or not compare_digest(
            state_hash,
            expected_hash,
        )

    ):

        raise reset_error(

            400,

            "RECOVERY_STATE_MISMATCH",

            "Recovery request could not be verified. "
            "Please request a new password reset email.",

        )

    # ==================================================
    # 3. VALIDATE AUTHORIZATION CODE FORMAT
    # ==================================================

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

    # ==================================================
    # 4. VERIFY RECOVERY REQUEST DATABASE STATE
    # ==================================================

    if not recovery_request_pending(
        recovery_state
    ):

        raise reset_error(

            400,

            "RECOVERY_REQUEST_INVALID",

            "Recovery request is invalid, expired "
            "or already used. Please request a new "
            "password reset email.",

        )

    return recovery_state, authorization_code


# ======================================================
# 1. CHECK RECOVERY FORM AVAILABILITY
# ======================================================

@router.post(

    "/status",

    response_model=RecoveryStatusResponse,

)
def web_recovery_status(

    request: Request,

    response: Response,

):

    validate_recovery_origin(request)

    response.headers["Cache-Control"] = "no-store"

    # Preliminary validation only.
    # Do not exchange or consume the PKCE code here.

    get_recovery_credentials(request)

    return RecoveryStatusResponse()


# ======================================================
# 2. RESET PASSWORD USING HTTPONLY RECOVERY COOKIES
# ======================================================

@router.post(

    "/reset",

    response_model=ResetPasswordResponse,

)
def web_reset_password(

    payload: WebResetPasswordRequest,

    request: Request,

    response: Response,

):

    # ==================================================
    # 2.1 VALIDATE REQUEST ORIGIN
    #
    # Reject unauthorized requests before modifying
    # any recovery cookies.
    # ==================================================

    validate_recovery_origin(request)

    response.headers["Cache-Control"] = "no-store"

    try:

        # ==============================================
        # 2.2 RETRIEVE RECOVERY CREDENTIALS
        # ==============================================

        recovery_state, authorization_code = (
            get_recovery_credentials(request)
        )

        # ==============================================
        # 2.3 CONSTRUCT EXISTING RESET REQUEST
        # ==============================================

        try:

            reset_request = ResetPasswordRequest(

                code=authorization_code,

                password=payload.password,

                confirm_password=payload.confirm_password,

            )

        except ValidationError:

            # Do not expose submitted passwords
            # in validation error responses.

            raise reset_error(

                422,

                "INVALID_PASSWORD_INPUT",

                "Please check your password requirements.",

            ) from None

        # ==============================================
        # 2.4 EXECUTE PASSWORD RESET
        #
        # Existing reset service handles:
        #
        # - Password validation
        # - One-time request consumption
        # - PKCE authorization code exchange
        # - Account eligibility verification
        # - Email-level transaction locking
        # - Supabase password update
        # - Application session revocation
        # - Failed login attempt reset
        # - Other recovery request invalidation
        # - PKCE verifier cleanup
        # - Provider session revocation
        # ==============================================

        result = reset_user_password(

            reset_request,

            recovery_state,

        )

    except HTTPException as exc:

        # ==============================================
        # 2.5 PRESERVE COOKIES FOR VALIDATION ERRORS
        #
        # Password validation happens before
        # recovery request consumption.
        #
        # Allow the user to correct the password
        # without requesting another recovery email.
        # ==============================================

        if exc.status_code == 422:

            raise

        # ==============================================
        # 2.6 CLEAR COOKIES AFTER TERMINAL ERRORS
        #
        # Recovery credentials may already be
        # consumed, invalidated, or expired.
        # ==============================================

        error_response = JSONResponse(

            status_code=exc.status_code,

            content={
                "detail": exc.detail,
            },

            headers={
                **(exc.headers or {}),

                "Cache-Control": "no-store",
            },

        )

        clear_recovery_cookies(
            error_response
        )

        return error_response

    # ==================================================
    # 2.7 CLEAR COOKIES AFTER SUCCESSFUL RESET
    # ==================================================

    clear_recovery_cookies(response)

    # ==================================================
    # 2.8 RETURN CONFIRMED PASSWORD RESET RESULT
    # ==================================================

    return result
