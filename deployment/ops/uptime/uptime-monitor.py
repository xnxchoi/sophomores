#!/usr/bin/env python3
"""Preview uptime and error probe (owner readiness ask, 5 Dec; option 2: its own spool, not the key-grant one).

  uptime-monitor.py probe      one pass, run every minute by uptime-monitor.timer as root (it needs the docker socket)

Checks. A check spools its alert once it has failed SUSTAINED = 3 passes in a row:
  ready_failed  GET https://preview.sophomores.co/api/health/ready is not 200 (10 s bound)
  five_xx       nginx answered >= 5% 5xx over the last 5 minutes, with at least 20 requests in that window
app_restarted is spooled at once when the app container's RestartCount rose by 2 or more within 15 minutes.
Spool: /var/lib/sophomores-uptime/spool, one slot file per alert, created exclusively; uptime-alert-mail.py delivers them.
Alert files carry only fixed kinds and integer counts, never a URL, token, address or log line.
Prints one fixed JSON line; never a credential, an address or an error message.
"""
import json, os, re, subprocess, sys, time, urllib.error, urllib.request

BASE = "/var/lib/sophomores-uptime"
SPOOL = os.path.join(BASE, "spool")
STATE = os.path.join(BASE, "state", "monitor.json")
READY_URL = "https://preview.sophomores.co/api/health/ready"
APP_RE = re.compile(r"^sophomores-review-[0-9a-f]{8}$")
SUSTAINED = 3
SPOOL_CAP = 100
STATUS_RE = re.compile(r'" (\d{3}) ')


def load_state():
    try:
        with open(STATE) as f:
            return json.load(f)
    except FileNotFoundError:
        return {"fails": {}, "restarts": [], "restart_alerted_at": 0}


def save_state(st):
    os.makedirs(os.path.dirname(STATE), mode=0o700, exist_ok=True)
    tmp = STATE + ".tmp"
    with open(tmp, "w") as f:
        json.dump(st, f)
    os.replace(tmp, STATE)


def spool(kind, **fields):
    os.makedirs(SPOOL, mode=0o770, exist_ok=True)
    if len(os.listdir(SPOOL)) >= SPOOL_CAP:
        return "spool_full"
    name = f"{int(time.time() * 1000)}-{os.urandom(4).hex()}.alert.json"
    fd = os.open(os.path.join(SPOOL, name), os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o660)
    with os.fdopen(fd, "w") as f:
        json.dump({"kind": kind, **{k: int(v) for k, v in fields.items()}}, f)
    return "spooled"


def ready_ok():
    try:
        req = urllib.request.Request(READY_URL, headers={"accept": "application/json"})
        with urllib.request.urlopen(req, timeout=10) as r:
            return r.status == 200
    except (urllib.error.URLError, OSError, ValueError):
        return False


def five_xx_window():
    """(total, five_xx) for nginx's last 5 minutes, or None when the logs cannot be read."""
    p = subprocess.run(["docker", "logs", "--since", "5m", "nginx"], capture_output=True, text=True, timeout=30)
    if p.returncode != 0:
        return None
    codes = []
    for line in (p.stdout + p.stderr).splitlines():
        m = STATUS_RE.search(line)
        if m:
            codes.append(int(m.group(1)))
    return len(codes), sum(1 for c in codes if 500 <= c <= 599)


def app_restart_count():
    names = subprocess.run(["docker", "ps", "--format", "{{.Names}}"], capture_output=True, text=True, timeout=20).stdout.split()
    apps = [n for n in names if APP_RE.match(n)]
    if len(apps) != 1:
        return None
    rc = subprocess.run(["docker", "inspect", "-f", "{{.RestartCount}}", apps[0]], capture_output=True, text=True, timeout=20)
    return int(rc.stdout.strip()) if rc.returncode == 0 else None


def probe():
    st = load_state()
    now = int(time.time())
    report = {}
    win = five_xx_window()
    five_bad = bool(win and win[0] >= 20 and win[1] * 20 >= win[0])
    checks = {"ready_failed": not ready_ok(), "five_xx": five_bad}
    for kind, failing in checks.items():
        n = st["fails"].get(kind, 0) + 1 if failing else 0
        st["fails"][kind] = n
        if n == SUSTAINED:
            if kind == "ready_failed":
                report[kind] = spool(kind, count=n)
            else:
                report[kind] = spool(kind, count=win[1], requests=win[0])
        report[kind + "_fails"] = n
    report["logs_readable"] = win is not None

    rc = app_restart_count()
    if rc is None:
        report["restart_check"] = "failed"
    else:
        st["restarts"] = [[t, c] for t, c in st["restarts"] if now - t <= 900] + [[now, rc]]
        counts = [c for _, c in st["restarts"]]
        rose = counts[-1] - min(counts)
        if rose >= 2 and now - st["restart_alerted_at"] > 900:
            report["app_restarted"] = spool("app_restarted", count=rose)
            st["restart_alerted_at"] = now
        report["restart_check"] = "ok"

    save_state(st)
    print(json.dumps(report, sort_keys=True))
    return 0


if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] != "probe":
        print(json.dumps({"outcome": "refused", "reason": "usage: probe"}))
        sys.exit(2)
    sys.exit(probe())
