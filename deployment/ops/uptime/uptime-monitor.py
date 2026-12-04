#!/usr/bin/env python3
"""Preview uptime and error probe (owner readiness ask, 5 Dec; option 2: its own spool, not the key-grant one).

  uptime-monitor.py probe      one pass, run every minute by uptime-monitor.timer as root (needs the docker socket)

Every observation is ok, fail, or unreadable. An unreadable observation (timeout, docker error, unexpected output) counts
as a failure under its own kind, so a broken probe alerts instead of going quiet.
  ready_failed        GET https://preview.sophomores.co/api/health/ready: not 200 JSON {"ok": true}, a redirect, or no answer
  five_xx             preview 5xx rate over 5 minutes: >= 5% with at least 20 preview requests
  logs_unreadable     docker logs nginx failed, or nginx lines exist but none mention the preview host (scope unknown)
  restart_unreadable  the app container could not be found exactly once, or its RestartCount could not be read
Sustained kinds spool after SUSTAINED = 3 failed passes in a row, once per episode. app_restarted spools when RestartCount
rose by 2 within 15 minutes. An alert is removed from the pending queue only after its spool file is published
(written to a dot-tmp file, then renamed), so a full spool or an error keeps it pending and the next pass retries.
Spool: /var/lib/sophomores-uptime/spool. Monitor state: /var/lib/sophomores-uptime-monitor/state.json (root only).
Alert files carry only fixed kinds and integer counts, never a URL, token, address or log line.
Prints one fixed JSON line; never a credential, an address or an error message.
"""
import http.client, json, os, re, ssl, subprocess, sys, time, urllib.error, urllib.request

SPOOL = "/var/lib/sophomores-uptime/spool"
STATE_DIR = "/var/lib/sophomores-uptime-monitor"
STATE = os.path.join(STATE_DIR, "state.json")
READY_URL = "https://preview.sophomores.co/api/health/ready"
PREVIEW_HOST = "preview.sophomores.co"
APP_RE = re.compile(r"^sophomores-review-[0-9a-f]{8}$")
STATUS_RE = re.compile(r'" (\d{3}) ')
SUSTAINED = 3
SPOOL_CAP = 100
DEADLINES = {"ready": 10, "logs": 30, "docker": 20}  # seconds, one bound per observation


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


def load_state():
    try:
        with open(STATE) as f:
            st = json.load(f)
    except FileNotFoundError:
        st = {}
    st.setdefault("fails", {})
    st.setdefault("open", {})
    st.setdefault("pending", [])
    st.setdefault("restarts", [])
    st.setdefault("restart_open", False)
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
    """Writes one alert: dot-tmp file, fsync, rename into the spool. Returns False when the spool is full or it fails."""
    os.makedirs(SPOOL, mode=0o770, exist_ok=True)
    if len([n for n in os.listdir(SPOOL) if not n.startswith(".")]) >= SPOOL_CAP:
        return False
    base = f"{int(time.time() * 1000)}-{os.urandom(4).hex()}.alert.json"
    tmp = os.path.join(SPOOL, "." + base + ".tmp")
    final = os.path.join(SPOOL, base)
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o660)
    with os.fdopen(fd, "w") as f:
        json.dump(alert, f)
        f.flush()
        os.fsync(f.fileno())
    os.rename(tmp, final)
    return True


def ready_observation():
    """'ok', 'fail' (not 200 JSON {"ok": true}, a redirect, or no answer). Redirects are refused, not followed."""
    opener = urllib.request.build_opener(NoRedirect)
    try:
        req = urllib.request.Request(READY_URL, headers={"accept": "application/json"})
        with opener.open(req, timeout=DEADLINES["ready"]) as r:
            if r.status != 200 or "application/json" not in (r.headers.get("content-type") or ""):
                return "fail"
            body = json.loads(r.read(4096).decode("utf-8", "replace"))
            return "ok" if isinstance(body, dict) and body.get("ok") is True else "fail"
    except (urllib.error.URLError, http.client.HTTPException, OSError, ValueError):
        return "fail"


def run(args, deadline):
    try:
        return subprocess.run(args, capture_output=True, text=True, timeout=deadline)
    except (subprocess.TimeoutExpired, OSError):
        return None


def five_xx_observation():
    """('ok'|'fail'|'unreadable', total, five_xx). Lines are scoped to the preview host."""
    p = run(["docker", "logs", "--since", "5m", "nginx"], DEADLINES["logs"])
    if p is None or p.returncode != 0:
        return "unreadable", 0, 0
    lines = (p.stdout + p.stderr).splitlines()
    scoped = [l for l in lines if PREVIEW_HOST in l]
    if lines and not scoped:
        return "unreadable", 0, 0  # nginx lines exist but none carry the preview host: scope is unknown
    codes = [int(m.group(1)) for m in (STATUS_RE.search(l) for l in scoped) if m]
    fives = sum(1 for c in codes if 500 <= c <= 599)
    bad = len(codes) >= 20 and fives * 20 >= len(codes)
    return ("fail" if bad else "ok"), len(codes), fives


def restart_observation():
    """('ok', count) | ('unreadable', None)."""
    p = run(["docker", "ps", "--format", "{{.Names}}"], DEADLINES["docker"])
    if p is None or p.returncode != 0:
        return "unreadable", None
    apps = [n for n in p.stdout.split() if APP_RE.match(n)]
    if len(apps) != 1:
        return "unreadable", None
    q = run(["docker", "inspect", "-f", "{{.RestartCount}}", apps[0]], DEADLINES["docker"])
    if q is None or q.returncode != 0 or not q.stdout.strip().isdigit():
        return "unreadable", None
    return "ok", int(q.stdout.strip())


def probe():
    st = load_state()
    now = int(time.time())
    report = {}

    ready = ready_observation()
    five, total, fives = five_xx_observation()
    observations = {
        "ready_failed": ready if ready != "ok" else "ok",
        "five_xx": "ok" if five == "unreadable" else five,
        "logs_unreadable": "fail" if five == "unreadable" else "ok",
    }
    payloads = {"ready_failed": {}, "five_xx": {"count": fives, "requests": total}, "logs_unreadable": {}}
    for kind, obs in observations.items():
        if obs == "ok":
            st["fails"][kind] = 0
            st["open"].pop(kind, None)
            continue
        st["fails"][kind] = st["fails"].get(kind, 0) + 1
        if st["fails"][kind] >= SUSTAINED and kind not in st["open"]:
            st["pending"].append({"kind": kind, **payloads[kind]})
            st["open"][kind] = True

    rkind, rcount = restart_observation()
    if rkind == "unreadable":
        st["fails"]["restart_unreadable"] = st["fails"].get("restart_unreadable", 0) + 1
        if st["fails"]["restart_unreadable"] >= SUSTAINED and "restart_unreadable" not in st["open"]:
            st["pending"].append({"kind": "restart_unreadable"})
            st["open"]["restart_unreadable"] = True
    else:
        st["fails"]["restart_unreadable"] = 0
        st["open"].pop("restart_unreadable", None)
        st["restarts"] = [[t, c] for t, c in st["restarts"] if now - t <= 900] + [[now, rcount]]
        counts = [c for _, c in st["restarts"]]
        rose = counts[-1] - min(counts)
        if rose >= 2 and not st["restart_open"]:
            st["pending"].append({"kind": "app_restarted", "count": rose})
            st["restart_open"] = True
        elif rose < 2:
            st["restart_open"] = False

    # flush: an alert leaves the queue only after its file is published
    still = []
    for alert in st["pending"]:
        try:
            ok = publish(alert)
        except OSError:
            ok = False
        if not ok:
            still.append(alert)
    report["pending_after_flush"] = len(still)
    st["pending"] = still
    report["observations"] = observations
    report["restart"] = rkind
    save_state(st)
    print(json.dumps(report, sort_keys=True))
    return 0


if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] != "probe":
        print(json.dumps({"outcome": "refused", "reason": "usage: probe"}))
        sys.exit(2)
    sys.exit(probe())
