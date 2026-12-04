#!/usr/bin/env python3
"""Preview uptime probe, v1 (owner readiness ask, 5 Dec; option 2: its own spool, not the key-grant one).

  uptime-monitor.py probe      one pass, run every minute by uptime-monitor.timer as root (needs the docker socket)

Two observations, each run in a subprocess under a hard wall-clock timeout (not a socket timeout):
  readiness   curl GET https://preview.sophomores.co/api/health/ready, no redirects followed. Ok only if the status is 200,
              the content type is JSON and the body is {"ok": true}. Any other result, a timeout, or no answer fails.
  restarts    the one app container matching sophomores-review-<8 hex> and its RestartCount. A count above the last seen
              value spools app_restarted. A failure to find the container exactly once or to read its count fails.
Any failed observation spools its alert on that pass (ready_failed or restart_unreadable). The mailer rate-limits
per kind. Publication: a dot-tmp file, fsync, rename. Pending alerts are kept one per kind and leave only after publication.
Output is decoded with replacement, so bad bytes fail the observation and alert.
Spool: /var/lib/sophomores-uptime/spool. State: /var/lib/sophomores-uptime-monitor/state.json (root only).
Alert files carry only a fixed kind and, for app_restarted, an integer count. Never a URL, token, address or log line.
Prints one fixed JSON line; never a credential, an address or an error message.
"""
import json, os, re, subprocess, sys, time

SPOOL = "/var/lib/sophomores-uptime/spool"
STATE_DIR = "/var/lib/sophomores-uptime-monitor"
STATE = os.path.join(STATE_DIR, "state.json")
READY_URL = "https://preview.sophomores.co/api/health/ready"
APP_RE = re.compile(r"^sophomores-review-[0-9a-f]{8}$")
SPOOL_CAP = 100
DEADLINE = {"curl": 14, "docker": 20}  # hard wall-clock seconds per subprocess


def load_state():
    try:
        with open(STATE) as f:
            st = json.load(f)
    except FileNotFoundError:
        st = {}
    st.setdefault("last_restart", None)
    if not isinstance(st.get("pending"), dict):
        st["pending"] = {}
    return st


def save_state(st):
    os.makedirs(STATE_DIR, mode=0o700, exist_ok=True)
    tmp = os.path.join(STATE_DIR, ".state.tmp")
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        json.dump(st, f)
        f.flush()
        os.fsync(f.fileno())
    os.replace(tmp, STATE)


def publish(alert):
    """Dot-tmp file, fsync, rename into the spool. False when the spool is full. Raises OSError on failure."""
    os.makedirs(SPOOL, mode=0o770, exist_ok=True)
    if len([n for n in os.listdir(SPOOL) if not n.startswith(".")]) >= SPOOL_CAP:
        return False
    base = f"{int(time.time() * 1000)}-{os.urandom(4).hex()}.alert.json"
    tmp = os.path.join(SPOOL, "." + base + ".tmp")
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o660)
    with os.fdopen(fd, "w") as f:
        json.dump(alert, f)
        f.flush()
        os.fsync(f.fileno())
    os.rename(tmp, os.path.join(SPOOL, base))
    return True


def run(args, deadline):
    """CompletedProcess with bytes output, or None on timeout, a missing binary or any OS error."""
    try:
        return subprocess.run(args, capture_output=True, timeout=deadline)
    except (subprocess.TimeoutExpired, OSError):
        return None


def text(p):
    """Output decoded with replacement: bad bytes become text that fails the check, so they alert."""
    return p.stdout.decode("utf-8", "replace")


def readiness_ok():
    p = run(["curl", "-sS", "--max-redirs", "0", "--max-time", "10", "-H", "accept: application/json",
             "-w", "\n%{http_code} %{content_type}", READY_URL], DEADLINE["curl"])
    if p is None or p.returncode != 0 or "\n" not in text(p):
        return False
    body, tail = text(p).rsplit("\n", 1)
    parts = tail.split(" ", 1)
    if len(parts) != 2 or parts[0] != "200" or not parts[1].startswith("application/json"):
        return False
    try:
        data = json.loads(body)
    except ValueError:
        return False
    return isinstance(data, dict) and data.get("ok") is True


def restart_count():
    """int, or None when the container is not found exactly once or its count cannot be read."""
    p = run(["docker", "ps", "--format", "{{.Names}}"], DEADLINE["docker"])
    if p is None or p.returncode != 0:
        return None
    apps = [n for n in text(p).split() if APP_RE.match(n)]
    if len(apps) != 1:
        return None
    q = run(["docker", "inspect", "-f", "{{.RestartCount}}", apps[0]], DEADLINE["docker"])
    if q is None or q.returncode != 0 or not text(q).strip().isdigit():
        return None
    return int(text(q).strip())


def probe():
    st = load_state()
    report = {}
    alerts = []

    if not readiness_ok():
        alerts.append({"kind": "ready_failed"})
    report["ready"] = "fail" if alerts else "ok"

    count = restart_count()
    if count is None:
        alerts.append({"kind": "restart_unreadable"})
        report["restarts"] = "unreadable"
    else:
        report["restarts"] = "ok"
        if st["last_restart"] is not None and count > st["last_restart"]:
            alerts.append({"kind": "app_restarted", "count": count - st["last_restart"]})
        st["last_restart"] = count

    # one pending alert per kind: a newer observation replaces an older unpublished one of the same kind
    for alert in alerts:
        st["pending"][alert["kind"]] = alert
    for kind, alert in list(st["pending"].items()):
        try:
            done = publish(alert)
        except OSError:
            done = False
        if done:
            del st["pending"][kind]
    report["pending"] = len(st["pending"])
    save_state(st)
    print(json.dumps(report, sort_keys=True))
    return 0


if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] != "probe":
        print(json.dumps({"outcome": "refused", "reason": "usage: probe"}))
        sys.exit(2)
    sys.exit(probe())
