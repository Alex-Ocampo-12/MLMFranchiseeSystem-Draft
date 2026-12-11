
from datetime import datetime

import httpx


BASE_URL = "http://127.0.0.1:8000/api/v1/auth"


EXPECTED_MESSAGE = (
    "If an eligible account exists for this email, "
    "password reset instructions will be sent."
)


def check(condition, message):

    if not condition:
        raise AssertionError(message)

    print(f"[PASS] {message}")


def main():

    print("=" * 70)
    print("MLM FORGOT PASSWORD INTEGRATION TEST")
    print(f"Started: {datetime.now()}")
    print("=" * 70)

    email = input("Registered email: ").strip()

    try:

        with httpx.Client(timeout=90.0) as client:

            # ==========================================
            # TEST 1: INVALID EMAIL
            # ==========================================

            invalid = client.post(
                f"{BASE_URL}/forgot-password",
                json={
                    "email": "invalid-email",
                },
            )

            check(
                invalid.status_code == 422,
                "Invalid email format rejected",
            )

            # ==========================================
            # TEST 2: MISSING EMAIL
            # ==========================================

            missing = client.post(
                f"{BASE_URL}/forgot-password",
                json={},
            )

            check(
                missing.status_code == 422,
                "Missing email rejected",
            )

            # ==========================================
            # TEST 3: RECOVERY LANDING PAGE
            # ==========================================

            landing = client.get(
                f"{BASE_URL}/recovery",
            )

            check(
                landing.status_code == 200,
                "Recovery landing page accessible",
            )

            check(
                "No password has been changed."
                in landing.text,
                "Recovery landing page is non-mutating",
            )

            # ==========================================
            # TEST 4: PASSWORD RECOVERY REQUEST
            # ==========================================

            response = client.post(
                f"{BASE_URL}/forgot-password",
                json={
                    "email": email,
                },
            )

            check(
                response.status_code == 202,
                "Password recovery request accepted",
            )

            result = response.json()

            check(
                result["success"] is True,
                "Success response returned",
            )

            check(
                result["message"] == EXPECTED_MESSAGE,
                "Generic recovery response returned",
            )

            # ==========================================
            # TEST 5: RESPONSE SECURITY
            # ==========================================

            check(
                set(result.keys())
                == {"success", "message"},
                "No unexpected or sensitive fields exposed",
            )

            check(
                response.headers.get("Cache-Control")
                == "no-store",
                "Response caching disabled",
            )

            # ==========================================
            # SUMMARY
            # ==========================================

            print()
            print("=" * 70)
            print("API STATUS: SUCCESS")
            print("ALL 9 AUTOMATED CHECKS PASSED")
            print(
                "EMAIL DELIVERY: "
                "MANUAL VERIFICATION REQUIRED"
            )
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
