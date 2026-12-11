
from fastapi import Depends

from fastapi.security import (
    HTTPBearer,
    HTTPAuthorizationCredentials,
)

from app.schemas.auth import (
    SessionValidationResponse,
)

from app.services.session_service import (
    validate_session,
    session_error,
)


bearer_scheme = HTTPBearer(
    auto_error=False,
    scheme_name="MLM Bearer Authentication",
)


# ======================================================
# REQUIRE VALID APPLICATION SESSION
# ======================================================

def require_session(

    credentials: HTTPAuthorizationCredentials | None
        = Depends(bearer_scheme),

) -> SessionValidationResponse:

    if (
        credentials is None
        or credentials.scheme.lower() != "bearer"
        or not credentials.credentials
    ):

        raise session_error(
            "ACCESS_TOKEN_REQUIRED",
            "Authentication is required.",
        )

    return validate_session(
        credentials.credentials
    )
