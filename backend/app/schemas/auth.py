
from datetime import datetime

from pydantic import BaseModel, EmailStr, SecretStr


# ======================================================
# LOGIN REQUEST
# ======================================================

class LoginRequest(BaseModel):

    email: EmailStr
    password: SecretStr
    remember_me: bool = False


# ======================================================
# USER RESPONSE
# ======================================================

class UserResponse(BaseModel):

    id: str
    name: str
    email: str
    role: str
    roleId: str
    access: list[str]
    accessMode: str
    active: bool


# ======================================================
# SESSION RESPONSE
# ======================================================

class SessionResponse(BaseModel):

    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int

    session_id: str | None = None
    session_expires_at: datetime | None = None
    remember_me: bool = False


# ======================================================
# LOGIN RESPONSE
# ======================================================

class LoginResponse(BaseModel):

    success: bool = True
    message: str = "Login successful."

    user: UserResponse
    session: SessionResponse


# ======================================================
# SESSION VALIDATION RESPONSE
# ======================================================

class SessionValidationResponse(BaseModel):

    success: bool = True
    message: str = "Session is valid."

    user: UserResponse

    session_id: str
    session_expires_at: datetime
    remember_me: bool


# ======================================================
# TOKEN REFRESH REQUEST
# ======================================================

class RefreshRequest(BaseModel):

    refresh_token: SecretStr


# ======================================================
# TOKEN REFRESH RESPONSE
# ======================================================

class RefreshResponse(BaseModel):

    success: bool = True
    message: str = "Session refreshed successfully."

    session: SessionResponse

# ======================================================
# LOGOUT RESPONSE
# ======================================================

class LogoutResponse(BaseModel):

    success: bool = True
    message: str = "Logout successful."

    session_id: str
    revoked_at: datetime
    provider_revoked: bool

# ======================================================
# FORGOT PASSWORD REQUEST
# ======================================================

class ForgotPasswordRequest(BaseModel):

    email: EmailStr


# ======================================================
# FORGOT PASSWORD RESPONSE
# ======================================================

class ForgotPasswordResponse(BaseModel):

    success: bool = True

    message: str = (
        "If an eligible account exists for this email, "
        "password reset instructions will be sent."
    )

# ======================================================
# RESET PASSWORD REQUEST
# ======================================================

class ResetPasswordRequest(BaseModel):

    code: SecretStr
    password: SecretStr
    confirm_password: SecretStr


# ======================================================
# RESET PASSWORD RESPONSE
# ======================================================

class ResetPasswordResponse(BaseModel):

    success: bool = True
    message: str = "Password reset successfully."

    revoked_sessions: int
    provider_revoked: bool
