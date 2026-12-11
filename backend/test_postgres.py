
from datetime import datetime

from app.postgres import get_postgres_connection


def main():

    print("=" * 70)
    print("MLM DIRECT POSTGRESQL CONNECTION TEST")
    print(f"Started: {datetime.now()}")
    print("MODE: READ ONLY")
    print("=" * 70)

    try:

        with get_postgres_connection() as conn:

            print("[PASS] PostgreSQL connection established")

            with conn.cursor() as cur:

                # TEST 1: Database connectivity
                cur.execute("SELECT 1 AS connection_test")

                print("[PASS] Database query successful")
                print("Result:", cur.fetchone())

                # TEST 2: Database information
                cur.execute("""
                    SELECT
                        current_database() AS database,
                        current_user AS connected_user,
                        NOW() AS server_time
                """)

                print("\n[PASS] Database information retrieved")
                print(cur.fetchone())

                # TEST 3: Private login attempts table
                cur.execute("""
                    SELECT COUNT(*) AS total_records
                    FROM private.login_attempts
                """)

                print("\n[PASS] Login attempts table accessible")
                print(cur.fetchone())

                # TEST 4: Verify RLS
                cur.execute("""
                    SELECT rowsecurity AS rls_enabled
                    FROM pg_tables
                    WHERE schemaname = 'private'
                    AND tablename = 'login_attempts'
                """)

                result = cur.fetchone()

                if not result or not result["rls_enabled"]:
                    raise RuntimeError("RLS verification failed")

                print("[PASS] Row Level Security enabled")

        print("\n" + "=" * 70)
        print("OVERALL STATUS: SUCCESS")
        print("=" * 70)

        return 0

    except Exception as exc:

        print(f"[FAIL] Error type: {type(exc).__name__}")
        print("SQLSTATE:", getattr(exc, "sqlstate", "N/A"))

        print("\nOVERALL STATUS: FAILED")

        return 1


if __name__ == "__main__":
    raise SystemExit(main())
