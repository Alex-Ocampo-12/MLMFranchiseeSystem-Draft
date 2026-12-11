
from datetime import datetime

from app.database import (
    get_supabase_admin,
    get_supabase_client,
)


def main():

    print("=" * 70)
    print("MLM POSTGRESQL CONNECTIVITY TEST")
    print(f"Started: {datetime.now()}")
    print("MODE: READ ONLY")
    print("=" * 70)

    # TEST 1: Backend database access

    print("\n[TEST 1] Backend database access")

    try:

        admin = get_supabase_admin()

        response = (
            admin.table("system_health")
            .select("id, status, created_at")
            .eq("id", 1)
            .execute()
        )

        if not response.data:
            raise RuntimeError("Health check record not found")

        record = response.data[0]

        if record["status"] != "healthy":
            raise RuntimeError("Unexpected database status")

        print("[PASS] Database connection successful")
        print("[PASS] Database query successful")
        print("Record ID:", record["id"])
        print("Status:", record["status"])
        print("Created at:", record["created_at"])

    except Exception as exc:

        print(f"[FAIL] Error type: {type(exc).__name__}")
        print("Error code:", getattr(exc, "code", "N/A"))
        print("OVERALL STATUS: FAILED")

        return 1

    # TEST 2: Unauthorized database access

    print("\n[TEST 2] Unauthorized access protection")

    try:

        client = get_supabase_client()

        response = (
            client.table("system_health")
            .select("id, status")
            .execute()
        )

        if response.data:
            print("[FAIL] Unauthorized data access detected")
        else:
            print("[FAIL] No data exposed, but explicit denial not confirmed")

        return 1

    except Exception as exc:

        error_code = str(getattr(exc, "code", ""))

        if error_code == "42501":

            print("[PASS] Unauthorized access denied")
            print("[PASS] Database permissions enforced")

        else:

            print(f"[FAIL] Unexpected error: {type(exc).__name__}")
            print("Error code:", error_code)

            return 1

    print("\n" + "=" * 70)
    print("OVERALL STATUS: SUCCESS")
    print("=" * 70)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
