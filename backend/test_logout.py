
from datetime import datetime
from getpass import getpass

import httpx


BASE_URL = "http://127.0.0.1:8000/api/v1/auth"


def check(condition, message):

    if not condition:
        raise AssertionError(message)

    print(f"[PASS] {message}")


def auth_headers(token):

    return {
        "Authorization": f"Bearer {token}",
    }


def main():

    print("=" * 70)
    print("MLM LOGOUT INTEGRATION TEST")
    print(f"Started: {datetime.now()}")
    print("=" * 70)

    email = input("Email: ").strip()
    password = getpass("Password: ")

    try:

        with httpx.Client(timeout=90.0) as client:

            credentials = {
                "email": email,
                "password": password,
                "remember_me": True,
            }

            # ==========================================
            # TEST 1: CREATE FIRST SESSION
            # ==========================================

            login_a = client.post(
                f"{BASE_URL}/login",
                json=credentials,
            )

            check(
                login_a.status_code == 200,
                "First login successful",
            )

            session_a = login_a.json()["session"]

            # ==========================================
            # TEST 2: CREATE SECOND SESSION
            # ==========================================

            login_b = client.post(
                f"{BASE_URL}/login",
                json=credentials,
            )

            check(
                login_b.status_code == 200,
                "Second login successful",
            )

            session_b = login_b.json()["session"]

            check(
                session_a["session_id"]
                != session_b["session_id"],
                "Independent sessions created",
            )

            headers_a = auth_headers(
                session_a["access_token"]
            )

            headers_b = auth_headers(
                session_b["access_token"]
            )

            # ==========================================
            # TEST 3: VALIDATE BOTH SESSIONS
            # ==========================================

            me_a = client.get(
                f"{BASE_URL}/me",
                headers=headers_a,
            )

            me_b = client.get(
                f"{BASE_URL}/me",
                headers=headers_b,
            )

            check(
                me_a.status_code == 200,
                "First session is valid",
            )

            check(
                me_b.status_code == 200,
                "Second session is valid",
            )

            # ==========================================
            # TEST 4: LOGOUT FIRST SESSION
            # ==========================================

            logout_a = client.post(
                f"{BASE_URL}/logout",
                headers=headers_a,
            )

            check(
                logout_a.status_code == 200,
                "First session logout successful",
            )

            logout_result = logout_a.json()

            check(
                logout_result["session_id"]
                == session_a["session_id"],
                "Correct application session revoked",
            )

            check(
                bool(logout_result["revoked_at"]),
                "Revocation timestamp returned",
            )

            check(
                logout_result["provider_revoked"] is True,
                "Supabase session revoked",
            )

            # ==========================================
            # TEST 5: REJECT REVOKED ACCESS TOKEN
            # ==========================================

            revoked_me = client.get(
                f"{BASE_URL}/me",
                headers=headers_a,
            )

            check(
                revoked_me.status_code == 401,
                "Revoked access token rejected",
            )

            # ==========================================
            # TEST 6: REJECT REVOKED REFRESH TOKEN
            # ==========================================

            revoked_refresh = client.post(
                f"{BASE_URL}/refresh",
                json={
                    "refresh_token":
                        session_a["refresh_token"],
                },
            )

            check(
                revoked_refresh.status_code == 401,
                "Revoked refresh token rejected",
            )

            # ==========================================
            # TEST 7: REPEATED LOGOUT
            # ==========================================

            repeated_logout = client.post(
                f"{BASE_URL}/logout",
                headers=headers_a,
            )

            check(
                repeated_logout.status_code == 200,
                "Repeated logout handled safely",
            )

            check(
                repeated_logout.json()["revoked_at"]
                == logout_result["revoked_at"],
                "Original revocation timestamp retained",
            )

            # ==========================================
            # TEST 8: OTHER SESSION STILL ACTIVE
            # ==========================================

            other_session = client.get(
                f"{BASE_URL}/me",
                headers=headers_b,
            )

            check(
                other_session.status_code == 200,
                "Second session remains active",
            )

            # ==========================================
            # TEST 9: LOGOUT WITHOUT TOKEN
            # ==========================================

            missing_token = client.post(
                f"{BASE_URL}/logout",
            )

            check(
                missing_token.status_code == 401,
                "Missing access token rejected",
            )

            # ==========================================
            # TEST 10: LOGOUT WITH INVALID TOKEN
            # ==========================================

            invalid_token = client.post(
                f"{BASE_URL}/logout",
                headers=auth_headers(
                    "invalid-test-token"
                ),
            )

            check(
                invalid_token.status_code == 401,
                "Invalid access token rejected",
            )

            # ==========================================
            # TEST 11: CLEANUP SECOND SESSION
            # ==========================================

            cleanup = client.post(
                f"{BASE_URL}/logout",
                headers=headers_b,
            )

            check(
                cleanup.status_code == 200,
                "Second test session cleaned up",
            )

            check(
                cleanup.json()["provider_revoked"] is True,
                "Second Supabase session revoked",
            )

            print()
            print("Session A:", session_a["session_id"])
            print("Session B:", session_b["session_id"])

            print("=" * 70)
            print("OVERALL STATUS: SUCCESS")
            print("ALL 18 CHECKS PASSED")
            print("=" * 70)

            return 0

    except AssertionError as exc:

        print(f"[FAIL] {exc}")
        print("OVERALL STATUS: FAILED")

        return 1

    except Exception as exc:

        print(f"[FAIL] Error type: {type(exc).__name__}")
        print("OVERALL STATUS: FAILED")

        return 1


if __name__ == "__main__":

    raise SystemExit(main())
