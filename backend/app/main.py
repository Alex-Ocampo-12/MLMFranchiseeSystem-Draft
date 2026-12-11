
from fastapi import FastAPI, Request

from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.routers.auth import router as auth_router


# ======================================================
# APPLICATION CONFIGURATION
# ======================================================

APP_NAME = "MLM Franchisee Management API"
APP_VERSION = "1.0.0"


app = FastAPI(
    title=APP_NAME,
    description="Marinduqueño's Litson Manok Backend API",
    version=APP_VERSION,
)


# ======================================================
# CORS CONFIGURATION
# LOCAL DEVELOPMENT
# ======================================================

ALLOWED_ORIGINS = [
    "http://localhost:8081",
    "http://127.0.0.1:8081",

    "http://localhost:8082",
    "http://127.0.0.1:8082",

    "http://localhost:19006",
    "http://127.0.0.1:19006",

    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,

    allow_origins=ALLOWED_ORIGINS,

    allow_credentials=True,

    allow_methods=[
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS",
    ],

    allow_headers=[
        "Authorization",
        "Content-Type",
        "Accept",
    ],

    expose_headers=[
        "Retry-After",
    ],
)


# ======================================================
# REQUEST VALIDATION ERROR HANDLER
# ======================================================

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    request: Request,
    exc: RequestValidationError,
):

    errors = []

    for error in exc.errors():

        errors.append({
            "field": ".".join(
                str(item)
                for item in error["loc"]
            ),
            "type": error["type"],
        })

    return JSONResponse(
        status_code=422,

        content={
            "detail": {
                "code": "VALIDATION_ERROR",
                "message": "Invalid request data.",
                "errors": errors,
            },
        },

        headers={
            "Cache-Control": "no-store",
        },
    )


# ======================================================
# REGISTER APPLICATION ROUTERS
# ======================================================

app.include_router(auth_router)


# ======================================================
# ROOT ENDPOINT
# ======================================================

@app.get("/", tags=["System"])
def root():

    return {
        "success": True,
        "application": APP_NAME,
        "version": APP_VERSION,
        "message": "MLM Backend API is running.",
    }


# ======================================================
# HEALTH CHECK ENDPOINT
# ======================================================

@app.get("/health", tags=["System"])
def health_check():

    return {
        "status": "healthy",
        "application": APP_NAME,
        "version": APP_VERSION,
    }
