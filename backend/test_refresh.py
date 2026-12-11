
from getpass import getpass
from datetime import datetime
import time

import httpx


BASE_URL = "http://127.0.0.1:8000/api/v1/auth"


def check(condition, message):

    if not condition:
        raise AssertionError(message)

    print(f"[PASS] {message}")


def main():

    print("=" * 70)
    print("MLM TOKEN REFRESH INTEGRATION TEST")
    print(f"Started: {datetime.now()}")
    print("=" * 70)

    email = input("Email: ").strip()
    password = getpass("Password: ")

    try:

        with httpx.Client(timeout=90.0) as client:

            # ==========================================
            # TEST 1: LOGIN
            # ==========================================

            login_response = client.post(
                f"{BASE_URL}/login",
                json={
                    "email": email,
                    "password": password,
                    "remember_me": True,
                },
            )

            check(
                login_response.status_code == 200,
                "Login successful",
            )

            original_session = (
                login_response.json()["session"]
            )

            old_access_token = (
                original_session["access_token"]
            )

            old_refresh_token = (
                original_session["refresh_token"]
            )

            original_session_id = (
                original_session["session_id"]
            )

            original_expiration = (
                original_session["session_expires_at"]
            )

            # ==========================================
            # TEST 2: VALIDATE ORIGINAL ACCESS TOKEN
            # ==========================================

            me_response = client.get(
                f"{BASE_URL}/me",
                headers={
                    "Authorization": (
                        f"Bearer {old_access_token}"
                    ),
                },
            )

            check(
                me_response.status_code == 200,
                "Original access token is valid",
            )

            # Allow the new JWT issuance time to differ.

            time.sleep(2)

            # ==========================================
            # TEST 3: REFRESH SESSION
            # ==========================================

            refresh_response = client.post(
                f"{BASE_URL}/refresh",
                json={
                    "refresh_token": old_refresh_token,
                },
            )

            check(
                refresh_response.status_code == 200,
                "Session refresh successful",
            )

            new_session = (
                refresh_response.json()["session"]
            )

            # ==========================================
            # TEST 4: TOKEN ROTATION
            # ==========================================

            check(
                new_session["access_token"]
                != old_access_token,

                "Access token renewed",
            )

            check(
                new_session["refresh_token"]
                != old_refresh_token,

                "Refresh token rotated",
            )

            # ==========================================
            # TEST 5: SESSION ID RETAINED
            # ==========================================

            check(
                new_session["session_id"]
                == original_session_id,

                "Original application session ID retained",
            )

            # ==========================================
            # TEST 6: EXPIRATION RETAINED
            # ==========================================

            check(
                new_session["session_expires_at"]
                == original_expiration,

                "Original session expiration retained",
            )

            # ==========================================
            # TEST 7: REMEMBER ME RETAINED
            # ==========================================

            check(
                new_session["remember_me"] is True,
                "Remember Me preference retained",
            )

            # ==========================================
            # TEST 8: VALIDATE RENEWED ACCESS TOKEN
            # ==========================================

            new_me_response = client.get(
                f"{BASE_URL}/me",
                headers={
                    "Authorization": (
                        "Bearer "
                        + new_session["access_token"]
                    ),
                },
            )

            check(
                new_me_response.status_code == 200,
                "Renewed access token is valid",
            )

            # ==========================================
            # TEST 9: REJECT OLD ACCESS TOKEN
            # ==========================================

            old_me_response = client.get(
                f"{BASE_URL}/me",
                headers={
                    "Authorization": (
                        f"Bearer {old_access_token}"
                    ),
                },
            )

            check(
                old_me_response.status_code == 401,
                "Old access token rejected by application",
            )

            # ==========================================
            # TEST 10: REJECT OLD REFRESH TOKEN
            # ==========================================

            reused_response = client.post(
                f"{BASE_URL}/refresh",
                json={
                    "refresh_token": old_refresh_token,
                },
            )

            check(
                reused_response.status_code == 401,
                "Previously used refresh token rejected",
            )

            # ==========================================
            # TEST 11: REJECT INVALID REFRESH TOKEN
            # ==========================================

            invalid_response = client.post(
                f"{BASE_URL}/refresh",
                json={
                    "refresh_token": "invalid-test-token",
                },
            )

            check(
                invalid_response.status_code == 401,
                "Invalid refresh token rejected",
            )

            # ==========================================
            # SUMMARY
            # ==========================================

            print()
            print("Session ID:", original_session_id)
            print("Session expiration:", original_expiration)

            print("=" * 70)
            print("OVERALL STATUS: SUCCESS")
            print("ALL 12 CHECKS PASSED")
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
