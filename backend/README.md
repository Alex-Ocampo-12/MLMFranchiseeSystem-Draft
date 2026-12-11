# MLM Franchisee Management System - Backend

## Technology Stack

- Python 3.11
- FastAPI
- Supabase Authentication
- PostgreSQL
- Psycopg
- Pydantic
- Uvicorn

## Implemented Features

- Email and password authentication
- Application account eligibility validation
- Role and permission retrieval
- Login attempt tracking
- Account lockout after five failed attempts
- Fifteen-minute account lockout
- Remember Me session management
- Access and refresh token rotation
- Server-side session validation and revocation
- HttpOnly web refresh cookies
- Multi-tab authentication synchronization
- PKCE password recovery
- Password complexity validation
- Password recovery rate limiting
- Recovery request invalidation
- Concurrent password reset protection

## Local Backend Setup

From the project root:

```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

Copy .env.example to .env for a new local installation.
Do not overwrite an existing configured .env file.

Populate the environment variables using authorized
Supabase and PostgreSQL credentials.

Never commit actual credentials to Git.

## Database Setup

For a new development database, review and apply the
SQL migrations in the following order:

1. 001_system_health.sql
2. 002_auth_schema.sql
3. 003_login_security.sql
4. 004_session_management.sql
5. 005_password_recovery.sql
6. 006_password_recovery_security.sql

Do not blindly rerun migrations against an existing
database. Verify its current schema first.

Users must have an eligible application profile and
assigned role before authentication is permitted.

## Run Backend

```powershell
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000 --no-access-log --no-proxy-headers
```

Local API:
http://127.0.0.1:8000

Swagger documentation:
http://127.0.0.1:8000/docs

Health endpoint:
http://127.0.0.1:8000/health

## Frontend Integration

Create a .env.local file in the frontend project root:

```env
EXPO_PUBLIC_API_URL=http://127.0.0.1:8000/api/v1
```

Start the frontend from the project root:

```powershell
npm install
npm run web
```

Use the following frontend origin consistently:

http://127.0.0.1:8081

Do not mix localhost and 127.0.0.1 during
web authentication testing.

## Authentication Policy

- Maximum failed login attempts: 5
- Account lockout: 15 minutes
- Remember Me disabled: 8-hour application session
- Remember Me enabled: 30-day application session
- Recovery request expiration: 60 minutes
- Recovery rate limit: 3 requests per email per 15 minutes
- Recovery rate limit: 10 requests per IP per 15 minutes

Session durations and recovery rate limits are
development policies subject to final project approval.

## Automated Security Tests

Run from the backend directory using the development
database only:

```powershell
python test_recovery_security.py
python test_concurrent_password_reset.py
```

These tests use actual PostgreSQL transactions and
mocked provider operations.

Other authentication test scripts may use real test
accounts. Review each script before execution.

## Current Validation Status

- Backend health check: Passed
- Web login and logout: Passed
- Multi-tab authentication: Passed
- Remember Me behavior: Passed
- Automatic token refresh: Passed in observed tests
- Password recovery security tests: 75/75 passed
- Concurrent password reset tests: 19/19 passed
- TypeScript validation: Passed
- Frontend lint validation: Passed

## Remaining Work

- Complete actual password recovery regression after
  security hardening when the provider quota permits.
- Configure production email delivery and SMTP.
- Configure production HTTPS, cookie security,
  trusted proxy handling and allowed origins.
- Implement Android secure token storage.
- Implement Android password recovery deep linking.
- Complete Android authentication regression testing.
- Review provider and database partial-failure handling.
- Schedule password recovery database maintenance.
- Complete production dependency and security review.

## Security Notes

The Supabase secret key and PostgreSQL credentials
must remain on the backend.

Never expose backend secrets through EXPO_PUBLIC
environment variables or frontend application code.

Local development settings must not be treated as
production deployment configuration.
