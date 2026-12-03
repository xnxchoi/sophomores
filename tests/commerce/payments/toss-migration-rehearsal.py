"""DDL smoke by default; --registered also drives the real Payload chain."""
from pathlib import Path
import os
import re
import shutil
import subprocess
import tempfile
import time
import sys
from urllib.parse import urlencode


ROOT = Path(__file__).resolve().parents[3]


def require_normal_pressure():
    pressure = subprocess.check_output(
        ["sysctl", "-n", "kern.memorystatus_vm_pressure_level"], text=True
    ).strip()
    if pressure != "1":
        raise RuntimeError(f"Require NORMAL host pressure; observed level {pressure}")


def migration_sql():
    path = ROOT / "src/payload/migrations/20261203_000100_toss_additive.ts"
    statements = re.findall(r"await db\.execute\(sql`(.*?)`\)", path.read_text(), re.S)
    if len(statements) != 2 or any("${" in statement for statement in statements):
        raise RuntimeError("Expected exact static SQL for up and down")
    return statements


def rehearse(pg_bin, root, registered):
    data, socket = root / "data", root / "s"
    socket.mkdir(mode=0o700)
    env = {"PATH": "/usr/bin:/bin", "HOME": str(root), "LC_ALL": "C"}

    def run(tool, *args, input=None, check=True):
        return subprocess.run([str(pg_bin / tool), *map(str, args)], env=env, text=True,
                              input=input, capture_output=True, check=check, timeout=40)

    def sql(body, want_error=None):
        result = run("psql", "-XqAt", "-v", "ON_ERROR_STOP=1", "-h", socket, "-p", "58329",
                     "-U", "toss_fixture_owner", "-d", "postgres", input=body, check=False)
        if want_error is not None:
            if result.returncode == 0 or want_error not in result.stderr:
                raise RuntimeError("Expected SQL refusal; received " + result.stderr[:500])
        elif result.returncode:
            raise RuntimeError(result.stderr[:1000])
        return result.stdout.strip()

    require_normal_pressure()
    run("initdb", "-D", data, "-U", "toss_fixture_owner", "-A", "trust", "--no-instructions")
    require_normal_pressure()
    server = None
    try:
        with (root / "postgres.log").open("wb") as log:
            # Foreground process: its exact PID stays directly owned and visible to the guard.
            server = subprocess.Popen([str(pg_bin / "postgres"), "-D", str(data), "-c", "listen_addresses=",
                "-c", f"unix_socket_directories={socket}", "-p", "58329", "-c", "shared_buffers=16MB"],
                env=env, stdout=log, stderr=log)
        for _ in range(60):
            require_normal_pressure()
            if server.poll() is not None:
                raise RuntimeError("Owned fixture exited before it was ready")
            if run("pg_isready", "-h", socket, "-p", "58329", "-t", "1", check=False).returncode == 0:
                break
            time.sleep(0.25)
        else:
            raise RuntimeError("Owned fixture did not become ready")
        if sql("SELECT current_user || ':' || current_setting('data_directory') || ':' || "
               "(inet_server_addr() IS NULL)::text;") != f"toss_fixture_owner:{data}:true":
            raise RuntimeError("Refusing an unexpected database target")
        up, down = migration_sql()
        sql("""
          CREATE TYPE enum_transactions_payment_method AS ENUM ('portone');
          CREATE TYPE enum_transactions_portone_payment_mode AS ENUM ('test', 'live', 'manual');
          CREATE TYPE enum_orders_payment_provider AS ENUM ('portone', 'stripe', 'bank-transfer', 'complimentary');
          CREATE TABLE transactions (
            id int PRIMARY KEY, payment_method enum_transactions_payment_method, status text NOT NULL,
            portone_payment_i_d varchar NOT NULL UNIQUE, portone_prepare_key varchar NOT NULL UNIQUE,
            portone_snapshot jsonb NOT NULL, portone_snapshot_hash varchar NOT NULL,
            portone_payment_mode enum_transactions_portone_payment_mode,
            portone_store_i_d varchar NOT NULL, portone_channel_key varchar NOT NULL
          );
          CREATE TABLE orders (
            id int PRIMARY KEY, payment_provider enum_orders_payment_provider DEFAULT 'portone',
            transaction_id int REFERENCES transactions(id), receipt text
          );
          CREATE TABLE holds (id int PRIMARY KEY, transaction_id int REFERENCES transactions(id), hold text);
          INSERT INTO transactions VALUES
            (1, 'portone', 'succeeded', 'legacy-order', 'legacy-prepare', '{"amount":45000}', 'a', 'live', 'legacy-store', 'legacy-channel'),
            (2, 'portone', 'pending', 'held-order', 'held-prepare', '{"amount":20000}', 'b', 'test', 'legacy-store', 'legacy-test'),
            (3, 'portone', 'processing', 'manual-order', 'manual-prepare', '{"amount":15000}', 'c', 'manual', 'bank-transfer', 'bank-transfer');
          INSERT INTO orders VALUES (1, 'portone', 1, 'historic-receipt'), (2, 'bank-transfer', 3, 'historic-transfer');
          INSERT INTO holds VALUES (1, 2, 'historical-review-hold');
        """)
        history = """
          SELECT jsonb_agg(to_jsonb(old) ORDER BY id) FROM (
            SELECT id, payment_method, status, portone_payment_i_d, portone_prepare_key,
              portone_snapshot, portone_snapshot_hash, portone_payment_mode, portone_store_i_d, portone_channel_key
            FROM transactions WHERE id <= 3
          ) old;
          SELECT jsonb_agg(to_jsonb(orders) ORDER BY id) FROM orders WHERE id <= 2;
          SELECT jsonb_agg(to_jsonb(holds) ORDER BY id) FROM holds;
        """
        before = sql(history)
        require_normal_pressure()
        sql("BEGIN;" + up + "COMMIT;")
        if sql(history) != before:
            raise RuntimeError("Upgrade altered historical data")
        sql("BEGIN;" + down + "COMMIT;")
        if sql(history) != before:
            raise RuntimeError("Pre-write rollback altered historical data")
        sql("BEGIN;" + up + "COMMIT;")
        sql("""INSERT INTO transactions (id, payment_method, status, toss_payment_i_d, toss_prepare_key,
               toss_snapshot, toss_snapshot_hash, toss_payment_mode, toss_client_key)
               VALUES (4, 'toss', 'pending', 'new-order', 'new-prepare', '{"amount":45000}', 'd', 'test', 'synthetic-widget');""")
        sql("UPDATE transactions SET portone_store_i_d = 'cross-provider' WHERE id = 4;", "transactions_provider_data_check")
        sql("UPDATE transactions SET toss_client_key = 'cross-provider' WHERE id = 1;", "transactions_provider_data_check")
        sql("BEGIN;" + down + "COMMIT;", "Toss rows exist")
        if sql(history) != before or sql("SELECT toss_client_key FROM transactions WHERE id=4;") != "synthetic-widget":
            raise RuntimeError("Unsafe rollback refusal changed rows")
        print("PASS: isolated SQL upgrade, exact historical rows and links, provider separation, pre-write rollback, post-write rollback refusal")
        if registered:
            registered_chain(pg_bin, root, sql)
    finally:
        if server is not None and server.poll() is None:
            run("pg_ctl", "-D", data, "-m", "fast", "-w", "stop")
            server.wait(timeout=10)
        if (data / "postmaster.pid").exists():
            raise RuntimeError(f"Owned disposable cluster has unconfirmed cleanup; kept {root}")


def registered_chain(pg_bin, root, sql):
    require_normal_pressure()
    for directory in (ROOT, *ROOT.parents):
        if any((directory / name).exists() for name in (".env", ".env.local", ".env.production", ".env.production.local")):
            raise RuntimeError("Refusing candidate phase with dotenv files in its ancestry")
    # Extract the exact prior application without creating a branch or touching main.
    legacy = root / "legacy"
    legacy.mkdir()
    revision = "21a8c9c835cc50943a8786db2f5465884ef9551c"
    archive = root / "legacy.tar"
    with archive.open("wb") as output:
        subprocess.run(["git", "archive", revision], cwd=ROOT, stdout=output, check=True, timeout=45)
    subprocess.run(["/usr/bin/tar", "-xf", archive, "-C", legacy], check=True, timeout=45)
    archive.unlink()
    (legacy / "node_modules").symlink_to(ROOT / "node_modules", target_is_directory=True)
    relative = Path("tests/commerce/payments/toss-registered-chain.mts")
    (legacy / relative).parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(ROOT / relative, legacy / relative)
    sql("CREATE DATABASE toss_chain;")
    node = shutil.which("node")
    if not node:
        raise RuntimeError("Installed Node was not found")
    environment = {
        "HOME": str(root), "PATH": os.environ["PATH"], "CI": "1", "NODE_ENV": "production",
        # Do not inherit NODE_OPTIONS: a preload would run before the socket fence.
        "NODE_OPTIONS": "--max-old-space-size=1536", "LC_ALL": "C",
        "PAYLOAD_SECRET": "isolated-toss-migration-proof-not-a-real-secret",
        "BETTER_AUTH_SECRET": "isolated-fixture-auth-proof-not-a-real-secret",
        "NEXT_PUBLIC_SERVER_URL": "http://localhost:3000", "DISABLE_PAYLOAD_HMR": "true",
        "TOSS_MIGRATION_REHEARSAL": "synthetic-disposable", "TOSS_PAYMENT_MODE": "disabled",
        "PORTONE_PAYMENT_MODE": "disabled", "MEMBER_AUTH_MODE": "disabled", "PHONE_VERIFICATION_MODE": "disabled",
        "DATABASE_URI": "postgresql://toss_fixture_owner@127.0.0.1/toss_chain?"
                        + urlencode({"host": str(root / "s"), "port": 58329}),
    }
    for cwd, phase in [(legacy, "legacy-baseline"), (ROOT, "upgrade"), (legacy, "legacy-upgraded"),
                       (ROOT, "down"), (legacy, "legacy-rolledback"), (ROOT, "upgrade"), (ROOT, "settle")]:
        require_normal_pressure()
        subprocess.run([node, "--import", "tsx", "--import", "./tests/support/css-modules.mjs",
                        str(relative), phase, str(root)], cwd=cwd, env=environment, check=True, timeout=140)
    # A normal refusal must not alter or drop the committed Toss transaction.
    require_normal_pressure()
    args = [str(pg_bin / "psql"), "-XqAt", "-v", "ON_ERROR_STOP=1", "-h", str(root / "s"),
            "-p", "58329", "-U", "toss_fixture_owner", "-d", "toss_chain"]
    pg_env = {"PATH": "/usr/bin:/bin", "HOME": str(root), "LC_ALL": "C"}
    def refunded_orders():
        return subprocess.check_output(args + ["-c",
            "SELECT id FROM orders WHERE payment_provider::text='toss' AND status::text='refunded' ORDER BY id"],
            text=True, timeout=15, env=pg_env).splitlines()

    before = refunded_orders()
    if len(before) != 3:
        raise RuntimeError("Expected both staff refunds and the full cancellation after partial reversals")
    refusal = subprocess.run(args, text=True, input="BEGIN;" + migration_sql()[1] + "COMMIT;", env=pg_env,
                             capture_output=True, timeout=15)
    if refusal.returncode == 0 or "Toss rows exist" not in refusal.stderr:
        raise RuntimeError("Real-chain down did not refuse durable Toss writes")
    if refunded_orders() != before:
        raise RuntimeError("Expected exactly the same refunded Toss orders after down refusal")
    print("PASS: registered-chain post-write rollback refusal leaves all refunded Toss orders intact")


if __name__ == "__main__":
    if os.environ.get("TOSS_MIGRATION_REHEARSAL") != "synthetic-disposable":
        raise SystemExit("Refused: run only with the approved disposable fixture and resource guard")
    if sys.argv[1:] not in ([], ["--registered"]):
        raise SystemExit("Expected no arguments or --registered")
    require_normal_pressure()
    root = Path(tempfile.mkdtemp(prefix="toss-db-", dir="/tmp")).resolve()
    try:
        rehearse(Path("/opt/homebrew/opt/postgresql@17/bin"), root, "--registered" in sys.argv)
    finally:
        if not (root / "data/postmaster.pid").exists():
            shutil.rmtree(root)
            print("CLEANUP: removed the owned disposable root")
