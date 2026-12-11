
import logging

from fastapi import HTTPException

from app.database import (
    get_supabase_client,
    get_supabase_admin,
)

from app.schemas.auth import (
    LoginRequest,
    LoginResponse,
    UserResponse,
    SessionResponse,
)

from app.services.lockout_service import (
    authenticate_with_lockout,
)


logger = logging.getLogger(__name__)


# ======================================================
# CORE AUTHENTICATION SERVICE
# ======================================================

def _authenticate_user(
    request: LoginRequest,
) -> LoginResponse:

    client = None
    signed_in = False
    login_successful = False

    try:

        # ==============================================
        # 1. VALIDATE INPUT
        # ==============================================

        email = str(request.email).strip().lower()
        password = request.password.get_secret_value()

        if not password:

            raise HTTPException(
                status_code=422,
                detail={
                    "code": "PASSWORD_REQUIRED",
                    "message": "Password is required.",
                },
            )

        # ==============================================
        # 2. SUPABASE AUTHENTICATION
        # ==============================================

        client = get_supabase_client()

        response = client.auth.sign_in_with_password({
            "email": email,
            "password": password,
        })

        if not response.user or not response.session:

            raise HTTPException(
                status_code=503,
                detail={
                    "code": "AUTH_SESSION_ERROR",
                    "message": (
                        "Authentication session could not "
                        "be established. Please try again."
                    ),
                },
            )

        signed_in = True

        user = response.user
        session = response.session

        # ==============================================
        # 3. RETRIEVE APPLICATION PROFILE
        # ==============================================

        admin = get_supabase_admin()

        profile_result = (
            admin.table("profiles")
            .select(
                "id, name, role_id, access_mode, "
                "custom_access, active"
            )
            .eq("id", user.id)
            .execute()
        )

        if not profile_result.data:

            raise HTTPException(
                status_code=403,
                detail={
                    "code": "ACCOUNT_NOT_PROVISIONED",
                    "message": (
                        "Account is not authorized. "
                        "Please contact your administrator."
                    ),
                },
            )

        profile = profile_result.data[0]

        # ==============================================
        # 4. CHECK ACCOUNT STATUS
        # ==============================================

        if not profile["active"]:

            raise HTTPException(
                status_code=403,
                detail={
                    "code": "ACCOUNT_INACTIVE",
                    "message": (
                        "Your account is inactive. "
                        "Please contact your administrator."
                    ),
                },
            )

        # ==============================================
        # 5. RETRIEVE ROLE AND PERMISSIONS
        # ==============================================

        role_result = (
            admin.table("roles")
            .select("id, name, access")
            .eq("id", profile["role_id"])
            .execute()
        )

        if not role_result.data:

            raise HTTPException(
                status_code=403,
                detail={
                    "code": "ROLE_NOT_ASSIGNED",
                    "message": (
                        "Account permissions are not configured. "
                        "Please contact your administrator."
                    ),
                },
            )

        role = role_result.data[0]

        if profile["access_mode"] == "custom":

            permissions = profile["custom_access"]

        else:

            permissions = role["access"]

        # ==============================================
        # 6. PREPARE SUCCESS RESPONSE
        # ==============================================

        result = LoginResponse(

            success=True,

            message="Login successful.",

            user=UserResponse(
                id=str(user.id),
                name=profile["name"],
                email=user.email,
                role=role["name"],
                roleId=profile["role_id"],
                access=permissions,
                accessMode=profile["access_mode"],
                active=profile["active"],
            ),

            session=SessionResponse(
                access_token=session.access_token,
                refresh_token=session.refresh_token,
                token_type="bearer",
                expires_in=session.expires_in,
            ),

        )

        login_successful = True

        logger.info("User authentication successful.")

        return result

    # ==================================================
    # 7. HANDLE APPLICATION ERRORS
    # ==================================================

    except HTTPException:

        raise

    # ==================================================
    # 8. HANDLE SUPABASE AUTHENTICATION ERRORS
    # ==================================================

    except Exception as exc:

        error_code = getattr(exc, "code", None)

        # Incorrect credentials count toward lockout.

        if error_code == "invalid_credentials":

            raise HTTPException(
                status_code=401,
                detail={
                    "code": "INVALID_CREDENTIALS",
                    "message": "Incorrect email or password.",
                },
            ) from None

        # Other account restrictions do not count
        # as incorrect password attempts.

        if error_code in (
            "email_not_confirmed",
            "user_banned",
            "user_not_found",
        ):

            raise HTTPException(
                status_code=401,
                detail={
                    "code": "AUTH_DENIED",
                    "message": "Incorrect email or password.",
                },
            ) from None

        # Supabase native rate limiting.
        # This is separate from our custom account lockout.

        if error_code == "over_request_rate_limit":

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

        # Unexpected authentication or service errors.

        logger.error(
            "Authentication service failed: %s",
            type(exc).__name__,
        )

        raise HTTPException(
            status_code=503,
            detail={
                "code": "AUTH_SERVICE_ERROR",
                "message": (
                    "Authentication service is temporarily "
                    "unavailable. Please try again later."
                ),
            },
        ) from None

    # ==================================================
    # 9. CLEAN UP REJECTED AUTHENTICATION SESSIONS
    # ==================================================

    finally:

        # Revoke the temporary Supabase session if
        # authentication succeeded but application
        # authorization failed.

        if (
            client is not None
            and signed_in
            and not login_successful
        ):

            try:

                client.auth.sign_out({
                    "scope": "local",
                })

            except Exception:

                logger.warning(
                    "Failed to clean up rejected login session."
                )


# ======================================================
# PUBLIC AUTHENTICATION SERVICE WITH LOGIN LOCKOUT
# ======================================================

def authenticate_user(
    request: LoginRequest,
) -> LoginResponse:

    return authenticate_with_lockout(
        request,
        _authenticate_user,
    )
