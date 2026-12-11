
from datetime import datetime
from getpass import getpass

from app.database import (
    get_supabase_client,
    get_supabase_admin,
)


def main():

    print("=" * 70)
    print("MLM AUTHENTICATION LOGIN TEST")
    print(f"Started: {datetime.now()}")
    print("=" * 70)

    email = input("Email: ").strip()
    password = getpass("Password: ")

    client = None
    signed_in = False

    try:

        # ==================================================
        # TEST 1: Actual authentication
        # ==================================================

        print("\n[TEST 1] Supabase authentication")

        client = get_supabase_client()

        response = client.auth.sign_in_with_password({
            "email": email,
            "password": password,
        })

        if not response.user or not response.session:
            raise RuntimeError("Authentication unsuccessful")

        signed_in = True

        user = response.user
        session = response.session

        print("[PASS] Email and password authenticated")
        print("[PASS] User identity verified")
        print("[PASS] Session generated")
        print("User ID:", user.id)

        # ==================================================
        # TEST 2: Application profile
        # ==================================================

        print("\n[TEST 2] Application profile")

        admin = get_supabase_admin()

        result = (
            admin.table("profiles")
            .select(
                "id, name, role_id, access_mode, "
                "custom_access, active"
            )
            .eq("id", user.id)
            .execute()
        )

        if not result.data:
            raise RuntimeError("User profile not found")

        profile = result.data[0]

        print("[PASS] User profile found")

        if not profile["active"]:
            raise RuntimeError("Account is inactive")

        print("[PASS] Account is active")
        print("Name:", profile["name"])
        print("Role ID:", profile["role_id"])

        # ==================================================
        # TEST 3: Role and permissions
        # ==================================================

        print("\n[TEST 3] Role and permissions")

        result = (
            admin.table("roles")
            .select("id, name, access")
            .eq("id", profile["role_id"])
            .execute()
        )

        if not result.data:
            raise RuntimeError("Assigned role not found")

        role = result.data[0]

        if profile["access_mode"] == "custom":
            permissions = profile["custom_access"]
        else:
            permissions = role["access"]

        print("[PASS] Role validated")
        print("[PASS] Permissions retrieved")
        print("Role:", role["name"])
        print("Access mode:", profile["access_mode"])
        print("Total permissions:", len(permissions))

        # ==================================================
        # TEST 4: Session verification
        # ==================================================

        print("\n[TEST 4] Session verification")

        if not session.access_token:
            raise RuntimeError("Access token missing")

        if not session.refresh_token:
            raise RuntimeError("Refresh token missing")

        print("[PASS] Access token generated")
        print("[PASS] Refresh token generated")

        print("\n" + "=" * 70)
        print("OVERALL LOGIN STATUS: SUCCESS")
        print("=" * 70)

        return 0

    except Exception as exc:

        print(f"[FAIL] Error type: {type(exc).__name__}")
        print("Error code:", getattr(exc, "code", "N/A"))

        print("\n" + "=" * 70)
        print("OVERALL LOGIN STATUS: FAILED")
        print("=" * 70)

        return 1

    finally:

        if client is not None and signed_in:

            try:

                client.auth.sign_out({"scope": "local"})

                print("[PASS] Test session signed out")

            except Exception as exc:

                print("[WARNING] Session cleanup failed")
                print("Error type:", type(exc).__name__)


if __name__ == "__main__":
    raise SystemExit(main())
