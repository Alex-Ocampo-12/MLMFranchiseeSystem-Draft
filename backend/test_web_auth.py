
import math
import time

from datetime import datetime, timezone
from getpass import getpass
from http.cookies import SimpleCookie

import httpx


# ======================================================
# CONFIGURATION
# ======================================================

BASE_URL = "http://127.0.0.1:8000/api/v1/auth"

WEB_ORIGIN = "http://127.0.0.1:8082"

COOKIE_NAME = "mlm_refresh_token"

COOKIE_PATH = "/api/v1/auth/web"

TIMEOUT = 60.0

PASSED = 0
FAILED = 0


# ======================================================
# TEST HELPERS
# ======================================================

def check(condition, description):

    global PASSED, FAILED

    if condition:

        PASSED += 1
        print(f"[PASS] {description}")

    else:

        FAILED += 1
        print(f"[FAIL] {description}")

        raise AssertionError(description)


def error_code(response):

    try:

        return response.json().get(
            "detail", {}
        ).get("code")

    except Exception:

        return None


def parse_cookie(response):

    cookies = SimpleCookie()

    for header in response.headers.get_list(
        "set-cookie"
    ):

        cookies.load(header)

    return cookies.get(COOKIE_NAME)


def bearer(token):

    return {
        "Authorization": f"Bearer {token}",
    }


def parse_datetime(value):

    return datetime.fromisoformat(
        value.replace("Z", "+00:00")
    )


# ======================================================
# TEST WEB SESSION
# ======================================================

def test_web_session(
    email,
    password,
    remember_me,
):

    print()
    print("=" * 72)
    print(f"WEB SESSION TEST | REMEMBER_ME={remember_me}")
    print("=" * 72)

    access_token = None

    with httpx.Client(
        base_url=BASE_URL,

        headers={
            "Origin": WEB_ORIGIN,
            "Accept": "application/json",
        },

        timeout=TIMEOUT,

    ) as client:

        try:

            # ==========================================
            # 1. WEB LOGIN
            # ==========================================

            login_response = client.post(

                "/web/login",

                json={
                    "email": email,
                    "password": password,
                    "remember_me": remember_me,
                },

            )

            if login_response.status_code != 200:

                print(
                    "Login HTTP status:",
                    login_response.status_code,
                )

                print(
                    "Login error code:",
                    error_code(login_response),
                )

            check(

                login_response.status_code == 200,

                "Web login returned HTTP 200",

            )

            login_data = login_response.json()

            session = login_data["session"]

            access_token = session["access_token"]

            original_access_token = access_token

            session_id = session["session_id"]

            original_expiry = parse_datetime(
                session["session_expires_at"]
            )

            check(

                login_data["success"] is True,

                "Login marked successful",

            )

            check(

                login_data["user"]["active"] is True,

                "Authenticated account is active",

            )

            check(

                bool(access_token),

                "Access token returned",

            )

            check(

                "refresh_token" not in session,

                "Refresh token excluded from JSON response",

            )

            check(

                session["remember_me"] is remember_me,

                "Remember Me preference retained",

            )

            check(

                login_response.headers.get(
                    "cache-control"
                ) == "no-store",

                "Login response caching disabled",

            )

            # ==========================================
            # 2. VERIFY REFRESH COOKIE
            # ==========================================

            cookie = parse_cookie(login_response)

            check(

                cookie is not None,

                "Refresh cookie created",

            )

            check(

                bool(cookie["httponly"]),

                "HttpOnly cookie enabled",

            )

            check(

                cookie["samesite"].lower() == "strict",

                "SameSite Strict enabled",

            )

            check(

                cookie["path"] == COOKIE_PATH,

                "Cookie path is correctly restricted",

            )

            check(

                not cookie["domain"],

                "Cookie restricted to originating host",

            )

            original_refresh_token = client.cookies.get(
                COOKIE_NAME
            )

            check(

                bool(original_refresh_token),

                "Refresh cookie stored by HTTP client",

            )

            # ==========================================
            # 3. VERIFY REMEMBER ME DURATION
            # ==========================================

            remaining_hours = (

                original_expiry
                - datetime.now(timezone.utc)

            ).total_seconds() / 3600

            expected_hours = (
                720 if remember_me else 8
            )

            check(

                abs(
                    remaining_hours - expected_hours
                ) < 0.1,

                f"Session duration is {expected_hours} hours",

            )

            if remember_me:

                max_age = cookie["max-age"]

                check(

                    bool(max_age),

                    "Persistent cookie has Max-Age",

                )

                remaining_seconds = math.floor(

                    (
                        original_expiry
                        - datetime.now(timezone.utc)
                    ).total_seconds()

                )
                print()
                print("[DEBUG] Persistent cookie lifetime")
                print("Cookie Max-Age:", int(max_age))
                print("Remaining session seconds:", remaining_seconds)
                print("Maximum allowed seconds:", 30 * 86400)
                print(
                  "Difference:",
                  int(max_age) - remaining_seconds,
                    )
                print(
                  "Above maximum by:",
                  int(max_age) - (30 * 86400),
                )
                print()

                check(

                    0 < int(max_age) <= 30 * 86400

                    and abs(
                        int(max_age) - remaining_seconds
                    ) <= 60,

                    "Cookie lifetime matches session expiry",

                )

            else:

                check(

                    not cookie["max-age"]
                    and not cookie["expires"],

                    "Unchecked Remember Me uses session cookie",

                )

            # ==========================================
            # 4. VALIDATE ACCESS TOKEN
            # ==========================================

            me_response = client.get(

                "/me",

                headers=bearer(access_token),

            )

            check(

                me_response.status_code == 200,

                "Current access token accepted",

            )

            check(

                me_response.json()["session_id"]
                == session_id,

                "Session identity verified",

            )

            # ==========================================
            # 5. REJECT UNAUTHORIZED ORIGIN
            # ==========================================

            blocked_response = client.post(

                "/web/refresh",

                headers={
                    "Origin": "http://untrusted.example",
                },

            )

            check(

                blocked_response.status_code == 403,

                "Unauthorized origin rejected with cookie present",

            )

            check(

                client.cookies.get(COOKIE_NAME)
                == original_refresh_token,

                "Unauthorized request did not rotate cookie",

            )

            # ==========================================
            # 6. REFRESH USING COOKIE ONLY
            # ==========================================

            # Allow a distinct JWT issuance timestamp.

            time.sleep(2)

            refresh_response = client.post(
                "/web/refresh"
            )

            if refresh_response.status_code != 200:

                print(
                    "Refresh HTTP status:",
                    refresh_response.status_code,
                )

                print(
                    "Refresh error code:",
                    error_code(refresh_response),
                )

            check(

                refresh_response.status_code == 200,

                "Session restored using cookie only",

            )

            refreshed_session = (
                refresh_response.json()["session"]
            )

            access_token = refreshed_session[
                "access_token"
            ]

            new_refresh_token = client.cookies.get(
                COOKIE_NAME
            )

            check(

                bool(new_refresh_token)

                and new_refresh_token
                != original_refresh_token,

                "Refresh cookie successfully rotated",

            )

            check(

                access_token != original_access_token,

                "Access token successfully rotated",

            )

            check(

                "refresh_token" not in refreshed_session,

                "Refreshed token excluded from JSON response",

            )

            refreshed_cookie = parse_cookie(
                refresh_response
            )

            check(

                refreshed_cookie is not None

                and bool(refreshed_cookie["httponly"])

                and refreshed_cookie["samesite"].lower()
                == "strict"

                and refreshed_cookie["path"]
                == COOKIE_PATH,

                "Rotated cookie retains security attributes",

            )

            check(

                refreshed_session["session_id"]
                == session_id,

                "Original session ID retained",

            )

            check(

                parse_datetime(
                    refreshed_session[
                        "session_expires_at"
                    ]
                ) == original_expiry,

                "Original application expiration retained",

            )

            check(

                refreshed_session["remember_me"]
                is remember_me,

                "Remember Me retained after refresh",

            )

            # ==========================================
            # 7. VALIDATE ROTATED ACCESS TOKEN
            # ==========================================

            new_me = client.get(

                "/me",

                headers=bearer(access_token),

            )

            check(

                new_me.status_code == 200,

                "New access token accepted",

            )

            old_me = client.get(

                "/me",

                headers=bearer(
                    original_access_token
                ),

            )

            check(

                old_me.status_code == 401,

                "Previous access token rejected",

            )

            # ==========================================
            # 8. REJECT PREVIOUS REFRESH COOKIE
            # ==========================================

            with httpx.Client(

                base_url=BASE_URL,

                headers={
                    "Origin": WEB_ORIGIN,
                },

                cookies={
                    COOKIE_NAME:
                        original_refresh_token,
                },

                timeout=TIMEOUT,

            ) as replay_client:

                replay_response = (
                    replay_client.post(
                        "/web/refresh"
                    )
                )

                check(

                    replay_response.status_code == 401,

                    "Previously used refresh token rejected",

                )

            # ==========================================
            # 9. WEB LOGOUT
            # ==========================================

            logout_response = client.post(

                "/web/logout",

                headers=bearer(access_token),

            )

            check(

                logout_response.status_code == 200,

                "Web logout returned HTTP 200",

            )

            logout_data = logout_response.json()

            check(

                logout_data["session_revoked"] is True,

                "Application session revoked",

            )

            print(

                "[INFO] Supabase provider revoked:",

                logout_data["provider_revoked"],

            )

            check(

                client.cookies.get(COOKIE_NAME) is None,

                "Refresh cookie removed after logout",

            )

            deleted_cookie = parse_cookie(
                logout_response
            )

            check(

                deleted_cookie is not None

                and deleted_cookie["max-age"] == "0",

                "Cookie deletion header returned",

            )

            # ==========================================
            # 10. VERIFY SESSION REVOCATION
            # ==========================================

            revoked_me = client.get(

                "/me",

                headers=bearer(access_token),

            )

            check(

                revoked_me.status_code == 401,

                "Logged-out access token rejected",

            )

            missing_cookie = client.post(
                "/web/refresh"
            )

            check(

                missing_cookie.status_code == 401

                and error_code(missing_cookie)
                == "REFRESH_COOKIE_REQUIRED",

                "Refresh denied after cookie removal",

            )

            with httpx.Client(

                base_url=BASE_URL,

                headers={
                    "Origin": WEB_ORIGIN,
                },

                cookies={
                    COOKIE_NAME:
                        new_refresh_token,
                },

                timeout=TIMEOUT,

            ) as revoked_client:

                revoked_refresh = (
                    revoked_client.post(
                        "/web/refresh"
                    )
                )

                check(

                    revoked_refresh.status_code == 401,

                    "Revoked refresh token rejected",

                )

            print()
            print(
                f"REMEMBER_ME={remember_me} TEST COMPLETE"
            )

        finally:

            # ==========================================
            # CLEANUP IF A TEST FAILS
            # ==========================================

            if client.cookies.get(COOKIE_NAME):

                print()
                print("[INFO] Cleaning up test session...")

                try:

                    cleanup_response = client.post(

                        "/web/logout",

                        headers=(
                            bearer(access_token)
                            if access_token
                            else {}
                        ),

                    )

                    cleanup_confirmed = (
                        cleanup_response.status_code == 200

                        and cleanup_response.json().get(
                            "session_revoked"
                        ) is True
                    )

                    if cleanup_confirmed:

                        print("[INFO] Cleanup successful.")

                    else:

                        print(
                            "[WARNING] Session cleanup "
                            "could not be confirmed."
                        )

                except Exception:

                    print(
                        "[WARNING] Session cleanup failed. "
                        "Check the database."
                    )


# ======================================================
# MAIN
# ======================================================

def main():

    global FAILED

    print("=" * 72)
    print("MLM WEB AUTHENTICATION - AUTOMATED QA")
    print("=" * 72)

    print("API:", BASE_URL)
    print("Origin:", WEB_ORIGIN)

    print()
    print("MODE: DEVELOPMENT TEST")
    print("Credentials and tokens will not be printed.")

    email = input("\nEmail: ").strip()

    password = getpass("Password: ")

    try:

        # Test browser session cookie.

        test_web_session(
            email,
            password,
            remember_me=False,
        )

        # Test persistent browser cookie.

        test_web_session(
            email,
            password,
            remember_me=True,
        )

    except AssertionError:

        print()
        print(
            "[STOPPED] A validation check failed."
        )

    except Exception as exc:

        FAILED += 1

        print()
        print(
            "[ERROR]",
            type(exc).__name__,
        )

    finally:

        print()
        print("=" * 72)
        print("FINAL TEST SUMMARY")
        print("=" * 72)

        print(f"PASSED: {PASSED}")
        print(f"FAILED: {FAILED}")

        if FAILED == 0:

            print("RESULT: ALL TESTS PASSED")

        else:

            print("RESULT: TEST FAILED")

        print("=" * 72)

    return 0 if FAILED == 0 else 1


if __name__ == "__main__":

    raise SystemExit(main())
