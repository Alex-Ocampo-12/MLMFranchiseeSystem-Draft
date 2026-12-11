
from datetime import datetime
import traceback

import httpx
from pydantic import ValidationError

from app.config import get_settings
from app.database import (
    get_supabase_client,
    get_supabase_admin,
)


def main():

    print("=" * 75)
    print("MLM SUPABASE CONNECTION TEST V2")
    print(f"Started: {datetime.now()}")
    print("MODE: READ ONLY")
    print("=" * 75)

    results = {}

    # ==================================================
    # TEST 1: Environment configuration
    # ==================================================

    try:

        settings = get_settings()

        base_url = settings.SUPABASE_URL.rstrip("/")
        publishable_key = settings.SUPABASE_PUBLISHABLE_KEY
        secret_key = settings.SUPABASE_SECRET_KEY.get_secret_value()

        print("\n[TEST 1] Environment configuration")
        print(f"Environment: {settings.APP_ENV}")
        print(f"HTTPS URL: {base_url.startswith('https://')}")
        print(f"Publishable key format: "
              f"{publishable_key.startswith('sb_publishable_')}")
        print(f"Secret key format: "
              f"{secret_key.startswith('sb_secret_')}")

        results["Environment configuration"] = True

    except Exception as exc:

        print(f"[FAIL] {type(exc).__name__}")
        raise SystemExit(1)

    # ==================================================
    # TEST 2: Supabase client initialization
    # ==================================================

    print("\n[TEST 2] SDK client initialization")

    admin = None

    try:

        client = get_supabase_client()
        print("[PASS] Standard client initialized")

        admin = get_supabase_admin()
        print("[PASS] Admin client initialized")

        results["SDK initialization"] = True

    except Exception as exc:

        print(f"[FAIL] {type(exc).__name__}")
        traceback.print_tb(exc.__traceback__)

        results["SDK initialization"] = False

    # ==================================================
    # TEST 3: Direct Auth Health API
    # ==================================================

    print("\n[TEST 3] Direct Auth Health API")

    try:

        response = httpx.get(
            f"{base_url}/auth/v1/health",
            headers={
                "apikey": publishable_key,
            },
            timeout=30.0,
        )

        print(f"HTTP Status: {response.status_code}")

        success = response.status_code == 200

        results["Auth Health API"] = success

        if success:
            print("[PASS] Auth Health API reachable")
        else:
            print("[FAIL] Auth Health API request failed")

    except Exception as exc:

        print(f"[FAIL] {type(exc).__name__}")

        results["Auth Health API"] = False

    # ==================================================
    # TEST 4: Direct Auth Admin API
    # ==================================================

    print("\n[TEST 4] Direct Auth Admin API")

    try:

        response = httpx.get(
            f"{base_url}/auth/v1/admin/users",
            headers={
                "apikey": secret_key,
                "Accept": "application/json",
            },
            params={
                "page": 1,
                "per_page": 1,
            },
            timeout=30.0,
        )

        print(f"HTTP Status: {response.status_code}")
        print(
            "Content Type:",
            response.headers.get("content-type"),
        )

        success = False

        if response.status_code == 200:

            payload = response.json()

            print(f"Response type: {type(payload).__name__}")

            if isinstance(payload, dict):

                users = payload.get("users")

                print("Response fields:", list(payload.keys()))
                print(f"Users field type: {type(users).__name__}")

                if isinstance(users, list):

                    print(f"Users returned: {len(users)}")
                    print("[PASS] Direct Auth Admin API successful")

                    success = True

                else:

                    print("[FAIL] Unexpected users field format")

        else:

            print("[FAIL] Direct Auth Admin API request failed")

        results["Direct Auth Admin API"] = success

    except Exception as exc:

        print(f"[FAIL] {type(exc).__name__}")

        results["Direct Auth Admin API"] = False

    # ==================================================
    # TEST 5: Supabase SDK Auth Admin API
    # ==================================================

    print("\n[TEST 5] Supabase SDK Auth Admin API")

    try:

        if admin is None:
            raise RuntimeError("Admin client not initialized")

        users = admin.auth.admin.list_users(
            page=1,
            per_page=1,
        )

        print(f"Response type: {type(users).__name__}")
        print("[PASS] SDK Auth Admin API successful")

        results["SDK Auth Admin API"] = True

    except ValidationError as exc:

        print("[FAIL] SDK response validation failed")
        print(f"Validation errors: {exc.error_count()}")

        for error in exc.errors(
            include_input=False,
            include_context=False,
            include_url=False,
        ):

            print("-" * 50)
            print("Field:", error.get("loc"))
            print("Error type:", error.get("type"))

        results["SDK Auth Admin API"] = False

    except Exception as exc:

        print(f"[FAIL] {type(exc).__name__}")
        traceback.print_tb(exc.__traceback__)

        results["SDK Auth Admin API"] = False

    # ==================================================
    # FINAL SUMMARY
    # ==================================================

    print("\n" + "=" * 75)
    print("FINAL CONNECTION TEST SUMMARY")
    print("=" * 75)

    for test, passed in results.items():

        status = "PASS" if passed else "FAIL"

        print(f"{test:<40} {status}")

    print("=" * 75)

    if all(results.values()):

        print("OVERALL STATUS: SUCCESS")

    elif results.get("Direct Auth Admin API"):

        print("OVERALL STATUS: PARTIAL SUCCESS")
        print("Direct Admin API is working.")
        print("SDK or other test requires investigation.")

    else:

        print("OVERALL STATUS: FAILED")

    print("=" * 75)

    return 0 if all(results.values()) else 1


if __name__ == "__main__":
    raise SystemExit(main())
