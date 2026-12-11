"""Step 9.7: development-only reset concurrency integration test.

Real PostgreSQL recovery rows, locks and transactions. Synthetic identity;
account lookup and all Supabase Auth operations mocked. No real email or
password changes. Run from backend: python test_concurrent_password_reset.py
"""
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from secrets import token_urlsafe
from threading import Barrier, Lock
from types import SimpleNamespace
from unittest.mock import patch
from uuid import uuid4

from fastapi import HTTPException

from app.config import get_settings
from app.postgres import get_postgres_connection as real_connection
from app.schemas.auth import ResetPasswordRequest
from app.services import reset_service as service


RUN_ID = uuid4().hex
EMAIL = f"qa-reset-{RUN_ID}@example.com"
USER_ID = str(uuid4())
STATES = [token_urlsafe(32) for _ in range(3)]
VERIFIERS = [token_urlsafe(64) for _ in STATES]
CODES = [str(uuid4()) for _ in STATES]
IDS = [str(uuid4()) for _ in STATES]
PASSWORD = "QaOnly!" + uuid4().hex + "A1"
EXCHANGE_BARRIER = Barrier(2, timeout=30)
MUTEX = Lock()
EXCHANGES = []
UPDATES = []
SIGNOUTS = []
PASSED = 0


def check(condition, description):
    global PASSED
    if not condition:
        raise AssertionError(description)
    PASSED += 1
    print(f"[PASS] {description}", flush=True)


class CursorProxy:
    """Intercept only the account lookup; leave transactional SQL intact."""
    def __init__(self, cursor):
        self.cursor = cursor
        self.profile_pending = False

    def execute(self, query, params=None):
        sql = " ".join(query.lower().split())
        self.profile_pending = False
        if "from public.profiles p" in sql and "join auth.users u" in sql:
            if tuple(map(str, params or ())) != (USER_ID,):
                raise AssertionError("Unexpected account lookup")
            self.profile_pending = True
            return self
        # Extra fail-closed guard on the application session update.
        if sql.startswith("update private.user_sessions"):
            if tuple(map(str, params or ())) != (USER_ID,):
                raise AssertionError("Refusing to update non-test sessions")
        self.cursor.execute(query, params)
        return self

    def fetchone(self):
        if self.profile_pending:
            self.profile_pending = False
            return {"active": True, "email": EMAIL, "user_banned": False}
        return self.cursor.fetchone()

    @property
    def rowcount(self):
        return self.cursor.rowcount


class ConnectionProxy:
    def __init__(self, connection):
        self.connection = connection

    @contextmanager
    def cursor(self):
        with self.connection.cursor() as cur:
            yield CursorProxy(cur)


@contextmanager
def isolated_connection():
    with real_connection() as conn:
        yield ConnectionProxy(conn)


class FakeProvider:
    """No network transport. Unexpected calls fail rather than go online."""
    def __init__(self, *args, **kwargs):
        pass

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def post(self, url, *, params, json):
        if not url.endswith("/token") or params != {"grant_type": "pkce"}:
            raise AssertionError("Unexpected provider POST")
        idx = CODES.index(json["auth_code"])
        if idx not in (0, 1) or json["code_verifier"] != VERIFIERS[idx]:
            raise AssertionError("Unexpected code exchange or verifier")
        with MUTEX:
            EXCHANGES.append(idx)
        # Both real consume transactions have committed before either reset
        # can proceed to the email advisory lock. This forces the race.
        EXCHANGE_BARRIER.wait()
        return SimpleNamespace(status_code=200, json=lambda: {
            "access_token": f"mock-token-{idx}",
            "user": {"id": USER_ID, "email": EMAIL},
        })

    def put(self, url, *, headers, json):
        if not url.endswith("/user") or json != {"password": PASSWORD}:
            raise AssertionError("Unexpected password update")
        token = headers.get("Authorization")
        if token not in ("Bearer mock-token-0", "Bearer mock-token-1"):
            raise AssertionError("Unexpected provider authorization")
        with MUTEX:
            UPDATES.append(int(token[-1]))
        return SimpleNamespace(status_code=200)


def fake_sign_out(token, *, scope):
    if token not in ("mock-token-0", "mock-token-1") or scope not in ("global", "local"):
        raise AssertionError("Unexpected provider sign-out")
    with MUTEX:
        SIGNOUTS.append((int(token[-1]), scope))


def fake_admin():
    return SimpleNamespace(auth=SimpleNamespace(admin=SimpleNamespace(sign_out=fake_sign_out)))


def seed():
    with real_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT COUNT(*) AS n FROM auth.users WHERE id = %s OR LOWER(email) = %s", (USER_ID, EMAIL))
            if cur.fetchone()["n"] != 0:
                raise AssertionError("Synthetic identity collision; aborting")
            cur.execute("SELECT COUNT(*) AS n FROM private.user_sessions WHERE user_id = %s", (USER_ID,))
            if cur.fetchone()["n"] != 0:
                raise AssertionError("Synthetic identity already has sessions; aborting")
            for rid, state, verifier in zip(IDS, STATES, VERIFIERS):
                cur.execute("""
                    INSERT INTO private.password_recovery_requests
                        (id, email, state_hash, code_verifier, created_at, expires_at)
                    VALUES (%s, %s, %s, %s, clock_timestamp(),
                            clock_timestamp() + INTERVAL '1 hour')
                """, (rid, EMAIL, service.hash_recovery_state(state), verifier))
            cur.execute("INSERT INTO private.login_attempts (email, failed_attempts) VALUES (%s, 2)", (EMAIL,))


def attempt(idx):
    request = ResetPasswordRequest(code=CODES[idx], password=PASSWORD, confirm_password=PASSWORD)
    try:
        response = service.reset_user_password(request, STATES[idx])
        return {"idx": idx, "status": 200, "success": response.success,
                "revoked_sessions": response.revoked_sessions,
                "provider_revoked": response.provider_revoked}
    except HTTPException as exc:
        return {"idx": idx, "status": exc.status_code, "code": exc.detail.get("code")}


def read_rows():
    with real_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT id::text AS id, consumed_at, completed_at, invalidated_at,
                       LENGTH(code_verifier) AS verifier_length
                FROM private.password_recovery_requests WHERE email = %s
            """, (EMAIL,))
            return {row["id"]: row for row in cur.fetchall()}


def run_tests():
    rows = read_rows()
    check(len(rows) == 3, "Three isolated recovery requests created")
    check(all(r["verifier_length"] == 86 and r["consumed_at"] is None
              and r["invalidated_at"] is None and r["completed_at"] is None
              for r in rows.values()), "All three requests start pending")

    # Patch only this process; the running Uvicorn server is unaffected.
    with patch.object(service, "get_postgres_connection", isolated_connection), \
         patch.object(service.httpx, "Client", FakeProvider), \
         patch.object(service, "get_supabase_admin", fake_admin):
        print("\nTEST 1 - TWO DISTINCT RECOVERY REQUESTS RACING", flush=True)
        with ThreadPoolExecutor(max_workers=2) as pool:
            futures = [pool.submit(attempt, i) for i in (0, 1)]
            results = [f.result() for f in futures]
        for result in results:
            print(f"Request {result['idx'] + 1}: {result}")
        check(sorted(EXCHANGES) == [0, 1], "Both requests reached mocked PKCE exchange")
        wins = [r for r in results if r["status"] == 200 and r.get("success") is True]
        losses = [r for r in results if r["status"] == 400 and r.get("code") == "RECOVERY_REQUEST_INVALIDATED"]
        check(len(wins) == 1, "Exactly one successful reset")
        check(len(losses) == 1, "Other reset rejected with RECOVERY_REQUEST_INVALIDATED")
        winner, loser = wins[0]["idx"], losses[0]["idx"]
        check(UPDATES == [winner], "Exactly one mocked provider password update")
        check(wins[0]["provider_revoked"] is True and wins[0]["revoked_sessions"] == 0,
              "Winner reports mocked global sign-out and zero real sessions")
        check(sorted(SIGNOUTS) == sorted([(winner, "global"), (loser, "local")]),
              "Winner global sign-out and loser temporary-session cleanup")

        print("\nTEST 2 - DATABASE OUTCOME", flush=True)
        rows = read_rows()
        w, l, p = rows[IDS[winner]], rows[IDS[loser]], rows[IDS[2]]
        check(len(rows) == 3, "All three audit records preserved")
        check(w["consumed_at"] is not None and w["completed_at"] is not None and w["invalidated_at"] is None,
              "Winner completed and not invalidated")
        check(l["consumed_at"] is not None and l["completed_at"] is None and l["invalidated_at"] is not None,
              "Consumed competing request invalidated")
        check(p["consumed_at"] is None and p["completed_at"] is None and p["invalidated_at"] is not None,
              "Unused third recovery request also invalidated")
        check(all(r["verifier_length"] == 0 for r in rows.values()), "All three PKCE verifiers cleared")
        with real_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT failed_attempts, locked_until FROM private.login_attempts WHERE email = %s", (EMAIL,))
                login = cur.fetchone()
        check(login["failed_attempts"] == 0 and login["locked_until"] is None,
              "Synthetic login attempt state reset")

        print("\nTEST 3 - REPLAY PROTECTION", flush=True)
        for i in range(3):
            result = attempt(i)
            check(result["status"] == 400 and result.get("code") == "RECOVERY_REQUEST_INVALID",
                  f"Request {i + 1} cannot be reused")
        check(sorted(EXCHANGES) == [0, 1] and UPDATES == [winner],
              "Replay attempts never reach provider")


def cleanup():
    with real_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM private.password_recovery_requests WHERE email = %s AND id::text = ANY(%s)", (EMAIL, IDS))
            cur.execute("DELETE FROM private.login_attempts WHERE email = %s", (EMAIL,))
    with real_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT COUNT(*) AS n FROM private.password_recovery_requests WHERE email = %s", (EMAIL,))
            remaining = cur.fetchone()["n"]
            cur.execute("SELECT COUNT(*) AS n FROM private.login_attempts WHERE email = %s", (EMAIL,))
            remaining += cur.fetchone()["n"]
    check(remaining == 0, "Isolated test records cleaned up")


if __name__ == "__main__":
    if get_settings().APP_ENV != "development":
        raise SystemExit("Refusing to run outside development.")
    print("STEP 9.7 - CONCURRENT PASSWORD RESET TEST")
    print("Actual PostgreSQL | Mocked provider and account lookup | No real password changes")
    print(f"Test run ID: {RUN_ID}", flush=True)
    seeded = False
    try:
        seed()
        seeded = True
        run_tests()
    finally:
        if seeded:
            cleanup()
    print(f"\nTOTAL CHECKS PASSED: {PASSED}")
